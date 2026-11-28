import { createClient } from '@/lib/supabase/server';
async function getFile(_req:Request,ctx:{params:Promise<{id:string}>}){
 const db=await createClient();if(!db)return Response.json({error:'云端资料库尚未配置。'},{status:503});
 const {data:{user}}=await db.auth.getUser();if(!user)return Response.json({error:'请先登录。'},{status:401});
 const {id}=await ctx.params;
 const {data,error}=await db.from('library_materials').select('object_path,name').eq('id',id).eq('user_id',user.id).maybeSingle();
 if(error)return Response.json({error:'读取失败，请稍后重试。'},{status:503});
 if(!data)return Response.json({error:'资料不存在。'},{status:404});
 const file=await db.storage.from('library-private').download(data.object_path);
 if(file.error||!file.data)return Response.json({error:'原件读取失败。'},{status:503});
 return new Response(file.data,{headers:{'Content-Type':file.data.type||'application/octet-stream','Cache-Control':'private, no-store','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(data.name),'X-Content-Type-Options':'nosniff'}});
}

export async function GET(req:Request,ctx:{params:Promise<{id:string}>}) { try {return await getFile(req,ctx);} catch {return Response.json({error:"原件读取失败，请稍后重试。"},{status:503,headers:{"Cache-Control":"private, no-store"}});} }
