"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import type { QuestionDraft } from "@/lib/question-storage";
import { storeNote } from "@/lib/note-store";
import { topics, type Topic } from "@/lib/practice";

export function ArchiveQuestion({ draft }: { draft: QuestionDraft }) {
  const [topic, setTopic] = useState<Topic | "other">("other"),
    [cause, setCause] = useState(""),
    [status, setStatus] = useState(""),
    [saving, setSaving] = useState(false);
  const id = useRef("");
  async function archive() {
    setSaving(true);
    try {
      id.current ||= crypto.randomUUID();
      await storeNote({
        ...draft,
        id: id.current,
        time: Date.now(),
        cause,
        topic,
      });
      setStatus("已归档到本机错题本。");
    } catch {
      setStatus("归档失败，题干仍在此页。");
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className="panel study-gap">
      <h2>把这道题存进错题本</h2>
      <label>
        关联专项
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value as Topic)}
        >
          <option value="other">暂不关联专项</option>
          {Object.entries(topics).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        错因或收获（选填）
        <input
          maxLength={180}
          value={cause}
          onChange={(e) => setCause(e.target.value)}
          placeholder="例如：把超过门槛的部分写成了全部销量"
        />
      </label>
      <div className="button-row">
        <button
          className="button"
          disabled={!draft.question.trim() || saving}
          onClick={archive}
        >
          确认归档此题
        </button>
        <Link href="/analysis">打开错题本 →</Link>
      </div>
      <p role="status">{status}</p>
    </section>
  );
}
