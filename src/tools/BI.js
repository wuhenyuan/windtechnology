import { MiniSignal } from 'mini-signals';
import { Pane, TabPageApi } from 'tweakpane';
import { withDispose } from './dispose';
import { openPopupWithIframe } from '@src/../dev/debugBiEvent';

export class BI {
	static _event = new MiniSignal();
	static SetStatus(id, state) {
		window.emitter.emit('post-outside-message', {
			type: 'frontopDynamic',
			data: [
				{
					id: id,
					info: {
						status: state,
					},
				},
			],
		});
	}

	static SetVisible(id, visible) {
		window.emitter.emit('post-outside-message', {
			type: 'frontopAssembly',
			data: {
				id,
				info: {
					display: visible,
				},
			},
		});
	}

	static emitEvent(id, event) {
		this._event.dispatch(id, event);
	}

	/**
	 * @template {Function} T
	 * @param {string} watchID
	 * @param {T} callback
	 * @returns {T & { dispose: () => void }}
	 */
	static withBiEvent(watchID, callback) {
		let handler = this._event.add((id, event) => {
			if (id == watchID) {
				callback(event);
			}
		});
		callback.dispose = () => {
			this._event.detach(handler);
		};
		return callback;
	}
}

const defaultEventList = [
	{ name: '装备监控', index: '1408868', data: '{     "label": "装备监控",     "value": 1 }' },
	{ name: '风况分析', index: '1408868', data: '{     "label": "风况分析",     "value": 2 }' },
	{ name: '风场孪生', index: '1408868', data: '{     "label": "风场孪生",     "value": 2 }' },
	{ name: '低空经济', index: '1408868', data: '{     "label": "低空经济",     "value": 2 }' },
];

export class BiMock {
	eventList = [];

	/**
	 * @param {Pane} pane
	 */
	attachPane(pane) {
		const params = {
			name: '事件名称',
			index: '1468362',
			data: '{}',
			update: true,
			excute: false,
		};
		const biMockPane = pane.addFolder({
			title: 'BiMock',
		});
		biMockPane.addButton({ title: '打开Bi事件调试' }).on('click', () => {
			const url = 'http://10.0.3.216:8088/fteBI/view/20430?version=1&type=0&status=0';
			const h = openPopupWithIframe(url, {
				width: 1000,
				height: 700,
				onMessage: (ev) => {
					// ev.originalOrigin 是 iframe 的真实 origin
					// ev.data 是 iframe 发来的数据
					if (ev.originalOrigin === 'http://10.0.3.216:8088') {
						console.log('可信来源消息:', ev.data);
						if (params.update) {
							params.name = '事件名-' + Math.random().toString(36).substring(2, 6);

							params.index = ev.data.index;
							params.data = JSON.stringify(ev.data.data, null, 1);

							biMockPane.refresh();
						}
						if (params.excute) {
							this.mockEmit(Number(params.index), JSON.parse(params.data));
						}
					} else {
						console.log('来自其他来源（或 null）的消息：', ev.originalOrigin, ev.data);
					}
				},
			});
		});

		const editor = biMockPane.addFolder({
			title: '事件编辑器',
		});

		const eventList = biMockPane.addFolder({
			title: '事件列表',
		});
		this.dispose.add(biMockPane);

		editor.addButton({ title: '读取粘贴板' }).on('click', () => {
			navigator.clipboard.readText().then((text) => {
				try {
					let res = JSON.parse(text);
					params.index = res.index;
					params.data = JSON.stringify(res.data, null, 1) ?? '{}';

					biMockPane.refresh();
				} catch (error) {
					console.error(error);
				}
			});
		});

		editor.addBinding(params, 'name');
		editor.addBinding(params, 'index');
		editor.addBinding(params, 'data', { multiline: true, rows: 5, readonly: true });

		editor.addBinding(params, 'update');
		editor.addBinding(params, 'excute');

		editor.addButton({ title: '执行' }).on('click', () => {
			try {
				this.mockEmit(Number(params.index), JSON.parse(params.data));
			} catch (error) {
				console.error(error);
			}
		});

		editor.addButton({ title: '添加事件' }).on('click', () => {
			this.eventList.push({
				name: params.name,
				index: params.index,
				data: params.data,
			});
			this.updateEventList(eventList);
			this.saveEventList();
		});

		editor.addButton({ title: '删除事件' }).on('click', () => {
			this.eventList = this.eventList.filter((e) => e.name != params.name);
			this.updateEventList(eventList);
			this.saveEventList();
		});

		this.loadEventList();
		this.updateEventList(eventList);
	}

	/**
	 * @param {TabPageApi} page
	 */
	updateEventList(page) {
		page.children.forEach((e) => e.dispose());

		this.eventList.forEach((e) => {
			page.addButton({ title: e.name }).on('click', () => {
				this.mockEmit(Number(e.index), JSON.parse(e.data));
			});
		});
	}

	saveEventList() {
		localStorage.setItem('biEventList', JSON.stringify(this.eventList));
	}

	loadEventList() {
		this.eventList = JSON.parse(localStorage.getItem('biEventList') || "[]");
		if (this.eventList.length == 0) {
			this.eventList.push(...defaultEventList);
		}
	}

	attachBiEvent() {
		window.emitter.on('post-inside-message', (message) => {
			BI.emitEvent(message.index, message.data);
		});
	}

	mockEmit(index, data) {
		window.emitter.emit('post-inside-message', {
			index,
			data,
		});
	}

