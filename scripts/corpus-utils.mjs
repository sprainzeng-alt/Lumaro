import {readFile} from 'node:fs/promises';
export const sources=[
 {id:'pep-a1',title:'数学 人教版A 必修第一册（文件标注2019版）',kind:'textbook',pages:270,libraryId:'libfile_87ada70e56a481919f5b27157121daa2'},
 {id:'exam-2026',title:'2026高一真题分类汇编',kind:'practice',pages:96,libraryId:'libfile_4e01e2af315c81918ffe9ab84ef35375'}
];
export async function readPages(id){
 const data=JSON.parse(await readFile(new URL('../private-data/'+id+'.json',import.meta.url),'utf8'));
 const pages=[];
 for(const part of data.parts){let current;for(const item of part.content){if(typeof item!=='string')continue;
 const m=item.match(/^<PARSED TEXT FOR PAGE: (\d+) \/ \d+>$/);
 if(m){current={page:Number(m[1]),text:''};pages.push(current);}else if(current)current.text+=(current.text?'\n':'')+item;
 }}
 return [...new Map(pages.map(p=>[p.page,p])).values()].sort((a,b)=>a.page-b.page);
}
