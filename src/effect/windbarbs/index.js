import {
	Box3,
	Vector3,
	PlaneGeometry,
	TextureLoader,
	InstancedMesh,
	ShaderMaterial,
	DoubleSide,
	Group,
	Mesh,
	MeshBasicMaterial,
	Matrix4,
	Euler,
	Quaternion,
	Vector2,
	Data3DTexture,
	LinearFilter,
	RGBAFormat,
	UnsignedByteType,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	CanvasTexture,
	BufferGeometry,
	LineBasicMaterial,
	Line,
} from 'three';
// import { math_getPolygonAreaCenter, math_getPolygonCentroid } from "../utils/mathUtils";
//   import { GUI } from "three/examples/jsm/libs/lil-gui.module.min";
import { utilsMultiplies } from '../../utils';
import { MiniSignal } from 'mini-signals';

const _v3 = new Vector3();
const lodCount = 5;
let needsUpdateLod = true;

const params = {
	distance: 0,
	levels: [200, 400, 600, 800, 1000],
	zLevel: 110,
	showType: 'text',
	myButton: () => {
		// needsUpdateLod = true;
		params.levels = [];
		for (let i = 0; i < lodCount; i++) {
			params.levels.push(params[`Level ${i + 1}`]);
		}

		params.levels.sort((a, b) => a - b);
	},
};

const ShowType = ['icon', 'text'];

export default class WindBarb {
	constructor({ layer, windData, controls }, heightscale) {
		// 风图
		// this.windtexture = new Data3DTexture(windData.image, windData.NumLongitude, windData.NumLatitude, windData.AltitudeLevels);
		// // this.windtexture.format = RGBAFormat;
		// this.windtexture.minFilter = LinearFilter;
		// this.windtexture.magFilter = LinearFilter;
		// this.windtexture.type = UnsignedByteType;
		// this.windtexture.unpackAlignment = 1;
		// this.windtexture.needsUpdate = true;
		// 风速羽图
		this.windbarbsTextures = new TextureLoader().load(`./data/wind/sourse/windbarbs.png`);
		this.windbarbsTextures.anisotropy = 16;
		this.helpers = [];
		this.zLevels = {};
		this.sliceGroups = {};
		this.targetZLevel = null;
		this.on = Object.freeze({
			windDataChanged: new MiniSignal(),
			disposed: new MiniSignal(),
		});

		// 父对象
		this.parent = layer.getScene();
		this.renderer = layer.getThreeRenderer();
		// 目标组
		this.target = new Group();
		this.target.height = 1000;
		this.parent.add(this.target);

		// 每一层相差高度
		this.heightscale = heightscale;

		// 是否贴地
		this.isClampGround = false;

		// 裁剪间隔
		this.clipStep = 50;
		// 裁剪层数
		this.clipLayerCount = 7;
		this.multimode = false;
		this.MAX_POLYGON_VERTS = 4;
		// 块缓存加速lod生成
		this.windDataCacheMap = new Map();

		this.createCanvasTexture();
		this.createMaterial();

		// 默认图标模式
		this._showType = 'icon';

		if (controls) this.controls = controls;

		// 设置当前风数据
		this.windData = windData;

		this.threeLayer = layer;
		this.setCropDefins(true);

		// this.render();
	}

	set umask(value) {
		this._umask = value;
		if (this.materialWindBard?.uniforms?.u_mask) {
			this.materialWindBard.uniforms.u_mask.value = this.umask;
		}
		if (this.materialWindTxt?.uniforms?.u_mask) {
			this.materialWindTxt.uniforms.u_mask.value = this.umask;
		}
	}

	get umask() {
		return this._umask;
	}

	// 设置显示的类型
	set showType(value) {
		if (!ShowType.includes(value) || this._showType === value) return;
		// 释放内存
		this.material.dispose();
		this._showType = value;

		// 重置材质
		Object.keys(this.zLevels).forEach((el) => {
			this.zLevels[el].children.forEach((el2) => {
				if (el2.material) el2.material = this.material;
			});
		});

		this.setCropDefins(true);
	}

	get showType() {
		return this._showType;
	}

	// 图标|文字
	get material() {
		if (this.showType === 'icon') return this.materialWindBard;
		else if (this.showType === 'text') return this.materialWindTxt;
	}

