"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock3, BookOpenCheck } from "lucide-react";
import { topics, type Attempt, type Topic } from "@/lib/practice";
import { readDeviceAttempts } from "@/lib/attempt-storage";
import { readPracticeDraft, type PracticeDraft } from "@/lib/practice-draft";
import { readDraft } from "@/lib/question-storage";
import { parseReviewPlan, isPlanTaskComplete, type ReviewPlanData } from "@/lib/review-plan";

type Plan = ReviewPlanData;

export function HomeActivity({ local }: { local: boolean }) {
  const [rows, setRows] = useState<Attempt[]>([]);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [draft, setDraft] = useState("");
  const [practiceDraft, setPracticeDraft] = useState<PracticeDraft | null>(null);
  const [status, setStatus] = useState("正在读取学习记录…");
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (!local) {
        try {
          const [attemptResponse, planResponse, draftResponse] = await Promise.all([
            fetch("/api/attempts"), fetch("/api/review-plan"), fetch("/api/question-draft"),
          ]);
          if (!attemptResponse.ok || !planResponse.ok || !draftResponse.ok) {
            if ([attemptResponse.status, planResponse.status, draftResponse.status].includes(401)) throw new Error("登录后可查看账号学习动态。");
            throw new Error("云端学习动态暂时无法读取，请稍后刷新。");
          }
          const [attempts, savedPlan, savedDraft] = await Promise.all([attemptResponse.json(), planResponse.json(), draftResponse.json()]);
          if (!active) return;
          setRows(attempts.filter((a: Attempt & {voided?: boolean}) => !a.voided));
          setPlan(parseReviewPlan(savedPlan.plan));
          setDraft(savedDraft?.question?.trim() || (savedDraft?.photos?.length ? "尚未完成的题图草稿" : ""));
          setStatus("");
        } catch (error) { if (active) setStatus(error instanceof Error ? error.message : "云端学习动态暂时无法读取。"); }
        return;
      }
      try {
        const attempts = readDeviceAttempts();
        if (!active) return;
        setRows(attempts);
        setPracticeDraft((Object.keys(topics) as Topic[]).map(t => readPracticeDraft(t))
          .filter((d): d is PracticeDraft => !!d).sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null);
        const raw = localStorage.getItem("zhizao-confirmed-plan-v1");
        const value = raw ? JSON.parse(raw) : null;
        setPlan(parseReviewPlan(value));
        setStatus("");
      } catch {
        if (active) setStatus("部分本机记录读取失败，请前往错题与复习检查。");
      }
      try {
        const saved = await readDraft("question");
        if (active) setDraft(saved?.question.trim() || (saved?.photos.length ? "尚未完成的题图草稿" : ""));
      } catch {
        if (active) setStatus("题图草稿暂时无法读取，已保存的练习记录仍可查看。");
      }
    }
    void refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("lumora:study-updated", refresh);
    return () => { active = false; window.removeEventListener("storage", refresh); window.removeEventListener("lumora:study-updated", refresh); };
  }, [local]);
  const latest = Object.keys(topics).map(t => rows.find(row => row.topic === t)).filter((row): row is Attempt => !!row);
  const due = latest.filter(row => row.due <= Date.now());
  const unfinished = plan?.items.filter(t => !isPlanTaskComplete(plan, t, rows)) ?? [];
  return <section className="home-activity" aria-label="我的学习动态">
    <div className="section-heading"><h2>接着上次，向前一步</h2><Link href="/analysis">全部记录 <ArrowRight size={15} /></Link></div>
    {status && <p role="status">{status}</p>}
    <div className="activity-grid">
      <article className="activity-card">
        <Clock3 size={21} aria-hidden="true" /><h3>继续学习</h3>
        {practiceDraft ? <><p>未完成：{topics[practiceDraft.topic]}</p><Link href={"/practice?topic=" + practiceDraft.topic}>继续上次练习 <ArrowRight size={16} /></Link></> : draft ? <><p className="activity-preview">{draft}</p><Link href="/learn">继续整理题目 <ArrowRight size={16} /></Link></> : rows[0] ? <><p>上次练习：{topics[rows[0].topic]}</p><Link href={"/practice?topic=" + rows[0].topic}>继续这个专项 <ArrowRight size={16} /></Link></> : <><p>{local ? "还没有学习记录，从一道题开始。" : "你的学习记录可在账号学习空间查看。"}</p><Link href={local ? "/learn" : "/analysis"}>{local ? "录入第一道题" : "查看学习记录"} <ArrowRight size={16} /></Link></>}
      </article>
      <article className="activity-card">
        <BookOpenCheck size={21} aria-hidden="true" /><h3>待复习</h3>
        <p>{due.length ? `${due.length} 个专项已到复习时间，按自己的节奏开始。` : "暂无到期专项。完成练习并保存后，会出现复习安排。"}</p>
        <Link href="/analysis">{due.length ? "查看复习安排" : "查看错题与复习"} <ArrowRight size={16} /></Link>
      </article>
    </div>
    {<div className="confirmed-plan"><div><h3>已确认的计划{plan?.scheduledFor ? ` · ${plan.scheduledFor}` : ""}</h3><p>{plan ? (unfinished.length ? "只列出你确认过、还未完成的任务。" : "本次计划已完成，之后可按需要调整。") : "还没有确认计划。到错题与复习中生成建议，选择后再开始。"}</p></div>
      {unfinished.length > 0 ? <ul>{unfinished.map(t => <li key={t}><Link href={"/practice?topic=" + t}>{topics[t]} <ArrowRight size={15} /></Link></li>)}</ul> : <Link href="/analysis">查看计划 →</Link>}
    </div>}
  </section>;
}
