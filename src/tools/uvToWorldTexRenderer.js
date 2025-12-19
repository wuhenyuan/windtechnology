const THREE = window.ftcity;

/**
 *  渲染通过uv查找世界坐标的rt */
export class UvToWorldTexRenderer {
	constructor() {
		this._camera = new THREE.Camera(); // 占位用的, 实际没啥用

		const rt = new THREE.WebGLRenderTarget(128, 128, {
			format: THREE.RGBFormat,
			type: THREE.HalfFloatType
		});

		const scene = new THREE.Scene();
		const mesh = new THREE.Mesh(new THREE.BufferGeometry(), createUvToWorldMaterial());
		scene.add(mesh);

		this._mesh = mesh;
		this._scene = scene;
		this._rt = rt;
	}

	get texture() {
		return this._rt.texture;
	}

	render(renderer, geometry) {
		// prepare
		this._mesh.geometry = geometry;

		// render
		const sourceRt = renderer.getRenderTarget();
		renderer.setRenderTarget(this._rt);
		renderer.render(this._scene, this._camera);
		renderer.setRenderTarget(sourceRt);
	}
}

export function createUvToWorldMaterial() {
	return new THREE.ShaderMaterial({
		vertexShader: `
varying vec3 vLocalPosition;
uniform sampler2D u_windTex;
void main() {
    vLocalPosition = position;
    gl_Position = vec4(uv * 2. - 1., 0., 1.0);
}
		`,
		fragmentShader: `
precision highp float;
varying vec3 vLocalPosition;
void main() {
  gl_FragColor = vec4(vec3(vLocalPosition), 1.0);
}
		`
	});
}
