"use client";
import Link from "next/link";
import { useState } from "react";
import { exercise, independent, topics, type Attempt } from "@/lib/practice";
import { type StoredAttempt } from "@/lib/attempt-storage";

function Record({ row, editable, onSave }: { row: StoredAttempt; editable: boolean; onSave: (row: StoredAttempt) => void | Promise<void> }) {
  const [cause, setCause] = useState(row.cause);
  const [saving, setSaving] = useState(false);
  async function save(next: StoredAttempt) { if (saving) return; setSaving(true); try { await onSave(next); } finally { setSaving(false); } }
  const q = exercise(row.topic, row.variant);
  return <details id={"record-" + row.id}>
    <summary>{topics[row.topic]} · {row.voided ? "已作废" : independent(row) ? "独立答对" : row.selected === q.correct ? "提示后答对" : "答错"} · {new Date(row.time).toLocaleDateString("zh-CN")}</summary>
    <p>{q.prompt}</p><p>我的答案：{q.choices[row.selected]}　参考答案：{q.choices[q.correct]}</p>
    <p>我的步骤：{row.note || "未填写"}</p><p>{q.solution}</p>
    {editable ? <><label>错因或收获<input maxLength={180} value={cause} onChange={e => setCause(e.target.value)} /></label>
      <div className="button-row"><button className="button outline" disabled={saving} onClick={() => save({ ...row, cause, correctedAt: Date.now() })}>保存归因修正</button>
      <button className="button outline" disabled={saving} onClick={() => save({ ...row, voided: !row.voided, correctedAt: Date.now() })}>{row.voided ? "恢复有效记录" : "作废此记录"}</button></div></> : <p>归因：{row.cause || "未标注"}（账号记录暂不支持在本页修改）</p>}
    {row.voided && <p>已保留原始作答；此记录不计入统计和复习建议。</p>}
    <Link href={"/practice?topic=" + row.topic}>重练该知识点 →</Link>
  </details>;
}
export function AnalysisRecords({ rows, allRows, editable, onSave }: { rows: Attempt[]; allRows: StoredAttempt[]; editable: boolean; onSave: (row: StoredAttempt) => void | Promise<void> }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [filter, setFilter] = useState("all");
  const visible = allRows.filter(a => (topic === "all" || a.topic === topic) &&
    (filter === "voided" ? a.voided : !a.voided && (filter === "all" || filter === "mistakes" && a.selected !== exercise(a.topic, a.variant).correct || filter === "assisted" && a.assisted)) &&
    [topics[a.topic], exercise(a.topic, a.variant).prompt, a.note, a.cause].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <section className="panel study-gap"><h2>知识点与作答证据</h2><p>掌握情况依据独立作答展示；查看解析不计为掌握。</p>
      {Object.entries(topics).map(([key, label]) => { const list = rows.filter(a => a.topic === key); const successes = list.filter(independent); return <div key={key} className="study-gap"><strong>{label}</strong><p>{!list.length ? "未知 · 尚无作答证据" : `${successes.length ? "已有独立答对证据，仍需间隔复习" : "待巩固"} · 独立答对 ${successes.length} / ${list.length} 次`}</p>{list[0] && <button className="button outline" onClick={() => {setTopic(key); setQuery(""); setFilter("all");}}>查看该知识点证据</button>}</div>; })}
    </section>
    <section className="panel study-gap"><h2>作答与错题记录</h2>
      <label>搜索题目、步骤或归因<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="输入关键词" /></label>
      <label>知识点<select value={topic} onChange={e => setTopic(e.target.value)}><option value="all">全部知识点</option>{Object.entries(topics).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label>记录类型<select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">全部有效记录</option><option value="mistakes">答错的题目</option><option value="assisted">使用过提示</option>{editable && <option value="voided">已作废</option>}</select></label>
      <p aria-live="polite">找到 {visible.length} 条记录</p>
      {!allRows.length ? <p>还没有作答记录。<Link href="/practice">完成第一道练习 →</Link></p> : !visible.length && <p>没有符合条件的记录。<button className="button outline" onClick={() => {setQuery("");setTopic("all");setFilter("all");}}>清除筛选</button></p>}
      {visible.map(row => <Record key={row.id + (row.correctedAt || "")} row={row} editable={editable} onSave={onSave} />)}
    </section>
  </>;
}
