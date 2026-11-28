# Lumora 纯前端试用部署

此模式发布同一套前端、原创专项练习和本机存储功能。账号云同步、AI 识别与回答、PDF 自动解析未连接，不会展示模拟成功回复。已有服务端代码保留，不在此发布目录内。

## 构建与手机访问

1. 安装 Node.js 24，在项目目录执行 `npm ci`。
2. 执行 `npm run build:frontend`，得到 `artifacts/frontend/index.html`。
3. 本地试用：执行 `npm run preview:frontend`，手机和电脑连接同一 Wi-Fi，打开终端显示的地址。电脑需要保持运行。
4. 公网静态部署：仅上传 `artifacts/frontend` 目录到选定静态托管服务。首页使用 hash 路由，无需配置服务端路由重写。

发布地址保持不变时，本机记录可持续读取。换地址、浏览器、设备或清除网站数据会影响记录；资料原件应另行保存。当前不支持自动跨设备同步。

## GitHub Pages 准备

源码仓库：https://github.com/sprainzeng-alt/Lumaro 。源码已推送；尚未配置 Pages 发布或验证公开应用地址。

静态发布只应包含 `artifacts/frontend/index.html` 和 `.nojekyll`。不要上传 `.env.local`、`private-data`、项目根目录、依赖缓存或浏览器测试数据。

## 本轮验收命令

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run build:frontend`
- `npm run test:frontend`（离线完整流程、练习恢复及模拟延迟账号保存）
- `node scripts/frontend-smoke.mjs`（默认服务地址为 `http://127.0.0.1:3100`；可设置 `LUMORA_TEST_URL`）
- `node tests/tutor-browser.mjs`（使用显式测试响应，不是真实模型评测）

浏览器脚本使用独立无头 Edge 会话，覆盖 390px/1440px 布局、档案刷新恢复、真实练习证据、计划确认、归因修正与作废恢复、资料保存下载、引用草稿和覆盖取消。

## 尚待完善与验证

- 多轮讲题会话、更多教材和各学科进度、完整 Markdown 与数学排版联动。
- 资料的 PDF 页数解析、页数限制、正文检索及可追溯片段索引。
- 浏览器数据的完整备份恢复及永久清理闭环，目前作答/资料采用可恢复作废或归档。
- 配置静态托管并验证真实公开访问地址。
- 后端与真实模型、云账号隔离和跨设备同步按本轮用户要求暂不实施。
