import { MAPTALKS_CONTAINER_SELECT } from '@src/constants';
import { MiniSignal } from 'mini-signals';
/**
 * 航线创建弹窗
 */
export function createAirRouterCreatePopup() {
	let container = document.querySelector(MAPTALKS_CONTAINER_SELECT); //bi 的 container 节点
	if (!container) throw new Error('container not found');

	let host = document.createElement('div');
	container.appendChild(host);
	host.attachShadow({ mode: 'open' });

	const on = {};

	host.shadowRoot.innerHTML = `<!--  -->
<div id="app">
	<transition name="fade">
		<div class="mask" v-show="visible"></div>
	</transition>
	<transition name="fade">
		<div v-show="visible" class="uav-create-container">
			<!-- title -->
			<div class="title">
				<span>创建航线路线</span>
				<button class="close-btn" @click ="close">
					<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
						<path
							d="M11.0119 10L16.1388 3.88867C16.2248 3.78711 16.1525 3.63281 16.0197 3.63281H14.4611C14.3693 3.63281 14.2814 3.67383 14.2209 3.74414L9.99234 8.78516L5.76383 3.74414C5.70523 3.67383 5.61734 3.63281 5.52359 3.63281H3.965C3.83219 3.63281 3.75992 3.78711 3.84586 3.88867L8.97281 10L3.84586 16.1113C3.75992 16.2129 3.83219 16.3672 3.965 16.3672H5.52359C5.61539 16.3672 5.70328 16.3262 5.76383 16.2559L9.99234 11.2148L14.2209 16.2559C14.2795 16.3262 14.3673 16.3672 14.4611 16.3672H16.0197C16.1525 16.3672 16.2248 16.2129 16.1388 16.1113L11.0119 10Z"
							fill="white" />
					</svg>
					</button> 
			</div>
			<div class="content">
				<!-- 名字 -->
				<div class="input">
					<span> <span v-show="!missionName" class="red">*</span> 航线名字</span>
					<div class="input-warp">
						<input autocomplete="off" v-model="missionName" id="name" placeholder="请输入航线名称" type="text" />
					</div>
				</div>
				<!-- 高度 -->
				<div class="input">
					<span> <span v-show="!height" class="red">*</span> 飞行高度</span>
					<div class="input-warp">
						<input autocomplete="off" v-model="height" id="height" placeholder="请输入飞行高度" type="number" />
						<div class="unit">m</div>
					</div>
				</div>
				<!-- 保存 -->
				<button @click="save" class="save-button">保存</button>
				<p v-show="!missionName || !height" class="red alert">请输入航线名称和飞行高度</p>
			</div>

		</div>
	</transition>
</div>


<style>
	.fade-enter-active,
	.fade-leave-active {
		transition: opacity 0.3s ease;
	}

	.fade-enter-from,
	.fade-leave-to {
		opacity: 0;
	}

	.mask {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background-color: rgba(0, 0, 0, 0.5);
		z-index: 999;
	}

	.uav-create-container {
		/* 布局 */
		width: 400px;
		height: 278px;
		display: flex;
		flex-direction: column;
		position: fixed;
		top: calc(50% - 139px);
		left: calc(50% - 200px);
		justify-content: space-between;
		z-index: 999;

		/* 视觉 */
		font-size: 14px;
		background-image: url(${new URL('/image/uav/popup_bg.png', import.meta.url).href});
		background-size: cover;
		background-position: center;

		pointer-events: auto;
	}

	.red {
		color: red;
	}
		.alert {
			/* 布局 */
			position: absolute;

			bottom: 1.5rem;

			margin: 0 16px;
			font-size: 14px;
		}


	.title {
		/* 布局 */
		display: flex;
		position: relative;
		height: 40px;
		justify-content: space-between;

		/* 视觉 */
		font-size: 16px;
		color: white;
		transition: all 0.2s;

		span {
			/* 布局 */
			display: inline-flex;
			align-items: center;
			margin: 10px 14px;
		}

		.close-btn {
			/* 布局 */
			position: absolute;
			top: 10px;
			right: 8px;
			display: inline-flex;
			align-items: center;
			justify-content: center;

			/* 视觉 */
			background: none;
			border: none;
			outline: none;

			/* 交互 */
			cursor: pointer;
			transition: all 0.2s;

			&:hover {
				color: #fff;
			}
		}
	}

	input[type=number]::-webkit-outer-spin-button,
	input[type=number]::-webkit-inner-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}

	.content {
		/* 布局 */
		display: flex;
		flex-direction: column;
		flex: 1;
		justify-content: space-around;

		/* 视觉 */
		font-size: 14px;

		.input {
			/* 布局 */
			display: flex;
			flex-direction: column;
			margin: 0 16px;
			gap: 8px;

			/* 视觉 */
			color: #fff;

			.input-warp {
				width: 100%;
				display: flex;
				position: relative;
			}

			input {
				all: unset;

				/* 布局 */
				position: relative;
				width: 100%;
				padding: 0;
				margin: 0;
				height: 32px;


				/* 视觉 */
				background: rgba(255, 255, 255, 0);
				border-radius: 4px;
				padding: 0 8px;
				color: white;
				border: 1px solid rgba(125, 156, 186, 1);



				&::placeholder {
					color: rgba(255, 255, 255, 0.65);
				}
			}

			.unit {
				/* 布局 */
				position: absolute;
				top: 50%;
				transform: translateY(-50%);
				right: 1rem;
			}
		}

		.save-button {
			/* 杂项 */
			all: unset;

			/* 布局 */
			display: inline-flex;
			align-items: center;
			justify-content: center;
			margin: 0px 16px;
			margin-left: auto;
			width: 62px;
			height: 32px;
			padding: 0;

			/* 视觉 */
			color: rgb(255, 255, 255);
			border-radius: 4px;
			background: linear-gradient(68.26deg, rgba(0, 170, 255, 0.7) 0%, rgba(0, 208, 255, 0.9) 100%);

			/* 交互 */
			cursor: pointer;
		}
	}
</style>
<!--  -->`;
	let app = new Vue({
		el: host.shadowRoot.querySelector('#app'),
		methods: {
			close() {
				this.visible = false;
				this.on.cancel.dispatch();
			},
			open() {
				this.visible = true;
			},
			save() {
				if (!this.missionName || !this.height) {
					return;
				}

				this.on.confirm.dispatch({ missionName: this.missionName, height: this.height });
				console.log('创建航线', this.missionName, this.height);
				this.close();
				setTimeout(() => {
					this.missionName = '';
					this.height = '';
				}, 200);
			},
			dispose() {
				host.remove();
				app.$destroy();

				Object.values(on).forEach((e) => e.detachAll());
			},
		},
		data() {
			return {
				on: Object.freeze({
					confirm: new MiniSignal(),
					cancel: new MiniSignal(),
				}),
				visible: false,
				missionName: '',
				height: 0,
			};
		},
		computed: {
			on() {
				return on;
			},
		},
	});
	return app;
}
