import TextFollower from './TextFollower.js';

class ProvincePaintTools {
	constructor(viewer) {
		this.viewer = viewer;
		this.map = viewer.map;
		this.vectorLayer =
			this.map.getLayer('editLayer') ?? new window.ftcity.VectorLayer('editLayer').addTo(this.map);
		this.canvas =
			document.querySelector('.maptalks-canvas-layer canvas') ||
			document.querySelector('.ftcity-canvas-layer canvas');
		this.textFollower = new TextFollower({
			containerId: 'maptalkContainer',
			followTextId: 'follow-text'
		});
		this.textFollower.init();
		this.markers = [];
		this.emitter = window.emitter;
		// 矩形绘制相关
		this.isDrawing = false;
		this.startPoint = null;
		this.rectangleMesh = null;
		this.clickHandler = null;
		this.mousemoveHandler = null;
		this.raycaster = new THREE.Raycaster();
		this.startMarker = null; // 起点标签
		this.endMarker = null; // 终点标签

		// 折线绘制相关
		this.polylinePoints = []; // 存储折线的点
		this.polylineMesh = null; // 折线网格
		this.polylineMarkers = []; // 折线的标记点

		// 存储绘制结果
		this._drawResult = null;
		
		// 将绘制方法暴露到全局，方便控制台调用
		window.drawTools = {
			startPolylineCutting: () => {
				this.clearVectorLayer();
				this.startPolylineCutting();
			},
		};
	}

	// 获取绘制结果
	get drawResult() {
		return this._drawResult;
	}

	// 获取射线投射点
	getRaycastPoint(containerPoint) {
		const mouse = new THREE.Vector2();
		mouse.x = (containerPoint.x / 1920) * 2 - 1;
		mouse.y = -(containerPoint.y / 1080) * 2 + 1;

		this.raycaster.setFromCamera(mouse, this.viewer.threeLayer.getCamera());
		const intersects = this.raycaster.intersectObjects(
			[window.mapService.modelService.pickUpMask],
			true
		);

		return intersects.length > 0 ? intersects[0].point : null;
	}

	// 更新矩形和标签
	updateRectangleAndMarker(point) {
		if (!point) return;

		// 更新矩形
		this.createRectangle(this.startPoint, point);

		// 更新终点标签
		if (this.endMarker) {
			const coordinates = window.mapService.modelService.getActualCoordinate(point);
			this.endMarker.setCoordinates(coordinates);
			this.endMarker.setContent(`[${coordinates[0].toFixed(2)}, ${coordinates[1].toFixed(2)}]`);
		}
	}

	// 矩形剖切
	startDrawing() {
		this.textFollower.setText('点击【左键】开始绘制');
		this.textFollower.enable();
		this.isDrawing = false;
		this.startPoint = null;
		this._drawResult = null;

		if (this.rectangleMesh) {
			this.viewer.threeLayer.getScene().remove(this.rectangleMesh);
			this.clearVectorLayer();
			this.rectangleMesh = null;
		}

		// 先移除可能存在的事件监听
		if (this.clickHandler) {
			this.map.off('click', this.clickHandler);
		}
		if (this.mousemoveHandler) {
			this.map.off('mousemove', this.mousemoveHandler);
		}

		if (!this.canvas) return;

		let isFinished = false; // 添加标志来控制是否完成绘制

		this.clickHandler = (e) => {
			if (!window.mapService.modelService.pickUpMask || isFinished) return;

			const point = this.getRaycastPoint(e.containerPoint);
			if (!point) return;

			if (!this.isDrawing) {
				this.startPoint = point;
				this.isDrawing = true;
				this.textFollower.setText('点击【左键】结束绘制');

				const coordinates = window.mapService.modelService.getActualCoordinate(point);
				this.startMarker = this.createMarker(coordinates);
				this.endMarker = this.createMarker(coordinates);

				this.createRectangle(this.startPoint, point);
			} else {
				isFinished = true; // 标记绘制完成
				this.isDrawing = false;
				this.textFollower.disable();

				const minX = Math.min(this.startPoint.x, point.x);
				const maxX = Math.max(this.startPoint.x, point.x);
				const minY = Math.min(this.startPoint.y, point.y);
				const maxY = Math.max(this.startPoint.y, point.y);

				const corners = [
					new THREE.Vector3(minX, minY, this.startPoint.z),
					new THREE.Vector3(maxX, minY, this.startPoint.z),
					new THREE.Vector3(maxX, maxY, this.startPoint.z),
					new THREE.Vector3(minX, maxY, this.startPoint.z)
				];

				this._drawResult = {
					type: 'rectangle',
					coordinates: corners
				};

				this.emitter.emit('draw-end', { drawtype: 'polygon', drawresult: this._drawResult });

				// 移除事件监听
				this.map.off('click', this.clickHandler);
				this.map.off('mousemove', this.mousemoveHandler);
				this.clickHandler = null;
				this.mousemoveHandler = null;
			}
		};

		this.mousemoveHandler = (e) => {
			if (!this.isDrawing || !this.startPoint || isFinished) return;
			const point = this.getRaycastPoint(e.containerPoint);
			if (point) {
				this.updateRectangleAndMarker(point);
			}
		};

		this.map.on('click', this.clickHandler);
		this.map.on('mousemove', this.mousemoveHandler);
	}

