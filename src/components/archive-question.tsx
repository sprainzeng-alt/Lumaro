"use client";
import { localId } from "@/lib/local-id";
import { useRef, useState } from "react";
import Link from "next/link";
import type { QuestionDraft } from "@/lib/question-storage";
import { saveCloudNote } from "@/lib/notebook-client";
import { storeNote } from "@/lib/note-store";
import { topics, type Topic } from "@/lib/practice";

export function ArchiveQuestion({ draft, localNotebook = true }: { draft: QuestionDraft; localNotebook?: boolean }) {
  const [topic, setTopic] = useState<Topic | "other">("other"),
    [cause, setCause] = useState(""),
    [status, setStatus] = useState(""),
    [saving, setSaving] = useState(false);
  const id = useRef("");
  const createdAt = useRef(0);
  const inFlight = useRef(false);
  const [savedEntry, setSavedEntry] = useState<{ draft: QuestionDraft; topic: Topic | "other"; cause: string } | null>(null);
  const unchanged = savedEntry && savedEntry.topic === topic && savedEntry.cause === cause &&
    (Object.keys(draft) as (keyof QuestionDraft)[]).every(key => draft[key] === savedEntry.draft[key]);
  async function archive() {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    try {
      id.current ||= localId();
      await (localNotebook ? storeNote : saveCloudNote)({
        ...draft,
        id: id.current,
        time: (createdAt.current ||= Date.now()),
        cause,
        topic,
      });
      setSavedEntry({ draft, topic, cause });
      setStatus(localNotebook ? "已归档到本机错题本。" : "已归档到账号错题本。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "归档失败，题干仍在此页。");
    } finally {
      inFlight.current = false;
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
          disabled={!draft.question.trim() || saving || !!unchanged}
          onClick={archive}
        >
          {saving ? "正在保存…" : savedEntry ? "更新此题归档" : "确认归档此题"}
        </button>
        <Link href="/analysis">打开错题本 →</Link>
      </div>
      <p role="status">{savedEntry && !unchanged && status.startsWith("已归档到") ? "内容已修改，确认后可更新此题归档。录入另一道题请先清除草稿。" : status}</p>
    </section>
  );
}
