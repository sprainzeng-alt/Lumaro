import { sameOrigin } from "@/lib/request-origin";
import { readNotebookBody, studyNoteSchema } from "@/lib/notebook-schema";
import { notebookAccount, notebookFailure, notebookResponse } from "@/lib/notebook-server";
async function get() {
 const account = await notebookAccount(); if (!account) return notebookFailure(401);
 const records = [];
 for (let offset = 0; ; offset += 50) {
  const { data, error } = await account.db.from("study_notebook").select("payload").eq("user_id", account.user.id).order("id").range(offset, offset + 49);
  if (error) return notebookFailure(503);
  records.push(...data.map(row => row.payload)); if (data.length < 50) break;
 }
 return notebookResponse(records.sort((a, b) => b.time - a.time));
}
async function put(req: Request) {
 if (!sameOrigin(req)) return notebookFailure(403);
 const account = await notebookAccount(); if (!account) return notebookFailure(401);
 const parsed = studyNoteSchema.safeParse(await readNotebookBody(req).catch(() => null));
 if (!parsed.success) return notebookFailure(400);
 const { error } = await account.db.from("study_notebook").upsert({ user_id: account.user.id, id: parsed.data.id, payload: parsed.data }, { onConflict: "user_id,id" });
 return error ? notebookFailure(503) : notebookResponse({ saved: true });
}

export async function GET() { try { return await get(); } catch { return notebookFailure(503); } }

export async function PUT(req: Request) { try { return await put(req); } catch { return notebookFailure(503); } }
