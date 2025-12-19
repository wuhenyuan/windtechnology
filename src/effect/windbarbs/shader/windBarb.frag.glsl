precision highp float;
precision highp sampler3D;

varying vec3 vLocalPosition;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vTangent;

uniform sampler3D uWindVolumeMap;
uniform sampler2D uBarbMap;
uniform sampler2D uColorRamp;
uniform sampler2D uMask;
uniform sampler2D uPositionMap;

uniform vec3 uBarbColor;
uniform float uHeightScale;
uniform float uAspect;
uniform float u_wind_max;
uniform int uGridSize;

#include "debug.glsl"
#include "common.glsl"

void main() {
  vec2 uv = vUv;

  vec2 grid = vec2(uGridSize);
  grid.x *= uAspect;

  vec3 color = vec3(1.0, 1.0, 1.0);

  // 像素化uv,这样采样位置的时候也是一个格子只有一个位置
  vec2 pixelUv = floor(uv * grid) / grid;
  pixelUv += vec2(0.5) / grid; // 风力采样uv偏移到格子中间

  vec3 pixelPos = texture(uPositionMap, pixelUv).xyz;
  pixelPos.xy = pixelPos.xy * 0.5 + 0.5; // 模型是-1到1的坐标，这里转换成0到1的坐标. z是0到1的
  // pixelPos.y = 1.0 - pixelPos.y;

  vec3 pos = texture(uPositionMap, uv).xyz;
  pos.xy = pos.xy * 0.5 + 0.5;
  // pos.y = 1.0 - pos.y;

  // 提取风力数据
  vec4 windData = texture(uWindVolumeMap, pixelPos);
  windData.xyz = windData.xyz * 2.0 - 1.0;
  float windStrength = windData.a;
  windStrength *= 1.5;



  vec4 rawWindData = texture(uWindVolumeMap, pos);
  rawWindData.xyz = rawWindData.xyz * 2.0 - 1.0;


  float speed = rawWindData.a * u_wind_max;
  // float speed_t = clamp(speed / 24.0, 0.0, 1.0);
  float speed_t = clamp(rawWindData.a, 0.0, 1.0);
  // 计算色斑
  vec2 ramp_pos = vec2(
      floor(16.0 * speed_t) / 16.0,
      fract(16.0 * speed_t)
  );
  vec4 rampColor = texture2D(uColorRamp, ramp_pos);

  // 遮罩
  vec4 maskcolor = texture2D(uMask, vec2(pos.x,pos.y));


  // 裁切图片的uv 
  vec2 tileUv = fract(uv * grid);
  tileUv = rotateUV(tileUv, windData.x);

  // int id = 2;
  int id = int(windStrength * 12.);
  id = min(11,id);
  int col = 12;
  int row = 1;

  SubUV subUV = getSubUV(tileUv, id, col, row);
  vec2 texUv = subUV.uv;
  vec4 barbColor = texture(uBarbMap, texUv);

  windStrength = pow(windStrength, 0.8);
  gl_FragColor = vec4(uBarbColor, barbColor.a);


  // gl_FragColor = vec4(vec3(uv,0.),1.);
  // 测试颜色
  // vec3 c = mix(vec3(0, 1, 0), vec3(2, 0, 0), windStrength);
  gl_FragColor.rgba = mix(vec4(rampColor.rgb,0.95), gl_FragColor, barbColor.a);
  gl_FragColor.a = step(0.1,maskcolor.a) * gl_FragColor.a;



  float borderWidth = 0.003;

  // 距离边缘的最小值
  float distToEdge = min( min(uv.y -0.003, 0.997 - uv.y),min(abs(uv.y - 0.333), abs(uv.y - 0.666)) );

      // 如果在边缘附近，则显示白色
  if (distToEdge < borderWidth) {
      gl_FragColor = vec4(1.0); // 白色边框
  } else {
      gl_FragColor = gl_FragColor;

  }
  if (pos.z < uHeightScale) {
    gl_FragColor.a = 0.0;
  }



  // gl_FragColor = vec4(c , smoothstep(0.3, 0.7, barbColor.a));

//   gl_FragColor = vec4(pos.xy,0.0, 1.);
  // gl_FragColor.xyz += windData.xyz * 0.5;
}