	createMaterial() {
		this.materialWindBard = new MeshBasicMaterial({
			// color: 0xff0000
			transparent: true,
			// side: DoubleSide,
			map: this.windbarbsTextures,
			name: 'windBarb',
			color: 0x000000,
		});

		this.materialWindBard.defines = {
			...this.materialWindBard.defines,
			windBarbSegment: 0.08333333333333333,
			// MAX_POLYGON_VERTS: 16
		};

		this.materialWindBard.onBeforeCompile = (shader) => {
			// console.log(shader.vertexShader);
			// console.log(shader.fragmentShader);

			// shader.uniforms.baseWindTex = { value: this.windtexture }
			shader.uniforms.windSize = { value: this.size };
			// shader.uniforms.speedMax = { value: this.windData.SpeedMax }
			this.materialWindBard.uniforms = shader.uniforms;
			// shader.uniforms.u_polygonSize = { value: this.u_polygonSize || 0 };
			shader.uniforms.u_mask = { value: this.umask || null };
			shader.uniforms.u_range = { value: this.u_range || [] };
			shader.vertexShader = shader.vertexShader.replace(
				`void main() {`,
				`
            precision highp sampler3D;
            precision highp float;
            // varying vec4 instancePosition;
            // varying vec4 vWindData;
            // uniform sampler3D baseWindTex;
            uniform vec3 windSize;
            attribute float instanceWindOffset;
            varying float vWindOffset;
            // varying vec4 vWorldInstancePosition;
            
            // uniform int u_polygonSize;
			uniform vec2 u_range[2];
            uniform sampler2D u_mask;
            
            bool pointInPolygon(vec2 pt) {
				bool inside = false;
				vec2 pointuv = vec2((pt.x-u_range[0].x) / (u_range[1].x - u_range[0].x), (pt.y-u_range[0].y) / (u_range[1].y - u_range[0].y));
				vec4 maskcolor = texture2D(u_mask, pointuv);
				if (maskcolor.a > 0.5) {
					inside = !inside;
				}
                return inside;
            }
            
            void main() {
            `,
			);

			shader.vertexShader = shader.vertexShader.replace(
				`#include <project_vertex>`,
				`
            vec4 mvPosition = vec4( transformed, 1.0 );

            #ifdef USE_BATCHING
            
                mvPosition = batchingMatrix * mvPosition;
            
            #endif
            
            #ifdef USE_INSTANCING
                vec4 wPos = modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0, 1.0);
                #ifdef USE_CROP
                    bool inPolygon = pointInPolygon(wPos.xy);
                    if (inPolygon) {
                        mvPosition = instanceMatrix * mvPosition;
                    } else {
                        mvPosition = vec4(1e6, 1e6, 1e6, 1.0);
                    }
                #else
                    mvPosition = instanceMatrix * mvPosition;
                #endif

                vWindOffset = instanceWindOffset;
                
            #endif
            
            // vec3 windUv = vec3(((mvPosition.x / (windSize.x / 2.)) + 1.) / 2., ((mvPosition.y / (windSize.y / 2.)) + 1.) /2., 110. / 301. );
            // vec3 windUv = vec3(((instancePosition.x / (windSize.x / 2.)) + 1.) / 2., ((instancePosition.y / (windSize.y / 2.)) + 1.) /2., 110. / 301. );
            // vec3 windUv = vec3(vMapUv, 110. / 301.);
            // vec4 windData = texture(baseWindTex, windUv);
            // vWindData = windData;
            
            mvPosition = modelViewMatrix * mvPosition;
            
            gl_Position = projectionMatrix * mvPosition;
            
            `,
			);

			shader.fragmentShader = shader.fragmentShader.replace(
				`void main() {`,
				`
            precision highp sampler3D;
            precision highp float;
            // uniform sampler3D baseWindTex;
            uniform vec3 windSize;
            // varying vec4 instancePosition;
            // varying vec4 vWindData;
            varying float vWindOffset;
            // varying vec4 vWorldInstancePosition;
           
            void main() {
            `,
			);
			shader.fragmentShader = shader.fragmentShader.replace(
				`#include <map_fragment>`,
				`
            #ifdef USE_MAP
            // vec3 windUv = vec3(((instancePosition.x / (windSize.x / 2.)) + 1.) / 2., ((instancePosition.y / (windSize.y / 2.)) + 1.) /2., 110. / 301. );
            // vec3 windUv = vec3(((instancePosition.x / (windSize.x / 2.)) + 1.) / 2., ((instancePosition.y / (windSize.y / 2.)) + 1.) /2., 110. / 301. );
            // vec3 windUv = vec3(vMapUv, 110. / 301.);
            // vec4 windData = texture(baseWindTex, windUv);
            // float intensity = length(velocity);

            vec4 texel = texture2D( map, vec2(vMapUv.x * windBarbSegment + vWindOffset * windBarbSegment, vMapUv.y) );
            // if (texel.a > 0.0 && texel.r > 0.5) {
            //     diffuseColor.rgb = diffuseColor.rgb ;
            // }
            diffuseColor *= vec4(texel.a);
    
        
            #endif
            `,
			);
		};

		this.materialWindTxt = new MeshBasicMaterial({
			transparent: true,
			// side: DoubleSide,
			map: this.txtTexture,
			name: 'windTxt',
		});

		this.materialWindTxt.defines = {
			...this.materialWindTxt.defines,
			// windTxtSegment: 0.001
			windTxtSegments: null,
		};

		this.materialWindTxt.onBeforeCompile = (shader) => {
			// console.log(shader.vertexShader);
			// console.log(shader.fragmentShader);

			shader.uniforms.windSize = { value: this.size };
			shader.uniforms.u_range = { value: this.u_range || [] };
			shader.uniforms.u_mask = { value: this.umask || null };
			this.materialWindTxt.uniforms = shader.uniforms;

			shader.vertexShader = shader.vertexShader.replace(
				`void main() {`,
				`
            precision highp float;
            uniform vec3 windSize;
            attribute float instanceWindOffset2;
            attribute vec2 instanceTxtWindU;
            varying float vWindOffset;
            varying vec2 vWindTxtU;
			uniform vec2 u_range[2];
            uniform sampler2D u_mask;
            
            bool pointInPolygon(vec2 pt) {
				bool inside = false;
				vec2 pointuv = vec2((pt.x-u_range[0].x) / (u_range[1].x - u_range[0].x), (pt.y-u_range[0].y) / (u_range[1].y - u_range[0].y));
				vec4 maskcolor = texture2D(u_mask, pointuv);
				if (maskcolor.a > 0.5) {
					inside = !inside;
				}
                return inside;
            }
            
            void main() {
            `,
			);

			shader.vertexShader = shader.vertexShader.replace(
				`#include <project_vertex>`,
				`
            vec4 mvPosition = vec4( transformed, 1.0 );

            #ifdef USE_BATCHING
            
                mvPosition = batchingMatrix * mvPosition;
            
            #endif
            
            #ifdef USE_INSTANCING
            
             		vec4 wPos = modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0, 1.0);
								mat4 matNoRot = mat4(
									vec4(length(instanceMatrix[0].xyz) * 1.0, 0.0, 0.0, 0.0),
									vec4(0.0, length(instanceMatrix[1].xyz) * 1.0, 0.0, 0.0),
									vec4(0.0, 0.0, length(instanceMatrix[2].xyz) * 1.0, 0.0),
									vec4(instanceMatrix[3].xyz, 1.0)
                );
                #ifdef USE_CROP
                    bool inPolygon = pointInPolygon(wPos.xy);
                    if (inPolygon) {
												mvPosition = matNoRot * mvPosition;
                    } else {
                        mvPosition = vec4(1e6, 1e6, 1e6, 1.0);
                    }
                #else
										mvPosition = matNoRot * mvPosition;
                #endif
                
                vWindOffset = instanceWindOffset2;
                vWindTxtU = instanceTxtWindU;
                
            #endif
            
            mvPosition = modelViewMatrix * mvPosition;
            
            gl_Position = projectionMatrix * mvPosition;
            
            `,
			);

			shader.fragmentShader = shader.fragmentShader.replace(
				`void main() {`,
				`
            precision highp float;
            uniform vec3 windSize;
            varying float vWindOffset;
            varying vec2 vWindTxtU;
            
            void main() {
            `,
			);
			shader.fragmentShader = shader.fragmentShader.replace(
				`#include <map_fragment>`,
				`
            #ifdef USE_MAP
            
            vec2 seg = vWindTxtU;
            float segU = mix(seg.x, seg.y, vMapUv.x); 
            vec2 uv = vec2(segU, vMapUv.y);
            // vec4 texel = texture2D( map, vec2(vMapUv.x * windTxtSegment + vWindOffset * windTxtSegment, vMapUv.y) );
            vec4 texel = texture2D( map, uv );
            if (texel.a > 0.0 && texel.r < 0.1) {
                texel.rgb = vec3(0.0);
            }
            diffuseColor *= texel;
    
        
            #endif
            `,
			);
		};
	}

