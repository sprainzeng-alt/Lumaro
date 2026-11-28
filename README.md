# Lumora · 高一数学学习系统 v0.2

## 第一次打开

双击项目根目录的 **打开学习系统.html** 即可开始。用 Edge 或 Chrome 打开，练习、草稿、错题和复习都能离线使用。为了继续读取记录，之后用同一浏览器打开同一路径。离线版与本机服务分别保存记录。

## 需要连接模型或账号时

在 Windows 安装 Node.js 24 后，解压整个项目，双击 `start-local.cmd`。首次启动会联网安装依赖。保留启动窗口，在浏览器打开窗口输出的 Local 地址，默认 http://127.0.0.1:3000 。在同一浏览器、同一地址使用，可继续上次的记录。

## 试学一轮

1. 在「学习档案」填写昵称、教材进度和每天可用时间，保存本机草稿。
2. 首页进入分段利润建模，写下自己的分段点，再选择答案。点提示后作对会单独记录。
3. 核对解析、标注错因并确认保存。在「学习分析」展开这次记录、做同类变式、导出 Markdown 或 JSON；生成复习建议后可以挑选任务，再确认计划。确认后新完成的对应练习会计入进度。
4. 在提问页可添加最多五张图片、调整顺序、框选裁剪、恢复整图，并保存草稿。自己核对题干后可确认归档，之后在分析页修改该题归因。拍照草稿、个人录入的题目和确认的练习计划当前保存在本浏览器。
5. 如需拍照识别、提示或 AI 检查步骤，在项目根目录的 .env.local 填写 TUTOR_ENDPOINT（完整 HTTPS Chat Completions 请求地址）、TUTOR_API_KEY、TUTOR_MODEL，再重启。识图需要支持图片的模型。发送时题干、步骤和所选图片会发往配置的服务。本机开发模式可直接调用；生产模式需要登录 Supabase，每账号每日最多 30 次请求。

## 当前资料

| 资料 | PDF 页数 | 有文本的页数 |
| --- | ---: | ---: |
| 数学 人教A版 必修第一册 | 270 | 268 |
| 2026高一真题分类汇编 | 96 | 96 |

项目包内有页码、章节和私有提取文本。教材 PDF 第 268、269 页无提取文字，公式待校对。教材和题集保存在项目内，供后续整理知识点和校对题目使用。

## 接通Supabase
1. 创建开发项目；使用项目URL和publishable key填入.env.local，不要把数据库密码或service_role放入NEXT_PUBLIC变量。
2. 按文件名顺序执行 supabase/migrations 下尚未执行的 0001–0006 迁移。已运行的迁移无需重复执行。
3. Auth设置Site URL为本机地址并配置正式环境地址；注册邮箱验证按项目设置完成。
4. 重启开发服务，注册/验证邮箱/登录，保存档案，再退出重新登录检查保存结果。
5. 对两个测试账号执行真实隔离验收，尤其材料、图片、父子记录关联。PGlite测试不替代托管环境验收。
6. 录入私有资料：在.env.local设置SUPABASE_SERVICE_ROLE_KEY及CORPUS_OWNER_ID（Supabase中已注册用户的UUID）。
```powershell
node --env-file=.env.local scripts/import-corpus.mjs
```
脚本先验证owner存在，只将资料写入该用户；每30页一批，可重跑恢复，已有片段不覆盖。
导入完成后可以从.env.local移除管理密钥；Web运行不需要它。原PDF尚未上传Storage，Library原文链接需原文件所有者权限。


## 验证与后续迭代

运行 npm.cmd test（资料、档案、题目和复习规则）、npm.cmd run test:database（本地权限）、npm.cmd run catalog:check（页码覆盖）、npm.cmd run build（生产构建）。在开发服务启动后，另开终端运行 node scripts/test-http.mjs http://127.0.0.1:3000 和 node scripts/browser-smoke.mjs http://127.0.0.1:3000 。浏览器测试使用本机 Microsoft Edge。

docs/implementation-plan.md 包含完整设计与阶段计划，docs/progress.md 记录本版验收和下一步。

重新生成离线入口可运行 npm.cmd run build:offline，生成文件位于项目根目录，artifacts 内的原入口也会更新。


## 2026-11-28 前端更新

已加入手机底部导航、真实学习动态、错题筛选和修正、可确认复习计划、本机资料库及引用、公式渲染。PDF 当前只保存原件，不执行自动识别。

纯前端构建：`npm run build:frontend`。手机同 Wi-Fi 预览：`npm run preview:frontend`。只发布 `artifacts/frontend`，详细步骤见 `docs/frontend-deployment.md`。

## 练习中断后继续

本机专项练习会按专题自动保存当前答案、步骤和提示状态。刷新页面或切换专项后会恢复；工作台的“继续上次练习”可回到最近未完成的题目。核对后仍需点击“确认并保存记录”，才会计入学习分析和复习计划。

前端回归检查：`npm run test:frontend`。

## 后端连接

账号练习修正、复习计划、题目草稿、错题归档、私有资料与登录后的 AI 代理已接入代码。真实服务需配置 Supabase 和模型；步骤与验收边界见 [后端连接说明](docs/backend-deployment.md)。离线 HTML 仍只保存本机数据。
