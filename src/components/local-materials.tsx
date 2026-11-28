"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { listMaterials, saveMaterial, materialKind, subscribeMaterials, MATERIAL_MAX_SIZE, type LocalMaterial } from "../lib/local-material-store";
import { readDraft, writeDraft, type QuestionDraft } from "../lib/question-storage";
import "./local-materials.css";
import { listCloudMaterials, saveCloudMaterial, cloudMaterialBlob } from "@/lib/cloud-material-client";
import { cloudDraft, saveCloudDraft } from "@/lib/notebook-client";

async function validateImage(file: File) {
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      const image = new Image();
      image.onload = () => image.naturalWidth > 0 && image.naturalHeight > 0
        ? resolve() : reject(new Error("图片内容无法读取，请重新导出图片后上传。"));
      image.onerror = () => reject(new Error("图片内容无法读取，请选择有效的 JPG、PNG、WebP 或 GIF 图片。"));
      image.src = url;
    });
  } finally { URL.revokeObjectURL(url); }
}

function MaterialPreview({ material, draftKey, learnHref, storage }: { material: LocalMaterial; draftKey: string; learnHref: string; storage: "local" | "account" }) {
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [referencePage, setReferencePage] = useState(material.page);
  const [pending, setPending] = useState<QuestionDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const textRef = useRef<HTMLPreElement>(null);
  async function sendReference(confirmed = false) {
    setError(""); setSaving(true); setSaved(false);
    try {
      const reference = { materialId: material.id, title: material.title, fileName: material.name, chapter: material.chapter, page: referencePage.trim(), excerpt: excerpt.trim() };
      if (!reference.excerpt) throw new Error("请先选择或输入需要引用的文字。");
      const draft: QuestionDraft = pending && confirmed ? pending : {
        question: `资料引用：${reference.title}\n文件：${reference.fileName}\n章节：${reference.chapter || "未标注"}\n页码：${reference.page || "未标注"}\n\n${reference.excerpt}`,
        work: "", photos: [], scope: reference.chapter, mode: "提示", reply: "", sourceReference: reference,
      };
      if (!confirmed) {
        const previous = await (storage === "account" ? cloudDraft() : readDraft(draftKey));
        if (previous && (previous.question.trim() || previous.work.trim() || previous.photos.length || previous.reply.trim())) { setPending(draft); return; }
      }
      await (storage === "account" ? saveCloudDraft(draft) : writeDraft(draft, draftKey));
      setPending(null); setSaved(true);
    } catch (e) { setError(e instanceof Error ? e.message : "保存引用失败，请重试。"); }
    finally { setSaving(false); }
  }
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setUrl(""); setText("");
    void (async () => {
      try {
        const blob = storage === "account" ? await cloudMaterialBlob(material.id) : material.blob;
        if (!active) return;
        objectUrl = URL.createObjectURL(blob); setUrl(objectUrl);
        if (material.kind === "text") { const content = await blob.slice(0, 200000).text(); if(active) setText(content); }
      } catch(error) { if(active) setError(error instanceof Error ? error.message : "原件读取失败。"); }
    })();
    return () => { active = false; if(objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [material, storage]);
  return <div className="lm-preview">
    {material.kind === "image" && url && <img src={url} alt={material.title} onError={() => setError("图片无法预览，请检查原文件是否有效。")} />}
    {material.kind === "text" && <><pre ref={textRef}>{text}</pre>{material.size > 200000 && <p>仅预览前 200 KB，下载可查看完整内容。</p>}<button type="button" className="secondary" onClick={() => { const selection = window.getSelection(); if (selection?.anchorNode && selection.focusNode && textRef.current?.contains(selection.anchorNode) && textRef.current.contains(selection.focusNode) && selection.toString().trim()) { setExcerpt(selection.toString().slice(0, 6000)); setPending(null); setSaved(false); } else setError("请先在上方文本中选中需要引用的内容，也可以在下方直接输入。"); }}>使用选中的文字</button></>}
    {material.kind === "pdf" && <p>PDF 仅保存原件，尚未自动解析页数或文字。下载后用 PDF 阅读器查看。</p>}
    {error && <p role="alert">{error}</p>}
    {url && <a className="button secondary" href={url} download={material.name}>下载原文件</a>}
    <div className="lm-reference"><h3>引用到题目草稿</h3><p>来源信息会随题目保留。请确认引用内容和页码；此操作不会调用 AI。</p><label>引用片段<textarea maxLength={6000} rows={5} value={excerpt} onChange={e => { setExcerpt(e.target.value); setPending(null); setSaved(false); }} placeholder="从文本中选择，或手动输入图片 / PDF 的内容" /></label><label>引用页码<input maxLength={60} value={referencePage} onChange={e => { setReferencePage(e.target.value); setPending(null); setSaved(false); }} /></label><button type="button" disabled={saving || !excerpt.trim()} onClick={() => void sendReference()}>{saving ? "正在保存…" : "保存为题目草稿"}</button>{pending && <div role="alert"><p>已有题目草稿（含作答或图片）将被覆盖。是否用这份引用替换？</p><div className="lm-actions"><button type="button" disabled={saving} onClick={() => void sendReference(true)}>确认覆盖草稿</button><button type="button" className="secondary" disabled={saving} onClick={() => setPending(null)}>取消覆盖</button></div></div>}{saved && <p role="status">引用草稿已保存。<a href={learnHref}>前往录入题目</a></p>}</div>
  </div>;
}

export function LocalMaterials({ draftKey = "question", learnHref = "/learn", storage = "local" }: { draftKey?: string; learnHref?: string; storage?: "local" | "account" } = {}) {
  const [items, setItems] = useState<LocalMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [archived, setArchived] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [chapter, setChapter] = useState("");
  const [tags, setTags] = useState("");
  const [page, setPage] = useState("");
  const [editing, setEditing] = useState<LocalMaterial | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadId = useRef("");
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (editing) {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      formRef.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    }
  }, [editing]);
  async function reload() {
    setLoading(true); setError("");
    try { setItems(await (storage === "account" ? listCloudMaterials() : listMaterials())); } catch (e) { setError(e instanceof Error ? e.message : "读取失败，请重试。"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void reload(); }, [storage]);
  useEffect(() => { if(storage === "local") return subscribeMaterials(() => { listMaterials().then(setItems).catch(() => setError("资料更新读取失败，请重新读取资料库。")); }); }, [storage]);
  async function toggleArchive(item: LocalMaterial) {
    setBusy(true); setError("");
    try { await (storage === "account" ? saveCloudMaterial({ ...item, archived: !item.archived }) : saveMaterial({ ...item, archived: !item.archived })); setItems(old => old.map(x => x.id === item.id ? {...x,archived:!x.archived} : x)); if (editing?.id === item.id) reset(); setMessage(item.archived ? "资料已恢复。" : "资料已归档隐藏，原文件仍保留，可随时恢复。"); }
    catch (e) { setError(e instanceof Error ? e.message : "更新失败，请重试。"); }
    finally { setBusy(false); }
  }
  function reset() {
    uploadId.current = "";
    setEditing(null); setFile(null); setTitle(""); setChapter(""); setTags(""); setPage("");
    if (fileInput.current) fileInput.current.value = "";
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setMessage("");
    if (!title.trim()) { setError("请填写资料标题。"); return; }
    if (!editing && !file) { setError("请先选择一个文件。"); return; }
    const selectedKind = file ? materialKind(file.name) : editing?.kind;
    if (!selectedKind || (file && (file.size === 0 || file.size > MATERIAL_MAX_SIZE))) { setError("请选择非空的 JPG、PNG、WebP、GIF、TXT、MD 或 PDF 文件，单个不超过 20 MB。"); return; }
    setBusy(true);
    try {
      if (file && selectedKind === "image") await validateImage(file);
      if (file && selectedKind === "pdf" && !(await file.slice(0, 1024).text()).includes("%PDF-")) throw new Error("该文件没有有效的 PDF 文件头，请重新选择原始 PDF。");
      const material: LocalMaterial = { archived: editing?.archived ?? false, id: editing?.id ?? (uploadId.current ||= `material-${Date.now()}-${Math.random().toString(36).slice(2)}`), title: title.trim(), chapter: chapter.trim(), tags: tags.trim(), page: page.trim(), name: file?.name ?? editing!.name, kind: selectedKind, size: file?.size ?? editing!.size, createdAt: editing?.createdAt ?? new Date().toISOString(), blob: file ?? editing!.blob };
      await (storage === "account" ? saveCloudMaterial(material, !editing) : saveMaterial(material));
      setItems(previous => [material, ...previous.filter(item => item.id !== material.id)]);
      setMessage(editing ? "资料信息已更新。" : storage === "account" ? "资料已保存到账号私有资料库。" : "资料已保存在此浏览器。请保留原文件作为备份。"); reset();
    } catch (e) { setError(e instanceof Error ? e.message : "保存失败，请重试。"); }
    finally { setBusy(false); }
  }
  const visible = items.filter(item => Boolean(item.archived) === archived && (kind === "all" || item.kind === kind) && `${item.title} ${item.name} ${item.chapter} ${item.tags}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return <section className="local-materials">
    <header><p className="lm-eyebrow">YOUR LIBRARY</p><h1>我的资料库</h1><p>把讲义、笔记和章节资料，整理在一起。</p></header>
    <p className="lm-notice">{storage === "account" ? "资料保存在当前账号的私有空间，可在登录后读取。 " : "仅保存在此浏览器，清除浏览器数据可能丢失资料；请保留原文件。 "}图片与 PDF 尚未进行 OCR 或自动解析，检索范围为标题、文件名、章节和标签。</p>
    <form ref={formRef} className="lm-form" onSubmit={submit}>
      <h2>{editing ? "编辑资料信息" : "添加资料"}</h2>
      {!editing && <label className="lm-file">选择文件 · 每个最多 20 MB<input ref={fileInput} type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.txt,.md,.pdf" disabled={busy} onChange={event => { const selected = event.target.files?.[0] ?? null; uploadId.current = ""; setFile(selected); if (selected) setTitle(selected.name.replace(/\.[^.]+$/, "").slice(0, 120)); setMessage(""); }} /></label>}
      <div className="lm-fields"><label>标题<input required maxLength={120} value={title} disabled={busy} onChange={e => setTitle(e.target.value)} /></label><label>章节<input maxLength={80} placeholder="例如：函数的概念与性质" value={chapter} disabled={busy} onChange={e => setChapter(e.target.value)} /></label><label>标签<input maxLength={160} placeholder="例如：讲义、函数、期中复习" value={tags} disabled={busy} onChange={e => setTags(e.target.value)} /></label><label>页码备注（选填）<input maxLength={60} placeholder="例如：教材第 59–65 页" value={page} disabled={busy} onChange={e => setPage(e.target.value)} /></label></div>
      <div className="lm-actions"><button disabled={busy || loading} type="submit">{busy ? "正在保存…" : editing ? "保存信息" : storage === "account" ? "保存到账号" : "保存到本机"}</button>{editing && <button className="secondary" disabled={busy} type="button" onClick={reset}>取消编辑</button>}</div>
    </form>
    {error && <div className="lm-notice" role="alert">{error}<button type="button" className="secondary" onClick={() => void reload()} disabled={busy || loading}>重新读取资料库</button></div>}
    {message && <p role="status">{message}</p>}
    <label className="answer-choice"><input type="checkbox" checked={archived} onChange={e => setArchived(e.target.checked)} />查看已归档资料</label><div className="lm-toolbar"><label>检索资料<input type="search" placeholder="搜索标题、章节或标签" value={query} onChange={e => setQuery(e.target.value)} /></label><label>文件类型<select value={kind} onChange={e => setKind(e.target.value)}><option value="all">全部类型</option><option value="image">图片</option><option value="text">文本</option><option value="pdf">PDF</option></select></label><span>{visible.length} 份资料</span></div>
    {loading ? <p role="status">正在读取资料…</p> : visible.length === 0 ? <div className="lm-empty"><h2>{items.length ? "没有找到匹配的资料" : "从一份讲义开始"}</h2><p>{items.length ? "试试其他关键词或文件类型。" : "添加文件并填写章节，下次复习时就能快速找到。"}</p></div> : <div className="lm-list">{visible.map(item => <article key={item.id}><div className="lm-item-heading"><div><span className="lm-eyebrow">{item.kind === "image" ? "图片" : item.kind === "text" ? "文本" : "PDF"} · {(item.size / 1024 / 1024).toFixed(2)} MB</span><h2>{item.title}</h2><p>{item.chapter || "未标注章节"}{item.page && ` · ${item.page}`}</p></div><span>{new Date(item.createdAt).toLocaleDateString("zh-CN")}</span></div>{item.tags && <p className="lm-tags">{item.tags}</p>}<p className="lm-filename">{item.name}</p><div className="lm-actions"><button type="button" className="secondary" aria-expanded={preview === item.id} onClick={() => setPreview(preview === item.id ? null : item.id)}>{preview === item.id ? "收起" : "查看与下载"}</button><button type="button" className="secondary" disabled={busy} onClick={() => { setEditing(item); setFile(null); setTitle(item.title); setChapter(item.chapter); setTags(item.tags); setPage(item.page); setMessage(""); }}>编辑信息</button><button type="button" className="secondary" disabled={busy} onClick={() => void toggleArchive(item)}>{item.archived ? "恢复资料" : "归档隐藏"}</button></div>{preview === item.id && <MaterialPreview key={item.id} material={item} draftKey={draftKey} learnHref={learnHref} storage={storage} />}</article>)}</div>}
  </section>;
}

