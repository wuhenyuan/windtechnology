import {Layer, Map} from 'maptalks';
import {ThreeLayer} from 'maptalks.three';

declare module 'maptalks.three' {
	interface ThreeLayer {
		vector3ToCoordinate(vector: THREE.Vector3Like, ag?, eg?): maptalks.Coordinate;
	}
}
