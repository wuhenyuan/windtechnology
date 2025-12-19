import { GisPath } from './gisPath';

export class PathDrawTool {
	/**
	 */
	constructor() {
		this.map = viewer.map
		this.layer = viewer.threeLayer

		this.gisPath = new GisPath();
		this.gisPath.position.z = 0.1
		this.layer.getScene().add(this.gisPath);

		this.coordPath = [];
		this.map.on('click', (e) => {
			this.coordPath.push(e.coordinate);
			this.gisPath.setCoordPath(this.coordPath);
		});
	}

    clear() { 
        this.coordPath = [];
        this.gisPath.setCoordPath(this.coordPath);
    }
}
