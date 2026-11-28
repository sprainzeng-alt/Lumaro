import type { Attempt, Topic } from "./practice";
export type ReviewPlanData = { started: number; items: Topic[]; scheduledFor?: string; minutes?: number };
export const reviewPlanKey = "zhizao-confirmed-plan-v1";
export function localDate(value = new Date()): string {
  return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`;
}
export function isPlanDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00");
  return Number.isFinite(date.getTime()) && localDate(date) === value;
}
export function parseReviewPlan(value: unknown): ReviewPlanData | null {
  if (!value || typeof value !== "object") return null;
  const plan=value as ReviewPlanData;
  if (!Number.isFinite(plan.started) || plan.started <= 0 || !Number.isFinite(new Date(plan.started).getTime()) ||
    !Array.isArray(plan.items) || !plan.items.length || plan.items.length > 3 || new Set(plan.items).size !== plan.items.length ||
    !plan.items.every(t => ["sets","cases","model"].includes(t)) ||
    (plan.scheduledFor !== undefined && !isPlanDate(plan.scheduledFor)) ||
    (plan.minutes !== undefined && (!Number.isInteger(plan.minutes) || plan.minutes < 5 || plan.minutes > 180 || plan.items.length * 5 > plan.minutes))) return null;
  return {started:plan.started,items:[...plan.items],...(plan.scheduledFor !== undefined ? {scheduledFor:plan.scheduledFor}:{}),...(plan.minutes !== undefined ? {minutes:plan.minutes}:{})};
}
export function isPlanTaskComplete(plan: ReviewPlanData, topic: Topic, rows: readonly (Attempt & {voided?: boolean})[]): boolean {
  const start = Math.max(plan.started, plan.scheduledFor ? new Date(plan.scheduledFor + "T00:00:00").getTime() : plan.started);
  return plan.items.includes(topic) && rows.some(row => !row.voided && row.topic === topic && row.time >= start);
}
export function validPlanDraft(items: Topic[], date: string, minutes: number, dailyBudget: number, now = new Date()): boolean {
  return isPlanDate(date) && date >= localDate(now) && Number.isInteger(dailyBudget) && dailyBudget >= 5 && dailyBudget <= 180 && minutes <= dailyBudget && parseReviewPlan({started:now.getTime(),items,scheduledFor:date,minutes}) !== null;
}
