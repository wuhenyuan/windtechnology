import * as THREE from 'three';

import planefrag from './shaders/plane.frag.glsl';
import PlaneWindFlow from '@src/effect/planewind/index.js';
import { TextureProjector } from '../projector/textureProjector';
import { FMTextureProjector } from '../formerprojector/textureProjector';

import { MiniSignal } from 'mini-signals';

export default class ProjectorPlan extends THREE.Object3D {
	on = {
		windDataChanged: new MiniSignal(),
	};
	// export default class WindFlow extends BaseObject {
	constructor(options) {
		super();
		this.options = options;
		this.options.showAltitude = 18;
		this.textures = {};
		this.setColor(options.colortexture);
		this.frustumCulled = false;
	}

	creatProjector(data) {
		this.options.windData = data;
		this.windData = data;
		this.textures.windtexture = this.windData.image;
		if (this.projectPlan) {
			this.projectPlan.material.u_wind.value = this.textures.windtexture;
		} else {
			this.projectPlan = this.addPlane();
			this.projectPlan.onBeforeRender = this.onBeforeRender.bind(this);
		}
		this.projectPlan.renderOrder = 100;
		this.projectPlan.frustumCulled = false;

		this.add(this.projectPlan);

		this.planewind = new PlaneWindFlow(this.options);
		this.add(this.planewind);
		this.projectPlan1 = new FMTextureProjector({
			autoUpdate: false,
		});
		// this.projectPlan1.frustumCulled = false;
		this.projectPlan1.renderOrder = 100;
		this.projectPlan1.map = this.planewind.currentTarget.texture;
		this.projectPlan1._material.transparent = true;
		this.projectPlan1._material.blending = THREE.AdditiveBlending;
		this.projectPlan1.filterPredicate = (mesh) => {
			return mesh.parent.name === 'terrainLayerRoot';
		};
		this.add(this.projectPlan1);
		this._updateTransformFromWindData(data);

		// this.threeLayer.getScene().add(this.planewind);
	}

	set showAltitude(value) {
		const realvalue = value === 0 ? 0.01 : value;
		this.options.showAltitude = realvalue;
	}

	get showAltitude() {
		return this.options.showAltitude;
	}

	// eslint-disable-next-line no-unused-vars
	onBeforeRender(renderer) {
		// 绘制遮罩
		// this.updateMask(renderer);
		// const masktexture = this.maskRender.renderTarget;
		// this.updateMeshfunc(masktexture, this.currentParticalTarget.texture);
		// this.updateParticles(renderer);
		// if (this.projectPlan) {
		// 	this.projectPlan.material.uniforms.u_show_alt.value = this.options.showAltitude;
		// }
		if (this.textureProjector) {
			this.textureProjector.update();
		}
		if (this.projectPlan1) {
			this.projectPlan1.update();
		}
	}

	updateMask(mask) {
		if (this.textureProjector) {
			this.textureProjector.mask = mask;
		}
	}

	setWind(windData) {
		this.options.windData = windData;
		this.windData = windData;
		this.textures.windtexture = windData.image;
		if (this.planmesh) {
			this.planmesh.material.uniforms.u_wind.value = this.textures.windtexture;
		}
	}

	setColor(defaultRampColors) {
		this.textures.colorRamp = defaultRampColors;
	}

	addPlane() {
		let textureProjector = new TextureProjector({
			autoUpdate: true,
		});
		this.textureProjector = textureProjector;
		textureProjector.filterPredicate = (mesh) => {
			return mesh.parent.name === 'terrainLayerRoot';
		};
		textureProjector._material.transparent = true;
		textureProjector._material.blending = THREE.AdditiveBlending;
		textureProjector._material.uniforms.u_opacity.value = 0.5;
		// textureProjector2.size.set(60, 40, 30);
		textureProjector.map = this.textures.windtexture;

		textureProjector.colorRamp = this.textures.colorRamp;
		textureProjector.windata = this.windData;

		this.textureProjector = textureProjector;
		return textureProjector;
	}

	_updateTransformFromWindData(windData) {
		// 更新位置
		const { maxpoint, minpoint } = windData;
		this.projectPlan.position.copy(minpoint).add(maxpoint).multiplyScalar(0.5);
		// this.textureProjector.position.copy(minpoint);
		const size = new THREE.Vector3().subVectors(maxpoint, minpoint);
		this.textureProjector.size.set(size.x, size.y, 100000);
		this.projectPlan1.position.copy(minpoint).add(maxpoint).multiplyScalar(0.5);
		// this.textureProjector.position.copy(minpoint);
		this.projectPlan1.size.set(size.x, size.y, 100000);
		this.planewind._updateTransformFromWindData(windData);
	}

	removeself() {
		this.traverse((mesh) => {
			if (mesh.isMesh) {
				mesh.material.dispose();
				mesh.geometry.dispose();
			}
		});
	}
}
