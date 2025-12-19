/**
 * 存储目标对象到其标签 Set 的映射。
 * 这是系统的核心，利用 WeakMap 自动处理内存回收，避免泄漏。
 * @type {WeakMap<THREE.Object3D, Set<string>>}
 */
const objectTags = new WeakMap();

/**
 * 获取一个对象的场景根节点。
 * @param {THREE.Object3D} target
 * @returns {THREE.Object3D}
 */
function getRoot(target) {
	let current = target;
	while (current.parent) {
		current = current.parent;
	}
	return current;
}

/**
 * 一个安全、高效且易于使用的标签系统，用于管理 THREE.Object3D 对象。
 *
 * 它是一个纯静态类，所有操作都通过 `Tags.method(target, ...)` 的形式调用。
 *
 * 特点:
 * - **内存安全**: 无需手动清理，当对象被垃圾回收时，其标签信息会自动清除。
 * - **双 API 设计**:
 *   - **简单 API**: `Tags.findAll(scene, 'enemy')`，易于使用，适用于单次或不频繁的查询。
 *   - **高性能 API**: `Tags.findAllBatched(scene, ['player', 'enemy', 'bullet'])`，
 *     在单次场景遍历中完成所有查找，是游戏循环等性能敏感场景下的最佳选择。
 */
export class Tags {
	/**
	 * 私有构造函数，防止此类被实例化。
	 * @private
	 */
	constructor() {
		throw new Error('Tags is a static class and cannot be instantiated.');
	}

	// --- 核心数据操作 API ---

	/**
	 * 向目标对象添加一个或多个标签。
	 * @param {THREE.Object3D} target 目标对象
	 * @param {...string} tagArg 要添加的标签
	 */
	static add(target, ...tagArg) {
		let tags = objectTags.get(target);
		if (!tags) {
			tags = new Set();
			objectTags.set(target, tags);
		}
		for (const tag of tagArg) {
			tags.add(tag);
		}
	}

	/**
	 * 从目标对象中删除一个标签。
	 * @param {THREE.Object3D} target 目标对象
	 * @param {string} tag 要删除的标签
	 */
	static delete(target, tag) {
		const tags = objectTags.get(target);
		if (tags) {
			tags.delete(tag);
		}
	}

	/**
	 * 检查目标对象是否拥有某个标签。
	 * @param {THREE.Object3D} target 目标对象
	 * @param {string} tag 要检查的标签
	 * @returns {boolean}
	 */
	static has(target, tag) {
		const tags = objectTags.get(target);
		return tags ? tags.has(tag) : false;
	}

	/**
	 * 将目标对象的标签列表完全替换为新的列表。
	 * @param {THREE.Object3D} target 目标对象
	 * @param {string[]} tagList 新的标签列表
	 */
	static set(target, tagList) {
		// 先获取或创建一个 Set，然后清空并添加新标签
		let tags = objectTags.get(target);
		if (!tags) {
			tags = new Set();
			objectTags.set(target, tags);
		}
		tags.clear();
		if (tagList && tagList.length > 0) {
			for (const tag of tagList) {
				tags.add(tag);
			}
		}
	}

	/**
	 * 清空目标对象的所有标签。
	 * @param {THREE.Object3D} target 目标对象
	 */
	static clear(target) {
		const tags = objectTags.get(target);
		if (tags) {
			tags.clear();
		}
	}

	// --- 简单查找 API (易于使用) ---

	/**
	 * 从指定上下文的子节点中查找所有带指定标签的对象。
	 * 注意：每次调用都会遍历一次子树，性能敏感场景请使用 `findAllBatched`。
	 * @param {THREE.Object3D} context 查找的上下文（根节点）
	 * @param {string} tag 要查找的标签
	 * @returns {THREE.Object3D[]}
	 */
	static findAll(context, tag) {
		const result = [];
		context.traverse((object) => {
			if (Tags.has(object, tag)) {
				result.push(object);
			}
		});
		return result;
	}

