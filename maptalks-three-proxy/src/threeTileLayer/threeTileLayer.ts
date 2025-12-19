import { TileLayer } from "maptalks-gl"
import { ThreeTileLayerRenderer, EventMap } from "./threeTileLayerRenderer"
import { ThreeLayer } from "maptalks.three"
import { getThreeLayerSceneAsync } from "@/tools/getThreeLayerSceneAsync"

/**
 * 只是渲染器的挂载点 @see {ThreeTileLayerRenderer}
 */
export class ThreeTileLayer extends TileLayer {
  /**
   * 事件列表 @see {@link EventMap}
   */
  get eventMap() {
    return this.getRenderer().eventMap
  }

  /**所有tile three对象的根节点 */
  get group() {
    return this.getRenderer().group
  }

  getRenderer() {
    return super.getRenderer() as ThreeTileLayerRenderer
  }

  addToThreeLayer(threeLayer: ThreeLayer) {
    getThreeLayerSceneAsync(threeLayer).then((scene) => {
      scene.add(this.group)
    })
  }

  setZIndex(zIndex: number) {
    const renderer = this.getRenderer()
    if (renderer) {
      for (const data of renderer._threeDatas.values()) {
        if (data.mesh && data.mesh?.material) {
          // @ts-expect-error
          data.mesh.material.polygonOffsetFactor = renderer.getMeshPolygonOffsetFactor(data.mesh, zIndex)
        }
      }
    }
    return super.setZIndex(zIndex)
  }
}
ThreeTileLayer.registerRenderer<typeof ThreeTileLayerRenderer>("gl", ThreeTileLayerRenderer)