	createCanvasTexture() {
		this.textCanvas = document.createElement('canvas');
		this.textCtx = this.textCanvas.getContext('2d');
		const texture = new CanvasTexture(this.textCanvas);
		texture.minFilter = LinearFilter;
		texture.magFilter = LinearFilter;
		texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
		texture.needsUpdate = true;
		this.txtTexture = texture;

		this.textCache = [];

		this.preMergeText();
	}

	generate() {
		for (let i = 0; i < this.split; i++) {
			this.generateZLevel(i);
		}
		// for (let i = 0; i < this.split; i++) {
		//     // this.generateZLevel(i);
		//     this.zLevel = i;
		// }
		// this.preprocessingLOD();
		this.reset();
		this.update();
		if (this.controls) this.initGUI();
	}

	reset() {
		this.zLevel = this._zLevel || 110;
	}

	generateZLevel(zLevel) {
		if (this.zLevels[zLevel]) return this.zLevels[zLevel];
		const group = new Group();
		group.name = zLevel;
		this.zLevels[zLevel] = group;
		return group;
	}

	generateSliceGroup(sx, ex, sy, ey) {
		if (this.sliceGroups[`${sx}_${sy}_${ex}_${ey}`])
			return this.sliceGroups[`${sx}_${sy}_${ex}_${ey}`];
		const group = new Group();
		group.name = `${sx}_${sy}_${ex}_${ey}`;
		this.sliceGroups[`${sx}_${sy}_${ex}_${ey}`] = group;
		return group;
	}

	// render() {
	// 	requestAnimationFrame(this.render.bind(this));
	// 	if (params.levels.length) {
	// 		let level = params.levels.findIndex(threshold => params.distance < threshold);
	// 		if (level === -1) level = lodCount - 1;
	// 		this.update(level);
	// 	}
	// }

	hideLodLevel(targetZLevel = this.targetZLevel) {
		if (this.lodLevel !== undefined && targetZLevel.lodMeshes) {
			targetZLevel.lodMeshes[this.lodLevel].visible = false;
			// lodMeshes[this.currentLevel].helper.visible = false;
		}
	}

	update(lodLevel = 3) {
		if (lodLevel < 0 || lodLevel > lodCount - 1) return;
		if (!this.targetZLevel) return;
		if (!this.multimode) {
			this.hideLodLevel();
			this.lodLevel = lodLevel;
			this.targetZLevel.lodMeshes[lodLevel].visible = true;
		} else {
			this.clipZLevels.forEach((el) => {
				this.hideLodLevel(this.zLevels[el]);
			});
			this.lodLevel = lodLevel;
			this.clipZLevels.forEach((el) => {
				if (this.zLevels[el].lodMeshes) this.zLevels[el].lodMeshes[lodLevel].visible = true;
			});
		}
		// this.lodMeshes[currentLevel].helper.visible = true;
	}

	set windData(value) {
		this.dispose(false);

		this._windData = value;
		const windData = value;
		// 设置风范围
		this.box = new Box3();
		this.box.min.set(windData.minpoint.x, windData.minpoint.y, windData.minpoint.z || 0);
		this.box.max.set(windData.maxpoint.x, windData.maxpoint.y, windData.minpoint.z || 0);
		this.u_range = [
			new Vector2(windData.minpoint.x, windData.minpoint.y),
			new Vector2(windData.maxpoint.x, windData.maxpoint.y),
		];
		this.size = this.box.getSize(new Vector3());
		this.center = this.box.getCenter(new Vector3());

		// 设置组位置
		this.target.position.copy(this.center);
		this.target.position.z = this.windData.height + 0.1;

		// 宽度
		this.width = windData.NumLongitude;
		// 高度
		this.height = windData.NumLatitude;
		// 层数
		this.split = windData.AltitudeLevels;

		// 纵横比
		const ratio = this.size.x / this.width / (this.size.y / this.height);
		const sizeRatio = this.size.x / this.width;
		this.geometrySize = new Vector2(sizeRatio, sizeRatio / ratio);
		// this.geometrySize = new Vector2(sizeRatio, this.heightscale );
		this.geometry = new PlaneGeometry(this.geometrySize.x * 1.0, this.geometrySize.y * 1.0, 1, 1);

		// 重新生成
		this.generate();

		this.on.windDataChanged.dispatch(windData);
	}

	get windData() {
		return this._windData;
	}

	clearTargetZLevel(targetZLevel) {
		this.hideLodLevel(targetZLevel);
		targetZLevel.removeFromParent();
		targetZLevel.children.forEach((el) => {
			if (el.geometry) el.geometry.dispose();
		});
	}

	clearTargetSliceGroup() {
		this.targetSliceGroup.removeFromParent();
		this.targetSliceGroup.children.forEach((el) => {
			if (el.geometry) el.geometry.dispose();
		});
		this.targetSliceGroup = null;
	}

