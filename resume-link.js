// A link that carries the journey after the "#". A browser does not send that part to any server, and nothing is stored on the device.
// Whoever holds the link can read what is in it, so the screen says to send it only to yourself.
// Only the fields below travel, with a length cap. No address is ever taken from a link, so a crafted link cannot add one to the screen.
const TEXT={title:200,source:2500,before:1500,action:1500,after:1500,buyer:500,pain:700,deliverable:500,supportEvidence:500,transferBoundary:500,judgmentQuestion:500,judgmentAnswer:500,aiUse:400,price:100,outreach:2500,heard:300,heardWhen:200,heardNot:200};
const CHOICE={origin:["existing","value","case","reauthored","confirmed","graph"],purpose:["offer","buyer","practice"],supportMode:["grounded","explore","practice"],demand:["unknown","known","asked","paid"],ability:["learned","untested","tested"],access:["direct","intro","none"]};
const FLAG=["confirmed","uxNeedsEvidenceReview"];
const PREFIX="#c=",MAX_LINK=24000,MAX_JSON=60000;
/** The part of a journey that may travel in a link. Unknown keys, long texts and values outside the lists are dropped. */
export function portable(j){
 const out={};if(!j||typeof j!=="object"||Array.isArray(j))return out;
 for(const [k,max] of Object.entries(TEXT))if(Object.hasOwn(j,k)&&typeof j[k]==="string"&&j[k].trim())out[k]=j[k].slice(0,max);
 for(const [k,list] of Object.entries(CHOICE))if(Object.hasOwn(j,k)&&list.includes(j[k]))out[k]=j[k];
 for(const k of FLAG)if(Object.hasOwn(j,k)&&j[k]===true)out[k]=true;
 const a=Object.hasOwn(j,"priorAction")?j.priorAction:null;
 if(a&&typeof a==="object"&&a.status==="reported_sent"&&Array.isArray(a.scope)&&a.scope.length===3&&[...a.scope,a.purpose,a.response].every(x=>typeof x==="string"&&x.length<=700))out.priorAction={scope:[...a.scope],purpose:a.purpose,response:a.response,status:"reported_sent"};
 return out;
}
const toB64=bytes=>{let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");};
const fromB64=text=>Uint8Array.from(atob(text.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function pipe(bytes,stream,max=Infinity){
 const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader(),parts=[];let size=0;
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new Error("too long");}parts.push(value);}
 const out=new Uint8Array(size);let at=0;for(const x of parts){out.set(x,at);at+=x.length;}return out;
}
/** Packs a small object after a prefix. "z" is compressed. "b" is plain, for a browser without CompressionStream. */
export async function packLink(prefix,value,{compress=typeof CompressionStream==="function"}={}){
 const bytes=new TextEncoder().encode(JSON.stringify(value));
 return prefix+(compress?"z"+toB64(await pipe(bytes,new CompressionStream("deflate-raw"))):"b"+toB64(bytes));
}
/** The object after the prefix, or null. The caller must still filter it: a link can be crafted. */
export async function unpackLink(prefix,hash){
 const h=String(hash||"");if(!h.startsWith(prefix)||h.length>MAX_LINK)return null;
 try{
  const kind=h[prefix.length],raw=fromB64(h.slice(prefix.length+1));
  if(kind!=="z"&&kind!=="b")return null;
  const bytes=kind==="z"?await pipe(raw,new DecompressionStream("deflate-raw"),MAX_JSON):raw;
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
 }catch{return null}
}
export const encodeJourney=(j,options)=>packLink(PREFIX,portable(j),options);
/** The portable fields of a link, or null when this is not a readable continuation link. */
export async function decodeJourney(hash){
 const out=portable(await unpackLink(PREFIX,hash));
 return out.confirmed&&out.deliverable&&out.pain?out:null;
}
