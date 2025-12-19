/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-06-05 15:25:37
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-10-17 17:55:50
 * @FilePath: \windtechnology\src\utils\http.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
// request.js
import axios from 'axios';
const baseURL = import.meta.env.VITE_API_URL || '/windtec';
// 本地mock 通过 apifox 代理
// const baseURL = 'http://127.0.0.1:4523/m1/6492261-6192445-default';
// 创建实例
const service = axios.create({
	baseURL, // 可替换为你的接口地址
	timeout: 10000, // 请求超时时间（毫秒）
});

// 请求拦截器
service.interceptors.request.use(
	(config) => {
		// 设置 token（如果需要）
		const token = localStorage.getItem('feng_feng_feng_token');
		if (token) {
		  config.headers.Authorization = `Bearer ${token}`;
		}

		return config;
	},
	(error) => {
		return Promise.reject(error);
	},
);

// 响应拦截器
service.interceptors.response.use(
	(response) => {
		// 可在这里统一处理返回的结果结构
		const res = response.data;
		if (res.code === 200) {
			return res; // 成功时返回 data 字段
		} else {
			console.error(`错误码:${res.code}`, res.message || res || '请求失败');
			return Promise.reject(res);
		}
	},
	(error) => {
		console.error('请求错误：', error.message);
		return Promise.reject(error);
	},
);

export function get(url, params = {}) {
	return new Promise((resolve, reject) => {
		service
			.get(`${url}`, {
				...params,
			})
			.then((res) => {
				resolve(res);
			})
			.catch((err) => {
				reject(err.data);
			});
	});
}

export function retryGet(url, params = {}, retries = 3, retryDelay = 1000) {
	return new Promise(async (resolve, reject) => {
		let lastError;

		for (let attempt = 0; attempt <= retries; attempt++) {
			try {
				const res = await service.get(url, { ...params });
				return resolve(res);
			} catch (err) {
				lastError = err;

				// 如果不是最后一次尝试，则等待后重试
				if (attempt < retries) {
					await new Promise((res) => setTimeout(res, retryDelay));
				}
			}
		}

		// 最终失败
		reject(lastError?.response?.data || lastError);
	});
}

/**
 * post方法，对应post请求
 * @param {String} url [请求的url地址]
 * @param {Object} params [请求时携带的参数]
 * @param {Object} headers [请求头]
 */
export function post(url, params, headers) {
	return new Promise((resolve, reject) => {
		service
			.post(`${url}`, params, headers)
			.then((res) => {
				resolve(res.data || res);
			})
			.catch((err) => {
				reject(err.data || err.Data);
				console.error(err);
			});
	});
}
// 可导出更多方法，如 put/delete 等
export default service;
