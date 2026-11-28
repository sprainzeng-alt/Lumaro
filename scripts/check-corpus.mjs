import {sources,readPages} from './corpus-utils.mjs';
import assert from 'node:assert/strict';
for(const s of sources){
 const pages=await readPages(s.id);assert.ok(pages.length>0);
 assert.ok(pages.every(p=>p.page>=1&&p.page<=s.pages));
 const missing=Array.from({length:s.pages},(_,i)=>i+1).filter(n=>!pages.some(p=>p.page===n));
 assert.deepEqual(missing,s.id==='pep-a1'?[268,269]:[]);
 assert.ok(pages.some(p=>p.text.includes('集合')));
 console.log(JSON.stringify({source:s.id,totalPages:s.pages,extractedPages:pages.length,noTextPages:missing,formulaReview:'required'}));
}
