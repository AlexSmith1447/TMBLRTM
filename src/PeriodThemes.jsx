import React from "react";

// Adapted photo blocks. Only the tokens below are interpreted, never HTML or theme scripts.
/*
  Theme: Reblographix
  by @sanographix
  http://www.sanographix.net
  (c) 2012 Showkaku Sano
  Free to use under the MIT license.
  Please leave at least ONE credit link. Do not delete this box.
*/
/*
  Theme: Zen
  by @sanographix
  http://www.sanographix.net
  (c) 2013 Showkaku Sano
  Free to use under the MIT license.
  Please leave at least ONE credit link. Do not delete this box.
*/
const sources={
 reblographix:"{block:Posts}{block:Photo}{block:IndexPage}{PhotoURL-250}{/block:IndexPage}{block:PermalinkPage}{PhotoURL-500}{block:Caption}{Caption}{/block:Caption}{/block:PermalinkPage}{/block:Photo}{/block:Posts}",
 zen:"{block:Posts}{block:Photo}{PhotoURL-HighRes}{block:Caption}{Caption}{/block:Caption}{block:Tags}{Tag}{/block:Tags}{/block:Photo}{/block:Posts}"
};
export function hasTemplate(theme){return Object.hasOwn(sources,theme)}
export function ThemeCredit({theme}){
 return hasTemplate(theme)?<a className="credit" href="https://www.sanographix.net/" target="_blank" rel="noreferrer">{theme} · adapted from Sanographix</a>:null;
}
function compile(source){
 const root=[],stack=[root];
 for(const [,end,block,key] of source.matchAll(/\{(\/)?(block:)?([\w-]+)\}/g)){
  if(end){stack.pop();continue}
  const node={key,children:block?[]:null};
  stack.at(-1).push(node);
  if(block)stack.push(node.children);
 }
 return root;
}
const templates=Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,compile(v)]));
export function ThemePhoto({theme,post,detail,photo,onTag}){
 const blocks={Posts:[post],Photo:post.images?.length?[post]:[],IndexPage:detail?[]:[post],
  PermalinkPage:detail?[post]:[],Caption:post.text?[post]:[],Tags:post.tags||[]};
 function render(nodes,item){
  return nodes.map(({key,children},i)=>{
   if(children)return <React.Fragment key={i}>{blocks[key]?.map((row,j)=><React.Fragment key={j}>{render(children,row)}</React.Fragment>)}</React.Fragment>;
   if(key.startsWith("PhotoURL-"))return <div key={i} className="period-photo">{photo}</div>;
   if(key==="Caption")return <p key={i} className="period-caption">{post.text}</p>;
   if(key==="Tag")return <button className="period-tag" key={i} onClick={()=>onTag(item)}>#{item}</button>;
   return null;
  });
 }
 return render(templates[theme],post);
}
