import * as THREE from 'three';
import { generateUUID } from 'three/src/math/MathUtils.js';

/**
 * @class ShaderKit
 * @description A utility class to simplify shader replacement in three.js.
 * API prioritizes grouping by shader type for better readability.
 *
 * @example
 * const kit = new ShaderKit();
 *
 * // --- Group all vertex shader modifications ---
 * kit.vertex.patch`
 *   uniform float uTime;
 *   ${'void main() {'}
 * `;
 * kit.vertex.replace`
 *   vColor = vec3(1.0, 0.0, 0.0);
 *   ${'#include <color_vertex>'}
 * `;
 */
export class ShaderKit {
	private patches: {
		shaderType: 'vertexShader' | 'fragmentShader' | 'both';
		anchor: string;
		replaceCode: string;
	}[] = [];

	private _vertexHandler: ShaderHandler | null = null;
	private _fragmentHandler: ShaderHandler | null = null;
	private _bothHandler: ShaderHandler | null = null;

	private _uniforms: Record<string, THREE.IUniform> = {};

	/**
	 * Access the handler for vertex shader modifications.
	 */
	get vertex(): ShaderHandler {
		if (!this._vertexHandler) {
			this._vertexHandler = this.createShaderHandler('vertexShader');
		}
		return this._vertexHandler;
	}

	/**
	 * Access the handler for fragment shader modifications.
	 */
	get fragment(): ShaderHandler {
		if (!this._fragmentHandler) {
			this._fragmentHandler = this.createShaderHandler('fragmentShader');
		}
		return this._fragmentHandler;
	}

	get both(): ShaderHandler {
		if (!this._bothHandler) {
			this._bothHandler = this.createShaderHandler('both');
		}
		return this._bothHandler;
	}

	/**
	 * Applies all configured patches to a three.js material.
	 * @param material The three.js material to patch.
	 */
	public applyTo(
		material: THREE.Material,
		onAfterPatch: (shader: THREE.WebGLProgramParametersWithUniforms) => any,
	) {
		let proxy = {
			uniforms: THREE.UniformsUtils.clone(this._uniforms),
		};

		material.onBeforeCompile = (shader) => {
			this.patches.forEach((patch) => {
				this._applyPatch(shader, patch);
			});
			proxy.uniforms = { ...shader.uniforms, ...proxy.uniforms };
			shader.uniforms = proxy.uniforms;
			onAfterPatch(shader);
		};

		// proxy 可以代理修改shader的uniform之类的属性, 目前只支持uniform,后续可能会展开
		return proxy;
	}

	setUniforms(uniforms: Record<string, THREE.IUniform<any>>) {
		this._uniforms = uniforms;
	}

	private _applyPatch(shader: THREE.WebGLProgramParameters, patch: ShaderKit['patches'][number]) {
		if (patch.shaderType === 'both') {
			shader.vertexShader = shader.vertexShader.replace(patch.anchor, patch.replaceCode);
			shader.fragmentShader = shader.fragmentShader.replace(patch.anchor, patch.replaceCode);
		} else {
			const targetShader = shader[patch.shaderType];
			if (targetShader.includes(patch.anchor)) {
				shader[patch.shaderType] = targetShader.replace(patch.anchor, patch.replaceCode);
			} else {
				console.warn(`ShaderKit: Anchor "${patch.anchor}" not found in ${patch.shaderType}.`);
			}
		}
	}

	private createShaderHandler(
		shaderType: 'vertexShader' | 'fragmentShader' | 'both',
	): ShaderHandler {
		const createProcessor =
			(operation: 'replace' | 'patch') =>
			(strings: TemplateStringsArray, ...values: string[]): ShaderKit => {
				const anchor = values[0]?.trim();
				if (!anchor) {
					console.error(
						'ShaderKit: A template literal must contain exactly one anchor, like `${"#include <begin_vertex>"}`.',
					);
					return this;
				}

				const beforeCode = strings[0].trimStart();
				const afterCode = strings[1]?.trimEnd() ?? '';

				const UUID = generateUUID().substring(0, 4);

				let finalReplacement = '';
				if (operation === 'replace') {
					finalReplacement = `
/* ✏️ */
${beforeCode}${afterCode.trimStart()}
                    `;
				} else {
					// 'patch'
					finalReplacement = `
/* 📌 */
${beforeCode}${anchor}${afterCode}
                    `;
				}

				this.patches.push({
					shaderType,
					anchor,
					replaceCode: finalReplacement,
				});

				return this;
			};

		return {
			replace: createProcessor('replace'),
			patch: createProcessor('patch'),
		};
	}
}

// Helper type for defining the handler's interface
type ShaderHandler = {
	/**
	 * Initiates a 'replace' operation for the current shader type.
	 * The code before and after the anchor will replace the anchor.
	 */
	readonly replace: (strings: TemplateStringsArray, ...values: string[]) => ShaderKit;
	/**
	 * Initiates a 'patch' operation for the current shader type.
	 * The code will be prepended and appended around the anchor.
	 */
	readonly patch: (strings: TemplateStringsArray, ...values: string[]) => ShaderKit;
};
