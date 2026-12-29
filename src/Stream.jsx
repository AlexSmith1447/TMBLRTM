import React,{useEffect,useRef,useState} from "react";

// Only fetch for a visible list. The caller bounds empty-page retries.
export function NextPage({onMore,automatic=true}){
 const node=useRef(null),next=useRef(onMore);
 next.current=onMore;
 useEffect(()=>{
  if(!automatic||!window.IntersectionObserver)return;
  const el=node.current;
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)&&el.getClientRects().length&&!document.hidden){
    observer.disconnect();next.current();
   }
  },{root:el.closest(".tm-iphone-scroll"),rootMargin:"0px 0px 480px"});
  observer.observe(el);
  return()=>observer.disconnect();
 },[automatic]);
 return <button ref={node} className={"stream-tail"+(automatic&&window.IntersectionObserver?" auto":"")} onClick={onMore}>Load more posts</button>;
}

export function Preview({post,open,broken,eager}){
 const [src,setSrc]=useState(post.imageCandidates?.[0]||post.images[0]);
 const [tall,setTall]=useState(false);
 return <button className={"era-image"+(tall?" portrait":"")} aria-label={"View photo by "+post.blog} onClick={open}>
  <img src={src} alt="" loading={eager?"eager":"lazy"} decoding="async" referrerPolicy="no-referrer"
   onLoad={e=>setTall(e.target.naturalHeight>e.target.naturalWidth*1.62)}
   onError={()=>src===post.images[0]?broken():setSrc(post.images[0])}/>
 </button>;
}
