import { Point, RenderContext, renderer, Tile } from "maptalks-gl"
import * as THREE from "three"

// #region types
/**
 * three tile的数据的容器
 */
interface ThreeTileData {
  mesh?: THREE.Mesh
  texture?: THREE.Texture
  tileImage: Tile["image"]
  tileInfo?: Tile["info"]
}

/**
 * OverrideMaterialFunc 用于覆盖tile材质的函数签名
 * @example
 */
type OverrideMaterialFunc = (threeData: ThreeTileData) => THREE.Material

export interface EventMap {
  onTileDestroy: { tileData: ThreeTileData }
  onGroupBeforeRender: { group: THREE.Group }
}
// #endregion

//
// #region 常量
const TEXTURE_MIN_FILTER = 10241
const TILE_POINT = new Point(0, 0)
const DEFAULT_BASE_COLOR = [1, 1, 1, 1]

let geometry = new THREE.BufferGeometry()
const position = new Float32Array([0, 0, 0, 0, -1, 0, 1, 0, 0, 1, -1, 0])
geometry.setAttribute("position", new THREE.BufferAttribute(position, 3))

const texCoords = new Uint8Array([0, 1, 0, 0, 1, 1, 1, 0])
geometry.setAttribute("uv", new THREE.BufferAttribute(texCoords, 2))
geometry.setIndex([0, 1, 2, 2, 1, 3])
geometry.computeVertexNormals()
// #endregion

/**
 * ThreeTileLayerRenderer 是一个渲染TileLayer的 ThreeLayerRenderer
 */
export class ThreeTileLayerRenderer extends renderer.TileLayerGLRenderer {
  readonly group = new THREE.Group()

  eventMap = new THREE.EventDispatcher<EventMap>()

