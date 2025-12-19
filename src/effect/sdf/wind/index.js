import * as THREE from 'three';
// import { BaseObject } from "maptalks.three";

// import meshVert from "./shaders/mesh.vert.glsl";
// import meshFrag from "./shaders/mesh.frag.glsl";
// import quadRTVert from "./shaders/quadrt.vert.glsl";
// import updateFrag from "./shaders/update.frag.glsl";
import { handleJson } from './util';

const meshVert = `
uniform sampler2D u_positionTextures[5]; // 存储粒子位置的纹理数组
uniform float u_textureSize; // 纹理的大小
uniform float u_particles_size; // 粒子的大小
uniform float u_xmax; // 粒子在X轴上的最大值
uniform float u_xmin; // 粒子在X轴上的最小值
uniform float u_ymax; // 粒子在Y轴上的最大值
uniform float u_ymin; // 粒子在Y轴上的最小值

attribute float a_index; // 粒子的索引
attribute float a_trailIndex; // 粒子的轨迹索引
attribute float a_opacity; // 粒子的透明度
varying float v_alpha; // 从顶点着色器传递的alpha值
varying float v_opacity; // 从顶点着色器传递的透明度
varying vec2 v_particle_pos; // 从顶点着色器传递的粒子位置

// 解码函数，从纹理中获取粒子的位置
vec4 decode(sampler2D tex, float index, float size) {
    float x = mod(index, size); // 计算在纹理中的X坐标
    float y = floor(index / size); // 计算在纹理中的Y坐标
    vec2 uv = (vec2(x, y) + 0.5) / size; // 计算UV坐标
    vec4 c = texture2D(tex, uv); // 从纹理中获取颜色
    float px = c.r; // 提取X坐标
    float py = c.g; // 提取Y坐标
    v_particle_pos = vec2(px, py); // 设置粒子位置
    return c; // 返回颜色（可以改为三维值）
}

void main() {
    vec4 pos; // 存储粒子位置
    int tIndex = int(a_trailIndex); // 获取轨迹索引

    // 解码粒子的位置
    vec4 pos1 = decode(u_positionTextures[0], a_index, u_textureSize);
    vec4 pos2 = decode(u_positionTextures[1], a_index, u_textureSize);
    vec4 pos3 = decode(u_positionTextures[2], a_index, u_textureSize);
    vec4 pos4 = decode(u_positionTextures[3], a_index, u_textureSize);
    vec4 pos5 = decode(u_positionTextures[4], a_index, u_textureSize);

    // 根据轨迹索引选择相应的位置
    if (tIndex == 0) {
        pos = pos1;
    } else if (tIndex == 1) {
        pos = pos2;
    } else if (tIndex == 2) {
        pos = pos3;
    } else if (tIndex == 3) {
        pos = pos4;
    } else {
        pos = pos5; // 如果没有匹配，使用最后一个位置
    }

    v_alpha = 1.0 - a_trailIndex / 5.0; // 计算alpha值，随着轨迹索引递减()
    v_opacity = a_opacity; // 设置透明度

    // 检查相邻位置的透明度，如果不同则设置为0
    if (pos1.a != pos2.a) {
        v_opacity = 0.0;
    }

    if (pos2.a != pos3.a) {
        v_opacity = 0.0;
    }

    if (pos3.a != pos4.a) {
        v_opacity = 0.0;
    }

    if (pos4.a != pos5.a) {
        v_opacity = 0.0;
    }

    gl_PointSize = u_particles_size; // 设置粒子点的大小
    // 计算真实坐标，将纹理坐标映射到实际坐标
    float truex = pos.r * (u_xmax - u_xmin) + u_xmin;
    float truey = pos.g * (u_ymax - u_ymin) + u_ymin;
    // 计算最终位置并设置
    gl_Position = projectionMatrix * modelViewMatrix * vec4(truex, truey, 1.0, 1.0);
}

`;

