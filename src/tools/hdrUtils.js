/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-06-15 15:54:28
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-07-15 15:36:30
 * @FilePath: \windtechnology\src\tools\hdrUtils.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';

function setThreeHdr(lyr, config, fn) {
	const { HDR } = config;
	const scene = lyr.getScene();
	if (!scene) return;
	if (scene.envMap) {
		// 释放资源
		scene.envMap.dispose();
	}
	// 根据类型添加hdr
	const isHdr = HDR.slice(HDR.length - 3, HDR.length) === 'hdr';
	if (isHdr) {
		const loader = new RGBELoader();
		// 加载HDR环境贴图
		loader.load(HDR, (texture) => {
			// 获取旋转后的纹理
			const cubeRenderTarget = rotateHdr(lyr.getThreeRenderer(), texture, {
				x: -Math.PI / 2,
				y: 0,
				z: 0
			});
			const envMap = cubeRenderTarget.texture;
			// scene.envMap = envMap;
			if (fn) fn(envMap);
			texture.dispose();
		});
	} else {
		// 加载 HDR 贴图
		const hdrTexture = new ftcity.TextureLoader().load(
			HDR,
			(texture) => {
				// 获取旋转后的纹理
				const cubeRenderTarget = rotateHdr(lyr.getThreeRenderer(), texture, {
					x: -Math.PI / 2,
					y: 0,
					z: 0
				});
				const rotatedHDRTexture = cubeRenderTarget.texture;
				// scene.envMap = rotatedHDRTexture;
				if (fn) fn(rotatedHDRTexture);
				hdrTexture.dispose();
			}
		);
	}
}

function rotateHdr(renderer, texture, rotation) {
	let hdrScene = new ftcity.Scene();
	hdrScene.rotation.x = rotation.x;
	hdrScene.rotation.y = rotation.y;
	hdrScene.rotation.z = rotation.z;
	const cubeRenderTarget = new ftcity.WebGLCubeRenderTarget(1024);
	texture.mapping = ftcity.EquirectangularReflectionMapping;
	hdrScene.background = texture;
	let cubeCamera = new ftcity.CubeCamera(0.1, 10000, cubeRenderTarget);
	// 将立方体相机添加到辅助场景中
	hdrScene.add(cubeCamera);
	// 渲染立方体贴图
	cubeCamera.update(renderer, hdrScene);
	// 获取旋转后的纹理
	// const rotatedHDRTexture = cubeRenderTarget.texture;

	// 销毁
	hdrScene.remove(cubeCamera);
	hdrScene = null;
	cubeCamera = null;
	return cubeRenderTarget;
}

export { setThreeHdr };