"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { independent, topics, type Topic, type Attempt } from "@/lib/practice";
import { type ReviewPlanData as Plan, reviewPlanKey as key, localDate as today, parseReviewPlan, isPlanTaskComplete, validPlanDraft } from "@/lib/review-plan";
import { profileSchema } from "@/lib/profile-schema";
export function ReviewPlan({ rows }: { rows: Attempt[] }) {
  const [plan,setPlan] = useState<Plan|null>(null), [draft,setDraft] = useState<Topic[]|null>(null), [error,setError] = useState("");
  const [date,setDate] = useState(today), [minutes,setMinutes] = useState(15);
  const [budget,setBudget] = useState(15);
  useEffect(() => {
    function restore() {
      try {
        const raw=localStorage.getItem(key);
        const parsed=raw ? parseReviewPlan(JSON.parse(raw)) : null;
        setPlan(parsed);
        if(raw && !parsed) setError("计划格式无效，请重新生成。");
      } catch {setPlan(null);setError("本机计划读取失败。");}
      try {
        const parsed=profileSchema.safeParse(JSON.parse(localStorage.getItem("study-profile-draft-v1") || "null"));
        const limit=parsed.success ? parsed.data.daily_minutes : 15;
        setBudget(limit);setMinutes(limit);
      } catch {setBudget(15);setMinutes(15);}
    }
    restore();window.addEventListener("storage",restore);window.addEventListener("lumora:study-updated",restore);
    return ()=>{window.removeEventListener("storage",restore);window.removeEventListener("lumora:study-updated",restore);};
  },[]);
  const latest = Object.keys(topics).map(t=>rows.filter(a=>a.topic===t).sort((a,b)=>b.time-a.time)[0]).filter(Boolean).sort((a,b)=>(Number(b.due<=Date.now())*2+Number(!independent(b)))-(Number(a.due<=Date.now())*2+Number(!independent(a)))||a.due-b.due);
  const completed = (t:Topic) => !!plan && isPlanTaskComplete(plan,t,rows);
  const unfinished=plan?.items.filter(t=>!completed(t)) || [];
  const overdue=!!plan && (plan.scheduledFor || new Date(plan.started).toLocaleDateString("sv-SE"))<today() && unfinished.length>0;
  function begin(items:Topic[]) { setDraft(items);setDate(today());setMinutes(Math.min(plan?.minutes||budget,budget));setError(""); }
  function confirm() {if(!draft || !validPlanDraft(draft,date,minutes,budget))return; const next={started:Date.now(),items:draft,scheduledFor:date,minutes};try{localStorage.setItem(key,JSON.stringify(next));setPlan(next);setDraft(null);setError("计划已确认。");window.dispatchEvent(new Event("lumora:study-updated"));}catch{setError("计划保存失败，请重试。");}}
  return <section className="panel study-gap"><h2>我的复习计划</h2><p>根据真实作答按规则安排，每项约 5 分钟；确认后才加入今日计划。</p>
    {plan ? <><p>{plan.scheduledFor || new Date(plan.started).toLocaleDateString("zh-CN")} · 预算 {plan.minutes||15} 分钟 · 已完成 {plan.items.length-unfinished.length}/{plan.items.length}</p><ul>{plan.items.map(t=><li key={t}>{topics[t]}　{completed(t)?"已完成一题":<Link href={"/practice?topic="+t}>去练一题 →</Link>}</li>)}</ul>{overdue&&<p>上次计划还有 {unfinished.length} 项未完成。<button className="button outline" onClick={()=>begin(unfinished)}>重排未完成任务</button></p>}</> : <p>暂无已确认的计划。完成一次练习后即可生成建议。</p>}
    {!draft ? <button className="button outline" disabled={!latest.length} onClick={()=>begin(latest.slice(0,Math.min(2,Math.floor(budget/5))).map(a=>a.topic))}>{plan?"调整计划":"生成复习建议"}</button> : <><h3>计划草稿</h3><label>安排日期<input type="date" value={date} min={today()} onChange={e=>setDate(e.target.value)} /></label><p>个人每日预算 {budget} 分钟。<Link href="/profile">前往档案调整 →</Link></p><label>可用时间<select value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>{Array.from(new Set([... [5,10,15,20,30].filter(n=>n<=budget), budget])).sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n} 分钟</option>)}</select></label>{latest.map(a=><label className="answer-choice" key={a.topic}><input type="checkbox" checked={draft.includes(a.topic)} onChange={e=>setDraft(e.target.checked?[...draft,a.topic]:draft.filter(t=>t!==a.topic))}/>{topics[a.topic]} · 5 分钟 · {a.due<=Date.now()?"已到期":independent(a)?"巩固独立作答":"上次未独立答对"}</label>)}<p>预计 {draft.length*5} 分钟{draft.length*5>minutes?"，超出可用时间，请减少任务或调整预算。":""}</p><div className="button-row"><button className="button" disabled={!validPlanDraft(draft,date,minutes,budget)} onClick={confirm}>确认并保存计划</button><button className="button outline" onClick={()=>setDraft(null)}>取消调整</button></div></>}
    {error&&<p role="status">{error}</p>}
  </section>;
}
