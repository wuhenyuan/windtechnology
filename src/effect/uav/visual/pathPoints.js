import { GisPath } from '../gisPath';

/**
 * 路径上的航点
 */
export class PathPoints {
	/**
	 * @param {GisPath} target   */
	constructor(target) {
		this._target = target;

		this._target.on.update.add(() => this.update());
	}

	/**@type {ftcity.ui.UIMarker[]} */
	_marks = [];
	_target;

	/**
	 * @type {boolean} **/
	get visible() {
		return this._visible;
	}
	set visible(value) {
		this._visible = value;
		this._marks.forEach((e) => (value ? e.show() : e.hide()));
	}
	_visible = true;

	update() {
		this.clear();
		this.generateMark();
	}

	show() {
		this.visible = true;
		this._marks.forEach((e) => {
			e.show();
		});
	}

	hide() {
		this.visible = false;
		this._marks.forEach((e) => {
			e.show();
		});
	}

	generateMark() {
		this._target.coordPath.forEach((coord, i) => {
			const mark = createPointMark(coord, i);
			mark.addTo(viewer.map);
			this._marks.push(mark);
		});
	}

	clear() {
		this._marks.forEach((mark) => mark.remove());
		this._marks.length = 0;
	}
}

function createPointMark(coord, index) {
	const color = index == 0 ? '#00C063' : '#00AAFF';

	let temp = { ...coord };
	temp.z = temp.z + 50;

	return new ftcity.ui.UIMarker(temp, {
		content: `<!-- point -->
<div
    style="
        width: 40px;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
    "
>
    <span style="position: absolute; translate: 0 -4px"> ${index + 1} </span>
    <!-- prettier-ignore -->
    <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 0C20.4209 0 24.3154 1.78938 27.2627 4.8418L27.3682 4.94727C30.2103 7.89461 32 12 32 16.5264C32 21.1579 30.2102 25.2636 27.3682 28.2109L27.2627 28.3154L16 40L4.7373 28.2109L4.63184 28.1055C1.78974 25.1581 2.0611e-05 21.0526 0 16.5264C0 12.0001 1.78977 7.89461 4.63184 4.94727L4.7373 4.7373C7.68469 1.78992 11.5789 6.43346e-08 16 0Z" 
    fill="${color}"/>
    </svg>
</div>
<!--  -->
`,
		verticalAlignment: 'top'
	});
}
