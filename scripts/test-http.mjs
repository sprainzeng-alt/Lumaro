import assert from "node:assert/strict";
const base=process.argv[2]??"http://127.0.0.1:3000";
for(const [path,phrase] of [["/","每一次思考"],["/profile","保存本机草稿"],["/login","暂不能注册和登录"],["/setup","连接你的学习空间"],["/learn","拍照与文字问答"],["/analysis","学习分析与复习"],["/materials","我的资料库"]]){
 const response=await fetch(base+path);assert.equal(response.status,200,path);assert.ok((await response.text()).includes(phrase),path);console.log("PASS "+path);
}
for(const path of ["/api/attempts","/api/review-plan","/api/question-draft","/api/notebook","/api/materials"]){
 const response=await fetch(base+path);assert.ok([401,503].includes(response.status),path);assert.equal(typeof (await response.json()).error,"string");
}
const denied=await fetch(base+"/api/attempts",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
assert.equal(denied.status,403);
console.log("PASS: unconfigured production pages and closed cloud API boundaries. This does not test hosted accounts.");
