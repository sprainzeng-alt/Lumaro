import { z } from "zod";
import { sameOrigin } from "./request-origin.ts";

const schema = z.object({
  mode: z.enum(["识别题干", "提示", "检查步骤", "完整解析"]),
  question: z.string().max(10000), work: z.string().max(3000), scope: z.string().max(250),
  images: z.array(z.string().max(1600000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)).max(5),
});
export type TutorDependencies = {
  development: boolean;
  cloud: boolean;
  config: { key?: string; model?: string; endpoint?: string };
  authenticate: () => Promise<boolean>;
  reserve: () => Promise<boolean>;
  fetch: typeof fetch;
};
const MAX_BODY = 8500000;
function fail(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}
async function readBody(req: Request) {
  const length = Number(req.headers.get("content-length"));
  if (length > MAX_BODY) throw new RangeError("body too large");
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) {
        await reader.cancel();
        throw new RangeError("body too large");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const buffer = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { buffer.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder().decode(buffer));
}
export async function handleTutor(req: Request, deps: TutorDependencies) {
  if ((!deps.cloud && !deps.development) || !sameOrigin(req, !deps.cloud))
    return fail("请求来源不受支持，请从学习页面重新提交。", 403);
  if (deps.cloud) {
    try { if (!(await deps.authenticate())) return fail("请先登录后再使用讲题。", 401); }
    catch { return fail("暂时无法验证登录，请稍后重试。", 503); }
  }
  const { key, model, endpoint } = deps.config;
  if (!key || !model || !endpoint) return fail("尚未配置模型，可先使用专项练习。", 503);
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.username || url.password) throw new Error();
  } catch { return fail("请将服务端模型地址配置为 HTTPS。", 503); }
  let body: unknown;
  try { body = await readBody(req); }
  catch (error) {
    return error instanceof RangeError ? fail("题图过大，请裁剪或减少图片。", 413) : fail("输入格式不正确。", 400);
  }
  const payload = schema.safeParse(body);
  if (!payload.success) return fail("输入格式不正确。", 400);
  const { mode, question, work, scope, images } = payload.data;
  if (mode === "识别题干" ? !images.length : !question.trim()) return fail("请补充题图或确认后的题干。", 400);
  try { if (!(await deps.reserve())) return fail("今天的30次模型调用额度已用完。", 429); }
  catch { return fail("暂时无法检查调用额度，请稍后重试。", 503); }
  const rule = mode === "识别题干"
    ? "按图片顺序转写题干，保留公式和所有端点。无法辨认的地方标为【待确认】，不要解题。"
    : "用中文辅导中国高中数学。优先使用学生已学方法。模式为提示时只给下一步；检查步骤时指出第一处错误；完整解析给答案与关键推导。条件不足先指出，不猜题。";
  try {
    const result = await deps.fetch(endpoint, {
      method: "POST", redirect: "error", cache: "no-store",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ model, max_tokens: 1800, messages: [
        { role: "system", content: rule },
        { role: "user", content: [{ type: "text", text: JSON.stringify({ mode, 教材进度: scope, 题干: question, 我的步骤: work }) },
          ...images.map(url => ({ type: "image_url", image_url: { url } }))] },
      ] }),
    });
    if (!result.ok) return fail("模型调用失败，请稍后重试或联系管理员检查模型配置与额度。", 502);
    const reply = (await result.json())?.choices?.[0]?.message?.content;
    return typeof reply === "string" && reply.trim()
      ? Response.json({ reply }, { headers: { "Cache-Control": "no-store" } })
      : fail("模型未返回有效文本，可以重试。", 502);
  } catch { return fail("模型连接中断或超时，题目仍保留在页面中。", 502); }
}