	/**
	 * 设置体数据z层
	 * */
	set zLevel(value) {
		// value = value - 1;
		let lodLevel = this.lodLevel;
		if (!this.multimode) {
			if (this.targetZLevel) {
				this.clearTargetZLevel(this.targetZLevel);
			}
		}
		this.targetZLevel = this.generateZLevel(value);
		this.targetZLevel.visible = true;
		this.target.add(this.targetZLevel);
		this.preprocessingLOD(value);
		const barbheight = this.isClampGround ? 0 : this.heightscale * 1 * value;
		this.targetZLevel.position.z = barbheight;
		if (!this.multimode) {
			this._zLevel = value;
		}

		this.update(lodLevel);
	}

	get zLevel() {
		return this._zLevel;
	}

	// 是否多显示模式，显示多层数据
	set multimode(value) {
		this._multimode = !!value;
	}

	get multimode() {
		return this._multimode;
	}

	// 进入多边形裁剪模式
	enterPolygonCropMode() {
		if (this.multimode) return;
		this.exitSliceMode();
		this.target.clear();
		const zLevels = [];
		const step = this.clipStep;
		const max = this.split;
		const count = this.clipLayerCount;
		for (let i = 0; i < count; i++) {
			if (step * i < max) zLevels.push(step * i);
		}

		this.multimode = true;

		this.clipZLevels = zLevels;

		this.clipZLevels.forEach((value) => {
			this.zLevel = value;
		});

		this.setCropDefins(true);

		if (this.materialWindBard?.uniforms?.u_mask) {
			this.materialWindBard.uniforms.u_mask.value = this.umask;
		}

		if (this.materialWindTxt?.uniforms?.u_mask) {
			this.materialWindTxt.uniforms.u_mask.value = this.umask;
		}
		// 绘制辅助线
		// this.drawHelperLine(path, this.parent);
	}

	// 退出多边形裁剪模式
	exitPolygonCropMode() {
		if (!this.multimode) return;
		this.multimode = false;

		this.clipZLevels.forEach((el) => {
			this.clearTargetZLevel(this.zLevels[el]);
		});

		// 回退原始效果
		this.reset();

		this.setCropDefins(true);
	}

	// 进入切片模式
	enterSliceMode(
		path = [
			{ x: 164974.84845428512, y: 65693.56192887486, z: 2678.01577519067 },
			{ x: 174417.95932459476, y: 65693.56192887486, z: 2678.01577519067 },

			// {x: 168051.23617931182, y: 54759.62990419669, z: 2678.01577519067},
			// {x: 168051.23617931182, y: 71992.82582360876, z: 2678.01577519067}
		],
	) {
		if (path.length !== 2) return;
		if (this.targetSliceGroup) return;

		this.exitPolygonCropMode();

		if (!this.multimode) {
			this.hideLodLevel();
			this.targetZLevel.visible = false;
		} else {
			this.clipZLevels.forEach((el) => {
				this.hideLodLevel(this.zLevels[el]);
			});
		}

		let { width, height, split, size } = this;
		// width = Math.floor(width / 3);
		// height = Math.floor(height / 3);
		// split = Math.floor(split / 3);
		let ex = 1;
		let ey = 1;
		let sx = 0;
		let sy = 0;
		let sz = 0; // 开始的z层
		let ez = split; // 结束的z层
		let minX = this.box.min.x;
		let maxX = this.box.max.x;
		let minY = this.box.min.y;
		let maxY = this.box.max.y;
		let isSliceX = true;
		let sizeZ = 0;
		const heightScale = this.heightscale;
		const widthScale = this.size.x / width;

		if (!this.sliceGeometry) {
			this.sliceGeometry = new PlaneGeometry(this.geometrySize.x, this.heightscale);
		}

		const step = 4;
		let zStep = step;

		if (path[0].x === path[1].x) {
			if ((path[0].x - minX) / (maxX - minX) < 0) return; // 不在体范围内
			// sx = this.worldToIndex(path[0].x, minX, maxX, width);
			sx = Math.floor(window.uniformvalue * width);
			ex = sx + 1;
			sy = this.worldToIndex(path[0].y, minY, maxY, height);
			ey = this.worldToIndex(path[1].y, minY, maxY, height);

			// yz比
			zStep += Math.ceil(this.size.y / (this.heightscale * this.split));
		} else {
			if ((path[0].y - minY) / (maxY - minY) < 0) return; // 不在体范围内
			// sy = this.worldToIndex(path[0].y, minY, maxY, height);
			sy = Math.floor(window.uniformvalue * height);
			ey = sy + 1;
			sx = this.worldToIndex(path[0].x, minX, maxX, height);
			ex = this.worldToIndex(path[1].x, minX, maxX, height);

			// xz比
			zStep += Math.ceil(this.size.x / (this.heightscale * this.split));

			isSliceX = false;
		}

		const cellSize = new Vector3(this.size.x / width, this.size.y / height, heightScale);
		const s = 0.8;
		const windInfos = [];
		const instanceMatrices = [];

		this.targetSliceGroup = this.generateSliceGroup(sx, ex, sy, ey);
		if (!this.targetSliceGroup._signCompleted) {
			for (let z = sz; z < ez; z += zStep) {
				for (let y = sy; y < ey; y += step) {
					for (let x = sx; x < ex; x += step) {
						const { dir, strength } = this.getWindAt(
							x,
							y,
							z,
							this.windData.bufferdata,
							width,
							height,
							split,
						);

						if (strength) {
							let posX = 0.0,
								posY = 0.0,
								posZ = 0.0;
							if (!isSliceX) {
								posY = path[0].y - this.target.position.y + 1;
								posX = -0.5 * size.x + x * cellSize.x + cellSize.x / 2;
							} else {
								posX = path[0].x - this.target.position.x + 1;
								posY = -0.5 * size.y + y * cellSize.y + cellSize.y / 2;
							}

							posZ = cellSize.z * (z - sz) + cellSize.z / 2;

							dir[2] = 0;
							const position = new Vector3(posX, posY, posZ);
							const quat = new Quaternion().setFromUnitVectors(
								new Vector3(0, -1, 0),
								new Vector3().fromArray(dir).normalize(),
							);

							let r1;
							if (!isSliceX) {
								r1 = new Matrix4().makeRotationX(Math.PI / 2);
							} else {
								// r1 = new Matrix4().makeRotationY(Math.PI / 2);

								const euler = new Euler(Math.PI / 2, 0, Math.PI / 2, 'ZYX');
								r1 = new Matrix4().makeRotationFromEuler(euler);
							}

							const r2 = new Matrix4().makeRotationFromQuaternion(quat);

							const matrix = utilsMultiplies(r2, r1);
							// const matrix = r1;
							matrix.scale(
								new Vector3(
									(s * zStep * this.heightscale) / this.geometrySize.y,
									s * zStep,
									s * zStep,
								),
							);
							matrix.setPosition(position);
							r1.setPosition(position);

							// const scale = new Vector3(s, s, s);
							// const matrix = new Matrix4().compose(position, new Quaternion(), scale);

							instanceMatrices.push(matrix);
							windInfos.push({
								direction: dir,
								strength: strength,
							});
						}
					}
				}
			}

			const instance = this.createInstance({ instanceMatrices, windInfos }, this.sliceGeometry);
			this.targetSliceGroup.add(instance);
			this.targetSliceGroup._signCompleted = true;
		}
		this.targetSliceGroup.visible = true;
		this.target.add(this.targetSliceGroup);
		this.setCropDefins(false);
	}

