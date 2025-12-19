const FlyConfig = [
	{
		duration: 0,
		center: [107.31957417, 31.86667673],
		zoom: 3.9079935619266815,
		pitch: 9.60000000000075,
		bearing: -1.799999999999045,
		gap: 0,
	},
	{
		center: [116.63741574, 38.81394396],
		zoom: 7.483157720795115,
		pitch: 40.20000000000093,
		bearing: -3.449999999998795,
		gap: 0,
		duration: 1.5,
	},
];
const IconFlyConfig = [
	{
		duration: 0,
		center: [107.31957417, 31.86667673],
		zoom: 3.9079935619266815,
		pitch: 9.60000000000075,
		bearing: -1.799999999999045,
		gap: 0,
	},
	{
		center: [116.25418429, 39.95685214],
		zoom: 7.128888594891916,
		pitch: 25.950000000000887,
		bearing: -4.649999999998954,
		gap: 0,
		duration: 1.5,
	},
];

const Buildingjson = {
	fileName: 'nohebei.json.geojson_',
	rightSideOptions: {
		planStyle: {
			altitudeAddkey: null,
			altitude: 0,
			AOMap: {
				intensity: 1,
				enable: false,
				AOMapUrl: '',
			},
			heightKey: null,
			fill: {
				0: {
					fillByKey: null,
					colorFilter: {
						fieldType: 'number',
						filterArr: {
							0: {
								color: 'rgb(169, 169, 169)',
							},
						},
					},
					opacity: 0.45,
				},
				1: {
					ColorAdd: false,
					fillByKey: '',
					UVType: '拉伸',
					lightAdd: false,
					opacity: 1,
					uvFilter: {
						fieldType: 'number',
						filterArr: {
							0: {
								sideUrl: '',
								topUrl: '',
							},
							13: {
								sideUrl: '',
								topUrl: '',
							},
						},
					},
				},
				ftMarkerType: 0,
			},
			heightVal: 1,
			windowFill: {
				lightIntensity: 10,
				fillByKey: '',
				UVroll: [1, 1],
				enable: false,
				windowColor: 'rgb(233,133,233)',
				UVOffset: [0, 0],
				UVscale: [1, 1],
				uvFilter: {
					fieldType: 'number',
					filterArr: {
						0: {
							winodwUrl: '',
						},
						13: {
							winodwUrl: '',
						},
					},
				},
			},
		},
		renderOrder: 0,
		maxZoom: 22,
		waterStyle: {
			altitudeAddkey: '无',
			waterColor: 'rgb(53,53,53)',
			altitude: 2,
			waveDepth: 0.5,
			baseStrength: 0.01,
			reflectionNormal:
				'version-test/cityScene/1407970246/34b8655b-84bd-43cf-949e-2af41fbc2e86.jpg',
			waveDensity: 2,
			waterDirection: 180,
			reflectionMap: 'version-test/cityScene/1407970246/7b9b6bea-d826-4d0c-8d3b-0ebfde9be1a2.png',
			waterSpeed: 1,
			baseOpacity: 1,
		},
		minZoom: 0,
		renderType: '区域面',
		buildingStyle: {
			altitudeAddkey: '无',
			altitude: 0,
			AOMap: {
				intensity: 1,
				enable: false,
				AOMapUrl: '',
			},
			heightKey: 'height',
			opacity: 1,
			fill: {
				0: {
					fillByKey: '',
					colorFilter: {
						fieldType: 'number',
						filterArr: {
							0: {
								color: 'rgb(233,133,233)',
							},
						},
					},
					opacity: 1,
				},
				1: {
					ColorAdd: false,
					UVHeight: 1,
					fillByKey: '',
					UVType: '拉伸',
					lightAdd: false,
					opacity: 1,
					UVOffset: [0, 0],
					uvFilter: {
						fieldType: 'number',
						filterArr: {
							0: {
								sideUrl: '',
								topUrl: '',
							},
							13: {
								sideUrl: '',
								topUrl: '',
							},
						},
					},
				},
				ftMarkerType: 1,
			},
			heightVal: 1,
			windowFill: {
				lightIntensity: 10,
				fillByKey: '',
				UVroll: [1, 1],
				enable: false,
				windowColor: 'rgb(233,133,233)',
				UVOffset: [0, 0],
				UVscale: [1, 1],
				uvFilter: {
					fieldType: 'number',
					filterArr: {
						0: {
							winodwUrl: '',
						},
						13: {
							winodwUrl: '',
						},
					},
				},
			},
		},
		oceanStyle: {
			sunDirection: null,
			waterColor: '#42a5f6',
			distortionScale: 3.7,
			altitude: 0,
			textureWidth: 512,
			waterNormals: null,
			alpha: 1,
			textureHeight: 512,
			waterSpeed: 1,
			sunColor: 16777215,
		},
	},
	enable: false,
	dataType: 'polygon',
	name: 'nohebei.json.geojson_',
	dropList: [''],
	id: 2210830,
	type: 'geojson',
	url: 'version-test/cityScene/1407971363/9d55091f-89a4-47b4-8b0c-c27299d22e3b.geojson',
	fileType: 'geojson',
	index: '0-4',
	updatedTime: '2025-05-19 23:55:12',
	oringinUrl: 'version-test/cityScene/1407971363/9d55091f-89a4-47b4-8b0c-c27299d22e3b.geojson',
};

