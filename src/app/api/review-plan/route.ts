import { z } from "zod";
import { sameOrigin } from "@/lib/request-origin";
import { isPlanDate } from "@/lib/review-plan";
import { authenticatedClient, readSmallJson, ApiError, apiFailure } from "@/lib/server-request";

const schema = z.object({
  items: z.array(z.enum(["sets", "cases", "model"])).min(1).max(3).refine(a => new Set(a).size === a.length),
  scheduledFor: z.string().refine(isPlanDate),
  minutes: z.number().int().min(5).max(180),
}).strict();
export async function GET() {
  try {
    const { db, user } = await authenticatedClient();
    const [plan, profile] = await Promise.all([
      db.from("review_plans").select("started,items,scheduledFor,minutes").eq("user_id", user.id).maybeSingle(),
      db.from("profiles").select("daily_minutes").eq("user_id", user.id).maybeSingle(),
    ]);
    if (plan.error || profile.error) throw new ApiError(503, "复习计划读取失败，请检查迁移和网络。");
    return Response.json({ plan: plan.data, budget: profile.data?.daily_minutes ?? 15 }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return apiFailure(error); }
}
export async function PUT(req: Request) {
  try {
    if (!sameOrigin(req)) throw new ApiError(403, "不允许来自其他站点的修改请求。");
    const { db, user } = await authenticatedClient();
    const parsed = schema.safeParse(await readSmallJson(req));
    if (!parsed.success) throw new ApiError(400, "复习计划格式不正确。");
    const profile = await db.from("profiles").select("daily_minutes").eq("user_id", user.id).maybeSingle();
    if (profile.error) throw new ApiError(503, "无法核对学习时间预算。");
    const budget = profile.data?.daily_minutes ?? 15;
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (parsed.data.scheduledFor < today || parsed.data.minutes > budget || parsed.data.items.length * 5 > parsed.data.minutes)
      throw new ApiError(400, "请检查日期和个人学习时间预算。");
    const plan = { ...parsed.data, started: Date.now() };
    const { error } = await db.from("review_plans").upsert({ ...plan, user_id: user.id });
    if (error) throw new ApiError(503, "计划未确认保存，请重试。");
    return Response.json({ plan, budget });
  } catch (error) { return apiFailure(error); }
}