	// 水平剖切
	startHorizontalCutting() {
		this.textFollower.setText('点击【左键】开始绘制');
		this.textFollower.enable();
		this.isDrawing = false;
		this.startPoint = null;
		this._drawResult = null;
		if (this.lineMesh) {
			this.viewer.threeLayer.getScene().remove(this.lineMesh);
			this.lineMesh = null;
		}

		this.clearDrawEvents();
		if (!this.canvas) return;

		this.clickHandler = (e) => {
			if (!window.mapService.modelService.pickUpMask) return;

			const point = this.getRaycastPoint(e.containerPoint);
			if (!point) return;

			if (!this.isDrawing) {
				this.startPoint = point;
				this.isDrawing = true;
				this.textFollower.setText('点击【左键】结束绘制');

				const coordinates = window.mapService.modelService.getActualCoordinate(point);
				this.startMarker = this.createMarker(coordinates);
				this.endMarker = this.createMarker(coordinates);

				this.createHorizontalLine(this.startPoint, point);
			} else {
				this.isDrawing = false;
				this.textFollower.disable();

				const minX = Math.min(this.startPoint.x, point.x);
				const maxX = Math.max(this.startPoint.x, point.x);
				const endPoint = new THREE.Vector3(maxX, this.startPoint.y, this.startPoint.z);
				const startPoint = new THREE.Vector3(minX, this.startPoint.y, this.startPoint.z);

				this._drawResult = {
					type: 'horizontalLine',
					coordinates: [startPoint, endPoint]
				};

				this.emitter.emit('draw-end', { drawtype: 'y', drawresult: this._drawResult });

				this.clearDrawEvents();
			}
		};

		this.mousemoveHandler = (e) => {
			if (!this.isDrawing || !this.startPoint) return;
			const point = this.getRaycastPoint(e.containerPoint);
			if (point) {
				const horizontalEndPoint = new THREE.Vector3(point.x, this.startPoint.y, this.startPoint.z);
				this.createHorizontalLine(this.startPoint, horizontalEndPoint);

				const coordinates = window.mapService.modelService.getActualCoordinate(horizontalEndPoint);
				this.endMarker.setCoordinates(coordinates);
				this.endMarker.setContent(`[${coordinates[0].toFixed(2)}, ${coordinates[1].toFixed(2)}]`);
			}
		};

		this.map.on('click', this.clickHandler);
		this.map.on('mousemove', this.mousemoveHandler);
	}

	// 创建水平线
	createHorizontalLine(startPoint, endPoint) {
		// 清除之前的线
		if (this.lineMesh) {
			this.viewer.threeLayer.getScene().remove(this.lineMesh);
		}

		// 创建线的几何体
		const points = [];
		points.push(startPoint);
		points.push(endPoint);

		const geometry = new THREE.BufferGeometry().setFromPoints(points);
		const material = new THREE.LineBasicMaterial({
			color: 0x00ffea,
			linewidth: 2
		});

		this.lineMesh = new THREE.Line(geometry, material);
		this.viewer.threeLayer.getScene().add(this.lineMesh);
	}

