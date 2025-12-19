import TextFollower from './TextFollower.js';
import DrawTools from '../utils/DrawTools.js';

class PaintTools {
	constructor(viewer, onEndDraw) {
		this.viewer = viewer;
		this.map = viewer.map;
		this.emitter = window.emitter;
		this.polygon = null;
		this.vectorLayer = null;
		this.polygons = [];
		this.isActive = false;
		this.canvas =
			document.querySelector('.maptalks-canvas-layer canvas') ||
			document.querySelector('.ftcity-canvas-layer canvas');
		this.textFollower = new TextFollower({
			containerId: 'maptalkContainer',
			followTextId: 'follow-text'
		});
		this.textFollower.init();
		this.initEventListeners();
	}

	get pathCoordinates() {
		return this.polygons;
	}

	initEventListeners() {
		this.map.on('click', this.handleMapClick);
		this.map.on('mousemove', this.handleMouseMove);
		this.map.on('contextmenu', this.handleContextMenu);
		// this.map.on('dblclick', this.handleDoubleClick);
	}

	handleMapClick = () => {
		if (!this.paintTool) return;
		this.isActive = true;
	};

	handleMouseMove = () => {
		if (!this.isActive) return;
		const currentMarkerNum = this.paintTool.getCurrentGeometry()?._coordinates.length || 0;
		if (currentMarkerNum <= 2) {
			this.textFollower.setText('点击【左键】结束绘制');
		}
	};

	handleContextMenu = (e) => {
		if (!this.isActive) return;
		// this.undoTool();
		return false;
	};

	activate(index) {
		this.activeTab = index;
		this.startDrawing();
	}

	deactivate() {
		this.isActive = false;
		if (this.paintTool) {
			this.paintTool.disable();
		}
	}

	startDrawing() {
		// mapService.modelService.pointLayer.removeMarkerListener();
		this.canvas.style.cursor = 'crosshair';
		this.paintTool = new DrawTools({mode: 'Rectangle'}).addTo(this.map).enable();
		this.paintTool
			.setSymbol({
				lineColor: '#2ADFFF',
				lineWidth: 2,
				polygonFill: 'rgba(42, 191, 255, 0.80)',
				polygonOpacity: 0.3
			})
			.enable();
		this.vectorLayer =
			this.map.getLayer('editLayer') ?? new window.ftcity.VectorLayer('editLayer').addTo(this.map);
		this.paintTool.on('drawend', this.handleDrawEnd);
	}

	stopDrawing() {
		if (this.paintTool) {
			this.paintTool.disable();
		}
	}

	handleDrawEnd = (e) => {
		const geometry = e.geometry;
		// geometry.setProperties({altitude: 155000});
		this.vectorLayer.addGeometry(geometry);
		this.polygons.push(e.geometry);
		this.paintTool.disable();
		this.textFollower.disable();
		this.canvas.style.cursor = 'default';
		this.isActive = false;
		console.log(e.geometry._coordinates);
	};

	undoTool() {
		this.paintTool.undo();
	}

	clearDrawing() {
		if (this.vectorLayer) {
			this.vectorLayer.clear();
			this.polygons = [];
		}
		this.stopDrawing();
	}
}

export default PaintTools;
