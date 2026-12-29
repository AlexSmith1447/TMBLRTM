import {scorePost,hash,discoverySeeds} from "./discovery.js";
import {cleanTag,DEFAULT_TOPICS} from "./graphDiscovery.js";

// A Tumblr reblog often has a different post ID, CDN shard and rendition size.
export function mediaKey(src){
 try{
  const u=new URL(src);
  if(!/^(?:https?):$/.test(u.protocol))return "";
  if(!/(^|\.)media\.tumblr\.com$/.test(u.hostname))return u.href;
  const path=u.pathname.replace(/\/s\d+x\d+(?:_[^/]*)?\//,"/");
  if(/\/tumblr_[^/]+/.test(path))return path.split("/").pop().replace(/_\d+(?=\.\w+$)/,"");
  return path;
 }catch{return ""}
}
export function identity(p){
 const keys=(p.images||[]).map(mediaKey).filter(Boolean);
 return keys.length?"img:"+keys.sort().join("|"):"post:"+p.id;
}

const storageKey="tm-browse-v1";
const blank=()=>({seen:[],topics:[],tags:[],queries:[],cursors:[]});
export function historyData(){
 try{
  const data=JSON.parse(localStorage.getItem(storageKey));
  if(data&&Object.keys(blank()).every(k=>Array.isArray(data[k])))return data;
 }catch{}
 return blank();
}
function write(h){
 try{localStorage.setItem(storageKey,JSON.stringify(h))}catch{}
}
function update(list,key,value,limit){
 return [[key,value],...list.filter(([k])=>k!==key).slice(0,limit-1)];
}
export function rememberQuery(q){
 const h=historyData();
 h.queries=[cleanTag(q),...h.queries.filter(t=>t!==cleanTag(q))].slice(0,35);
 write(h);
}
export function learnTags(posts){
 const h=historyData();
 h.tags=[...new Set([...posts.flatMap(p=>p.tags||[]).map(cleanTag),...h.tags])]
  .filter(t=>t&&t.length<55).slice(0,600);
 write(h);
}
export function matches(input,known=[]){
 const q=cleanTag(input),h=historyData();
 const options=[...new Set([...h.queries,...known,...h.tags,...discoverySeeds,...DEFAULT_TOPICS].map(cleanTag))];
 return [...new Set([q,...options.filter(t=>t.startsWith(q)),...options.filter(t=>t.includes(q))])].filter(Boolean).slice(0,10);
}
// A passing glance is ambiguous. Only repeated short exposures count,
 // and only as a weak, decaying signal for the same tags on this device.
export function notice(post,long){
 const h=historyData(),now=Date.now();
 for(const tag of (post.tags||[]).slice(0,4)){
  const key=cleanTag(tag);
  const prev=new Map(h.attention||[]).get(key);
  if(prev&&now-prev.time<10000)continue;
  const value=(prev?.value||0)*Math.exp(-(now-(prev?.time||now))/604800000);
  h.attention=update(h.attention||[],key,{time:now,value:Math.max(-6,Math.min(6,value+(long?2:-1)))},150);
 }
 write(h);
}
export function recordView(p,engaged=false){
 const h=historyData(),now=Date.now(),key=hash(identity(p));
 const old=new Map(h.seen).get(key);
 if(!engaged&&old&&now-old.time<60000)return;
 h.seen=update(h.seen,key,{time:now,count:Math.min(8,(old?.count||0)+1)},1800);
 if(engaged)for(const t of (p.tags||[]).slice(0,5))h.topics=update(h.topics,cleanTag(t),now,50);
 write(h);
}
export function rotationFor(tag,date){
 const key=date+"|"+(tag?"tag:"+cleanTag(tag):"explore");
 return new Map(historyData().cursors).get(key)||0;
}
export function advance(tag,date,value){
 const h=historyData();
 h.cursors=update(h.cursors,date+"|"+(tag?"tag:"+cleanTag(tag):"explore"),value,120);
 write(h);
}

// Sample across the whole interval. Each visit moves within each band rather
// than assigning the search a fixed difficulty or changing what it means.
export function windows(date,turn,count=4){
 const end=Date.parse(date+"T23:59:59Z")/1000+1;
 const span=Math.min(365*86400,end-Date.UTC(2009,0,1)/1000);
 return Array.from({length:count},(_,i)=>Math.floor(end-span*(i+(turn*.61803398875)%1)/count));
}
export function rankBatch(rows,profile,options,history,now=Date.now()){
 const attention=new Map(history.attention||[]);
 const seen=new Map(history.seen),opens=new Map(history.topics);
 const scored=rows.map(p=>{
  const image=identity(p);
  const past=seen.get(hash(image));
  const kept=profile.keptImages?.has(image)?6:0;
  const repeat=past?(12+Math.log2(past.count)*4)*Math.exp(-Math.max(0,now-past.time)/604800000):0;
  const clicked=Math.max(0,...(p.tags||[]).map(t=>opens.get(cleanTag(t))||0));
  const visual=Number.isFinite(p.visualScore)?Math.min(14,p.visualScore*18):0;
  const topic=(p.tags||[]).map(cleanTag).filter(t=>profile.weights.has(t)).sort((a,b)=>profile.weights.get(b)-profile.weights.get(a))[0];
  const focus=(p.tags||[]).slice(0,4).reduce((sum,tag)=>{
   const a=attention.get(cleanTag(tag));
   return !a||Math.abs(a.value)<1.8?sum:sum+a.value*Math.exp(-(now-a.time)/604800000);
  },0);
  const score=scorePost(p,profile,options)+(options.tag?0:Math.max(-2,Math.min(3,focus*.45)))-repeat-kept+visual+(clicked?3*Math.exp(-(now-clicked)/604800000):0);
  return {p,score,topic};
 });
 if(options.sort==="recent")return scored.sort((a,b)=>b.p.timestamp-a.p.timestamp).map(x=>x.p);
 // Discount repeated blogs and interest clusters in this batch, never ban them.
 const result=[],blogs=new Map(),topics=new Map();
 while(scored.length){
  let best=-Infinity,index=0;
  scored.forEach(({p,score,topic},i)=>{
   const value=score-5*Math.log2(1+(blogs.get(p.blog)||0))-
    (topic&&!options.tag?6*Math.log2(1+(topics.get(topic)||0)):0);
   if(value>best){best=value;index=i}
  });
  const {p,topic}=scored.splice(index,1)[0];
  result.push(p);blogs.set(p.blog,(blogs.get(p.blog)||0)+1);
  if(topic)topics.set(topic,(topics.get(topic)||0)+1);
 }
 return result;
}
export function appendUnique(existing,batch){
 const ids=new Set(existing.map(p=>String(p.id))),images=new Set(existing.map(identity));
 const next=[...existing];
 for(const p of batch){
  if(ids.has(String(p.id))||images.has(identity(p)))continue;
  ids.add(String(p.id));images.add(identity(p));next.push(p);
 }
 return next;
}

export function photoBatch(previous,ranked,limit=30){
 return appendUnique(previous,ranked.filter(p=>p.images?.length)).slice(0,previous.length+limit);
}
