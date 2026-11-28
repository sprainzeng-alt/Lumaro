import Link from 'next/link';
import { AuthForm } from '@/components/auth-form';
import { cloudConfigured, createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/actions';
export const dynamic='force-dynamic';
export default async function Login(){const configured=cloudConfigured();const client=await createClient();const user=client?(await client.auth.getUser()).data.user:null;return <><div className="page-heading"><div><div className="eyebrow">YOUR PRIVATE SPACE</div><h1>保存每一次进步</h1><p>登录后，学习档案和记录只属于你的账号。</p></div></div>{!configured&&<div className="notice">云数据库尚未配置，暂不能注册和登录。<Link href="/setup">查看连接步骤 →</Link></div>}{user?<section className="panel auth-form"><h2>你已登录</h2><p>{user.email}</p><Link className="button" href="/profile">查看学习档案</Link><form action={signOut}><button className="button outline">退出登录</button></form></section>:<AuthForm configured={configured}/>}</>;}
