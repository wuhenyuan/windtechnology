import { createAnimatable } from 'animejs';

const WIND_DIR_TEXT = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
// @unocss-include
/**
 * @param {HTMLElement} host
 */
export function createShaftInfoVue(host) {
	let shadowRoot = host.attachShadow({ mode: 'open' });
	let vueHost = document.createElement('div');
	shadowRoot.appendChild(vueHost);
	let style = document.createElement('style');
	style.innerHTML = `
		.container {
		pointer-events: none;
		font-size: 14px;
		max-width: 200px;
		height: 148px;
		display: flex;
		position: fixed;
		top: 0;
		left: 0;
		justify-content: space-between;
		background-image: url(${new URL('/image/windShaft/bg.png', import.meta.url).href});
		background-size: cover;
		background-position: center;
		transform-origin: 'left center',
		position: 'absolute',
		}

		.left {
		margin-left: 20px;
		display: flex;
		flex-direction: column;
		height: 100%;
		justify-content: center;
		align-items: center;
		gap: 8px; /* 0.5rem */
		color: white;
		}

		.right {
		margin-right: 14px;
		display: flex;
		flex-direction: column;
		height: 100%;
		justify-content: center;
		gap: 8px;
		text-align: right;
		color: #00EEFF;
		}
		`;
	shadowRoot.appendChild(style);
	return new Vue({
		el: vueHost,
		template: /* html */ `
			<div v-bind:style="positionStyle" class="container" v-if="visible">
				<div class="left" >
				<div v-if="stationCode">站点编码:</div>
				<div v-if="stationName">站点名称:</div>
				<div>高度:</div>
				<div>风速:</div>
				<div>风向:</div>
				</div>
				<div class="right">
				<div v-if="stationCode">{{stationCode}}</div>
				<div v-if="stationName">{{stationName}}</div>
				<div>{{heightText}}</div>
				<div>{{speedText}}</div>
				<div>{{dirText}}</div>
				</div>
			</div>
			`,
			// <span v-bind:style="dirStyle" style="display: inline-block;">↑</span>
		data() {
			return {
				stationCode: '',
				stationName: '',
				visible: true,
				height: 14000,
				speed: 50,
				dir: 40,
				x: 0,
				y: 0,
				scale: 1,
				opacity: 0,
				WIND_DIR_TEXT,
			};
		},

		computed: {
			dirText() {
				let dir = (180 + this.dir) % 360;
				return this.WIND_DIR_TEXT[Math.floor(Math.round((dir / 360) * 8)) % 8];
			},
			speedText() {
				return this.speed.toFixed(2) + 'm/s';
			},
			heightText() {
				return this.height.toFixed(0) + 'm';
			},
			positionStyle() {
				return {
					transform: `translate(${this.x + 20}px, ${this.y - this.offset - 48}px) scale(${this.scale})`,
					opacity: this.opacity,
				};
			},
			dirStyle() {
				return { transform: `rotate(${this.dir}deg)` };
			},
		},
		mounted() {
			document.addEventListener('mousemove', this.updateMousePosition);
			this.animatable = createAnimatable(this, {
				x: 100,
				y: 100,
				offset: 200,
				scale: 200,
				opacity: 200,
				height: 300,
				speed: 300,
				dir: 300,
			});
		},
		watch: {
			opacity(val) {
				if (val <= 0) {
					this.visible = false;
				} else {
					this.visible = true;
				}
			},
		},
		beforeDestroy() {
			document.removeEventListener('mousemove', this.updateMousePosition);
		},
		methods: {
			updateMousePosition(e) {
				this.animatable.x(e.clientX);
				this.animatable.y(e.clientY);
			},
			show() {
				this.animatable.scale(1);
				this.animatable.opacity(1);
				clearTimeout(this.hideTimer);
			},
			hide() {
				// 延迟关闭,避免一直闪烁
				this.hideTimer = setTimeout(() => {
					this.animatable.scale(0.85);
					this.animatable.opacity(0);
				}, 100);
			},
		},
	});
}
