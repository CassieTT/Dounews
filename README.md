# DOUNEWS

AI、品牌、IP 设计与电商资讯静态站。2026-11-27 更新后共 187 篇资讯；保留部署包的 121 张本地图片，新增 3 张原创编辑 SVG 文字卡。

## 运行与检查

需要 Node.js 20 或更新版本，无 npm 依赖，无需安装。

```bash
npm run check
npm run build
python3 -m http.server 8080 --directory dist
```

打开 http://localhost:8080/ 。build 校验已准备好的静态产物，发布目录为 `dist/`。不要通过 file:// 打开。采用 hash 路由，无需服务端 rewrite。

## 每日协作

Codex 每天北京时间 09:00 搜集和核实资讯，更新源码并检查后提交到 main。Aime 监听 main 或定时拉取，固定到对应 commit SHA，检查通过后部署 dist，再返回域名访问链接和实际发布 SHA。检查失败保留上一版本。

详细操作见 [Aime 发布说明](docs/AIME_DEPLOY.md)。Aime 的触发器和域名需在 Aime 端配置；本仓库不会自行向 Aime 发消息。

## 内容和资源

文章在 dist/data.js，交互在 dist/app.js，组件在 dist/components.js，样式在 dist/style.css 和 dist/reading.css。新增数据遵循现有结构，保留历史文章和收藏 ID。更新脚本或数据时同步更新模块版本参数。

历史图片及部分视频、附件依赖飞书内网和登录权限；静态服务器不能代替访问者登录。121 张本地图片和字体随仓库部署。收藏保存在访问者浏览器 localStorage，不跨域或跨设备同步。
