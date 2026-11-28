// Route-handler contract tests use an explicit in-memory Supabase client fixture.
import { build } from "esbuild";
import assert from "node:assert/strict";
const owner="11111111-1111-4111-8111-111111111111", id="33333333-3333-4333-8333-333333333333";
let checks=0;
async function loadRoute(file) {
 const bundle=await build({entryPoints:[file],bundle:true,write:false,format:"esm",platform:"node",plugins:[{
  name:"test-auth",setup(b){b.onResolve({filter:/supabase\/server$/},()=>({path:"auth",namespace:"fixture"}));b.onLoad({filter:/.*/,namespace:"fixture"},()=>({contents:"export const createClient = async () => globalThis.__lumoraTestClient;"}));}
 }]});
 return import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
}
const attempts=await loadRoute("src/app/api/attempts/route.ts"), plans=await loadRoute("src/app/api/review-plan/route.ts");
const notebook=await loadRoute("src/app/api/notebook/route.ts"), drafts=await loadRoute("src/app/api/question-draft/route.ts");
const materials=await loadRoute("src/app/api/materials/route.ts");
function fixture(responses=[],user={id:owner}) {
 const calls=[];
 const db={auth:{getUser:async()=>({data:{user},error:null})},from(table){
  const q={table,filters:[],operation:"select"};
  const builder={};
  for(const method of ["select","order","range","limit","eq","update","upsert","insert","delete"]) builder[method]=(...args)=>{
   if(method==="eq")q.filters.push(args);
   if(["update","upsert","insert","delete"].includes(method)){q.operation=method;q.payload=args[0];}
   return builder;
  };
  const finish=async()=>{calls.push(q);const value=responses.shift();if(value===undefined)throw Error("Unexpected query "+table);return typeof value==="function"?value(q):value;};
  builder.then=(resolve,reject)=>finish().then(resolve,reject);
  builder.single=builder.maybeSingle=finish;
  return builder;
 }};
 globalThis.__lumoraTestClient=db;return {db,calls};
}
function request(path,method,body,origin="https://lumora.test") {
 return new Request("https://lumora.test"+path,{method,headers:{"origin":origin,"host":"lumora.test","content-type":"application/json"},
 body:body===undefined?undefined:typeof body==="string"?body:JSON.stringify(body)});
}
async function status(response,expected){assert.equal(response.status,expected,await response.clone().text());checks++;}
globalThis.__lumoraTestClient=null;
await status(await attempts.GET(),503);
fixture([],null);await status(await attempts.GET(),401);
fixture();await status(await attempts.PATCH(request("/api/attempts","PATCH",{},"https://attacker.test")),403);
fixture();await status(await attempts.POST(request("/api/attempts","POST","{broken")),400);
fixture();await status(await attempts.PATCH(request("/api/attempts","PATCH",{id,cause:"x",voided:false,user_id:owner})),400);
fixture();await status(await attempts.POST(request("/api/attempts","POST","x".repeat(17000))),413);
let f=fixture([{data:null,error:null}]);
await status(await attempts.PATCH(request("/api/attempts","PATCH",{id,cause:"corrected",voided:true})),404);
assert.deepEqual(f.calls[0].filters,[["user_id",owner],["id",id]]);checks++;
const input={id,topic:"model",variant:0,selected:1,note:"work",cause:"",assisted:false,time:1,due:2};
let saved;
f=fixture([{data:null,error:null},{data:[],error:null},q=>{saved={...q.payload,voided:false,correctedAt:null};return {error:null};},()=>({data:saved,error:null})]);
const created=await attempts.POST(request("/api/attempts","POST",input));await status(created,200);
assert.ok(saved.time>input.time && saved.due>saved.time);assert.equal(saved.user_id,owner);checks+=2;
f=fixture([{data:saved,error:null}]);
await status(await attempts.POST(request("/api/attempts","POST",input)),200);
assert.equal(f.calls.length,1);checks++;
const day=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
fixture([{data:{daily_minutes:5},error:null}]);
await status(await plans.PUT(request("/api/review-plan","PUT",{items:["sets","model"],scheduledFor:day,minutes:10})),400);
f=fixture([{data:{daily_minutes:15},error:null},{error:null}]);
await status(await plans.PUT(request("/api/review-plan","PUT",{items:["sets"],scheduledFor:day,minutes:10})),200);
assert.equal(f.calls[1].payload.user_id,owner);checks++;
const draft={question:"题干",work:"",photos:[],scope:"集合",mode:"提示",reply:""};
fixture([{error:null}]);await status(await drafts.PUT(request("/api/question-draft","PUT",draft)),200);
f=fixture([{error:null}]);await status(await drafts.DELETE(request("/api/question-draft","DELETE")),200);
assert.deepEqual(f.calls[0].filters,[["user_id",owner]]);checks++;
fixture();await status(await notebook.PUT(request("/api/notebook","PUT",{...draft,id,time:1,topic:"sets",cause:"",user_id:owner})),400);
fixture([{error:null}]);await status(await notebook.PUT(request("/api/notebook","PUT",{...draft,id,time:1,topic:"sets",cause:""})),200);
globalThis.__lumoraTestClient={auth:{getUser:async()=>{throw Error("private details");}}};
await status(await drafts.GET(),503);
fixture();
const malformed=new FormData();malformed.set("metadata","{broken");malformed.set("file",new Blob(["hello"]),"note.txt");
await status(await materials.POST(new Request("https://lumora.test/api/materials",{method:"POST",headers:{origin:"https://lumora.test",host:"lumora.test"},body:malformed})),400);
f=fixture([{data:[],error:null}]);await status(await materials.GET(),200);assert.deepEqual(f.calls[0].filters,[["user_id",owner]]);checks++;
fixture();await status(await materials.PATCH(request("/api/materials","PATCH",{id:"../escape",title:"x",chapter:"",tags:"",page:"",archived:false})),400);
console.log("PASS: "+checks+" route contract/auth/validation/idempotence/server-time checks with explicit Supabase fixtures.");