const meshFrag = `
precision mediump float;

uniform sampler2D u_wind;
uniform vec2 u_wind_min;
uniform vec2 u_wind_max;
uniform sampler2D u_color_ramp;

varying float v_alpha;
varying float v_opacity;
varying vec2 v_particle_pos;
varying float v_a_index; // 从顶点着色器传递的粒子位置


void main() {
    vec2 windRG = texture2D(u_wind, v_particle_pos).rg;
    // 计算速度与归一化速度值
    vec2 velocity = mix(u_wind_min, u_wind_max, windRG);
    // vec2 velocity = vec2(0.0,1.0);
    float speed_t = length(velocity) / length(u_wind_max);

    // color ramp 查表
    vec2 ramp_pos = vec2(
        floor(16.0 * speed_t) / 16.0,
        fract(16.0 * speed_t)
    );
    vec4 rampColor = texture2D(u_color_ramp, ramp_pos);

    // 当风场 RG 都为 0 时，置 alpha=0
    if (windRG.x == 0.0 && windRG.y == 0.0) {
        rampColor.a = 0.0;
    }
    if (v_opacity < 0.96) discard;
    gl_FragColor = vec4(rampColor.rgb,rampColor.a * v_alpha * v_opacity); // 渐变透明度
}

`;
const quadRTVert = `
// precision mediump float;

// attribute vec2 a_pos;

// varying vec2 v_tex_pos;

// void main() {
//     v_tex_pos = a_pos;
//     gl_Position = vec4(a_pos,0, 1);
// }
precision mediump float;

attribute vec2 a_pos;

varying vec2 v_tex_pos;

void main() {
    v_tex_pos = a_pos;
    gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); // 转换 [0,1] 到 [-1,1]
}`;
const updateFrag = `
precision highp float; // 设置高精度浮点数

uniform sampler2D u_particles; // 粒子纹理，用于获取粒子的位置
uniform sampler2D u_wind; // 风场纹理，用于获取风速
uniform vec2 u_wind_res; // 风场纹理的分辨率
uniform vec2 u_wind_min; // 风速的最小值
uniform vec2 u_wind_max; // 风速的最大值
uniform float u_particles_res; // 粒子纹理的分辨率
uniform float u_rand_seed; // 随机种子，用于生成随机数
uniform float u_speed_factor; // 速度因子，用于调整粒子移动速度
uniform float u_drop_rate; // 粒子重置的基本概率
uniform float u_drop_rate_bump; // 粒子重置概率的增量

varying vec2 v_tex_pos; // 从顶点着色器传递的纹理坐标

// 伪随机数生成器
const vec3 rand_constants = vec3(12.9898, 78.233, 4375.85453); // 随机数的常量
float rand(const vec2 co) {
    float t = dot(rand_constants.xy, co); // 计算随机种子
    return fract(sin(t) * (rand_constants.z + t)); // 返回伪随机数
}

// 风速查找; 使用手动双线性过滤，根据4个相邻像素进行平滑插值
vec2 lookup_wind(const vec2 uv) {
    vec2 trueuv = vec2(uv.x, uv.y); // 真实的UV坐标
    vec2 px = 1.0 / u_wind_res; // 计算每个像素的大小
    vec2 vc = (floor(trueuv * u_wind_res)) * px; // 计算当前像素的坐标
    vec2 f = fract(trueuv * u_wind_res); // 计算当前像素的偏移量

    // 使用双线性插值获取风速
    vec2 tl = texture2D(u_wind, vc).rg; // 左上角像素的风速
    vec2 tr = texture2D(u_wind, vc + vec2(px.x, 0)).rg; // 右上角像素的风速
    vec2 bl = texture2D(u_wind, vc + vec2(0, px.y)).rg; // 左下角像素的风速
    vec2 br = texture2D(u_wind, vc + px).rg; // 右下角像素的风速

    // 返回插值后的风速
    return mix(mix(tl, tr, f.x), mix(bl, br, f.x), f.y);
}

void main() {
    vec4 color = texture2D(u_particles, v_tex_pos); // 从粒子纹理获取颜色（包含位置信息）
    vec2 pos = vec2(
        color.r, // 解码粒子位置，从红色通道提取X坐标
        color.g  // 从绿色通道提取Y坐标
    );

    // 根据粒子位置查找风速
    vec2 velocity = mix(u_wind_min, u_wind_max, lookup_wind(pos));
    // vec2 velocity = mix(u_wind_min, u_wind_max, texture2D(u_wind, pos).rg);
    // vec2 velocity = vec2(0.0,0.0);
    float speed_t = length(velocity) / length(u_wind_max); // 计算速度的归一化值

    // 考虑EPSG:4236扭曲，用于计算粒子移动的位置
    float distortion = cos(radians(pos.y * 180.0 - 90.0)); // 计算扭曲因子
    vec2 direction = normalize(velocity);
    vec2 offset = vec2(direction.x, direction.y) * 0.03 * u_speed_factor; // 计算位移偏移量

    // 更新粒子位置，处理跨越国际日期线的情况
    pos = fract(1.0 + pos + offset); // 处理粒子位置的包裹

    // 用于粒子重置的随机种子
    vec2 seed = (pos + v_tex_pos) * u_rand_seed; // 计算随机种子

    // 粒子重置率，决定粒子在随机位置重启的概率，以避免退化
    float drop_rate = u_drop_rate + speed_t * u_drop_rate_bump; // 计算重置率
    float drop = step(1.0 - drop_rate, rand(seed)); // 判断是否重置

    // 生成新的随机位置
    vec2 random_pos = vec2(
        rand(seed - 1.3), // 基于随机种子生成新的随机X位置
        rand(seed - 2.1)  // 基于随机种子生成新的随机Y位置
    );
    pos = mix(pos, random_pos, drop); // 根据重置概率混合新位置

    float newA = color.a; // 获取当前的透明度
    newA += drop; // 增加透明度
    newA = mod(newA, 256.0); // 确保透明度在合理范围内
    //if (v_tex_pos.x > 0.5 ) {
    // newA =  0.0;
    //}

   //if (newA < 0.00001) newA = 0.0;
    //if (v_tex_pos.x > 0.5 ) newA = 0.0;
    gl_FragColor = vec4(pos.xy, 0.0, newA); // 将新粒子位置编码回RGBA
}


`;

