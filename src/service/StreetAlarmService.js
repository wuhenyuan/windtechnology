/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-08-12 15:16:47
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-08-27 18:29:03
 * @FilePath: \windtechnology\src\service\StreetAlarmService.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { formatTime } from '@src/utils';
import { get } from '@src/utils/http';
import * as turf from '@turf/turf';
import RBush from 'rbush';

const markerAltitude = 100;
class StreetAlarmService {
	constructor(viewer) {
		this.viewer = viewer;
		this.map = viewer.map;
		this.threeLayer = viewer.threeLayer;
		this.lineMarkers = [];
        this.lines = [];
        // this.lineMaterial = this.getNormalMaterial(this.viewer.threeLayer);
        // this.uiInfoMarker = 
		// this.loadLine();
		// this.load();
	}

	getNormalMaterial(threeLayer, fill = true) {
		// 创建纹理
		let texture = null;
		if (fill) {
			texture = new ftcity.TextureLoader().load('./mcity/image/line1.png');
			texture.anisotropy = 16;
			texture.wrapS = ftcity.RepeatWrapping;
			texture.wrapT = ftcity.RepeatWrapping;
			texture.repeat.setX(10);
			texture.repeat.setY(0.9);
		}
		const material = new ftcity.Meshline.MeshLineMaterial({
			color: '#fff',
			map: texture || undefined,
			useMap: !!texture,
			lineWidth: 10,
			resolution: new ftcity.Vector2(threeLayer.getMap().width, threeLayer.getMap().height),
			sizeAttenuation: false,
			transparent: true,
		});
		return material;
	}

	createLineMarker(coord, name, streetData) {
		// const center = line.options.lineString[0].getCenter();
		let uiMarker = new ftcity.ui.UIMarker([coord[0], coord[1], markerAltitude], {
			// <image style="width: 20px; height: 22px;margin-right: 2px;" src="./mcity/image/city/cityIcon.png" />
			content: `
            <div style="cursor:pointer; display: flex; align-items: center; white-space: nowrap; color: white; cursor: pointer; padding: 2px 4px; font-size: 14px; background: url(./mcity/image/city/cityBg.png)"> 
                <div>${name}风速${streetData.maxWindSpeed.toFixed(2)}m/s</div>
            </div>
            `,
            // <div>${line.options.lineString[0].properties.Name}一级大风告警</div>
			verticalAlignment: 'top',
			horizontalAlignment: 'right',
			collision: false,
			collisionFadeIn: false,
		});
		this.lineMarkers.push(uiMarker);
		uiMarker.addTo(this.viewer.map);
	}

	async getStreetLine() {
		if (this.streetJson) {
			return;
		}
		const data = await fetch('./mcity/geojson/石家庄告警示例道路.geojson').then((res) =>
			res.json(),
		);
		const lines = ftcity.GeoJSON.toGeometry(data);
		this.streetJson = data;
		const lineGeometry = {};
		// 同名称道路合并
		lines.forEach((line) => {
			let name = line.properties.Name;
			if (!lineGeometry[name]) {
				lineGeometry[name] = [];
			}
			lineGeometry[name].push(line);
		});
		this.streetGeometry = lineGeometry;
		console.log(this.streetGeometry);
	}

    getCurrentDate() {
        const el = document.getElementById(1559604) || document.getElementById(1559343);
        let dateTime = new Date();
        if(!el) {
            dateTime = new Date();
            dateTime.setSeconds(0)
        } else {
            dateTime = new Date(el.querySelector('input').value);
        }
        dateTime.setMinutes(dateTime.getMinutes() - 10);
        return formatTime(dateTime);
        // return window.biInteractive.timeline.currentTime;
    }

    setHeight(h) {
        return Math.floor(h / 10) * 10;
    }

