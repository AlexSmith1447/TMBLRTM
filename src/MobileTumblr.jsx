import React,{useEffect,useState,useRef} from "react";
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
 const [screen,setScreen]=useState("feed");
 const [query,setQuery]=useState("");
 const [photos,setPhotos]=useState(true);
 const [origin,setOrigin]=useState("");
 const savedScroll=useRef(0);
 const [refreshKey,setRefreshKey]=useState(0);
 const inputRef=useRef(null);
 const scrollRef=useRef(null);
 const isFeed=screen==="feed";
 const title=screen==="explore"?"Explore":screen==="account"?account.profile.handle:screen==="compose"?"New Post":tab==="likes"?"Likes":tab==="saved"?"Bookmarks":tab==="notes"?"Posts":blog?blog:tag?"#"+tag:filterType!=="all"?TYPES.find(t=>t.id===filterType)?.name+" Posts":"Dashboard";
 function change(view,nextScreen="feed"){
  if(view)onView(view);
  if(view||nextScreen!=="feed")setOrigin("");
  setScreen(nextScreen);

  scrollRef.current?.scrollTo({top:0,behavior:"instant"});
 }
 function captureGrid(){
  if(!query.trim())savedScroll.current=scrollRef.current?.scrollTop||0;
 }
 function restoreGrid(){
  requestAnimationFrame(()=>scrollRef.current?.scrollTo(0,savedScroll.current));
 }
 function editQuery(value){
  captureGrid();
  setQuery(value);
  if(!value.trim())restoreGrid();
 }
 function rememberExplore(){
  captureGrid();
  setOrigin("explore");
 }
 function chooseTag(next){
  if(!next.trim())return;
  if(screen==="explore"){
   rememberExplore();
  }
  onTag(next);setQuery("");change(null,"feed");
 }
 function goBack(){
  if(origin==="explore"){
   setScreen("explore");setOrigin("");
   restoreGrid();
  }else change("dashboard");
 }
 function chooseBlog(next){if(screen==="explore"){rememberExplore();setQuery("")}onBlog(next);change(null,"feed")}
 function compose(type){setScreen("feed");if(type==="text")onNewText();else onType(type)}
 useEffect(()=>{if(screen==="feed")scrollRef.current?.scrollTo({top:0,behavior:"instant"})},[tab,blog,tag,filterType,date]);
 useEffect(()=>{const listener=e=>{if(e.key==="Escape"&&screen!=="feed")setScreen("feed")};window.addEventListener("keydown",listener);return()=>window.removeEventListener("keydown",listener)},[screen]);
 const matching=matches(query,suggestedTags);
 const blogQuery=query.trim().replace(/^@/,"").toLowerCase();
 const isFullCompose=screen==="compose";
 return <div className={"tm-iphone"+(isFullCompose?" tm-iphone-composing":"")} aria-label="Tumblr 2012 iPhone interface">
  <div className="tm-ios-toolbar">
    <div className="tm-ios-nav">
      <div className="tm-ios-nav-leading">{(screen!=="feed"||blog||tag||tab!=="dashboard"||filterType!=="all")?
       <button className="tm-ios-back" onClick={goBack} aria-label={origin?"Back to Explore":"Back to dashboard"}><ChevronLeft size={20}/> <span>{origin?"Explore":"Dashboard"}</span></button>:
       <button className="tm-ios-logo-mini" onClick={()=>setScreen("account")} aria-label="Open account">t</button>}
      </div>
      <strong className="tm-ios-nav-title">{title}</strong>
      <div className="tm-ios-nav-trailing">
       {screen==="feed"?<button className="tm-ios-history" onClick={onTime} title="Time controls" aria-label="Open Time Machine"><Clock3 size={19}/></button>:
       screen==="explore"&&query.trim()?<button onClick={()=>{setQuery("");inputRef.current?.focus()}} aria-label="Clear search"><X size={17}/></button>:
       <button className="tm-ios-history" onClick={onTime} aria-label="Time Machine"><Clock3 size={18}/></button>}
      </div>
    </div>
  </div>

  <div className="tm-iphone-scroll" ref={scrollRef} >
    {isFeed&&<>
      {tab==="notes"?<div className="tm-ios-notes">
        <div className="tm-ios-section-header">YOUR POSTS</div>
        {notes.length?notes.map(post=><article className="tm-ios-draft" key={post.id}><small>{post.date} · Private draft</small><h3>{post.title||"Untitled"}</h3><p>{post.text}</p></article>):<div className="tm-ios-info">No drafts yet. Tap Compose, then Text, to save one.</div>}
        <button className="tm-ios-draft-button" onClick={onNewText}><SquarePen size={16}/> Write a post</button>
      </div>:
      <LiveArchive
        key={"mobile-"+refreshKey}
        mobileMode
        date={date} tab={tab} initialBlog={blog} initialTag={tag}
        initialType={filterType} followed={followed} account={account} onToggleFollow={onToggleFollow} onTag={chooseTag} onBlog={chooseBlog}
      />}
    </>}
    {(screen==="explore"||origin==="explore")&&<div key="explore" hidden={screen!=="explore"} className="tm-ios-tag-page tm-ios-explore-page">
      <form onSubmit={e=>{e.preventDefault();if(query.startsWith("@")&&/^[a-z0-9_-]{1,64}$/.test(blogQuery))chooseBlog(blogQuery);else if(query.trim())chooseTag(query.trim().replace(/^#/,""))}}>
        <div className="tm-ios-search-input"><Search size={17}/><input ref={inputRef} type="search" value={query} onChange={e=>editQuery(e.target.value)} placeholder="Search tags" maxLength={80} aria-label="Search Tumblr tags" autoComplete="off"/>
          {!query&&<button type="button" className="era-layout" aria-label={photos?"Show posts":"Show photo grid"} onClick={()=>{
            setPhotos(!photos);scrollRef.current?.scrollTo(0,0);
          }}>{photos?<List size={18}/>:<LayoutGrid size={17}/>}</button>}
        </div>
      </form>
      {query.trim()?<>
        <div className="tm-ios-section-header">MATCHING TAGS</div>
        <div className="tm-ios-tag-list">{matching.map((name,i)=><button key={name} onClick={()=>chooseTag(name)}><span className={"tm-ios-tag-icon n"+i}>#</span><span className="tm-ios-tag-label"><strong>{name}</strong><small>Browse historical posts</small></span><span className="tm-ios-chevron">›</span></button>)}
        {/^[a-z0-9_-]{1,64}$/.test(blogQuery)&&<button onClick={()=>chooseBlog(blogQuery)}>Visit @{blogQuery}</button>}</div>
      </>:null}
      <div hidden={!!query.trim()}>
        <LiveArchive key={refreshKey} mobileMode mobilePhotos={photos} account={account} onToggleFollow={onToggleFollow} date={date} tab="explore" initialTag="" initialBlog="" initialType="all" followed={followed} onTag={chooseTag} onBlog={chooseBlog}/>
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
    <button className={isFeed&&tab==="dashboard"&&!tag&&!blog?"selected":""} onClick={()=>change("dashboard")} aria-label="Dashboard"><Home size={25} fill={isFeed&&tab==="dashboard"&&!tag&&!blog?"currentColor":"none"}/><small>Dashboard</small></button>
    <button className={screen==="explore"||(isFeed&&tab==="explore")?"selected":""} onClick={()=>{setQuery("");if(screen==="explore")setRefreshKey(n=>n+1);change(null,"explore")}} aria-label="Explore"><svg width="26" height="26" viewBox="0 0 26 26"><path fill="currentColor" fillRule="evenodd" d="M2 14 14 2H24V12L12 24ZM16 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0"/></svg><small>Explore</small></button>
    <button className={screen==="account"?"selected":""} onClick={()=>change(null,"account")} aria-label="Account"><UserRound size={24} fill={screen==="account"?"currentColor":"none"}/><small>Account</small></button>
    <button className={screen==="compose"?"selected compose-active":"compose-button"} onClick={()=>change(null,"compose")} aria-label="Compose"><SquarePen size={23}/><small>Post</small></button>
  </nav>
 </div>;
}
export default MobileTumblr;
