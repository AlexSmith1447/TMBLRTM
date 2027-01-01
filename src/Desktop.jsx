import {createPortal} from "react-dom";
import React,{useEffect,useState} from "react";
import {Plus,RefreshCw} from "lucide-react";
import PhotoViewer from "./PhotoViewer";
import {fetchPage,cutoff,Avatar} from "./LiveArchive";
import "./desktop.css";

const themes={
  Navy:"",
  "Midnight pines":"05aacf8a3c47a2565adfa8075737935e/tumblr_mfx6jxQ4611qa578so1_640.jpg",
  "Pacific":"e960bd76f7bb7e6071505b152002611e/tumblr_mfvr129rg71rubkeho1_1280.jpg",
  "Snowfall":"tumblr_mbzkfkmpXF1qfhy97o1_640.jpg"
};
export function useDesktop(){
  const [prefs,set]=useState(()=>{
    try{return JSON.parse(localStorage.getItem("tm-desktop-v1"))||{}}catch{return {}}
  });
  const layout=prefs.layout==="Classic"?"Classic":"Expanded";
  const theme=Object.keys(themes).includes(prefs.theme)?prefs.theme:"Navy";
  const choice=(title,key,value,options)=><fieldset className="desk-choice">
    <legend>{title}</legend>
    {options.map(name=><button key={name} aria-pressed={name===value} onClick={()=>{
      const next={layout,theme,[key]:name};
      set(next);
      try{localStorage.setItem("tm-desktop-v1",JSON.stringify(next))}catch{}
    }}>{name}</button>)}
  </fieldset>;
  return {
    attrs:{"data-layout":layout,"data-wall":theme,style:themes[theme]?{"--wall":'url("https://64.media.tumblr.com/'+themes[theme]+'")'}:{}},
    controls:<>{choice("Desktop layout","layout",layout,["Classic","Expanded"])}
      {choice("Dashboard theme","theme",theme,Object.keys(themes))}</>
  };
}

export function Radar({date,topic,followed,onBlog,onFollow}){
  const [photos,setPhotos]=useState([]);
  const [viewer,setViewer]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();
    const before=cutoff(date);
    const load=async()=>{
      for(const tag of new Set([topic,"photography"])){
        try{
          const {posts}=await fetchPage({tag,before,limit:20,signal:controller.signal});
          if(controller.signal.aborted)return;
          const found=posts.filter(p=>p.blog&&p.images?.[0]&&p.date&&p.date<=date&&p.timestamp<before);
          if(found.length){setPhotos(found.reverse());return}
        }catch{if(controller.signal.aborted)return}
      }
    };
    load();
    return ()=>controller.abort();
  },[date,topic]);
  const photo=photos[0];
  if(!photo)return null;
  const blogs=[...new Set(photos.map(p=>p.blog))].filter(b=>b!==photo.blog&&!followed.includes(b)).slice(0,3);
  return <div className="desk-radar">
    <h2>Radar {photos.length>1&&<button aria-label="Next Radar photo" onClick={()=>setPhotos(([first,...rest])=>[...rest,first])}><RefreshCw size={15}/></button>}</h2>
    <div className="desk-panel">
      <button className="desk-photo" onClick={()=>setViewer(photo)}>
        <img key={photo.id} alt={"Photo by "+photo.blog} src={photo.images[0]} onError={()=>setPhotos(old=>old.filter(p=>p.id!==photo.id))}/>
      </button>
      <button className="desk-name" onClick={()=>onBlog(photo.blog)}>{photo.blog}</button>
    </div>
    {!!blogs.length&&<><h2>Recommended blogs</h2><div className="desk-panel">
      {blogs.map(name=><div key={name} className="desk-blog">
        <button className="desk-name" onClick={()=>onBlog(name)}><Avatar name={name}/><span>{name}</span></button>
        <button aria-label={"Follow "+name} onClick={()=>onFollow(name)}><Plus size={18}/></button>
      </div>)}
    </div></>}
    {viewer&&createPortal(<PhotoViewer images={viewer.images} postUrl={viewer.url} onClose={()=>setViewer(null)}/>,document.body)}
  </div>;
}