	async load(height=110) {
        this.removeAll();
        if (!this.currentTime) this.currentTime = this.getCurrentDate();
        const h = this.setHeight(height);
		const { data } = await get('/system/combinationData/analyzeByCity', {
            params: {
                datetime: this.currentTime,
                // datetime: '2025-08-12 04:00:00',
                height: h,
                cityAdcode: '130100'
            }
        });
        if (!data || !data.citySet) return;
		const citySet = data.citySet;
		if (citySet.indexOf('石家庄市') == -1) return;
		const alertResult = data.alertResult;
		// const alertResult = [
        //     {
        //         "rowIdx": 81,
        //         "colIdx": 32,
        //         "latStep": 37.9924994,
        //         "lonStep": 114.19816,
        //         "windSpeed": 1.779521968136751,
        //         "level": 1
        //     },
        //     {
        //         "rowIdx": 96,
        //         "colIdx": 38,
        //         "latStep": 38.366110400000004,
        //         "lonStep": 114.34781500000001,
        //         "windSpeed": 1.749914562481042,
        //         "level": 1
        //     },
        //     {
        //         "rowIdx": 102,
        //         "colIdx": 48,
        //         "latStep": 38.515554800000004,
        //         "lonStep": 114.59724,
        //         "windSpeed": 1.730001194589135,
        //         "level": 1
        //     },
        // ];
		await this.getStreetLine();
		const streets = {};
        if (!this.bushTree) {
            this.bushTree = getBushTree(this.streetJson);
        }
		alertResult.forEach((v) => {
            
			const street = getNearestRoad([v.lonStep, v.latStep], this.bushTree, 2.5);
            if(!street.road || street.distance > 2.5) {
                console.warn('未找到道路');
                return;
            }
			const streetName = street.road.properties.Name;
			if (!streets[streetName]) {
				streets[streetName] = {
					maxWindSpeed: v.windSpeed,
					maxLevel: v.level,
					lat: v.latStep,
					lon: v.lonStep,
				};
			} else {
				if (v.windSpeed > streets[streetName].maxWindSpeed) {
					streets[streetName].maxWindSpeed = v.windSpeed;
					streets[streetName].lat = v.latStep;
					streets[streetName].lon = v.lonStep;
				}
				if (v.level > streets[streetName].maxLevel) {
					streets[streetName].maxLevel = v.level;
					streets[streetName].lat = v.latStep;
					streets[streetName].lon = v.lonStep;
				}
			}
            // console.log(street.distance)
            // this.createLineMarker([v.lonStep, v.latStep], v.windSpeed);
		});

		Object.keys(streets).forEach((streetName) => {
            if (!this.streetGeometry[streetName]) return;
			const streetData = streets[streetName];
            // this.createLine(this.streetGeometry[streetName], streetName, streetData);
            // this.createLineMarker([streetData.lon, streetData.lat], streetName);
            this.createRippleWall(this.streetGeometry[streetName], streetName, streetData);
		});
        if(this.lines.length > 0) {
            this.viewer.threeLayer.addMesh(this.lines);
        }
	}

    createRippleWall(lines, name, streetData) {
        if (!window.funcity) {
            window.funcity = {viewer: this.viewer};
            // Object.defineProperty(this.viewer, 'baseUrl', {
            //     value: './',
            //     writable: false,     // 不可修改
            //     enumerable: true,    // 可枚举
            //     configurable: false  // 不可删除
            // });
            // window.funcity.viewer.baseUrl = './';
        }
        const ripple = new ftcity.RippleWallLine(
			this.viewer.threeLayer,
            {
                config: {
                    "rightSideOptions": {
                        "ftMaterialType": "ripple",
                        "style_rippleWall": {
                            "altitude": 1,
                            "img": {
                                "color": "rgb(255, 255, 255)",
                                "repeatX": 1,
                                "bloom": false,
                                "fill": "./mcity/image/line2.jpg",
                                "speed": 0.5,
                                "direction": 1
                            },
                            "ripple": {
                                "color": "rgb(216, 27, 67)",
                                "bloom": false,
                                "num": 2,
                                "hiz": 0.15,
                                "speed": 10
                            },
                            "opacity": 0.9,
                            "height": 1000
                        },
                        "maxZoom": 22,
                        "minZoom": 0,
                        "renderType": "3D围栏"
                    },
                    "enable": true,
                },
                lineStrings: lines
            }
		);
		ripple.setAltitude(10);
		// ripple.meshes[0].getObject3d().children[0].renderOrder = 200;
		ripple.meshes[0].options.interactive = false;
        const center = ripple.meshes[0].options.newPolygon.getCenter();
		this.createLineMarker([center.x, center.y], name, streetData);
		this.lines.push(ripple);
    }

