"use client";
import { localId } from "@/lib/local-id";
import { useRef, useState } from "react";
export type Photo = { id: string; original: string; view: string };
async function loadImage(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}
function sample(
  img: HTMLImageElement,
  x = 0,
  y = 0,
  w = img.width,
  h = img.height,
) {
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, 1500 / Math.max(w, h));
  canvas.width = Math.max(1, Math.round(w * ratio));
  canvas.height = Math.max(1, Math.round(h * ratio));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error();
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, x, y, w, h, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}
export function PhotoInput({
  photos,
  onChange,
  disabled = false,
  onBusyChange,
}: {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const processing = useRef(false);
  const [failedImages, setFailedImages] = useState<Record<string, string>>({});
  const [dragging, setDragging] = useState(false);
  function processingState(value: boolean) {
    processing.current = value;
    setBusy(value);
    onBusyChange?.(value);
  }
  const [box, setBox] = useState<{
    id: string;
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const start = useRef<{ id: string; x: number; y: number } | null>(null);
  async function add(files: FileList | File[] | null) {
    if (disabled || processing.current) return;
    if (!files?.length) return;
    if (photos.length + files.length > 5) {
      setMessage("每次最多5张图片。");
      return;
    }
    processingState(true);
    setMessage("");
    try {
      const next: Photo[] = [];
      for (const file of Array.from(files)) {
        if (
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > 10 * 1024 * 1024
        )
          throw Error("请选择10 MB以内的JPG、PNG或WebP。");
        const url = URL.createObjectURL(file);
        try {
          const image = sample(await loadImage(url));
          next.push({ id: localId(), original: image, view: image });
        } finally {
          URL.revokeObjectURL(url);
        }
      }
      onChange([...photos, ...next]);
      setMessage(`已添加${next.length}张图片。请检查公式和文字是否清晰。`);
    } catch (e) {
      setMessage(e instanceof Error && e.message.startsWith("请选择") ? e.message : "无法读取图片，请换用未损坏的JPG、PNG或WebP图片。原有图片已保留。");
    } finally {
      processingState(false);
    }
  }
  function pos(e: React.PointerEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  }
  async function crop(photo: Photo) {
    if (disabled || processing.current || !box || box.id !== photo.id) return;
    processingState(true);
    try {
      const img = await loadImage(photo.view);
      const cut = sample(
        img,
        box.x * img.width,
        box.y * img.height,
        box.w * img.width,
        box.h * img.height,
      );
      onChange(
        photos.map((p) => (p.id === photo.id ? { ...p, view: cut } : p)),
      );
      setBox(null);
    } catch {
      setMessage("裁剪失败，请重新选择图片。");
    } finally {
      processingState(false);
    }
  }
  return (
    <fieldset disabled={busy || disabled} aria-busy={busy}
      onPaste={(e) => {
        const images = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
        if (images.length) { e.preventDefault(); void add(images); }
      }}
      onDragOver={(e) => { e.preventDefault(); if (!disabled && !busy) setDragging(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); void add(e.dataTransfer.files); }}
      style={dragging ? { outline: "2px dashed currentColor", outlineOffset: 4 } : undefined}
    >
      <legend>题目图片</legend>
      <p>最多5张，每张10 MB以内。支持JPG、PNG、WebP；也可拖入图片，或聚焦此区域后粘贴截图。</p>
      <div tabIndex={disabled || busy ? -1 : 0} role="group" aria-label="图片粘贴区域" style={{ padding: "12px", border: "1px dashed var(--border, #555)", borderRadius: 10, marginBottom: 16 }}>
        {dragging ? "松开即可添加图片" : "点击此处后粘贴截图，或将图片拖到这里"}
      </div>
      <div className="button-row">
        <label>
          从相册选图
          <input
            aria-label="从相册选图"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <label>
          拍照
          <input
            type="file"
            capture="environment"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {photos.length > 0 && (
        <p>拖动框选题目，再点「裁剪选区」。按图片顺序识别。</p>
      )}
      {photos.map((p, i) => (
        <div className="photo-item" key={p.id}>
          <div
            className="crop-surface"
            onPointerDown={(e) => {
              if (disabled || busy || failedImages[p.id] === p.view) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = { id: p.id, ...pos(e) };
              setBox(null);
            }}
            onPointerMove={(e) => {
              const a = start.current;
              if (a?.id !== p.id) return;
              const b = pos(e);
              setBox({
                id: p.id,
                x: Math.min(a.x, b.x),
                y: Math.min(a.y, b.y),
                w: Math.abs(a.x - b.x),
                h: Math.abs(a.y - b.y),
              });
            }}
            onPointerUp={() => {
              start.current = null;
            }}
            onPointerCancel={() => {
              start.current = null;
              setBox(null);
            }}
          >
            <img src={p.view} draggable={false} alt={"题图 " + (i + 1)} onError={() => setFailedImages((prev) => ({ ...prev, [p.id]: p.view }))} />
            {box?.id === p.id && (
              <i
                style={{
                  left: box.x * 100 + "%",
                  top: box.y * 100 + "%",
                  width: box.w * 100 + "%",
                  height: box.h * 100 + "%",
                }}
              />
            )}
          </div>
          {failedImages[p.id] === p.view && <p role="alert">图{i + 1}加载失败，请恢复整图或移除后重新添加。</p>}
          <div className="button-row">
            <b>图 {i + 1}</b>
            <button
              type="button"
              disabled={failedImages[p.id] === p.view || box?.id !== p.id || box.w < 0.02 || box.h < 0.02}
              onClick={() => void crop(p)}
            >
              裁剪选区
            </button>
            <button
              type="button"
              disabled={p.view === p.original}
              onClick={() => {
                setBox(null);
                onChange(
                  photos.map((s) =>
                    s.id === p.id ? { ...s, view: s.original } : s,
                  ),
                );
              }}
            >
              恢复整图
            </button>
            <button
              type="button"
              disabled={i === 0}
              onClick={() => {
                const next = [...photos];
                [next[i], next[i - 1]] = [next[i - 1], next[i]];
                onChange(next);
              }}
            >
              上移
            </button>
            <button type="button" disabled={i === photos.length - 1} aria-label={`将图${i + 1}下移`} onClick={() => {
              const next = [...photos];
              [next[i], next[i + 1]] = [next[i + 1], next[i]];
              onChange(next);
            }}>下移</button>
            <button
              type="button"
              onClick={() => onChange(photos.filter((s) => s.id !== p.id))}
            >
              移除
            </button>
          </div>
        </div>
      ))}
      <span role="status" aria-live="polite">{busy ? "正在处理图片…" : message}</span>
    </fieldset>
  );
}
