"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { readDraft, writeDraft, type QuestionDraft } from "@/lib/question-storage";
import { cloudDraft, saveCloudDraft } from "@/lib/notebook-client";
import { ArchiveQuestion } from "./archive-question";
import { PhotoInput, type Photo } from "./photo-input";
import { materials } from "@/lib/catalog";
import { MathContent } from "./math-content";
export function Tutor({
  enabled,
  localNotebook,
  draftKey,
  currentUnit,
}: {
  enabled: boolean;
  localNotebook: boolean;
  draftKey: string;
  currentUnit: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [draftLoadingFailed, setDraftLoadingFailed] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  const [draftSaving, setDraftSaving] = useState(false);
  const [archiveVersion, setArchiveVersion] = useState(0);
  const [sourceReference, setSourceReference] = useState<QuestionDraft["sourceReference"]>();
  const request = useRef<AbortController | null>(null);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [recognizing, setRecognizing] = useState(false);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  const [photos, setPhotos] = useState<Photo[]>([]),
    [question, setQuestion] = useState(""),
    [work, setWork] = useState(""),
    [mode, setMode] = useState("提示"),
    [scope, setScope] = useState("未设置"),
    [reply, setReply] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    try {
      if (localNotebook)
        setQuestion(localStorage.getItem("question-draft-v1") ?? "");
      const p = localNotebook
        ? JSON.parse(localStorage.getItem("study-profile-draft-v1") ?? "null")
        : { current_unit: currentUnit };
      const c = materials[0].chapters.find((c) => c.id === p?.current_unit);
      if (c) setScope(c.title);
    } catch {}
    let active = true;
    setLoaded(false); setDraftLoadingFailed(false);
    (localNotebook ? readDraft(draftKey) : cloudDraft())
      .then((d) => {
        if (!active || !d) return;
        setQuestion(d.question);
        setWork(d.work);
        setPhotos(d.photos);
        setScope(d.scope);
        setMode(d.mode);
        setReply(d.reply);
        setSourceReference(d.sourceReference);
      })
      .catch(() => { if(active) {setDraftLoadingFailed(!localNotebook);setMessage(localNotebook ? "此浏览器未开放图片草稿存储。" : "云端草稿读取失败，请重试后再编辑，避免覆盖已有内容。");} })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [draftKey, localNotebook, currentUnit, loadVersion]);
  async function ask(recognize: boolean) {
    if (request.current || !enabled || !loaded || processingPhotos) return;
    if (recognize ? !photos.length : !question.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 75000);
    setBusy(true);
    setRecognizing(recognize);
    setMessage("");
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          mode: recognize ? "识别题干" : mode,
          scope: "高一数学，人教A版必修第一册；进度：" + scope,
          question,
          work,
          images: photos.map((p) => p.view),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw Error(typeof data?.error === "string" ? data.error : "服务暂时无法响应，请稍后重试。");
      if (typeof data?.reply !== "string" || !data.reply.trim()) throw Error("未收到有效回复，请重试。之前的输入和讲解仍保留。");
      if (request.current !== controller || controller.signal.aborted) return;
      if (recognize) {
        setQuestion(data.reply);
        setMessage("请核对题干中的公式、端点和图形条件，再开始讲解。");
      } else setReply(data.reply);
    } catch (e) {
      if (request.current === controller) setMessage(controller.signal.aborted
        ? timedOut ? "等待超过75秒，已停止等待。输入和已有讲解仍保留，可以重试。" : "已取消等待，输入和已有讲解仍保留。服务端请求可能仍在处理。"
        : e instanceof TypeError ? "网络连接失败，请检查网络后重试。输入和已有讲解仍保留。" : e instanceof Error ? e.message : "请求失败，请重试。");
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>拍照与文字问答</h1>
          <p>可上传题干和手写步骤，在图片上框选要问的小题。</p>
        </div>
      </div>
      {!enabled && (
        <div className="notice">
          模型尚未连接。你可以整理题图、保存文字草稿，或{" "}
          <Link href="/practice">直接开始数学专项练习 →</Link>
        </div>
      )}
      <section className="panel">
        <fieldset disabled={busy || !loaded || processingPhotos || draftSaving || draftLoadingFailed}>
          <PhotoInput
            photos={photos}
            disabled={busy || !loaded}
            onBusyChange={setProcessingPhotos}
            onChange={(next) => {
              setPhotos(next);
              setReply("");
            }}
          />
          <button
            className="button outline"
            disabled={!enabled || !photos.length || processingPhotos}
            onClick={() => ask(true)}
          >
            识别图片为可编辑题干
          </button>
          <label>
            题干
            <textarea
              aria-label="题干"
              value={question}
              maxLength={10000}
              onChange={(e) => {
                setQuestion(e.target.value);
                setReply("");
              }}
              rows={4}
            />
          </label>
          <label>
            我的步骤或疑问
            <textarea
              value={work}
              maxLength={3000}
              onChange={(e) => {
                setWork(e.target.value);
                setReply("");
              }}
              rows={2}
            />
          </label>
          <div className="form-grid">
            <label>
              当前进度
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                {["未设置", ...materials[0].chapters.map((c) => c.title)].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              讲解方式
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                {["提示", "检查步骤", "完整解析"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="button-row study-gap">
            <button
              className="button"
              disabled={!enabled || !question.trim() || processingPhotos}
              onClick={() => ask(false)}
            >
              发送给模型
            </button>
            <button
              className="button outline"
              onClick={async () => {
                setDraftSaving(true);
                try {
                  await (localNotebook ? writeDraft : saveCloudDraft)(
                    {
                      question,
                      work,
                      photos,
                      scope,
                      mode,
                      reply,
                      sourceReference,
                    },
                    draftKey,
                  );
                  setMessage(localNotebook ? "题干、图片、步骤和本次讲解已保存到本浏览器。" : "题干、图片、步骤和讲解已保存到账号。");
                } catch {
                  setMessage(localNotebook ? "草稿保存失败，请检查浏览器空间。" : "云端草稿保存失败，请检查登录、网络或减少题图（总大小不超过 4 MiB）。");
                } finally { setDraftSaving(false); }
              }}
            >
              {localNotebook ? "保存本机草稿" : "保存账号草稿"}
            </button>
            <button
              className="button outline"
              onClick={async () => {
                setDraftSaving(true);
                try {
                  await (localNotebook ? writeDraft(null, draftKey) : saveCloudDraft(null));
                  if (localNotebook)
                    localStorage.removeItem("question-draft-v1");
                  setPhotos([]);
                  setQuestion("");
                  setWork("");
                  setReply("");
                  setSourceReference(undefined);
                  setArchiveVersion(v => v + 1);
                  setMessage(localNotebook ? "本机问题草稿已清除。" : "账号问题草稿已清除。");
                } catch {
                  setMessage("草稿清除失败，请重试。");
                } finally { setDraftSaving(false); }
              }}
            >
              清除草稿
            </button>
          </div>
        </fieldset>
        <p role="status" aria-live="polite" aria-atomic="true">{!loaded ? "正在恢复草稿…" : busy ? recognizing ? "正在识别题图，请稍候…" : "正在生成讲解，请稍候…" : message}</p>
        {draftLoadingFailed && <button type="button" className="button outline" onClick={() => setLoadVersion(v => v + 1)}>重新读取账号草稿</button>}
        {busy && <button type="button" className="button outline" onClick={() => request.current?.abort()}>取消等待</button>}
        {reply && (
          <article>
            <h2>本次讲解</h2>
            <MathContent className="tutor-reply" text={reply} />
          </article>
        )}
      </section>
      {loaded && !draftLoadingFailed && (
        <ArchiveQuestion
          key={draftKey + ":" + archiveVersion}
          localNotebook={localNotebook}
          draft={{ question, work, photos, scope, mode, reply, sourceReference }}
        />
      )}
    </>
  );
}