const TRAIL_LENGTH = 5;

export default class WindFlow extends THREE.Object3D {
	// export default class WindFlow extends BaseObject {
	constructor(options) {
		super();
		// this._initOptions(options);
		// this._createGroup();
		this.options = options;
		this.textures = {};
		this.setColor(options.defaultRampColors);
		this.targetScene = new THREE.Scene();
		this.quadBuffer = new Float32Array([1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1]);
		this.setWind(options.windData);

		const rt1 = new THREE.WebGLRenderTarget(this.renderWidth, this.renderHeight, {
			format: THREE.RGBAFormat,
			type: THREE.UnsignedByteType, // 使用普通的无符号字节类型
			minFilter: THREE.LinearFilter,
			magFilter: THREE.LinearFilter
		});
		this.currentTarget = rt1;
		const rt2 = new THREE.WebGLRenderTarget(this.renderWidth, this.renderHeight, {
			format: THREE.RGBAFormat,
			type: THREE.UnsignedByteType, // 使用普通的无符号字节类型
			minFilter: THREE.LinearFilter,
			magFilter: THREE.LinearFilter
		});
		this.nextTarget = rt2;
		const rt3 = new THREE.WebGLRenderTarget(
			this.particleStateResolution,
			this.particleStateResolution,
			{
				format: THREE.RGBAFormat,
				type: THREE.FloatType, // 使用普通的无符号字节类型
				minFilter: THREE.NearestFilter,
				magFilter: THREE.NearestFilter
			}
		);
		this.currentParticalTarget = rt3;
		const rt4 = new THREE.WebGLRenderTarget(
			this.particleStateResolution,
			this.particleStateResolution,
			{
				format: THREE.RGBAFormat,
				type: THREE.FloatType, // 使用普通的无符号字节类型
				minFilter: THREE.NearestFilter,
				magFilter: THREE.NearestFilter
			}
		);
		this.nextParticalTarget = rt4;
		this.FBOCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
		this.particleCamera = new THREE.OrthographicCamera(0, 1, 1, 0, 0, 1);
		this.numParticles = options.numParticles;
		this.trailTextures = this.createTrailTextureArray(TRAIL_LENGTH);

		// 使用一个 Points 材质来渲染粒子
		this.windmesh = this.getScreenMesh();
		// this.getObject3d().add(this.windmesh);
		// this.windmesh.rotateX(Math.PI / 2);
		this.windmesh.onBeforeRender = this.onBeforeRender.bind(this);
		this.add(this.windmesh);
	}

