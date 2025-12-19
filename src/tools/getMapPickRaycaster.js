const THREE = window.ftcity;

const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();

/**
 * 获取鼠标指针的射线对象.
 *
 * @param {{x:number,y:number}} containerPoint
 * 鼠标在map容器的坐标, 即map.on("click",e=> e.containerPoint)
 */
export function getMapPickRaycaster(containerPoint) {
	const size = viewer.map.getSize();
	mouse.copy(containerPoint);
	mouse.x = (containerPoint.x / size.width) * 2 - 1;
	mouse.y = -(containerPoint.y / size.height) * 2 + 1;
	ray.setFromCamera(mouse, viewer.threeLayer.getCamera());
	return ray;
}
