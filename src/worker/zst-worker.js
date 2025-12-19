// zst-worker.js
import * as fzstd from 'fzstd';

onmessage = (e) => {
	const input = new Uint8Array(e.data); // buffer 直接变成 Uint8Array
	const output = fzstd.decompress(input);
	postMessage(output, [output.buffer]); // 用 transferable 返回
};
