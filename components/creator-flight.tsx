'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {useRouter} from 'next/navigation';
import {BrandMark} from './brand-mark';
import './creator-universe.css';

type Destination='writing'|'photography'|'codes';
type Flight={target:Destination;phase:'cover'|'leave';url:string};
const paths:Record<Destination,string>={writing:'/writing',photography:'/photography',codes:'/?view=professional'};
const labels:Record<Destination,string>={writing:'Writing',photography:'Photography',codes:'Professional portfolio'};
const fragments=['‹','/','›','{','}','+',';','0','1','→','“','.”'];
const positions=[[-44,-29,-35],[-32,29,34],[-19,-38,-12],[12,-37,28],[33,-22,52],[44,13,-44],[26,33,19],[-12,35,-25],[-42,6,22],[42,-35,-16],[-23,15,45],[15,25,-30]];
function ready(kind:Destination){
 if(kind==='codes'){
  const el=document.querySelector('.folio-art');
  return location.pathname==='/'&&new URLSearchParams(location.search).get('view')==='professional'&&!!el&&!el.closest('[hidden]')&&el.getClientRects().length>0;
 }
 return location.pathname===paths[kind]&&!!document.querySelector('.archive-shell.archive-'+kind);
}
function markedLink(event:Event){
 if(!(event.target instanceof Element))return null;
 const link=event.target.closest<HTMLAnchorElement>('a[data-creator-target]');
 if(!link)return null;
 const target=link.dataset.creatorTarget as Destination;
 if(!Object.prototype.hasOwnProperty.call(paths,target)||link.getAttribute('href')!==paths[target])return null;
 return {link,target};
}

/** Persistent root-layer animation; normal href navigation still works without JS. */
export function CreatorFlight(){
 const router=useRouter();
 const [flight,setFlight]=useState<Flight|null>(null);
 const busy=useRef(false),prefetched=useRef(new Set<Destination>());
 useEffect(()=>{
  let timers:number[]=[];
  let watch:number|undefined;
  let observer:MutationObserver|undefined;
  let current:{target:Destination;url:string;started:boolean;leaving:boolean;time:number}|null=null;
  const later=(fn:()=>void,ms:number)=>{const id=window.setTimeout(fn,ms);timers.push(id);return id;};
  const clear=()=>{timers.forEach(id=>clearTimeout(id));timers=[];if(watch!==undefined)window.clearInterval(watch);watch=undefined;observer?.disconnect();observer=undefined;current=null;busy.current=false;};
  const finish=()=>{clear();setFlight(null);};
  const navigate=()=>{if(!current||current.started)return;current.started=true;router.push(current.url,{scroll:true});};
  const reveal=()=>{
   if(!current||current.leaving)return;
   current.leaving=true;observer?.disconnect();observer=undefined;if(watch!==undefined)window.clearInterval(watch);watch=undefined;
   setFlight(old=>old?{...old,phase:'leave'}:null);
   later(finish,480);
  };
  const check=()=>{if(current&&current.started&&!current.leaving&&performance.now()-current.time>=1040&&ready(current.target))reveal();};
  const prefetch=(event:Event)=>{const hit=markedLink(event);if(!hit||prefetched.current.has(hit.target)||ready(hit.target))return;prefetched.current.add(hit.target);router.prefetch(paths[hit.target]);};
  const click=(event:MouseEvent)=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const hit=markedLink(event);if(!hit||hit.link.target==='_blank'||hit.link.hasAttribute('download')||ready(hit.target))return;
   if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   event.preventDefault();if(busy.current)return;busy.current=true;
   current={target:hit.target,url:paths[hit.target],started:false,leaving:false,time:performance.now()};
   setFlight({target:hit.target,url:current.url,phase:'cover'});
   later(navigate,340);
   later(check,1080);
   observer=new MutationObserver(check);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class']});
   watch=window.setInterval(check,110);
   // If the server is slow, reveal its normal loading UI rather than trapping the visitor.
   later(()=>{if(!current||current.leaving)return;if(location.pathname!==new URL(current.url,location.origin).pathname){const url=current.url;finish();location.assign(url);}else reveal();},3900);
  };
  const skip=(event:KeyboardEvent)=>{if(event.key==='Escape'&&current){navigate();finish();}};
  const history=()=>{if(current)finish();};
  document.addEventListener('click',click);document.addEventListener('pointerover',prefetch,{passive:true});document.addEventListener('focusin',prefetch);document.addEventListener('keydown',skip);window.addEventListener('popstate',history);
  return()=>{clear();document.removeEventListener('click',click);document.removeEventListener('pointerover',prefetch);document.removeEventListener('focusin',prefetch);document.removeEventListener('keydown',skip);window.removeEventListener('popstate',history);};
 },[router]);
 if(!flight)return null;
 const coding=flight.target==='codes',photo=flight.target==='photography';
 return <><span className="creator-flight-status" role="status">Opening {labels[flight.target]}… Press Escape to skip the animation.</span>
 <div className={'creator-flight flight-to-'+flight.target+(flight.phase==='leave'?' flight-leaving':'')} aria-hidden="true">
  <div className="creator-flight-cover"/><div className="creator-flight-paper"/><div className="creator-flight-rules"/>
  <div className="creator-flight-glyphs">{fragments.map((f,i)=><span key={i} style={{'--fx':positions[i][0]+'vw','--fy':positions[i][1]+'vh','--fr':positions[i][2]+'deg','--fd':(i%5)*30+'ms'} as CSSProperties}>{f}</span>)}</div>
  <div className="creator-flight-center">
   <div className="creator-flight-from">{coding?'write.':'build.'}</div>
   <div className="creator-flight-to">{coding?'build.':photo?'see.':'write.'}</div>
   <div className="creator-flight-brand"><BrandMark kind={coding?'codes':'writes'}/></div>
  </div>
  <div className="creator-flight-line"/>
 </div></>;
}
