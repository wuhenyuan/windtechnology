import "@/assets/style.css"
import "maptalks-gl/dist/maptalks-gl.css"

import * as maptalksgl from "maptalks-gl"
import { ThreeLayer } from "maptalks.three"
import * as THREE from "three"

import { ThreeTileLayer } from "@/threeTileLayer/threeTileLayer"
import { Pane } from "tweakpane"
import { TileLayer } from "maptalks-gl"

const params = {
  lightPoint: { x: 1, y: 1 },
  boxPosition: { x: 0, y: 0, z: 0 },
}
const pane = new Pane()

const map = new maptalksgl.Map("app", {
  center: [113.32452, 23.094267],
  zoom: 19,
  pitch: 60,
  bearing: 0,
})

const baseLayer = new ThreeTileLayer("tile", {
  // urlTemplate: "http://t0.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=0e018e8c8af00c9073d72c6e4def7729",
  urlTemplate: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  subdomains: ["a", "b", "c"],
  debug: false,
  renderer: "gl",
})

// #region Three
const threeLayer = new ThreeLayer("t", {
  //@ts-ignore
  // animation: true,
})

threeLayer.prepareToDraw = function (gl: THREE.WebGLRenderer, scene: THREE.Scene, camera) {
  if (baseLayer["group"]) {
    scene.add(baseLayer.group)
    baseLayer.getRenderer().defaultMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
    })
  }
  gl.setClearColor(new THREE.Color(0x000000))

  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap

  let targetPosition = threeLayer.coordinateToVector3([113.32452, 23.094267])

  const dirLight = new THREE.DirectionalLight(0xffffff, 2)
  dirLight.position.set(5, 5, 10).normalize()
  dirLight.castShadow = true
  dirLight.shadow.mapSize.width = 1024 // 阴影贴图分辨率
  dirLight.shadow.mapSize.height = 1024
  scene.add(dirLight)

  const cameraHelper = new THREE.CameraHelper(dirLight.shadow.camera)
  scene.add(cameraHelper)

  const ambientLight = new THREE.AmbientLight("#ffffff", 1)
  scene.add(ambientLight)

  const lightGroup = new THREE.Group()
  lightGroup.position.copy(targetPosition)
  lightGroup.add(dirLight)
  scene.add(lightGroup)

  dirLight.target = lightGroup
  dirLight.position.set(1, 1, 1)

  let width = threeLayer.distanceToVector3(10, 10).x
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(width, width, width),
    new THREE.MeshPhongMaterial({
      color: "#ffffff",
    })
  )
  box.position.copy(targetPosition)
  box.position.z = 0
  box.castShadow = true
  box.receiveShadow = true
  scene.add(box)

  pane.addBinding(params, "lightPoint", { picker: "inline" }).on("change", ({ value }) => {
    dirLight.position.set(value.x, value.y, 5)
  })

  pane.addBinding(params, "boxPosition", { picker: "inline" }).on("change", ({ value }) => {
    box.position.set(value.x, value.y, value.z + 0.1).add(targetPosition)
  })
}
// #endregion

const groupLayer = new maptalksgl.GroupGLLayer("group", [baseLayer, <maptalksgl.Layer>threeLayer], {
  sceneConfig: {
    shadow: {
      enable: false,
    },
    postProcess: {
      enable: false,
      outline: {
        enable: false,
      },
    },
  },
})
groupLayer.addTo(map)
// @ts-ignore
window.map = map;