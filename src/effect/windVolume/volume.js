/**
 * 风场体积渲染实现
 *
 * 该类实现了基于Three.js的体积渲染效果，支持风场数据的可视化展示。
 * 主要功能包括：
 * - 加载压缩格式的风场数据
 * - 支持体积裁剪和遮罩
 * - 提供深度测试功能
 *
 * @module WindVolume
 */
// @ts-check
import { animate } from 'animejs';
import * as fzstd from 'fzstd';
import { DepthPass } from 'postprocessing';
import * as THREE from 'three';
import { WIND_COLOR_TEXTURE } from '../../tools/windLevelColorPreset';
import { createMaskRenderer } from './cuttingEditor/cuttingEditor';
import { VolumeShader } from './shader';
import { HighWindMask } from './hightWindMask/highWindMask';
import { Tags } from '@src/tools/tags/tags';

// const THREE = window.ftcity;
const whiteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]));
whiteTex.needsUpdate = true;

const _box = new THREE.Box3();
/**
 * 风场体积渲染类
 * @extends ftcity.BaseObject
 */
export class WindVolume extends ftcity.BaseObject {
	/**
	 * @type {WindVolume[]}
	 */
	static InstanceList = [];

	/**
	 * 构造函数
	 * @param {Object} options - 配置选项
	 * @param {ftcity.ThreeLayer} options.layer - 所属的三维图层
	 * @param {{x: number, y: number, z: number}} options.position - 位置坐标 [x, y, z]
	 * @param {Array} options.scale - 缩放比例 [x, y, z]
	 * @param {boolean} [options.heightEnable=true] - 是否启用高度
	 * @param {number} [options.configmaxwind=24] - 是否启用高度
	 */
	constructor(options) {
		super();
		const OPTIONS = { heightEnable: true };
		// @ts-ignore
		const opts = ftcity.Util.extend({}, OPTIONS, options, {
			layer: options.layer,
		});
		this._initOptions(opts);
		this.options = options;
		this._createGroup();

		WindVolume.InstanceList.push(this); // 收集实例, 方便进行统一控制(如果有)
		console.log(' 当前风场体积实例个数 ', WindVolume.InstanceList.length);

		this.volumeTexture = new THREE.Data3DTexture();
		this.volumeMaterial = this._createVolumeMaterial();
		this.volumeBoxMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), this.volumeMaterial);
		// this.volumeBoxMesh.scale.setZ(-1);
		this.volumeBoxMesh.renderOrder = 100;
		// @ts-ignore
		// this.getObject3d().position.copy(this.options.layer.coordinateToVector3(options.position));
		this.getObject3d().position.z = options.position.z || 0;
		// @ts-ignore
		this.getObject3d().scale.set(...options.scale);
		this.getObject3d().add(this.volumeBoxMesh);

		this._addDepthPass();

		this.hihgWindMask = new HighWindMask();

		this._isTextureA = false;

		this._maskNeedUpdate = false;
		this.volumeBoxMesh.onBeforeRender = (renderer) => {
			if (!this.maskRenderer) {
				this.maskRenderer = createMaskRenderer(renderer);
			}
			if (this._maskNeedUpdate && this.maskPath) {
				if (this.maskPath.length > 0) {
					this.maskRenderer.setFromPath(this.maskPath);
					this.maskRenderer.render();
					// @ts-ignore
					this.volumeMaterial.uniforms.maskMap.value = this.maskRenderer.renderTarget.texture;
					this._maskNeedUpdate = false;
					console.log('wind volume update mask');
				} else {
					this.maskRenderer.clear(1);
				}
			}
		};

		this.hihgWindMask = new HighWindMask();

		if (import.meta.hot) {
			import.meta.hot.accept('./shader', (m) => {
				// @ts-ignore
				this.volumeMaterial.vertexShader = m.VolumeShader.vertex;
				// @ts-ignore
				this.volumeMaterial.fragmentShader = m.VolumeShader.fragment;
				this.volumeMaterial.needsUpdate = true;
			});
		}
	}

	/**
	 * 获取或设置裁剪值
	 * @type {number} - 裁剪值，范围 0 到 1
	 */
	get clipValue() {
		return this.volumeMaterial.uniforms.clipValue.value;
	}
	set clipValue(value) {
		this.volumeMaterial.uniforms.clipValue.value = value;
	}

	/**
	 * 获取或设置裁剪方向
	 * @type { THREE.Vector3 }
	 */
	get clipDirection() {
		return this.volumeMaterial.uniforms.clipDirection.value;
	}
	set clipDirection(direction) {
		this.volumeMaterial.uniforms.clipDirection.value.copy(direction);
	}

	/**
	 * 获取或设置裁剪翻转状态
	 * @type {boolean}
	 */
	get clipFlip() {
		return this.volumeMaterial.uniforms.clipFlip.value;
	}
	set clipFlip(flip) {
		this.volumeMaterial.uniforms.clipFlip.value = flip;
	}

	_maskPaths = [];
	get maskPath() {
		return this._maskPaths;
	}
	set maskPath(paths) {
		this._maskPaths = paths;
		this._maskNeedUpdate = true;
	}

	// @ts-ignore
	set showAltitude(height) {
		this._showAltitude = height;
		this.setClipDirectionByAxis('z');
		const totalHeight = this.windData ? this.windData.AltitudeLevels : 310;
		const cutvalue = 1 - height / totalHeight;
		this.clipValue = cutvalue;
	}

	get windTexture() {
		return this.volumeMaterial.uniforms.map.value;
	}

	dispose() {
		this.volumeBoxMesh.removeFromParent();
		this.volumeBoxMesh.geometry.dispose();
		this.volumeMaterial.dispose();
	}

	enableCutLine(axios, value) {
		let uniformvalue = 0;
		const maxnum = axios === 'x' ? this.windData.EndLongitude : this.windData.EndLatitude;
		const minnum = axios === 'x' ? this.windData.StartLongitude : this.windData.StartLatitude;
		if (value < minnum) {
			uniformvalue = -1;
		} else if (value > maxnum) {
			uniformvalue = 2;
		} else {
			uniformvalue = (value - minnum) / (maxnum - minnum);
		}
		console.log(axios, value, uniformvalue);
		this.setClipDirectionByAxis(axios);
		this.clipValue = 1 - uniformvalue;
		this.clipFlip = axios === 'y';
	}

	/**
	 * 通过坐标轴名称设置裁剪方向
	 * @param axis {"x" | "y" | "z"}
	 */
	setClipDirectionByAxis(axis) {
		const direction = new THREE.Vector3();
		direction.setScalar(0);
		direction[axis] = 1;
		this.clipDirection = direction;
	}

	resetMask() {
		this.volumeMaterial.uniforms.maskMap.value = whiteTex;
	}

	/**
	 * 设置遮罩路径
	 * @param {Array<{x: number, y: number, z: number|undefined}>} path
	 */
	setMaskPath(path) {
		this.maskPath = path;
	}

	setMaskPathFromWorld(path) {
		const worldPaths = [];
		for (const p of path) {
			const worldPos = this.getObject3d().worldToLocal(new THREE.Vector3(p.x, p.y, p.z));
			worldPaths.push({ x: worldPos.x, y: worldPos.y });
		}
		this.maskPath = worldPaths;
	}

	/**
	 * 设置风场体积的显示区域
	 * @param {THREE.Vector3} minPoint - 区域最小点坐标
	 * @param {THREE.Vector3} maxPoint - 区域最大点坐标
	 * @param {number} [height=2000] - 区域高度，单位米
	 * @example
	 * const volume = new WindVolume({...});
	 * volume.setRegion(
	 *   new THREE.Vector3(minX, minY, 0),
	 *   new THREE.Vector3(maxX, maxY, 0)
	 * );
	 */
	setRegion(minPoint, maxPoint, height = 2000) {
		_box.min.set(minPoint.x, minPoint.y, 0);
		_box.max.set(maxPoint.x, maxPoint.y, height);
		const size = _box.getSize(new THREE.Vector3());
		const center = _box.getCenter(new THREE.Vector3());
		center.z = center.z + this.options.position.z;
		this.getObject3d().position.copy(center);
		this.getObject3d().scale.copy(size);
	}

	/**
	 * 从URL加载体积数据(已弃用)
	 * @deprecated 请使用 {@link loadZstDtaFromUrl} 方法替代
	 * @param {string} url - 数据URL
	 * @param {number} width - 数据宽度
	 * @param {number} height - 数据高度
	 * @param {number} depth - 数据深度
	 * @returns {Promise<void>}
	 * @example
	 * const volume = new WindVolume({...});
	 * await volume.loadVolumeDataFromUrl('data.bin', 256, 256, 64);
	 */
	async loadVolumeDataFromUrl(url, width, height, depth) {
		const response = await fetch(url);
		const arrayBuffer = await response.arrayBuffer();

		this.setVolumeDataFloat(new Float32Array(arrayBuffer), width, height, depth);
	}

	/**
	 * 从URL加载压缩格式的体积数据
	 * @param {string} url - 数据URL
	 * @param {number} width - 数据宽度
	 * @param {number} height - 数据高度
	 * @param {number} depth - 数据深度
	 * @returns {Promise<void>}
	 * @example
	 * const volume = new WindVolume({...});
	 * await volume.loadZstDtaFromUrl('data.zst', 256, 256, 64);
	 */
	async loadZstDtaFromUrl(url, width, height, depth) {
		const response = await fetch(url);
		const arrayBuffer = await response.arrayBuffer();
		const data = fzstd.decompress(new Uint8Array(arrayBuffer));

		this.setVolumeDataRGBA(data, width, height, depth);
	}

	/**
	 * 设置RGBA格式的体积数据
	 * @param {Uint8Array} data - RGBA格式的体积数据
	 * @param {number} width - 数据宽度
	 * @param {number} height - 数据高度
	 * @param {number} depth - 数据深度
	 */
	setVolumeDataRGBA(data, width, height, depth) {
		const texture = this.volumeTexture; // new THREE.Data3DTexture(data, width, height, depth);
		texture.image.data = data;
		texture.image.width = width;
		texture.image.height = height;
		texture.image.depth = depth;

		texture.format = THREE.RGBAFormat;
		texture.type = THREE.UnsignedByteType;
		texture.minFilter = THREE.LinearFilter;
		texture.magFilter = THREE.LinearFilter;
		texture.wrapS = THREE.ClampToEdgeWrapping;
		texture.wrapT = THREE.ClampToEdgeWrapping;
		texture.unpackAlignment = 1;

		texture.needsUpdate = true;

		this.setVolumeTexture(texture);
	}

	/**
	 * 从风场数据对象设置体积渲染参数
	 * @param {Type.WindMetaInfo} windData - 风场数据对象
	 * @example
	 * const volume = new WindVolume({...});
	 * volume.setFromWindData(windData);
	 */
	// @ts-ignore
	setFromWindData(windData, heightscale, generateTexture = true) {
		this.windData = windData;
		const width = windData.NumLongitude;
		const height = windData.NumLatitude;
		const depth = windData.AltitudeLevels;

		const maxpoint = viewer.threeLayer.coordinateToVector3([
			windData.EndLongitude,
			windData.EndLatitude,
		]);
		const minpoint = viewer.threeLayer.coordinateToVector3([
			windData.StartLongitude,
			windData.StartLatitude,
		]);

		if (generateTexture) {
			this.setVolumeDataRGBA(windData.bufferdata, width, height, depth);
		}
		this.setRegion(minpoint, maxpoint, heightscale * depth);
	}

	/**
	 * 设置Float格式的体积数据
	 * @param {Float32Array} data - 浮点格式的体积数据
	 * @param {number} width - 数据宽度
	 * @param {number} height - 数据高度
	 * @param {number} depth - 数据深度
	 */
	setVolumeDataFloat(data, width, height, depth) {
		const texture = this.volumeTexture;
		texture.image.data = data;
		texture.image.width = width;
		texture.image.height = height;
		texture.image.depth = depth;

		texture.format = THREE.RedFormat;
		texture.type = THREE.FloatType;
		texture.minFilter = THREE.LinearFilter;
		texture.magFilter = THREE.LinearFilter;
		texture.wrapS = THREE.ClampToEdgeWrapping;
		texture.wrapT = THREE.ClampToEdgeWrapping;
		texture.unpackAlignment = 1;
		texture.needsUpdate = true;

		this.setVolumeTexture(texture);
	}

	setVolumeTextureBlend(texture, blendDuration = 1000) {
		const uniforms = this.volumeMaterial.uniforms;
		uniforms.map2.value = uniforms.map.value;
		uniforms.map.value = texture;
		uniforms.blendT.value = 1;
		animate(uniforms.blendT, {
			value: [1, 0],
			duration: blendDuration,
			ease: 'linear',
		});
	}

	setVolumeTexture(texture) {
		const uniforms = this.volumeMaterial.uniforms;
		uniforms.map2.value = uniforms.map.value;
		uniforms.map.value = texture;
		uniforms.blendT.value = 0;
	}

	setVolumeColorRamp(colorramp) {
		const uniforms = this.volumeMaterial.uniforms;
		uniforms.colorsMap.value = colorramp;
	}

	enableHightWindMask(threshold = 0.5) {
		this.hihgWindMask.windTexture = this.windTexture;
		this.hihgWindMask.threshold = threshold;
		this.volumeMaterial.uniforms.highWindMaskMap.value = this.hihgWindMask.texture;
		this.hihgWindMask.on.textureBuild.add(() => {
			this.volumeMaterial.uniforms.highWindMaskMap.value = this.hihgWindMask.texture;
		});
	}

	disableHightWindMask() {
		this.volumeMaterial.uniforms.highWindMaskMap.value = null;
		this.hihgWindMask.clearTexture();
		this.hihgWindMask.on.textureBuild.detachAll();
	}

	_createVolumeMaterial() {
		return new THREE.ShaderMaterial({
			transparent: true,
			depthTest: false,
			side: THREE.BackSide,

			uniforms: {
				// ******Map*******
				map: { value: null },
				map2: { value: null }, // 第二张体积贴图, 用来过渡
				blendT: { value: 0 }, // 过渡参数
				colorsMap: {
					/* 颜色映射贴图 */
					// @ts-ignore
					value: this.options.colortexture ? this.options.colortexture : WIND_COLOR_TEXTURE,
				},
				maskMap: {
					value: whiteTex,
				},
				highWindMaskMap: { value: null },
				depthMap: {
					value: null,
				},
				// ******Option*******
				power: { value: 1 },
				steps: { value: 64 },
				jitter: { value: 1 },
				density: { value: 24 },
				start: { value: 0 },
				end: { value: 1.0 },
				clipValue: { value: 0 },
				clipDirection: { value: new THREE.Vector3(0, 0, 1) },
				clipFlip: { value: false },
				u_colorconfig_maxspeed: {
					value: this.options.configmaxwind ? this.options.configmaxwind : 24,
				},
			},
			vertexShader: VolumeShader.vertex,
			fragmentShader: VolumeShader.fragment,
		});
	}

	_addDepthPass() {
		this.depthScene = this.options.layer.getScene();
		// const buildings = this.options.layer.getScene().children.filter((v) => {
		// 	return v.name && v.name.indexOf('建筑') > -1;
		// });
		// buildings.forEach((v) => {
		// 	v.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
		// 	// v.material.transparent = true;
		// 	// v.material.opacity = 1;
		// 	// v.material.needsUpdate = true;
		// 	// v.removeFromParent();
		// 	// this.depthScene.add(v.clone(true));
		// });
		const { width, height } = this.options.layer.getThreeRenderer().domElement;
		const rendererTarget = new THREE.WebGLRenderTarget(
			width, //
			height,
		);
		const depthPass = new DepthPass(this.depthScene, this.options.layer.getCamera(), {
			renderTarget: rendererTarget,
		});
		this.depthPass = depthPass;
		this.volumeMaterial.uniforms.depthMap.value = this.depthPass.texture;
	}

	_animation() {
		this.getObject3d().visible = false;
		const noVolumeList = Tags.findAllByRoot(this.object3d, 'noVolume');
		noVolumeList.forEach((e) => {
			e.userData.visible = e.visible;
			e.visible = false;
		});
		// @ts-ignore
		if (this.volumeBoxMesh.visible) {
			this.depthPass.render(this.options.layer.getThreeRenderer(), null, null);
		}
		this.getObject3d().visible = true;
		noVolumeList.forEach((e) => (e.visible = e.userData.visible));
		// @ts-ignore
		this.volumeMaterial.uniforms.depthMap.value = this.depthPass.texture;
	}
}
