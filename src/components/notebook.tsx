"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { noteList, storeNote, type StudyNote } from "@/lib/note-store";
import { cloudNotes, saveCloudNote } from "@/lib/notebook-client";
import { topics } from "@/lib/practice";
import { MathContent } from "./math-content";

function NoteEntry({ note, onChange, save }: { note: StudyNote; onChange: (note: StudyNote) => void; save: (note: StudyNote) => Promise<unknown> }) {
  const [cause, setCause] = useState(note.cause);
  const [message, setMessage] = useState("");
  return (
    <details>
      <summary>
        {note.topic === "other" ? "自录题" : topics[note.topic]} ·{" "}
        {note.question.slice(0, 42)}{note.voided ? " · 已作废" : ""}
      </summary>
      <MathContent text={note.question} />
      {note.sourceReference && <p className="quiet-note">引用来源：{note.sourceReference.title} · {note.sourceReference.chapter || "未标注章节"} · {note.sourceReference.page || "未标注页码"}</p>}
      {note.photos.map((p) => (
        <img
          key={p.id}
          className="note-photo"
          src={p.view}
          alt="已归档的题图"
        />
      ))}
      <p>我的步骤　{note.work || "未填写"}</p>
      {note.reply && <MathContent className="tutor-reply" text={"当时的讲解\n" + note.reply} />}
      <label>
        我的错因或收获
        <input
          value={cause}
          maxLength={180}
          onChange={(e) => setCause(e.target.value)}
        />
      </label>
      <div className="button-row">
        <button
          className="button outline"
          onClick={async () => {
            try {
              const next = { ...note, cause, correctedAt: Date.now() };
              await save(next); onChange(next);
              setMessage("归因已保存。");
            } catch {
              setMessage("保存失败，请重试。");
            }
          }}
        >
          保存归因
        </button>
        <button className="button outline" onClick={async () => { try { const next = { ...note, voided: !note.voided, correctedAt: Date.now() }; await save(next); onChange(next); setMessage(next.voided ? "已作废，原始题目仍保留。" : "已恢复。"); } catch { setMessage("保存失败，请重试。"); } }}>{note.voided ? "恢复题目" : "作废题目"}</button>
        {note.topic !== "other" && (
          <Link href={"/practice?topic=" + note.topic}>练一道相关题 →</Link>
        )}
      </div>
      <p role="status">{message}</p>
    </details>
  );
}
export function Notebook({ storage = "local" }: { storage?: "local" | "account" }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [showVoided, setShowVoided] = useState(false);
  const [rows, setRows] = useState<StudyNote[]>([]),
    [status, setStatus] = useState("正在读取…");
  useEffect(() => {
    let active = true;
    setRows([]);
    setStatus("正在读取…");
    (storage === "account" ? cloudNotes() : noteList())
      .then((notes) => {
        if (active) {
          setRows(notes);
          setStatus(notes.length ? "" : "在提问页确认归档的题目会出现在这里。");
        }
      })
      .catch(() => {
        if (active) setStatus(storage === "account" ? "未能读取云端题目，请检查登录和网络。" : "未能读取本机题目，请检查浏览器存储。");
      });
    return () => {
      active = false;
    };
  }, [storage]);
  return (
    <section className="panel study-gap">
      <h2>我录入的题目</h2>
      <p>{status}</p>
      <label>搜索归档题目<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="题干、步骤或归因" /></label>
      <label>知识点<select value={topic} onChange={e => setTopic(e.target.value)}><option value="all">全部知识点</option><option value="other">自录题</option>{Object.entries(topics).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="answer-choice"><input type="checkbox" checked={showVoided} onChange={e => setShowVoided(e.target.checked)} />包含已作废题目</label>
      <p aria-live="polite">符合筛选的题目：{rows.filter(n => (showVoided || !n.voided) && (topic === "all" || n.topic === topic) && [n.question,n.work,n.cause].join(" ").toLowerCase().includes(query.trim().toLowerCase())).length} 条</p>
      {rows.filter(n => (showVoided || !n.voided) && (topic === "all" || n.topic === topic) && [n.question,n.work,n.cause].join(" ").toLowerCase().includes(query.trim().toLowerCase())).map((note) => (
        <NoteEntry save={storage === "account" ? saveCloudNote : storeNote} key={note.id} note={note} onChange={next => setRows(old => old.map(n => n.id === next.id ? next : n))} />
      ))}
    </section>
  );
}
