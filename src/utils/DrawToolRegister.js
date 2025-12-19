import { isFunction } from 'lodash';
import { extendSymbol } from 'maptalks/src/core/util';

/**
 * 当地形存在时就不能通过update prj来控制Geometry的坐标数据了,因为有了地形后prj对应的
 * Coordinate是另外一个Coordinate,如果还是update prj,那么就会导致Geometry的coordinates又变成非地形下的coordinate了
 * 因为prj里没有考虑海拔
 * @param {*} projection
 * @param {*} prjCoords
 * @param {*} mapEvent
 * @returns Coordinate | Coordinate[]
 */

export function queryTerrainCoordinates(projection, prjCoords, mapEvent) {
	const isArray = Array.isArray(prjCoords);
	if (!isArray) {
		prjCoords = [prjCoords];
	}
	let coordinates;
	let transformCoordinate;
	if (mapEvent && mapEvent.drawTool && mapEvent.drawTool.options) {
		transformCoordinate = mapEvent.drawTool.options.transformCoordinate;
	}
	if (transformCoordinate && isFunction(transformCoordinate)) {
		coordinates = prjCoords.map((c) => {
			return projection.unproject(c);
		});
		coordinates = coordinates.map((c) => {
			const newCoordinata = transformCoordinate(c, mapEvent);
			return newCoordinata || c;
		});
	} else {
		if (!mapEvent || !mapEvent.target || !mapEvent.target._queryTerrainInfo) {
			coordinates = prjCoords.map((c) => {
				return projection.unproject(c);
			});
			return isArray ? coordinates : coordinates[0];
		}
		const map = mapEvent.target;
		const enableAltitude = mapEvent.enableAltitude;
		coordinates = prjCoords.map((c) => {
			//prj to container point
			if (enableAltitude) {
				const point = map.prjToContainerPoint(c);
				const terrain = map._queryTerrainInfo(point);
				if (terrain && terrain.coordinate) {
					return terrain.coordinate;
				}
			}
			return projection.unproject(c);
		});
	}
	return isArray ? coordinates : coordinates[0];
}

export const circleHooks = {
	create: function(projection, prjCoord, mapEvent) {
		// const center = projection.unproject(prjCoord[0]);
		const center = queryTerrainCoordinates(projection, prjCoord[0], mapEvent);
		// circle._setPrjCoordinates(prjCoord[0]);
		return new ftcity.Circle(center, 0);
	},
	update: function(projection, prjPath, geometry, mapEvent) {
		const map = geometry.getMap();
		const prjCoord = Array.isArray(prjPath) ? prjPath[prjPath.length - 1] : prjPath;
		// const nextCoord = projection.unproject(prjCoord);
		const nextCoord = queryTerrainCoordinates(projection, prjCoord, mapEvent);
		const radius = map.computeLength(geometry.getCenter(), nextCoord);
		geometry.setRadius(radius);
	},
	generate: function(geometry) {
		return geometry;
	}
};

// DrawTool.registerMode(
//   'circle',
//   extend(
//     {
//       clickLimit: 2,
//       action: ['click', 'mousemove', 'click']
//     },
//     circleHooks
//   )
// );

// DrawTool.registerMode(
//   'freeHandCircle',
//   extend(
//     {
//       action: ['mousedown touchstart', 'mousemove touchmove', 'mouseup touchend']
//     },
//     circleHooks
//   )
// );

export const ellipseHooks = {
	create: function(projection, prjCoord, mapEvent) {
		// const center = projection.unproject(prjCoord[0]);
		const center = queryTerrainCoordinates(projection, prjCoord[0], mapEvent);
		// ellipse._setPrjCoordinates(prjCoord[0]);
		return new ftcity.Ellipse(center, 0, 0);
	},
	update: function(projection, prjPath, geometry, mapEvent) {
		const map = geometry.getMap();
		const center = geometry.getCenter();
		const prjCoord = Array.isArray(prjPath) ? prjPath[prjPath.length - 1] : prjPath;
		// const nextCoord = projection.unproject(prjCoord);
		const nextCoord = queryTerrainCoordinates(projection, prjCoord, mapEvent);
		const rx = map.computeLength(
			center,
			new ftcity.Coordinate({
				x: nextCoord.x,
				y: center.y
			})
		);
		const ry = map.computeLength(
			center,
			new ftcity.Coordinate({
				x: center.x,
				y: nextCoord.y
			})
		);
		geometry.setWidth(rx * 2);
		geometry.setHeight(ry * 2);
	},
	generate: function(geometry) {
		return geometry;
	}
};

// DrawTool.registerMode(
//   'ellipse',
//   extend(
//     {
//       clickLimit: 2,
//       action: ['click', 'mousemove', 'click']
//     },
//     ellipseHooks
//   )
// );

