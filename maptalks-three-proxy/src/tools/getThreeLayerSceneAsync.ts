import { ThreeLayer } from "maptalks.three"
import { Scene } from "three"

export async function getThreeLayerSceneAsync(threeLayer: ThreeLayer) {
  return new Promise<Scene>((resolve) => {
    const scene = threeLayer.getScene()
    if (scene) {
      resolve(scene)
    } else {
      threeLayer.once("renderstart", () => {
        resolve(threeLayer.getScene())
      })
    }
  })
}
