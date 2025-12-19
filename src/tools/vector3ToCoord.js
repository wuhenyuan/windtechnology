/**
 * 为了提供正确的z轴的转换. 默认转换中z不会计算.
 * 直接传递threejs的高度Z(没有单位,按照某个值进行的缩放)会导致和maptalks单位(海拔米)不一致.
 * @param {THREE.Vector3} v
 */
export function vector3ToCoord(v) {
	const scale = viewer.threeLayer.altitudeToVector3(1, 1).x;
	let coord = viewer.threeLayer.vector3ToCoordinate(v);
	return { ...coord, z: v.z / scale };
}
