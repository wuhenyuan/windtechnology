export class TextTextureFactory {
	constructor({
		font = 'Bold 48px sans-serif',
		textColor = '#ffffff',
		backgroundColor = 'transparent',
		padding = 20,
		shadowColor = 'rgba(0, 0, 0, 0.8)',
		shadowBlur = 2,
		shadowOffsetX = 1,
		shadowOffsetY = 2,
	} = {}) {
		this.font = font;
		this.textColor = textColor;
		this.backgroundColor = backgroundColor;
		this.padding = padding;
		this.shadowColor = shadowColor;
		this.shadowBlur = shadowBlur;
		this.shadowOffsetX = shadowOffsetX;
		this.shadowOffsetY = shadowOffsetY;
	}

	createText(text) {
		const canvas = document.createElement('canvas');
		const ctx = canvas.getContext('2d');

		ctx.font = this.font;
		const textWidth = ctx.measureText(text).width;
		const textHeight = parseInt(this.font.match(/\d+/)[0]) || 64;

		canvas.width = textWidth + this.padding * 2;
		canvas.height = textHeight + this.padding * 2;

		ctx.font = this.font;
		ctx.globalAlpha = this.alpha;

		if (this.backgroundColor !== 'transparent') {
			ctx.fillStyle = this.backgroundColor;
			ctx.fillRect(0, 0, canvas.width, canvas.height);
		}

		// 设置阴影属性
		ctx.shadowColor = this.shadowColor;
		ctx.shadowBlur = this.shadowBlur;
		ctx.shadowOffsetX = this.shadowOffsetX;
		ctx.shadowOffsetY = this.shadowOffsetY;

		ctx.fillStyle = this.textColor;
		ctx.textBaseline = 'top';
		ctx.fillText(text, this.padding, this.padding);

		const texture = new THREE.CanvasTexture(canvas);
		texture.needsUpdate = true;
		return texture;
	}

	createTextPlane(text) {
		const texture = this.createText(text);

		let aspect = texture.image.height / texture.image.width;

		const plane = new THREE.Mesh(
			new THREE.PlaneGeometry(1, 1).scale(1, aspect, 1),
			new THREE.MeshBasicMaterial({ map: texture,  transparent: true }),
		);

		return plane;
	}
}
