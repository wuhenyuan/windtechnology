import { createTimer } from 'animejs'; // 确保你已经导入了animejs

/**
 * 创建一个倒计时的动画实例
 * @param {object} options - 配置对象
 * @param {number} options.from - 倒计时起始的数字 (例如 5)
 * @param {function(number): void} options.onUpdate - 每次更新时执行的回调函数，接收当前剩余秒数
 * @param {function(): void} [options.onComplete] - 倒计时完成时执行的回调函数 (可选)
 */
export function createCountdown({ from = 5, onUpdate = null, onComplete = null }) {
	let currentCount = from;

	if (onUpdate) {
		onUpdate(currentCount);
	}

	const timer = createTimer({
		duration: 1000,
		loop: from - 1, // 从 'from' 秒倒数到 0 需要 'from - 1' 次循环
		onLoop: () => {
			currentCount--;
			if (onUpdate) {
				onUpdate(currentCount);
			}
		},
		onComplete: () => {
			if (onComplete) {
				onComplete();
			}
		},
	});
	return timer;
}
