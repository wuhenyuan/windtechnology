const THREE = window.ftcity;

import * as turf from '@turf/turf';
import { min } from 'lodash';

export function reparentPreservingWorldTransform(child, newParent) {
	const pos = new THREE.Vector3();
	const quat = new THREE.Quaternion();
	const scale = new THREE.Vector3();

	child.updateMatrixWorld(true);
	child.getWorldPosition(pos);
	child.getWorldQuaternion(quat);
	child.getWorldScale(scale);

	child.parent.remove(child);
	newParent.add(child);

	child.position.copy(pos);
	child.quaternion.copy(quat);
	child.scale.copy(scale);
}

export function setColorSpace(_mesh, type) {
	let ctype = THREE.SRGBColorSpace;
	ctype = type === THREE.SRGBColorSpace ? type : THREE.LinearSRGBColorSpace;
	const mapList = [
		'map',
		'lightMap',
		'emmisiveMap',
		'alphaMap',
		'aoMap',
		'roughnessMap',
		'metalnessMap',
		'normalMap',
	];
	_mesh.traverse((mesh) => {
		if (mesh.isMesh) {
			// eslint-disable-next-line no-shadow
			mapList.forEach((v) => {
				if (mesh.material[v]) {
					mesh.material[v].colorSpace = ctype;
					mesh.material[v].needsUpdate = true;
				}
			});
			if (ctype === THREE.SRGBColorSpace) {
				mesh.material.color.convertSRGBToLinear();
			} else {
				mesh.material.color.convertLinearToSRGB();
			}
			mesh.material.needsUpdate = true;
		}
	});
}

export async function flyViews(map, views, fn) {
	map.setView(views[0]);
	const viewAnimation = (view) => {
		return new Promise((resolve) => {
			const { zoom, center, pitch, bearing, gap, duration } = view;
			map.animateTo(
				{
					zoom,
					center,
					pitch,
					bearing,
				},
				{
					duration: duration * 1000,
					easing: 'out',
				},
				function (frame) {
					if (frame.state.playState === 'finished') {
						setTimeout(() => {
							resolve(true);
						}, gap * 1000);
					}
					if (frame.state.playState === 'idle') {
						resolve(false);
					}
				},
			);
		});
	};
	for (const view of views) {
		const result = await viewAnimation(view);
		if (!result) break;
	}
	if (fn) fn();
}

export function parseAndFormatDate(dateStr) {
	const date = new Date(dateStr.replace(/-/g, '/')); // Safari 兼容性考虑
	const pad = (n) => n.toString().padStart(2, '0');
	return (
		date.getFullYear() +
		'-' +
		pad(date.getMonth() + 1) +
		'-' +
		pad(date.getDate()) +
		' ' +
		pad(date.getHours()) +
		':' +
		pad(date.getMinutes()) +
		':' +
		pad(date.getSeconds())
	);
}

export function addHours(dateStr, hoursToAdd) {
	// 把字符串替换成 ISO 格式，方便 Date 解析
	const isoStr = dateStr.replace(' ', 'T');
	const date = new Date(isoStr);

	// 加上指定小时数
	date.setHours(date.getHours() + hoursToAdd);

	// 格式化回 'YYYY-MM-DD HH:mm:ss'
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	const d = String(date.getDate()).padStart(2, '0');
	const h = String(date.getHours()).padStart(2, '0');
	const min = String(date.getMinutes()).padStart(2, '0');
	const s = String(date.getSeconds()).padStart(2, '0');

	return `${y}-${m}-${d} ${h}:${min}:${s}`;
}

/**
 * 销毁 Three.js 对象（Mesh / Group）
 * @param {THREE.Object3D} object - 需要销毁的对象
 */
export function disposeObject(object) {
	if (!object) return;

	// 递归销毁子对象
	object.traverse((child) => {
		// 销毁几何体
		if (child.geometry) {
			child.geometry.dispose();
		}

		// 销毁材质（可能是数组）
		if (child.material) {
			if (Array.isArray(child.material)) {
				child.material.forEach((m) => disposeMaterial(m));
			} else {
				disposeMaterial(child.material);
			}
		}
	});

	//   // 从父级移除
	//   if (object.parent) {
	//     object.parent.remove(object);
	//   }
}

