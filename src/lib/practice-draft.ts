import { isAttempt } from "./attempt-storage.ts";
import type { Topic } from "./practice";

export const practiceDraftPrefix = "lumora-practice-draft-v1:";
export type PracticeDraft = {
  id: string;
  topic: Topic;
  variant: number;
  selected: number | null;
  note: string;
  hint: boolean;
  checked: boolean;
  cause: string;
  updatedAt: number;
};
export function parsePracticeDraft(value: unknown): PracticeDraft | null {
  if (!value || typeof value !== "object") return null;
  const d = value as PracticeDraft;
  if (typeof d.id !== "string" || !d.id || !["sets", "cases", "model"].includes(d.topic) ||
    !Number.isInteger(d.variant) || d.variant < 0 || d.variant > 999 ||
    !(d.selected === null || (Number.isInteger(d.selected) && d.selected >= 0 && d.selected <= 3)) ||
    typeof d.note !== "string" || d.note.length > 3000 || typeof d.cause !== "string" || d.cause.length > 180 ||
    typeof d.hint !== "boolean" || typeof d.checked !== "boolean" ||
    (d.checked && d.selected === null) || !Number.isFinite(d.updatedAt) || d.updatedAt <= 0) return null;
  return d;
}
export function readPracticeDraft(topic: Topic, storage: Pick<Storage, "getItem"> = localStorage): PracticeDraft | null {
  const raw = storage.getItem(practiceDraftPrefix + topic);
  if (!raw) return null;
  let draft: PracticeDraft | null;
  try { draft = parsePracticeDraft(JSON.parse(raw)); } catch { return null; }
  // A saved attempt wins if the browser closed before its draft was removed.
  if (draft?.topic !== topic) return null;
  const completed = storage.getItem("zhizao-attempt-v2:" + draft.id);
  try {
    const row: unknown = JSON.parse(completed || "null");
    if (isAttempt(row) && row.id === draft.id) return null;
  } catch { /* A damaged completed record must not hide a recoverable draft. */ }
  return draft;
}
