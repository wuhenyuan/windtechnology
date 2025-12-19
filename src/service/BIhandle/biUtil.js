/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-06-08 10:43:57
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-06-08 10:56:04
 * @FilePath: \windtechnology\src\service\BIhandle\biUtil.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */

// 发送数据给BI
export function sendDataToBI(data, type = "frontopAssembly") {
  // console.log("sendDataToBI", data);
  window.emitter.emit("post-outside-message", {
    type: "frontopAssembly",
    data: [{ id: data.id, info: data.info }]
  });
}
// 更新数据
export function updateBIData(id, data) {
  sendDataToBI({
    id,
    info: {
      data
    }
  });
}
