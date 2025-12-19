const CityConfig = {
	environment: {
		postProcessing: {
			ssaoEnabled: false,
			ssaoMinDistance: 0.001,
			dofAperture: 0.025,
			ssrEnabled: false,
			colorExposure: 0,
			colorBrightness: 0,
			colorContrast: 0,
			enabled: false,
			colorHue: 0,
			ssaoRadius: 5,
			ssaoMaxDistance: 10,
			ssrDistance: 0,
			dofEnabled: false,
			bloomThreshold: 0.7,
			ssrThickness: 0,
			unrealBloomEnabled: false,
			colorCorrectionEnbled: false,
			bloomRadius: 0.7,
			colorSaturation: 0,
			colorTint: 0,
			coloTemperature: 0,
			smaaEnabled: true,
			dofMaxblur: 0.01,
			outlineEnabled: true,
			dofFocus: 50,
			gammaEnabled: false,
			bloomStrength: 0.6
		},
		renderer: {
			toneMapping: 'Linear',
			colorSpace: 'SRGBTransfer',
			exposure: 1,
			shadowEnabled: true
		},
		skyBox: {
			enable: true,
			skyboxData: {
				img: [
					'version-test/cityScene/1407968381/right_81e70256-20b9-4d44-bdc0-623db58d1ffe.jpg',
					'version-test/cityScene/1407968381/left_5d7a5679-f3db-407d-b612-79632ef244d2.jpg',
					'version-test/cityScene/1407968381/bottom_baf183f5-bdad-47e1-ae65-4b2c86523b7a.jpg',
					'version-test/cityScene/1407968381/top_884e9986-6914-41de-a18f-4324202fa486.jpg',
					'version-test/cityScene/1407968381/front_a9e4eac7-ac15-4827-9572-20e319e6ca82.jpg',
					'version-test/cityScene/1407968381/back_278870ee-dc2c-494c-837c-b4c595556a6e.jpg'
				],
				name: 'skyImgFolder.zip'
			},
			backgroundUrl: 'version-test/36729564-0662-47e1-8666-6550b7f9c0a3.jpg',
			backgroundType: '天空盒',
			backgroundColor: 'rgb(36, 49, 94)'
		},
		lightsShow: false,
		spaceEffect: [],
		ambient: {
			HDR: ''
		},
		skyCloud: {
			thickness: 0.9,
			type: 'sky',
			enabled: true,
			speed: 0.05,
			skyType: 'dynamic',
			cloudy: 0.5,
			isOpen: false,
			exposure: 5,
			enableCloud: false,
			cloudType: 0,
			imageUrl: 'version-test/assets/scene/skyTextures/',
			angle: 0,
			enableSunLight: false,
			time: 10,
			height: 1100
		},
		camera: {
			distanceMax: 3000,
			viewDistanceMin: 1,
			azimuthRotateSpeed: 1,
			dollySpeed: 0.05,
			inclinationAngleMin: -90,
			truckSpeed: 1,
			polarRotateSpeed: 1,
			rotationAngleMax: 180,
			fov: 45,
			draggingDampingFactor: 0.25,
			distanceMin: 1,
			viewDistanceMax: 50000,
			rotationAngleLimited: false,
			inclinationAngleMax: 90,
			flyInterval: 0,
			rotationAngleMin: -180,
			autoRotate: false,
			dampingFactor: 0.5
		},
		lights: [
			{
				skyColor: 'rgba(255,255,255,1)',
				mapSize: '2048,2048',
				color: 'rgb(255, 255, 255)',
				distance: 5000,
				show: true,
				focus: 1,
				index: '43635eb4-3d1e-4023-8ab3-8a32f6dacdd1',
				isCastShadow: false,
				type: 'directionalLight',
				target: [0, 0, 0],
				shadowArea: 25000,
				tabsName: '平行光',
				intensity: 2,
				bias: 0.0001,
				groundColor: 'rgba(255,255,255,1)',
				angle: 60,
				position: [1000, 1000, 1000],
				radius: 100,
				isFllowCamera: false,
				rotateX: -69.2,
				rotateY: 101.5,
				isHelper: false
			},
			{
				skyColor: 'rgba(255,255,255,1)',
				mapSize: '2048,2048',
				color: 'rgba(255,255,255,1)',
				distance: 1000,
				show: true,
				focus: 1,
				index: 'c895b298-bbb7-40a1-b7d0-5df166535e3f',
				isCastShadow: true,
				type: 'ambientLight',
				target: [0, 0, 0],
				tabsName: '环境光',
				intensity: 2.5,
				bias: 0.0001,
				groundColor: 'rgba(255,255,255,1)',
				angle: 60,
				position: [1000, 1000, 1000],
				radius: 100,
				isFllowCamera: false,
				rotateX: -50,
				rotateY: -180,
				isHelper: false
			}
		],
		fog: {
			isOpen: false,
			color: 'rgba(210,210,210,1)',
			far: 10000,
			near: 1
		},
		skyType: 'skyBox'
	},
	maptalksMap: {
		extent: {
			ymin: 0,
			xmin: 0,
			ymax: 90,
			xmax: 180
		},
		options: {
			viewpoint: {
				roams: [
					{
						duration: 1.5,
						bearing: -1.8,
						center: [107.31957417, 31.86667673],
						gap: 0,
						zoom: 3.9,
						pitch: 9.6
					}
				],
				isRotate: true,
				roamGap: 5,
				isAutoRotate: false,
				maxPitch: 88.5,
				minExtent: [-180, 0],
				flyTime: 1,
				zoom: [4.7, 22],
				maxExtend: [180, 90]
			},
			scaleControl: false,
			shadow: {
				blurOffset: 1,
				color: 'rgb(0,0,0)',
				enable: true,
				type: 'esm',
				opacity: 0.6,
				quality: 'high'
			},
			overviewControl: false,
			centerCross: true,
			attribution: false,
			specialEffects: {
				ssr: {
					enable: true
				},
				ssao: {
					bias: 0.5,
					enable: true,
					radius: 0.5,
					intensity: 1.5
				},
				bloom: {
					enable: true,
					factor: 0.2,
					radius: 0.3,
					threshold: 0.5
				},
				enable: true,
				outline: {
					enable: false
				},
				sharpen: {
					enable: false,
					factor: 0.2
				},
				antialias: {
					taa: true,
					enable: true
				}
			},
			zoomControl: false,
			spatialReference: {},
			lights: {
				directional: {
					color: [1, 1, 1],
					direction: [0.13, 0.2, -0.37]
				},
				ambient: {
					luminance: 0,
					orientation: 0,
					exposure: 0,
					resource: {
						prefilterCubeSize: 512,
						url: ''
					},
					hsv: [0, 0, 0]
				}
			},
			updatedTime: '2025-06-09 14:18:36'
		}
	},
	layers: [
		{
			name: '我的数据',
			dataType: 'custom',
			enable: false,
			layers: [
				'{"layerType":"arcgis","rightSideOptions":{"isBaseLayer":false,"urlTemplate":"https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer","attribution":"&copy; <a href=\\"http://osm.org\\">OpenStreetMap</a> contributors, &copy; <a href=\\"https://carto.com/\\">ArcGIS</a>","maskOptions":{"sepia":100,"brightness":48,"invert":0,"saturate":1750,"enable":false,"hue-rotate":169,"contrast":179},"zIndex":2},"enable":true,"name":"底图","id":2212420,"type":"TileLayer","index":"0-0","updatedTime":"2025-06-06 17:35:55"}',
				'{"fileName":"电视塔.glb_","rightSideOptions":{"colorSpace":"srgb-linear","isAnimationPlay":false,"renderOrder":1,"isAnimationLoop":true,"maxZoom":22,"rotation":[90,0,0],"minZoom":0,"scale":[1.2,1.2,1.2],"position":[114.53008655573775,38.01995206997216,0.7055172973223085]},"enable":false,"dataType":"model","name":"电视塔.glb_","id":2212446,"type":"ModelLayer","url":"version-test/cityScene/1407971398/056d46cb-a4e4-4edd-ab26-058402ecd35e.glb","fileType":"model","index":"0-1","updatedTime":"2025-06-12 15:32:37"}',
				'{"fileName":"fenqu_去掉边界.geojson_","rightSideOptions":{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"color":"#fff","repeatX":100,"bloom":false,"fill":"","speed":0,"direction":1},"ripple":{"color":"#9999FF","bloom":false,"num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"random":false,"curveNum":20,"color":"#fff","odFill":null,"repeatX":1,"bloom":false,"repeatY":1,"opacity":1,"lineWidth":1,"speed":1,"height":10},"style_tube":{"altitude":1,"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternFile":"","linePatternGap":0,"lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":21300,"color":"#ade0e6","repeatX":1,"bloom":false,"repeatY":1,"opacity":1,"fill":null,"lineWidth":5,"speed":1},"renderType":"普通线"},"enable":false,"dataType":"line","name":"fenqu_去掉边界.geojson_","dropList":[""],"id":2212689,"type":"geojson","url":"version-test/cityScene/1407971363/a587106d-bed4-42c5-a827-fb085e9cda0b.geojson","fileType":"geojson","index":"0-12","updatedTime":"2025-06-10 16:13:38"}',
				'{"fileName":"shujufenqu_去掉边界.geojson_","rightSideOptions":{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"color":"#fff","repeatX":100,"bloom":false,"fill":"","speed":0,"direction":1},"ripple":{"color":"#9999FF","bloom":false,"num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"random":false,"curveNum":20,"color":"#fff","odFill":null,"repeatX":1,"bloom":false,"repeatY":1,"opacity":1,"lineWidth":1,"speed":1,"height":10},"style_tube":{"altitude":1,"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternFile":"","linePatternGap":0,"lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":21300,"color":"#ade0e6","repeatX":1,"bloom":false,"repeatY":1,"opacity":1,"fill":null,"lineWidth":5,"speed":1},"renderType":"普通线"},"enable":false,"dataType":"line","name":"shujufenqu_去掉边界.geojson_","dropList":[""],"id":2212690,"type":"geojson","url":"version-test/cityScene/1407971363/726e5e23-5f07-44e7-8157-24320c60328a.geojson","fileType":"geojson","index":"0-13","updatedTime":"2025-06-10 16:14:24"}'
				// '{\"layerType\":\"wmts\",\"rightSideOptions\":{\"layerFormat\":\"png\",\"subdomains\":[\"a\",\"b\",\"c\",\"d\"],\"isBaseLayer\":false,\"crs\":\"EPSG:3857\",\"attribution\":\"&copy; <a href=\\\"http://osm.org\\\">OpenStreetMap</a> contributors, &copy; <a href=\\\"https://carto.com/\\\">CARTO</a>\",\"layerName\":\"mars:hfgh\",\"maskOptions\":{\"sepia\":0,\"brightness\":100,\"invert\":0,\"saturate\":100,\"enable\":false,\"hue-rotate\":0,\"contrast\":100},\"url\":\"http://t0.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=0e018e8c8af00c9073d72c6e4def7729\",\"token\":\"\",\"zIndex\":3},\"enable\":false,\"name\":\"底图\",\"id\":2213506,\"type\":\"TileLayer\"}'
			],
			code: 0
		},
		{
			name: 'fun城市',
			dataType: 'system',
			areaCode: '130100',
			enable: false,
			styleType: '1',
			layers: [
				{
					id: 2212394,
					enable: false,
					name: '长安区',
					sortNo: 2212394,
					layers: [
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:41',
							id: 2212395,
							userId: 145,
							parentId: 2212394,
							name: '建筑',
							historyName: '隐藏建筑图层',
							type: 'building',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130102',
							areaName: '长安区',
							area: '35977',
							minioUrl: 'city-data/hebei/130102/building.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":"","alphaUrl":""},"13":{"sideUrl":"","topUrl":"","alphaUrl":""},"7":{"sideUrl":"","topUrl":"","alphaUrl":""}}}},"ftMarkerType":0},"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{},"13":{"winodwUrl":""},"7":{"winodwUrl":""}}}}},"maxZoom":22,"waterStyle":{"waterColor":"rgb(53,53,53)","altitudeAddkey":"无","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"renderType":"建筑效果","buildingStyle":{"altitudeAddkey":"无","altitude":1,"AOMap":{"intensity":1.5,"enable":true,"AOMapUrl":"version-test/cityScene/1407967924/060c1590-f801-49db-8d39-dbed5ae93001.png"},"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"UVHeight":20,"fillByKey":"height","UVType":"平铺","lightAdd":false,"opacity":0.8,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"version-test/cityScene/1407967924/bd61b1bd-2059-46e3-aa52-0863a73e7509.png","alphaUrl":""},"100":{"sideUrl":"version-test/cityScene/1407967924/7ff9a7db-67c9-4ff9-848a-1448973332d1.jpg","topUrl":"version-test/cityScene/1407967924/4c13b730-555c-45f2-8be1-aa81d10ead02.jpg","alphaUrl":""},"210":{"sideUrl":"version-test/cityScene/1407967924/d0f9bff0-466a-4108-bb77-469f7b067828.jpg","topUrl":"version-test/cityScene/1407967924/d7000027-4288-41ff-a5c4-37bda0eeb5ff.jpg","alphaUrl":"version-test/cityScene/1407967924/5eb96422-6dd7-40d1-b929-fbb1943b05b5.jpg"},"200":{"sideUrl":"version-test/cityScene/1407967924/9bd9a911-56ad-4a1c-9a45-d829731983cd.png","topUrl":"version-test/cityScene/1407967924/23648321-f319-4d9a-a5b4-0f845b158d8c.jpg","alphaUrl":"version-test/cityScene/1407967924/ae8fcef0-d0a5-4143-a785-4c4a3d840fa2.png"},"300":{"sideUrl":"version-test/cityScene/1407967924/c6671b2d-0734-48ea-b1b6-a2a91c034ed8.jpg","topUrl":"version-test/cityScene/1407967924/f1e35bba-603e-423e-8489-29da56a530b8.jpg","alphaUrl":"version-test/cityScene/1407967924/016afacb-b0b3-4501-ad53-2ea156e66eec.jpg"},"500":{"sideUrl":"version-test/cityScene/1407967924/183f64fb-b0fa-49ea-9a73-bce98544cc8e.png","topUrl":"version-test/cityScene/1407967924/be61b604-a950-4f1c-9ecf-e8ef5398377e.jpg","alphaUrl":"version-test/cityScene/1407967924/bfe7d041-c6a1-477e-86d8-7ec4038c7d4a.png"},"80":{"sideUrl":"version-test/cityScene/1407967924/1afc0d82-d819-4b52-845f-0af17127fa89.jpg","topUrl":"version-test/cityScene/1407967924/b90eabf3-c844-476d-9d2f-db4cb26d64ea.jpg","alphaUrl":""},"50":{"sideUrl":"version-test/cityScene/1407967924/62547ffa-d544-4be9-bce4-e4d05c6175cd.png","topUrl":"version-test/cityScene/1407967924/23b8b68f-4093-4e48-b3e8-029d6910b496.jpg","alphaUrl":""},"40":{"sideUrl":"version-test/cityScene/1407967924/bdaa766a-df7b-451c-ba5e-c87d9076be43.jpg","topUrl":"version-test/cityScene/1407967924/480ca93b-3b76-4d5b-9e53-6970a5e60f62.jpg","alphaUrl":""},"150":{"sideUrl":"version-test/cityScene/1407967924/24869356-c9a3-474c-8fdb-f4f738f4f020.jpg","topUrl":"version-test/cityScene/1407967924/44517544-edcb-42cc-9eac-8daea55e83b7.jpg","alphaUrl":""},"250":{"sideUrl":"version-test/cityScene/1407967924/3aed76d2-8c1c-4d01-a72e-bb47d3f4c06e.jpg","topUrl":"version-test/cityScene/1407967924/51e6b32f-fbd1-41a7-9ca6-3835974a7c05.jpg","alphaUrl":"version-test/cityScene/1407967924/b5b6626a-f190-4e33-b641-466f607bb638.jpg"},"20":{"sideUrl":"version-test/cityScene/1407967924/a7f025b2-f256-423f-b07a-c564fd7ec1a3.jpg","topUrl":"version-test/cityScene/1407967924/d8960899-593c-422c-9a40-bd3e0d28b532.jpg","alphaUrl":""}}}},"ftMarkerType":1},"opacity":1,"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":5,"UVroll":[0,0],"fillByKey":"version-test/cityScene/1407967924/756f0031-7c73-4ce9-9d9f-9ed4708e8ea5.png","UVType":"环绕","enable":true,"windowColor":"rgb(255, 255, 255)","UVscale":[1,1],"UVOffset":[0.5,0],"UVSize":[10,10],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"200":{"winodwUrl":"version-test/cityScene/1407967924/1920e984-12b3-4b13-ab86-a2998244bebc.png"},"400":{"winodwUrl":"version-test/cityScene/1407967924/88827969-d048-47d4-81b9-c8365a9bf303.png"}}}}}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:41',
							id: 2212398,
							userId: 145,
							parentId: 2212394,
							name: '水系',
							historyName: '隐藏水系图层',
							type: 'water',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130102',
							areaName: '长安区',
							area: '33573',
							minioUrl: 'city-data/hebei/130102/water.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":10,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":0},"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"maxZoom":22,"waterStyle":{"waterColor":"rgb(53,53,53)","altitudeAddkey":"无","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"oceanStyle":{"waterColor":"#42a5f6","altitude":0,"distortionScale":3.7,"textureWidth":512,"alpha":1,"waterSpeed":1,"textureHeight":512,"sunColor":16777215},"renderType":"水体效果","buildingStyle":{"altitudeAddkey":"无","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"UVHeight":1,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":1},"opacity":1,"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:11:33',
							id: 2212399,
							userId: 145,
							parentId: 2212394,
							name: '区划',
							type: 'division',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: false,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130102',
							areaName: '长安区',
							area: '20264',
							minioUrl: 'city-data/hebei/130102/division.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":10,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"heightKey":"height","fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":0},"heightVal":1,"windowFill":{"lightIntensity":10,"fillByKey":"","UVroll":[1,1],"enable":false,"windowColor":"rgb(233,133,233)","UVOffset":[0,0],"UVscale":[1,1],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"renderOrder":0,"maxZoom":22,"waterStyle":{"altitudeAddkey":"无","waterColor":"rgb(53,53,53)","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407971398/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407971398/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"renderType":"区域面","buildingStyle":{"altitudeAddkey":"无","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"heightKey":"height","opacity":1,"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"UVHeight":1,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":1},"heightVal":1,"windowFill":{"lightIntensity":10,"fillByKey":"","UVroll":[1,1],"enable":false,"windowColor":"rgb(233,133,233)","UVOffset":[0,0],"UVscale":[1,1],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"oceanStyle":{"waterColor":"#42a5f6","distortionScale":3.7,"altitude":0,"textureWidth":512,"alpha":1,"textureHeight":512,"waterSpeed":1,"sunColor":16777215}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:41',
							id: 2212402,
							userId: 145,
							parentId: 2212394,
							name: '高速公路',
							historyName: '隐藏高速公路图层',
							type: 'motorway',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130102',
							areaName: '长安区',
							area: '10178',
							minioUrl: 'city-data/hebei/130102/motorway.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(196, 228, 198)","repeatX":1,"repeatY":0.5,"fill":"version-test/cityScene/1407967924/5ad20918-76f3-40fd-a733-1f9e5ceeda3f.png","opacity":1,"speed":-1,"lineWidth":5},"renderType":"普通线"}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:41',
							id: 2212403,
							userId: 145,
							parentId: 2212394,
							name: '国道',
							historyName: '隐藏国道图层',
							type: 'nationalroad',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130102',
							areaName: '长安区',
							area: '11664',
							minioUrl: 'city-data/hebei/130102/nationalroad.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(231, 198, 235)","repeatX":1,"repeatY":1,"fill":"version-test/cityScene/1407967924/4a239da5-aac7-4412-982b-ffcaa010cbed.png","opacity":1,"speed":1,"lineWidth":5},"renderType":"普通线"}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:41',
							id: 2212405,
							userId: 145,
							parentId: 2212394,
							name: '省道',
							historyName: '隐藏省道图层',
							type: 'provincialroad',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130102',
							areaName: '长安区',
							area: '12993',
							minioUrl: 'city-data/hebei/130102/provincialroad.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(255, 252, 224)","repeatX":1,"repeatY":0.5,"fill":"version-test/cityScene/1407967871/3f2a1c14-428e-47f5-bd8a-a9edc50a102b.png","opacity":1,"speed":2,"lineWidth":5},"renderType":"普通线"}'
						}
					],
					purchase: true
				},
				{
					id: 2212407,
					enable: false,
					name: '裕华区',
					sortNo: 2212407,
					layers: [
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:44',
							id: 2212408,
							userId: 145,
							parentId: 2212407,
							name: '建筑',
							historyName: '隐藏建筑图层',
							type: 'building',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130108',
							areaName: '裕华区',
							area: '23884',
							minioUrl: 'city-data/hebei/130108/building.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":"","alphaUrl":""},"13":{"sideUrl":"","topUrl":"","alphaUrl":""},"7":{"sideUrl":"","topUrl":"","alphaUrl":""}}}},"ftMarkerType":0},"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{},"13":{"winodwUrl":""},"7":{"winodwUrl":""}}}}},"maxZoom":22,"waterStyle":{"waterColor":"rgb(53,53,53)","altitudeAddkey":"无","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"renderType":"建筑效果","buildingStyle":{"altitudeAddkey":"无","altitude":1,"AOMap":{"intensity":1.5,"enable":true,"AOMapUrl":"version-test/cityScene/1407967924/060c1590-f801-49db-8d39-dbed5ae93001.png"},"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"UVHeight":20,"fillByKey":"height","UVType":"平铺","lightAdd":false,"opacity":0.8,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"version-test/cityScene/1407967924/bd61b1bd-2059-46e3-aa52-0863a73e7509.png","alphaUrl":""},"100":{"sideUrl":"version-test/cityScene/1407967924/7ff9a7db-67c9-4ff9-848a-1448973332d1.jpg","topUrl":"version-test/cityScene/1407967924/4c13b730-555c-45f2-8be1-aa81d10ead02.jpg","alphaUrl":""},"210":{"sideUrl":"version-test/cityScene/1407967924/d0f9bff0-466a-4108-bb77-469f7b067828.jpg","topUrl":"version-test/cityScene/1407967924/d7000027-4288-41ff-a5c4-37bda0eeb5ff.jpg","alphaUrl":"version-test/cityScene/1407967924/5eb96422-6dd7-40d1-b929-fbb1943b05b5.jpg"},"200":{"sideUrl":"version-test/cityScene/1407967924/9bd9a911-56ad-4a1c-9a45-d829731983cd.png","topUrl":"version-test/cityScene/1407967924/23648321-f319-4d9a-a5b4-0f845b158d8c.jpg","alphaUrl":"version-test/cityScene/1407967924/ae8fcef0-d0a5-4143-a785-4c4a3d840fa2.png"},"300":{"sideUrl":"version-test/cityScene/1407967924/c6671b2d-0734-48ea-b1b6-a2a91c034ed8.jpg","topUrl":"version-test/cityScene/1407967924/f1e35bba-603e-423e-8489-29da56a530b8.jpg","alphaUrl":"version-test/cityScene/1407967924/016afacb-b0b3-4501-ad53-2ea156e66eec.jpg"},"500":{"sideUrl":"version-test/cityScene/1407967924/183f64fb-b0fa-49ea-9a73-bce98544cc8e.png","topUrl":"version-test/cityScene/1407967924/be61b604-a950-4f1c-9ecf-e8ef5398377e.jpg","alphaUrl":"version-test/cityScene/1407967924/bfe7d041-c6a1-477e-86d8-7ec4038c7d4a.png"},"80":{"sideUrl":"version-test/cityScene/1407967924/1afc0d82-d819-4b52-845f-0af17127fa89.jpg","topUrl":"version-test/cityScene/1407967924/b90eabf3-c844-476d-9d2f-db4cb26d64ea.jpg","alphaUrl":""},"50":{"sideUrl":"version-test/cityScene/1407967924/62547ffa-d544-4be9-bce4-e4d05c6175cd.png","topUrl":"version-test/cityScene/1407967924/23b8b68f-4093-4e48-b3e8-029d6910b496.jpg","alphaUrl":""},"40":{"sideUrl":"version-test/cityScene/1407967924/bdaa766a-df7b-451c-ba5e-c87d9076be43.jpg","topUrl":"version-test/cityScene/1407967924/480ca93b-3b76-4d5b-9e53-6970a5e60f62.jpg","alphaUrl":""},"150":{"sideUrl":"version-test/cityScene/1407967924/24869356-c9a3-474c-8fdb-f4f738f4f020.jpg","topUrl":"version-test/cityScene/1407967924/44517544-edcb-42cc-9eac-8daea55e83b7.jpg","alphaUrl":""},"250":{"sideUrl":"version-test/cityScene/1407967924/3aed76d2-8c1c-4d01-a72e-bb47d3f4c06e.jpg","topUrl":"version-test/cityScene/1407967924/51e6b32f-fbd1-41a7-9ca6-3835974a7c05.jpg","alphaUrl":"version-test/cityScene/1407967924/b5b6626a-f190-4e33-b641-466f607bb638.jpg"},"20":{"sideUrl":"version-test/cityScene/1407967924/a7f025b2-f256-423f-b07a-c564fd7ec1a3.jpg","topUrl":"version-test/cityScene/1407967924/d8960899-593c-422c-9a40-bd3e0d28b532.jpg","alphaUrl":""}}}},"ftMarkerType":1},"opacity":1,"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":5,"UVroll":[0,0],"fillByKey":"version-test/cityScene/1407967924/756f0031-7c73-4ce9-9d9f-9ed4708e8ea5.png","UVType":"环绕","enable":true,"windowColor":"rgb(255, 255, 255)","UVscale":[1,1],"UVOffset":[0.5,0],"UVSize":[10,10],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"200":{"winodwUrl":"version-test/cityScene/1407967924/1920e984-12b3-4b13-ab86-a2998244bebc.png"},"400":{"winodwUrl":"version-test/cityScene/1407967924/88827969-d048-47d4-81b9-c8365a9bf303.png"}}}}}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:44',
							id: 2212411,
							userId: 145,
							parentId: 2212407,
							name: '水系',
							historyName: '隐藏水系图层',
							type: 'water',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130108',
							areaName: '裕华区',
							area: '30153',
							minioUrl: 'city-data/hebei/130108/water.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":10,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":0},"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"maxZoom":22,"waterStyle":{"waterColor":"rgb(53,53,53)","altitudeAddkey":"无","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"oceanStyle":{"waterColor":"#42a5f6","altitude":0,"distortionScale":3.7,"textureWidth":512,"alpha":1,"waterSpeed":1,"textureHeight":512,"sunColor":16777215},"renderType":"水体效果","buildingStyle":{"altitudeAddkey":"无","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"UVHeight":1,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":1},"opacity":1,"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:11:34',
							id: 2212412,
							userId: 145,
							parentId: 2212407,
							name: '区划',
							type: 'division',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: false,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130108',
							areaName: '裕华区',
							area: '37241',
							minioUrl: 'city-data/hebei/130108/division.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":10,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"heightKey":"height","fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":0},"heightVal":1,"windowFill":{"lightIntensity":10,"fillByKey":"","UVroll":[1,1],"enable":false,"windowColor":"rgb(233,133,233)","UVOffset":[0,0],"UVscale":[1,1],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"renderOrder":0,"maxZoom":22,"waterStyle":{"altitudeAddkey":"无","waterColor":"rgb(53,53,53)","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407971398/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407971398/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"renderType":"区域面","buildingStyle":{"altitudeAddkey":"无","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"heightKey":"height","opacity":1,"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"UVHeight":1,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":1},"heightVal":1,"windowFill":{"lightIntensity":10,"fillByKey":"","UVroll":[1,1],"enable":false,"windowColor":"rgb(233,133,233)","UVOffset":[0,0],"UVscale":[1,1],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"oceanStyle":{"waterColor":"#42a5f6","distortionScale":3.7,"altitude":0,"textureWidth":512,"alpha":1,"textureHeight":512,"waterSpeed":1,"sunColor":16777215}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:44',
							id: 2212415,
							userId: 145,
							parentId: 2212407,
							name: '高速公路',
							historyName: '隐藏高速公路图层',
							type: 'motorway',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130108',
							areaName: '裕华区',
							area: '16538',
							minioUrl: 'city-data/hebei/130108/motorway.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(196, 228, 198)","repeatX":1,"repeatY":0.5,"fill":"version-test/cityScene/1407967924/5ad20918-76f3-40fd-a733-1f9e5ceeda3f.png","opacity":1,"speed":-1,"lineWidth":5},"renderType":"普通线"}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:44',
							id: 2212416,
							userId: 145,
							parentId: 2212407,
							name: '国道',
							historyName: '隐藏国道图层',
							type: 'nationalroad',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130108',
							areaName: '裕华区',
							area: '15600',
							minioUrl: 'city-data/hebei/130108/nationalroad.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(231, 198, 235)","repeatX":1,"repeatY":1,"fill":"version-test/cityScene/1407967924/4a239da5-aac7-4412-982b-ffcaa010cbed.png","opacity":1,"speed":1,"lineWidth":5},"renderType":"普通线"}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:44',
							id: 2212418,
							userId: 145,
							parentId: 2212407,
							name: '省道',
							historyName: '隐藏省道图层',
							type: 'provincialroad',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '1',
							parentAreaCode: '130100',
							areaCode: '130108',
							areaName: '裕华区',
							area: '13527',
							minioUrl: 'city-data/hebei/130108/provincialroad.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(255, 252, 224)","repeatX":1,"repeatY":0.5,"fill":"version-test/cityScene/1407967871/3f2a1c14-428e-47f5-bd8a-a9edc50a102b.png","opacity":1,"speed":2,"lineWidth":5},"renderType":"普通线"}'
						}
					],
					purchase: true
				},
				{
					id: 2212422,
					enable: false,
					name: '新华区',
					sortNo: 2212422,
					layers: [
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:46',
							id: 2212423,
							userId: 145,
							parentId: 2212422,
							name: '建筑',
							historyName: '隐藏建筑图层',
							type: 'building',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130105',
							areaName: '新华区',
							area: '39732',
							minioUrl: 'city-data/hebei/130105/building.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":"","alphaUrl":""},"13":{"sideUrl":"","topUrl":"","alphaUrl":""},"7":{"sideUrl":"","topUrl":"","alphaUrl":""}}}},"ftMarkerType":0},"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{},"13":{"winodwUrl":""},"7":{"winodwUrl":""}}}}},"maxZoom":22,"waterStyle":{"waterColor":"rgb(53,53,53)","altitudeAddkey":"无","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"renderType":"建筑效果","buildingStyle":{"altitudeAddkey":"无","altitude":1,"AOMap":{"intensity":1.5,"enable":true,"AOMapUrl":"version-test/cityScene/1407967924/060c1590-f801-49db-8d39-dbed5ae93001.png"},"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"UVHeight":20,"fillByKey":"height","UVType":"平铺","lightAdd":false,"opacity":0.8,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"version-test/cityScene/1407967924/bd61b1bd-2059-46e3-aa52-0863a73e7509.png","alphaUrl":""},"100":{"sideUrl":"version-test/cityScene/1407967924/7ff9a7db-67c9-4ff9-848a-1448973332d1.jpg","topUrl":"version-test/cityScene/1407967924/4c13b730-555c-45f2-8be1-aa81d10ead02.jpg","alphaUrl":""},"210":{"sideUrl":"version-test/cityScene/1407967924/d0f9bff0-466a-4108-bb77-469f7b067828.jpg","topUrl":"version-test/cityScene/1407967924/d7000027-4288-41ff-a5c4-37bda0eeb5ff.jpg","alphaUrl":"version-test/cityScene/1407967924/5eb96422-6dd7-40d1-b929-fbb1943b05b5.jpg"},"200":{"sideUrl":"version-test/cityScene/1407967924/9bd9a911-56ad-4a1c-9a45-d829731983cd.png","topUrl":"version-test/cityScene/1407967924/23648321-f319-4d9a-a5b4-0f845b158d8c.jpg","alphaUrl":"version-test/cityScene/1407967924/ae8fcef0-d0a5-4143-a785-4c4a3d840fa2.png"},"300":{"sideUrl":"version-test/cityScene/1407967924/c6671b2d-0734-48ea-b1b6-a2a91c034ed8.jpg","topUrl":"version-test/cityScene/1407967924/f1e35bba-603e-423e-8489-29da56a530b8.jpg","alphaUrl":"version-test/cityScene/1407967924/016afacb-b0b3-4501-ad53-2ea156e66eec.jpg"},"500":{"sideUrl":"version-test/cityScene/1407967924/183f64fb-b0fa-49ea-9a73-bce98544cc8e.png","topUrl":"version-test/cityScene/1407967924/be61b604-a950-4f1c-9ecf-e8ef5398377e.jpg","alphaUrl":"version-test/cityScene/1407967924/bfe7d041-c6a1-477e-86d8-7ec4038c7d4a.png"},"80":{"sideUrl":"version-test/cityScene/1407967924/1afc0d82-d819-4b52-845f-0af17127fa89.jpg","topUrl":"version-test/cityScene/1407967924/b90eabf3-c844-476d-9d2f-db4cb26d64ea.jpg","alphaUrl":""},"50":{"sideUrl":"version-test/cityScene/1407967924/62547ffa-d544-4be9-bce4-e4d05c6175cd.png","topUrl":"version-test/cityScene/1407967924/23b8b68f-4093-4e48-b3e8-029d6910b496.jpg","alphaUrl":""},"40":{"sideUrl":"version-test/cityScene/1407967924/bdaa766a-df7b-451c-ba5e-c87d9076be43.jpg","topUrl":"version-test/cityScene/1407967924/480ca93b-3b76-4d5b-9e53-6970a5e60f62.jpg","alphaUrl":""},"150":{"sideUrl":"version-test/cityScene/1407967924/24869356-c9a3-474c-8fdb-f4f738f4f020.jpg","topUrl":"version-test/cityScene/1407967924/44517544-edcb-42cc-9eac-8daea55e83b7.jpg","alphaUrl":""},"250":{"sideUrl":"version-test/cityScene/1407967924/3aed76d2-8c1c-4d01-a72e-bb47d3f4c06e.jpg","topUrl":"version-test/cityScene/1407967924/51e6b32f-fbd1-41a7-9ca6-3835974a7c05.jpg","alphaUrl":"version-test/cityScene/1407967924/b5b6626a-f190-4e33-b641-466f607bb638.jpg"},"20":{"sideUrl":"version-test/cityScene/1407967924/a7f025b2-f256-423f-b07a-c564fd7ec1a3.jpg","topUrl":"version-test/cityScene/1407967924/d8960899-593c-422c-9a40-bd3e0d28b532.jpg","alphaUrl":""}}}},"ftMarkerType":1},"opacity":1,"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":5,"UVroll":[0,0],"fillByKey":"version-test/cityScene/1407967924/756f0031-7c73-4ce9-9d9f-9ed4708e8ea5.png","UVType":"环绕","enable":true,"windowColor":"rgb(255, 255, 255)","UVscale":[1,1],"UVOffset":[0.5,0],"UVSize":[10,10],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"200":{"winodwUrl":"version-test/cityScene/1407967924/1920e984-12b3-4b13-ab86-a2998244bebc.png"},"400":{"winodwUrl":"version-test/cityScene/1407967924/88827969-d048-47d4-81b9-c8365a9bf303.png"}}}}}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:46',
							id: 2212426,
							userId: 145,
							parentId: 2212422,
							name: '水系',
							historyName: '隐藏水系图层',
							type: 'water',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130105',
							areaName: '新华区',
							area: '36169',
							minioUrl: 'city-data/hebei/130105/water.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":10,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":0},"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"maxZoom":22,"waterStyle":{"waterColor":"rgb(53,53,53)","altitudeAddkey":"无","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"oceanStyle":{"waterColor":"#42a5f6","altitude":0,"distortionScale":3.7,"textureWidth":512,"alpha":1,"waterSpeed":1,"textureHeight":512,"sunColor":16777215},"renderType":"水体效果","buildingStyle":{"altitudeAddkey":"无","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"UVHeight":1,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":1},"opacity":1,"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:11:35',
							id: 2212427,
							userId: 145,
							parentId: 2212422,
							name: '区划',
							type: 'division',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: false,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130105',
							areaName: '新华区',
							area: '22065',
							minioUrl: 'city-data/hebei/130105/division.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":10,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"heightKey":"height","fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":0},"heightVal":1,"windowFill":{"lightIntensity":10,"fillByKey":"","UVroll":[1,1],"enable":false,"windowColor":"rgb(233,133,233)","UVOffset":[0,0],"UVscale":[1,1],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"renderOrder":0,"maxZoom":22,"waterStyle":{"altitudeAddkey":"无","waterColor":"rgb(53,53,53)","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407971398/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407971398/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"renderType":"区域面","buildingStyle":{"altitudeAddkey":"无","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"heightKey":"height","opacity":1,"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"UVHeight":1,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":1},"heightVal":1,"windowFill":{"lightIntensity":10,"fillByKey":"","UVroll":[1,1],"enable":false,"windowColor":"rgb(233,133,233)","UVOffset":[0,0],"UVscale":[1,1],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"oceanStyle":{"waterColor":"#42a5f6","distortionScale":3.7,"altitude":0,"textureWidth":512,"alpha":1,"textureHeight":512,"waterSpeed":1,"sunColor":16777215}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:46',
							id: 2212430,
							userId: 145,
							parentId: 2212422,
							name: '高速公路',
							historyName: '隐藏高速公路图层',
							type: 'motorway',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130105',
							areaName: '新华区',
							area: '15995',
							minioUrl: 'city-data/hebei/130105/motorway.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(196, 228, 198)","repeatX":1,"repeatY":0.5,"fill":"version-test/cityScene/1407967924/5ad20918-76f3-40fd-a733-1f9e5ceeda3f.png","opacity":1,"speed":-1,"lineWidth":5},"renderType":"普通线"}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:46',
							id: 2212432,
							userId: 145,
							parentId: 2212422,
							name: '省道',
							historyName: '隐藏省道图层',
							type: 'provincialroad',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130105',
							areaName: '新华区',
							area: '19278',
							minioUrl: 'city-data/hebei/130105/provincialroad.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(255, 252, 224)","repeatX":1,"repeatY":0.5,"fill":"version-test/cityScene/1407967871/3f2a1c14-428e-47f5-bd8a-a9edc50a102b.png","opacity":1,"speed":2,"lineWidth":5},"renderType":"普通线"}'
						}
					],
					purchase: true
				},
				{
					id: 2212434,
					enable: false,
					name: '桥西区',
					sortNo: 2212434,
					layers: [
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:48',
							id: 2212435,
							userId: 145,
							parentId: 2212434,
							name: '建筑',
							historyName: '隐藏建筑图层',
							type: 'building',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130104',
							areaName: '桥西区',
							area: '37107',
							minioUrl: 'city-data/hebei/130104/building.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":"","alphaUrl":""},"13":{"sideUrl":"","topUrl":"","alphaUrl":""},"7":{"sideUrl":"","topUrl":"","alphaUrl":""}}}},"ftMarkerType":0},"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{},"13":{"winodwUrl":""},"7":{"winodwUrl":""}}}}},"maxZoom":22,"waterStyle":{"waterColor":"rgb(53,53,53)","altitudeAddkey":"无","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"renderType":"建筑效果","buildingStyle":{"altitudeAddkey":"无","altitude":1,"AOMap":{"intensity":1.5,"enable":true,"AOMapUrl":"version-test/cityScene/1407967924/060c1590-f801-49db-8d39-dbed5ae93001.png"},"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"UVHeight":20,"fillByKey":"height","UVType":"平铺","lightAdd":false,"opacity":0.8,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"version-test/cityScene/1407967924/bd61b1bd-2059-46e3-aa52-0863a73e7509.png","alphaUrl":""},"100":{"sideUrl":"version-test/cityScene/1407967924/7ff9a7db-67c9-4ff9-848a-1448973332d1.jpg","topUrl":"version-test/cityScene/1407967924/4c13b730-555c-45f2-8be1-aa81d10ead02.jpg","alphaUrl":""},"210":{"sideUrl":"version-test/cityScene/1407967924/d0f9bff0-466a-4108-bb77-469f7b067828.jpg","topUrl":"version-test/cityScene/1407967924/d7000027-4288-41ff-a5c4-37bda0eeb5ff.jpg","alphaUrl":"version-test/cityScene/1407967924/5eb96422-6dd7-40d1-b929-fbb1943b05b5.jpg"},"200":{"sideUrl":"version-test/cityScene/1407967924/9bd9a911-56ad-4a1c-9a45-d829731983cd.png","topUrl":"version-test/cityScene/1407967924/23648321-f319-4d9a-a5b4-0f845b158d8c.jpg","alphaUrl":"version-test/cityScene/1407967924/ae8fcef0-d0a5-4143-a785-4c4a3d840fa2.png"},"300":{"sideUrl":"version-test/cityScene/1407967924/c6671b2d-0734-48ea-b1b6-a2a91c034ed8.jpg","topUrl":"version-test/cityScene/1407967924/f1e35bba-603e-423e-8489-29da56a530b8.jpg","alphaUrl":"version-test/cityScene/1407967924/016afacb-b0b3-4501-ad53-2ea156e66eec.jpg"},"500":{"sideUrl":"version-test/cityScene/1407967924/183f64fb-b0fa-49ea-9a73-bce98544cc8e.png","topUrl":"version-test/cityScene/1407967924/be61b604-a950-4f1c-9ecf-e8ef5398377e.jpg","alphaUrl":"version-test/cityScene/1407967924/bfe7d041-c6a1-477e-86d8-7ec4038c7d4a.png"},"80":{"sideUrl":"version-test/cityScene/1407967924/1afc0d82-d819-4b52-845f-0af17127fa89.jpg","topUrl":"version-test/cityScene/1407967924/b90eabf3-c844-476d-9d2f-db4cb26d64ea.jpg","alphaUrl":""},"50":{"sideUrl":"version-test/cityScene/1407967924/62547ffa-d544-4be9-bce4-e4d05c6175cd.png","topUrl":"version-test/cityScene/1407967924/23b8b68f-4093-4e48-b3e8-029d6910b496.jpg","alphaUrl":""},"40":{"sideUrl":"version-test/cityScene/1407967924/bdaa766a-df7b-451c-ba5e-c87d9076be43.jpg","topUrl":"version-test/cityScene/1407967924/480ca93b-3b76-4d5b-9e53-6970a5e60f62.jpg","alphaUrl":""},"150":{"sideUrl":"version-test/cityScene/1407967924/24869356-c9a3-474c-8fdb-f4f738f4f020.jpg","topUrl":"version-test/cityScene/1407967924/44517544-edcb-42cc-9eac-8daea55e83b7.jpg","alphaUrl":""},"250":{"sideUrl":"version-test/cityScene/1407967924/3aed76d2-8c1c-4d01-a72e-bb47d3f4c06e.jpg","topUrl":"version-test/cityScene/1407967924/51e6b32f-fbd1-41a7-9ca6-3835974a7c05.jpg","alphaUrl":"version-test/cityScene/1407967924/b5b6626a-f190-4e33-b641-466f607bb638.jpg"},"20":{"sideUrl":"version-test/cityScene/1407967924/a7f025b2-f256-423f-b07a-c564fd7ec1a3.jpg","topUrl":"version-test/cityScene/1407967924/d8960899-593c-422c-9a40-bd3e0d28b532.jpg","alphaUrl":""}}}},"ftMarkerType":1},"opacity":1,"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":5,"UVroll":[0,0],"fillByKey":"version-test/cityScene/1407967924/756f0031-7c73-4ce9-9d9f-9ed4708e8ea5.png","UVType":"环绕","enable":true,"windowColor":"rgb(255, 255, 255)","UVscale":[1,1],"UVOffset":[0.5,0],"UVSize":[10,10],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"200":{"winodwUrl":"version-test/cityScene/1407967924/1920e984-12b3-4b13-ab86-a2998244bebc.png"},"400":{"winodwUrl":"version-test/cityScene/1407967924/88827969-d048-47d4-81b9-c8365a9bf303.png"}}}}}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:48',
							id: 2212438,
							userId: 145,
							parentId: 2212434,
							name: '水系',
							historyName: '隐藏水系图层',
							type: 'water',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130104',
							areaName: '桥西区',
							area: '26997',
							minioUrl: 'city-data/hebei/130104/water.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":10,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":0},"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"maxZoom":22,"waterStyle":{"waterColor":"rgb(53,53,53)","altitudeAddkey":"无","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"oceanStyle":{"waterColor":"#42a5f6","altitude":0,"distortionScale":3.7,"textureWidth":512,"alpha":1,"waterSpeed":1,"textureHeight":512,"sunColor":16777215},"renderType":"水体效果","buildingStyle":{"altitudeAddkey":"无","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"UVHeight":1,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":1},"opacity":1,"heightKey":"height","heightVal":1,"windowFill":{"lightIntensity":10,"UVroll":[1,1],"fillByKey":"","enable":false,"windowColor":"rgb(233,133,233)","UVscale":[1,1],"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:11:36',
							id: 2212439,
							userId: 145,
							parentId: 2212434,
							name: '区划',
							type: 'division',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: false,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130104',
							areaName: '桥西区',
							area: '21086',
							minioUrl: 'city-data/hebei/130104/division.ftg',
							enable: false,
							rightSideOptions:
								'{"planStyle":{"altitudeAddkey":"height","altitude":10,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"heightKey":"height","fill":{"0":{"colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":0},"heightVal":1,"windowFill":{"lightIntensity":10,"fillByKey":"","UVroll":[1,1],"enable":false,"windowColor":"rgb(233,133,233)","UVOffset":[0,0],"UVscale":[1,1],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"renderOrder":0,"maxZoom":22,"waterStyle":{"altitudeAddkey":"无","waterColor":"rgb(53,53,53)","altitude":2,"waveDepth":0.5,"baseStrength":0.01,"reflectionNormal":"version-test/cityScene/1407971398/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg","waveDensity":2,"waterDirection":180,"reflectionMap":"version-test/cityScene/1407971398/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png","waterSpeed":1,"baseOpacity":1},"minZoom":0,"renderType":"区域面","buildingStyle":{"altitudeAddkey":"无","altitude":0,"AOMap":{"intensity":1,"enable":false,"AOMapUrl":""},"heightKey":"height","opacity":1,"fill":{"0":{"fillByKey":"","colorFilter":{"fieldType":"number","filterArr":{"0":{"color":"rgb(233,133,233)"}}},"opacity":1},"1":{"ColorAdd":false,"UVHeight":1,"fillByKey":"","UVType":"拉伸","lightAdd":false,"opacity":1,"UVOffset":[0,0],"uvFilter":{"fieldType":"number","filterArr":{"0":{"sideUrl":"","topUrl":""},"13":{"sideUrl":"","topUrl":""}}}},"ftMarkerType":1},"heightVal":1,"windowFill":{"lightIntensity":10,"fillByKey":"","UVroll":[1,1],"enable":false,"windowColor":"rgb(233,133,233)","UVOffset":[0,0],"UVscale":[1,1],"uvFilter":{"fieldType":"number","filterArr":{"0":{"winodwUrl":""},"13":{"winodwUrl":""}}}}},"oceanStyle":{"waterColor":"#42a5f6","distortionScale":3.7,"altitude":0,"textureWidth":512,"alpha":1,"textureHeight":512,"waterSpeed":1,"sunColor":16777215}}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:48',
							id: 2212442,
							userId: 145,
							parentId: 2212434,
							name: '国道',
							historyName: '隐藏国道图层',
							type: 'nationalroad',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130104',
							areaName: '桥西区',
							area: '14997',
							minioUrl: 'city-data/hebei/130104/nationalroad.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(231, 198, 235)","repeatX":1,"repeatY":1,"fill":"version-test/cityScene/1407967924/4a239da5-aac7-4412-982b-ffcaa010cbed.png","opacity":1,"speed":1,"lineWidth":5},"renderType":"普通线"}'
						},
						{
							createdBy: 'ZhouJX',
							createdTime: '2025-06-09 14:18:46',
							updatedBy: 'chao',
							updatedTime: '2025-07-08 14:20:48',
							id: 2212444,
							userId: 145,
							parentId: 2212434,
							name: '省道',
							historyName: '隐藏省道图层',
							type: 'provincialroad',
							moduleId: '1407971398',
							minioIds: '[]',
							dataJson: '{}',
							activeStatus: true,
							dataType: 'system',
							styleType: '8',
							parentAreaCode: '130100',
							areaCode: '130104',
							areaName: '桥西区',
							area: '17472',
							minioUrl: 'city-data/hebei/130104/provincialroad.ftg',
							enable: false,
							rightSideOptions:
								'{"ftMaterialType":"ripple","style_rippleWall":{"altitude":1,"img":{"bloom":false,"color":"#fff","repeatX":100,"fill":"","speed":0,"direction":1},"ripple":{"bloom":false,"color":"#9999FF","num":3,"hiz":0.15,"speed":10},"opacity":0.5,"height":1000},"maxZoom":22,"style_od":{"altitude":1,"bloom":false,"color":"#ffffff","repeatX":1,"curveNum":20,"repeatY":1,"opacity":1,"speed":1,"lineWidth":500,"height":5000},"style_tube":{"symbol":{"metallicFactor":0,"roughnessFactor":0,"linePatternGap":0,"linePatternFile":"","lineColor":"#ffffff","lineHeight":10,"uvScale":[1,1],"linePatternAnimSpeed":0},"altitude":1,"dataConfig":{"lineWidthKey":"","metric":"m","lineWidthVal":10,"radialSegments":8,"type":"round-tube"}},"minZoom":0,"style":{"altitude":1,"bloom":true,"color":"rgb(255, 252, 224)","repeatX":1,"repeatY":0.5,"fill":"version-test/cityScene/1407967871/3f2a1c14-428e-47f5-bd8a-a9edc50a102b.png","opacity":1,"speed":2,"lineWidth":5},"renderType":"普通线"}'
						}
					],
					purchase: true
				}
			],
			notPurchaseCityArea: [],
			notPurchaseTotalPrice: 0,
			code: 0
		}
	]
};

