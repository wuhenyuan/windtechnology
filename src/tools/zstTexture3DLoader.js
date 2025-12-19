import * as fzstd from 'fzstd';

const THREE = window.ftcity;

export class ZstTexture3DLoader {
	async loadAsync(jsonUrl, zstUrl, generateTexture = false) {
		const windData = await this._loadWindData(jsonUrl, zstUrl);
		if (!generateTexture) return { windData };
		const texture = this._parseTexture(windData);
		return {
			windData,
			texture,
		};
	}

	async _loadWindData(jsonUrl, zstUrl) {
		let res = await fetch(jsonUrl);
		const json = await res.json();
		const zstRes = await fetch(zstUrl);
		const ztsData = await zstRes.arrayBuffer();
		const input = new Uint8Array(ztsData);
		const output = fzstd.decompress(input);

		const image = output;
		const maxpoint = viewer.threeLayer.coordinateToVector3([json.EndLongitude, json.EndLatitude]);
		const minpoint = viewer.threeLayer.coordinateToVector3([
			json.StartLongitude,
			json.StartLatitude,
		]);

		let box = new THREE.Box3();
		box.min.set(minpoint.x, minpoint.y, 0);
		box.max.set(maxpoint.x, maxpoint.y, 1);

		const windData = {
			image,
			bufferdata: output,
			maxpoint,
			minpoint,
			height: 2600, // 兼容性参数; 科总的 WindBarb 目前依赖这个参数, 先这么写了
			center: box.getCenter(new THREE.Vector3()),
			size: box.getSize(new THREE.Vector3()),
		};
		Object.assign(windData, json);
		return windData;
	}

	_parseTexture(windData) {
		const width = windData.NumLongitude;
		const height = windData.NumLatitude;
		const depth = windData.AltitudeLevels;

		const texture = new THREE.Data3DTexture(windData.image, width, height, depth);
		texture.format = THREE.RGBAFormat;
		texture.type = THREE.UnsignedByteType;
		texture.minFilter = THREE.LinearFilter;
		texture.magFilter = THREE.LinearFilter;
		texture.wrapS = THREE.ClampToEdgeWrapping;
		texture.wrapT = THREE.ClampToEdgeWrapping;
		texture.generateMipmaps = true;

		texture.needsUpdate = true;
		return texture;
	}
}
