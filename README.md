<!--
 * @Author: roy
 * @Date: 2025-08-22 15:55:18
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-11 10:50:15
 * @Description: 
 * @FilePath: \windtechnology\README.md
-->

# windTechnology

河北风场科技风

## Getting started

To make it easy for you to get started with GitLab, here's a list of recommended next steps.

Already a pro? Just edit this README.md and make it your own. Want to make it easy? [Use the template at the bottom](#editing-this-readme)!

## Add your files

- [ ] [Create](https://docs.gitlab.com/ee/user/project/repository/web_editor.html#create-a-file) or [upload](https://docs.gitlab.com/ee/user/project/repository/web_editor.html#upload-a-file) files
- [ ] [Add files using the command line](https://docs.gitlab.com/ee/gitlab-basics/add-file.html#add-a-file-using-the-command-line) or push an existing Git repository with the following command:

```
cd existing_repo
git remote add origin http://10.0.3.250:7001/Chris.C/windtechnology.git
git branch -M master
git push -uf origin master
```

## 替换BI

- 将view.js的/130108/building.ftg替换成/130108/building.geojson


## 完全版

- index.html 修改/public
- view.js 修改 10.6.22.1:8080和10.7.3.200:8080都替换成https://10.48.41.49:4400/windtec_dev
- .env.production,将地图服务http://10.48.41.49:4399替换成部署的https://10.48.41.49:4400/
- .env.production 修改请求地址 VITE_API_URL为windtec_dev

## 未质控版

- .env.production将http://10.48.41.49:4400 修改成 http://10.48.41.49:4401  VITE_API_URL修改为/windtec2
- view.js 修改 10.6.22.1:8080和10.7.3.200:8080都替换成10.48.41.49:9202


## 气象台版本

- style.css将气象台版本修改的css注释放出来
- main.js 将 qixiangtai(); 注释放出来
- .env.production将http://10.48.41.49:4400 修改成 http://10.48.41.49:4399  VITE_API_URL修改为/windtec
- view.js 修改 10.6.22.1:8080和10.7.3.200:8080都替换成10.48.41.49:9102

## 气象台推广版本

- style.css将气象台版本修改的css注释放出来
- main.js 将 qixiangtai(); 注释放出来
- .env.production将http://10.48.41.49:4400 修改成 http://10.48.36.58:4399  VITE_API_URL修改为/windtec
- view.js 修改 10.6.22.1:8080和10.7.3.200:8080都替换成10.48.36.58:9102
