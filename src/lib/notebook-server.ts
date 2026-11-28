import { createClient } from "@/lib/supabase/server";
export const notebookResponse = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
export const notebookFailure = (status: number) => notebookResponse({ error: status === 401 ? "请先登录。" : status === 400 ? "题目格式无效或题图过大，请减少图片后重试（总大小不超过 4 MiB）。" : status === 403 ? "请求来源不正确。" : "云端题目操作失败，请检查数据库迁移与网络。" }, status);
export async function notebookAccount() {
 const db = await createClient(); if (!db) return null;
 const { data: { user }, error } = await db.auth.getUser();
 return !user || error ? null : { db, user };
}