	_animation() {
		// const windmesh = this.getObject3d().children[0];
		// if (!windmesh) return;
		// windmesh.material.uniforms.u_time.value += 0.01;
	}

	set numParticles(numParticles) {
		// we create a square texture where each pixel will hold a particle position encoded as RGBA
		const particleRes = (this.particleStateResolution = Math.ceil(Math.sqrt(numParticles)));
		this.currentParticalTarget.setSize(this.particleStateResolution, this.particleStateResolution);
		this.nextParticalTarget.setSize(this.particleStateResolution, this.particleStateResolution);
		this._numParticles = particleRes * particleRes;

		const particleState = new Float32Array(this._numParticles * 4);
		for (let i = 0; i < this._numParticles; i++) {
			// 随机位置 (0, 1)
			const x = Math.random();
			const y = Math.random();

			// 写入 RGBA
			particleState[i * 4 + 0] = x; // color.r
			particleState[i * 4 + 1] = y; // color.g
			particleState[i * 4 + 2] = 0; // color.b
			particleState[i * 4 + 3] = 0; // color.a
		}
		// textures to hold the particle state for the current and the next frame
		this.particleStateTexture0 = new THREE.DataTexture(
			particleState, // 你的 Uint8Array 数据
			particleRes, // 图像的宽度
			particleRes, // 图像的高度
			THREE.RGBAFormat, // 像素格式
			THREE.FloatType // 数据类型
		);
		this.particleStateTexture0.magFilter = THREE.NearestFilter;
		this.particleStateTexture0.needsUpdate = true;

		const particleIndices = new Float32Array(this._numParticles);
		for (let i = 0; i < this._numParticles; i++) particleIndices[i] = i;
		// 用作a_index
		this.particleIndexBuffer = new THREE.BufferAttribute(particleIndices, 1);
		// 防止粒子数量不对
		this.particlePosBuffer = new Float32Array(this._numParticles * 3);
	}

	get numParticles() {
		return this._numParticles;
	}

	set fadeOpacity(value) {
		this.options.fadeOpacity = value;
	}

	get fadeOpacity() {
		return this.options.fadeOpacity;
	}

	set speedFactor(value) {
		this.options.speedFactor = value;
	}

	get speedFactor() {
		return this.options.speedFactor;
	}

	set dropRate(value) {
		this.options.dropRate = value;
	}

	get dropRate() {
		return this.options.dropRate;
	}

	set dropRateBump(value) {
		this.options.dropRateBump = value;
	}

	get dropRateBump() {
		return this.options.dropRateBump;
	}

	set size(value) {
		this.options.size = value;
	}

	get size() {
		return this.options.size;
	}

	// 注册静态方法处理数据
	static handleWindData(data) {
		return handleJson(data);
	}

