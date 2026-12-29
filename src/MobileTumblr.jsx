import React,{useLayoutEffect,useEffect,useState,useRef} from "react";
import {Home,Search,LayoutGrid,List,UserRound,SquarePen,ChevronLeft,Clock3,RefreshCw,Heart,Bookmark,Users,Camera,Type,Quote,Link2,MessageCircle,Film,Headphones,Plus,ArrowLeft,X,ExternalLink,Compass} from "lucide-react";
import {matches} from "./browsing.js";
import LiveArchive from "./LiveArchive.jsx";
import AccountPanel from "./AccountPanel.jsx";

/**
 * Tumblr 3.0 (June-November 2012) inspired standalone iPhone interface.
 * Archive content, likes and saved posts are the SAME as the desktop.
 * Deliberately no simulated login, fake notes or fake upload success.
 */
const TYPES=[
 {id:"text",name:"Text",icon:Type},
 {id:"photo",name:"Photo",icon:Camera},
 {id:"quote",name:"Quote",icon:Quote},
 {id:"link",name:"Link",icon:Link2},
 {id:"chat",name:"Chat",icon:MessageCircle},
 {id:"video",name:"Video",icon:Film}
];

function MobileTumblr({
 date,tab,blog,tag,filterType,followed,notes,account,onToggleFollow,suggestedTags=[],
 onView,onTag,onBlog,onType,onTime,onPrefs,onNewText
}){
 const [query,setQuery]=useState("");
 const [photos,setPhotos]=useState(true);
 const [refreshKey,setRefreshKey]=useState({});
 const inputRef=useRef(null),scrollRef=useRef(null),savedScroll=useRef(0);
 const positions=useRef({}),serial=useRef(0),gesture=useRef(null);
 const [section,setSection]=useState("dashboard");
 const [stacks,setStacks]=useState({dashboard:[],account:[],explore:[]});
 const [visited,setVisited]=useState(false);
 const [composing,setComposing]=useState(false);
 const stack=stacks[section],current=stack.at(-1);
 const active=current?.id||section;
 const screen=composing?"compose":current||section==="dashboard"?"feed":section;
 const title=composing?"New Post":current?.title||(section==="account"?account.profile.handle:section==="explore"?"Explore":"Dashboard");
 const back=stack.at(-2)?.title||(section==="explore"?"Explore":section==="account"?"Account":"Dashboard");
 const isFeed=screen==="feed";
 const savePosition=()=>{positions.current[active]=scrollRef.current?.scrollTop||0};
 useLayoutEffect(()=>{
  scrollRef.current?.scrollTo(0,composing?0:positions.current[active]||0);
 },[active,composing]);
 useLayoutEffect(()=>{positions.current={};savedScroll.current=0;scrollRef.current?.scrollTo(0,0)},[date]);
 function switchTab(next){
  if(!composing)savePosition();
  setComposing(false);
  if(next==="explore")setVisited(true);
  if(section===next&&!composing){
   if(current)setStacks(old=>({...old,[section]:[]}));
   else scrollRef.current?.scrollTo({top:0,behavior:"smooth"});
  }
  setSection(next);
 }
 function push(route){
  if(query.trim()&&screen==="explore"){positions.current.explore=savedScroll.current;setQuery("")}
  else savePosition();
  const id="route"+(++serial.current);
  if(stack.length>=6)delete positions.current[stack[0].id];
  setStacks(old=>({...old,[section]:[...old[section].slice(-5),{...route,id}]}));
 }
 function change(view){
  if(view==="dashboard")switchTab("dashboard");
  else push({tab:view,title:{likes:"Likes",saved:"Bookmarks",notes:"Posts"}[view]});
 }
 function editQuery(value){
  if(!query.trim())savedScroll.current=scrollRef.current?.scrollTop||0;
  setQuery(value);
  if(!value.trim())requestAnimationFrame(()=>scrollRef.current?.scrollTo(0,savedScroll.current));
 }
 function chooseTag(next){
  const name=next.replace(/^#/,"").trim();
  if(!name)return;
  onTag(name);push({tag:name,tab:"explore",title:"#"+name});
 }
 function chooseBlog(name){onBlog(name);push({blog:name,title:name})}
 function goBack(){
  if(composing){setComposing(false);return}
  if(!current){switchTab("dashboard");return}
  delete positions.current[active];
  setStacks(old=>({...old,[section]:stack.slice(0,-1)}));
 }
 function compose(type){
  setComposing(false);
  if(type==="text"){onNewText();return}
  const id="route"+(++serial.current);
  setSection("dashboard");setStacks(old=>({...old,dashboard:[{id,type,title:TYPES.find(t=>t.id===type).name+" Posts"}]}));
 }
 function startGesture(e){
  if(e.touches.length!==1||e.target.closest('[role=dialog],input,textarea,select'))return;
  const t=e.touches[0];gesture.current={x:t.clientX,y:t.clientY,top:scrollRef.current.scrollTop<=0};
 }
 function finishGesture(e){
  const start=gesture.current;gesture.current=null;
  if(!start||e.touches.length)return;
  const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;
  if(current&&start.x<32&&dx>78&&dx>2*Math.abs(dy))goBack();
  else if(start.top&&dy>82&&dy>2*Math.abs(dx)&&!query&&(screen==="explore"||active==="dashboard"||current?.tag)){
   positions.current[active]=0;setRefreshKey(old=>({...old,[active]:(old[active]||0)+1}));
  }
 }
 useEffect(()=>{
  if(tab==="notes"&&current?.tab!=="notes")push({tab:"notes",title:"Posts"});
 },[tab]);
 useEffect(()=>{
  function escape(e){if(e.key==="Escape"&&!document.querySelector('[role=dialog]'))goBack()}
  window.addEventListener("keydown",escape);return()=>window.removeEventListener("keydown",escape);
 });
 const shared={mobileMode:true,date,followed,account,onToggleFollow,onTag:chooseTag,onBlog:chooseBlog};
 const matching=matches(query,suggestedTags);
 const blogQuery=query.trim().replace(/^@/,"").toLowerCase();
 const isFullCompose=screen==="compose";
 return <div className={"tm-iphone"+(isFullCompose?" tm-iphone-composing":"")} aria-label="Tumblr 2012 iPhone interface">
  <div className="tm-ios-toolbar">
    <div className="tm-ios-nav">
      <div className="tm-ios-nav-leading">{(screen!=="feed"||current)?
       <button className="tm-ios-back" onClick={goBack} aria-label={"Back to "+(current?back:"dashboard")}><ChevronLeft size={20}/> <span>{current?back:"Dashboard"}</span></button>:
       <button className="tm-ios-logo-mini" onClick={()=>switchTab("account")} aria-label="Open account">t</button>}
      </div>
      <strong className="tm-ios-nav-title">{title}</strong>
      <div className="tm-ios-nav-trailing">
       {screen==="feed"?<button className="tm-ios-history" onClick={onTime} title="Time controls" aria-label="Open Time Machine"><Clock3 size={19}/></button>:
       screen==="explore"&&query.trim()?<button onClick={()=>{setQuery("");inputRef.current?.focus()}} aria-label="Clear search"><X size={17}/></button>:
       <button className="tm-ios-history" onClick={onTime} aria-label="Time Machine"><Clock3 size={18}/></button>}
      </div>
    </div>
  </div>

  <div className="tm-iphone-scroll" ref={scrollRef} onTouchStart={startGesture} onTouchEnd={finishGesture} onTouchCancel={()=>gesture.current=null}>
    <div hidden={active!=="dashboard"||composing}>
      <LiveArchive {...shared} key={refreshKey.dashboard||0} tab="dashboard"/>
    </div>
    {Object.values(stacks).flat().map(route=><div className="route-pane" hidden={active!==route.id||composing} key={route.id}>
     {route.tab==="notes"?<div className="tm-ios-notes">
        <div className="tm-ios-section-header">YOUR POSTS</div>
        {notes.length?notes.map(post=><article className="tm-ios-draft" key={post.id}><small>{post.date} · Private draft</small><h3>{post.title||"Untitled"}</h3><p>{post.text}</p></article>):<div className="tm-ios-info">No drafts yet. Tap Compose, then Text, to save one.</div>}
        <button className="tm-ios-draft-button" onClick={onNewText}><SquarePen size={16}/> Write a post</button>
      </div>:
      <LiveArchive {...shared} key={refreshKey[route.id]||0} tab={route.tab||"dashboard"} initialType={route.type||"all"} initialTag={route.tag} initialBlog={route.blog}/>}
    </div>)}
    {visited&&<div key="explore" hidden={screen!=="explore"} className="tm-ios-tag-page tm-ios-explore-page">
      <form onSubmit={e=>{e.preventDefault();if(query.startsWith("@")&&/^[a-z0-9_-]{1,64}$/.test(blogQuery))chooseBlog(blogQuery);else if(query.trim())chooseTag(query.trim().replace(/^#/,""))}}>
        <div className="tm-ios-search-input"><Search size={17}/><input ref={inputRef} type="search" value={query} onChange={e=>editQuery(e.target.value)} placeholder="Search tags" maxLength={80} aria-label="Search Tumblr tags" autoComplete="off"/>
          {!query&&<button type="button" className="era-layout" aria-label={photos?"Show posts":"Show photo grid"} onClick={()=>{
            setPhotos(!photos);scrollRef.current?.scrollTo(0,0);
          }}>{photos?<List size={18}/>:<LayoutGrid size={17}/>}</button>}
        </div>
      </form>
      {query.trim()?<>
        <div className="tm-ios-section-header">MATCHING TAGS</div>
        <div className="tm-ios-tag-list">{matching.map((name,i)=><button key={name} onClick={()=>chooseTag(name)}><span className={"tm-ios-tag-icon n"+i}>#</span><span className="tm-ios-tag-label"><strong>{name}</strong><small>View tag</small></span><span className="tm-ios-chevron">›</span></button>)}
        {/^[a-z0-9_-]{1,64}$/.test(blogQuery)&&<button onClick={()=>chooseBlog(blogQuery)}>Visit @{blogQuery}</button>}</div>
      </>:null}
      <div hidden={!!query.trim()}>
        <LiveArchive key={refreshKey.explore||0} mobileMode mobilePhotos={photos} account={account} onToggleFollow={onToggleFollow} date={date} tab="explore" initialTag="" initialBlog="" initialType="all" followed={followed} onTag={chooseTag} onBlog={chooseBlog}/>
      </div>
    </div>}
    {screen==="account"&&<div className="tm-ios-account">
      <details className="era-profile">
        <summary><span>{account.profile.avatar?<img src={account.profile.avatar} alt=""/>:"t"}</span>
         <strong>{account.profile.handle}<small>{account.status.signedIn?"Account settings":"Sign in"}</small></strong>
        </summary>
        <AccountPanel compact account={account}/>
      </details>
      <div className="tm-ios-account-list">
        <button onClick={()=>change("dashboard")}><Home size={19}/> Dashboard <span>›</span></button>
        <button onClick={()=>change("likes")}><Heart size={19}/> Likes <span>›</span></button>
        <button onClick={()=>change("saved")}><Bookmark size={19}/> Saved posts <span>›</span></button>
        <button onClick={()=>change("notes")}><SquarePen size={19}/> Posts <span>›</span></button>
      </div>
      <div className="tm-ios-section-header">FOLLOWING ({followed.length})</div>
      <div className="tm-ios-account-list">{followed.length?followed.map(name=><button onClick={()=>chooseBlog(name)} key={name}><span className="tm-ios-mini-avatar">{name.slice(0,1).toUpperCase()}</span>{name}<span>›</span></button>):<div className="tm-ios-info">Your followed blogs will appear here.</div>}</div>
      <div className="tm-ios-account-list tm-ios-account-last"><button onClick={onPrefs}>Preferences <span>›</span></button><button onClick={onTime}><Clock3 size={19}/> Time Machine <span>›</span></button></div>
    </div>}
    {isFullCompose&&<div className="tm-ios-compose">
      <div className="tm-ios-compose-grid">{TYPES.map(({id,name,icon:Icon})=><button key={id} className={"tm-ios-compose-type "+id} onClick={()=>compose(id)}>
        <span>{id==="text"?<b>Aa</b>:id==="quote"?<b>❝</b>:id==="chat"?<b>hi!</b>:<Icon size={45} strokeWidth={2.4}/>}</span><strong>{name}</strong>
      </button>)}</div>
      <p className="tm-ios-compose-note">Text saves a private draft. Other post types browse the archive.</p>
    </div>}
  </div>

  <nav className="tm-ios-tabbar" aria-label="Tumblr iPhone bottom navigation">
    <button className={section==="dashboard"&&!composing?"selected":""} onClick={()=>change("dashboard")} aria-label="Dashboard"><Home size={25} fill={section==="dashboard"&&!composing?"currentColor":"none"}/><small>Dashboard</small></button>
    <button className={section==="explore"&&!composing?"selected":""} onClick={()=>{switchTab("explore")}} aria-label="Explore"><svg width="26" height="26" viewBox="0 0 26 26"><path fill="currentColor" fillRule="evenodd" d="M2 14 14 2H24V12L12 24ZM16 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0"/></svg><small>Explore</small></button>
    <button className={section==="account"&&!composing?"selected":""} onClick={()=>switchTab("account")} aria-label="Account"><UserRound size={24} fill={screen==="account"?"currentColor":"none"}/><small>Account</small></button>
    <button className={screen==="compose"?"selected compose-active":"compose-button"} onClick={()=>{if(!composing)savePosition();setComposing(!composing)}} aria-label="Compose"><SquarePen size={23}/><small>Post</small></button>
  </nav>
 </div>;
}
export default MobileTumblr;
