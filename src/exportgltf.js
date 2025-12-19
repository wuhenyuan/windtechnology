/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-05-28 19:13:51
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-05-28 19:14:03
 * @FilePath: \geo-maptalks-atmosphere\src\map\exportgltf.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
// ThreeGLTFExporter.js
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export class ThreeGLTFExporter {
  constructor(options = {}) {
    this.options = {
      binary: true, // 导出为 .glb（二进制）文件
      trs: false,
      onlyVisible: true,
      truncateDrawRange: false,
      embedImages: true,
      animations: [], // 可选: 添加动画
      ...options
    };

    this.exporter = new GLTFExporter();
  }

  /**
   * 导出一个 Group 为 .glb 或 .gltf 文件
   * @param {THREE.Group} group - 要导出的 Group
   * @param {string} filename - 文件名（默认：model.glb 或 model.gltf）
   */
  export(group, filename = 'model') {
    this.exporter.parse(
      group,
      (result) => {
        if (this.options.binary) {
          // GLB 二进制格式
          const blob = new Blob([result], { type: 'application/octet-stream' });
          this._saveBlob(blob, `${filename}.glb`);
        } else {
          // GLTF JSON 格式
          const output = JSON.stringify(result, null, 2);
          const blob = new Blob([output], { type: 'text/plain' });
          this._saveBlob(blob, `${filename}.gltf`);
        }
      },
      (error) => {
        console.error('导出失败:', error);
      },
      this.options
    );
  }

  _saveBlob(blob, filename) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();

    // 释放 URL 对象
    setTimeout(() => URL.revokeObjectURL(link.href), 100);
  }
}