	async loadLine() {
		await this.getStreetLine();
		this.lines = [];
		const m = this.getNormalMaterial(this.viewer.threeLayer);
		Object.values(this.streetGeometry).forEach((line) => {
			const geoLine = new ftcity.GeoSpriteLine(
				line,
				{
					// center: line.getCenter(),
					speed: 0.06,
					bloom: false,
					maxZoom: 22,
					minZoom: 0,
				},
				m,
				this.viewer.threeLayer,
			);
			geoLine.setAltitude(10);
			geoLine.getObject3d().children[0].renderOrder = 200;
			geoLine.options.interactive = false;
			this.createLineMarker(geoLine);
			// geoLine.hide();
			this.lines.push(geoLine);
		});
		this.viewer.threeLayer.addMesh(this.lines);
	}

	createLine(lines, name, streetData) {
		const geoLine = new ftcity.GeoSpriteLine(
			lines,
			{
				// center: line.getCenter(),
				speed: 0.06,
				bloom: false,
				maxZoom: 22,
				minZoom: 0,
			},
			this.lineMaterial,
			this.viewer.threeLayer,
		);
		geoLine.setAltitude(10);
		geoLine.getObject3d().children[0].renderOrder = 200;
		geoLine.options.interactive = false;
        const center = geoLine.options.lineString[0].getCenter();
		this.createLineMarker([center.x, center.y], name, streetData);
		this.lines.push(geoLine);
	}

	removeAll() {
		this.lineMarkers.forEach((marker) => marker.remove());
		this.lineMarkers = [];
		this.viewer.threeLayer.removeMesh(this.lines);
        this.lines.forEach(v => v.destroy())
        // this.lines.forEach((line) => disposeObject(line.getObject3d()));
        this.lines = [];
	}
}

export default StreetAlarmService;

function getBushTree(roadsGeoJSON) {
    // 初始化 RBush 空间索引
  const tree = new RBush();

  // 为每条道路计算边界框并存入索引
  const items = roadsGeoJSON.features.map((road, index) => {
    const bbox = turf.bbox(road); // 计算道路的边界框
    return {
      minX: bbox[0],
      minY: bbox[1],
      maxX: bbox[2],
      maxY: bbox[3],
      road,
      index,
    };
  });

  // 将道路加载到空间索引中
  tree.load(items);
  return tree;
}

export function getNearestRoad(pointCoord, bushTree, radius=2.5, units = 'kilometers') {
  const point = turf.point(pointCoord);
    const tree = bushTree;
  // 定义搜索区域（例如，点周围 1 公里的缓冲区）
  // 可根据需求调整缓冲区大小
  const buffer = turf.buffer(point, radius, { units });
  const searchBbox = turf.bbox(buffer);

  // 搜索缓冲区范围内的道路
  const nearbyRoads = tree
    .search({
      minX: searchBbox[0],
      minY: searchBbox[1],
      maxX: searchBbox[2],
      maxY: searchBbox[3],
    })
    .map((item) => item.road);

  // 如果缓冲区内没有道路，返回空结果
  if (nearbyRoads.length === 0) {
    return {
      road: null,
      distance: Infinity,
    };
  }

  // 在候选道路中找到最近的道路
  let minDistance = Infinity;
  let nearestRoad = null;

  nearbyRoads.forEach((road) => {
    const snapped = turf.nearestPointOnLine(road, point, { units });
    const distance = turf.distance(point, snapped, { units });

    if (distance < minDistance) {
      minDistance = distance;
      nearestRoad = road;
    }
  });

  return {
    road: nearestRoad,
    distance: minDistance,
  };
}