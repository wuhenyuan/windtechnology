// @ts-check
import { GeometryWindBarb } from '@src/effect/windbarbs/geoWindBarb';
import { GridWindBarbParticle } from '@src/effect/windbarbs/gridWindBarbParticle';
import { defineDebugScene } from '@src/tools/defineDebugScene';
import { ZstTexture3DLoader } from '@src/tools/zstTexture3DLoader';
import { normalizeCoordinates } from '@src/utils/index';
import { Pane } from 'tweakpane';
import './style.css';
import NormalMesh from '@src/effect/NormalMesh';
import { animate } from 'animejs';
export const THREE = window.ftcity;

export default defineDebugScene(async (viewer) => {
	const pane = new Pane();
	const scene = viewer.threeLayer.getScene();
	const threeLayer = viewer.threeLayer;
	const normalMesh = new NormalMesh(viewer);
	viewer.threeLayer.addMesh(normalMesh);

	const { windData, texture } = await new ZstTexture3DLoader().loadAsync(
		'../data/wind/zst/full/wind_meta.json',
		'../data/wind/zst/full/wind_vector.zst',
		true, // 是否生成纹理
	);
	console.log('风场数据加载完成');

	// ==========================================================
	// 几何风羽
	// =========================================
	const mockpath = [
		{ x: 114.833025, y: 36.493084 },
		{ x: 114.794505, y: 37.318392 },
		{ x: 114.904889, y: 40.114091 },
		{ x: 115.787959, y: 41.317937 },
		{ x: 116.746344, y: 41.624311 },
		{ x: 117.666208, y: 41.361485 },
		{ x: 118.843635, y: 39.804607 },
	];
	const bounds = {
		minLon: windData.StartLongitude,
		maxLon: windData.EndLongitude,
		minLat: windData.StartLatitude,
		maxLat: windData.EndLatitude,
	};

	const respath = normalizeCoordinates(mockpath, bounds);
	let geoWindBarb = new GeometryWindBarb();
	// @ts-ignore
	window.barb = geoWindBarb;

	geoWindBarb.setWindData(windData);
	geoWindBarb.setWindVolumeTexture(texture);
	geoWindBarb.setPolylineGeometry(respath);
	// normalMesh.object3d.add(geoWindBarb.mesh);

	pane.addBinding(geoWindBarb, 'heightScale', { min: 15, max: 50 });
	pane.addBinding(geoWindBarb, 'baseHeight', { min: 0, max: 5000 });
	pane.addBinding(geoWindBarb, 'gridSize', { min: 10, max: 100 });
	pane.addButton({ title: 'gridSizeBindZoom' }).on('click', () => {
		let uniforms = geoWindBarb.material.uniforms;
		uniforms.uGridSize.value = () => {
			let lod = 8 - viewer.map.getZoom();
			lod = Math.floor(lod);
			lod = Math.max(lod, 1);
			lod = Math.min(lod, 4);
			console.log('lod: ', lod);
			return 100 / (lod * 4);
		};
	});
	pane.addButton({ title: 'unBind' }).on('click', () => {
		let uniforms = geoWindBarb.material.uniforms;
		uniforms.uGridSize.value = () => geoWindBarb.gridSize;
	});

	// ===========================================================
	// 网格风羽
	// ==================================
	let windBarbParticle = new GridWindBarbParticle({
		heightScale: 15,
	});
	windBarbParticle.windMap = texture;
	windBarbParticle.setTransformFromWindData(windData);
	normalMesh.object3d.add(windBarbParticle);
	// normalMesh.object3d.add(windBarbParticle);
	windBarbParticle.add(new THREE.AxesHelper(100000));

	const uniforms = windBarbParticle._material.uniforms;

	let pane2 = pane.addFolder({ title: 'windBarbParticle' });

	pane.addBinding(windBarbParticle, 'color'); // 一点小魔法
	windBarbParticle.color; // <== 瞅瞅

	pane2.addBinding(windBarbParticle, 'scale');
	pane2.addBinding(windBarbParticle, 'instanceSize');
	pane2.addBinding(windBarbParticle, 'heightNum');
	pane2.addBinding(windBarbParticle, 'widthNum');
	pane2.addBinding(windBarbParticle, 'depthNum');
	pane2.addBinding(uniforms.uUseDirColor, 'value', { label: 'uUseDirColor' });
	pane2.addBinding(uniforms.uUsePowerLight, 'value', { label: 'uUsePowerLight' });
	pane2.addBinding(uniforms.uClip, 'value', { label: 'uClip' });
});
