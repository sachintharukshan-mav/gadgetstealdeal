import { readFile } from "node:fs/promises";
const xml=await readFile("dist/sitemap-0.xml","utf8");
const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const bad=[]; let checked=0;
for(const u of urls){
 const path=new URL(u).pathname+new URL(u).search;
 try{ const res=await fetch("http://127.0.0.1:4321"+path); checked++; if(res.status>=400) bad.push([path,res.status]); }catch(e){bad.push([path,String(e)])}
}
console.log({urls:urls.length,checked,bad});
