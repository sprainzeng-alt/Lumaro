export type LocalMaterial = {
  archived?: boolean;
  id: string; title: string; chapter: string; tags: string; page: string;
  name: string; kind: "image" | "text" | "pdf"; size: number; createdAt: string; blob: Blob;
};
export const MATERIAL_MAX_SIZE = 20 * 1024 * 1024;
export const MATERIAL_CHANGE_EVENT = "lumora-materials-changed";
export function subscribeMaterials(callback: () => void) {
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(MATERIAL_CHANGE_EVENT);
  if (channel) channel.onmessage = callback;
  window.addEventListener(MATERIAL_CHANGE_EVENT, callback);
  window.addEventListener("focus", callback);
  return () => { channel?.close(); window.removeEventListener(MATERIAL_CHANGE_EVENT, callback); window.removeEventListener("focus", callback); };
}
export function materialKind(name: string): LocalMaterial["kind"] | null {
  if (/\.(png|jpe?g|webp|gif)$/i.test(name)) return "image";
  if (/\.(txt|md)$/i.test(name)) return "text";
  if (/\.pdf$/i.test(name)) return "pdf";
  return null;
}
async function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") throw new Error("此浏览器不支持本机资料保存，请换用支持 IndexedDB 的浏览器。");
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("lumora-materials", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("materials", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("无法打开本机资料库，请检查浏览器存储权限。"));
    request.onblocked = () => reject(new Error("资料库被其他页面占用，请关闭其他 Lumora 页面后重试。"));
  });
}
export async function listMaterials(): Promise<LocalMaterial[]> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction("materials", "readonly").objectStore("materials").getAll();
      request.onsuccess = () => resolve((request.result as LocalMaterial[]).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      request.onerror = () => reject(new Error("读取资料失败，请重试。"));
    });
  } finally { db.close(); }
}
export async function saveMaterial(material: LocalMaterial): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("materials", "readwrite");
      tx.objectStore("materials").put(material);
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => reject(new Error("保存失败，可能是本机空间不足或浏览器禁止存储。请保留原文件后重试。"));
    });
    window.dispatchEvent(new Event(MATERIAL_CHANGE_EVENT));
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(MATERIAL_CHANGE_EVENT);
      channel.postMessage("changed"); channel.close();
    }
  } finally { db.close(); }
}