const ModelConfig = [

	{
		type: '河北',
		url: './data/glb/京津冀_1218.glb',
		position: {
			x: 169904.41773973958,
			y: 62536.518805503736,
			z: 310,
			// x: 151957.42733669764,
			// y: 59906.39541326857,
			// z: 2000,
		},
		scale: {
			x: 12.360527295837528,
			y: 12.360527295837528,
			z: 12.360527295837528,
			// x: 0.01310591698565404,
			// y: 0.01310591698565404,
			// z: 0.01310591698565404
		},
		visible: true,
	},
	// {
	// 	type: '京津冀',
	// 	url: './data/glb/京津冀.glb',
	// 	position: {
	// 		x: 169904.41773973958,
	// 		y: 62536.518805503736,
	// 		z: 310,
	// 		// x: 151957.42733669764,
	// 		// y: 59906.39541326857,
	// 		// z: 2000,
	// 	},
	// 	scale: {
	// 		x: 12.360527295837528,
	// 		y: 12.360527295837528,
	// 		z: 12.360527295837528,
	// 		// x: 0.01310591698565404,
	// 		// y: 0.01310591698565404,
	// 		// z: 0.01310591698565404
	// 	},
	// 	visible: true,
	// },
	// {
	// 	type: '河北平面',
	// 	url: './data/glb/河北平面.glb',
	// 	position: {
	// 		x: 169890.85376384525,
	// 		y: 62540.78152046046,
	// 		z: 310,
	// 	},
	// 	scale: {
	// 		x: 12.360928178729955,
	// 		y: 12.360928178729955,
	// 		z: 12.360928178729955,
	// 	},
	// 	visible: true,
	// },
	// {
	// 	type: 'pickUpMask',
	// 	url: './data/glb/mask.glb',
	// 	position: {
	// 		x: 151903.43709841536,
	// 		y: 59949.88036812329,
	// 		z: 2400
	// 	},
	// 	scale: {
	// 		x: 0.1,
	// 		y: 0.1,
	// 		z: 0.1
	// 	},
	// 	opacity: 0,
	// 	renderOrder: -1,
	// 	visible: false
	// },
	{
		type: 'pickUpMask',
		url: './data/glb/mask.glb',
		position: {
			x: 151903.43709841536,
			y: 59949.88036812329,
			z: 300,
		},
		scale: {
			x: 0.1,
			y: 0.1,
			z: 0.1,
		},
		opacity: 0,
		renderOrder: 11,
		visible: true,
	},
	{
		type: 'radar',
		url: './data/glb/雷达.glb',
		position: {
			x: 0,
			y: 0,
			z: 0,
		},
		scale: {
			x: 1.5,
			y: 1.5,
			z: 1.5,
		},
		visible: true,
	},
];