// DrawTool.registerMode(
//   'freeHandEllipse',
//   extend(
//     {
//       action: ['mousedown touchstart', 'mousemove touchmove', 'mouseup touchend']
//     },
//     ellipseHooks
//   )
// );

export const rectangleHooks = {
	create: function(projection, prjCoords, mapEvent, altitude) {
		const rect = new ftcity.Polygon([]);
		rect._firstClick = { ...prjCoords[0], z: altitude[0] };
		return rect;
	},
	update: function(projection, prjCoords, geometry, mapEvent, altitude) {
		const map = geometry.getMap();
		const containerPoint = mapEvent['containerPoint'];
		const firstClick = map.prjToContainerPoint(geometry._firstClick);
		const ring = [
			[firstClick.x, firstClick.y],
			[containerPoint.x, firstClick.y],
			[containerPoint.x, containerPoint.y],
			[firstClick.x, containerPoint.y]
		];
		const prjs = ring.map((c) => map._containerPointToPrj(new ftcity.Point(c)));
		const coordinates = queryTerrainCoordinates(projection, prjs, mapEvent);
		// geometry.setCoordinates(ring.map(c => map.containerPointToCoord(new Point(c))));
		// geometry._setPrjCoordinates(prjs);
		geometry.setCoordinates(coordinates);
		// geometry.setProperties({ altitude: mapService.modelService.currentPoint[2] });
	},
	generate: function(geometry) {
		return geometry;
	}
};

// DrawTool.registerMode(
//   'rectangle',
//   extend(
//     {
//       clickLimit: 2,
//       action: ['click', 'mousemove', 'click']
//     },
//     rectangleHooks
//   )
// );

// DrawTool.registerMode(
//   'freeHandRectangle',
//   extend(
//     {
//       action: ['mousedown touchstart', 'mousemove touchmove', 'mouseup touchend']
//     },
//     rectangleHooks
//   )
// );

export const pointHooks = {
	create: function(projection, prjCoord, mapEvent, altitude) {
		// const center = projection.unproject(prjCoord[0]);
		const center = queryTerrainCoordinates(projection, prjCoord[0], mapEvent);
		// marker._setPrjCoordinates(prjCoord[0]);
		// 防止点闪烁，在create阶段隐藏，在update阶段显示
		return new ftcity.Marker(center).hide();
	},
	generate: function(geometry) {
		return geometry;
	},
	update: function(projection, prjCoord, geometry, mapEvent, altitude) {
		if (Array.isArray(prjCoord)) {
			prjCoord = prjCoord[prjCoord.length - 1];
		}
		if (!prjCoord) {
			return geometry;
		}
		// const coordinate = projection.unproject(prjCoord);
		const coordinate = queryTerrainCoordinates(projection, prjCoord, mapEvent);
		geometry.setCoordinates(coordinate);
		if (altitude && altitude[1]) geometry.setProperties({ altitude: altitude[1] });
		geometry.show();
		return geometry;
	}
};

// DrawTool.registerMode('point', {
//   clickLimit: 1,
//   action: ['click', 'mousemove'],
// });

export const polygonHooks = {
	create: function(projection, prjPath, mapEvent) {
		// const path = prjPath.map(c => projection.unproject(c));
		const path = queryTerrainCoordinates(projection, prjPath, mapEvent);
		const line = new ftcity.LineString(path);
		// line._setPrjCoordinates(prjPath);
		line.setCoordinates(path);
		return line;
	},
	update: function(projection, path, geometry, mapEvent) {
		const symbol = geometry.getSymbol();
		let prjCoords;
		if (Array.isArray(path)) {
			prjCoords = path;
		} else {
			// prjCoords = geometry._getPrjCoordinates();
			prjCoords = geometry._drawPrjs || [];
			prjCoords.push(path);
		}
		geometry._drawPrjs = prjCoords;
		// const coordinates = prjCoords.map(c => projection.unproject(c));
		const coordinates = queryTerrainCoordinates(projection, prjCoords, mapEvent);

		// geometry._setPrjCoordinates(prjCoords);
		geometry.setCoordinates(coordinates);
		const layer = geometry.getLayer();
		if (layer) {
			let polygon = layer.getGeometryById('polygon');
			if (!polygon && prjCoords.length >= 3) {
				polygon = new ftcity.Polygon([coordinates], {
					id: 'polygon',
					zIndex: -1
				});
				if (symbol) {
					const pSymbol = extendSymbol(symbol, {
						lineOpacity: 0
					});
					polygon.setSymbol(pSymbol);
				}
				polygon.addTo(layer);
			}
			if (polygon) {
				// polygon._setPrjCoordinates(prjCoords);
				polygon.setCoordinates([coordinates]);
			}
		}
	},
	generate: function(geometry) {
		const polygon = new ftcity.Polygon(geometry.getCoordinates(), {
			symbol: geometry.getSymbol(),
			properties: geometry.getProperties()
		});
		// polygon._setPrjCoordinates(geometry._getPrjCoordinates());
		polygon._projCode = geometry._projCode;
		return polygon;
	}
};

