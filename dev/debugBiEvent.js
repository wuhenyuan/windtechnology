/**
 * openPopupWithIframe(url, options)
 *
 * 用法示例：
 *   const h = openPopupWithIframe("http://10.0.3.216:8088/...", { width:900, height:700 });
 *   // h.close() 关闭弹窗
 *
 * 说明：
 * - 在父窗口中调用，父窗口会接收来自子窗口转发的消息；
 * - 转发消息的格式：{ __forwardedFromIframe: true, originalOrigin: <iframe-origin>, data: <原始数据> }
 */
export function openPopupWithIframe(url, options = {}) {
	const opt = Object.assign(
		{
			width: 1000,
			height: 700,
			left: 120,
			top: 80,
			name: '_blank',
			features: '', // 额外 window.open 特性字符串（可选）
			onMessage: (msgEvent) => {
				// 默认打印（msgEvent 包含 originalOrigin & data）
				console.log('[父窗口] 收到来自 iframe 转发：', msgEvent);
			},
		},
		options,
	);

	const features =
		opt.features ||
		`width=${opt.width},height=${opt.height},left=${opt.left},top=${opt.top},resizable=yes,scrollbars=yes`;
	const child = window.open('', opt.name, features);
	if (!child) {
		console.error('弹窗被拦截或打开失败，请允许弹窗后重试');
		return null;
	}

	// 父窗口监听：只处理我们转发过来的标志格式
	function parentMessageHandler(ev) {
		if (!ev.data || !ev.data.__forwardedFromIframe) return;
		// ev.data.originalOrigin 是 iframe 原始 origin（例如 "http://10.0.3.216:8088"）
		// ev.data.data 是 iframe 发的真实数据
		try {
			opt.onMessage({
				originalOrigin: ev.data.originalOrigin,
				data: ev.data.data,
				rawEvent: ev,
			});
		} catch (err) {
			console.error('onMessage 回调抛错：', err);
		}
	}
	window.addEventListener('message', parentMessageHandler, false);

	// child 窗口的 HTML（内联脚本负责：插入 iframe、监听 iframe postMessage、转发到 opener、提供关闭按钮）
	const childHTML = `
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>嵌入窗口</title>
<script src="https://unpkg.com/vconsole@latest/dist/vconsole.min.js"></script>
<script>
  var vConsole = new window.VConsole();
</script>
<style>
  html,body{height:100%;margin:0;font-family:Arial}
  .bar{height:40px;display:flex;align-items:center;justify-content:flex-end;padding:6px 10px;background:#f4f4f4;border-bottom:1px solid #e6e6e6}
  button{padding:6px 10px;border-radius:4px;border:1px solid #ccc;background:#fff;cursor:pointer}
  .wrap{height:calc(100% - 40px);}
  iframe{width:100%;height:100%;border:0;display:block}
</style>

</head>
<body>

  <div class="wrap">
    <iframe id="innerIframe" src="${url}"></iframe>
  </div>

  <script>
    (function() {
      const iframe = document.getElementById('innerIframe');
      const btnClose = document.getElementById('btnClose');

      // 当 iframe 发 message 到本窗口（child），将其原样转发给 opener（父窗口），并携带原始 origin
      window.addEventListener('message', function(e){
        try {
          // 仅在 opener 存在时转发
          if (window.opener && !window.opener.closed) {
            console.log(e.data);
            window.opener.postMessage({
              __forwardedFromIframe: true,
              originalOrigin: e.origin,
              data: e.data
            }, '*');
          }
        } catch(err){
          // 忽略转发错误（例如父窗口已关闭）
          console.warn('转发到父窗口失败', err);
        }
      }, false);

      // 关闭按钮
      btnClose.addEventListener('click', function(){
        try { window.close(); } catch(e){}
      });

      // 防止 iframe 未加载就没有消息：没有额外动作，iframe 的 postMessage 在加载完成后就能工作
      // 可选：在 iframe load 后做一些提示/心跳
      iframe.addEventListener('load', function(){
        // 可以用来检测是否加载成功
        try {
          // 向 iframe 发送一个探测消息（仅用于调试）
          // iframe.contentWindow.postMessage({__probe:true}, '*');
        } catch(e) {}
      });
    })();
  </script>
</body>
</html>`.trim();

	// 把 HTML 写入 child 窗口
	try {
		child.document.open();
		child.document.write(childHTML);
		child.document.close();
	} catch (err) {
		console.error('写入子窗口失败（可能跨域或浏览器限制）：', err);
		window.removeEventListener('message', parentMessageHandler, false);
		try {
			child.close();
		} catch (e) {}
		return null;
	}

	// 返回控制句柄，使用方负责调用 close/cleanup
	const api = {
		childWindow: child,
		close: () => {
			try {
				child.close();
			} catch (e) {}
			window.removeEventListener('message', parentMessageHandler, false);
		},
	};
	return api;
}