const StyleList = [
	{
		type: 'baseMap',
		rightSideOptions: {
			crs: 'EPSG:3857',
			url: 'http://t0.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=0e018e8c8af00c9073d72c6e4def7729',
			token: '',
			layerName: 'mars:hfgh',
			subdomains: ['a', 'b', 'c', 'd'],
			attribution:
				'&copy; <a href="http://osm.org">OpenStreetMap</a> contributors, &copy; <a href="https://carto.com/">CARTO</a>',
			isBaseLayer: false,
			layerFormat: 'png',
			maskOptions: {
				sepia: 0,
				enable: false,
				invert: 0,
				contrast: 100,
				saturate: 100,
				brightness: 100,
				'hue-rotate': 0
			}
		}
	},
	{
		type: 'building',
		rightSideOptions: {
			maxZoom: 22,
			minZoom: 0,
			planStyle: {
				fill: {
					0: {
						opacity: 1,
						colorFilter: {
							fieldType: 'number',
							filterArr: { 0: { color: 'rgb(233,133,233)' } }
						}
					},
					1: {
						UVType: '拉伸',
						opacity: 1,
						ColorAdd: false,
						lightAdd: false,
						uvFilter: {
							fieldType: 'number',
							filterArr: {
								0: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/top.jpg',
									alphaUrl: ''
								},
								7: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/side2.jpg',
									alphaUrl: ''
								},
								13: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/side3.jpg',
									alphaUrl: ''
								}
							}
						},
						fillByKey: ''
					},
					ftMarkerType: 0
				},
				AOMap: { enable: false, AOMapUrl: '', intensity: 1 },
				altitude: 0,
				heightKey: 'height',
				heightVal: 1,
				windowFill: {
					UVroll: [1, 1],
					enable: false,
					UVscale: [1, 1],
					UVOffset: [0, 0],
					uvFilter: {
						fieldType: 'number',
						filterArr: { 0: {}, 7: { winodwUrl: '' }, 13: { winodwUrl: '' } }
					},
					fillByKey: '',
					windowColor: 'rgb(233,133,233)',
					lightIntensity: 10
				},
				altitudeAddkey: 'height'
			},
			renderType: '建筑效果',
			waterStyle: {
				opacity: 1,
				altitude: 0,
				waterColor: 'rgb(40,180,233)',
				waterScale: 1,
				waterSpeed: 0.1,
				reflectionMap: '',
				refractionMap: '',
				altitudeAddkey: '无',
				waterDirection: 0,
				reflectionNormal: '',
				refractionNormal: ''
			},
			buildingStyle: {
				fill: {
					0: {
						opacity: 1,
						fillByKey: '',
						colorFilter: {
							fieldType: 'number',
							filterArr: { 0: { color: 'rgb(233,133,233)' } }
						}
					},
					1: {
						UVType: '平铺',
						opacity: 0.8,
						ColorAdd: false,
						UVHeight: 20,
						UVOffset: [0, 0],
						lightAdd: false,
						uvFilter: {
							fieldType: 'number',
							filterArr: {
								0: {
									sideUrl:
										'version-test/cityScene/1407967924/bd61b1bd-2059-46e3-aa52-0863a73e7509.png',
									alphaUrl: ''
								},
								20: {
									topUrl:
										'version-test/cityScene/1407967924/d8960899-593c-422c-9a40-bd3e0d28b532.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/a7f025b2-f256-423f-b07a-c564fd7ec1a3.jpg',
									alphaUrl: ''
								},
								40: {
									topUrl:
										'version-test/cityScene/1407967924/480ca93b-3b76-4d5b-9e53-6970a5e60f62.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/bdaa766a-df7b-451c-ba5e-c87d9076be43.jpg',
									alphaUrl: ''
								},
								50: {
									topUrl:
										'version-test/cityScene/1407967924/23b8b68f-4093-4e48-b3e8-029d6910b496.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/62547ffa-d544-4be9-bce4-e4d05c6175cd.png',
									alphaUrl: ''
								},
								80: {
									topUrl:
										'version-test/cityScene/1407967924/b90eabf3-c844-476d-9d2f-db4cb26d64ea.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/1afc0d82-d819-4b52-845f-0af17127fa89.jpg',
									alphaUrl: ''
								},
								100: {
									topUrl:
										'version-test/cityScene/1407967924/4c13b730-555c-45f2-8be1-aa81d10ead02.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/7ff9a7db-67c9-4ff9-848a-1448973332d1.jpg',
									alphaUrl: ''
								},
								150: {
									topUrl:
										'version-test/cityScene/1407967924/44517544-edcb-42cc-9eac-8daea55e83b7.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/24869356-c9a3-474c-8fdb-f4f738f4f020.jpg',
									alphaUrl: ''
								},
								200: {
									topUrl:
										'version-test/cityScene/1407967924/23648321-f319-4d9a-a5b4-0f845b158d8c.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/9bd9a911-56ad-4a1c-9a45-d829731983cd.png',
									alphaUrl:
										'version-test/cityScene/1407967924/ae8fcef0-d0a5-4143-a785-4c4a3d840fa2.png'
								},
								210: {
									topUrl:
										'version-test/cityScene/1407967924/d7000027-4288-41ff-a5c4-37bda0eeb5ff.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/d0f9bff0-466a-4108-bb77-469f7b067828.jpg',
									alphaUrl:
										'version-test/cityScene/1407967924/5eb96422-6dd7-40d1-b929-fbb1943b05b5.jpg'
								},
								250: {
									topUrl:
										'version-test/cityScene/1407967924/51e6b32f-fbd1-41a7-9ca6-3835974a7c05.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/3aed76d2-8c1c-4d01-a72e-bb47d3f4c06e.jpg',
									alphaUrl:
										'version-test/cityScene/1407967924/b5b6626a-f190-4e33-b641-466f607bb638.jpg'
								},
								300: {
									topUrl:
										'version-test/cityScene/1407967924/f1e35bba-603e-423e-8489-29da56a530b8.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/c6671b2d-0734-48ea-b1b6-a2a91c034ed8.jpg',
									alphaUrl:
										'version-test/cityScene/1407967924/016afacb-b0b3-4501-ad53-2ea156e66eec.jpg'
								},
								500: {
									topUrl:
										'version-test/cityScene/1407967924/be61b604-a950-4f1c-9ecf-e8ef5398377e.jpg',
									sideUrl:
										'version-test/cityScene/1407967924/183f64fb-b0fa-49ea-9a73-bce98544cc8e.png',
									alphaUrl:
										'version-test/cityScene/1407967924/bfe7d041-c6a1-477e-86d8-7ec4038c7d4a.png'
								}
							}
						},
						fillByKey: 'height'
					},
					ftMarkerType: 1
				},
				AOMap: {
					enable: true,
					AOMapUrl: 'version-test/cityScene/1407967924/060c1590-f801-49db-8d39-dbed5ae93001.png',
					intensity: 1.5
				},
				opacity: 1,
				altitude: 1,
				heightKey: 'height',
				heightVal: 1,
				windowFill: {
					UVSize: [10, 10],
					UVType: '环绕',
					UVroll: [0, 0],
					enable: true,
					UVscale: [1, 1],
					UVOffset: [0.5, 0],
					uvFilter: {
						fieldType: 'number',
						filterArr: {
							0: { winodwUrl: '/src/assets/images/map/top.jpg' },
							200: {
								winodwUrl:
									'version-test/cityScene/1407967924/1920e984-12b3-4b13-ab86-a2998244bebc.png'
							},
							400: {
								winodwUrl:
									'version-test/cityScene/1407967924/88827969-d048-47d4-81b9-c8365a9bf303.png'
							}
						}
					},
					fillByKey: 'version-test/cityScene/1407967924/756f0031-7c73-4ce9-9d9f-9ed4708e8ea5.png',
					windowColor: 'rgb(255, 255, 255)',
					lightIntensity: 5
				},
				altitudeAddkey: '无'
			}
		}
	},
	{
		type: 'water',
		rightSideOptions: {
			maxZoom: 22,
			minZoom: 0,
			planStyle: {
				fill: {
					0: {
						opacity: 1,
						colorFilter: {
							fieldType: 'number',
							filterArr: { 0: { color: 'rgb(233,133,233)' } }
						}
					},
					1: {
						UVType: '拉伸',
						opacity: 1,
						ColorAdd: false,
						lightAdd: false,
						uvFilter: {
							fieldType: 'number',
							filterArr: {
								0: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/top.jpg',
									alphaUrl: ''
								},
								7: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/side2.jpg',
									alphaUrl: ''
								},
								13: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/side3.jpg',
									alphaUrl: ''
								}
							}
						},
						fillByKey: ''
					},
					ftMarkerType: 0
				},
				AOMap: { enable: false, AOMapUrl: '', intensity: 1 },
				altitude: 1,
				heightKey: 'height',
				heightVal: 1,
				windowFill: {
					enable: false,
					UVscale: [1, 1],
					UVOffset: [0, 0],
					intensity: 1,
					windowUrl: '',
					windowColor: 'rgb(233,133,233)'
				},
				altitudeAddkey: ''
			},
			renderType: '水体效果',
			waterStyle: {
				opacity: 1,
				altitude: 1,
				waterColor: 'rgb(255, 255, 255)',
				waterScale: 1,
				waterSpeed: 0.01,
				reflectionMap: 'version-test/256b39f6-4882-47ce-805d-b6ed7c85ca4f.jpg',
				refractionMap: 'version-test/256b39f6-4882-47ce-805d-b6ed7c85ca4f.jpg',
				altitudeAddkey: '无',
				waterDirection: 0,
				reflectionNormal:
					'version-test/cityScene/1407967924/b159218f-946c-48bb-a2f7-725abf7ba65e.jpg',
				refractionNormal:
					'version-test/cityScene/1407967924/96c40d94-906d-4d0d-afd6-1d3aae638d9e.jpg'
			},
			buildingStyle: {
				fill: {
					0: {
						opacity: 1,
						fillByKey: '',
						colorFilter: {
							fieldType: 'number',
							filterArr: { 0: { color: 'rgb(233,133,233)' } }
						}
					},
					1: {
						UVType: '拉伸',
						opacity: 1,
						UVHeight: 1,
						UVOffset: [0, 0],
						lightAdd: false,
						uvFilter: {
							fieldType: 'number',
							filterArr: {
								0: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/side.jpg',
									alphaUrl: ''
								},
								7: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/side2.jpg',
									alphaUrl: ''
								},
								13: {
									topUrl: '/src/assets/images/map/top.jpg',
									sideUrl: '/src/assets/images/map/side3.jpg',
									alphaUrl: ''
								}
							}
						},
						fillByKey: ''
					},
					ftMarkerType: 1
				},
				AOMap: { enable: false, AOMapUrl: '', intensity: 1 },
				opacity: 1,
				altitude: 0,
				heightKey: 'height',
				heightVal: 1,
				windowFill: {
					UVSize: [10, 10],
					UVType: '环绕',
					UVroll: [1, 1],
					enable: false,
					UVscale: [1, 1],
					UVOffset: [0, 0],
					uvFilter: {
						fieldType: 'number',
						filterArr: {
							0: { winodwUrl: '/src/assets/images/map/top.jpg' },
							7: { winodwUrl: '/src/assets/images/map/side2.jpg' },
							13: { winodwUrl: '/src/assets/images/map/side3.jpg' }
						}
					},
					fillByKey: '',
					windowColor: 'rgb(233,133,233)',
					lightIntensity: 10
				},
				altitudeAddkey: '无'
			}
		}
	},
	{
		type: 'motorway',
		rightSideOptions: {
			style: {
				fill: 'version-test/cityScene/1407967924/5ad20918-76f3-40fd-a733-1f9e5ceeda3f.png',
				bloom: true,
				color: 'rgb(196, 228, 198)',
				speed: -1,
				opacity: 1,
				repeatX: 1,
				repeatY: 0.5,
				altitude: 1,
				lineWidth: 5
			},
			maxZoom: 22,
			minZoom: 0,
			renderType: '普通线',
			ftMaterialType: 'ripple',
			style_rippleWall: {
				img: {
					fill: '',
					bloom: false,
					color: '#fff',
					speed: 0,
					repeatX: 100,
					direction: 1
				},
				height: 1000,
				ripple: {
					hiz: 0.15,
					num: 3,
					bloom: false,
					color: '#9999FF',
					speed: 10
				},
				opacity: 0.5,
				altitude: 1
			}
		}
	},
	{
		type: 'nationalroad',
		rightSideOptions: {
			style: {
				fill: 'version-test/cityScene/1407967924/4a239da5-aac7-4412-982b-ffcaa010cbed.png',
				bloom: true,
				color: 'rgb(231, 198, 235)',
				speed: 1,
				opacity: 1,
				repeatX: 1,
				repeatY: 1,
				altitude: 1,
				lineWidth: 5
			},
			maxZoom: 22,
			minZoom: 0,
			renderType: '普通线',
			ftMaterialType: 'ripple',
			style_rippleWall: {
				img: {
					fill: '',
					bloom: false,
					color: '#fff',
					speed: 0,
					repeatX: 100,
					direction: 1
				},
				height: 1000,
				ripple: {
					hiz: 0.15,
					num: 3,
					bloom: false,
					color: '#9999FF',
					speed: 10
				},
				opacity: 0.5,
				altitude: 1
			}
		}
	},
	{
		type: 'provincialroad',
		rightSideOptions: {
			style: {
				fill: 'version-test/cityScene/1407967871/3f2a1c14-428e-47f5-bd8a-a9edc50a102b.png',
				bloom: true,
				color: 'rgb(255, 252, 224)',
				speed: 2,
				opacity: 1,
				repeatX: 1,
				repeatY: 0.5,
				altitude: 1,
				lineWidth: 5
			},
			maxZoom: 22,
			minZoom: 0,
			renderType: '普通线',
			ftMaterialType: 'ripple',
			style_rippleWall: {
				img: {
					fill: '',
					bloom: false,
					color: '#fff',
					speed: 0,
					repeatX: 100,
					direction: 1
				},
				height: 1000,
				ripple: {
					hiz: 0.15,
					num: 3,
					bloom: false,
					color: '#9999FF',
					speed: 10
				},
				opacity: 0.5,
				altitude: 1
			}
		}
	},
	{
		type: 'sceneEnv',
		config: {
			lights: [
				{
					bias: 0.0001,
					show: true,
					type: 'directionalLight',
					angle: 60,
					color: 'rgb(255, 255, 255)',
					focus: 1,
					index: '43635eb4-3d1e-4023-8ab3-8a32f6dacdd1',
					radius: 100,
					target: [0, 0, 0],
					mapSize: '2048,2048',
					rotateX: -69.2,
					rotateY: 101.5,
					distance: 5000,
					isHelper: false,
					position: [1000, 1000, 1000],
					skyColor: 'rgba(255,255,255,1)',
					tabsName: '平行光',
					intensity: 2,
					shadowArea: 25000,
					groundColor: 'rgba(255,255,255,1)',
					isCastShadow: false,
					isFllowCamera: false
				},
				{
					bias: 0.0001,
					show: true,
					type: 'ambientLight',
					angle: 60,
					color: 'rgba(255,255,255,1)',
					focus: 1,
					index: 'c895b298-bbb7-40a1-b7d0-5df166535e3f',
					radius: 100,
					target: [0, 0, 0],
					mapSize: '2048,2048',
					rotateX: -50,
					rotateY: -180,
					distance: 1000,
					isHelper: false,
					position: [1000, 1000, 1000],
					skyColor: 'rgba(255,255,255,1)',
					tabsName: '环境光',
					intensity: 2.5,
					groundColor: 'rgba(255,255,255,1)',
					isCastShadow: true,
					isFllowCamera: false
				},
				{
					bias: 0.0001,
					show: true,
					type: 'directionalLight',
					angle: 60,
					color: 'rgb(31, 135, 232)',
					focus: 1,
					index: '9205d0310ab442549011a694e2140573',
					radius: 100,
					target: [0, 0, 0],
					mapSize: '2048,2048',
					rotateX: 90,
					rotateY: 45.2,
					distance: 30000,
					isHelper: true,
					position: [1000, 1000, 1000],
					skyColor: 'rgba(255,255,255,1)',
					tabsName: '灯光1',
					intensity: 1,
					groundColor: 'rgba(255,255,255,1)',
					isCastShadow: true,
					isFllowCamera: false
				}
			],
			skyBox: {
				enable: true,
				skyboxData: {
					img: [
						'version-test/cityScene/1407968381/right_81e70256-20b9-4d44-bdc0-623db58d1ffe.jpg',
						'version-test/cityScene/1407968381/left_5d7a5679-f3db-407d-b612-79632ef244d2.jpg',
						'version-test/cityScene/1407968381/bottom_baf183f5-bdad-47e1-ae65-4b2c86523b7a.jpg',
						'version-test/cityScene/1407968381/top_884e9986-6914-41de-a18f-4324202fa486.jpg',
						'version-test/cityScene/1407968381/front_a9e4eac7-ac15-4827-9572-20e319e6ca82.jpg',
						'version-test/cityScene/1407968381/back_278870ee-dc2c-494c-837c-b4c595556a6e.jpg'
					],
					name: 'skyImgFolder.zip'
				},
				backgroundUrl: 'version-test/36729564-0662-47e1-8666-6550b7f9c0a3.jpg',
				backgroundType: '天空盒',
				backgroundColor: 'rgb(36, 49, 94)'
			},
			ambient: { HDR: '' }
		}
	},
	{
		type: 'globalEnv',
		config: {
			specialEffects: {
				ssr: { enable: false },
				ssao: { bias: 0.5, enable: true, radius: 0.5, intensity: 1 },
				bloom: { enable: true, factor: 0.5, radius: 0.5, threshold: 0.5 },
				enable: true,
				outline: { enable: false },
				sharpen: { enable: false, factor: 0 },
				antialias: { taa: true, enable: true }
			}
		}
	}
];

export { CityConfig, StyleList };
