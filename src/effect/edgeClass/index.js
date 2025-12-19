import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
// import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';

export default class EdgeClass extends ftcity.BaseObject {
	constructor(heightscale) {
		super();
		this.option = {};
		this._initOptions({});
		this._createGroup();
		this.heightscale = heightscale;
		// const textloader = new FontLoader();
		// this.font = textloader.load('./fonts/font1.json');
		this._box = new THREE.Box3();
		this.creatNum();
		this.setEdgeVisible(false);
		this.textmaterials = [
			new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true }), // front
			new THREE.MeshPhongMaterial({ color: 0xffffff }), // side
		];
	}

	_animation() {
		// this.getObject3d().rotateX(0.01)
	}

	creatNum() {
		const loader = new GLTFLoader();
		loader.load('./data/glb/number.glb', (gltf) => {
			const model = gltf.scene.children[0];
			this.getObject3d().add(model);
			model.scale.set(1, 1, 1);
			model.rotation.x = 0;
			model.rotation.y = 0;
			model.rotation.z = 0;
			model.children.forEach((mesh) => {
				if (mesh.isMesh) {
					mesh.material.color = new THREE.Color(0xffffff);
					mesh.material.emissive = new THREE.Color(0xffffff);
					mesh.material.emissiveIntensity = 10;
				}
			});
			console.log(model);
			this.numGroup = model;
		});
	}

	creatEdge(option) {
		this.option = option;
		const { minpoint, maxpoint } = option;
		this.getObject3d().clear();
		this.getObject3d().add(this.numGroup);
		const boxheight = maxpoint.x - minpoint.x;
		const boxwidth = maxpoint.y - minpoint.y;
		const boxdepth = this.heightscale * 100;
		for (let index = 0; index < 4; index++) {
			const numname = `SM_${index * 1000}`;
			const num = this.numGroup.getObjectByName(numname);
			num.position.set(minpoint.x - 50, minpoint.y, index * boxdepth + this.option.height);
			num.formPosition = num.position.clone();
			num.scale.set(10, 10, 10);
			num.rotation.x = Math.PI / 2;
		}
		for (let index = 0; index < 3; index++) {
			const boxgeo = new THREE.BoxGeometry(boxheight, boxwidth, boxdepth);
			// const line = new THREE.Mesh(boxgeo, new THREE.MeshBasicMaterial( { color: 0xffffff } ));
			const edges = new THREE.EdgesGeometry(boxgeo);
			const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xffffff }));
			line.name = `edge_${index}`;
			this.getObject3d().add(line);

			this.setRegion(
				line,
				{ x: minpoint.x, y: minpoint.y, z: index * boxdepth },
				{ x: maxpoint.x, y: maxpoint.y, z: (index + 1) * boxdepth },
			);
		}
	}

	/**
	 * 设置边框的显示区域
	 * @param {THREE.Vector3} minPoint - 区域最小点坐标
	 * @param {THREE.Vector3} maxPoint - 区域最大点坐标
	 * @param {number} [height=2000] - 区域高度，单位米
	 */
	setRegion(mesh, minPoint, maxPoint) {
		this._box.min.set(minPoint.x, minPoint.y, minPoint.z);
		this._box.max.set(maxPoint.x, maxPoint.y, maxPoint.z);
		const center = this._box.getCenter(new THREE.Vector3());
		center.z = center.z + this.option.height;
		mesh.position.copy(center);
	}

	setEdgeVisible(visible) {
		if (visible) {
			this.show();
			this.showNumPoint();
		} else {
			this.hide();
		}
		// this.edgeGroup.visible = visible
	}

	showNumPoint(point, height) {
		for (let index = 0; index < 4; index++) {
			const numname = `SM_${index * 1000}`;
			const num = this.numGroup.getObjectByName(numname);
			num.position.x = point ? point.x - 50 : num.formPosition.x;
			num.position.y = point ? point.y : num.formPosition.y;
			num.visible = point ? (index * 1000 > height * 10 ? true : false) : true;
		}
		if (point) {
			this.creatNumText(point, height);
		} else if (this.numtext) {
			this.getObject3d().remove(this.numtext);
		}
		this.getObject3d().children.forEach((mesh) => {
			if (mesh.name.indexOf('edge') > -1) {
				mesh.visible = point ? false : true;
			}
		});
		this.show();
	}

	creatNumText(point, num) {
		if (this.numtext) this.getObject3d().remove(this.numtext);
		const size = 400; // 面片大小（你可以根据需要调整）

		// 创建 canvas 画出白色数字
		const canvasSize = 256;
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = canvasSize;
		const ctx = canvas.getContext('2d');

		ctx.clearRect(0, 0, canvasSize, canvasSize); // 透明背景

		// 动态字体大小：根据字符长度缩放
		const str = String(num * 10);
		const baseSize = 160;
		const fontSize = Math.floor(baseSize - str.length * 20); // 可调策略
		ctx.font = `bold ${fontSize}px sans-serif`;

		ctx.fillStyle = 'white';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(str, canvasSize / 2, canvasSize / 2);

		// 创建材质
		const texture = new THREE.CanvasTexture(canvas);
		const material = new THREE.MeshStandardMaterial({
			map: texture,
			transparent: true,
			emissiveMap: texture,
			emissiveIntensity: 5,
			depthTest: true,
			side: THREE.DoubleSide,
		});

		// 几何体
		const geometry = new THREE.PlaneGeometry(size, size * 3);
		const mesh = new THREE.Mesh(geometry, material);
		this.numtext = mesh;
		this.numtext.position.x = point.x;
		this.numtext.position.y = point.y;
		this.numtext.position.z = num * this.heightscale + this.option.height + 1;

		this.numtext.rotation.x = 0;
		this.numtext.rotation.y = Math.PI * 2;
		this.getObject3d().add(this.numtext);
	}

	setHeight(height) {
		if (this.numtext) {
			for (let index = 0; index < 4; index++) {
				const numname = `SM_${index * 1000}`;
				const num = this.numGroup.getObjectByName(numname);
				num.visible = index * 1000 > height * 10 ? true : false;
			}
			const position = this.numtext.position.clone();
			this.creatNumText(position, height);
		}
	}
}
