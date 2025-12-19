import "@/assets/style.css"
import "maptalks-gl/dist/maptalks-gl.css"

import * as maptalksgl from "maptalks-gl"
import { ThreeLayer } from "maptalks.three"
import * as THREE from "three"

import { ThreeTerrainPlugin, ThreeTileLayer } from "@/index"
import { animate, stagger } from "animejs"
import Stats from "three/examples/jsm/libs/stats.module.js"
import { Pane } from "tweakpane"

const params = {}
const pane = new Pane()

const map = new maptalksgl.Map("app", {
  center: [113.70720531, 29.23636144],
  zoom: 17,
  pitch: 52.10000000000017,
})

const baseLayer = new ThreeTileLayer("tile", {
  urlTemplate:
    "http://t0.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=0e018e8c8af00c9073d72c6e4def7729",
  subdomains: ["a", "b", "c"],
  renderer: "gl",
  visible: true,
})
window["baseLayer"] = baseLayer

const threeLayer = new ThreeLayer("t", {
  //@ts-expect-error
  animation: true,
})
window["threeLayer"] = threeLayer

threeLayer.prepareToDraw = function (gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  baseLayer["addToThreeLayer"]?.(threeLayer)

  baseLayer.getRenderer().defaultMaterial = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    specular: 0xffffff,
    shininess: 1,
  })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap

  let targetPosition = threeLayer.coordinateToVector3([113.70720531, 29.23636144])

  // 灯和影子
  const dirLight = new THREE.DirectionalLight(0xffffff, 2)
  dirLight.position.set(0, 5, 10).normalize()
  dirLight.castShadow = true
  dirLight.shadow.mapSize.width = 1024 // 阴影贴图分辨率
  dirLight.shadow.mapSize.height = 1024
  dirLight.shadow.camera.top = 10
  dirLight.shadow.camera.right = 10
  dirLight.shadow.camera.bottom = -10
  dirLight.shadow.camera.left = -10

  scene.add(dirLight)

  const ambientLight = new THREE.AmbientLight("#ffffff", 0.5)
  ambientLight.rotateX(0.1)
  scene.add(ambientLight)

  const lightGroup = new THREE.Group()
  lightGroup.position.copy(targetPosition)
  lightGroup.add(dirLight)
  scene.add(lightGroup)

  dirLight.target = lightGroup
  dirLight.position.set(10, 20, 30)

  // const cameraHelper = new THREE.CameraHelper(dirLight.shadow.camera)
  // scene.add(cameraHelper)

  let width = threeLayer.distanceToVector3(100, 100).x
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(width, width, width),
    new THREE.MeshPhongMaterial({
      color: "#ffffff",
    })
  )
  box.position.copy(targetPosition)
  box.position.x += Math.random()
  box.position.y += Math.random()
  box.position.z = 4
  box.castShadow = true
  box.receiveShadow = true
  scene.add(box)

  const boxs = createBoxs(width, targetPosition, scene)
  let flage = false
  pane.addButton({ title: "animate" }).on("click", () => {
    flage = !flage
    animate(
      boxs.map((_) => _.scale),
      {
        z: () => (flage ? Math.random() * 5 + 2 : 1),
        duration: 500,
        alternate: true,
      }
    )
  })

  pane.addBinding(dirLight, "position", {
    label: "lightPoint",
  })

  animate(box.position, {
    x: "+=2",
    loop: true,
    duration: 1000,
    ease: "linear",
    alternate: true,
  })

  const stats = new Stats()
  document.body.appendChild(stats.dom)
  scene.onBeforeRender = () => {
    stats.update()
  }
}

const groupLayer = new maptalksgl.GroupGLLayer("group", [baseLayer, <maptalksgl.Layer>threeLayer], {})
groupLayer.addTo(map)
window["groupLayer"] = groupLayer

// groupLayer.setTerrain({
//   type: "mapbox",
//   urlTemplate: "http://10.7.11.233:8080/tef2dem/{z}/{x}/{y}.png",
// })
// new ThreeTerrainPlugin().install(groupLayer, threeLayer)

function createBoxs(width: number, targetPosition: THREE.Vector3, scene: THREE.Scene) {
  const boxs = []
  for (let x = 0; x < 5; x++) {
    for (let y = 0; y < 5; y++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(width, width, width),
        new THREE.MeshPhongMaterial({
          color: "#ffffff",
        })
      )
      box.position.copy(targetPosition)
      box.position.x += x * width * 2 - 5
      box.position.y += y * width * 2 - 5
      box.position.x += Math.random() * 2
      box.position.y += Math.random() * 2
      box.position.z = -0.5
      box.scale.x = box.scale.y = 0.5
      box.rotateZ(Math.random())
      box.castShadow = true
      box.receiveShadow = true
      boxs.push(box)
      scene.add(box)
    }
  }
  return boxs
}