	worldToIndex(value, min, max, length) {
		let val = (value - min) / (max - min);
		if (val < 0) val = 0;
		if (val > 1) val = 1;
		return Math.floor(val * length);
	}

	// 退出切片模式
	exitSliceMode() {
		this.setCropDefins(true);
		if (!this.targetSliceGroup) return;
		this.clearTargetSliceGroup();
		this.reset();
	}

	setCropDefins(bool) {
		this.material.defines.USE_CROP = bool;
		this.material.needsUpdate = true;
	}

	drawHelperLine(path, scene, color = 0xff6600) {
		if (!Array.isArray(path) || path.length < 2) return;
		let points = path.map(([x, y, z]) => new Vector3(x, y, z));

		if (
			points.length > 2 &&
			(points[0].x !== points[points.length - 1].x || points[0].y !== points[points.length - 1].y)
		) {
			points.push(points[0]);
		}
		const geometry = new BufferGeometry().setFromPoints(points);
		const material = new LineBasicMaterial({ color, linewidth: 2, depthTest: false });
		const line = new Line(geometry, material);

		scene.add(line);

		return line;
	}

	preprocessingLOD(zLevel = 110) {
		if (this.targetZLevel._signPreCompleted) return;
		this.targetZLevel.lodMatrices = [];
		this.targetZLevel.lodMeshes = [];
		this.textCache = [];
		const cellSize = this.geometrySize;
		for (let i = 0; i < lodCount; i++) {
			this.targetZLevel.lodMatrices[i] = this.populateLOD(
				i,
				cellSize,
				this.size,
				this.windData.bufferdata,
				this.width,
				this.height,
				this.split,
				zLevel,
			);
			// const instanceMatrices = this.targetZLevel.lodMatrices[i].instanceMatrices;

			this.targetZLevel.lodMeshes[i] = this.createInstance(this.targetZLevel.lodMatrices[i]);

			// 设置渲染顺序，确保从后向前渲染
			this.targetZLevel.lodMeshes[i].renderOrder = 101; // 设置为大于色斑图层的值

			// 设置材质属性
			if (this.material.isMeshBasicMaterial) {
				this.material.depthTest = true;
				this.material.depthWrite = true;
				this.material.alphaTest = 0.5;
				this.material.transparent = true;
				this.material.side = THREE.FrontSide;
				this.material.needsUpdate = true;
			}
			this.targetZLevel.add(this.targetZLevel.lodMeshes[i]);
			this.targetZLevel.lodMeshes[i].visible = false;
		}
		this.targetZLevel._signPreCompleted = true;
	}

	createInstance(data, geometry = this.geometry) {
		const instance = new InstancedMesh(geometry, this.material, data.instanceMatrices.length);
		this.addCustomInstancedAttribute(instance, data, geometry);

		instance.renderOrder = 1;

		for (let j = 0; j < data.instanceMatrices.length; j++) {
			instance.setMatrixAt(j, data.instanceMatrices[j]);
		}

		return instance;
	}

	// 添加自定义实例属性
	addCustomInstancedAttribute(mesh, data, geometry = this.geometry) {
		const instanceCount = mesh.count;
		let customAttributeArray = new Float32Array(instanceCount);
		// let customAttributeArray2 = new Float32Array(instanceCount);
		// let instanceTxtWindId = new Array(instanceCount);
		let instanceTxtWindU = new Float32Array(instanceCount * 2);
		for (let i = 0; i < instanceCount; i++) {
			customAttributeArray[i] = this.getWindOffset(data.windInfos[i].strength);
			// const key = parseInt(data.windInfos[i].strength * 100) / 100;
			// const key = Math.round(data.windInfos[i].strength*10)/10;
			const key = Math.round(data.windInfos[i].strength);
			if (!this.textCache.includes(key)) {
				this.textCache.push(key);
				// this.mergeText(this.textCache.length - 1, key);
			}
			// customAttributeArray2[i] = this.textCache.findIndex(el => el === key);
			// instanceTxtWindId[i] = this.textCache.findIndex(el => el === key);
			if (this.windTxtSegments[key - 1]) {
				instanceTxtWindU[i * 2] = this.windTxtSegments[key - 1][0];
				instanceTxtWindU[i * 2 + 1] = this.windTxtSegments[key - 1][1];
			}
		}

		const geometryInstanced = new InstancedBufferGeometry();
		geometryInstanced.instanceCount = instanceCount;
		geometryInstanced.copy(geometry);
		mesh.geometry = geometryInstanced;

		mesh.geometry.setAttribute(
			`instanceWindOffset`,
			new InstancedBufferAttribute(customAttributeArray, 1),
		);
		// mesh.geometry.setAttribute(`instanceWindOffset2`, new InstancedBufferAttribute(customAttributeArray2, 1));
		// mesh.geometry.instanceTxtWindId = instanceTxtWindId;
		mesh.geometry.setAttribute(
			`instanceTxtWindU`,
			new InstancedBufferAttribute(instanceTxtWindU, 2),
		);
	}