	// eslint-disable-next-line no-unused-vars
	onBeforeRender(renderer) {
		this.trailTextures.pop();
		const originRenderTarget = renderer.getRenderTarget();
		const width = this.currentParticalTarget.width;
		const height = this.currentParticalTarget.height;
		const pixelBuffer = new Float32Array(width * height * 4); // RGBA
		renderer.readRenderTargetPixels(
			this.currentParticalTarget, // WebGLRenderTarget
			0,
			0, // x, y 起点
			width,
			height, // 区域大小
			pixelBuffer // 输出缓冲区
		);
		const curtextureData = {
			width,
			height,
			data: pixelBuffer
		};

		this.trailTextures.unshift(curtextureData);

		// this.windmesh.material.uniforms.u_screen.value = this.nextTarget.texture;
		// this.windmesh.material.uniforms.u_opacity.value = this.options.fadeOpacity;
		// this.windmesh.material.needsUpdate = true;
		this.updateMeshfunc();
		renderer.setRenderTarget(originRenderTarget);
		const temp = this.currentTarget;
		this.currentTarget = this.nextTarget;
		this.nextTarget = temp;
		this.updateParticles(renderer);
	}

	updateMeshfunc() {
		const textures = this.trailTextures.map((tex) => {
			const curdt = new THREE.DataTexture(
				tex.data, // 你的 Uint8Array 数据
				tex.width, // 图像的宽度
				tex.height, // 图像的高度
				THREE.RGBAFormat, // 像素格式
				THREE.FloatType // 数据类型
			);
			curdt.magFilter = THREE.NearestFilter;
			curdt.needsUpdate = true;
			return curdt;
		});
		if (this.windmesh) {
			this.windmesh.material.uniforms.u_positionTextures.value = textures;
			this.windmesh.material.uniforms.u_particles_size.value = this.options.size;
			this.windmesh.material.needsUpdate = true;
		}
	}

	decodePositionFromRGBA(rgba) {
		const x = (rgba[2] + rgba[0] / 255.0) / 255.0;
		const y = (rgba[3] + rgba[1] / 255.0) / 255.0;
		return new THREE.Vector3(x, y, 0); // z 可以由 trail index 推出或改为真实
	}

	setWind(windData) {
		this.options.windData = windData;
		this.windData = windData;
		let windtexture = null;
		if (this.windData.image.isTexture) {
			windtexture = this.windData.image;
		} else {
			windtexture = new THREE.Texture(this.windData.image);
		}
		// windtexture = new THREE.TextureLoader().load(`./textures/640.jpg`);
		// windtexture = new THREE.TextureLoader().load(`./textures/test1.png`);
		windtexture.flipY = false;
		windtexture.type = THREE.UnsignedByteType;
		windtexture.minFilter = THREE.LinearFilter;
		windtexture.needsUpdate = true;
		this.textures.windtexture = windtexture;
		this.posBuffer = new Float32Array([
			0,
			0,
			0,
			0,
			-this.windData.height,
			0,
			-this.windData.width,
			-this.windData.height,
			0,
			-this.windData.width,
			-this.windData.height,
			0,
			-this.windData.width,
			0,
			0,
			0,
			0,
			0
		]);

		if (this.windmesh) {
			// 更新windmesh的几何体属性
			this.windmesh.geometry.setAttribute('a_pos', new THREE.BufferAttribute(this.quadBuffer, 2));
			this.windmesh.geometry.setAttribute('position', new THREE.BufferAttribute(this.posBuffer, 3));
			this.windmesh.geometry.attributes.a_pos.needsUpdate = true;
			this.windmesh.geometry.attributes.position.needsUpdate = true;
		}

		// 根据quality设置分辨率

		if (this.currentTarget) {
			this.currentTarget.setSize(this.renderWidth, this.renderHeight);
			this.nextTarget.setSize(this.renderWidth, this.renderHeight);
		}
	}

