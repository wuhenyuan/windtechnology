/**
 * @returns {MyDisposable}
 */
export function withDispose(callback) {
	const disposeList = [];
	let dispose = () => {
		callback();
		disposeList.forEach((item) => {
			item.dispose?.();
		});
	};

	dispose.add = (obj) => {
		disposeList.push(obj);
		return obj;
	};

	dispose.addFn = (fn) => {
		disposeList.push({
			dispose: fn,
		});
	};

	return dispose;
}
