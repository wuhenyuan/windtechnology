declare module 'marchingsquares' {
	type SuccessCallback = (pathArray: Ring[][], threshold: number, bandwidth?: number) => void;
	type Coord = [number, number];
	type Ring = Coord[];

	interface Options {
		successCallback?: SuccessCallback;
		verbose?: boolean;
		polygons?: boolean;
		linearRing?: boolean;
		noQuadTree?: boolean;
		noFrame?: boolean;
	}

	interface Cell {
		x: number;
		y: number;
	}
	declare class TreeNode {
		lowerBound: number;
		upperBound: number;
		x: number;
		y: number;
		childA: TreeNode | null;
		childB: TreeNode | null;
		childC: TreeNode | null;
		childD: TreeNode | null;
		constructor(data: number[][], x: number, y: number, dx: number, dy: number);
		/**
		 *  Retrieve a list of cells within a particular range of values by
		 *  recursivly traversing the quad tree to it's leaves.
		 *
		 *  @param  subsumed  If 'true' include all cells that are completely
		 *                    subsumed within the specified range. Otherwise,
		 *                    return only cells where at least one corner is
		 *                    outside the specified range.
		 *
		 *  @return   An array of objects 'o' where each object has exactly two
		 *            properties: 'o.x' and 'o.y' denoting the left-bottom corner
		 *            of the corresponding cell.
		 */
		cellsInBand(lowerBound: number, upperBound: number, subsumed: boolean | undefined): Cell[];
		cellsBelowThreshold(threshold: number, subsumed: boolean | undefined): Cell[];
	}
	declare class QuadTree {
		data: number[][];
		root: TreeNode;
		constructor(data: number[][]);
	}

	declare function isoLines(
		input: number[][] | QuadTree,
		thresholds: number[],
		options?: Options,
	): Ring[][];

	declare function isoBands(
		input: number[][] | QuadTree,
		thresholds: number[],
		bandwidths: number[],
		options?: Options,
	): Ring[][];

	export { QuadTree, TreeNode, isoBands, isoLines as isoContours, isoLines, QuadTree as quadTree };
}
