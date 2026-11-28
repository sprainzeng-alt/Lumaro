// Run with: node --env-file=.env.local scripts/import-corpus.mjs
// Private import only. Never accepts a user_id from a web request.
import {createClient} from '@supabase/supabase-js';
import {sources,readPages} from './corpus-utils.mjs';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
const owner=process.env.CORPUS_OWNER_ID;
if(!url||!key||!owner)throw new Error('Set Supabase URL, service role key, and CORPUS_OWNER_ID in .env.local. Never put keys in command arguments.');
if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(owner))throw new Error('Invalid owner UUID');
const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const {data:account,error:accountError}=await client.auth.admin.getUserById(owner);
if(accountError||!account.user)throw new Error('Owner account not found. Import aborted.');
for(const s of sources){
 const pages=await readPages(s.id);
 const {error}=await client.from('materials').upsert({user_id:owner,source_key:s.id,title:s.title,kind:s.kind,library_file_id:s.libraryId,page_count:s.pages,status:'extracted_needs_math_review'},{onConflict:'user_id,source_key',ignoreDuplicates:true});
 if(error)throw new Error('Material import failed: '+error.code);
 // Ignore conflicts to preserve any later manual formula corrections.
 for(let i=0;i<pages.length;i+=30){
 const {error:e}=await client.from('material_chunks').upsert(pages.slice(i,i+30).map(p=>({user_id:owner,source_key:s.id,page:p.page,text:p.text,needs_math_review:true})),{onConflict:'user_id,source_key,page',ignoreDuplicates:true});
 if(e)throw new Error('Page import failed: '+e.code+'; rerun safely to resume');
 }
 console.log(s.id+': '+pages.length+' private pages imported; formula review still required.');
}