	mergeText() {
		const dpr = window.devicePixelRatio || 1;
		const keys = Object.values(this.textCache);
		const maxTileH = 32 * dpr;
		const maxTileW = 64 * dpr;

		const fontFamily = `'Verdana', 'Arial Black', Arial, 'Helvetica Neue', sans-serif`;
		let fontSizes = [];
		let tileWidths = [];

		keys.forEach((txt) => {
			// 二分法找最大字号
			let min = 8 * dpr,
				max = maxTileH,
				best = min;
			let ctx = this.textCtx;
			while (min <= max) {
				let mid = Math.floor((min + max) / 2);
				ctx.font = `${mid}px ${fontFamily}`;
				let metrics = ctx.measureText(txt);
				let w = metrics.width;
				if (w <= maxTileW * 0.9 && mid <= maxTileH * 0.9) {
					// 预留10%边距
					best = mid;
					min = mid + 1;
				} else {
					max = mid - 1;
				}
			}
			fontSizes.push(best);
			ctx.font = `${best}px ${fontFamily}`;
			let finalW = ctx.measureText(txt).width;
			tileWidths.push(finalW);
		});

		// 拓宽边界
		const TILE_WS = tileWidths.map((w) => Math.ceil(w + 8 * dpr));
		const canvasW = TILE_WS.reduce((a, b) => a + b, 0);
		const canvasH = maxTileH;

		this.textCanvas.width = canvasW;
		this.textCanvas.height = canvasH;

		const ctx = this.textCtx;
		ctx.setTransform(1, 0, 0, 1, 0, 0);

		let xOffset = 0;
		keys.forEach((txt, idx) => {
			ctx.font = `${fontSizes[idx]}px ${fontFamily}`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillStyle = '#ffffff';

			let tileW = TILE_WS[idx];
			let centerX = xOffset + tileW / 2;
			let centerY = canvasH / 2;
			ctx.fillText(txt, centerX, centerY, tileW);
			xOffset += tileW;
		});

		// this.materialWindTxt.defines.windTxtSegment = 1 / keys.length;

		// add instanceUV
		const windTxtSegments = TILE_WS.map((w, idx) => {
			let start = TILE_WS.slice(0, idx).reduce((a, b) => a + b, 0) / canvasW;
			let end = (TILE_WS.slice(0, idx).reduce((a, b) => a + b, 0) + w) / canvasW;
			return [start, end];
		});

		for (let i = 0; i < lodCount; i++) {
			const instanceCount = this.targetZLevel.lodMeshes[i].count;

			const instanceTxtWindU = new Float32Array(instanceCount * 2);
			const instanceTxtWindId = this.targetZLevel.lodMeshes[i].geometry.instanceTxtWindId;
			// let offset = 0;
			for (let idx = 0; idx < instanceCount; idx++) {
				const curUv = windTxtSegments[instanceTxtWindId[idx]];
				instanceTxtWindU[idx * 2] = curUv[0];
				instanceTxtWindU[idx * 2 + 1] = curUv[1];
			}
			this.targetZLevel.lodMeshes[i].geometry.setAttribute(
				`instanceTxtWindU`,
				new InstancedBufferAttribute(instanceTxtWindU, 2),
			);
		}
	}

	preMergeText() {
		const dpr = window.devicePixelRatio || 1;
		const keys = Object.values([...Array(200)].map((_, i) => i + 1));
		const maxTileH = 28 * dpr;
		const maxTileW = 64 * dpr;

		const fontFamily = `'Verdana', 'Arial Black', Arial, 'Helvetica Neue', sans-serif`;
		let fontSizes = [];
		let tileWidths = [];

		keys.forEach((txt) => {
			// 二分法找最大字号
			let min = 8 * dpr,
				max = maxTileH,
				best = min;
			let ctx = this.textCtx;
			while (min <= max) {
				let mid = Math.floor((min + max) / 2);
				ctx.font = `${mid}px ${fontFamily}`;
				let metrics = ctx.measureText(txt);
				let w = metrics.width;
				if (w <= maxTileW * 0.9 && mid <= maxTileH * 0.9) {
					// 预留10%边距
					best = mid;
					min = mid + 1;
				} else {
					max = mid - 1;
				}
			}
			fontSizes.push(best);
			ctx.font = `${best}px ${fontFamily}`;
			let finalW = ctx.measureText(txt).width;
			tileWidths.push(finalW);
		});

		// 拓宽边界
		const TILE_WS = tileWidths.map((w) => Math.ceil(w + 8 * dpr));
		const canvasW = TILE_WS.reduce((a, b) => a + b, 0);
		const canvasH = maxTileH;

		this.textCanvas.width = canvasW;
		this.textCanvas.height = canvasH;

		const ctx = this.textCtx;
		ctx.setTransform(1, 0, 0, 1, 0, 0);

		let xOffset = 0;
		keys.forEach((txt, idx) => {
			ctx.font = `${fontSizes[idx]}px ${fontFamily}`;

			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';

			let tileW = TILE_WS[idx];
			let centerX = xOffset + tileW / 2;
			let centerY = canvasH / 2;

			// 关闭阴影，画描边
			ctx.shadowColor = 'transparent';
			ctx.shadowBlur = 0;
			ctx.lineWidth = 4 * dpr;
			ctx.strokeStyle = 'rgb(28,28,28)';
			ctx.strokeText(txt, centerX, centerY, tileW);

			// 开启阴影，画填充
			ctx.shadowColor = 'rgba(0,0,0, 0.8)';
			ctx.shadowBlur = 4 * dpr;
			ctx.shadowOffsetX = 4 * dpr;
			ctx.shadowOffsetY = 4 * dpr;
			ctx.fillStyle = '#ffffff';
			ctx.fillText(txt, centerX, centerY, tileW);

			ctx.shadowColor = 'transparent';
			ctx.shadowBlur = 0;
			ctx.shadowOffsetX = 0;
			ctx.shadowOffsetY = 0;

			xOffset += tileW;
		});

		// add instanceUV
		this.windTxtSegments = TILE_WS.map((w, idx) => {
			let start = TILE_WS.slice(0, idx).reduce((a, b) => a + b, 0) / canvasW;
			let end = (TILE_WS.slice(0, idx).reduce((a, b) => a + b, 0) + w) / canvasW;
			return [start, end];
		});
	}

