import * as THREE from "three";
export default class MaskRenderer {
  constructor() {
    this.renderTarget = new THREE.WebGLRenderTarget(1024, 1024);
    const scene = new THREE.Scene();
    scene.name = "maskScene";
    this.scene = scene;
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 100);
    camera.position.set(0, 0, 2);
    camera.updateProjectionMatrix();
    this.camera = camera;
    const mesh = new THREE.Mesh(
      undefined,
      new THREE.MeshBasicMaterial({
        color: 0xff0000,
        side: THREE.DoubleSide
      })
    );
    mesh.name = "maskMesh";
    this.maskmesh = mesh;
    scene.add(mesh);
  }

  setFromPath(path) {
    const mesh = this.maskmesh;
    if (mesh.geometry) mesh.geometry.dispose();

    let shapes = [];

    // 兼容 path 为单个 shape（非二维数组）情况
    if (Array.isArray(path[0])) {
      // 多个 shape
      shapes = path.map(shapePoints => {
        return new THREE.Shape(
          shapePoints.map(p => new THREE.Vector2(p.x, p.y))
        );
      });
    } else {
      // 单个 shape
      shapes = [new THREE.Shape(path.map(p => new THREE.Vector2(p.x, p.y)))];
    }
    const geometry = new THREE.ShapeGeometry(shapes);
    mesh.geometry = geometry;
  }

  renderOrClear(shouldRender = true, clearValue, renderer = null) {
    const sourceRt = renderer.getRenderTarget();
    const sourceClearColor = renderer.getClearColor(new THREE.Color());
    const sourceClearAlpha = renderer.getClearAlpha();

    renderer.setRenderTarget(this.renderTarget);

    if (shouldRender) {
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(this.scene, this.camera);
    } else {
      const color = clearValue === 0 ? 0x000000 : 0xffffff;
      renderer.setClearColor(color, 1);
      renderer.clear();
    }

    renderer.setRenderTarget(sourceRt);
    renderer.setClearColor(sourceClearColor, sourceClearAlpha);

    return shouldRender ? this.renderTarget.texture : undefined;
  }

  render(renderer = null) {
    return this.renderOrClear(true, 0, renderer);
  }

  clear(value, renderer = null) {
    this.renderOrClear(false, value, renderer);
  }
}
