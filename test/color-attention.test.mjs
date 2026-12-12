import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";
const rgb=h=>h.replace("#","").match(/../g).map(x=>parseInt(x,16)/255);
const lum=h=>rgb(h).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
test("semantic foreground/background pairs remain legible at normal text sizes",()=>{for(const [a,b] of [["#FFFFFF","#176C64"],["#176C64","#E1F3F0"],["#215B72","#F6F6F9"],["#80510D","#FFF1D9"],["#80510D","#F6F6F9"],["#45455A","#F6F6F9"],["#344A48","#E7ECEB"]])assert.ok(contrast(a,b)>=4.5,a+" "+b+" "+contrast(a,b));});
test("priority contract is opt-in and uses selection state rather than fixed global warning fill",()=>{const css=readFileSync(new URL("../style.css",import.meta.url),"utf8");assert.match(css,/\[data-ux-pilot="1"\] \.panel\[data-design-view="decision"\]:has\(\.decision-choice input:checked\)/);assert.match(css,/\.panel\[data-design-view="privacy"\]>button:is\(\.primary,\.secondary\)/);});
