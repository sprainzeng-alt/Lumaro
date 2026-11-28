# Lumora 后端连接与验收

## 当前实现

- Supabase 邮箱登录与学习档案（已有基础功能）。
- 账号专项作答：幂等保存、服务端生成时间与复习日期、归因修改、作废/恢复。
- 已确认复习计划：保存到账号，按个人时间预算校验，首页读取。
- 题目草稿与错题本：账号保存/读取、归档更新、归因修正与作废/恢复。
- 私有资料：原件上传和按需下载，元数据检索、归档/恢复、引用到账号题目草稿。
- AI 讲题代理：生产模式要求登录；数据库按每账号每 UTC 日原子限制 30 次。上游失败也计一次，数据库配额检查失败时不请求模型。无云配置时仅允许本机 development 模式。

离线 HTML 和静态发布版仍只使用本浏览器数据，不能运行这些服务端接口。浏览器本机旧记录不会自动上传，也不会在切换账号时被混入云端。

## 接通步骤

1. 在 Supabase 创建项目，将项目 URL 和 publishable key 填到根目录 .env.local：
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
2. 在 Supabase SQL 编辑器按文件名顺序执行 supabase/migrations 下尚未执行的迁移：
   - 0001_foundation.sql
   - 0002_study_attempts.sql
   - 0003_cloud_notebook.sql
   - 0004_tutor_usage.sql
   - 0005_review_plans.sql
   - 0006_cloud_materials.sql
   已执行成功的迁移不要重复运行。生产数据库升级前先备份。
3. 在 Supabase Auth 配置站点 URL 和允许跳转地址。注册、完成邮箱验证，然后登录。
4. 需要 AI 时，在 .env.local 填入 TUTOR_ENDPOINT（完整 HTTPS Chat Completions 请求地址）、TUTOR_MODEL、TUTOR_API_KEY。识图需要支持图片的模型。密钥只保留在服务器，前端代码不包含它。
5. 本机执行 npm run dev；或 npm run build 后执行 npm start。生产发布必须托管 Next.js 服务，不能只上传 HTML。
6. 注册两个测试账号，在相同应用地址分别验证：档案、练习修正、计划、草稿、错题、资料下载。B 账号不得看到 A 账号的数据。换设备登录同一账号确认可读取。
7. 用有已知答案的题目验证一次真实讲题和识图，再检查额度、延迟及错误提示。真实模型请求会使用供应商额度。

应用运行不需要 service_role。该密钥仅用于既有资料导入脚本，不要写入 NEXT_PUBLIC 变量。

## 文件与部署边界

- 资料原件上限 20 MB，保存在 library-private 私有桶；仅登录的文件所有者可以下载。
- 题目草稿/归档暂用数据库 JSON 保存最多五张题图的原始及裁剪内容，总计不超过 4 MiB。大图需减少或裁剪；保存失败会保留页面输入。
- 托管平台可能设置更小的请求体/运行时限制，需要与上述上传上限及 60 秒模型超时匹配。
- 草稿和确认计划每账号各保存当前一份；同账号并发修改采用最后一次成功保存。历史作答独立保留。
- PDF 原件可保存和下载，自动 OCR、页数提取及正文索引尚未实现。
- 多轮 AI 会话历史、服务端检索增强、完整本机数据迁移/备份仍待后续实现。

## 已有测试与未完成验收

npm test：领域规则、输入限制、模型代理故障及配额测试。
npm run test:backend：隔离 PGlite 数据库权限、模拟 Supabase 路由契约和模拟 API 的账号浏览器流程。
npm run test:frontend：离线闭环及浏览器回归。
npm run build：Next.js 生产构建。

这些测试不会请求真实模型或真实 Supabase。当前本机未填写服务配置，因此真实注册/登录、托管 Storage 上传、跨设备读取和实际 AI 回答尚未验证；不能把本地测试当作生产上线验收。
