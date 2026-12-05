const base="http://127.0.0.1:4321";
const start=["/","/categories","/categories/coffee-makers","/products","/products/ninja-cm371-coffee-maker","/search?q=coffee","/articles","/articles/best-robot-vacuums-under-300","/brands","/brands/anker","/special-offers","/about","/contact","/newsletter","/privacy-policy","/cookie-policy","/terms-of-use","/site-map","/account","/account/login","/account/register","/cart"];
const seen=new Set(); const bad=[]; const queue=[...start];
while(queue.length && seen.size<500){
 const path=queue.shift(); if(seen.has(path)) continue; seen.add(path);
 try{
  const res=await fetch(base+path,{redirect:"manual"});
  if(res.status>=400){bad.push([path,res.status]);continue;}
  const type=res.headers.get("content-type")||"";
  if(!type.includes("text/html")) continue;
  const html=await res.text();
  for(const m of html.matchAll(/href="([^"]+)"/g)){
   let href=m[1];
   if(!href.startsWith("/")||href.startsWith("//")) continue;
   if(href.startsWith("/go/")||href.startsWith("/api/")) continue;
   href=href.split("#")[0];
   if(!href||seen.has(href)) continue;
   queue.push(href);
  }
 }catch(e){bad.push([path,String(e)])}
}
console.log("checked",seen.size,"bad",JSON.stringify(bad,null,1));

