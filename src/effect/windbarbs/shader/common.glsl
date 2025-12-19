struct SubUV {
    vec2 uv;
    vec2 size;
    vec2 min;
    vec2 max;
};

// 根据输入的UV坐标、目标格子ID和网格尺寸，计算出对应格子内的UV坐标。
SubUV getSubUV(vec2 inputUV, int gridID, int gridSizeX, int gridSizeY) {
    // 1. 计算每个格子在UV空间中的宽度和高度
    float tileWidth = 1.0 / float(gridSizeX);
    float tileHeight = 1.0 / float(gridSizeY);

    // 2. 将 gridID 转换为对应的行和列索引
    int colIndex = gridID % gridSizeX;
    int rowIndex = gridID / gridSizeX;

    // 3. 计算目标格子左下角的UV起始点
    float startU = float(colIndex) * tileWidth;
    float startV = float(rowIndex) * tileHeight; // 假设0行在顶部

    // 4. 将原始 inputUV 缩放到指定格子的大小，然后加上起始偏移量
    vec2 finalUV = vec2(startU + inputUV.x * tileWidth, startV + inputUV.y * tileHeight);

    SubUV result;
    result.uv = finalUV;
    result.size = vec2(tileWidth, tileHeight);
    result.min = vec2(startU, startV);
    result.max = vec2(startU + tileWidth, startV + tileHeight);

    return result;
}

vec2 rotateUV(vec2 uv, float rotation) {
    // 将UV坐标平移，使旋转中心位于原点
    // 假设uv的范围是[0, 1]，0.5, 0.5是中心
    vec2 translatedUV = uv - vec2(0.5, 0.5);

    // 构建旋转矩阵
    // cos(rotation)  -sin(rotation)
    // sin(rotation)   cos(rotation)
    float cosVal = cos(rotation);
    float sinVal = sin(rotation);

    // 应用旋转
    vec2 rotatedUV;
    rotatedUV.x = translatedUV.x * cosVal - translatedUV.y * sinVal;
    rotatedUV.y = translatedUV.x * sinVal + translatedUV.y * cosVal;

    // 将旋转后的UV坐标平移回原始位置
    return rotatedUV + vec2(0.5, 0.5);
}
