import React,{useLayoutEffect,useEffect,useState,useRef,useMemo} from "react";
import {createRoot} from "react-dom/client";
import {Home,Compass,Tag,Heart,Bookmark,CalendarDays,Users,ChevronRight,Menu,Sun,Moon,Info,Camera,Quote,Type,Link2,MessageSquare,Video,Headphones,Plus,ExternalLink,X,ArrowLeft,ArrowRight,Search,Clock3,Settings,BookOpen,Archive,Check} from "lucide-react";
import {matches,rememberQuery} from "./browsing.js";
import LiveArchive from "./LiveArchive.jsx";
import MobileTumblr from "./MobileTumblr.jsx";
import AccountPanel from "./AccountPanel.jsx";
import {usePseudoAccount} from "./account.js";
import {DEFAULT_TOPICS,buildPostGraph,chooseGraphTopics} from "./graphDiscovery.js";
import "./style.css";
import "./search.css";
import "./classic2012.css";
import "./iphone2012.css";
import "./discovery.css";
import "./era.css";
import "./stream.css";
import {useDesktop,Radar} from "./Desktop";

const read=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
const userDate=()=>{
 const d=new URLSearchParams(location.search).get("through");
 return /^201[0-5]-\d\d-\d\d$|^2009-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)?d:read("tm-date","2012-12-31");
};
const formats=[["text","Text",Type],["photo","Photo",Camera],["quote","Quote",Quote],["link","Link",Link2],["chat","Chat",MessageSquare],["audio","Audio",Headphones],["video","Video",Video]];
const phoneViewport=()=>typeof window!=="undefined"&&(window.matchMedia("(max-width: 700px)").matches||(/iPhone|iPod|Android.+Mobile/i.test(navigator.userAgent)&&window.innerWidth<1024));
const validBlog=raw=>{let name=raw.trim().toLowerCase().replace(/^https?:\/\//,"").replace(/^www\./,"").replace(/\.tumblr\.com.*$/,"").replace(/\/.*$/,"");return /^[a-z0-9_-]{1,64}$/.test(name)?name:null};
function DateSlider({date,draft}){
 const [day,setDay]=useState(Date.parse(date)/86400000);
 const label=new Date(day*86400000).toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric",timeZone:"UTC"});
 return <label className="era-date">
  <output>{label}</output>
  <input type="range" aria-label="Historical cutoff" aria-valuetext={label}
   min={Date.UTC(2009,0,1)/86400000} max={Date.UTC(2015,11,31)/86400000}
   value={day} onChange={e=>{setDay(+e.target.value);draft.current=new Date(+e.target.value*86400000).toISOString().slice(0,10)}}/>
  <span>2009 <b>2015</b></span>
 </label>
}
function App(){
  const desktop=useDesktop();
  const account=usePseudoAccount();
  const [accountOpen,setAccountOpen]=useState(false);
  const [date,setDate]=useState(userDate);
  const [tab,setTab]=useState("dashboard");
  const [filterType,setFilterType]=useState("all");
  const [visit,setVisit]=useState(0);
  const [tag,setTag]=useState("");
  const [blog,setBlog]=useState("");
  const [night,setNight]=useState(()=>read("tm-dark",false));
  const [mobile,setMobile]=useState(false);
  const [phoneUI,setPhoneUI]=useState(phoneViewport);
  useEffect(()=>{const refresh=()=>setPhoneUI(phoneViewport());window.addEventListener("resize",refresh);window.addEventListener("orientationchange",refresh);return()=>{window.removeEventListener("resize",refresh);window.removeEventListener("orientationchange",refresh)}},[]);
  const [notes,setNotes]=useState(()=>read("tm-posts",[]));
  const [showEditor,setShowEditor]=useState(false);
  const [draft,setDraft]=useState({title:"",text:"",tags:""});
  const [savedBlogs,setSavedBlogs]=useState(()=>{const v=read("tm-follows",["staff"]);return v.length===2&&v[0]==="staff"&&v[1]==="internetghost"?["staff"]:v});
  const followed=account.status.signedIn?account.profile.follows:savedBlogs;
  const userNotes=account.status.signedIn?account.profile.drafts:notes;
  const [drawer,showDrawer]=useState(false);
  const draftDate=useRef(null);
  const setDrawer=open=>{
    if(!open&&draftDate.current)setDate(draftDate.current);
    draftDate.current=null;
    showDrawer(open);
  };
  const [toolTab,setToolTab]=useState("time");
  const [importMode,setImportMode]=useState("blog");
  const [importValue,setImportValue]=useState("");
  const [search,setSearch]=useState("");
  const [importError,setImportError]=useState("");
  const [searchOpen,setSearchOpen]=useState(false);
  const searchRef=useRef(null);
  const drawerCloseRef=useRef(null);
  useEffect(()=>{const close=e=>{if(!searchRef.current?.contains(e.target))setSearchOpen(false)};document.addEventListener("pointerdown",close);return()=>document.removeEventListener("pointerdown",close)},[]);
  useEffect(()=>localStorage.setItem("tm-date",JSON.stringify(date)),[date]);
  useEffect(()=>localStorage.setItem("tm-dark",JSON.stringify(night)),[night]);
  useEffect(()=>{if(!account.status.signedIn)localStorage.setItem("tm-follows",JSON.stringify(savedBlogs))},[savedBlogs,account.status.signedIn]);
  useEffect(()=>{if(!account.status.signedIn)localStorage.setItem("tm-posts",JSON.stringify(notes))},[notes,account.status.signedIn]);
  useEffect(()=>{if(!drawer)return;const original=document.body.style.overflow;document.body.style.overflow="hidden";const key=e=>{if(e.key==="Escape")setDrawer(false)};window.addEventListener("keydown",key);drawerCloseRef.current?.focus();return()=>{document.body.style.overflow=original;window.removeEventListener("keydown",key)}},[drawer]);
  const toggleFollow=name=>{
    if(account.status.signedIn)account.follow(name);
    else setSavedBlogs(prev=>prev.includes(name)?prev.filter(x=>x!==name):[name,...prev])
  };
  // Keep the latest desktop routes mounted for native Back and Forward.
  const [recent,setRecent]=useState([]);
  const restoring=useRef(false),lastRoute=useRef(null),scrolls=useRef(new Map());
  const route={tab,blog,tag,filterType,visit};
  const routeKey=JSON.stringify([tab,blog,tag,filterType,tag?visit:0]);
  useEffect(()=>{
    if(phoneUI)return;
    const auto=history.scrollRestoration;
    history.scrollRestoration="manual";
    const back=e=>{
      const r=e.state?.tumblrRoute;
      if(!r)return;
      restoring.current=true;
      setVisit(r.visit);setTab(r.tab);setBlog(r.blog);setTag(r.tag);setFilterType(r.filterType);
      setSearchOpen(false);setDrawer(false);setAccountOpen(false);
    };
    window.addEventListener("popstate",back);
    return()=>{window.removeEventListener("popstate",back);history.scrollRestoration=auto};
  },[phoneUI]);
  useLayoutEffect(()=>{
    if(phoneUI){lastRoute.current=null;return}
    const prior=lastRoute.current;
    if(!restoring.current){
      if(!prior)history.replaceState({tumblrRoute:route},"",location.href);
      else if(prior!==routeKey)history.pushState({tumblrRoute:route},"",location.pathname);
    }
    restoring.current=false;
    lastRoute.current=routeKey;
    setRecent(old=>[{key:routeKey,route,date},...old.filter(x=>x.key!==routeKey&&x.date===date)].slice(0,6));
    window.scrollTo(0,scrolls.current.get(routeKey)||0);
    const remember=()=>scrolls.current.set(routeKey,window.scrollY);
    window.addEventListener("scroll",remember,{passive:true});
    return()=>window.removeEventListener("scroll",remember);
  },[routeKey,date,phoneUI]);
  const panes=[{key:routeKey,route},...recent.filter(x=>x.date===date&&x.key!==routeKey)];
  const view=key=>{setTab(key);setTag("");setBlog("");setFilterType("all");setMobile(false)};
  const browseBlog=name=>{setBlog(name);setTag("");setTab("dashboard");setFilterType("all");setDrawer(false);setMobile(false)};
  const browseTag=name=>{name=name.trim().replace(/^#/,"").trim();if(!name)return;rememberQuery(name);setVisit(v=>v+1);setTag(name);setBlog("");setTab("explore");setFilterType("all");setDrawer(false);setMobile(false)};
  const browseType=type=>{setFilterType(type);setTab("dashboard");setTag("");setBlog("")};

  const saveNote=()=>{
    if(!draft.text.trim())return;
    const p={id:String(Date.now()),blog:account.status.signedIn?account.profile.handle:"my-time-capsule",date,
      type:"text",title:draft.title,text:draft.text,tags:draft.tags.split(",").map(t=>t.trim().replace(/^#/,"")).filter(Boolean),notes:0};
    if(account.status.signedIn)account.draft({...p,tags:draft.tags});else setNotes([p,...notes]);
    setDraft({title:"",text:"",tags:""});setShowEditor(false);setTab("notes")
  };
  const goSearch=e=>{e.preventDefault();const value=search.trim().replace(/^#/,"");if(!value){view("explore");setSearchOpen(false);return}if(value){if(value.startsWith("@")&&validBlog(value.slice(1)))browseBlog(validBlog(value.slice(1)));else browseTag(value);setSearch("");setSearchOpen(false)}};
  const {likes,saved}=account.library;
  const candidateTags=useMemo(()=>chooseGraphTopics(buildPostGraph([],{liked:likes,saved,followed}),0,10),[likes,saved,followed]);
  const suggestions=matches(search,candidateTags).slice(0,6);
  const matchingBlogs=[...new Set([...(search.trim()?[validBlog(search.replace(/^@/,""))]:[]),...followed.filter(x=>x.includes(search.toLowerCase()))])].filter(Boolean).slice(0,3);
  const submitImport=e=>{e.preventDefault();const value=importValue.trim().replace(/^#/,"");if(!value){setImportError("Enter a blog or tag.");return}if(importMode==="blog"){const name=validBlog(value);if(!name){setImportError("Enter a valid Tumblr blog name.");return}if(!followed.includes(name))toggleFollow(name);browseBlog(name)}else{browseTag(value)}setImportError("");setImportValue("")};
  const title=tab==="explore"?"Explore":tab==="likes"?"Likes":tab==="saved"?"Saved posts":tab==="notes"?"Posts":"Dashboard";
  return <div {...(phoneUI?{}:desktop.attrs)} data-tm-ui-release="era-v4" data-period={date<"2011"?"early":date<"2014"?"classic":"late"} className={"app classic immersive"+(night?" night":"")+(phoneUI?" has-iphone-ui":"")}>
    {account.error&&account.error!=="Profile connection unavailable"&&<div role="alert" className="era-account-error">{account.error}</div>}
    {phoneUI?<MobileTumblr account={account} date={date} tab={tab} blog={blog} tag={tag} filterType={filterType} followed={followed} notes={userNotes} suggestedTags={candidateTags} onToggleFollow={toggleFollow} onView={view} onTag={browseTag} onBlog={browseBlog} onType={browseType} onNewText={()=>setShowEditor(true)} onPrefs={()=>{setToolTab("settings");setDrawer(true)}} onTime={()=>{setToolTab("time");setDrawer(true)}}/>:<>
    <header className="classic-topbar"><div className="classic-top-inner">
      <button className="classic-logo" onClick={()=>view("dashboard")} title="Dashboard">tumblr<span>.</span></button>
      <nav className={"classic-topnav"+(mobile?" expanded":"")} aria-label="Main navigation">
        <button className={tab==="dashboard"?"active":""} onClick={()=>view("dashboard")}><Home size={14}/> Dashboard</button>
        <button className={tab==="explore"?"active":""} onClick={()=>view("explore")}><Compass size={14}/> Explore</button>
        <button className={tab==="likes"?"active":""} onClick={()=>view("likes")}><Heart size={14}/> Likes</button>
        <button className={tab==="saved"?"active":""} onClick={()=>view("saved")}><Bookmark size={14}/> Saved</button>
      </nav>
      <div className="tm-search-wrap" ref={searchRef}>
      <form className="classic-global-search" onSubmit={goSearch} role="search"><Search size={15}/><input aria-label="Search Tumblr tags" value={search} onFocus={()=>setSearchOpen(true)} onKeyDown={e=>{if(e.key==="Escape")setSearchOpen(false)}} onChange={e=>{setSearch(e.target.value);setSearchOpen(true)}} placeholder="Search tags" autoComplete="off" /></form>
      {searchOpen&&<div className="tm-search-popup">
        <div className="tm-search-title">Tags</div>
        {suggestions.map((name,i)=><button type="button" key={name} className="tm-search-suggestion" onClick={()=>{browseTag(name);setSearchOpen(false);setSearch("")}}><span className={"tm-search-icon n"+i}>#</span><span><strong>{name}</strong><small>Browse posts</small></span><ChevronRight size={13}/></button>)}
        {matchingBlogs.length>0&&<><div className="tm-search-title">Blogs</div>{matchingBlogs.map((name,i)=><button type="button" key={name} className="tm-search-suggestion" onClick={()=>{browseBlog(name);setSearchOpen(false);setSearch("")}}><span className={"tm-search-icon b"+i}>{name[0].toUpperCase()}</span><span><strong>{name}</strong><small>Visit blog</small></span><ChevronRight size={13}/></button>)}</>}
        {suggestions.length===0&&matchingBlogs.length===0&&<div className="tm-search-noresults">Press Enter to search #{search.trim()}</div>}
        <button type="button" className="tm-search-all" onClick={goSearch}>{search.trim()?"Search":"Explore"} <ArrowRight size={13}/></button>
      </div>}
    </div>
      <div className="classic-top-utils">
        <button title="Preferences" aria-label="Preferences" onClick={()=>{setToolTab("settings");setDrawer(true)}} className="tm-secret-trigger"><Settings size={20}/></button>
        <button className="tm-secret-trigger" onClick={()=>{setToolTab("time");setDrawer(true)}} title="Time Machine" aria-label="Open Time Machine" aria-haspopup="dialog"><Clock3 size={17}/></button>
        <button className="classic-menu" onClick={()=>setMobile(!mobile)} title="Open menu" aria-label="Open navigation"><Menu size={20}/></button>
      </div>
    </div></header>
    <div className="classic-shell">
      <div className="classic-main-col">
        {tab!=="notes"&&<div className="classic-composer"><button className="classic-avatar" onClick={()=>setAccountOpen(true)} title="Your account">{account.status.signedIn&&account.profile.avatar?<img src={account.profile.avatar} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:"t"}</button><div className="classic-composer-card">
          {formats.map(([kind,label,Icon])=><button key={kind} onClick={()=>kind==="text"?setShowEditor(true):browseType(kind)} title={kind==="text"?"Create a local draft":"Show "+label.toLowerCase()+" posts"}><span className={"classic-composer-icon "+kind}>{kind==="text"?<span>Aa</span>:<Icon size={24} strokeWidth={2.6}/>}</span><small>{label}</small></button>)}
        </div></div>}
        {tab==="notes"?<section className="classic-notes"><div className="classic-page-heading"><h1>Posts</h1><p>Your private drafts</p></div><button onClick={()=>setShowEditor(true)} className="classic-new-note"><Plus size={16}/> New post</button>{userNotes.length===0?<p className="classic-no-notes">No drafts yet.</p>:userNotes.map(p=><article key={p.id} className="classic-note"><small>{p.date}</small><h2>{p.title||"Untitled"}</h2><p>{p.text}</p><span>{p.tags?.map(t=>"#"+t).join(" ")}</span></article>)}</section>:
         <><div className={"classic-bar"+(tab==="dashboard"&&!blog&&filterType==="all"?" era-home":"")}><h1>{title}{blog&&<span> / {blog}</span>}{tag&&<span> / #{tag}</span>}{filterType!=="all"&&<span> / {filterType} posts</span>}</h1>{(blog||tag||filterType!=="all")&&<button onClick={()=>history.state?.tumblrRoute&&recent.length>1?history.back():view("dashboard")}>‹ Back</button>}</div>
         </>}
         {panes.filter(p=>p.route.tab!=="notes").map(({key,route:r})=><div key={key} hidden={key!==routeKey}>
           <LiveArchive account={account} immersive date={date} tab={r.tab} initialBlog={r.blog} initialTag={r.tag} onBlog={browseBlog} onTag={browseTag} followed={followed} onToggleFollow={toggleFollow} initialType={r.filterType}/>
         </div>)}
      </div>
      <aside className="classic-sidebar">
        <div className="classic-profile"><button type="button" className="tm-account-sidebar-button classic-profile-top" onClick={()=>setAccountOpen(true)}>
  <span className="tm-account-sidebar-image">{account.status.signedIn&&account.profile.avatar?<img src={account.profile.avatar} alt=""/>:"t"}</span>
  <span className="tm-account-sidebar-label"><strong>{account.profile.handle}</strong><small>{account.status.signedIn?"Account":"Sign in"}</small></span>
 </button>
          <div className="classic-community"><div className="classic-community-count"><Users size={13}/> Following <strong>{followed.length}</strong> {followed.length===1?"blog":"blogs"}</div><button onClick={()=>{setToolTab("import");setDrawer(true)}}><Plus size={14}/> Find blogs <ChevronRight size={13}/></button></div>
          <nav>
          <button onClick={()=>view("dashboard")}><Home size={15}/> Dashboard <ChevronRight size={12}/></button>
          <button onClick={()=>view("likes")}><Heart size={15}/> Liked {Object.keys(likes).length.toLocaleString()} {Object.keys(likes).length===1?"post":"posts"} <ChevronRight size={12}/></button>
          <button onClick={()=>view("saved")}><Bookmark size={15}/> Saved posts <ChevronRight size={12}/></button>
          <button onClick={()=>view("notes")}><Type size={15}/> Posts <ChevronRight size={12}/></button>
        </nav></div>
        <section className="classic-sidebox classic-tag-section"><h2><Compass size={14}/> TAGS</h2><div className="classic-tags">{candidateTags.slice(0,4).map(t=><button key={t} onClick={()=>browseTag(t)}><Tag size={13}/>{t}</button>)}</div></section>
        <Radar key={date} date={date} topic={candidateTags[0]||"photography"} followed={followed} onBlog={browseBlog} onFollow={toggleFollow}/>
        <section className="classic-sidebox classic-blog-section"><h2><Bookmark size={14}/> BLOGS</h2>{followed.slice(0,7).map(name=><div className="classic-blogrow" key={name}><button onClick={()=>browseBlog(name)}><span className="classic-mini-avatar">{name[0].toUpperCase()}</span>{name}</button><button onClick={()=>toggleFollow(name)} title={"Remove "+name}><X size={12}/></button></div>)}<div className="classic-addblog"><input aria-label="Add Tumblr username" id="newblog" placeholder="Follow a blog" maxLength={64} onKeyDown={e=>{if(e.key==="Enter"){const val=validBlog(e.currentTarget.value);if(val){if(!followed.includes(val))toggleFollow(val);e.currentTarget.value=""}}}}/><small>Type a username and press Enter</small></div></section>
      </aside>
    </div>
    </>}
    {drawer&&<div className="tm-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setDrawer(false)}}>
      <aside className={"tm-drawer"+(toolTab==="time"?" era-clock":"")} role="dialog" aria-modal="true" aria-label="Time Machine controls">
        <div className="tm-drawer-top"><h2>{toolTab==="time"?"Time Machine":toolTab==="import"?"Find blogs":"Preferences"}</h2>
        <button className="tm-close" onClick={()=>setDrawer(false)} ref={drawerCloseRef} aria-label="Close Time Machine"><X size={20}/></button></div>
        <div className="tm-tool-content">
          {toolTab==="time"&&<DateSlider date={date} draft={draftDate}/>}
          {toolTab==="import"&&<><div className="tm-tool-intro"><h3>Find something</h3><p>Browse posts from a particular Tumblr blog or tag, within your chosen date.</p></div>
            <div className="tm-search-types"><button className={importMode==="blog"?"active":""} onClick={()=>{setImportMode("blog");setImportError("")}}>Blog</button><button className={importMode==="tag"?"active":""} onClick={()=>{setImportMode("tag");setImportError("")}}>Tag</button></div>
            <form className="tm-import-form" onSubmit={submitImport}><label htmlFor="tm-import-input">{importMode==="blog"?"Tumblr username or URL":"Tag"}</label><div className="tm-import-input"><span>{importMode==="blog"?"tumblr.com/":"#"}</span><input id="tm-import-input" autoComplete="off" value={importValue} onChange={e=>setImportValue(e.target.value)} placeholder={importMode==="blog"?"staff":"creepypasta"}/></div>{importError&&<p className="tm-import-error">{importError}</p>}<button type="submit"><Search size={15}/> Browse posts</button></form>
            <div className="tm-tool-intro"><h3>Quick access</h3></div><div className="tm-import-shortcuts">{followed.slice(0,10).map(name=><button key={name} onClick={()=>browseBlog(name)}>{name} <ChevronRight size={13}/></button>)}</div>
          </>}
          {toolTab==="settings"&&<><div className="tm-tool-intro"><h3>Preferences</h3><p>Options for your personal time machine.</p></div>{!phoneUI&&desktop.controls}<button className="tm-setting-row" onClick={()=>setNight(!night)}><span>{night?<Moon size={19}/>:<Sun size={19}/>} Dashboard appearance<small>{night?"Nighttime navy":"Classic navy"}</small></span><strong>{night?"Night":"Classic"}</strong></button><div className="tm-disclaimer"><Info size={16}/><p>This is an independent website, not official Tumblr. Posts come from the public Tumblr API. The cutoff hides later posts but does not reconstruct old note counts, edited posts, or deleted media. When signed in, follows, likes, bookmarks, and drafts are saved in your private website account. Guest activity remains on this device.</p></div><a className="tm-repo-link" href="https://github.com/AlexSmith1447/TMBLRTM" target="_blank" rel="noopener noreferrer">Project source <ExternalLink size={14}/></a></>}
        </div>
        <div className="tm-drawer-footer"><button onClick={()=>setDrawer(false)}><Check size={16}/> Done</button></div>
      </aside>
    </div>}
    {accountOpen&&<div className="tm-account-modal-wrap" role="dialog" aria-modal="true" aria-label="Account" onMouseDown={e=>e.target===e.currentTarget&&setAccountOpen(false)}><div className="tm-account-modal"><button className="tm-account-modal-close" aria-label="Close Account" onClick={()=>setAccountOpen(false)}><X size={16}/></button><AccountPanel account={account}/></div></div>}
    {showEditor&&<div className="classic-overlay" onMouseDown={e=>e.target===e.currentTarget&&setShowEditor(false)}><div className="classic-dialog"><button className="classic-close" onClick={()=>setShowEditor(false)} aria-label="Close editor"><X size={19}/></button><h2>New post</h2><p>{account.status.signedIn?"Saved privately to your account. This won't publish to Tumblr.":"Saved locally on this device. This won't publish to Tumblr."}</p><input value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="Title (optional)"/><textarea rows="7" value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})} placeholder="Write something..." /><input value={draft.tags} onChange={e=>setDraft({...draft,tags:e.target.value})} placeholder="Tags separated by commas"/><button className="classic-submit" onClick={saveNote} disabled={!draft.text.trim()}>Save draft</button></div></div>}
  </div>;
}
createRoot(document.getElementById("root")).render(<App/>);