	setColor(defaultRampColors) {
		this.textures.colorRamp = this.getColorRamp(defaultRampColors);
	}

	getScreenMesh() {
		const particleCount = this.numParticles; // 粒子数量

		const geometry = new THREE.BufferGeometry();
		const segmentCount = this.numParticles * TRAIL_LENGTH;
		const positionArray = new Float32Array(segmentCount * 2 * 3); // 每条线段两个点，每点3坐标
		const a_index = new Float32Array(segmentCount * 2);
		const a_opacity = new Float32Array(segmentCount * 2);
		const a_trailIndex = new Float32Array(segmentCount * 2);

		for (let i = 0; i < particleCount; i++) {
			for (let j = 0; j < TRAIL_LENGTH; j++) {
				const idx = i * (TRAIL_LENGTH * 2) + j * 2;
				a_index[idx] = i;
				a_trailIndex[idx] = j;
				a_opacity[idx] = 1.0;
				if (i === particleCount - 1 && j === TRAIL_LENGTH - 1) {
					a_index[idx + 1] = 0;
					a_trailIndex[idx + 1] = 0;
					a_opacity[idx + 1] = 0;
					a_opacity[idx] = 0;
					break;
				}
				if (j === TRAIL_LENGTH - 1) {
					a_index[idx + 1] = i + 1;
					a_trailIndex[idx + 1] = 0;
					a_opacity[idx + 1] = 0;
					a_opacity[idx] = 0;
				} else {
					a_index[idx + 1] = i;
					a_trailIndex[idx + 1] = j + 1;
					a_opacity[idx + 1] = 1;
				}
			}
		}

		geometry.setAttribute('a_index', new THREE.BufferAttribute(a_index, 1));
		geometry.setAttribute('a_opacity', new THREE.BufferAttribute(a_opacity, 1));
		geometry.setAttribute('a_trailIndex', new THREE.BufferAttribute(a_trailIndex, 1));

		for (let i = 0; i < positionArray.length; i += 3) {
			const x = THREE.MathUtils.lerp(
				this.options.minpoint.x,
				this.options.maxpoint.x,
				Math.random()
			);
			const y = THREE.MathUtils.lerp(
				this.options.minpoint.y,
				this.options.maxpoint.y,
				Math.random()
			);
			const z = 0;

			positionArray[i] = x;
			positionArray[i + 1] = y;
			positionArray[i + 2] = z;
		}

		geometry.setAttribute('position', new THREE.BufferAttribute(positionArray, 3));
		const textures = this.trailTextures.map(
			(tex) =>
				new THREE.DataTexture(
					tex.data, // 你的 Uint8Array 数据
					tex.width, // 图像的宽度
					tex.height, // 图像的高度
					THREE.RGBAFormat, // 像素格式
					THREE.UnsignedByteType // 数据类型
				)
		);
		const material = new THREE.ShaderMaterial({
			vertexShader: meshVert,
			fragmentShader: meshFrag,
			uniforms: {
				u_positionTextures: { value: textures },
				u_textureSize: { value: this.particleStateResolution },
				u_wind: { value: this.textures.windtexture },
				u_particles_size: {
					value: this.options.size
				},
				u_color_ramp: { value: this.textures.colorRamp },
				u_time: {
					value: 1
				},
				u_wind_min: {
					value: new THREE.Vector2(this.windData.uMin, this.windData.vMin)
				},

				u_wind_max: {
					value: new THREE.Vector2(this.windData.uMax, this.windData.vMax)
				},
				u_xmax: {
					value: this.options.maxpoint.x
				},
				u_xmin: {
					value: this.options.minpoint.x
				},
				u_ymax: {
					value: this.options.maxpoint.y
				},
				u_ymin: {
					value: this.options.minpoint.y
				}
			},
			transparent: true,
			depthTest: false,
			blending: THREE.NormalBlending
		});

		return new THREE.LineSegments(geometry, material);
	}

