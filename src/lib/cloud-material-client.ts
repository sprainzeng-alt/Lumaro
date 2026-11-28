import type { LocalMaterial } from "./local-material-store";
async function result(response: Response) {
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || "云端资料操作失败，请重试。");
  return value;
}
export async function listCloudMaterials(): Promise<LocalMaterial[]> {
  const data = await result(await fetch("/api/materials", { cache: "no-store" }));
  return data.materials.map((row: Omit<LocalMaterial, "blob" | "createdAt"> & { created_at: string }) => ({
    ...row, createdAt: row.created_at, blob: new Blob(),
  }));
}
export async function saveCloudMaterial(item: LocalMaterial, create = false) {
  const metadata = { id:item.id,title:item.title,chapter:item.chapter,tags:item.tags,page:item.page,archived:!!item.archived };
  if (create) {
    const form = new FormData();
    form.set("metadata", JSON.stringify(metadata));
    form.set("file", item.blob, item.name);
    return result(await fetch("/api/materials", { method:"POST",body:form }));
  }
  return result(await fetch("/api/materials", { method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(metadata) }));
}
export async function cloudMaterialBlob(id: string): Promise<Blob> {
  const response = await fetch("/api/materials/" + encodeURIComponent(id) + "/file", { cache: "no-store" });
  if (!response.ok) { await result(response); throw new Error("原件读取失败。"); }
  return response.blob();
}
