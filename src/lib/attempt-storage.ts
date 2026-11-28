import type { Attempt } from "./practice";

export const attemptPrefix = "zhizao-attempt-v2:";
export type StoredAttempt = Attempt & { voided?: boolean; correctedAt?: number };
type Reader = Pick<Storage, "length" | "key" | "getItem">;
export function isAttempt(value: unknown): value is StoredAttempt {
  if (!value || typeof value !== "object") return false;
  const a = value as StoredAttempt;
  return typeof a.id === "string" && a.id.length > 0 &&
    ["sets", "cases", "model"].includes(a.topic) &&
    Number.isInteger(a.variant) && a.variant >= 0 && a.variant <= 999 &&
    Number.isInteger(a.selected) && a.selected >= 0 && a.selected <= 3 &&
    typeof a.note === "string" && typeof a.cause === "string" &&
    typeof a.assisted === "boolean" && Number.isFinite(a.time) && a.time > 0 &&
    Number.isFinite(a.due) && a.due > 0 &&
    (a.voided === undefined || typeof a.voided === "boolean");
}
export function readAllDeviceAttempts(storage: Reader = localStorage): StoredAttempt[] {
  const rows: StoredAttempt[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(attemptPrefix)) continue;
    const raw = storage.getItem(key);
    try {
      const row: unknown = JSON.parse(raw || "null");
      if (isAttempt(row) && key === attemptPrefix + row.id) rows.push(row);
    } catch { /* A damaged record must not hide valid evidence. */ }
  }
  return rows.sort((a, b) => b.time - a.time);
}
export function readDeviceAttempts(storage: Reader = localStorage): StoredAttempt[] {
  return readAllDeviceAttempts(storage).filter((row) => !row.voided);
}
export function writeDeviceAttempt(row: StoredAttempt) {
  if (!isAttempt(row)) throw new Error("记录格式不正确");
  localStorage.setItem(attemptPrefix + row.id, JSON.stringify(row));
  window.dispatchEvent(new Event("lumora:study-updated"));
}
