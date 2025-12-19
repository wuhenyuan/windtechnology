// @ts-check

import { ShaderKit } from '@src/tools/shaderKit';
import { TextTextureFactory } from '@src/tools/textTexture';
import { TextureReader } from '@src/tools/textureReader';
import * as THREE from 'three';
import { IsolineSolver } from './isolineSolver';

const _color = new THREE.Color();
const _vector = new THREE.Vector3();
const _scale = new THREE.Vector3();

// 提炼的常量
const EDGE_THRESHOLD = 0.495;
const MAX_CURVE_POINTS = 10000; // 曲线最大采样点数
const MIN_CURVE_POINTS = 8;
const POINTS_PER_UNIT = 40; // 每个长度单位采样点（用于动态决定采样数）

const kit = new ShaderKit();
kit.setUniforms({
	maskTexture: { value: new THREE.DataTexture(new Uint8Array([255, 255, 255, 255])) },
	maskIndex: { value: 3 },
});

//
kit.both.patch`
uniform sampler2D maskTexture;
uniform int maskIndex;


varying vec3 vLocalPosition;


${'void main() {'}
`;

//
kit.vertex.patch`
${'void main() {'}
vLocalPosition = position;
`;

//
kit.fragment.patch`
${'void main() {'}
vec2 posUv = vLocalPosition.xy + 0.5;
float mask = texture(maskTexture, posUv)[3];
if(mask <0.5){
    discard;
}
`;

export class WindIsoline extends THREE.Object3D {
	constructor({
		isolineCount = 16,
		sliceRatio = 0,
		textScale = 0.02,
		showEdge = true,
		textColor = '#ffffff',
		isoLineColor = '#000000',
		renderer = viewer.threeLayer.getThreeRenderer(),
	} = {}) {
		super();
		this.isolineCount = isolineCount; // 默认等值线数量
		this.sliceRatio = sliceRatio;
		this.textScale = textScale;
		this.showEdge = showEdge;
		this.textColor = textColor;
		this.isolineColor = _color.clone().set(isoLineColor);
		this._renderer = renderer;

		this._textFactory = new TextTextureFactory({
			textColor: this.textColor,
		});

		this._isolineMaterial = this._createIsolineMaterial();
		this._solver = new IsolineSolver();
		this._lines = []; // 存储当前显示的线条
		this._texts = [];
		this._maskTexture = null;
		this._maskIndex = 3;
		this._textureReader = new TextureReader();
	}

	setMaskTexture(value, isRT = true) {
		this._maskTexture = value;

		if (isRT) {
			this._textureReader.useRenderTarget(value, this._renderer);
			this.matKit.uniforms.maskTexture.value = value.texture;
		} else {
			this._textureReader.useTexture(value);
			this.matKit.uniforms.maskTexture.value = value;
		}

		this._texts.forEach((text) => {
			this._setVisiableByMask(text);
		});
	}

	/** 替换这个函数来修改等值线的文本
	 *  接收的 threshold 是归一化后的 0-1（你要求的）
	 */
	getText = (threshold) => {
		return (threshold * 24).toFixed(0);
	};

	_setVisiableByMask(text) {
		if (!this._maskTexture) {
			return;
		}

		let u = text.position.x + 0.5;
		let v = text.position.y + 0.5;
		let color = this._textureReader.readUV(u, v);
		if (color[this._maskIndex] > 128) {
			text.visible = true;
		} else {
			text.visible = false;
		}
	}

	setVolumeData(volumeData, width, height, depth) {
		this._solver.setVolumeData(volumeData, width, height, depth);
		this.depth = depth;
	}

	show(sliceRatio) {
		// 防止重复触发
		if (sliceRatio === this.sliceRatio) {
			return;
		}
		if (sliceRatio < 0 || sliceRatio > 1) {
			console.error('sliceRatio must between 0 and 1');
			return;
		}

		this.sliceRatio = sliceRatio;
		this._update();
	}

	showIndex(index) {
		this.show(index / this.depth > 1 ? 1 : index / this.depth);
	}

	_update() {
		this._clear();
		const result = this._solver.solveIsolines(this.sliceRatio, this.isolineCount);
		this._generateIsolines(result);
	}

	_generateIsolines(result) {
		// 每一项是一个阈值的所有等值线
		result.forEach((item) => {
			this._generateThresholdLines(item);
		});
	}

