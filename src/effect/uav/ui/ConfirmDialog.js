//@ts-check

import { MAPTALKS_CONTAINER_SELECT } from '@src/constants';
import { createCountdown } from '@src/tools/timer';
import { animate, createTimer } from 'animejs';
import { MiniSignal } from 'mini-signals';
/**
 * 确认避障对话框
 */
export function createConfirmDialog() {
	const on = {
		confirm: new MiniSignal(),
		cancel: new MiniSignal(),
	};

	const container = document.createElement('div'); // document.body // document.querySelector('.maptalks-control');
	document.querySelector(MAPTALKS_CONTAINER_SELECT).appendChild(container);

	const confirmShadowDom = container.attachShadow({ mode: 'open' });

	const 确认绕行 = new URL('/image/uav/确认绕行.png', import.meta.url).href;
	const btnPng = new URL('/image/uav/button.png', import.meta.url).href;
	confirmShadowDom.innerHTML = `<!--  -->
<div class="container">
  <div class="dialog" style="transform: translate(0%); user-select: none">
    <img draggable="false" src="${确认绕行}" />
    <div style="position: relative">
      <button class="btn1">确定绕行 (5s)</button>
      <button class="btn2">取消</button>
    </div>
  </div>
</div>

<style>
  .container {
    position: fixed;
    display: flex;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    justify-content: center;
    visibility: hidden;
    align-items: center;
    z-index: 99999999;
  }

  .dialog {
    pointer-events: auto;
    position: absolute;
  }

  .btn1 {
    /* 尺寸 */
    width: 112px;
    height: 32px;

    /* 背景 */
    background-image: url("${btnPng}");
    background-size: 100% 100%;
    background-repeat: no-repeat;
    background-position: center;

    /* 外观 */
    border: none;
    border-radius: 5px;
    overflow: hidden;
    color: white;
    font-size: 14px;
    cursor: pointer;

    /* 定位 */
    position: absolute;
    bottom: 22px;
    right: 16px;
  }

  .btn2 {
    opacity: 0;
    width: 25px;
    height: 25px;
    cursor: pointer;
    position: absolute;
    bottom: 180px;
    right: 8px;
  }
</style>
`;

	const show = () => {
		// @ts-ignore
		confirmShadowDom.querySelector('.container').style.visibility = 'inherit';
		animate(confirmShadowDom.querySelector('.dialog'), {
			opacity: [0, 1],
			scale: [0.8, 1.05, 1],
			duration: 400,
		});
	};
	const hide = () => {
		animate(confirmShadowDom.querySelector('.dialog'), {
			opacity: [1, 0],
			scale: [1, 1.05, 0.8],
			duration: 200,
		}).then(() => {
			// @ts-ignore
			confirmShadowDom.querySelector('.container').style.visibility = 'hidden';
		});
	};

	const _init = () => {
		confirmShadowDom.querySelector('.btn1').addEventListener('click', () => {
			hide();
			on.confirm.dispatch(true);
		});
		confirmShadowDom.querySelector('.btn2').addEventListener('click', () => {
			hide();
			on.cancel.dispatch(false);
		});
	};
	_init();

	const setTime = (time) => {
		confirmShadowDom.querySelector('.btn1').innerHTML = `确定绕行 (${time}s)`;
	};

	const waitShow = (seconds = 5) => {
		show();
		let timer = createCountdown({
			from: seconds,
			onUpdate: (time) => {
				setTime(time);
			},
			onComplete: () => {
				on.confirm.dispatch(true);
				hide();
			},
		});
		return timer;
	};

	return {
		on,
		confirmShadowDom,
		show,
		waitShow,
		hide,
	};
}
