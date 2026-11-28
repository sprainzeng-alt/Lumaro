import { z } from 'zod';
export const materialMetadata = z.object({
 id: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
 title: z.string().trim().min(1).max(120), chapter: z.string().max(80),
 tags: z.string().max(160), page: z.string().max(60), archived: z.boolean(),
}).strict();
export const MATERIAL_LIMIT = 20 * 1024 * 1024;
export function fileType(name: string): {kind: 'image'|'text'|'pdf'; mime: string} | null {
 const ext=name.split('.').pop()?.toLowerCase();
 const types: Record<string,{kind:'image'|'text'|'pdf';mime:string}> = {
 jpg:{kind:'image',mime:'image/jpeg'},jpeg:{kind:'image',mime:'image/jpeg'},png:{kind:'image',mime:'image/png'},webp:{kind:'image',mime:'image/webp'},gif:{kind:'image',mime:'image/gif'},
 txt:{kind:'text',mime:'text/plain'},md:{kind:'text',mime:'text/markdown'},pdf:{kind:'pdf',mime:'application/pdf'},
 };
 return types[ext??''] ?? null;
}
export async function validFileHeader(file: Blob, mime: string) {
 const bytes = new Uint8Array(await file.slice(0,1024).arrayBuffer());
 const ascii = new TextDecoder().decode(bytes);
 if(mime==='application/pdf') return ascii.startsWith('%PDF-');
 if(mime==='image/jpeg') return bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
 if(mime==='image/png') return [137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b);
 if(mime==='image/gif') return ascii.startsWith('GIF87a')||ascii.startsWith('GIF89a');
 if(mime==='image/webp') return ascii.startsWith('RIFF')&&ascii.slice(8,12)==='WEBP';
 return true;
}
export async function boundedFormData(req: Request) {
 const max = MATERIAL_LIMIT+32768;
 if(Number(req.headers.get('content-length'))>max) throw new RangeError();
 const reader=req.body?.getReader(); if(!reader) throw new Error();
 const chunks: Uint8Array[]=[]; let total=0;
 try { while(true) { const {value,done}=await reader.read(); if(done)break; total+=value.length; if(total>max){await reader.cancel();throw new RangeError();}chunks.push(value); } }
 finally {reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
 return new Response(bytes,{headers:{'content-type':req.headers.get('content-type')??''}}).formData();
}
