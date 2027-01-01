import React,{useEffect,useMemo,useState,useRef} from "react";
import {AlertCircle,ArrowLeft,ArrowRight,ArrowUpRight,Bookmark,CalendarDays,Camera,Check,ChevronLeft,ChevronRight,ExternalLink,Heart,Image as ImageIcon,Loader2,Plus,Repeat2,RefreshCw,Search,SlidersHorizontal,Users,X,FolderOpen,LayoutGrid,Music,Film,Quote,Link2} from "lucide-react";
import {NextPage,Preview} from "./Stream.jsx";
import {createPortal} from "react-dom";
import {ThemePhoto,ThemeCredit,hasTemplate} from "./PeriodThemes.jsx";
import PhotoViewer from "./PhotoViewer.jsx";
import {notice,photoBatch,advance,appendUnique,historyData,identity,learnTags,rankBatch,recordView,rotationFor,windows} from "./browsing.js";
import {tasteProfile,oldestEraTimestamp} from "./discovery.js";
import {buildDiscoveryJobs} from "./graphDiscovery.js";
import "./live.css";
import "./blog.css";

const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const cutoff=date=>Math.floor(Date.parse(date+"T23:59:59Z")/1000)+1;
const monthStart=m=>Math.floor(Date.parse(m+"-01T00:00:00Z")/1000);
const monthEnd=m=>{const [y,mo]=m.split("-").map(Number);return Math.floor(Date.UTC(y,mo,1)/1000)};
const pretty=date=>new Date(date+"T12:00:00Z").toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric",timeZone:"UTC"});
const formatMonth=m=>new Date(m+"-01T12:00:00Z").toLocaleDateString("en-US",{year:"numeric",month:"long",timeZone:"UTC"});
const avatar=name=>"https://api.tumblr.com/v2/blog/"+encodeURIComponent(name+".tumblr.com")+"/avatar/64";
const merge=(a,b)=>{const m=new Map();for(const x of [...a,...b])m.set(x.id,x);return [...m.values()].sort((x,y)=>y.timestamp-x.timestamp)};
const validBlog=name=>/^[a-z0-9_-]{1,64}$/.test(name);
// The visual recommender indexes only posts fetched through the official Tumblr
// API. These calls require the private site account; no API key is sent to users.
async function visualIndex(posts,signal){
 const candidates=[...new Map((posts||[]).filter(p=>p?.id&&(p.images||[]).length).map(p=>[String(p.id),p])).values()].slice(0,15);
 for(let i=0;i<candidates.length;i+=5){
  if(signal?.aborted)return;
  const batch=candidates.slice(i,i+5);
  const r=await fetch("/api/visual",{method:"POST",credentials:"same-origin",signal,
   headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"index",posts:batch})});
  if(!r.ok)throw Error("Visual indexing unavailable");
 }
}
// Finish small, deduplicated writes when a reader changes tabs mid-inference.
const waiting=new Map();
let indexing=false;
export async function enqueueIndex(items){
 for(const item of items.filter(x=>x?.images?.length).slice(0,15))waiting.set(item.id,item);
 while(waiting.size>30)waiting.delete(waiting.keys().next().value);
 if(indexing)return;
 indexing=true;
 try{
  while(waiting.size){
   const batch=[...waiting.values()].slice(0,5);
   batch.forEach(p=>waiting.delete(p.id));
   await visualIndex(batch);
  }
 }catch{waiting.clear()}finally{indexing=false}
}
async function visualFind({date,seed="",rotation=0,signal}){
 const before=Math.floor(Date.parse(date+"T23:59:59Z")/1000)+1;
 const params=new URLSearchParams({mode:"recommend",before:String(before),rotation:String(rotation),limit:"36"});
 if(seed)params.set("seed",String(seed));
 const r=await fetch("/api/visual?"+params,{credentials:"same-origin",signal,cache:"no-store"});
 if(!r.ok)throw Error("Image discovery unavailable");
 return r.json();
}
async function fetchPage({blog,tag,before,offset=0,limit=12,signal}){
 const url=new URLSearchParams({mode:blog?"blog":"tag",[blog?"blog":"tag"]:blog||tag,before:String(before),limit:String(limit),offset:String(offset)});
 const response=await fetch("/api/tumblr?"+url.toString(),{signal});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||"Tumblr is unavailable.");
 return data;
}
function Avatar({name,size="md"}){
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[name]);
 return <span className={"tm-blog-avatar "+size}>{!failed&&name?<img src={avatar(name)} alt="" loading="lazy" onError={()=>setFailed(true)}/>:name?.slice(0,1).toUpperCase()||"t"}</span>;
}
function PhotoGrid({post,onOpen}){
 const count=post.images?.length||0;
 if(!count)return null;
 return <div className={"tm-photoset count-"+Math.min(6,count)}>
  {post.images.slice(0,6).map((url,i)=><button key={url+i} className={"tm-photo-cell image-"+i} type="button" onClick={()=>onOpen(i)} title={"View photo "+(i+1)}>
    <img src={url} alt={"Photo "+(i+1)+" by "+post.blog} loading="lazy" referrerPolicy="no-referrer"/>
    {i===5&&count>6&&<span className="tm-photo-more">+{count-6} photos</span>}
  </button>)}
 </div>;
}
const Detail=React.createContext(null);
function PostCard({post,liked,saved,onLike,onSave,onTag,onBlog,onSimilar,detail=false,theme}){
 const open=React.useContext(Detail);
 const [trailExpanded,setTrailExpanded]=useState(detail);
 const [viewer,setViewer]=useState(null);
 const trail=Array.isArray(post.trail)?post.trail:[];
 return <article className="tt-post" aria-label={"Tumblr post by "+post.blog}>
  <button type="button" className="tm-avatar-button" onClick={()=>onBlog(post.blog)} title={"Visit "+post.blog}><Avatar name={post.blog}/></button>
  <div className="tt-post-paper">
   <div className="tt-post-head"><div className="tm-author">
    <button type="button" className="tt-post-blog" onClick={()=>onBlog(post.blog)}>{post.blog}</button>
    {post.reblogFrom&&post.reblogFrom!==post.blog&&<button className="tm-reblog-source" onClick={()=>onBlog(post.reblogFrom)} title={"View "+post.reblogFrom}><Repeat2 size={12}/>{post.reblogFrom}</button>}
    <small>{pretty(post.date)}{post.demo?" · SAMPLE":""}</small>
   </div>{detail&&post.url&&<a href={post.url} className="tt-post-open" title="View original post" rel="noopener noreferrer" target="_blank"><ExternalLink size={15}/></a>}<button className="era-visit" aria-label={"Open blog "+post.blog} onClick={()=>onBlog(post.blog)}><ChevronRight size={19} strokeWidth={3}/></button></div>
   {post.title&&<h3 className="tt-post-title">{post.title}</h3>}
   {post.type==="quote"&&post.quote&&<blockquote className="tt-quote">“{post.quote}”<small>{post.quoteSource}</small></blockquote>}
   {post.images?.length>0&&(hasTemplate(theme)?
    <ThemePhoto theme={theme} post={post} detail={detail} onTag={onTag} photo={<PhotoGrid post={post} onOpen={idx=>{recordView(post,true);setViewer(idx)}}/>}/>:
    <PhotoGrid post={post} onOpen={idx=>{recordView(post,true);setViewer(idx)}}/>)}
   {!(hasTemplate(theme)&&post.images?.length)&&post.text&&post.type!=="quote"&&<p className="tt-post-text">{post.text}</p>}
   {post.type==="audio"&&<div className="tm-media-block"><Music size={22}/><span>{post.audio||"Audio post"}</span></div>}
   {post.type==="video"&&<div className="tm-media-block"><Film size={22}/><span>Video post</span>{post.videoUrl&&<a href={post.videoUrl} target="_blank" rel="noopener noreferrer">Watch <ExternalLink size={12}/></a>}</div>}
   {!post.text&&!post.images?.length&&!post.quote&&!["audio","video"].includes(post.type)&&<p className="tt-post-text empty">View the original post for its full content.</p>}
   {detail&&post.rootBlog&&post.rootBlog!==post.blog&&<button className="source-post" onClick={()=>open({blog:post.rootBlog,id:post.rootId},true)}>Originally posted by {post.rootBlog} ›</button>}
   {trail.length>0&&<div className="tm-trail">
     <button className="tm-trail-toggle" onClick={()=>setTrailExpanded(!trailExpanded)}><Repeat2 size={14}/> {trail.length} {trail.length===1?"reblog":"reblogs"} in this trail {trailExpanded?<ChevronLeft size={13}/>:<ChevronRight size={13}/>}</button>
     {trailExpanded&&<div className="tm-trail-entries">{trail.map((t,i)=><div key={i} className="tm-trail-entry"><button onClick={()=>onBlog(t.blog)}>{t.blog}</button>{detail&&t.id&&<button className="source-post" onClick={()=>open(t,true)}>View post ›</button>}{t.text&&<p>{t.text}</p>}{t.images?.length>0&&<div className="tm-trail-images">{t.images.map((src,j)=><img src={src} key={src+j} alt="Reblogged image" loading="lazy"/>)}</div>}</div>)}</div>}
   </div>}
   {!(hasTemplate(theme)&&post.images?.length)&&post.tags?.length>0&&<div className="tt-post-tags">{post.tags.slice(0,15).map(t=><button onClick={()=>onTag(t)} key={t}>#{t.replace(/\s/g,"")}</button>)}</div>}
   <div className="tt-post-footer"><span>{(post.notes||0).toLocaleString()} notes</span><div>
     {onSimilar&&post.images?.length>0&&<button onClick={()=>onSimilar(post)} title="Find visually similar posts" aria-label="Find similar images"><ImageIcon size={18}/></button>}
     <button className={saved?"marked":""} onClick={()=>{if(!saved)recordView(post,true);onSave(post)}} title={saved?"Remove bookmark":"Bookmark"} aria-label={saved?"Remove bookmark":"Bookmark"}><Bookmark size={17} fill={saved?"currentColor":"none"}/></button>
     {!detail?<button onClick={()=>open(post)} title="View post" aria-label="View post"><ArrowUpRight size={17}/></button>:post.url&&<a href={post.url} title="Open original Tumblr post" target="_blank" rel="noopener noreferrer"><ArrowUpRight size={17}/></a>}
     <button className={liked?"hearted":""} onClick={()=>{if(!liked)recordView(post,true);onLike(post)}} title={liked?"Unlike":"Like"} aria-label={liked?"Unlike":"Like"}><Heart size={20} fill={liked?"currentColor":"none"}/></button>
   </div></div>
  </div>
  {viewer!==null&&<PhotoViewer images={post.images} initialIndex={viewer} postUrl={post.url} onPost={detail?null:()=>{setViewer(null);open(post)}} onClose={()=>setViewer(null)}/>}
 </article>;
}

/**
 * Historical discovery samples different months rather than just the cutoff day.
 * IMPORTANT: /tagged only offers timestamp paging; there is no official "Top"
 * response. These are the top-ranked posts AMONG THE POSTS WE CAN SAMPLE.
 */
const discoveryPool=new Map();
function DiscoveryFeed({tag="",date,configured,liked,saved,followed,account,onTag,onBlog,onLike,onSave,mobileMode=false,mobilePhotos=true}){
 const open=React.useContext(Detail);
 const [sort,setSort]=useState("top");
 const [rotation,setRotation]=useState(()=>rotationFor(tag,date));
 const [page,setPage]=useState(0);
 const [posts,setPosts]=useState([]);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");

 const [hasRecent,setHasRecent]=useState(true);
 const [photos,setPhotos]=useState([]);
 const [broken,setBroken]=useState(new Set());
 const [stalls,setStalls]=useState(0);
 const [ready,setReady]=useState(false);
 const pending=useRef(false);
 const [visualReady,setVisualReady]=useState(false);
 const [similarTo,setSimilarTo]=useState(null);
 const [similarPosts,setSimilarPosts]=useState([]);
 const [similarLoading,setSimilarLoading]=useState(false);
 const [desktopGrid,setGrid]=useState(false);
 const grid=mobileMode?!tag&&mobilePhotos:desktopGrid;
 const [viewer,setViewer]=useState(null);
 const visualVersion=useRef(0);
 const recentBefore=useRef(null);
 const list=useRef(null);
 const owner=!!account?.status?.signedIn;
 const poolKey=JSON.stringify([owner,tag.toLowerCase(),date]);
 const isExplore=!tag;
 const displayed=similarTo?similarPosts:posts;
 const tiles=grid&&!similarTo;
 const visible=useMemo(()=>tiles?photos.filter(p=>!broken.has(p.id)):displayed,[photos,broken,displayed,tiles]);
 const earliest=oldestEraTimestamp(date,12);
 const canMore=sort==="recent"?hasRecent:true;
 const lastBatch=useRef([]);
 const shell=useRef(null);
 const reveal=()=>requestAnimationFrame(()=>shell.current?.scrollIntoView({block:"start"}));

 const shuffle=()=>{reveal();setHasRecent(true);setRotation(n=>n+page+1);setPage(0);setPosts([]);setPhotos([]);setStalls(0);setReady(false)};
 const switchSort=next=>{
  if(next===sort)return;
  setSort(next);setRotation(rotationFor(tag,date));setPage(0);setPosts([]);setPhotos([]);setStalls(0);setReady(false);setHasRecent(true);
 };
 useEffect(()=>{
  if(!owner)return;
  const c=new AbortController();
  fetch("/api/visual?mode=status",{cache:"no-store",credentials:"same-origin",signal:c.signal})
   .then(r=>r.json()).then(data=>setVisualReady(Boolean(data.configured))).catch(()=>{});
  return()=>c.abort();
 },[owner]);
 // Only a settled impression counts. A fetched post below the fold is not a view.
 useEffect(()=>{
  if(viewer||!list.current||typeof IntersectionObserver==="undefined")return;
  const exposures=new Map();
  const observer=new IntersectionObserver(entries=>{
   for(const e of entries){
    const post=visible[Number(e.target.dataset.index)];
    if(!post)continue;
    const old=exposures.get(e.target);
    if(e.isIntersecting&&e.intersectionRatio>=.25&&!document.hidden){
     if(old)continue;
     const valid=()=>!document.hidden&&e.target.getClientRects().length&&!document.querySelector("dialog[open],.tm-lightbox-backdrop,.tm-overlay");
     exposures.set(e.target,{time:e.time,
      seen:setTimeout(()=>{if(valid())recordView(post)},850),
      dwell:setTimeout(()=>{if(valid()&&e.intersectionRatio>.65)notice(post,true)},4500)});
    }else if(old){
     clearTimeout(old.seen);clearTimeout(old.dwell);exposures.delete(e.target);
     const elapsed=e.time-old.time;
     if(elapsed>300&&elapsed<800&&!document.hidden&&e.target.getClientRects().length)notice(post,false);
    }
   }
  },{threshold:[0,.25,.65]});
  Array.from(list.current.children).forEach((el,index)=>{el.dataset.index=index;observer.observe(el)});
  return()=>{observer.disconnect();exposures.forEach(o=>{clearTimeout(o.seen);clearTimeout(o.dwell)})};
 },[visible,viewer]);
 // Index in the background. Arriving vectors can inform a later request,
 // but must never reorder items the reader is looking at.
 useEffect(()=>{
  if(!owner||!visualReady||!posts.length||sort==="recent")return;
  const favorites=[...Object.values(saved),...Object.values(liked)].filter(p=>p.images?.length&&p.date<=date);
  const offset=(rotation+page)*4;
  const anchors=[Object.values(liked)[0],Object.values(saved)[0]].filter(p=>p&&p.date<=date).concat(favorites.length?Array.from({length:Math.min(3,favorites.length)},(_,i)=>favorites[(offset+i)%favorites.length]):[]);
  enqueueIndex([...anchors,...lastBatch.current]);
 },[posts,visualReady,owner,sort]);
 const showSimilar=async post=>{
  if(!owner||!visualReady)return;
  const version=++visualVersion.current;
  reveal();
  setSimilarTo(post);setSimilarPosts([]);setSimilarLoading(true);
  try{
   await visualIndex([post]);
   const data=await visualFind({date,seed:post.id,rotation});
   if(visualVersion.current===version)setSimilarPosts(appendUnique([post],data.items.filter(p=>p.date<=date)).slice(1));
  }catch{}finally{if(visualVersion.current===version)setSimilarLoading(false)}
 };
 const handleMore=()=>{if(!pending.current&&!loading&&canMore){pending.current=true;setPage(p=>p+1)}};
 useEffect(()=>{
  if(!configured)return;
  const controller=new AbortController(),signal=controller.signal;
  const turn=rotation+page;
  if(!page){recentBefore.current=null}
  setError("");setLoading(true);
  async function run(){
   const history=historyData();
   const scope=collection=>Object.fromEntries(Object.entries(collection).filter(([,p])=>p.date<=date));
   const favorites=scope(liked),bookmarks=scope(saved);
   const profile=tasteProfile(favorites,bookmarks,followed);
   profile.keptImages=new Set([...Object.values(favorites),...Object.values(bookmarks)].map(identity));
   const previous=discoveryPool.get(poolKey)||[];
   let jobs;
   if(sort==="recent"){
    jobs=[{tag,before:recentBefore.current??cutoff(date)}];
   }else if(tag){
    jobs=windows(date,turn).map(before=>({tag,before}));
   }else{
    const plan=buildDiscoveryJobs({posts:previous,liked:favorites,saved:bookmarks,followed,rotation,page,date,
     anchors:()=>windows(date,turn,2),opens:history.topics});
    jobs=plan.jobs;

   }
   const visuals=owner&&sort==="top"?visualFind({date,rotation:turn,signal}).catch(()=>null):null;
   const responses=[];
   for(let i=0;i<jobs.length&&!signal.aborted;i+=3){
    responses.push(...await Promise.allSettled(jobs.slice(i,i+3).map(job=>fetchPage({...job,limit:20,signal}))));
   }
   if(signal.aborted)return;
   const good=responses.filter(x=>x.status==="fulfilled").map(x=>x.value);
   const fresh=good.flatMap(x=>x.posts||[]).filter(p=>p.date&&p.date<=date&&p.timestamp<cutoff(date)&&p.timestamp>=earliest);
   if(sort==="recent"){
    const next=good[0]?.nextBefore;
    recentBefore.current=next;
    setHasRecent(!!good[0]?.hasMore&&next<jobs[0].before&&next>earliest);
   }
   const result=visuals&&await Promise.race([visuals,new Promise(resolve=>setTimeout(resolve,1100))]);
   if(signal.aborted)return;
   const vectors=new Map((result?.items||[]).filter(p=>p.date&&p.date<=date&&p.timestamp<cutoff(date)).map(p=>[identity(p),p]));
   const pool=sort==="recent"?fresh:appendUnique([],fresh.concat(previous)).slice(0,360);
   if(sort==="top"){
    discoveryPool.delete(poolKey);discoveryPool.set(poolKey,pool);
    if(discoveryPool.size>8)discoveryPool.delete(discoveryPool.keys().next().value);
    if(good.length)advance(tag,date,turn+1);
   }
   // Visual neighbors may join Explore. A tag search only reweights actual tag matches.
   const candidates=pool.map(p=>({...p,visualScore:vectors.get(identity(p))?.visualScore}));
   if(!tag)candidates.push(...vectors.values());
   const ranked=rankBatch(appendUnique([],candidates),profile,{sort,tag,rotation:turn},history);
   const before=page?posts:[];
   const combined=appendUnique(before,ranked);
   const batch=combined.slice(before.length,before.length+(sort==="recent"?20:36));
   // Select the grid independently, including photos below the mixed-post cutoff.
   const prior=page?photos:[];
   const nextPhotos=!tag?photoBatch(prior,ranked.filter(p=>!broken.has(p.id))):[];
   const added=tiles?nextPhotos.slice(prior.length):batch;
   setPhotos(nextPhotos);
   setStalls(n=>added.length?0:n+1);
   lastBatch.current=added;
   learnTags(fresh);
   setPosts([...before,...batch]);

   if(!good.length)setError(responses[0]?.reason?.message||"Could not reach Tumblr.");


  }
  run().catch(err=>{if(!signal.aborted)setError(err.message)}).finally(()=>{if(!signal.aborted){pending.current=false;setReady(true);setLoading(false)}});
  return()=>controller.abort();
  // Likes, profile refreshes, and late indexing do not start a new page.
 },[configured,tag,date,sort,rotation,page]);
 return <div ref={shell} data-loaded={ready&&!loading?"yes":"no"} className={"tm-discover"+(mobileMode?" tm-discover-mobile":"")}>
  {isExplore&&!mobileMode&&!similarTo&&<div className="tm-options">
   {!mobileMode&&<button onClick={()=>{setGrid(!grid);reveal()}}>{grid?"Posts":"Photos"}</button>}
   <button onClick={shuffle}><RefreshCw size={13}/> Refresh</button>
  </div>}
  {tag&&<div className="tm-discover-mode" role="group" aria-label="Tag post sorting">
   <button className={sort==="top"?"active":""} onClick={()=>switchSort("top")} aria-pressed={sort==="top"}>Popular</button>
   <button className={sort==="recent"?"active":""} onClick={()=>switchSort("recent")} aria-pressed={sort==="recent"}>Recent</button>
   {sort==="top"&&<button onClick={shuffle} aria-label="Fresh sample"><RefreshCw size={15}/></button>}
  </div>}
  {configured===null&&<div className="tt-loading"><Loader2 size={18} className="rotating"/><p>Connecting to Tumblr…</p></div>}
  {configured===false&&<div className="tt-error"><AlertCircle size={16}/> Tumblr API is not configured.</div>}
  {error&&<div className="tt-error"><AlertCircle size={16}/>{error}<button onClick={shuffle}>Retry</button></div>}

  {similarTo&&<div className="tm-visual-context"><strong>Images similar to {similarTo.blog}'s post</strong><button type="button" onClick={()=>{visualVersion.current++;setSimilarTo(null);setSimilarPosts([])}}>Back to Explore</button></div>}
  {similarLoading&&<div className="tt-loading"><Loader2 size={17} className="rotating"/><p>Finding similar images…</p></div>}
  {similarTo&&!similarLoading&&!similarPosts.length&&<div className="tt-empty">No similar photos yet.</div>}
  {visible.length>0&&<div ref={list} className={tiles?"era-grid":"tt-post-list"}>{visible.map((post,index)=>tiles?
    <div key={post.id} className="era-tile">
     <Preview post={post} eager={index<10} open={()=>{recordView(post,true);setViewer(post)}}
       broken={()=>setBroken(old=>new Set(old).add(post.id))}/>
     <button aria-label={liked[post.id]?"Unlike":"Like"} className={"era-like"+(liked[post.id]?" on":"")} onClick={()=>{if(!liked[post.id])recordView(post,true);onLike(post)}}><Heart size={15} fill="currentColor"/></button>
    </div>:
    <PostCard key={post.id} post={post} liked={!!liked[post.id]} saved={!!saved[post.id]} onLike={onLike} onSave={onSave} onTag={onTag} onBlog={onBlog} onSimilar={visualReady?showSimilar:null}/>)}</div>}
  {viewer&&<PhotoViewer images={viewer.images} postUrl={viewer.url} onPost={()=>{setViewer(null);open(viewer)}} onClose={()=>setViewer(null)}/>}
  {!similarTo&&loading&&<div className="tt-loading"><Loader2 size={18} className="rotating"/> Loading…</div>}
  {!similarTo&&ready&&!loading&&!error&&configured===true&&<>
   {!visible.length&&(!canMore||stalls>=2)&&<div className="tt-empty">{tiles?"No more photos here.":"No posts found."}</div>}
   {canMore&&<NextPage key={page} automatic={stalls<2} onMore={handleMore}/>}
  </>}
 </div>;
}
const themes=["classic","midnight","paper","pastel","column","win98","reblographix","zen"];
function themeFor(name){let n=0;for(const c of name||"")n=(n*31+c.charCodeAt(0))>>>0;return themes[n%4]}
function BlogHeader({name,info,followed,onToggle,month,onMonth,cutoffDate,onThemeChange}){
 const [showMonths,setShowMonths]=useState(false);
 const [year,setYear]=useState(Number(cutoffDate.slice(0,4)));
 const [theme,setTheme]=useState(()=>read("tm-blog-themes",{})[name]||themeFor(name));
 useEffect(()=>{setTheme(read("tm-blog-themes",{})[name]||themeFor(name));setShowMonths(false);setYear(Number(cutoffDate.slice(0,4)))},[name,cutoffDate.slice(0,4)]);
 const switchTheme=value=>{setTheme(value);onThemeChange?.(value);const all=read("tm-blog-themes",{});localStorage.setItem("tm-blog-themes",JSON.stringify({...all,[name]:value}))};
 const currentMonth=cutoffDate.slice(0,7);
 return <div className={"tm-blog-layout theme-"+theme}>
  <div className="tm-blog-cover">
   <div className="tm-blog-cover-inner"><Avatar name={name} size="xl"/><div><small>tumblr</small><h2>{info?.title||name}</h2><p>{info?.description||name+".tumblr.com"}</p></div></div>
  </div>
  <div className="tm-blog-navigation"><button className={!month?"selected":""} onClick={()=>onMonth(null)}>Home</button><button className={month?"selected":""} onClick={()=>setShowMonths(!showMonths)}><LayoutGrid size={13}/> Archive</button><span className="tm-blog-spacer"/><button className="tm-blog-follow" onClick={()=>onToggle(name)}>{followed?<><Check size={13}/> Following</>:<><Plus size={13}/> Follow</>}</button><a href={info?.url||"https://"+name+".tumblr.com"} target="_blank" rel="noopener noreferrer" title="View original blog"><ExternalLink size={14}/></a></div>
  {showMonths&&<div className="tm-archive-calendar">
   <div className="tm-archive-years"><button onClick={()=>setYear(y=>Math.max(2009,y-1))}><ChevronLeft size={17}/></button><strong>{year}</strong><button onClick={()=>setYear(y=>Math.min(Number(cutoffDate.slice(0,4)),y+1))}><ChevronRight size={17}/></button></div>
   <div className="tm-archive-months">{Array.from({length:12},(_,i)=>{const m=String(year)+"-"+String(i+1).padStart(2,"0");const future=m>currentMonth;return <button key={m} disabled={future} className={month===m?"active":""} onClick={()=>{onMonth(m);setShowMonths(false)}}>{new Date(Date.UTC(year,i,1)).toLocaleDateString("en-US",{month:"short",timeZone:"UTC"})}</button>})}</div>
   <p>Browse posts from a month in this blog.</p>
  </div>}
  <ThemeCredit theme={theme}/>
  <details className="theme-choice"><summary>Appearance</summary><div className="tm-theme-selection" aria-label="Blog theme"><small>Theme:</small>{themes.map(t=><button key={t} className={theme===t?"active":""} onClick={()=>switchTheme(t)} title={"Apply "+t+" theme"}>{t}</button>)}</div></details>
  {month&&<div className="tm-month-banner"><span>{formatMonth(month)}</span><button onClick={()=>onMonth(null)}>View all posts <X size={13}/></button></div>}
 </div>;
}
function FeedEmpty({message,icon:Icon=FolderOpen}){return <div className="tt-empty"><Icon size={30}/><p>{message}</p></div>}
function Archive({date,tab,initialTag,initialBlog,onTag,onBlog,followed=[],onToggleFollow,account,initialType="all",immersive=true,mobileMode=false,mobilePhotos=true}){
 const [configured,setConfigured]=useState(null);
 const [posts,setPosts]=useState([]);
 const [loading,setLoading]=useState(false);
 const [moreLoading,setMoreLoading]=useState(false);
 const [misses,setMisses]=useState(0);
 const [error,setError]=useState("");
 const [partial,setPartial]=useState("");
 const [cursors,setCursors]=useState({});
 const [blogInfo,setBlogInfo]=useState(null);
 const [activeTheme,setActiveTheme]=useState(()=>read("tm-blog-themes",{})[initialBlog]||themeFor(initialBlog));
 const [month,setMonth]=useState(null);
 const [type,setType]=useState(initialType);
 const [query,setQuery]=useState("");
 const synced=Boolean(account.status.signedIn);
 const {likes:liked,saved,like:toggleLike,save:toggleSave}=account.library;
 const mark=(toggle,collection)=>async p=>{
  const ok=await toggle(p);
  if(ok&&synced&&!collection[p.id]&&p.images?.length)enqueueIndex([p]);
 };
 const like=mark(toggleLike,liked),save=mark(toggleSave,saved);
 const requestGuard=useRef(null);
 const tabPinned=tab==="likes"||tab==="saved";
 const isBlog=!!initialBlog;
 const isTag=!!initialTag;
 const isExplore=tab==="explore"&&!isBlog&&!isTag;
 const specialDiscovery=!tabPinned&&!isBlog&&(isTag||isExplore);
 const isDashboard=!tabPinned&&!isBlog&&!isTag&&!isExplore;
 const names=useMemo(()=>[...new Set(followed.filter(validBlog))].slice(0,6),[followed.join("|")]);
 const namesKey=names.join("|");
 const singleName=isBlog?initialBlog:null;
 const starter=isDashboard&&!mobileMode&&initialType==="all"&&namesKey==="staff";
 const effectiveTag=starter?"photography":initialTag||"nostalgia";
 useEffect(()=>{let active=true;fetch("/api/tumblr?mode=status").then(r=>r.json()).then(data=>{if(active)setConfigured(!!data.configured)}).catch(()=>{if(active)setConfigured(false)});return()=>{active=false}},[]);
 useEffect(()=>{setType(initialType)},[initialType]);
 useEffect(()=>{setMonth(null);setActiveTheme(read("tm-blog-themes",{})[singleName]||themeFor(singleName))},[singleName]);
 useEffect(()=>{setBlogInfo(null);if(!isBlog)return;
  let active=true;const controller=new AbortController();
  fetch("/api/tumblr?"+new URLSearchParams({mode:"info",blog:initialBlog}),{signal:controller.signal}).then(r=>r.json()).then(d=>{if(active&&d.blog)setBlogInfo(d.blog)}).catch(()=>{});
  return()=>{active=false;controller.abort()};
 },[initialBlog,isBlog]);
 const before=Math.min(cutoff(date),month?monthEnd(month):Infinity);
 const from=month?monthStart(month):null;
 const queryKey=[date,tab,initialBlog,initialTag,namesKey,month,configured,starter].join("::");
 const requestOne=async ({name,tag,offset=0,beforeValue,batch=12,signal})=>{
  const data=await fetchPage({blog:name,tag,before:beforeValue,offset,limit:batch,signal});
  const good=data.posts.filter(p=>p.date&&p.date<=date&&(!from||p.timestamp>=from));
  const reachedBefore=!!from&&data.posts.some(p=>p.timestamp<from);
  return {name:name||"__tag__",posts:good,next:{offset:data.nextOffset||offset+data.posts.length,before:data.nextBefore,hasMore:!!data.hasMore&&!reachedBefore&&data.posts.length>0}};
 };
 useEffect(()=>{
  if(configured!==true||tabPinned||specialDiscovery)return;
  const controller=new AbortController();requestGuard.current?.abort();requestGuard.current=controller;
  setMoreLoading(false);setMisses(0);setPosts([]);setCursors({});setError("");setPartial("");setLoading(true);
  const run=async()=>{
   const sources=starter?[{tag:effectiveTag}]:isDashboard?names.map(name=>({name})):isBlog?[{name:singleName}]:[{tag:effectiveTag}];
   if(!sources.length){setLoading(false);return}
   const results=await Promise.allSettled(sources.map(x=>requestOne({...x,beforeValue:before,signal:controller.signal,batch:12})));
   if(controller.signal.aborted)return;
   const good=results.filter(r=>r.status==="fulfilled").map(r=>r.value);
   const failed=results.filter(r=>r.status==="rejected"&&r.reason?.name!=="AbortError");
   if(!good.length&&failed.length)setError(failed[0].reason.message||"Could not load posts.");
   else if(failed.length)setPartial(failed.length+" blog"+(failed.length===1?"":"s")+" couldn't be loaded.");
   setPosts(merge([],good.flatMap(r=>r.posts)));
   setCursors(Object.fromEntries(good.map(r=>[r.name,r.next])));
  };
  run().finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return()=>controller.abort();
 },[queryKey]);
 const local=tab==="likes"?Object.values(liked):tab==="saved"?Object.values(saved):[];
 const base=tabPinned?local:posts;
 const viewPosts=useMemo(()=>base.filter(p=>p.date<=date&&
   (type==="all"||(type==="photo"?(p.images||[]).length>0:p.type===type))&&
   (!query||[p.blog,p.title,p.text,p.quote,...(p.tags||[])].filter(Boolean).join(" ").toLowerCase().includes(query.toLowerCase()))
 ).sort((a,b)=>b.timestamp-a.timestamp),[base,type,query,date]);
 const hasMore=Object.values(cursors).some(x=>x.hasMore);
 const loadMore=async()=>{
  if(moreLoading||loading||!hasMore)return;
  setMoreLoading(true);setError("");
  const signal=requestGuard.current?.signal;
  const sources=Object.entries(cursors).filter(([,v])=>v.hasMore);
  const results=await Promise.allSettled(sources.map(([name,v])=>requestOne({
   name:name==="__tag__"?null:name,tag:name==="__tag__"?effectiveTag:null,
   offset:name==="__tag__"?0:v.offset,
   beforeValue:name==="__tag__"?(v.before||before):before,
   batch:12,signal
  })));
  if(signal?.aborted){setMoreLoading(false);return}
  const good=results.filter(r=>r.status==="fulfilled").map(r=>r.value);
  const failed=results.filter(r=>r.status==="rejected");
  if(good.length){const incoming=good.flatMap(r=>r.posts);setMisses(n=>incoming.some(x=>!posts.some(p=>p.id===x.id))?0:n+1);setPosts(old=>merge(old,incoming));setCursors(old=>({...old,...Object.fromEntries(good.map(x=>[x.name,x.next]))}))}
  if(failed.length)setError(good.length?"Some posts could not be loaded.":"Could not load more posts.");
  setMoreLoading(false);
 };
 if(account.status.loading)return <div className="tt-loading"><Loader2 size={17} className="rotating"/> Loading…</div>;
 if(specialDiscovery)return <section className={"tt-live tt-immersive"+(mobileMode?" tm-native-mobile":"")}><DiscoveryFeed key={JSON.stringify([initialTag,date,synced])} tag={initialTag||""} date={date} configured={configured} liked={liked} saved={saved} followed={followed} account={account} onTag={onTag} onBlog={onBlog} onLike={like} onSave={save} mobileMode={mobileMode} mobilePhotos={mobilePhotos}/></section>;
 return <section className={"tt-live"+(immersive?" tt-immersive":"")+(mobileMode?" tm-native-mobile":"")+(isBlog?" tm-blog-feed theme-"+activeTheme:"")}>
  {isBlog&&<BlogHeader name={singleName} info={blogInfo} followed={followed.includes(singleName)} onToggle={onToggleFollow||(()=>{})} month={month} onMonth={setMonth} cutoffDate={date} onThemeChange={setActiveTheme}/>}
  {isDashboard&&names.length===0&&<FeedEmpty message="Follow some blogs using the sidebar, then their posts will appear here." icon={Users}/>}
  {isDashboard&&!starter&&names.length>0&&<div className="tm-feed-source"><Users size={13}/> Following {names.length} {names.length===1?"blog":"blogs"} <span>·</span> <button onClick={()=>onBlog(names[0])}>View {names[0]} <ArrowRight size={12}/></button></div>}
  {(isTag||isBlog||type!=="all")&&<div className="tt-filterrow">
    <span className="tt-post-count">{isTag?"#"+effectiveTag:isBlog?singleName:"Posts"} {loading?"":viewPosts.length+" posts"}</span>
    <div className="tt-filtertools">
      <label><SlidersHorizontal size={13}/><select value={type} onChange={e=>setType(e.target.value)} aria-label="Filter post type">
        <option value="all">All posts</option><option value="photo">Photos</option><option value="text">Text</option><option value="quote">Quotes</option><option value="video">Video</option><option value="audio">Audio</option><option value="link">Links</option>
      </select></label>
      <label><Search size={13}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Filter posts" aria-label="Filter loaded posts"/></label>
    </div>
  </div>}
  {configured===null&&!tabPinned&&<div className="tt-loading"><Loader2 className="rotating"/><p>Loading…</p></div>}
  {configured===false&&!tabPinned&&<div className="tt-error"><AlertCircle size={16}/> Tumblr connection is unavailable. Check the Time Machine settings.</div>}
  {loading&&!tabPinned&&<div className="tt-loading"><Loader2 className="rotating"/><p>Loading posts…</p></div>}
  {partial&&<div className="tm-partial">{partial}</div>}
  {error&&<div className="tt-error"><AlertCircle size={16}/><span>{error}</span><button onClick={()=>window.location.reload()}>Retry</button></div>}
  {!tabPinned&&!loading&&configured===true&&viewPosts.length===0&&!error&&!(isDashboard&&names.length===0)&&<FeedEmpty message={tabPinned?"Nothing here yet.":month?"No posts found for "+formatMonth(month)+".":"No posts here. Try another blog, tag, or date."}/>}
  {tabPinned&&viewPosts.length===0&&<FeedEmpty message="Your liked and saved posts will show up here."/>}
  <div className="tt-post-list">{viewPosts.map(p=><PostCard theme={isBlog?activeTheme:null} key={p.id} post={p} liked={!!liked[p.id]} saved={!!saved[p.id]} onLike={like} onSave={save} onTag={onTag} onBlog={onBlog}/>)}</div>
  {!tabPinned&&hasMore&&!moreLoading&&!loading&&!error&&<NextPage automatic={misses<2&&!query} onMore={loadMore}/>}
  {moreLoading&&<div className="stream-spin" role="status" aria-label="Loading"/>}
 </section>;
}

// The overlay is outside the scroll container so the underlying feed stays mounted.
export default function LiveArchive(props){
 const {account,date,onTag,onBlog}=props;
 const {likes,saved,like,save}=account.library;
 const [chain,setChain]=useState([]);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const dialog=useRef(),request=useRef();
 const post=chain.at(-1);
 function close(){request.current?.abort();setChain([]);setMessage("");setBusy(false)}
 useEffect(()=>{close();return()=>request.current?.abort()},[date,account.status.signedIn]);
 useEffect(()=>{
  if(!post)return;
  if(!dialog.current.open)dialog.current.showModal();
  dialog.current.scrollTop=0;
 },[post]);
 async function open(item,lookup=false){
  setMessage("");
  if(!lookup){setChain([item]);return}
  if(!item.id){close();onBlog(item.blog);return}
  request.current?.abort();
  const c=new AbortController();request.current=c;setBusy(true);
  try{
   const params=new URLSearchParams({mode:"blog",id:item.id,blog:item.blog,before:cutoff(date)});
   const result=await fetch("/api/tumblr?"+params,{signal:c.signal}).then(r=>r.json());
   const found=result.posts?.find(p=>String(p.id)===String(item.id)&&p.date<=date);
   if(!found)throw Error();
   if(!c.signal.aborted)setChain(old=>[...old,found]);
  }catch{if(!c.signal.aborted)setMessage("This post is unavailable. You can still visit the blog.")}
  finally{if(!c.signal.aborted)setBusy(false)}
 }
 useEffect(()=>{
  if(account.status.loading||props.tab!=="dashboard"||props.initialBlog||props.initialTag)return;
  const params=new URLSearchParams(location.search);
  const blog=params.get("blog"),id=params.get("post");
  if(!validBlog(blog)||!blog||!/^\d{1,25}$/.test(id||""))return;
  window.history.replaceState(null,"",location.pathname);
  open({blog,id},true);
 },[account.status.loading]);
 async function copyLink(){
  const url=new URL("/",location.origin);
  url.search=new URLSearchParams({blog:post.blog,post:post.id,through:date});
  try{await navigator.clipboard.writeText(url.href);setMessage("Link copied.")}
  catch{setMessage(url.href)}
 }
 return <Detail.Provider value={open}>
  {!post&&(busy||message)&&<div className="tt-empty" role="status">{busy?"Loading post…":message}{!busy&&<button onClick={close}>Dismiss</button>}</div>}
  <Archive {...props}/>
  {post&&createPortal(<dialog className="post-detail" ref={dialog} aria-label="Post" onCancel={e=>{
   e.preventDefault();if(!dialog.current.querySelector(".tm-lightbox-backdrop"))close();
  }} onClick={e=>{if(e.target===dialog.current)close()}}>
   <header>{chain.length>1&&<button disabled={busy} onClick={()=>{setChain(chain.slice(0,-1));setMessage("")}}>‹ Back</button>}
    <strong>{post.blog}</strong>{/^\d+$/.test(post.id)&&<button onClick={copyLink}>Copy link</button>}
    <button aria-label="Close post" onClick={close}>Done</button></header>
   {(busy||message)&&<p role="status">{busy?"Loading…":message}</p>}
   <PostCard theme={read("tm-blog-themes",{})[post.blog]} detail key={post.id} post={post} liked={!!likes[post.id]} saved={!!saved[post.id]}
    onLike={like} onSave={save} onBlog={b=>{close();onBlog(b)}} onTag={t=>{close();onTag(t)}}/>
  </dialog>,document.body)}
 </Detail.Provider>;
}

export {fetchPage,cutoff,Avatar};
