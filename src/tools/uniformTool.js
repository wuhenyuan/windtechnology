/*******************
 * 允许在创建uniform的时候, 绑定一个函数, 函数返回一个值, 该值会作为uniform的值</br>
 *
 * 如果将值设置为任意值, 则该值会被忽略.
 *
 * 如果将值设置为undefined, 则绑定会恢复.
 *
 * 如果将值设置为新的函数, 则会重新绑定.
 *
 * @example
 * const material = new THREE.ShaderMaterial({
 *		uniforms: {
 *			uGridSize: bindValue(() => this.gridSize) // 当gridSize 更新的时候 uGridSize 会更新
 *		},
 *		...
 *	});
 *
 * @param {()=>any} fn */
export function bindUinform(fn) {
	return {
		_fn: fn,
		get value() {
			if (this._value ?? false) {
				return this._value;
			}
			return this._fn();
		},
		set value(v) {
			if (typeof v == 'function') {
				this._fn = v;
				this.value = undefined;
			} else {
				this._value = v;
			}
		},
	};
}

/*******************
 * @param {THREE.ColorRepresentation} color
 */
export function colorUniform(color) {
	const _color = new THREE.Color(color);

	return {
		get value() {
			return _color;
		},
		set value(v) {
			_color.set(v);
		},
	};
}

/*******************
 * @param {()=>any} fn
 */
export function bindColor(fn) {
	const _color = new THREE.Color();
	const bind = bindUinform(fn);

	_color.set(bind.value);

	let colorProxy = {
		get value() {
			_color.set(bind.value);
			return _color;
		},
		set value(v) {
			bind.value = v;
		},
	};

	return colorProxy;
}