/**
 * 销毁材质及其纹理
 * @param {THREE.Material} material
 */
function disposeMaterial(material) {
	// 销毁纹理
	for (const key in material) {
		if (material[key] && material[key].isTexture) {
			material[key].dispose();
		}
	}
	material.dispose();
}

/**
 * 计算 矩阵1 乘 矩阵2 , 不会改变原矩阵
 *
 * @param matrix1 - 矩阵1
 * @param matrix2 - 矩阵2
 * @param target - 计算结果，可以不传
 */
export function utilsMultiply(matrix1, matrix2, target) {
	const _target = target || new THREE.Matrix4();
	_target.multiplyMatrices(matrix2, matrix1);
	return _target;
}

/**
 * 计算 矩阵连乘 , 不会改变原矩阵
 * 参数传多个矩阵，会按顺序乘
 */
export function utilsMultiplies() {
	const result = new THREE.Matrix4();
	if (arguments[0] && arguments[0].length) {
		const count = arguments[0].length;
		if (count >= 2) {
			utilsMultiply(arguments[0][0], arguments[0][1], result);

			for (let i = 2; i < count; i++) result.multiplyMatrices(arguments[0][i], result);
		}
	} else {
		const count = arguments.length;

		if (count >= 2) {
			utilsMultiply(arguments[0], arguments[1], result);

			for (let i = 2; i < count; i++) result.multiplyMatrices(arguments[i], result);
		}
	}

	return result;
}

export function getFormattedTime(date) {
	const yyyy = date.getUTCFullYear();
	const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
	const dd = String(date.getUTCDate()).padStart(2, '0');
	const hh = String(date.getUTCHours()).padStart(2, '0');
	const min = String(date.getUTCMinutes()).padStart(2, '0');
	const ss = String(date.getUTCSeconds()).padStart(2, '0');

	return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}

export function normalizeCoordinates(points, bounds) {
	const { minLon, maxLon, minLat, maxLat } = bounds;

	const centerLon = (minLon + maxLon) / 2;
	const centerLat = (minLat + maxLat) / 2;
	const lonHalfRange = (maxLon - minLon) / 2;
	const latHalfRange = (maxLat - minLat) / 2;

	return points.map(
		(p) => new THREE.Vector3((p.x - centerLon) / lonHalfRange, (p.y - centerLat) / latHalfRange, 0),
	);
}

function normalizeToPolygonCoords(input) {
	if (!Array.isArray(input)) {
		throw new Error('Invalid input: not an array');
	}

	if (input.length === 0) return [];

	// 如果是 [[{x, y}], [{x, y}]]
	if (Array.isArray(input[0])) {
		// 多环结构（可能是外环+内环）
		return input.map((ring) => ring.map((p) => [p.x, p.y]));
	} else {
		// 单环结构
		return [input.map((p) => [p.x, p.y])];
	}
}

function convertGeoCoordinates(geometry) {
	if (geometry.type === 'Polygon') {
		// 单个面：返回 [ [{x, y}, ...], [{x, y}, ...], ... ]
		return geometry.coordinates.map((ring) => ring.map(([x, y]) => ({ x, y })));
	} else if (geometry.type === 'MultiPolygon') {
		// 多个面：返回 [ [ [{x,y}], ... ], [ [{x,y}], ... ] ]
		return geometry.coordinates.map(
			(polygon) => polygon.map((ring) => ring.map(([x, y]) => ({ x, y })))[0],
		);
	} else {
		throw new Error(`不支持的 geometry 类型: ${geometry.type}`);
	}
}

