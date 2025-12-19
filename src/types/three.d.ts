import * as __THREE from 'three';
import * as maptalks_three from 'maptalks.three';
import * as maptalks from 'maptalks';

declare global {
	namespace THREE {
		export * from 'three';
	}

	namespace ftcity {
		export * from 'three';
		export * from 'maptalks';
		export * from 'maptalks.three';
	}
}

import * as THREE from 'three';

declare module 'three' {
	interface ShaderMaterialParameters {
		uniforms?: Record<string, THREE.IUniform<any>>;
	}

	class ShaderMaterial<
		TUniforms extends Record<string, THREE.IUniform<any>> = any,
	> extends THREE.Material {
		uniforms: TUniforms;

		constructor(
			parameters?: THREE.ShaderMaterialParameters & {
				uniforms?: TUniforms;
			},
		);
	}
}
