"use client";
import { localId } from "@/lib/local-id";
import { ReviewPlan } from "./review-plan";
import { Notebook } from "./notebook";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  exercise,
  independent,
  schedule,
  topics,
  type Attempt,
  type Topic,
} from "@/lib/practice";
import { readDeviceAttempts as history, readAllDeviceAttempts, writeDeviceAttempt, isAttempt, type StoredAttempt } from "@/lib/attempt-storage";
import { AnalysisRecords } from "./analysis-records";
import { practiceDraftPrefix, readPracticeDraft } from "@/lib/practice-draft";
function Review({ rows }: { rows: Attempt[] }) {
  const latest = Object.keys(topics)
    .map((t) => rows.find((a) => a.topic === t))
    .filter((a): a is Attempt => !!a);
  if (!latest.length)
    return <p>完成一道练习并确认记录后，这里会列出复习日期。</p>;
  return (
    <ul>
      {latest.map((a) => (
        <li key={a.id}>
          {topics[a.topic]} ·{" "}
          {a.due <= Date.now()
            ? "已到期"
            : new Date(a.due).toLocaleDateString("zh-CN")}
          　<Link href={"/practice?topic=" + a.topic}>做变式复习 →</Link>
        </li>
      ))}
    </ul>
  );
}
export function StudySession({
  view = "practice",
  initialTopic = "model",
  storage = "device",
}: {
  storage?: "device" | "account" | "guest";
  view?: "analysis" | "practice";
  initialTopic?: Topic;
}) {
  const [allRows, setAllRows] = useState<StoredAttempt[]>([]);
  const [notice, setNotice] = useState("");
  const [rows, setRows] = useState<Attempt[]>([]),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  const [topic, setTopic] = useState<Topic>(initialTopic),
    [variant, setVariant] = useState(0);
  const [selected, select] = useState<number | null>(null),
    [note, setNote] = useState(""),
    [hint, setHint] = useState(false),
    [checked, check] = useState(false),
    [cause, setCause] = useState(""),
    [saved, setSaved] = useState(false);
  const commitId = useRef("");
  const [draftReady, setDraftReady] = useState(false);
  const [draftMessage, setDraftMessage] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    function refresh() {
      try {
        setRows(history());
        setAllRows(readAllDeviceAttempts());
        setReady(true);
      } catch {
        setError("无法读取此浏览器的学习记录。请检查浏览器存储设置。");
      }
    }
    if (storage === "guest") return;
    if (storage === "account") {
      let active = true;
      fetch("/api/attempts")
        .then(async (r) => {
          if (!r.ok) throw Error();
          const attempts: StoredAttempt[] = await r.json();
          if (active) {
            setAllRows(attempts);
            setRows(attempts.filter(a => !a.voided));
            setVariant(
              attempts.filter((a) => !a.voided && a.topic === initialTopic).length % 1000,
            );
            setReady(true);
          }
        })
        .catch(() => {
          if (active) setError("请检查账号与云端数据库后刷新。");
        });
      return () => {
        active = false;
      };
    }
    refresh();
    if (view === "practice") {
      try { restoreTopic(initialTopic, history().filter((a) => a.topic === initialTopic).length); }
      catch { setDraftMessage("无法读取上次练习进度，请检查浏览器存储。"); }
      setDraftReady(true);
    }
    window.addEventListener("storage", refresh);
    window.addEventListener("lumora:study-updated", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("lumora:study-updated", refresh); };
  }, [initialTopic, storage, view]);
  useEffect(() => {
    if (storage !== "device" || view !== "practice" || !draftReady || saved) return;
    if (selected === null && !note && !hint && !checked && !cause) return;
    try {
      commitId.current ||= localId();
      localStorage.setItem(practiceDraftPrefix + topic, JSON.stringify({
        id: commitId.current, topic, variant, selected, note, hint, checked, cause, updatedAt: Date.now(),
      }));
      setDraftMessage("当前练习进度已自动保存。");
    } catch {
      setDraftMessage("练习进度暂时无法保存，请保留此页并检查浏览器存储。");
    }
  }, [topic, variant, selected, note, hint, checked, cause, saved, draftReady, storage, view]);
  function restoreTopic(t: Topic, n: number) {
    reset(t, n);
    if (storage !== "device") return;
    try {
      const draft = readPracticeDraft(t);
      if (!draft) return;
      commitId.current = draft.id;
      setVariant(draft.variant);
      select(draft.selected);
      setNote(draft.note);
      setHint(draft.hint);
      check(draft.checked);
      setCause(draft.cause);
      setDraftMessage("已恢复上次未完成的练习。");
    } catch {
      setDraftMessage("无法读取上次练习进度，请检查浏览器存储。");
    }
  }
  function reset(t: Topic, n: number) {
    commitId.current = "";
    setTopic(t);
    setVariant(n % 1000);
    select(null);
    setNote("");
    setHint(false);
    check(false);
    setCause("");
    setSaved(false);
    setDraftMessage("");
  }
  const q = exercise(topic, variant);
  async function save() {
    if (selected === null || !checked || saved || saving) return;
    setSaving(true);
    try {
      const now = Date.now(),
        past = (storage === "account" ? rows : history()).filter(
          (a) => a.topic === topic,
        );
      const ok = selected === q.correct && !hint;
      const streak = past.findIndex((a) => !independent(a));
      const row: Attempt = {
        id: (commitId.current ||= localId()),
        topic,
        variant,
        selected,
        note,
        cause,
        assisted: hint,
        time: now,
        due: schedule(now, ok, streak < 0 ? past.length : streak),
      };
      if (storage === "account") {
        const res = await fetch("/api/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(row),
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!isAttempt(data.attempt)) throw new Error("无法确认保存结果。");
        const confirmed: StoredAttempt = data.attempt;
        setAllRows(prev => [confirmed, ...prev.filter(a => a.id !== confirmed.id)]);
        setRows(prev => [confirmed, ...prev.filter(a => a.id !== confirmed.id)].filter(a => !("voided" in a && a.voided)));
      } else {
        writeDeviceAttempt(row);
        // Saving succeeded even if draft cleanup fails; readPracticeDraft checks the attempt ID.
        try { localStorage.removeItem(practiceDraftPrefix + topic); } catch {}
        setRows(history());
        setAllRows(readAllDeviceAttempts());
      }
      setSaved(true);
      setError("");
    } catch {
      setError("记录未确认保存，请重试。");
    } finally {
      setSaving(false);
    }
  }
  function exportData(format: "md" | "json") {
    const markdown = rows
      .map((a) => {
        const q = exercise(a.topic, a.variant);
        return [
          "## " +
            topics[a.topic] +
            " · " +
            new Date(a.time).toISOString().slice(0, 10),
          q.prompt,
          "我的作答：" + q.choices[a.selected],
          "解题步骤：" + (a.note || "未填写"),
          "作答结果：" +
            (independent(a)
              ? "独立答对"
              : a.selected === q.correct
                ? "提示后答对"
                : "答错"),
          "我的归因：" + (a.cause || "未标注"),
          "参考答案：" + q.choices[q.correct],
          q.solution,
          "下次复习：" + new Date(a.due).toLocaleDateString("zh-CN"),
        ].join("\n\n");
      })
      .join("\n\n");
    const url = URL.createObjectURL(
      new Blob(
        [
          format === "md"
            ? "# 数学专项学习记录\n\n" + markdown
            : JSON.stringify({ version: 2, attempts: rows }, null, 2),
        ],
        {
          type:
            format === "md"
              ? "text/markdown;charset=utf-8"
              : "application/json",
        },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "专项学习记录." + format;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (storage === "guest")
    return (
      <section className="panel">
        <h1>进入你的学习空间</h1>
        <Link className="button" href="/login">
          登录后继续
        </Link>
      </section>
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{view === "analysis" ? "学习分析与复习" : "数学专项练习"}</h1>
          <p>
            {storage === "account"
              ? "学习记录保存到当前账号。"
              : "学习记录保存在当前浏览器。"}
            可在学习分析页导出。
          </p>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {view === "analysis" ? (
        <>
          <section className="panel">
            <h2>复习安排</h2>
            <Review rows={rows} />
          </section>
          <ReviewPlan rows={rows} storage={storage} />
          {notice && <p role="status">{notice}</p>}
          {rows.length > 0 && <div className="button-row study-gap"><button className="button outline" onClick={() => exportData("md")}>导出 Markdown</button><button className="button outline" onClick={() => exportData("json")}>导出 JSON</button></div>}
          <AnalysisRecords rows={rows} allRows={allRows} editable onSave={async (row) => {
            try {
              if (storage === "account") {
                const response = await fetch("/api/attempts", { method: "PATCH", headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ id: row.id, cause: row.cause, voided: !!row.voided }) });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error || "保存失败，请重试。");
                const next: StoredAttempt = result.attempt;
                setAllRows(previous => previous.map(a => a.id === next.id ? next : a));
                setRows(previous => [...previous.filter(a => a.id !== next.id), ...(!next.voided ? [next] : [])].sort((a,b) => b.time-a.time));
              } else {
                writeDeviceAttempt(row); setRows(history()); setAllRows(readAllDeviceAttempts());
              }
              setNotice("记录已更新，统计与复习建议已同步。");
            } catch (error) { setNotice(error instanceof Error ? error.message : "保存失败，请重试。"); }
          }} />
          <Notebook storage={storage === "account" ? "account" : "local"} />
        </>
      ) : (
        <>
          <section className="panel">
            <label>
              选择专项
              <select
                value={topic}
                disabled={!ready || saving}
                onChange={(e) => {
                  const t = e.target.value as Topic;
                  restoreTopic(t, rows.filter((a) => a.topic === t).length);
                }}
              >
                {Object.entries(topics).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {draftMessage && !saved && <p className="muted" role="status">{draftMessage}</p>}
            <h2>{q.prompt}</h2>
            <fieldset disabled={checked}>
              <legend>你的答案</legend>
              {q.choices.map((c, i) => (
                <label className="answer-choice" key={i}>
                  <input
                    name="answer"
                    type="radio"
                    checked={selected === i}
                    onChange={() => select(i)}
                  />{" "}
                  {String.fromCharCode(65 + i)}. {c}
                </label>
              ))}
            </fieldset>
            <label>
              解题步骤（选填）
              <textarea
                rows={3}
                value={note}
                maxLength={3000}
                disabled={checked}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            {!checked && (
              <div className="button-row">
                <button
                  className="button"
                  disabled={selected === null || !ready}
                  onClick={() => check(true)}
                >
                  核对答案
                </button>
                <button className="button outline" disabled={hint} onClick={() => setHint(true)}>{hint ? "已使用提示" : "给我一点提示"}</button>

              </div>
            )}
            {hint && !checked && <p className="notice" role="status">{q.hint} 本次会记录为使用过提示。</p>}
            {checked && (
              <div className="study-gap" aria-live="polite">
                <h2>{selected === q.correct ? "答对了" : "答错了"}</h2>
                {selected !== q.correct && <p><strong>正确答案：{String.fromCharCode(65 + q.correct)}. {q.choices[q.correct]}</strong></p>}
                <details><summary>查看解题提示</summary><p className="notice">{q.hint}</p></details>
                <details><summary>查看完整解析</summary><p>{q.solution}</p></details>
                <label>
                  记录本次情况
                  <select
                    value={cause}
                    disabled={saved || saving}
                    onChange={(e) => setCause(e.target.value)}
                  >
                    <option value="">暂不标注</option>
                    {[
                      "建模困难",
                      "遗漏分类",
                      "端点或符号错误",
                      "计算失误",
                      "已理解方法",
                      "尚未弄清",
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <div className="button-row study-gap">
                  {saved ? (
                    <>
                      <span role="status">已保存，复习已安排。</span>
                      <button
                        className="button"
                        onClick={() => reset(topic, variant + 1)}
                      >
                        再做一道变式
                      </button>
                      <Link href="/analysis">查看学习分析 →</Link>
                    </>
                  ) : (
                    <button className="button" disabled={saving} onClick={save}>
                      确认并保存记录
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
