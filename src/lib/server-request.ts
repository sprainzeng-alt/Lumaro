import { createClient } from "@/lib/supabase/server";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function apiFailure(error: unknown) {
  return Response.json({ error: error instanceof ApiError ? error.message : "服务暂时无法连接，请稍后重试。" },
    { status: error instanceof ApiError ? error.status : 503, headers: { "Cache-Control": "private, no-store" } });
}
export async function authenticatedClient() {
  const db = await createClient();
  if (!db) throw new ApiError(503, "云数据库尚未配置。");
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) throw new ApiError(401, "请先登录后继续。");
  return { db, user };
}
export async function readSmallJson(req: Request, limit = 16384): Promise<unknown> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    throw new ApiError(415, "请使用 JSON 格式提交。");
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(400, "请求内容为空。");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); throw new ApiError(413, "提交内容过大。"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)); }
  catch { throw new ApiError(400, "请求内容无法解析。"); }
}
