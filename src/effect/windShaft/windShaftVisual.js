/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-06-05 20:27:11
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-04 09:24:03
 * @FilePath: \windtechnology\src\effect\windShaft\windShaftVisual.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
// @ts-check
import { degToRad } from "three/src/math/MathUtils.js";
import { _sampleWindColorBySpeed, sampleWindColorBySpeed } from "../../tools/windLevelColorPreset";

const THREE = window.ftcity;

const shaftMaterial = new THREE.MeshLambertMaterial()
shaftMaterial.transparent = true;
// shaftMaterial.opacity = 0.5;
shaftMaterial.opacity = 1;
// #region 临时变量
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _rot = new THREE.Quaternion();
const _euler = new THREE.Euler();
// #endregion

/**
 * 3d风羽杆 渲染类,根据datas数据 用模型和实例化渲染一竖风杆. 
 */
export class WindShaftVisual extends THREE.Object3D {
  /**
   * @param {DataItem[]} datas
   * @param {THREE.Mesh} templateMesh
   * @param {ftcity.ThreeLayer} layer
   */
  constructor(datas, templateMesh, layer, options = {}) {
    super();
    this.name = "WindShaftVisual";
    this.layer = layer;
    this._templateMesh = templateMesh;
    this._datas = datas;
    /** @type {THREE.InstancedMesh} */
    this.mesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), shaftMaterial, 1)

    this.setDatas(datas)
    this.update();
  }

  setDatas(datas) {
    this._datas = this._datas.filter((e) => Number(e.windSpeed) > 0);
    this.mesh.dispose()
    this.mesh = new THREE.InstancedMesh(
      this._templateMesh.geometry,
      shaftMaterial.clone(),
      datas.length
    )

    this.position.copy(
      this.layer.coordinateToVector3([datas[0].longitude, datas[0].latitude], 0)
    );
    this.attach(this.mesh);
  }

  update(options = {
    scale: new THREE.Vector3(100, 100, 100),
    hScale: 0.5,
    hOffset: 0
  }) {
    const scale = options.scale;
    const mesh = this.mesh;
    this._datas.forEach((item, index) => {
      const { longitude, latitude, height, windDirection } = item;
      let h = item.minMeasureHeight;
      // h -= height;
      h *= options.hScale;
      h += options.hOffset * options.hScale;
      _vec3.copy(this.layer.coordinateToVector3([longitude, latitude], h));
      _rot.setFromEuler(_euler.set(0, 0, degToRad(-windDirection + 180)));

      mesh.setMatrixAt(index, _mat4.compose(_vec3, _rot, scale));
      if(window.mapService.systemColors) {
        mesh.setColorAt(index, new THREE.Color(this.getWindColor(item.windSpeed)));
      } else {
        mesh.setColorAt(index, _sampleWindColorBySpeed(item.windSpeed));
      }
    });
    mesh.instanceMatrix.needsUpdate = true
  }

  getWindColor(speed) {
    if (!window.mapService.systemColors) {
      // window.mapService.getSystemColor();
      return '#ffffff';
    }
    const item = window.mapService.systemColors.find(v => {
      return speed >= v.windSpeedMin && speed < v.windSpeedMax;
    })
    if (item) {
      return item.colorHex;
    }
    return '#ffffff';
  }

  dispose() {
    // @ts-ignore
    this.mesh.material.dispose()
    this.mesh.dispose()
    this.removeFromParent()
  }
}

/**
 * @typedef {{
 *   eventTime: string;
 *   stationNum: string;
 *   height: number;
 *   latitude: number;
 *   longitude: number;
 *   rangeResolution: number;
 *   minMeasureHeight: number;
 *   maxMeasureHeight: number;
 *   snr: number;
 *   windSpeed: number;
 *   windDirection: number;
 *   wcomponent: number;
 *   vcomponent: number;
 *   ucomponent: number;
 * }} DataItem
 */