	createTrailTextureArray(length) {
		return Array.from({ length }, () => {
			return {
				data: this.particleStateTexture0.image.data,
				width: this.particleStateTexture0.image.width,
				height: this.particleStateTexture0.image.height
			};
		});
	}

	updateParticles(renderer) {
		this.targetScene.clear();
		if (this.updateMesh) {
			this.updateMesh.material.uniforms.u_wind.value =
				this.textures.windObstacletexture || this.textures.windtexture;
			this.updateMesh.material.uniforms.u_particles.value = this.particleStateTexture0;
			this.updateMesh.material.uniforms.u_wind_res.value = new THREE.Vector2(
				this.windData.width,
				this.windData.height
			);
			this.updateMesh.material.uniforms.u_wind_min.value = new THREE.Vector2(
				this.windData.uMin,
				this.windData.vMin
			);
			this.updateMesh.material.uniforms.u_wind_max.value = new THREE.Vector2(
				this.windData.uMax,
				this.windData.vMax
			);
			this.updateMesh.material.uniforms.u_rand_seed.value = Math.random();
			this.updateMesh.material.uniforms.u_speed_factor.value = this.options.speedFactor;
			this.updateMesh.material.uniforms.u_drop_rate.value = this.options.dropRate;
			this.updateMesh.material.uniforms.u_drop_rate_bump.value = this.options.dropRateBump;
		} else {
			const geometry = new THREE.BufferGeometry();
			// 创建位置属性并添加到几何体
			geometry.setAttribute('a_pos', new THREE.BufferAttribute(this.quadBuffer, 2));
			geometry.setAttribute(
				'position',
				new THREE.BufferAttribute(
					new Float32Array([1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0]),
					3
				)
			);
			const uniforms = {
				u_wind: { value: this.textures.windObstacletexture || this.textures.windtexture },
				u_particles: {
					value: this.particleStateTexture0
				},
				u_particles_res: {
					value: this.particleStateResolution
				},
				u_rand_seed: { value: Math.random() },
				u_wind_res: {
					value: new THREE.Vector2(this.windData.width, this.windData.height)
				},
				u_wind_min: {
					value: new THREE.Vector2(this.windData.uMin, this.windData.vMin)
				},
				u_wind_max: {
					value: new THREE.Vector2(this.windData.uMax, this.windData.vMax)
				},
				u_speed_factor: { value: this.options.speedFactor },
				u_drop_rate: { value: this.options.dropRate },
				u_drop_rate_bump: { value: this.options.dropRateBump }
			};

			const material = new THREE.ShaderMaterial({
				uniforms: uniforms,
				vertexShader: quadRTVert,
				fragmentShader: updateFrag,
				side: THREE.DoubleSide // 双面渲染
			});
			this.updateMesh = new THREE.Mesh(geometry, material);
		}

		this.targetScene.add(this.updateMesh);
		const originRenderTarget = renderer.getRenderTarget();
		renderer.setRenderTarget(this.currentParticalTarget);
		renderer.clear();
		renderer.render(this.targetScene, this.particleCamera);
		this.particleStateTexture0 = this.currentParticalTarget.texture;
		const temp = this.currentParticalTarget;
		this.currentParticalTarget = this.nextParticalTarget;
		this.nextParticalTarget = temp;
		renderer.setRenderTarget(originRenderTarget);

		if (this.windmesh)
			this.windmesh.material.uniforms.u_wind.value =
				this.textures.windObstacletexture || this.textures.windtexture;
	}

	getColorRamp(colors) {
		const canvas = document.createElement('canvas');
		const ctx = canvas.getContext('2d');
		canvas.width = 256;
		canvas.height = 1;
		const gradient = ctx.createLinearGradient(0, 0, 256, 0);
		for (const stop in colors) {
			gradient.addColorStop(+stop, colors[stop]);
		}

		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, 256, 1);
		return new THREE.CanvasTexture(canvas);
	}
}
