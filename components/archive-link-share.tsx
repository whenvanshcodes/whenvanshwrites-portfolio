'use client';
import {useState,useEffect} from 'react';
export function ArchiveLinkShare({url,title}:{url:string;title:string}){
 const [hasShare,setHasShare]=useState(false),[status,setStatus]=useState('');
 useEffect(()=>setHasShare(typeof navigator.share==='function'),[]);
 async function copy(){try{await navigator.clipboard.writeText(url);setStatus('Link copied.');}catch{setStatus('Copy the URL from your address bar.');}}
 async function share(){try{await navigator.share({title,url});}catch(e){if(!(e instanceof Error&&e.name==='AbortError'))void copy();}}
 return <div className="archive-link-share"><button type="button" onClick={()=>void copy()}>Copy link</button>{hasShare&&<button type="button" onClick={()=>void share()}>Share ↗</button>}<span role="status">{status}</span></div>;
}
