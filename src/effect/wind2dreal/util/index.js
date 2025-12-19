import * as THREE from 'three';

export function fract(num) {
	return num - Math.floor(num);
}

export function handleJson(json) {
	const { rows, cols, umin, umax, vmin, vmax, ymin, xmin, ymax, xmax } = json;
	const u = json.Wind_Field[0].Velocity_U;
	const v = json.Wind_Field[0].Velocity_V;
	const winddata = {
		ymax,
		xmax,
		xmin,
		ymin,
		uMin: umin,
		uMax: umax,
		vMin: vmin,
		vMax: vmax,
		width: rows,
		height: cols,
	};
	const data = new Uint8Array(rows * cols * 4);

	for (let row = 0; row < rows; row++) {
		const flippedRow = rows - 1 - row; // Y 轴翻转
		for (let col = 0; col < cols; col++) {
			const i = (flippedRow * cols + col) * 4;

			const uVal = u[row][col];
			const vVal = v[row][col];

			const uValNorm = uVal == null ? 0 : (uVal - umin) / (umax - umin);
			const vValNorm = vVal == null ? 0 : (vVal - vmin) / (vmax - vmin);

			const uvalue = Math.round(uValNorm * 255);
			const vvalue = Math.round(vValNorm * 255);

			data[i + 0] = THREE.MathUtils.clamp(uvalue, 0, 255);
			data[i + 1] = THREE.MathUtils.clamp(vvalue, 0, 255);
			data[i + 2] = 0;
			data[i + 3] = 255;
		}
	}

	// 创建 DataTexture
	const texture = new THREE.DataTexture(data, cols, rows, THREE.RGBAFormat, THREE.UnsignedByteType);
	texture.magFilter = THREE.NearestFilter;
	texture.minFilter = THREE.NearestFilter;
	texture.needsUpdate = true;
	winddata.image = texture;
	return winddata;
}

export function imgToDataTexture(img) {
	const canvas = document.createElement('canvas');
	canvas.width = img.width;
	canvas.height = img.height;
	document.body.appendChild(canvas);

	const ctx = canvas.getContext('2d');

	// ✅ 恢复绘制原图
	ctx.translate(0, canvas.height); // 将原点移动到底部
	ctx.scale(1, -1); // Y 轴翻转
	ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
	const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

	const data = imageData.data; // Uint8ClampedArray (RGBA)
	// ✅ 替换白色像素为黑色
	for (let i = 0; i < data.length; i += 4) {
		const r = data[i];
		const g = data[i + 1];
		const b = data[i + 2];
		const a = data[i + 3];

		// 认为白色 + 不透明为“空白区域”
		if (r === 255 && g === 255 && b === 255 && a === 255) {
			data[i] = 0; // R
			data[i + 1] = 0; // G
			data[i + 2] = 0; // B
			// alpha 保持不变
		}
	}

	// ✅ 应用修改后的像素数据回到 canvas
	ctx.putImageData(imageData, 0, 0);
	console.log(imageData.data.slice(0, 8)); // 调试：查看前几个像素值

	const byteData = new Uint8Array(imageData.data.buffer); // 转为 DataTexture 用的 buffer

	const texture = new THREE.DataTexture(
		byteData,
		img.width,
		img.height,
		THREE.RGBAFormat,
		THREE.UnsignedByteType,
	);

	texture.needsUpdate = true;
	texture.magFilter = THREE.NearestFilter;
	texture.minFilter = THREE.NearestFilter;

	return texture;
}

export function createWindTextureFromData(data, width, height) {
	const texture = new THREE.DataTexture(
		data,
		width,
		height,
		THREE.RGBFormat,
		THREE.UnsignedByteType,
	);

	texture.needsUpdate = true;
	texture.magFilter = THREE.NearestFilter;
	texture.minFilter = THREE.NearestFilter;

	return texture;
}

export function getPathByCoor(path, winddata) {
	if (!winddata || !path) return null;

	const xmin = winddata.StartLongitude;
	const xmax = winddata.EndLongitude;
	const ymin = winddata.StartLatitude;
	const ymax = winddata.EndLatitude;

	function normalize(val, min, max) {
		return (val - min) / (max - min);
	}

	function convertPoint(pt) {
		return {
			x: normalize(pt.x, xmin, xmax) - 0.5,
			y: normalize(pt.y, ymin, ymax) - 0.51,
		};
	}

	if (Array.isArray(path[0])) {
		// 多个路径
		return path.map((subPath) => subPath.map(convertPoint));
	} else {
		// 单个路径
		return path.map(convertPoint);
	}
}

export function getgeometryByCoor(path, winddata, heightscale) {
	const positions = [];
	const indices = [];
	const coors = [];
	const uvs = [];
	let index = 0;
	const height = winddata.AltitudeLevels * heightscale;
	const xmin = winddata.StartLongitude;
	const xmax = winddata.EndLongitude;
	const ymin = winddata.StartLatitude;
	const ymax = winddata.EndLatitude;
	function normalize(val, min, max) {
		return (val - min) / (max - min);
	}
	function convertPoint(pt) {
		return [normalize(pt[0], xmin, xmax), normalize(pt[1], ymin, ymax)];
	}

	for (let i = 0; i < path.length - 1; i++) {
		const [x1, y1] = path[i].point;
		const [x2, y2] = path[i + 1].point;
		const [cx1, cy1] = convertPoint(path[i].coor);
		const [cx2, cy2] = convertPoint(path[i + 1].coor);

		// 每段线生成两个顶点（底部）和两个顶点（顶部）
		const v0 = [x1, y1, 0]; // 底部起点
		const v1 = [x2, y2, 0]; // 底部终点
		const v2 = [x2, y2, height]; // 顶部终点
		const v3 = [x1, y1, height]; // 顶部起点
		const c0 = [cx1, cy1, 0]; // 底部起点
		const c1 = [cx2, cy2, 0]; // 底部终点
		const c2 = [cx2, cy2, 1]; // 顶部终点
		const c3 = [cx1, cy1, 1]; // 顶部起点

		positions.push(...v0, ...v1, ...v2, ...v3);
		coors.push(...c0, ...c1, ...c2, ...c3);
		uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
		// 生成两个三角形
		indices.push(index, index + 1, index + 2);
		indices.push(index, index + 2, index + 3);

		index += 4;
	}

	console.log(positions);
	console.log(coors);
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	geometry.setIndex(indices);
	geometry.setAttribute('coors', new THREE.Float32BufferAttribute(coors, 3));
	geometry.setAttribute('a_uv', new THREE.Float32BufferAttribute(uvs, 2));
	geometry.computeVertexNormals();
	return geometry;
}