	dispose = withDispose(() => {});
}

export const biMock = new BiMock();

function openIframeModal(url, options = {}) {
	const opt = Object.assign(
		{
			width: 1000,
			height: 700,
			allowAllOrigins: false,
			allowNullOrigin: true,
			showCloseButton: true,
			closeOnEsc: true,
			onMessage: (ev) => console.log('[iframe message]', ev.origin, ev.data),
			onClose: null,
		},
		options,
	);

	// 计算 target origin（用于安全过滤），如果 allowAllOrigins 为 true 则为 '*'
	let targetOrigin = '*';
	try {
		targetOrigin = opt.allowAllOrigins ? '*' : new URL(url).origin;
	} catch (e) {
		// 如果 url 无法解析则退回到通配符（谨慎）
		targetOrigin = '*';
	}

	// 唯一 id 避免冲突
	const id = 'iframe-modal-' + Math.random().toString(36).slice(2, 9);

	// 创建 overlay
	const overlay = document.createElement('div');
	overlay.id = id;
	overlay.style.position = 'fixed';
	overlay.style.inset = '0';
	overlay.style.display = 'flex';
	overlay.style.alignItems = 'center';
	overlay.style.justifyContent = 'center';
	overlay.style.background = 'rgba(0,0,0,0.45)';
	overlay.style.zIndex = 2147483647; // 最大化 z-index，确保在最上层
	overlay.style.backdropFilter = 'blur(2px)';

	// wrapper 容器
	const wrap = document.createElement('div');
	wrap.style.position = 'relative';
	wrap.style.width = typeof opt.width === 'number' ? opt.width + 'px' : String(opt.width);
	wrap.style.height = typeof opt.height === 'number' ? opt.height + 'px' : String(opt.height);
	wrap.style.background = '#fff';
	wrap.style.borderRadius = '8px';
	wrap.style.overflow = 'hidden';
	wrap.style.boxShadow = '0 10px 40px rgba(0,0,0,0.35)';
	wrap.style.display = 'flex';
	wrap.style.flexDirection = 'column';

	// control bar（可放关闭按钮）
	const control = document.createElement('div');
	control.style.flex = '0 0 36px';
	control.style.display = 'flex';
	control.style.alignItems = 'center';
	control.style.justifyContent = 'flex-end';
	control.style.padding = '6px';
	control.style.background = 'transparent';

	// 关闭按钮
	const closeBtn = document.createElement('button');
	closeBtn.innerText = '✕';
	closeBtn.title = '关闭';
	closeBtn.style.border = 'none';
	closeBtn.style.background = 'transparent';
	closeBtn.style.fontSize = '16px';
	closeBtn.style.cursor = 'pointer';
	closeBtn.style.padding = '6px 10px';
	closeBtn.style.lineHeight = '1';
	closeBtn.style.borderRadius = '6px';
	closeBtn.onmouseenter = () => (closeBtn.style.background = 'rgba(0,0,0,0.06)');
	closeBtn.onmouseleave = () => (closeBtn.style.background = 'transparent');

	if (opt.showCloseButton) control.appendChild(closeBtn);

	// iframe
	const iframe = document.createElement('iframe');
	iframe.src = url;
	iframe.style.border = '0';
	iframe.style.width = '100%';
	iframe.style.flex = '1 1 auto';
	// 若目标页面需要某些功能可以在这里加 sandbox 属性（默认不加）
	// iframe.sandbox = 'allow-scripts allow-forms allow-same-origin';

	// assemble
	wrap.appendChild(control);
	wrap.appendChild(iframe);
	overlay.appendChild(wrap);

	// 按 ESC 关闭
	function onKeyDown(e) {
		if (e.key === 'Escape' && opt.closeOnEsc) {
			api.close();
		}
	}

	// message 事件处理（做 origin 过滤后调用用户回调）
	function onMessage(ev) {
		if (targetOrigin !== '*' && ev.origin !== targetOrigin) {
			// 如果允许 null origin（某些 sandbox/file），也接受
			if (!(opt.allowNullOrigin && ev.origin === 'null')) {
				return; // 忽略
			}
		}
		try {
			opt.onMessage(ev);
		} catch (err) {
			console.error('onMessage 回调抛错：', err);
		}
	}

	// open / close 实现
	let mounted = false;
	function open() {
		if (mounted) return;
		document.body.appendChild(overlay);
		window.addEventListener('message', onMessage, false);
		if (opt.closeOnEsc) window.addEventListener('keydown', onKeyDown, false);
		mounted = true;
	}

	function close() {
		if (!mounted) return;
		// 清理 iframe 以释放资源
		try {
			iframe.src = 'about:blank';
		} catch (e) {}
		window.removeEventListener('message', onMessage, false);
		if (opt.closeOnEsc) window.removeEventListener('keydown', onKeyDown, false);
		if (overlay.parentElement) overlay.parentElement.removeChild(overlay);
		mounted = false;
		if (typeof opt.onClose === 'function') {
			try {
				opt.onClose();
			} catch (e) {
				console.error(e);
			}
		}
	}

	// 点击 overlay 空白处也关闭（可按需注释）
	overlay.addEventListener('click', (ev) => {
		if (ev.target === overlay) api.close();
	});

	// 关闭按钮动作
	closeBtn.addEventListener('click', () => api.close());

	// 返回给调用者的 API
	const api = {
		open,
		close,
		iframe,
		overlay,
	};

	// 默认自动打开
	open();

	// 返回控制对象
	return api;
}
