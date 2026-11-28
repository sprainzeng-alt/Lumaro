import {saveProfile} from '@/app/actions';
import Link from 'next/link';
import { ProfileForm } from '@/components/profile-form';
import { createClient } from '@/lib/supabase/server';
import { profileSchema } from '@/lib/profile-schema';
export const dynamic='force-dynamic';
export default async function Profile(){const client=await createClient();let initial;let canSave=false;let error='';if(client){try{const {data:{user}}=await client.auth.getUser();canSave=!!user;if(user){const {data,error:queryError}=await client.from('profiles').select('*').eq('user_id',user.id).maybeSingle();if(queryError)error='云端档案暂时无法读取。请检查连接和数据库迁移后再保存。';if(data){const parsed=profileSchema.safeParse(data);if(parsed.success)initial=parsed.data;else error='现有档案格式需要迁移，请先修复数据再编辑。';}}}catch{error='暂时无法连接账号服务。';}}return <><div className="page-heading"><div><div className="eyebrow">LEARNING PROFILE</div><h1>让AI了解你的学习</h1><p>只填写有用的信息，之后可以随时修改。</p></div></div>{!canSave&&<div className="notice">你还未登录云端账号。可以先保存本机草稿，或 <Link href="/login">前往登录</Link>。</div>}{error?<div className="notice error">{error}</div>:<ProfileForm saveAction={saveProfile} initial={initial} canSave={canSave}/>}</>;}