	// 垂直剖切
	startVerticalCutting() {
		this.textFollower.setText('点击【左键】开始绘制');
		this.textFollower.enable();
		this.isDrawing = false;
		this.startPoint = null;
		this._drawResult = null;

		if (this.lineMesh) {
			this.viewer.threeLayer.getScene().remove(this.lineMesh);
			this.lineMesh = null;
		}

		this.clearDrawEvents();
		if (!this.canvas) return;

		this.clickHandler = (e) => {
			if (!window.mapService.modelService.pickUpMask) return;

			const point = this.getRaycastPoint(e.containerPoint);
			if (!point) return;

			if (!this.isDrawing) {
				this.startPoint = point;
				this.isDrawing = true;
				this.textFollower.setText('点击【左键】结束绘制');

				const coordinates = window.mapService.modelService.getActualCoordinate(point);
				this.startMarker = this.createMarker(coordinates);
				this.endMarker = this.createMarker(coordinates);

				this.createVerticalLine(this.startPoint, point);
			} else {
				this.isDrawing = false;
				this.textFollower.disable();

				const minY = Math.min(this.startPoint.y, point.y);
				const maxY = Math.max(this.startPoint.y, point.y);
				const endPoint = new THREE.Vector3(this.startPoint.x, maxY, this.startPoint.z);
				const startPoint = new THREE.Vector3(this.startPoint.x, minY, this.startPoint.z);

				this._drawResult = {
					type: 'verticalLine',
					coordinates: [startPoint, endPoint]
				};
				this.emitter.emit('draw-end', { drawtype: 'x', drawresult: this._drawResult });

				this.clearDrawEvents();
			}
		};

		this.mousemoveHandler = (e) => {
			if (!this.isDrawing || !this.startPoint) return;
			const point = this.getRaycastPoint(e.containerPoint);
			if (point) {
				const verticalEndPoint = new THREE.Vector3(this.startPoint.x, point.y, this.startPoint.z);
				this.createVerticalLine(this.startPoint, verticalEndPoint);

				const coordinates = window.mapService.modelService.getActualCoordinate(verticalEndPoint);
				this.endMarker.setCoordinates(coordinates);
				this.endMarker.setContent(`[${coordinates[0].toFixed(2)}, ${coordinates[1].toFixed(2)}]`);
			}
		};

		this.map.on('click', this.clickHandler);
		this.map.on('mousemove', this.mousemoveHandler);
	}

	// 创建垂直线
	createVerticalLine(startPoint, endPoint) {
		// 清除之前的线
		if (this.lineMesh) {
			this.viewer.threeLayer.getScene().remove(this.lineMesh);
		}

		// 创建线的几何体
		const points = [];
		points.push(startPoint);
		points.push(endPoint);

		const geometry = new THREE.BufferGeometry().setFromPoints(points);
		const material = new THREE.LineBasicMaterial({
			color: 0x00ffea,
			linewidth: 2
		});

		this.lineMesh = new THREE.Line(geometry, material);
		this.viewer.threeLayer.getScene().add(this.lineMesh);
	}

	// 绘制折线
	startPolylineCutting() {
		this.textFollower.setText('点击【左键】添加点，右键结束绘制');
		this.textFollower.enable();
		this.isDrawing = false;
		this._drawResult = null;
		this.polylinePoints = [];
		if (this.polylineMesh) {
			this.viewer.threeLayer.getScene().remove(this.polylineMesh);
			this.polylineMesh = null;
		}
		this.clearDrawEvents();
		if (!this.canvas) return;

		this.clickHandler = (e) => {
			if (!window.mapService.modelService.pickUpMask) return;
			
			// 单击添加点
			const point = this.getRaycastPoint(e.containerPoint);
			if (!point) return;
			this.polylinePoints.push(point);
			this.isDrawing = true;
			// 创建标记点
			const coordinates = window.mapService.modelService.getActualCoordinate(point);
			const marker = this.createMarker(coordinates);
			this.polylineMarkers.push(marker);
			// 如果有两个或更多点，则绘制折线
			if (this.polylinePoints.length >= 2) {
				this.createPolyline(this.polylinePoints);
			}
		};

		// 添加右键点并结束绘制
		this.contextmenuHandler = (e) => {
			// 获取右键点击的点并添加到路径中
			const point = this.getRaycastPoint(e.containerPoint);
			if (point) {
				// 添加最后一个点
				this.polylinePoints.push(point);
				
				// 为最后一个点创建标记
				const coordinates = window.mapService.modelService.getActualCoordinate(point);
				const marker = this.createMarker(coordinates);
				this.polylineMarkers.push(marker);
				
				// 更新折线显示
				this.createPolyline(this.polylinePoints);
			}
			
			// 如果有至少两个点，则完成绘制
			if (this.polylinePoints.length >= 2) {
				this.isDrawing = false;
				this.textFollower.disable();
				this._drawResult = {
					type: 'polyline',
					coordinates: [...this.polylinePoints]
				};
				this.emitter.emit('draw-end', { drawtype: 'polyline', drawresult: this._drawResult });
				this.clearDrawEvents();
			}
		};

		this.mousemoveHandler = (e) => {
			if (!this.isDrawing || this.polylinePoints.length === 0) return;
			const point = this.getRaycastPoint(e.containerPoint);
			if (point) {
				// 创建临时折线（包含鼠标当前位置）
				const tempPoints = [...this.polylinePoints, point];
				this.createPolyline(tempPoints);
			}
		};
		this.map.on('click', this.clickHandler);
		this.map.on('contextmenu', this.contextmenuHandler);
		this.map.on('mousemove', this.mousemoveHandler);
	}

