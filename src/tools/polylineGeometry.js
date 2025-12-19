const THREE = window.ftcity;

/**
 * 通过路径点挤出矩形
 */
export class PolylineGeometry extends THREE.BufferGeometry {
	/**
	 * @param {THREE.Vector3[]} [points]
	 */
	constructor(points) {
		super();
		if (points) this.setFromPathPoints(points);
		this.totalLength = 1;
	}

	/**
	 * @param {THREE.Vector3[]} points */
	setFromPathPoints(points, height = 1) {
		/** @type {THREE.CurvePath<THREE.Vector3>} */
		let curve = new THREE.CurvePath();
		for (let i = 0; i < points.length - 1; i++) {
			curve.add(new THREE.LineCurve3(points[i], points[i + 1]));
		}

		let position = [];
		let index = [];
		let uv = [];

		let pointsBottom = curve.getPoints(100);
		let pointsTop = pointsBottom.map((e) => new THREE.Vector3(e.x, e.y, height));

		let distances = curve.getCurveLengths(pointsBottom.length);
		distances = [0, ...distances];
		let totalLength = distances[distances.length - 1];
		distances = distances.map((e) => (e /= totalLength));

		this.totalLength = totalLength;

		[...pointsBottom].forEach((e, i) => {
			position.push(e.x, e.y, e.z);
			uv.push(distances[i], 0);
		});
		[...pointsTop].forEach((e, i) => {
			position.push(e.x, e.y, e.z);
			uv.push(distances[i], 1);
		});

		// 索引排布
		// LT───RT──   k──k+1──   <-top Points
		//  │ / │ / │  │ / │ / │
		// LB───RB──   i──i+1──   <-bottom Points
		for (let i = 0; i < pointsBottom.length - 1; i++) {
			const LB = i;
			const RB = i + 1;
			const LT = i + pointsBottom.length;
			const RT = i + pointsBottom.length + 1;

			// LT───RT
			//  │ /
			// LB
			index.push(LB, RT, LT);
			//      RT
			//    / │
			// LB───RB
			index.push(LB, RB, RT);
		}
		this.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
		this.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		this.setIndex(index);
		this.computeVertexNormals();
		this.computeTangents();
		return this;
	}
}