// 获取多个多边形的交集
export function mixPolygon(path, province) {
	try {
		const patharr = normalizeToPolygonCoords(path);
		const provincearr = normalizeToPolygonCoords(province);
		let pathpoly = turf.polygon(patharr);
		let provincepoly = turf.polygon(provincearr);
		if (path[0][0]) {
			const mp = patharr.map((ring) => [ring]);
			pathpoly = turf.multiPolygon(mp);
		}
		if (provincearr[0][0]) {
			const mp = provincearr.map((ring) => [ring]);
			provincepoly = turf.multiPolygon(mp);
		}

		const mixed = turf.intersect(turf.featureCollection([pathpoly, provincepoly]));

		if (!mixed || !mixed.geometry) {
			console.warn('无交集或结果非 Polygon 类型');
			return [];
		}

		const mergedArr = convertGeoCoordinates(mixed.geometry);
		return mergedArr;
	} catch (err) {
		console.error('mixPolygon 出错：', err);
		return [];
	}
}

// 获取多边形的最小最大坐标
export function getMinMaxXY(points) {
	let minX = Infinity,
		maxX = -Infinity;
	let minY = Infinity,
		maxY = -Infinity;

	for (const p of points) {
		if (p.x < minX) minX = p.x;
		if (p.x > maxX) maxX = p.x;
		if (p.y < minY) minY = p.y;
		if (p.y > maxY) maxY = p.y;
	}

	return {
		maxpoint: { x: maxX, y: maxY },
		minpoint: { x: minX, y: minY },
	};
}

export function scaleRectangleFromCenter(points, scale = 0.99) {
	if (points.length !== 4) {
		throw new Error('必须是一个四个顶点的矩形');
	}

	// 计算中心点
	let centerX = 0,
		centerY = 0;
	for (const p of points) {
		centerX += p.x;
		centerY += p.y;
	}
	centerX /= 4;
	centerY /= 4;

	// 缩放每个点
	const scaledPoints = points.map((p) => {
		return {
			x: centerX + (p.x - centerX) * scale,
			y: centerY + (p.y - centerY) * scale,
		};
	});

	return scaledPoints;
}

export function getcolorRamp(colorconfig, actualMax) {
	const { windcolors, maxwind } = colorconfig;
	const newColormap = {};
	const lastColor = windcolors[1.0];

	if (actualMax >= maxwind) {
		// 实际值更大 → 拉伸，超过部分用最后颜色
		Object.keys(windcolors).forEach((keyStr) => {
			const key = parseFloat(keyStr);
			const originalValue = key * maxwind;
			let newRatio = originalValue / actualMax;
			if (newRatio >= 1) {
				newRatio = 1;
				newColormap[1] = lastColor;
			} else {
				newColormap[parseFloat(newRatio.toFixed(4))] = windcolors[keyStr];
			}
		});
	} else {
		// 实际值更小 → 截取
		const cutoffRatio = actualMax / maxwind;
		Object.keys(windcolors).forEach((keyStr) => {
			const key = parseFloat(keyStr);
			if (key <= cutoffRatio) {
				newColormap[key] = windcolors[keyStr];
			}
		});
	}

	return newColormap;
}
export function formatTime(date) {
	const pad = (n) => n.toString().padStart(2, '0');

	const year = date.getFullYear();
	const month = pad(date.getMonth() + 1); // 月份是0-11
	const day = pad(date.getDate());

	const hours = pad(date.getHours());
	const minutes = pad(date.getMinutes());
	const seconds = pad(date.getSeconds());

	return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

export function throttle(fn, wait, options = { leading: true, trailing: true }) {
	let lastCallTime = 0;
	let timer = null;
	let lastArgs, lastThis;

	const invoke = () => {
		lastCallTime = Date.now();
		timer = null;
		fn.apply(lastThis, lastArgs);
		lastArgs = lastThis = null;
	};

	return function throttled(...args) {
		const now = Date.now();
		if (!lastCallTime && options.leading === false) lastCallTime = now;

		const remaining = wait - (now - lastCallTime);
		lastArgs = args;
		lastThis = this;

		if (remaining <= 0 || remaining > wait) {
			if (timer) {
				clearTimeout(timer);
				timer = null;
			}
			invoke();
		} else if (!timer && options.trailing !== false) {
			timer = setTimeout(invoke, remaining);
		}
	};
}
