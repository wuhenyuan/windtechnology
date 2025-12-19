// @ts-check
import { animate } from 'animejs';

/**
 * 创建UAV大风警告提示窗口
 */
export function createUavAlertPopup() {
	// let container = document.querySelector('.maptalks-control');
	let container = document.createElement('div');
	document.body.appendChild(container);

	const parse = new DOMParser();
	const htmlString = `
	    <div class="uav-alertPopup"  style="pointer-events: none; opacity: 0; position: absolute; width: 100vw; display: flex;justify-items: center; justify-content: center; top: 5rem;">
       		 <img style="top: 10rem;" src="./image/uav/发现告警.png" alt="">
    	</div>
		`;
	const dom = parse.parseFromString(htmlString, 'text/html');
	container.appendChild(dom.body.firstChild);

	const show = () => {
		animate('.uav-alertPopup', {
			opacity: [0, 1, 0.2, 1, 0.2, 1],
			delay: 200,
			duration: 800,
			ease: 'outQuad'
		});
	};

	const hide = () => {
		animate('.uav-alertPopup', {
			opacity: 0,
			duration: 500,
			ease: 'inQuad'
		});
	};

	return {
		dom: dom.body.firstChild,
		show,
		hide
	};
}