	// 根据风强度获取在风速图上的偏移
	getWindOffset(windSpeed) {
		let offset = Math.ceil(windSpeed / 2) - 1;
		if (offset < 0) offset = 0;
		if (offset > 11) offset = 11;
		return offset;
	}

	createHelper(level) {
		const step = this.getStep(level);
		const helper = new Mesh(
			new PlaneGeometry(this.size.x, this.size.y, this.width / step, this.height / step),
			new MeshBasicMaterial({
				color: 0x00ff00,
				wireframe: true,
			}),
		);
		helper.visible = false;
		this.helpers.push(helper);
		this.target.add(helper);

		return helper;
	}

	// populateLOD(level, cellSize, size) {
	//     const step = Math.pow(2, level);
	//     // const step = level + 1;
	//     const scale = step;
	//     let instanceMatrices = [];
	//     for (let x = 0; x < this.windData.width; x += step) {
	//         for (let y = 0; y < this.windData.height; y += step) {
	//             const matrix = new Matrix4();
	//
	//             const posY = -0.5 * size.y + y * cellSize.y + cellSize.y / 2;
	//             const posX = -0.5 * size.x + x * cellSize.x + cellSize.x / 2;
	//
	//             const position = new Vector3(posX, posY, 0);
	//             // const rotation = new Euler(0, 0, directionMap[y][x]); // 方向旋转
	//             // const scaleVec = new Vector3(scale, scale, 1); // 放大倍数
	//             const scaleVec = new Vector3(1, 1, 1); // 放大倍数
	//
	//             matrix.compose(position, new Quaternion(), scaleVec);
	//             instanceMatrices.push(matrix);
	//         }
	//     }
	//
	//     return instanceMatrices;
	// }

	/**
	 * windData: TypedArray (Float32Array/Uint8Array...)，长度 = width * height * depth * 4
	 * width, height, depth: windData体的尺寸
	 * cellSize: {x, y}
	 * size: {x, y}
	 * zLayer: 采样的层数
	 */
	populateLOD(zLevel, cellSize, size, windData, width, height, depth, zLayer = 0) {
		const step = this.getStep(zLevel);
		const instanceMatrices = [];
		const windInfos = [];
		const s = step * 0.8;

		for (let x = 0; x < width; x += step) {
			for (let y = 0; y < height; y += step) {
				// 聚合block
				const result = this.aggregateBlock(
					windData,
					width,
					height,
					depth,
					x,
					y,
					step,
					zLayer,
					cellSize,
					size,
				);

				if (result.strength) {
					// 位置
					const position = new Vector3(result.position[0], result.position[1], 0);
					// 旋转
					// const angle = Math.atan2(result.direction[1], result.direction[0]);
					// // // const angle = -Math.PI / 2;
					// const quat = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle);

					// const quat = new Quaternion().setFromUnitVectors(
					// 	new Vector3(0, 1, 0),
					// 	new Vector3(result.direction[0], result.direction[1], 0.0).normalize(),
					// );

					// const quat = new Quaternion();
					let angleRad = Math.atan2(result.direction[0], result.direction[1]); // 注意是 atan2(y, x) → atan2(u, v)
					// let angleDeg = angleRad * (180 / Math.PI);
					// if (angleDeg < 0) angleDeg += 360;
					// const radians = THREE.MathUtils.degToRad(angleDeg);
					const quat = new Quaternion()
						.setFromAxisAngle(
							new THREE.Vector3(0, 0, 1), // Z 轴
							-angleRad, // 旋转角度（弧度）
						)
						.multiply(
							new THREE.Quaternion().setFromAxisAngle(
								new THREE.Vector3(0, 0, 1), // Z 轴
								Math.PI,
							),
						);

					// const quat = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), new Vector3(0.0,-1.0,0.0).normalize())

					const scale = new Vector3(s, s, s);
					const matrix = new Matrix4().compose(position, quat, scale);

					instanceMatrices.push(matrix);
					windInfos.push({
						direction: result.direction,
						strength: result.strength,
					});
				}
			}
		}
		return { instanceMatrices, windInfos };
	}

	getStep(level) {
		return Math.pow(2, level);
		// return  (level + 1) * 2;
	}

	/**
	 * windData: TypedArray (Float32Array/Uint8Array...)，长度 = width * height * depth * 4
	 * width, height, depth: 数据体的尺寸
	 * x, y, zLayer: 要访问的坐标
	 * 返回结构: { dir: [x, y], strength: a }
	 */
	getWindAt(x, y, zLayer, windData, width, height, depth) {
		if (this.windDataCacheMap.has(`${x}_${y}_${zLayer}`))
			return this.windDataCacheMap.get(`${x}_${y}_${zLayer}`);
		// Clamp输入，防止越界
		x = Math.max(0, Math.min(width - 1, x));
		y = Math.max(0, Math.min(height - 1, y));
		zLayer = Math.max(0, Math.min(depth - 1, zLayer));

		// ✅ 翻转 Y 轴方向
		// const flippedY = height - 1 - y;

		const idx = ((zLayer * height + y) * width + x) * 4;
		// const idx = ((zLayer * height + y) * width + x) * 4;

		// 假定值已经归一化
		const r = windData[idx] / 255;
		const g = windData[idx + 1] / 255;
		const b = windData[idx + 2] / 255;
		const a = (windData[idx + 3] / 255) * this.windData.SpeedMax;
		// 归一化到[-1,1]
		const dir = [r * 2 - 1, g * 2 - 1, b * 2 - 1];
		const obj = { dir, strength: a };
		this.windDataCacheMap.set(`${x}_${y}_${zLayer}`, obj);
		return obj;
	}

