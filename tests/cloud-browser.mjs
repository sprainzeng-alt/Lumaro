// Explicit API fixtures verify account UI wiring; this is not a hosted Supabase test.
import {build} from "esbuild";
import {createServer} from "node:http";
import {chromium,expect} from "@playwright/test";
import assert from "node:assert/strict";
const bundle=await build({
 stdin:{contents:'import React from "react";import{createRoot}from"react-dom/client";import{Tutor}from"./src/components/tutor";import{StudySession}from"./src/components/study-session";import{LocalMaterials}from"./src/components/local-materials";const view=new URLSearchParams(location.search).get("view");createRoot(document.getElementById("app")).render(view==="analysis"?<StudySession view="analysis" storage="account"/>:view==="materials"?<LocalMaterials storage="account"/>:<Tutor enabled={false} localNotebook={false} draftKey="question:test" currentUnit="sets"/>);',resolveDir:process.cwd(),loader:"tsx"},
 bundle:true,write:false,outfile:"test.js",platform:"browser",jsx:"automatic",
 define:{"process.env.NODE_ENV":'"production"',"process.env":"{}"},loader:{".woff":"dataurl",".woff2":"dataurl",".ttf":"dataurl"}
});
const js=bundle.outputFiles.find(f=>f.path.endsWith(".js")).text;
const server=createServer((req,res)=>{res.setHeader("Content-Type",req.url==="/test.js"?"text/javascript":"text/html");res.end(req.url==="/test.js"?js:'<!doctype html><meta charset="utf-8"><div id="app"></div><script src="/test.js"></script>');});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const browser=await chromium.launch({channel:"msedge",headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}), errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 let draft=null,notes=[],plan=null,library=[],failDraft=false;
 const files=new Map();
 const attempts=[{id:"33333333-3333-4333-8333-333333333333",topic:"sets",variant:0,selected:0,note:"原始步骤",cause:"",assisted:false,time:Date.now()-86400000,due:Date.now()-1,voided:false}];
 await page.route("**/api/**",async route=>{
  const r=route.request(),p=new URL(r.url()).pathname,m=r.method();
  const json=body=>route.fulfill({json:body});
  if(p==="/api/question-draft"){if(m==="GET" && failDraft)return route.fulfill({status:503,json:{error:"fixture unavailable"}});if(m==="PUT")draft=r.postDataJSON();if(m==="DELETE")draft=null;return json(m==="GET"?draft:{saved:true});}
  if(p==="/api/notebook"){if(m==="PUT"){const n=r.postDataJSON();notes=[n,...notes.filter(x=>x.id!==n.id)];}return json(m==="GET"?notes:{saved:true});}
  if(p==="/api/attempts"){
   if(m==="PATCH"){const input=r.postDataJSON();Object.assign(attempts[0],input,{correctedAt:Date.now()});return json({saved:true,attempt:attempts[0]});}
   return json(attempts);
  }
  if(p==="/api/review-plan"){if(m==="PUT")plan={...r.postDataJSON(),started:Date.now()};return json({plan,budget:15});}
  if(p==="/api/materials"){
   if(m==="POST"){
    const body=await new Request(r.url(),{method:m,headers:r.headers(),body:r.postDataBuffer()}).formData();
    const metadata=JSON.parse(body.get("metadata"));const file=body.get("file");
    library.push({...metadata,name:file.name,kind:"text",size:file.size,created_at:new Date().toISOString()});
    files.set(metadata.id,Buffer.from(await file.arrayBuffer()));return json({ok:true});
   }
   if(m==="PATCH"){const metadata=r.postDataJSON();Object.assign(library.find(x=>x.id===metadata.id),metadata);return json({ok:true});}
   return json({materials:library});
  }
  if(p.startsWith("/api/materials/"))return route.fulfill({body:files.get(p.split("/")[3]),contentType:"text/plain"});
  throw Error("Unexpected API "+p);
 });
 const base="http://127.0.0.1:"+server.address().port;
 await page.goto(base);
 await page.getByLabel("题干",{exact:true}).fill("求函数 f(x)=1/x 的定义域");
 await page.getByLabel("我的步骤或疑问").fill("分母不能为零");
 await page.getByRole("button",{name:"保存账号草稿"}).click();
 await expect(page.getByText("题干、图片、步骤和讲解已保存到账号。")).toBeVisible();
 assert.equal(draft.question,"求函数 f(x)=1/x 的定义域");
 await page.reload();
 await expect(page.getByLabel("我的步骤或疑问")).toHaveValue("分母不能为零");
 await page.getByLabel("关联专项").selectOption("sets");
 await page.getByLabel("错因或收获（选填）").fill("分母限制");
 await page.getByRole("button",{name:"确认归档此题"}).click();
 await expect(page.getByText("已归档到账号错题本。")).toBeVisible();
 assert.equal(notes.length,1);
 await page.goto(base+"?view=analysis");
 await expect(page.getByText("符合筛选的题目：1 条")).toBeVisible();
 const records=page.locator("section").filter({has:page.getByRole("heading",{name:"作答与错题记录",exact:true})});
 await records.locator("summary").first().click();
 await records.getByLabel("错因或收获",{exact:true}).fill("云端修正");
 await records.getByRole("button",{name:"保存归因修正"}).click();
 await expect(page.getByText("记录已更新，统计与复习建议已同步。")).toBeVisible();
 assert.equal(attempts[0].cause,"云端修正");
 await page.getByRole("button",{name:"生成复习建议"}).click();
 await page.getByRole("button",{name:"确认并保存计划"}).click();
 await expect(page.getByText("计划已确认。",{exact:true})).toBeVisible();
 assert.deepEqual(plan.items,["sets"]);
 await page.goto(base+"?view=materials");
 await page.locator("input[type=file]").setInputFiles({name:"云端函数.txt",mimeType:"text/plain",buffer:Buffer.from("函数定义：每个输入对应唯一输出。")});
 await page.getByRole("button",{name:"保存到账号",exact:true}).click();
 await expect(page.getByText("资料已保存到账号私有资料库。")).toBeVisible();
 await page.reload();
 await page.getByRole("button",{name:"查看与下载"}).click();
 await expect(page.locator(".lm-preview pre")).toContainText("唯一输出");
 await page.getByLabel("引用片段").fill("来自云端资料的引用");
 await page.getByRole("button",{name:"保存为题目草稿"}).click();
 await page.getByRole("button",{name:"确认覆盖草稿"}).click();
 await expect(page.getByText("引用草稿已保存。")).toBeVisible();
 assert.match(draft.question,/来自云端资料/);
 await page.getByRole("button",{name:"归档隐藏"}).click();
 await page.getByLabel("查看已归档资料").check();
 await expect(page.getByRole("heading",{name:"云端函数",exact:true})).toBeVisible();
 assert.equal(library[0].archived,true);
 failDraft=true;
 await page.goto(base);
 await expect(page.getByRole("button",{name:"重新读取账号草稿"})).toBeVisible();
 await expect(page.getByLabel("题干",{exact:true})).toBeDisabled();
 failDraft=false;
 await page.getByRole("button",{name:"重新读取账号草稿"}).click();
 await expect(page.getByLabel("题干",{exact:true})).toHaveValue(/来自云端资料/);
 assert.deepEqual(errors,[]);
 console.log("PASS: cloud draft save/reload, account notebook, attempt correction, confirmed review plan, private material upload/preview/archive/reference via explicit API fixtures.");
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
