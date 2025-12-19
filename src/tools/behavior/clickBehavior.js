import { MiniSignal } from 'mini-signals';
import { getMapPickRaycaster } from '../getMapPickRaycaster';
import { Behavior } from './behaviorBase';

/**

 */

/**
 * 他会在 Object3D 目标被点击的时候发出事件
 *  @example 示例
 * ```
 * 	let mesh = new THREE.Mesh()
 * 	let click = new ClickBehavior(mesh)
 * 	click.on.clicked.add( (e) => console.log(`${e.object} 在 ${e.point} 被点击`)  )
 * ```
 */
export class ClickBehavior extends Behavior {
	on = {
		/**
		 * 点击事件
		 * @type {MiniSignal<[THREE.Intersection]>}
		 */
		clicked: new MiniSignal()
	};

	/**
	 * 只对可见的对象进行检测 */
	visibleOnly = false;

	enabled = true;
	enabledFn = () => true;

	attach(target) {
		viewer.map.on('click', this._onClick);
		return super.attach(target);
	}

	detach(target) {
		super.detach(target);
		viewer.map.off('click', this._onClick);
	}

	_onClick = (e) => {
		if (!this.target) return; // 如果目标不存在，则什么也不做
		if (!this.enabled) return;
		if (this.enabledFn && !this.enabledFn()) return;

		let raycaster = getMapPickRaycaster(e.containerPoint);
		let list = [this.target];
		if (this.visibleOnly) {
			list = list.filter((t) => t.visible);
		}

		let result = raycaster.intersectObjects(list);
		if (result.length > 0) {
			this.on.clicked.dispatch(result[0]);
		}
	};
}
