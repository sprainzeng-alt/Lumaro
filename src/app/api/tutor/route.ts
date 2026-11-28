import { sameOrigin } from "@/lib/request-origin";
import { z } from "zod";
import { mkdir, open } from "node:fs/promises";
import path from "node:path";
const schema = z.object({
  mode: z.enum(["识别题干", "提示", "检查步骤", "完整解析"]),
  question: z.string().max(10000),
  work: z.string().max(3000),
  scope: z.string().max(250),
  images: z
    .array(
      z
        .string()
        .max(1600000)
        .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/),
    )
    .max(5),
});
function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}
async function reserve() {
  const day = new Date().toISOString().slice(0, 10);
  const dir = path.join(process.cwd(), "private-data", "usage", day);
  await mkdir(dir, { recursive: true });
  for (let i = 0; i < 30; i++) {
    try {
      const file = await open(path.join(dir, String(i)), "wx");
      await file.close();
      return true;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    }
  }
  return false;
}
export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development" || !sameOrigin(req, true))
    return fail("此接口仅供本机学习使用。", 403);
  const key = process.env.TUTOR_API_KEY,
    model = process.env.TUTOR_MODEL,
    endpoint = process.env.TUTOR_ENDPOINT;
  if (!key || !model || !endpoint)
    return fail("尚未配置模型，可先使用专项练习。", 503);
  if (!endpoint.startsWith("https://"))
    return fail("请将服务端模型地址配置为 HTTPS。", 503);
  const length = Number(req.headers.get("content-length"));
  if (!length || length > 8500000)
    return fail("题图过大，请裁剪或减少图片。", 413);
  const payload = schema.safeParse(await req.json().catch(() => null));
  if (!payload.success) return fail("输入格式不正确。", 400);
  const { mode, question, work, scope, images } = payload.data;
  if (mode === "识别题干" ? !images.length : !question.trim())
    return fail("请补充题图或确认后的题干。", 400);
  if (!(await reserve())) return fail("今天的30次模型调用额度已用完。", 429);
  const rule =
    mode === "识别题干"
      ? "按图片顺序转写题干，保留公式和所有端点。无法辨认的地方标为【待确认】，不要解题。"
      : "用中文辅导中国高中数学。优先使用学生已学方法。模式为提示时只给下一步；检查步骤时指出第一处错误；完整解析给答案与关键推导。条件不足先指出，不猜题。";
  try {
    const result = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({
        model,
        max_tokens: 1800,
        messages: [
          { role: "system", content: rule },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  mode,
                  教材进度: scope,
                  题干: question,
                  我的步骤: work,
                }),
              },
              ...images.map((url) => ({
                type: "image_url",
                image_url: { url },
              })),
            ],
          },
        ],
      }),
    });
    if (!result.ok)
      return fail("模型调用失败，请检查模型名称、视觉能力和账号额度。", 502);
    const reply = (await result.json()).choices?.[0]?.message?.content;
    return typeof reply === "string" && reply.trim()
      ? Response.json({ reply })
      : fail("模型未返回有效文本，可以重试。", 502);
  } catch {
    return fail("模型连接中断或超时，题目仍保留在页面中。", 502);
  }
}
