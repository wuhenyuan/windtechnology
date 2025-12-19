// @ts-check

import { defineDebugScene } from '@src/tools/defineDebugScene';
import { ZstTexture3DLoader } from '@src/tools/zstTexture3DLoader';
import { WindIsoline } from '@src/effect/isoline/isoline';
import NormalMesh from '@src/effect/NormalMesh';
import { Pane } from 'tweakpane';
import { createMaskRenderer } from '@src/effect/windVolume/cuttingEditor/cuttingEditor';

export default defineDebugScene(async (viewer) => {
	// 环境
	const scene = viewer.threeLayer.getScene();
	const map = viewer.map;
	const threeLayer = viewer.threeLayer;

	let root = new NormalMesh().getObject3d();
	root.scale.set(400, 200, 100);
	root.position.copy(threeLayer.coordinateToVector3(map.getCenter()));
	root.position.z = 1;
	threeLayer.addMesh(root);

	map.setZoom(15, { animation: false });

	// 遮罩
	let maskRenderer = createMaskRenderer(viewer.threeLayer.getThreeRenderer());
	maskRenderer.setFromPath([
		{ x: 0, y: 0 },
		{ x: 0, y: 0.3 },
		{ x: 0.2, y: 0.5 },
		{ x: 0.3, y: 0 },
	]);
	maskRenderer.clear(1);
	maskRenderer.render();

	// 加载数据
	const { windData } = await _loadDefaultVolumeTexture();
	const width = windData.NumLongitude;
	const height = windData.NumLatitude;
	const depth = windData.AltitudeLevels;
	const min = windData.minpoint;
	const max = windData.maxpoint;

	// ==========================================================
	// 等高线
	// =============================
	const windIsoline = new WindIsoline({ isoLineColor: '#ff0000' });

	root.add(windIsoline);

	windIsoline.setVolumeData(windData.image, width, height, depth);
	windIsoline.show(0.5);

	let box = new THREE.Box3Helper(
		new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)),
		0xff0000,
	);
	root.add(box);

	// ==========================================================
	// 遮罩
	// =============================
	let hebeimask = new THREE.TextureLoader().load(
		new URL('/data/wind/img/mask.png', import.meta.url).href,
	);

	let debugPlane = new THREE.Mesh(
		new THREE.PlaneGeometry(1, 1),
		new THREE.MeshBasicMaterial({
			map: hebeimask,
			transparent: true,
		}),
	);

	root.add(debugPlane);

	hebeimask.onUpdate = () => {
		windIsoline.setMaskTexture(hebeimask, false);
	};

	// DEBUG
	const pane = new Pane();
	const params = {
		value: 0.5,
	};
	pane.addBinding(params, 'value', { min: 0, max: 1 }).on('change', (e) => {
		windIsoline.show(e.value);
	});
});

async function _loadDefaultVolumeTexture() {
	const json1 = new URL('/data/wind/zst/new/wind_meta.json', import.meta.url).href;
	const zst1 = new URL('/data/wind/zst/new/wind_data.zst', import.meta.url).href;
	return await new ZstTexture3DLoader().loadAsync(json1, zst1, false);
}
