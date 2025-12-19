import htm from 'htm';
import { Fragment } from 'react/jsx-runtime';
import { Object3D } from 'three';

/**
 * 一个简单的工具函数，用于判断一个变量是否为 ES6 的 class。
 * @param {any} fn 待检查的变量。
 * @returns {boolean}
 */
const isClass = (fn) => {
	return typeof fn === 'function' && /^\s*class\s+/.test(fn.toString());
};

/**
 * 将 props 和 children 应用到一个给定的对象实例上。
 * 此函数封装了属性赋值（包括 ref 和拥有 .set 方法的特殊属性处理）
 * 和通过 .add 方法添加子节点的通用逻辑。
 * @param {object} instance 目标对象实例。
 * @param {object} props 从 JSX 传递的属性对象。
 * @param {Array<any>} children 子元素数组。
 * @returns {object} 修改后的实例。
 */
function applyPropsAndChildren(instance, props, children) {
	for (const key in props) {
		// 跳过 'args' 等特殊 prop，它们仅用于构造阶段，不应直接赋值到实例上。
		if (key === 'children' || key === 'args' || key === 'key') {
			continue;
		}

		// 处理 'ref' 属性，用于从外部获取对该实例的引用。
		if (key === 'ref') {
			if (typeof props.ref === 'object' && props.ref !== null) {
				props.ref.current = instance;
			} else if (typeof props.ref === 'function') {
				props.ref(instance);
			}
			continue;
		}

		const value = props[key];
		const targetProperty = instance[key];

		// 规则化赋值：若目标属性(如 position)有 .set 方法，则调用它。
		// 这可以避免直接写入只读属性，并能利用库的内置 API。
		if (targetProperty && typeof targetProperty.set === 'function') {
			Array.isArray(value) ? targetProperty.set(...value) : targetProperty.set(value);
		} else if (targetProperty && typeof targetProperty.copy === 'function') {
			targetProperty.copy(value);
		} else {
			instance[key] = value;
		}
	}

	// 将 children 数组扁平化，以支持在 JSX 中使用数组或条件渲染的写法。
	const flatChildren = children.flat(Infinity).filter(Boolean);
	if (typeof instance.add === 'function') {
		for (const child of flatChildren) {
			instance.add(child);
		}
	}

	return instance;
}

/**
 * JSX 运行时的核心函数，它将 JSX 语法转换为对象树。
 * 此函数可以处理三种类型的 `type` 参数：
 * 1. 已存在的对象实例：对其进行声明式的配置。
 * 2. 类 (Class)：实例化此类，并应用 props 和 children。
 * 3. 函数 (Function)：将其作为函数式组件执行。
 *
 * @param {object|Function|Class} type 来自 JSX 的标签类型。
 * @param {object | null} props 传递给元素的属性。
 * @param  {...any} children 嵌套的子元素。
 * @returns {object|any} 构建完成的对象实例或函数式组件的返回值。
 */
export function createElement(type, props, ...children): Object3D {
	const finalProps = props || {};

	// 路径 1: 如果 'type' 是一个已存在的对象实例。
	// 这允许对预先创建或加载的对象（如相机、已加载的模型）进行声明式的配置。
	if (typeof type === 'object' && type !== null) {
		return applyPropsAndChildren(type, finalProps, children);
	}

	// 路径 2: 如果 'type' 是一个类，则实例化它。
	// 'args' prop 会作为数组被传递给类的构造函数。
	else if (isClass(type)) {
		const constructorArgs = finalProps.args || [];
		if (!Array.isArray(constructorArgs)) {
			throw new Error(`The 'args' prop for <${type.name}> must be an array.`);
		}
		const instance = new type(...constructorArgs);
		return applyPropsAndChildren(instance, finalProps, children);
	}

	// 路径 3: 如果 'type' 是一个函数，则视其为函数式组件并执行。
	else if (typeof type === 'function') {
		return type({ ...finalProps, children });
	}

	console.warn('createElement received an unknown type:', type);
	return null;
}

export function ref<T extends new () => any>(t?: T) {
	return { current: null as null | InstanceType<T> };
}

const _threeHtm = htm.bind(createElement);

export const html = (str, ...args) => {
	let result = _threeHtm(str, ...args);
	if (Array.isArray(result)) {
		return result;
	}
	return [result];
};
