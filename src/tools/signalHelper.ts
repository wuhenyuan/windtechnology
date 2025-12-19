import { MiniSignal } from 'mini-signals';

/**
 * @param {import('mini-signals').MiniSignal} signal
 */
export function waitSignal(signal) {
	return new Promise<any>((resolve, reject) => {
		let handle = signal.add((firstArg, ...args) => {
			resolve(firstArg);
			signal.detach(handle);
		});
	});
}
