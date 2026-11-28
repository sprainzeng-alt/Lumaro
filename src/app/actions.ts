'use server';
import { createClient } from '@/lib/supabase/server';
import { profileSchema } from '@/lib/profile-schema';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
export type ActionState = {error?:string; success?:string};
export async function authenticate(_state:ActionState,form:FormData):Promise<ActionState>{
  const client=await createClient();
  if(!client)return {error:'尚未连接云数据库，请先完成连接设置。'};
  const email=String(form.get('email')??'').trim();
  const password=String(form.get('password')??'');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<8||password.length>128)return {error:'请输入有效邮箱和8–128位密码。'};
  try{
    if(form.get('mode')==='signup'){
      const {error}=await client.auth.signUp({email,password});
      if(error)return {error:'注册未完成，请检查账号信息或稍后重试。'};
      return {success:'注册请求已提交。若启用了邮箱验证，请完成邮箱验证后登录。'};
    }
    const {error}=await client.auth.signInWithPassword({email,password});
    if(error)return {error:'登录未成功，请检查邮箱、密码和邮箱验证状态。'};
  }catch{return {error:'无法连接登录服务，请稍后重试。'};}
  redirect('/profile');
}
export async function signOut(){const client=await createClient();if(client)await client.auth.signOut();redirect('/login');}
export async function saveProfile(_state:ActionState,form:FormData):Promise<ActionState>{
  const parsed=profileSchema.safeParse({nickname:form.get('nickname'),grade:form.get('grade'),textbook:form.get('textbook'),current_unit:form.get('current_unit'),subjects:form.getAll('subjects'),daily_minutes:form.get('daily_minutes')});
  if(!parsed.success)return {error:parsed.error.issues[0].message};
  const client=await createClient();if(!client)return {error:'云数据库未配置，尚未保存。'};
  try{
    const {data:{user},error:authError}=await client.auth.getUser();
    if(authError||!user)return {error:'请先登录后保存学习档案。'};
    const {error}=await client.from('profiles').upsert({user_id:user.id,...parsed.data,timezone:'Asia/Shanghai'});
    if(error)return {error:'保存未完成，请确认数据库迁移已执行，再重试。'};
    revalidatePath('/');revalidatePath('/profile');return {success:'学习档案已保存到你的账号。'};
  }catch{return {error:'连接中断，档案未确认保存，请重试。'};}
}
