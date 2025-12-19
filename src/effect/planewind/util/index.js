import * as THREE from "three";

export function fract(num) {
  return num - Math.floor(num);
}

export function handleJson(json) {
  const { rows, cols, umin, umax, vmin, vmax, ymin, xmin, ymax, xmax } = json;
  const u = json.Wind_Field[0].udata;
  const v = json.Wind_Field[0].vdata;
  const winddata = {
    ymax,
    xmax,
    xmin,
    ymin,
    uMin: umin,
    uMax: umax,
    vMin: vmin,
    vMax: vmax,
    width: rows,
    height: cols
  };
  const data = new Uint8Array(rows * cols * 4);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const k = row * cols + col;
      const i = k * 4;
      const uValNorm = u[k] == null ? 0 : (u[k] - umin) / (umax - umin);
      const vValNorm = v[k] == null ? 0 : (v[k] - vmin) / (vmax - vmin);
      const uvalue = Math.round(uValNorm * 255);
      const vvalue = Math.round(vValNorm * 255);
      data[i + 0] = THREE.MathUtils.clamp(uvalue, 0, 255);
      data[i + 1] = THREE.MathUtils.clamp(vvalue, 0, 255);
      data[i + 2] = 0;
      data[i + 3] = 255;
    }
  }

  // 创建 DataTexture
  const texture = new THREE.DataTexture(
    data,
    cols,
    rows,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  winddata.image = texture;
  return winddata;
}
