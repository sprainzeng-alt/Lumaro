import { createHash } from "node:crypto";
import { sameOrigin } from "@/lib/request-origin";
import { materialMetadata, fileType, validFileHeader, boundedFormData, MATERIAL_LIMIT } from "@/lib/cloud-material-validation";
import { authenticatedClient, readSmallJson, ApiError, apiFailure } from "@/lib/server-request";
export const runtime = "nodejs";
const fields = "id,title,chapter,tags,page,name,kind,size,archived,created_at";
export async function GET() {
  try {
    const { db, user } = await authenticatedClient();
    const materials = [];
    for (let offset=0; ; offset+=500) {
      const {data,error}=await db.from("library_materials").select(fields).eq("user_id",user.id).order("created_at",{ascending:false}).order("id").range(offset,offset+499);
      if(error || !data) throw new ApiError(503,"资料读取失败，请稍后重试。");
      materials.push(...data); if(data.length<500) break;
    }
    return Response.json({materials},{headers:{"Cache-Control":"private, no-store"}});
  } catch(error) { return apiFailure(error); }
}
export async function POST(req: Request) {
  try {
    if(!sameOrigin(req)) throw new ApiError(403,"请求来源不受支持。");
    const {db,user}=await authenticatedClient();
    let form:FormData;
    try {form=await boundedFormData(req);} catch(e) {throw new ApiError(e instanceof RangeError?413:400,e instanceof RangeError?"文件超过20MB限制。":"上传格式不正确。");}
    let raw:unknown;try{raw=JSON.parse(String(form.get("metadata")??"null"));}catch{throw new ApiError(400,"资料信息格式不正确。");}
    const metadata=materialMetadata.safeParse(raw), file=form.get("file");
    if(!metadata.success || !(file instanceof File)||!file.size||file.size>MATERIAL_LIMIT||file.name.length>255)
      throw new ApiError(400,"资料信息或文件格式不正确。");
    const type=fileType(file.name);
    if(!type||!(await validFileHeader(file,type.mime))) throw new ApiError(400,"不支持的文件类型或文件内容无效。");
    const existing=await db.from("library_materials").select("id").eq("user_id",user.id).eq("id",metadata.data.id).maybeSingle();
    if(existing.error) throw new ApiError(503,"无法检查上传状态，请重试。");
    if(existing.data) return Response.json({ok:true});
    const object_path=user.id+"/"+metadata.data.id;
    const bucket=db.storage.from("library-private");
    const upload=await bucket.upload(object_path,file,{contentType:type.mime,upsert:false});
    if(upload.error) {
      // A previous attempt may have uploaded the original before metadata failed.
      // Only resume it when the same account's original has identical bytes.
      const previous=await bucket.download(object_path);
      if(previous.error||!previous.data) throw new ApiError(503,"原件上传失败，请检查网络后重试。");
      const digest=async (blob:Blob)=>createHash("sha256").update(new Uint8Array(await blob.arrayBuffer())).digest("hex");
      if(previous.data.size!==file.size || await digest(previous.data)!==await digest(file)) throw new ApiError(409,"上传编号已被另一份文件使用，请重新选择文件。");
    }
    const {error}=await db.from("library_materials").upsert({...metadata.data,user_id:user.id,name:file.name,kind:type.kind,size:file.size,object_path},{onConflict:"user_id,id",ignoreDuplicates:true});
    if(error) throw new ApiError(503,"原件已上传，资料信息尚未保存。请保留当前文件并重试。");
    return Response.json({ok:true});
  }catch(error){return apiFailure(error);}
}
export async function PATCH(req: Request) {
  try {
    if(!sameOrigin(req)) throw new ApiError(403,"请求来源不受支持。");
    const {db,user}=await authenticatedClient();
    const parsed=materialMetadata.safeParse(await readSmallJson(req));
    if(!parsed.success) throw new ApiError(400,"资料信息格式不正确。");
    const {id,...metadata}=parsed.data;
    const {data,error}=await db.from("library_materials").update(metadata).eq("user_id",user.id).eq("id",id).select("id").maybeSingle();
    if(error) throw new ApiError(503,"保存失败，请稍后重试。");
    if(!data) throw new ApiError(404,"资料不存在。");
    return Response.json({ok:true});
  }catch(error){return apiFailure(error);}
}
