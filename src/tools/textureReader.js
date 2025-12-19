export class TextureReader {
	/**
	 * @param {THREE.Texture} texture
	 */
	constructor() {
		this.data = [];
		this.width = 0;
		this.height = 0;
	}

	/**
	 * 从渲染目标读取像素数据
	 * @param {THREE.RenderTarget} rt
	 * @param {THREE.WebGLRenderer} renderer
	 */
	useRenderTarget(rt, renderer) {
		this.data = new Uint8Array(rt.width * rt.height * 4);
		renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, this.data);
		this.width = rt.width;
		this.height = rt.height;
	}

	/**
	 * 从纹理读取像素数据
	 * @param {THREE.Texture} texture
	 */
	useTexture(texture) {
		this.width = texture.image.width;
		this.height = texture.image.height;

		if (texture.image && texture.image.data) {
			this.data = texture.image.data;
		} else {
			const img = texture.image;
			const width = img.width;
			const height = img.height;

			const canvas = document.createElement('canvas');
			canvas.width = width;
			canvas.height = height;
			const ctx = canvas.getContext('2d');
			if (texture.flipY) {
				ctx.translate(0, height); // 往下平移高度
				ctx.scale(1, -1); // 垂直翻转
			}
			ctx.drawImage(img, 0, 0);
			const imageData = ctx.getImageData(0, 0, width, height);
			this.data = imageData.data; // Uint8ClampedArray
		}
	}

	readUV(u, v) {
		const x = Math.floor(u * this.width);
		const y = Math.floor(v * this.height);
		return this.readXY(x, y);
	}

	readXY(x, y) {
		if (this.data.length === 0) {
			console.error('texture is empty');
			return null;
		}
		if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
			console.error('texture out of range');
			return null;
		}
		const index = (y * this.width + x) * 4;
		const r = this.data[index];
		const g = this.data[index + 1];
		const b = this.data[index + 2];
		const a = this.data[index + 3];
		return [r, g, b, a];
	}
}