  /**tile mesh的模版材质 */
  defaultMaterial = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
  }) as THREE.Material

  /**
   * 用于覆盖tile mesh的材质函数, 设置这个函数以替换tile材质创建
   */
  get overrideTileMaterialFunc() {
    return this._overrideMaterial
  }
  set overrideTileMaterialFunc(value: OverrideMaterialFunc) {
    this._overrideMaterial = value
    this.updateAllMaterial()
  }
  _overrideMaterial?: OverrideMaterialFunc

  readonly _threeDatas = new Map<Tile["image"], ThreeTileData>()

  /**
   * @override
   */
  onAdd(): void {
    super.onAdd()
  }

  /**
   * @override
   */
  onDrawTileStart(context, parentContext: RenderContext) {
    super.onDrawTileStart(context, parentContext)
    this.group.clear() // 渲染的时候清理要渲染的tile列表
  }

  /**
   * @override
   */
  drawTile(tileInfo: Tile["info"], tileImage: Tile["image"], parentContext: RenderContext): void {
    const map = this.getMap()
    if (!tileInfo || !map || !tileImage) {
      return
    }
    if (!this.group.visible) {
      return
    }
    const mesh = this.getOrCreateTileMesh(tileInfo, tileImage)
    this.group.add(mesh)

    if ((this as any).getTileFadingOpacity(tileImage) < 1) {
      this.setToRedraw()
    } else {
      this.setCanvasUpdated()
    }
  }

  /**
   * @override
   */
  onDrawTileEnd(context, parentContext: RenderContext) {
    super.onDrawTileEnd(context, parentContext)
    this.eventMap.dispatchEvent({
      type: "onGroupBeforeRender",
      group: this.group,
    })
  }

  /**
   * @override 创建tile时
   */
  consumeTile(tileImage: Tile["image"], tileInfo) {
    let threeData = this.getOrCreateThreeData(tileImage)
    threeData.mesh ??= this.createTileMesh(tileInfo, tileImage)
    return super.consumeTile(tileImage, tileInfo)
  }

  /**
   * @override 删除tile时
   */
  deleteTile(tile: Tile) {
    let threeData = this.getOrCreateThreeData(tile.image)
    this._disposeThreeTile(threeData)
    super.deleteTile(tile)
  }

  /**
   * @override 加载图片时
   */
  loadTileImage(tileImage: HTMLImageElement, url: string) {
    // image 必须在 WebGL 中设置 CORS
    const crossOrigin = this.layer.options["crossOrigin"]
    tileImage.crossOrigin = crossOrigin !== null ? crossOrigin : ""
    tileImage.src = url

    let threeData = this.getOrCreateThreeData(tileImage as Tile["image"])
    let texture = new THREE.Texture(tileImage)
    texture.minFilter = THREE.NearestFilter
    threeData.texture = texture

    const onload = () => {
      threeData.texture.needsUpdate = true
      tileImage.removeEventListener("load", onload)
    }
    tileImage.addEventListener("load", onload)
  }

  /**
   * @override
   */
  onRemove(): void {
    super.onRemove()
    this._dispose()
  }

  getOrCreateThreeData(tileImage: Tile["image"]) {
    if (!this._threeDatas.has(tileImage)) {
      this._threeDatas.set(tileImage, { tileImage })
    }
    return this._threeDatas.get(tileImage)!
  }

  /**性能更好,相对 @see {getOrCreateThreeData} 来说*/
  getMeshThreeData(mesh: THREE.Mesh) {
    return mesh?.userData?.["threeData"] as ThreeTileData
  }

  getOrCreateTileMesh(tileInfo: Tile["info"], tileImage: Tile["image"]) {
    let threeData = this.getOrCreateThreeData(tileImage)
    threeData.mesh ??= this.createTileMesh(tileInfo, tileImage)
    return threeData.mesh as THREE.Mesh
  }

  createTileMesh(tileInfo: Tile["info"], tileImage: Tile["image"]) {
    const threeData = this.getOrCreateThreeData(tileImage)
    threeData.tileInfo = tileInfo
    const { extent2d, offset } = tileInfo

    const w = extent2d.xmax - extent2d.xmin
    const h = extent2d.ymax - extent2d.ymin
    const scale = tileInfo.res / this.getMap().getGLRes()

    const point = TILE_POINT.set(extent2d.xmin - offset[0], tileInfo.extent2d.ymax - offset[1])
    const x = point.x * scale
    const y = point.y * scale

    const mesh = new THREE.Mesh(geometry)
    threeData.mesh = mesh
    const altitude = Number(this.layer.options["altitude"]) || 0
    mesh.name = tileInfo.id
    mesh.position.set(x, y, altitude)
    mesh.scale.set(scale * w, scale * h, 1)
    mesh.castShadow = true
    mesh.receiveShadow = true

    mesh.userData ??= {}
    mesh.userData["threeData"] = threeData

    mesh.material = this.createTileMaterial(tileInfo, tileImage)
    return mesh
  }

  createTileMaterial(tileInfo: Tile["info"], tileImage: Tile["image"]) {
    let threeData = this.getOrCreateThreeData(tileImage)
    const { mesh, texture } = threeData

    let mat: THREE.Material
    if (this.overrideTileMaterialFunc) {
      mat = this.overrideTileMaterialFunc(threeData)
      mesh.material = mat
    } else {
      mat = this.defaultMaterial.clone()
      //@ts-expect-error
      mat.map = texture
    }

    mat.polygonOffset = true
    const zIndex = this.layer.getZIndex() || 0
    mat.polygonOffsetFactor = this.getMeshPolygonOffsetFactor(mesh, zIndex)
    return mat
  }

  getMeshPolygonOffsetFactor(mesh: THREE.Mesh, zIndex: number = 0) {
    const { tileInfo } = this.getMeshThreeData(mesh)
    return 2 - tileInfo.z * 0.1 - zIndex
  }

  updateTileMaterial(mesh: THREE.Mesh) {
    const { tileInfo, tileImage } = this.getMeshThreeData(mesh)
    if (mesh.material instanceof THREE.Material) {
      mesh.material?.dispose()
    }
    mesh.material = this.createTileMaterial(tileInfo, tileImage)
  }

  /**
   * 更新所有mesh的材质,在设置overrideTileMaterialFunc后被调用
   *  @see overrideTileMaterialFunc
   * */
  updateAllMaterial() {
    for (const data of this._threeDatas.values()) {
      if (!data.mesh) return
      this.updateTileMaterial(data.mesh)
    }
  }

  _dispose() {
    this.group.clear()
    this._threeDatas.forEach((threeData) => {
      this._disposeThreeTile(threeData)
    })
    this._threeDatas.clear()
  }

  _disposeThreeTile(threeData: ThreeTileData) {
    const { mesh, texture, tileImage } = threeData
    this.eventMap.dispatchEvent({ type: "onTileDestroy", tileData: threeData })
    this._disposeMeshMaterial(mesh)
    texture?.dispose()
    mesh?.removeFromParent()
    this._threeDatas.delete(tileImage)
  }

  _disposeMeshMaterial(mesh: THREE.Mesh) {
    let mat = mesh?.material
    if (mat instanceof THREE.Material) {
      mat.dispose()
    } else if (mat instanceof Array) {
      mat.forEach((e) => e.dispose())
    }
  }

  renderTerrainSkin(regl, terrainLayer, skinImages) {
    // console.log(super.renderTerrainSkin)
    // return super.renderTerrainSkin(regl, terrainLayer, skinImages)
    const tileSize = this.layer.getTileSize().width
    const debug = terrainLayer.options["debug"]
    for (let i = 0; i < skinImages.length; i++) {
      const { tile, texture } = skinImages[i]
      if (!tile.image) {
        continue
      }
      const canvas = document.createElement("canvas")
      skinImages[i].canvas = canvas
      canvas.width = tileSize
      canvas.height = tileSize
      const ctx = canvas.getContext("2d")
      ctx.drawImage(tile.image, 0, 0)
      if (debug) {
        const { x, y, z } = tile.info
        // drawDebug(ctx, `${x}/${y}/${z}`, 'yellow', 1, 0, 0, tileSize, tileSize, -18);
      }
      texture({
        data: canvas,
        width: tileSize,
        height: tileSize,
        flipY: true,
        min: "linear mipmap linear",
        mag: "linear",
      })
    }
  }
}
