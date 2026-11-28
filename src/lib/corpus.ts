import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { findMaterial, chapterAt } from './catalog';
import { createClient, cloudConfigured } from './supabase/server';
export type SourcePage={page:number;text:string;chapter?:string;needsMathReview:boolean};
export async function getSourcePages(id:string):Promise<{pages:SourcePage[];mode:'local'|'cloud'|'locked';error?:string}>{
  const material=findMaterial(id);if(!material)return {pages:[],mode:'locked',error:'资料不存在'};
  if(cloudConfigured()){
    const client=(await createClient())!;
    const {data:{user}}=await client.auth.getUser();
    if(!user)return {pages:[],mode:'locked',error:'登录后查看你的私有资料。'};
    const {data,error}=await client.from('material_chunks').select('page,text,needs_math_review').eq('user_id',user.id).eq('source_key',id).order('page');
    if(error)return {pages:[],mode:'locked',error:'资料读取失败，请检查数据库配置。'};
    return {pages:(data??[]).map(p=>({page:p.page,text:p.text,needsMathReview:p.needs_math_review,chapter:chapterAt(material,p.page)?.id})),mode:'cloud'};
  }
  if(process.env.NODE_ENV==='production'||process.env.LOCAL_CORPUS_PREVIEW!=='true')return {pages:[],mode:'locked',error:'当前仅录入资料目录。连接账号后可查看正文，或在本机开发模式启用私有资料预览。'};
  try{
    const parsed=JSON.parse(await readFile(path.join(process.cwd(),'private-data',`${id}.json`),'utf8'));
    const pages:SourcePage[]=[];
    for(const part of parsed.parts){let current:SourcePage|undefined;
      for(const item of part.content){if(typeof item!=='string')continue;
        const match=item.match(/^<PARSED TEXT FOR PAGE: (\d+) \/ \d+>$/);
        if(match){current={page:Number(match[1]),text:'',needsMathReview:true,chapter:chapterAt(material,Number(match[1]))?.id};pages.push(current);}
        else if(current)current.text+=(current.text?'\n':'')+item;
      }
    }
    return {pages:Array.from(new Map(pages.map(p=>[p.page,p])).values()).sort((a,b)=>a.page-b.page),mode:'local'};
  }catch{return {pages:[],mode:'locked',error:'本机资料文本暂不可用，请重新执行资料导入。'};}
}
