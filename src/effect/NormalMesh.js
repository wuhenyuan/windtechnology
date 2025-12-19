/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-06-03 16:33:57
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-06-11 09:59:27
 * @FilePath: \windtechnology\src\effect\NormalMesh.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const { BaseObject } = window.ftcity;

class NormalMesh extends BaseObject {
  constructor(viewer, mesh, options) {
    super();

    this._initOptions(options || {});
    this.viewer = viewer;
    this._createGroup();
    this.options.interactive = false;
    if (mesh && mesh.isObject3D) {
      this.getObject3d().add(mesh);
      this.getObject3d().name = options.name;
      this.setPosition(options.position);
      this.setScale(options.scale);
    }
  }

  setPosition(position) {
    this.getObject3d().position.set(...(position || [0, 0, 0]));
  }

  setScale(scale) {
    this.getObject3d().scale.set(...(scale || [1, 1, 1]));
  }
}

export default NormalMesh;
