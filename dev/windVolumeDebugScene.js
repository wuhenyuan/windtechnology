import { GradientTexture } from '@src/effect/windVolume/gradientTexture/gradientTexture';
import { HighWindMask } from '@src/effect/windVolume/hightWindMask/highWindMask';
import { WindVolume } from '@src/effect/windVolume/volume';
import { defineDebugScene } from '@src/tools/defineDebugScene';
import { ZstTexture3DLoader } from '@src/tools/zstTexture3DLoader';
import { PlaneGeometry } from 'three';
import { Pane } from 'tweakpane';
const THREE = window.ftcity;

export default defineDebugScene(async (viewer) => {
	const { map, threeLayer } = viewer;
	const scene = threeLayer.getScene();

	map.setZoom(10, { animation: true });

	const json1 = new URL('/data/wind/zst/new/wind_meta.json', import.meta.url).href;
	const zst1 = new URL('/data/wind/zst/new/wind_data.zst', import.meta.url).href;
	const { windData, texture } = await new ZstTexture3DLoader().loadAsync(
		json1,
		zst1,
		true, // 是否生成纹理
	);

	// const { texture: texture2 } = await new ZstTexture3DLoader().loadAsync(
	// 	'./data/wind/zst/new/wind_meta_new.json',
	// 	'./data/wind/zst/new/wind_vector_new.zst',
	// 	true, // 是否生成纹理
	// );

	let remap = new GradientTexture({
		0.0: '#7C50FF',
		0.09: '#AD50FF',
		0.18: '#00BBFF',
		0.27: '#00FFFF',
		0.36: '#00FFFF',
		0.45: '#D6FF29',
		0.55: '#FEFD05',
		0.64: '#FED604',
		0.73: '#FFC001',
		0.82: '#FF7F00',
		0.91: '#FC1C00',
		1.0: '#A80000',
	});

	let position = threeLayer.coordinateToVector3(map.getCenter());
	let volume = new WindVolume({
		layer: threeLayer,
		position: {
			...position,
			z: 100,
		},
		scale: [10000, 10000, 10000],
		colortexture: remap,
	});
	volume.setFromWindData(windData, 100, false);
	volume.object3d.position.copy(position);
	volume.object3d.scale.set(1000, 1000, 1000);
	volume.object3d.add(new THREE.AxesHelper(1));
	threeLayer.addMesh(volume);
	volume.setVolumeTextureBlend(texture);

	// debug
	const u = volume.volumeMaterial.uniforms;
	const pane = new Pane();
	pane.addBinding(u.blendT, 'value', { label: 'blendT', min: 0, max: 1 });
	window.volume = volume;

	let isA = true;
	pane.addButton({ title: 'test' }).on('click', () => {
		isA = !isA;
		volume.setVolumeTextureBlend(isA ? texture : null);
	});

	// 高风速遮罩
	volume.enableHightWindMask();
	let highWindMask = volume.hihgWindMask;
	// highWindMask.threshold = 0.5;
	// highWindMask.flip = false;

	let plane = new THREE.Mesh(
		new PlaneGeometry(1, 1),
		new THREE.MeshBasicMaterial({
			map: highWindMask.texture,
			transparent: true,
			opacity: 0.5,
		}),
	);
	plane.position.z = 1;
	volume.object3d.add(plane);

	highWindMask.on.textureBuild.add(() => {
		plane.material.map = highWindMask.texture;
	});

	pane.addBinding(highWindMask, 'threshold', { label: 'threshold', min: 0, max: 1 });
	pane.addBinding(highWindMask, 'filp', { label: 'filp' });
});