export const HebeiModelKeys = {
	"北京市": ["BJ", "JJJ_sjx"],
	"天津市": ["TJ", "JJJ_sjx"],
	"保定市": "SM_BD",
	"承德市": "SM_CD",
	"沧州市": "SM_CZ",
	"邯郸市": "SM_HD",
	"衡水市": "SM_HS",
	"廊坊市": ["SM_LF", "SM_LF_1"],
	"秦皇岛市": "SM_QHD",
	"石家庄市": "SM_SJZ",
	"唐山市": ["SM_TS", "SM_wz"],
	"邢台市": "SM_XT",
	"张家口市": "SM_ZJK",
	"雄安新区": "SM_XA",
	"北京天津边界": "JJJ_sjx",
	"河北边界": "JJJ_sg",
	"圈": "group2",
	"原来的线": ['hbdem_sjx', 'hbdem_sg']
}

export const CityDefaultView = {
	"120100": {
		"center": [
			117.4486176,
			39.404287
		],
		"zoom": 9.2,
		"pitch": 0,
		"bearing": -2.2490000000000236
	},
	"110100": {
		"center": [
			116.55326163,
			40.25006578
		],
		"zoom": 9.2,
		"pitch": 0,
		"bearing": -0.44900000000245655
	},
	"131100": {
		"center": [
			115.82124586,
			37.75962104
		],
		"zoom": 9.540805162581393,
		"pitch": 0,
		"bearing": -0.7490000000024111
	},
	"130600": {
		"center": [
			115.22054606,
			39.06849597
		],
		"zoom": 9.00081900105547,
		"pitch": 0,
		"bearing": -0.7490000000024111
	},
	"130700": {
		"center": [
			115.06877817,
			40.85953551
		],
		"zoom": 8.6,
		"pitch": 0,
		"bearing": -0.5990000000011833
	},
	"130800": {
		"center": [
			117.61350679,
			41.39068085
		],
		"zoom": 8.540805162581393,
		"pitch": 0,
		"bearing": 7.200999999997862
	},
	"130900": {
		"center": [
			116.96906569,
			38.20668798
		],
		"zoom": 9.2,
		"pitch": 0,
		"bearing": 7.0509999999978845
	},
	"130400": {
		"center": [
			114.60174127,
			36.59353473
		],
		"zoom": 9.4,
		"pitch": 2.250000000000001,
		"bearing": 11.571381921447141
	},
	"130300": {
		"center": [
			119.26118387,
			40.03168596
		],
		"zoom": 9.6,
		"pitch": 0.75,
		"bearing": -0.12861807855222196
	},
	"130200": {
		"center": [
			118.33912136,
			39.70801707
		],
		"zoom": 9.379336337374871,
		"pitch": 0,
		"bearing": 14.271381921446846
	},
	"130100": {
		"center": [
			116.88424791,
			39.27325688
		],
		"zoom": 9.2,
		"pitch": 0.15,
		"bearing": 2.2713819214473006
	},
	"131000": {
		"center": [
			116.94968813,
			39.27728197
		],
		"zoom": 9.3,
		"pitch": 0,
		"bearing": -3.58738440024456
	},
	"130500": {
		"center": [
			114.8471358,
			37.25399319
		],
		"zoom": 9.478960259744566,
		"pitch": 0,
		"bearing": 1.6861778931543085
	},
	"130100": {
		"center": [
			114.57349938,
			38.16655187
		],
		"zoom": 9.4,
		"pitch": 0.15,
		"bearing": -1.9286180785525175
	}

}

const WindTweenMarker = [
	{
		name: '平原',
		coord: {
			x: 115.148639407169,
			y: 38.66211086772924,
		},
	},
	{
		name: '山地',
		coord: {
			x: 114.06014007726175,
			y: 36.89448955303809,
		},
	},
	{
		name: '高原',
		coord: {
			x: 116.75934096941613,
			y: 41.86544390118583,
		},
	},
	{
		name: '边界层',
		coord: {
			x: 118.02391865906814,
			y: 39.378639271678715,
		},
	},
	{
		name: '海陆线',
		coord: {
			x: 116.72420112127506,
			y: 37.86624823275738,
		},
	},
	{
		name: '山谷',
		coord: {
			x: 115.04303571501973,
			y: 41.20087101885895,
		},
	},
];

