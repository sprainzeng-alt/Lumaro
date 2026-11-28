import type { StudyNote } from "./note-store";
import type { QuestionDraft } from "./question-storage";
async function call(path: string, method = "GET", body?: unknown) {
 const res = await fetch(path, { method, cache: "no-store", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
 const data = await res.json();
 if (!res.ok) throw Error(data.error || "云端保存失败，请重试。");
 return data;
}
export const cloudNotes = (): Promise<StudyNote[]> => call("/api/notebook");
export const saveCloudNote = (note: StudyNote): Promise<unknown> => call("/api/notebook", "PUT", note);
export const cloudDraft = (): Promise<QuestionDraft | null> => call("/api/question-draft");
export const saveCloudDraft = (draft: QuestionDraft | null): Promise<unknown> => call("/api/question-draft", draft ? "PUT" : "DELETE", draft || undefined);
