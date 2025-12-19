/**
 * 双线性插值采样
 * @param {CanvasRenderingContext2D} ctx - 画布上下文
 * @param {number} x - 目标x坐标（支持浮点数）
 * @param {number} y - 目标y坐标（支持浮点数）
 * @returns {THREE.Color}
 *
 */
export function sampleBilinear(ctx, u, v) {
  const canvas = ctx.canvas;

  let x = u * canvas.width;
  let y = v * canvas.height;

  // 确保坐标在画布范围内
  x = Math.max(0, Math.min(canvas.width - 1, x));
  y = Math.max(0, Math.min(canvas.height - 1, y));

  // 获取周围4个整数坐标
  const x1 = Math.floor(x);
  const y1 = Math.floor(y);
  const x2 = Math.ceil(x);
  const y2 = Math.ceil(y);

  // 如果目标坐标是整数，直接返回该像素
  if (x1 === x2 && y1 === y2) {
    return ctx.getImageData(x1, y1, 1, 1).data;
  }

  // 获取4个像素的颜色
  const p11 = ctx.getImageData(x1, y1, 1, 1).data; // 左上
  const p21 = ctx.getImageData(x2, y1, 1, 1).data; // 右上
  const p12 = ctx.getImageData(x1, y2, 1, 1).data; // 左下
  const p22 = ctx.getImageData(x2, y2, 1, 1).data; // 右下

  // 计算小数部分权重
  const wx = x - x1; // 右下

  const wy = y - y1;

  // 插值结果（RGBA）
  const result = new Uint8ClampedArray(4);
  for (let i = 0; i < 4; i++) {
    // 水平方向插值（上边两个点）
    const top = p11[i] * (1 - wx) + p21[i] * wx;
    // 水平方向插值（下边两个点）
    const bottom = p12[i] * (1 - wx) + p22[i] * wx;
    // 垂直方向插值（合并上下）
    result[i] = top * (1 - wy) + bottom * wy;
  }

  return result;
}