	aggregateBlock(windData, width, height, depth, x0, y0, step, zLayer, cellSize, size) {
		let sumX = 0,
			sumY = 0,
			sumStrength = 0,
			count = 0;
		const bins = {};
		const allDirs = [];
		let maxBin = null,
			maxBinCount = 0,
			centerX = 0,
			centerY = 0;
		let modalDir;

		const positions = [];
		// 计算重心
		for (let i = 0; i < step; i++) {
			for (let j = 0; j < step; j++) {
				const xi = x0 + i,
					yj = y0 + j;
				if (xi >= width || yj >= height) continue;
				const posY = -0.5 * size.y + yj * cellSize.y + cellSize.y / 2;
				const posX = -0.5 * size.x + xi * cellSize.x + cellSize.x / 2;
				centerX += posX;
				centerY += posY;
				count++;
				positions.push({
					x: posX,
					y: posY,
				});
			}
		}
		centerX /= count;
		centerY /= count;

		// const center = math_getPolygonCentroid(positions);
		let strengths = [];
		count = 0;
		for (let i = 0; i < step; i++) {
			for (let j = 0; j < step; j++) {
				const xi = x0 + i,
					yj = y0 + j;
				if (xi >= width || yj >= height) continue;
				const { dir, strength } = this.getWindAt(xi, yj, zLayer, windData, width, height, depth);
				const posY = -0.5 * size.y + yj * cellSize.y + cellSize.y / 2;
				const posX = -0.5 * size.x + xi * cellSize.x + cellSize.x / 2;

				// 只统计有风区域
				if (strength) {
					sumStrength += strength;
					if (step === 16) {
						strengths.push(strength);
					}
					// 风向分箱
					const angle = Math.atan2(dir[1], dir[0]);
					const bin = Math.round((angle * 180) / Math.PI);
					// const bin = angle * 180 / Math.PI;
					bins[bin] = (bins[bin] || 0) + 1;
					if (bins[bin] > maxBinCount) {
						maxBinCount = bins[bin];
						maxBin = bin;
						modalDir = dir;
					}
					allDirs.push({ dir, pos: [posX, posY] });
					count++;
				}
			}
		}
		// if (step === 16 && count) {
		//     console.log( strengths, count,  sumStrength / count);
		// }
		// modalDir = [Math.cos(maxBin * Math.PI / 180), Math.sin(maxBin * Math.PI / 180)];
		const len = Object.keys(bins).length;
		if (len) {
			if (len === 1) {
				// 全部方向一样，则取离重心最近的
				let minDist = Infinity;
				for (const d of allDirs) {
					const dx = d.pos[0] - centerX,
						dy = d.pos[1] - centerY;
					const dist = dx * dx + dy * dy;
					if (dist < minDist) {
						minDist = dist;
						modalDir = d.dir;
					}
				}
			} else {
				// 出现多个最大bin，选离重心最近的
				const maxBins = [];
				for (const [bin, cnt] of Object.entries(bins)) {
					if (cnt === maxBinCount) maxBins.push(Number(bin));
				}
				let minDist = Infinity;
				for (const d of allDirs) {
					const angle = Math.atan2(d.dir[1], d.dir[0]);
					const bin = Math.round((angle * 180) / Math.PI);
					if (maxBins.includes(bin)) {
						const dx = d.pos[0] - centerX,
							dy = d.pos[1] - centerY;
						const dist = dx * dx + dy * dy;
						if (dist < minDist) {
							minDist = dist;
							modalDir = d.dir;
						}
					}
				}
			}
		}

		const avgStrength = sumStrength / count;

		return {
			position: [centerX, centerY],
			direction: modalDir,
			strength: avgStrength,
		};
	}

	initGUI() {
		const gui = new GUI();
		const distanceController = gui.add(params, 'distance').name('Camera Distance');
		distanceController.domElement.querySelector('input').setAttribute('readonly', true); // 禁止输入
		distanceController.domElement.querySelector('input').style.backgroundColor = '#7a7a7a';
		distanceController.domElement.querySelector('input').style.color = '#ffffff';
		gui.domElement.style.left = 0;
		const scope = this;
		function updateDistance() {
			params.distance = scope.controls.object.position.distanceTo(
				windBarb.target.getWorldPosition(_v3),
			);
			distanceController.updateDisplay();
		}

		this.controls.addEventListener('change', updateDistance);
		// this.controls.addEventListener('change', this.render.bind(this));

		// level
		for (let i = 0; i < lodCount; i++) {
			params[`Level ${i + 1}`] = (i + 1) * 200;
			gui.add(params, `Level ${i + 1}`);
		}

		gui.add(params, 'myButton').name('激活');

		gui
			.add(params, 'zLevel')
			.min(0)
			.max(this.split)
			.step(1)
			.onChange((value) => {
				scope.zLevel = value;
			});

		gui
			.add(params, 'showType')
			.options(ShowType)
			.onChange((value) => {
				scope.showType = value;
			});

		window.params = params;
	}

	/**
	 * 释放内存
	 * retainMaterial是否不释放材质缓存
	 * */
	dispose(retainMaterial = false) {
		if (this.geometry) this.geometry.dispose();
		if (this.windtexture) {
			this.windtexture.dispose();
			this.windtexture.image = null;
		}

		if (!retainMaterial) {
			if (this.material) this.material.dispose();
			if (this.windbarbsTextures) this.windbarbsTextures.dispose();
			if (this.txtTexture) this.txtTexture.dispose();
		}

		if (this.helpers) {
			this.helpers.forEach((el) => {
				el.geometry.dispose();
				el.material.dispose();
			});
		}

		this.disposeZlevels(retainMaterial);

		this.textCache = [];
		this.windDataCacheMap.clear();
	}

	disposeZlevels(retainMaterial) {
		Object.keys(this.zLevels).forEach((el) => {
			this.zLevels[el].traverse((el2) => {
				if (el2.isMesh) {
					el2.geometry.dispose();
					if (!retainMaterial) el2.material.dispose();
				}
			});

			this.zLevels[el].lodMeshes = null;
			this.zLevels[el].lodMatrices = null;
			this.zLevels[el].clear();
			this.zLevels[el]._signPreCompleted = false;
		});
	}

	/**
	 * 完全销毁
	 * */
	destroy() {
		this.dispose();
		this.windData = null;
		this.textCanvas = null;
		this.textCtx = null;
		this.target = null;
		this.targetZLevel = null;
		this.txtTexture = null;
		this.windbarbsTextures = null;
		this.windTxtSegments = null;
	}
}