	/**
	 * 从指定上下文的子节点中查找第一个带指定标签的对象。
	 * 注意：性能敏感场景请使用 `findFirstBatched`。
	 * @param {THREE.Object3D} context 查找的上下文（根节点）
	 * @param {string} tag 要查找的标签
	 * @returns {THREE.Object3D | undefined}
	 */
	static findFirst(context, tag) {
		let result = undefined;
		context.traverse((object) => {
			if (result) return; // 找到后快速跳过后续检查
			if (Tags.has(object, tag)) {
				result = object;
			}
		});
		return result;
	}

	/**
	 * 从对象所在的根场景开始，查找所有带指定标签的对象。
	 * @param {THREE.Object3D} context 查找的上下文（任意节点）
	 * @param {string} tag 要查找的标签
	 * @returns {THREE.Object3D[]}
	 */
	static findAllByRoot(context, tag) {
		return Tags.findAll(getRoot(context), tag);
	}

	/**
	 * 从对象所在的根场景开始，查找第一个带指定标签的对象。
	 * @param {THREE.Object3D} context 查找的上下文（任意节点）
	 * @param {string} tag 要查找的标签
	 * @returns {THREE.Object3D | undefined}
	 */
	static findFirstByRoot(context, tag) {
		return Tags.findFirst(getRoot(context), tag);
	}

	// --- 高性能批处理 API ---

	/**
	 * [高性能] 一次性查找多个标签，只遍历场景一次。
	 * 返回一个对象，键是标签名，值是匹配的对象数组。
	 * @param {THREE.Object3D} context 查找的上下文
	 * @param {string[]} tagsToFind 要查找的标签数组
	 * @returns {Record<string, THREE.Object3D[]>}
	 * @example
	 * const { player, enemy } = Tags.findAllBatched(scene, ['player', 'enemy']);
	 * // player 是一个包含所有玩家对象的数组
	 * // enemy 是一个包含所有敌人对象的数组
	 */
	static findAllBatched(context, tagsToFind) {
		const results = {};
		const searchTagSet = new Set(tagsToFind);

		for (const tag of tagsToFind) {
			results[tag] = [];
		}

		context.traverse((object) => {
			const objectTagSet = objectTags.get(object);
			if (!objectTagSet || objectTagSet.size === 0) return;

			for (const tag of objectTagSet) {
				if (searchTagSet.has(tag)) {
					results[tag].push(object);
				}
			}
		});

		return results;
	}

	/**
	 * [高性能] 一次性查找多个标签，每个标签只找第一个匹配项，只遍历场景一次。
	 * @param {THREE.Object3D} context 查找的上下文
	 * @param {string[]} tagsToFind 要查找的标签数组
	 * @returns {Record<string, THREE.Object3D | undefined>}
	 * @example
	 * const { mainCamera, player } = Tags.findFirstBatched(scene, ['mainCamera', 'player']);
	 * // mainCamera 是找到的第一个相机对象，或 undefined
	 * // player 是找到的第一个玩家对象，或 undefined
	 */
	static findFirstBatched(context, tagsToFind) {
		const results = {};
		let foundCount = 0;
		const totalToFind = tagsToFind.length;

		context.traverse((object) => {
			if (foundCount === totalToFind) return;

			const objectTagSet = objectTags.get(object);
			if (!objectTagSet) return;

			for (const tag of tagsToFind) {
				if (!results[tag] && objectTagSet.has(tag)) {
					results[tag] = object;
					foundCount++;
				}
			}
		});

		// 确保所有请求的标签在结果中都有一个键，即使没找到
		for (const tag of tagsToFind) {
			if (!results[tag]) {
				results[tag] = undefined;
			}
		}
		return results;
	}

	// --- 便捷别名 ---

	/** 别名 for `findFirst` */
	static $ = Tags.findFirst;
	/** 别名 for `findAll` */
	static $$ = Tags.findAll;
}
