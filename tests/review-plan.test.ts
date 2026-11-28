import assert from "node:assert/strict";
import test from "node:test";
import {parseReviewPlan,isPlanDate,isPlanTaskComplete,validPlanDraft} from "../src/lib/review-plan.ts";
const now = new Date("2026-11-28T12:00:00");
const plan={started:now.getTime(),items:["sets" as const],scheduledFor:"2026-11-29",minutes:5};
test("validates real local calendar dates, stored plans and legacy shape",()=>{
 assert.equal(isPlanDate(""),false);assert.equal(isPlanDate("2026-02-30"),false);assert.equal(isPlanDate("2028-02-29"),true);
 assert.ok(parseReviewPlan({started:now.getTime(),items:["sets"]}));
 for(const patch of [{items:[]},{items:["sets","sets"]},{scheduledFor:""},{scheduledFor:"2026-13-01"},{minutes:4},{items:["sets","cases"],minutes:5},{started:1e30}])assert.equal(parseReviewPlan({...plan,...patch}),null);
});
test("future planned tasks require evidence after both confirmation and scheduled date",()=>{
 const row={id:"x",topic:"sets" as const,variant:0,selected:1,note:"",cause:"",assisted:false,time:now.getTime()+1000,due:now.getTime()+86400000};
 assert.equal(isPlanTaskComplete(plan,"sets",[row]),false);
 assert.equal(isPlanTaskComplete(plan,"sets",[{...row,time:new Date("2026-11-29T00:00:00").getTime()}]),true);
 assert.equal(isPlanTaskComplete(plan,"sets",[{...row,time:new Date("2026-11-29T00:00:00").getTime(),voided:true}]),false);
});
test("drafts cannot exceed personal time budget or accept blank/past dates",()=>{
 assert.equal(validPlanDraft(["sets"],"2026-11-28",5,5,now),true);
 assert.equal(validPlanDraft(["sets"],"",5,5,now),false);
 assert.equal(validPlanDraft(["sets"],"2026-11-27",5,5,now),false);
 assert.equal(validPlanDraft(["sets","cases"],"2026-11-28",10,5,now),false);
 assert.equal(validPlanDraft(["sets","cases"],"2026-11-28",5,15,now),false);
});
