// Minimal PNG codec for screenshot comparison, on node:zlib only (no package dependency).
// Decodes 8-bit RGB/RGBA, non-interlaced, which is what Chrome's Page.captureScreenshot writes.
import {inflateSync,deflateSync} from "node:zlib";

const SIG=Buffer.from([137,80,78,71,13,10,26,10]);

export function decode(buf){
 if(!buf.subarray(0,8).equals(SIG))throw Error("not a PNG");
 let o=8,w=0,h=0,type=0,depth=0,interlace=0;const idat=[];
 while(o<buf.length){const len=buf.readUInt32BE(o),kind=buf.toString("latin1",o+4,o+8),data=buf.subarray(o+8,o+8+len);o+=12+len;
  if(kind==="IHDR"){w=data.readUInt32BE(0);h=data.readUInt32BE(4);depth=data[8];type=data[9];interlace=data[12]}
  else if(kind==="IDAT")idat.push(data);else if(kind==="IEND")break}
 if(depth!==8||![2,6].includes(type)||interlace)throw Error(`unsupported PNG: depth ${depth} type ${type} interlace ${interlace}`);
 const bpp=type===6?4:3,stride=w*bpp,raw=inflateSync(Buffer.concat(idat)),px=Buffer.alloc(w*h*4);
 let prev=Buffer.alloc(stride),p=0;
 for(let y=0;y<h;y++){const f=raw[p++],line=Buffer.from(raw.subarray(p,p+stride));p+=stride;
  for(let x=0;x<stride;x++){const a=x>=bpp?line[x-bpp]:0,b=prev[x],c=x>=bpp?prev[x-bpp]:0;
   line[x]=(line[x]+(f===1?a:f===2?b:f===3?(a+b)>>1:f===4?paeth(a,b,c):0))&255}
  for(let x=0;x<w;x++){const i=(y*w+x)*4;px[i]=line[x*bpp];px[i+1]=line[x*bpp+1];px[i+2]=line[x*bpp+2];px[i+3]=bpp===4?line[x*bpp+3]:255}
  prev=line}
 return {width:w,height:h,data:px};
}
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}

export function encode({width,height,data}){
 const raw=Buffer.alloc((width*4+1)*height);
 for(let y=0;y<height;y++){raw[y*(width*4+1)]=0;data.copy(raw,y*(width*4+1)+1,y*width*4,(y+1)*width*4)}
 const chunk=(kind,body)=>{const b=Buffer.alloc(12+body.length);b.writeUInt32BE(body.length,0);b.write(kind,4,"latin1");body.copy(b,8);b.writeUInt32BE(crc(Buffer.concat([Buffer.from(kind,"latin1"),body])),8+body.length);return b};
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width,0);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=6;
 return Buffer.concat([SIG,chunk("IHDR",ihdr),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);
}
const TABLE=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc(b){let c=0xffffffff;for(const x of b)c=TABLE[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}

// A pixel changed when any channel moved by more than `tolerance`. The diff image greys the
// baseline and paints changed pixels red, so a reviewer sees where, not only how many.
export function diff(a,b,tolerance=24){
 if(a.width!==b.width||a.height!==b.height)return {changed:Infinity,total:a.width*a.height,sizeChanged:`${a.width}x${a.height} -> ${b.width}x${b.height}`,image:null};
 const out=Buffer.alloc(a.data.length);let changed=0;
 for(let i=0;i<a.data.length;i+=4){
  const d=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]),Math.abs(a.data[i+3]-b.data[i+3]));
  if(d>tolerance){changed++;out[i]=255;out[i+1]=0;out[i+2]=0;out[i+3]=255}
  else{const g=Math.round((a.data[i]+a.data[i+1]+a.data[i+2])/3*0.35+166);out[i]=out[i+1]=out[i+2]=g;out[i+3]=255}}
 return {changed,total:a.width*a.height,image:{width:a.width,height:a.height,data:out}};
}