	createPolyline(points) {
		if (this.polylineMesh) {
			this.viewer.threeLayer.getScene().remove(this.polylineMesh);
		}
		const geometry = new THREE.BufferGeometry().setFromPoints(points);
		const material = new THREE.LineBasicMaterial({
			color: 0x00ffea,
			linewidth: 2
		});
		this.polylineMesh = new THREE.Line(geometry, material);
		this.viewer.threeLayer.getScene().add(this.polylineMesh);
	}

	createMarker(coordinate) {
		const marker = new window.ftcity.Label(
			`[${coordinate[0].toFixed(2)}, ${coordinate[1].toFixed(2)}]`,
			coordinate,
			{
				boxStyle: {
					padding: [12, 8],
					verticalAlignment: 'top',
					horizontalAlignment: 'left',
					minWidth: 120,
					minHeight: 30,
					symbol: {
						markerType: 'square',
						markerFill: '#04172D80',
						markerLineColor: '#04172D80',
						markerFillOpacity: 1
					}
				},
				textSymbol: {
					textFaceName: 'monospace',
					textFill: '#00FFEA',
					textSize: 14,
					textWeight: 'bold',
					textVerticalAlignment: 'top'
				},
				properties: {
					altitude: coordinate[2]
				}
			}
		);

		this.markers.push(marker);
		this.vectorLayer.addGeometry(marker);
		return marker;
	}

	// 创建矩形平面
	createRectangle(startPoint, endPoint) {
		// 清除之前的矩形
		if (this.rectangleMesh) {
			this.viewer.threeLayer.getScene().remove(this.rectangleMesh);
		}

		// 计算矩形的中心点和尺寸
		const center = new THREE.Vector3(
			(startPoint.x + endPoint.x) / 2,
			(startPoint.y + endPoint.y) / 2,
			startPoint.z
		);

		const width = Math.abs(endPoint.x - startPoint.x);
		const height = Math.abs(endPoint.y - startPoint.y);

		// 创建矩形几何体
		const geometry = new THREE.PlaneGeometry(width, height);
		const material = new THREE.MeshBasicMaterial({
			color: 0x00ffea,
			transparent: true,
			opacity: 0.3,
			side: THREE.DoubleSide
		});

		// 创建矩形网格
		const mesh = new THREE.Mesh(geometry, material);
		mesh.position.copy(center);

		// 创建边框
		const edges = new THREE.EdgesGeometry(geometry);
		const lineMaterial = new THREE.LineBasicMaterial({
			color: 0x00ffea,
			lineWidth: 30
		});
		const wireframe = new THREE.LineSegments(edges, lineMaterial);
		wireframe.position.copy(center);

		// 创建矩形组
		this.rectangleMesh = new THREE.Group();
		this.rectangleMesh.add(mesh);
		this.rectangleMesh.add(wireframe);

		// 添加到场景
		this.viewer.threeLayer.getScene().add(this.rectangleMesh);
	}

	clearDrawEvents() {
		if (this.clickHandler) {
			this.map.off('click', this.clickHandler);
		}
		if (this.mousemoveHandler) {
			this.map.off('mousemove', this.mousemoveHandler);
		}
		if (this.contextmenuHandler) {
			this.map.off('contextmenu', this.contextmenuHandler);
		}
		this.clickHandler = null;
		this.mousemoveHandler = null;
		this.contextmenuHandler = null;
		this.startMarker = null;
		this.endMarker = null;
	}

	// 清理图层
	clearVectorLayer() {
		mapService.edgeclass.setEdgeVisible(false);
		// 清除矢量图层
		if (this.vectorLayer) {
			this.vectorLayer.clear();
		}

		// 清除矩形
		if (this.rectangleMesh) {
			this.viewer.threeLayer.getScene().remove(this.rectangleMesh);
			this.rectangleMesh = null;
		}

		// 清除线段
		if (this.lineMesh) {
			this.viewer.threeLayer.getScene().remove(this.lineMesh);
			this.lineMesh = null;
		}

		// 清除折线
		if (this.polylineMesh) {
			this.viewer.threeLayer.getScene().remove(this.polylineMesh);
			this.polylineMesh = null;
		}

		// 清除标签
		this.startMarker = null;
		this.endMarker = null;
		this.polylineMarkers = [];
		this.polylinePoints = [];

		// 重置状态
		this.isDrawing = false;
		this.startPoint = null;
		this._drawResult = null;
		this.textFollower.disable();
	}
}

export default ProvincePaintTools;
