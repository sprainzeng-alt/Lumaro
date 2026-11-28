import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/request-origin";
import { z } from "zod";
const schema = z
  .object({
    id: z.uuid(),
    topic: z.enum(["sets", "cases", "model"]),
    variant: z.number().int().min(0).max(999),
    selected: z.number().int().min(0).max(3),
    note: z.string().max(3000),
    cause: z.string().max(80),
    assisted: z.boolean(),
    time: z.number().int().positive(),
    due: z.number().int().positive(),
  })
  .refine((a) => a.due >= a.time);
function failure(status: number) {
  return Response.json(
    {
      error:
        status === 401
          ? "请先登录。"
          : "云端学习记录操作失败，请检查迁移与网络。",
    },
    { status },
  );
}
export async function GET() {
  const db = await createClient();
  if (!db) return failure(401);
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return failure(401);
  const records = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db
      .from("study_attempts")
      .select("id,topic,variant,selected,note,cause,assisted,time,due")
      .eq("user_id", user.id)
      .order("time", { ascending: false })
      .order("id")
      .range(offset, offset + 499);
    if (error) return failure(503);
    records.push(...data);
    if (data.length < 500) break;
  }
  return Response.json(records, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return failure(403);
  const db = await createClient();
  if (!db) return failure(401);
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return failure(401);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return failure(400);
  const { error } = await db
    .from("study_attempts")
    .upsert(
      { ...parsed.data, user_id: user.id },
      { onConflict: "user_id,id", ignoreDuplicates: true },
    );
  return error ? failure(503) : Response.json({ saved: true });
}
