import assert from "node:assert/strict";
import test from "node:test";
import { readDeviceAttempts, readAllDeviceAttempts, isAttempt } from "../src/lib/attempt-storage.ts";
const row = { id: "one", topic: "sets", variant: 0, selected: 1, note: "", cause: "", assisted: false, time: 10, due: 100 };
function storage(values: Record<string,string>) { const keys=Object.keys(values);return {length:keys.length,key:(i:number)=>keys[i],getItem:(key:string)=>values[key]}; }
test("isolates damaged records, rejects mismatched IDs and sorts real evidence",()=>{
 const result=readDeviceAttempts(storage({"zhizao-attempt-v2:broken":"{", "zhizao-attempt-v2:one":JSON.stringify(row), "zhizao-attempt-v2:two":JSON.stringify({...row,id:"two",time:20}),"zhizao-attempt-v2:fake":JSON.stringify(row)}));
 assert.deepEqual(result.map(a=>a.id),["two","one"]);
});
test("voided attempts remain recoverable but do not affect mastery or schedules",()=>{
 const source=storage({"zhizao-attempt-v2:one":JSON.stringify({...row,voided:true})});assert.equal(readDeviceAttempts(source).length,0);assert.equal(readAllDeviceAttempts(source).length,1);
});
test("validates fields used by rendering and exercise lookups",()=>{
 for(const patch of [{selected:4},{selected:-1},{variant:1000},{topic:"unknown"},{time:NaN},{due:null},{assisted:"false"},{note:null}]) assert.equal(isAttempt({...row,...patch}),false);
 assert.equal(isAttempt(row),true);
});
