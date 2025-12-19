import { MiniSignal } from 'mini-signals';
import htmlTempLate from './AirRouteEditor.html?raw';
import { MAPTALKS_CONTAINER_SELECT } from '@src/constants';

export function createAirRouteEditorPanel() {
	let container = document.querySelector(MAPTALKS_CONTAINER_SELECT);
	let host = document.createElement('div');
	container.appendChild(host);

	host.id = 'airRouteEditorPanel';
	host.attachShadow({ mode: 'open' });
	host.style.position = 'absolute';
	host.style.top = '0px';
	host.style.left = '0px';

	host.shadowRoot.innerHTML = htmlTempLate;

	/**@type {import("vue").DefineComponent} */
	const pointComponent = {
		template: host.shadowRoot.querySelector('#point'),
		props: ['coord', 'index'],
		methods: {
			onDeleteClick() {
				this.$emit('delete', this.index);
			},
			onHeightChange(e) {
				this.coord.z = Number(e.target.value) || 0;
				this.$emit('height-change', e);
			}
		},
		computed: {
			isFirst() {
				return this.index == 0;
			},
			indexText() {
				return this.index + 1;
			}
		}
	};

	let app = new Vue({
		el: host.shadowRoot.querySelector('.app'),
		components: {
			Point: pointComponent
		},
		data() {
			return {
				visible: true,
				missionName: '航线1',
				coords: [
					{ x: 1, y: 1, z: 120 },
					{ x: 2, y: 2, z: 120 },
					{ x: 3, y: 3, z: 120 }
				],
				on: Object.freeze({
					save: new MiniSignal(),
					cancel: new MiniSignal(),
					changed: new MiniSignal()
				})
			};
		},
		methods: {
			save() {
				this.on.save.dispatch(this.coords);
				this.hide();
			},
			cancel() {
				this.on.cancel.dispatch();
				this.hide();
			},
			show() {
				this.visible = true;
			},
			hide() {
				this.visible = false;
			},
			addPoint(coord) {
				this.coords.push({ ...coord });
			},
			deletePoint(index) {
				this.coords.splice(index, 1);
				this.coords = this.coords;
			},
			dispose() {
				host.remove();
				app.$destroy();
				Object.values(on).forEach((e) => e.detachAll());
			},
			handleChange() {
				this.on.changed.dispatch(this.coords);
			}
		},
		computed: {
			on() {
				return on;
			},
			hasContent() {
				return this.coords && this.coords.length > 0;
			}
		},
		watch: {
			coords(val) {
				this.on.changed.dispatch(val);
			}
		}
	});

	app.on;
	return app;
}
