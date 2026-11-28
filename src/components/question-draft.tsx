"use client";
import { useEffect, useState } from "react";
export function QuestionDraft() {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    try {
      setText(localStorage.getItem("question-draft-v1") ?? "");
    } catch {
      setMessage("无法读取本机草稿。");
    }
  }, []);
  return (
    <section className="panel">
      <h2>先留下你想问的问题</h2>
      <label htmlFor="question">题目或卡住的步骤</label>
      <textarea
        id="question"
        value={text}
        maxLength={10000}
        onChange={(e) => setText(e.target.value)}
        placeholder="例如：我能列出分段函数，但不知道每一段的最大值怎么比较。"
        rows={7}
      />
      <div className="button-row">
        <button
          className="button"
          disabled={!text.trim()}
          onClick={() => {
            try {
              localStorage.setItem("question-draft-v1", text);
              setMessage("已保存到此浏览器。尚未发送给AI。");
            } catch {
              setMessage("保存失败，请检查浏览器存储设置。");
            }
          }}
        >
          保存问题草稿
        </button>
        <button
          className="button outline"
          onClick={() => {
            try {
              localStorage.removeItem("question-draft-v1");
              setText("");
              setMessage("草稿已清除。");
            } catch {
              setMessage("清除失败，请检查浏览器存储设置。");
            }
          }}
        >
          清除
        </button>
      </div>
      <p role="status">{message}</p>
    </section>
  );
}
