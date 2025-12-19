/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-05-29 15:07:34
 * @LastEditors: aoyaZY 3284002331@qq.com
 * @LastEditTime: 2025-08-19 11:04:34
 * @FilePath: \windtechnology\vite.config.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */

import glsl from 'vite-plugin-glsl';

export default {
	base: './',
	plugins: [glsl()],
	server: {
		proxy: {
		},
	},
	resolve: {
		alias: {
			'@src': '/src',
		},
	},
	build: {
		rollupOptions: {
			external: ['vue'],
			output: {
				globals: {
					vue: 'Vue',
				},
			},
		},
	},
};
