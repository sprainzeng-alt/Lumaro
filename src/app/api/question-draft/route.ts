import { sameOrigin } from "@/lib/request-origin";
import { questionDraftSchema, readNotebookBody } from "@/lib/notebook-schema";
import { notebookAccount, notebookFailure, notebookResponse } from "@/lib/notebook-server";
async function get() {
 const account = await notebookAccount(); if (!account) return notebookFailure(401);
 const { data, error } = await account.db.from("question_drafts").select("payload").eq("user_id", account.user.id).maybeSingle();
 return error ? notebookFailure(503) : notebookResponse(data?.payload ?? null);
}
async function put(req: Request) {
 if (!sameOrigin(req)) return notebookFailure(403);
 const account = await notebookAccount(); if (!account) return notebookFailure(401);
 const parsed = questionDraftSchema.safeParse(await readNotebookBody(req).catch(() => null));
 if (!parsed.success) return notebookFailure(400);
 const { error } = await account.db.from("question_drafts").upsert({ user_id: account.user.id, payload: parsed.data }, { onConflict: "user_id" });
 return error ? notebookFailure(503) : notebookResponse({ saved: true });
}
async function removeDraft(req: Request) {
 if (!sameOrigin(req)) return notebookFailure(403);
 const account = await notebookAccount(); if (!account) return notebookFailure(401);
 const { error } = await account.db.from("question_drafts").delete().eq("user_id", account.user.id);
 return error ? notebookFailure(503) : notebookResponse({ saved: true });
}

export async function GET() { try { return await get(); } catch { return notebookFailure(503); } }

export async function PUT(req: Request) { try { return await put(req); } catch { return notebookFailure(503); } }

export async function DELETE(req: Request) { try { return await removeDraft(req); } catch { return notebookFailure(503); } }
