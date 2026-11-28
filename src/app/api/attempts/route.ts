import { sameOrigin } from "@/lib/request-origin";
import { authenticatedClient, readSmallJson, ApiError, apiFailure } from "@/lib/server-request";
import { newAttemptSchema, correctAttemptSchema } from "@/lib/attempt-schema";
import { independent, schedule, exercise, type Attempt } from "@/lib/practice";

const fields = "id,topic,variant,selected,note,cause,assisted,time,due,voided,correctedAt";
export async function GET() {
  try {
    const { db, user } = await authenticatedClient();
    const records = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await db.from("study_attempts").select(fields).eq("user_id", user.id)
        .order("time", { ascending: false }).order("id").range(offset, offset + 499);
      if (error || !data) throw new ApiError(503, "学习记录读取失败，请检查迁移和网络。");
      records.push(...data);
      if (data.length < 500) break;
    }
    return Response.json(records, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiFailure(error); }
}
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req)) throw new ApiError(403, "不允许来自其他站点的保存请求。");
    const { db, user } = await authenticatedClient();
    const parsed = newAttemptSchema.safeParse(await readSmallJson(req));
    if (!parsed.success) throw new ApiError(400, "作答格式不正确。");
    const input = parsed.data;
    const existing = await db.from("study_attempts").select(fields).eq("user_id", user.id).eq("id", input.id).maybeSingle();
    if (existing.error) throw new ApiError(503, "无法核对已保存记录。");
    if (existing.data) return Response.json({ saved: true, attempt: existing.data });
    const past = await db.from("study_attempts").select(fields).eq("user_id", user.id).eq("topic", input.topic)
      .eq("voided", false).order("time", { ascending: false }).order("id").limit(4);
    if (past.error) throw new ApiError(503, "无法读取复习进度。");
    const history = (past.data ?? []) as Attempt[];
    const firstMiss = history.findIndex(a => !independent(a));
    const time = Date.now();
    const row = { ...input, user_id: user.id, time,
      due: schedule(time, input.selected === exercise(input.topic, input.variant).correct && !input.assisted,
        firstMiss < 0 ? history.length : firstMiss) };
    const { error } = await db.from("study_attempts").upsert(row, { onConflict: "user_id,id", ignoreDuplicates: true });
    if (error) throw new ApiError(503, "作答未确认保存，请重试。");
    const saved = await db.from("study_attempts").select(fields).eq("user_id", user.id).eq("id", input.id).single();
    if (saved.error) throw new ApiError(503, "保存结果未确认，请重试。");
    return Response.json({ saved: true, attempt: saved.data });
  } catch (error) { return apiFailure(error); }
}
export async function PATCH(req: Request) {
  try {
    if (!sameOrigin(req)) throw new ApiError(403, "不允许来自其他站点的修改请求。");
    const { db, user } = await authenticatedClient();
    const parsed = correctAttemptSchema.safeParse(await readSmallJson(req));
    if (!parsed.success) throw new ApiError(400, "归因修正格式不正确。");
    const { id, cause, voided } = parsed.data;
    const { data, error } = await db.from("study_attempts").update({ cause, voided, correctedAt: Date.now() })
      .eq("user_id", user.id).eq("id", id).select(fields).maybeSingle();
    if (error) throw new ApiError(503, "归因未确认保存，请重试。");
    if (!data) throw new ApiError(404, "找不到这条学习记录。");
    return Response.json({ saved: true, attempt: data });
  } catch (error) { return apiFailure(error); }
}