// DrawTool.registerMode(
//   'polygon',
//   extend(
//     {
//       action: ['click', 'mousemove', 'dblclick']
//     },
//     polygonHooks
//   )
// );

// DrawTool.registerMode(
//   'freeHandPolygon',
//   extend(
//     {
//       action: ['mousedown touchstart', 'mousemove touchmove', 'mouseup touchend']
//     },
//     polygonHooks
//   )
// );

export const lineStringHooks = {
	create: function(projection, prjPath, mapEvent, altitude) {
		// const path = prjPath.map(c => projection.unproject(c));
		const path = queryTerrainCoordinates(projection, prjPath, mapEvent);
		const line = new ftcity.LineString(path);
		// line._setPrjCoordinates(prjPath);
		line.setCoordinates(path);
		line.setProperties({ altitude: altitude ?? 0 });
		return line;
	},
	update: function(projection, prjPath, geometry, mapEvent, altitude) {
		let prjCoords;
		if (Array.isArray(prjPath)) {
			prjCoords = prjPath;
		} else {
			// prjCoords = geometry._getPrjCoordinates();
			prjCoords = geometry._drawPrjs || [];
			prjCoords.push(prjPath);
		}
		// const path = prjCoords.map(c => projection.unproject(c));
		// geometry.setCoordinates(path);
		// geometry._setPrjCoordinates(prjCoords);
		geometry._drawPrjs = prjCoords;
		const path = queryTerrainCoordinates(projection, prjCoords, mapEvent);
		geometry.setCoordinates(path);
		if (altitude) {
			const newAltitude = altitude.map((item) => item ?? 0);
			geometry.setProperties({ altitude: newAltitude });
		}
	},
	generate: function(geometry) {
		return geometry;
	}
};

// DrawTool.registerMode(
//   'linestring',
//   extend(
//     {
//       action: ['click', 'mousemove', 'dblclick']
//     },
//     lineStringHooks
//   )
// );

// DrawTool.registerMode(
//   'freeHandLinestring',
//   extend(
//     {
//       action: ['mousedown touchstart', 'mousemove touchmove', 'mouseup touchend']
//     },
//     lineStringHooks
//   )
// );

// DrawTool.registerMode('arccurve', {
//   action: ['click', 'mousemove', 'dblclick'],
//   create: function (projection, prjPath) {
//     const path = prjPath.map((c) => projection.unproject(c));
//     const arc = new ArcCurve(path);
//     arc._setPrjCoordinates(prjPath);
//     return arc;
//   },
//   update: lineStringHooks.update,
//   generate: function (geometry) {
//     return geometry;
//   }
// });

// DrawTool.registerMode('quadbeziercurve', {
//   action: ['click', 'mousemove', 'dblclick'],
//   create: function (projection, prjPath) {
//     const path = prjPath.map((c) => projection.unproject(c));
//     const curve = new QuadBezierCurve(path);
//     curve._setPrjCoordinates(prjPath);
//     return curve;
//   },
//   update: lineStringHooks.update,
//   generate: function (geometry) {
//     return geometry;
//   }
// });

// DrawTool.registerMode('cubicbeziercurve', {
//   action: ['click', 'mousemove', 'dblclick'],
//   create: function (projection, prjPath) {
//     const path = prjPath.map((c) => projection.unproject(c));
//     const curve = new CubicBezierCurve(path);
//     curve._setPrjCoordinates(prjPath);
//     return curve;
//   },
//   update: lineStringHooks.update,
//   generate: function (geometry) {
//     return geometry;
//   }
// });

// TODO When action contains 'mousedown', It is in drag mode.
// DrawTool.registerMode('boxZoom', {
//   action: ['mousedown', 'mousemove', 'mouseup'],
//   create: function (projection, prjCoord) {
//     prjCoord = prjCoord[0];
//     const center = projection.unproject(prjCoord);
//     const marker = new Marker(center);
//     marker._firstClick = prjCoord;
//     return marker;
//   },
//   update: function (projection, prjCoord, geometry, param) {
//     const map = geometry.getMap();
//     const p1 = map.prjToContainerPoint(geometry._firstClick),
//       p2 = param['containerPoint'];
//     prjCoord = map._containerPointToPrj(new Coordinate(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y)));
//     const center = projection.unproject(prjCoord);
//     geometry.setCoordinates(center)._setPrjCoordinates(prjCoord);
//     geometry.updateSymbol({
//       markerWidth: Math.abs(p1.x - p2.x),
//       markerHeight: Math.abs(p1.y - p2.y)
//     });
//   },
//   generate: function (geometry) {
//     return geometry;
//   }
// });