const MockWindMarkers = [
	{
		x: 114.52070579202343,
		y: 36.18009134644415,
	},
	{
		x: 114.11073746415967,
		y: 37.07489814814699,
	},
	{
		x: 115.21044292841269,
		y: 37.06435835270503,
	},
	{
		x: 115.79004115876859,
		y: 37.53532398830781,
	},
	{
		x: 114.81153908378931,
		y: 37.98713463342761,
	},
	{
		x: 114.89543571540591,
		y: 38.915720683231505,
	},
	{
		x: 116.4435492872009,
		y: 38.40329691674439,
	},
	{
		x: 117.33448145204544,
		y: 38.06683198726314,
	},
	{
		x: 116.63587997950196,
		y: 39.33763930847134,
	},
	{
		x: 115.05317634814328,
		y: 40.663401513513506,
	},
	{
		x: 115.47875187196586,
		y: 41.435457540459055,
	},
	{
		x: 114.17425462232923,
		y: 41.42402831690059,
	},
	{
		x: 114.50594678099496,
		y: 40.79205003816882,
	},
	{
		x: 117.04209850725732,
		y: 41.69498540465494,
	},
	{
		x: 117.62638186887685,
		y: 41.106047804284884,
	},
	{
		x: 118.26288619150861,
		y: 41.24339821439654,
	},
	{
		x: 118.77919897761167,
		y: 40.92371519620746,
	},
	{
		x: 117.88637490118747,
		y: 40.4422826301841,
	},
	{
		x: 118.1551557480622,
		y: 39.89265020720136,
	},
	{
		x: 119.78697888524276,
		y: 39.86325219957113,
	},
];

const OnlyOneLayer = {
	市线: 2219541,
	区线: 2219542,
	底图: '2219584',
	字体底图: '2219543',
	arcgis: '2219584',
};
const CityLayer = {
	市线: 2216202,
	区线: 2216203,
	底图: '2219279',
	字体底图: '2217919',
	arcgis: '2219280',
};

const CityLineConfig = {
    "fileName": "shujufenqu_去掉边界.geojson_",
    "rightSideOptions": {
        "ftMaterialType": "ripple",
        "maxZoom": 22,
        "minZoom": 0,
        "style": {
            "altitude": 20500,
            "color": "rgb(255, 241, 118)",
            "repeatX": 1,
            "bloom": false,
            "repeatY": 1,
            "opacity": 1,
            "fill": null,
            "lineWidth": 3,
            "speed": 1
        },
        "renderType": "普通线"
    },
    "enable": true,
    "dataType": "line",
    "name": "shujufenqu_去掉边界.geojson_",
    "dropList": [
        ""
    ],
    "id": 2216202,
    "type": "geojson",
    "url": "blob:http://10.0.3.216:8088/677368c0-7b13-4b2b-a29e-fdb4bd6ceb91",
    "fileType": "geojson",
    "index": "0-3",
    "updatedTime": "2025-07-10 14:36:24",
    "oringinUrl": "version-test/cityScene/1407971398/726e5e23-5f07-44e7-8157-24320c60328a.geojson",
    "center": [
        116.5569965003383,
        39.264264500306496
    ]
}

const DistrictLineConfig = {
    "fileName": "fenqu_去掉边界.geojson_",
    "rightSideOptions": {
        "ftMaterialType": "ripple",
        "maxZoom": 22,
        "minZoom": 0,
        "style": {
            "altitude": 20500,
            "color": "#cf9d9d",
            "repeatX": 1,
            "bloom": false,
            "repeatY": 1,
            "opacity": 1,
            "fill": null,
            "lineWidth": 2,
            "speed": 1
        },
        "renderType": "普通线"
    },
    "enable": true,
    "dataType": "line",
    "name": "fenqu_去掉边界.geojson_",
    "dropList": [
        ""
    ],
    "id": 2216203,
    "type": "geojson",
    "url": "blob:http://10.0.3.216:8088/3177391b-867c-4a54-aae9-1b921d5fa6a2",
    "fileType": "geojson",
    "index": "0-1",
    "updatedTime": "2025-11-03 11:29:10",
    "oringinUrl": "version-test/cityScene/1407971635/16b81c3c-71ff-4b0c-a554-5b411b595c27.geojson",
    "center": [
        116.74793999958138,
        39.04768200042403
    ]
}

export {
	FlyConfig,
	Buildingjson,
	ModelConfig,
	IconFlyConfig,
	WindTweenMarker,
	MockWindMarkers,
	CityLayer,
	CityLineConfig,
	DistrictLineConfig
};