	_generateThresholdLines(item) {
		/** @type {number} */
		let thresholdU8 = item.threshold;
		const thresholdFloat = thresholdU8 / 255; // 保持你原来的语义：向外暴露 0-1

		const material = this._isolineMaterial;

		item.geometryPoints.forEach((points) => {
			if (!points || points.length < 2) {
				return;
			}

			let curve = new THREE.CatmullRomCurve3(points);
			let geometry = this._createCurveGeometry(curve, points, thresholdFloat);

			const line = new THREE.Line(geometry, material);

			// 你希望 getText 接收归一化值，这里保持不变
			this._generateCurveText(curve, this.getText(thresholdFloat));

			this.add(line);
			this._lines.push(line);
		});
	}

	_createIsolineMaterial() {
		let mat = new THREE.LineBasicMaterial({
			vertexColors: true,
			transparent: true,
		});
		this.matKit = kit.applyTo(mat, (shader) => {
			console.log(shader.vertexShader);
		});
		this.matKit.uniforms.maskIndex.value = this._maskIndex;

		mat.needsUpdate = true;

		return mat;
	}

	_createCurveGeometry(curve, points, thresholdFloat) {
		_color.setHSL(thresholdFloat, 1, 0.5);

		// 动态决定采样点数：基于曲线长度，但不超过 MAX_CURVE_POINTS
		const curveLength = curve.getLength();
		let divisions = Math.max(3, Math.ceil(curveLength * POINTS_PER_UNIT));
		divisions = Math.min(divisions, MAX_CURVE_POINTS);
		divisions = Math.max(divisions, MIN_CURVE_POINTS);

		let positions = points; //curve.getPoints(divisions);

		let colors = new Float32Array(positions.length * 4);
		for (let i = 0; i < positions.length; i++) {
			if (this._isEdge(positions[i])) {
				colors[i * 4 + 0] = 1;
				colors[i * 4 + 1] = 1;
				colors[i * 4 + 2] = 1;
				colors[i * 4 + 3] = this.showEdge ? 1 : 0;
			} else {
				colors[i * 4 + 0] = this.isolineColor.r; //_color.r;
				colors[i * 4 + 1] = this.isolineColor.g; //_color.g;
				colors[i * 4 + 2] = this.isolineColor.b; //_color.b;
				colors[i * 4 + 3] = 1;
			}
		}

		let geometry = new THREE.BufferGeometry().setFromPoints(positions);
		geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
		return geometry;
	}

	/**
	 * 在等值线曲线上添加标签
	 * @param {THREE.CatmullRomCurve3} curve - 等值线曲线
	 * @param {string} text - 标签文本
	 * @param {number} distance - 标签之间的距离（世界单位）
	 */
	_generateCurveText(curve, text, distance = 0.2) {
		const curveLength = curve.getLength();
		if (curveLength <= 0) {
			return;
		}
		// 沿着曲线以固定距离添加标签
		for (let i = 0; i <= curveLength; i += distance) {
			let t = i / curveLength;

			const point = curve.getPointAt(Math.min(t + Math.random() * 0.2, 1.0));

			if (this._isEdge(point)) {
				continue; // 跳过边缘点
			}

			if (i != 0 && i > curveLength - distance) {
				continue; // 防止末尾 tag 和开头太近（按你原来的逻辑保留）
			}

			const textMesh = this._textFactory.createTextPlane(text);
			textMesh.position.copy(point);

			// 设置标签缩放
			textMesh.scale.setScalar(this.textScale);

			// 根据父对象的缩放调整标签的Y轴缩放，保持正确的宽高比
			this.getWorldScale(_scale);
			const parentScaleAspect = _scale.x !== 0 ? _scale.y / _scale.x : 1;
			textMesh.scale.x *= parentScaleAspect;

			textMesh.position.z = 0.02;

			this._setVisiableByMask(textMesh);

			this._texts.push(textMesh);
			this.add(textMesh);
		}
	}

	_isEdge(point) {
		// 使用常量，避免魔法数字散落在代码中
		return (
			point.x > EDGE_THRESHOLD ||
			point.x < -EDGE_THRESHOLD ||
			point.y > EDGE_THRESHOLD ||
			point.y < -EDGE_THRESHOLD
		);
	}

	_clear() {
		// 移除并释放所有线条的几何体（材质由 cache 统一释放）
		this._lines.forEach((line) => {
			this.remove(line);
			line.geometry?.dispose();
		});

		// 移除并释放文本（text plane 通常有 material.map）
		this._texts.forEach((text) => {
			this.remove(text);
			text.material?.map?.dispose();
			text.material?.dispose();
			text.geometry?.dispose();
		});

		// 清空数组引用
		this._lines = [];
		this._texts = [];
	}
}
