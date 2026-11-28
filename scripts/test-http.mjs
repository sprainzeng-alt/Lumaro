import assert from 'node:assert/strict';
const base=process.argv[2]??'http://127.0.0.1:3000';
const cases=[
 ['/','数学学习工作台'],
 ['/profile','保存本机草稿'],
 ['/login','暂不能注册和登录'],
 ['/setup','连接你的学习空间'],
 ['/learn','尚未发送给AI'],
 ['/analysis','学习分析与复习']
];
for(const url of ['/materials','/materials/pep-a1?page=17','/materials/exam-2026?q=test']){
 const response=await fetch(base+url,{redirect:'manual'});
 assert.ok([307,308].includes(response.status),url);
 assert.equal(new URL(response.headers.get('location'),base).pathname,'/');
}
for(const [path,phrase,status=200] of cases){
 const response=await fetch(base+path);const body=await response.text();
 assert.equal(response.status,status,path);
 // Learn initial page describes no model cost; state message is only shown after saving.
 const expected=path==='/learn'?'拍照与文字问答':phrase;
 assert.ok(body.includes(expected),path+' missing expected content');
 console.log('PASS '+path);
}
console.log('HTTP checks only; browser interactions and actual Supabase auth are not covered.');
