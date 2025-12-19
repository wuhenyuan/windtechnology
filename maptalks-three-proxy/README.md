# maptalks-three-proxy

这是一个 maptalks.three 的扩展, 用于将 maptalk 的 一些 Layer 代理到 three.js 中渲染.

# 运行示例

```
pnpm i
pnpm dev
```

开发示例可以在 examples 下找到, 执行 dev 命令后打开 localhost:xxxx/examples/xxxx.html

# 特性

## 代理 TileLayer 渲染

替换 TileLayer 为 ThreeTileLayer 来代理 maptalk 本身的渲染流程

```ts
// 原来
const tileLayer = new TileLayer("tile", {
  urlTemplate: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  subdomains: ["a", "b", "c"],
})

// 修改为
const tileLayer = new ThreeTileLayer("tile", {
  urlTemplate: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  subdomains: ["a", "b", "c"],
})
```

默认 ThreeTileLaye 不会直接将接管的场景加入到 scene 中

需要自己手动调用 `scene.add(tileLayer.group)`

```ts
const threeLayer = new ThreeLayer({
  // ...
})

tileLayer.addToThreeLayer(threeLayer)

// 这等同于下方代码, 区别是addToThreeLayer会等待 scene 的创建

threeLayer.prepareToDraw = function (gl, scene, camera) {
  // tileLayer.group 是 tileLayer.getRenderer().group的一个引用
  scene.add(tileLayer.group)
}
```

threeLayer.group 是所有代理模型的根节点, 可以遍历 group 的子节点获取到所有的代理出来的模型.
这个列表会在每次渲染前刷新.

## 修改 TileLayer 材质

在代理了 Maptalks 的 TileLayer 到 three 中之后, 我们就可以修改 TileLayer 的材质来自定义材质效果了.

简单的方法是替换掉 defaultMaterial 材质模版. 这个材质会 clone 后赋予给每一个代理 mesh

```ts
const renderer = tileLayer.getRenderer()
renderer.defaultMaterial = new THREE.MeshLambertMaterial({
  color: 0xffffff,
  // map: tileTexture 这个属性会在创建材质的时候自动注入到材质中
})
```

如果需要更精细的控制可以设置

```ts
const renderer = tileLayer.getRenderer()
renderer.overrideTileMaterialFunc = (tileData: ThreeTileData) => {
  // tileData 包含tile的所有信息
  tileData.mesh.receiveShadow = true
  return new THREE.MeshLambertMaterial({
    map: tileData.texture,
  })
}

// tileData 的签名如下
interface ThreeTileData {
  mesh?: THREE.Mesh // three的mesh
  texture?: THREE.Texture // 贴图
  tileImage: Tile["image"] // maptalks的瓦片图片数据
  tileInfo?: Tile["info"] // maptalks的瓦片信息
}
```

## 接管地形 terrain 渲染

```ts
const terrainPlugin = new ThreeTerrainPlugin()
terrainPlugin.install(groupLayer, threeLayer)
```

修改材质

```ts
terrainPlugin.defaultMaterial = new THREE.MeshLambertMaterial({
  // map: 自动注入
})

// 未实现
// terrainPlugin.overriderMaterialFunc = () => {}
```
