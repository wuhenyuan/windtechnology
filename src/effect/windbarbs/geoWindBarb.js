//@ts-check

import { bindUinform } from '@src/tools/uniformTool';
import { ZstTexture3DLoader } from '@src/tools/zstTexture3DLoader';
import { PolylineGeometry as PolylineGeometry } from '@src/tools/polylineGeometry';
import { UvToWorldTexRenderer } from '@src/tools/uvToWorldTexRenderer';
import frag from '@src/effect/windbarbs/shader/windBarb.frag.glsl';
import vertex from '@src/effect/windbarbs/shader/windBarb.vert.glsl';

export class GeometryWindBarb {
	constructor() {
		this._material = this._createWindBardMaterial();
		this._path = [];
		this._uvToWorldRenderer = new UvToWorldTexRenderer();
		this._renderer = viewer.threeLayer.getThreeRenderer();
		this._mesh = new THREE.Mesh(new THREE.BufferGeometry(), this._material);
		this._mesh.renderOrder = 200;
		// viewer.threeLayer.getScene().add(this._mesh);
	}

	/**
	 * 底板高度
	 */
	get baseHeight() {
		return this._baseHeight;
	}
	set baseHeight(value) {
		this._baseHeight = value;
		this._mesh.position.z = value;
	}
	_baseHeight = 400;

	/**
	 * @public
	 */
	get gridSize() {
		return this._gridSize;
	}
	set gridSize(value) {
		this._gridSize = value;
	}

	_gridSize = 18;

	get barbColor() {
		return this._barbColor;
	}

	set barbColor(value) {
		this._barbColor = value;
	}

	_barbColor = new THREE.Vector3(0, 0, 0);

	lodMapping = {
		0: 100,
		1: 50,
		2: 20,
		3: 10,
	};
	set lod(value) {
		this._lod = Math.floor(value);
		this._lod = Math.max(this._lod, 0);
		this._lod = Math.min(this._lod, 3);

		this.gridSize = this.lodMapping[value];
	}
	get lod() {
		return this._lod;
	}

	/**
	 * @public
	 */
	get heightScale() {
		return this._heightScale;
	}
	set heightScale(value) {
		this._heightScale = value;
		this._updateTransform();
	}
	_heightScale = 15;

	/**
	 * @public
	 */
	get material() {
		return this._material;
	}

	/**
	 * @public 目标模型
	 */
	get mesh() {
		return this._mesh;
	}

	/**
	 * @public 设置风场体贴图
	 */
	setWindVolumeTexture(texture) {
		this._material.uniforms.uWindVolumeMap.value = texture;
	}

	/**
	 * @public
	 */
	setWindData(windData, generateTexture = false) {
		this._windData = windData;
		this.material.uniforms.u_wind_max.value = windData.SpeedMax;
		this._updateTransformFromWindData(windData);
		if (generateTexture) {
			const texture = new ZstTexture3DLoader()._parseTexture(windData);
			this.setWindVolumeTexture(texture);
		}
	}

	setBottomHeight(height) {
		const heightscale = height / this._windData.AltitudeLevels;
		this._material.uniforms.uHeightScale.value = heightscale;
	}

	/**
	 * @public 设置折线剖切
	 * @param {THREE.Vector3[]} path
	 * -1 ~ 1 范围的路径
	 */
	setPolylineGeometry(path) {
		this._path = [...path];
		const polylineGeo = new PolylineGeometry().setFromPathPoints(this._path);
		this._setGeometry(polylineGeo);

		// 除了缩放得到的 _getAspect 还要考虑总长度
		this._material.uniforms.uAspect.value = polylineGeo.totalLength * this._getScaleAspect();
	}

	_getScaleAspect() {
		// 格子数量u比v的比例, 考虑模型的缩放, 这里简化为 x比z
		let size = this._mesh.scale;
		let aspect = size.x / size.z;
		return aspect;
	}

	_updateTransformFromWindData(windData) {
		// 更新位置
		const { maxpoint, minpoint, AltitudeLevels } = windData;
		this._mesh.position.copy(minpoint).add(maxpoint).multiplyScalar(0.5);
		this._mesh.position.z = this.baseHeight;

		const size = new THREE.Vector3().subVectors(maxpoint, minpoint);
		size.z = AltitudeLevels * this.heightScale;
		this._mesh.scale.set(size.x / 2, size.y / 2, size.z);
	}

	_updateTransform() {
		this._updateTransformFromWindData(this._windData);
	}

	_setGeometry(geometry) {
		this._mesh.geometry?.dispose();
		this._mesh.geometry = geometry;
		this._uvToWorldRenderer.render(this._renderer, geometry);
	}

	_createWindBardMaterial() {
		const texture = new THREE.TextureLoader().load('./data/wind/sourse/windbarbs-border.png');
		texture.generateMipmaps = true;
		texture.minFilter = THREE.LinearFilter;
		texture.wrapT = THREE.ClampToEdgeWrapping;
		texture.wrapS = THREE.ClampToEdgeWrapping;

		const material = new THREE.ShaderMaterial({
			uniforms: {
				// 公开
				uWindVolumeMap: { value: null }, // 风力体贴图
				uGridSize: bindUinform(() => this.gridSize), // 格子的数量
				uPositionMap: bindUinform(() => this._uvToWorldRenderer.texture), // 烘焙的位置贴图
				uBarbColor: bindUinform(() => this.barbColor),
				uColorRamp: { value: null }, // 风速颜色表
				uHeightScale: { value: 0 },
				u_wind_max: { value: 24 },
				uMask: { value: null }, // 风速遮罩
				uBarbMap: { value: texture }, // 风羽精灵图
				uAspect: { value: 1 }, // 格子数量x和y的比. 如果设置为2的话,则表示u方向的格子数量是v方向的两倍
			},
			side: THREE.DoubleSide,
			transparent: true,
			vertexShader: vertex,
			fragmentShader: frag,
		});
		return material;
	}
}
