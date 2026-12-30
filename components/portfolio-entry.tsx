'use client';
import {BrandMark} from './brand-mark';
import {useCallback,useEffect,useRef,useState,type ComponentType} from 'react';
import {usePlaygroundTheme} from './use-portfolio-theme';
import GaliLanding from './gali-landing';
import './portfolio-motion.css';
import './portfolio-studio.css';
import './portfolio-career.css';
import './portfolio-cinema.css';
import './portfolio-playground.css';
import './portfolio-lab.css';
import './portfolio-art-direction.css';
type Mode='professional'|'landing'|'fun';
type WorkProps={active:boolean;onExplore:()=>void;onChoose:()=>void};
type VillageProps={onReady?:()=>void;onError?:()=>void;onExit:()=>void};
declare global{interface Window{__portfolioEntryManaged?:boolean;}}
function routeMode():Mode|null{const q=new URLSearchParams(window.location.search);if(q.get('play')==='1')return 'fun';if(q.get('game')==='1')return 'landing';if(q.get('view')==='professional'||q.get('work')==='1')return 'professional';return null;}
function writeRoute(next:Mode|null){const u=new URL(window.location.href);for(const key of ['play','game','view','work'])u.searchParams.delete(key);if(next!=='fun')u.searchParams.delete('room');if(next!=='professional')u.searchParams.delete('project');if(next==='fun')u.searchParams.set('play','1');if(next==='landing')u.searchParams.set('game','1');if(next==='professional')u.searchParams.set('view','professional');u.hash='';if(u.href!==location.href)history.pushState(null,'',u);}
export default function PortfolioEntry({initialGame=false,initialLanding=false,initialWork=false}:{initialGame?:boolean;initialLanding?:boolean;initialWork?:boolean}){const[night,toggleTheme]=usePlaygroundTheme();
 const[mode,setMode]=useState<Mode|null>(initialGame?'fun':initialLanding?'landing':null),[pending,setPending]=useState<Mode|null>(initialGame?'fun':initialWork?'professional':null),[error,setError]=useState('');
 const[Work,setWork]=useState<ComponentType<WorkProps>|null>(null),[Village,setVillage]=useState<ComponentType<VillageProps>|null>(null),[villageReady,setVillageReady]=useState(false),[villageFailed,setVillageFailed]=useState(false);
 const entry=useRef<HTMLHeadingElement>(null),initialPlay=useRef(false),generation=useRef(0),current=useRef<Mode|null>(mode);
 const showChoice=useCallback((write=true)=>{generation.current++;window.dispatchEvent(new Event('lab:park'));if(write)writeRoute(null);current.current=null;setError('');setVillageReady(false);setVillageFailed(false);setMode(null);setPending(null);},[]);
 const choose=useCallback(async(next:Mode,write=true)=>{const id=++generation.current;setError('');window.__portfolioEntryManaged=true;window.dispatchEvent(new Event('lab:park'));
  if(next==='landing'){if(write)writeRoute(next);current.current=next;setMode(next);setPending(null);setVillageReady(false);setVillageFailed(false);return;}
  setPending(next);if(next==='fun'&&current.current!=='fun'){setVillageReady(false);setVillageFailed(false);}
  try{if(next==='professional'&&!Work){const module=await import('./professional-work');setWork(()=>module.default);}if(next==='fun'&&!Village){const module=await import('./indore-game');setVillage(()=>module.default);}if(generation.current!==id)return;if(write)writeRoute(next);current.current=next;setMode(next);setPending(null);}catch{if(generation.current!==id)return;setPending(null);if(current.current==='fun'){current.current='landing';setMode('landing');if(write)writeRoute('landing');}setError('This view couldn’t load. Check your connection and try again.');}
 },[Work,Village]);
 useEffect(()=>{if(initialPlay.current)return;initialPlay.current=true;const next=routeMode()||(initialGame?'fun':initialLanding?'landing':initialWork?'professional':null);if(next)void choose(next,false);},[choose,initialGame,initialLanding,initialWork]);
 const ready=useCallback(()=>setVillageReady(true),[]);const failed=useCallback(()=>setVillageFailed(true),[]);
 useEffect(()=>{const listener=(event:Event)=>{const next=(event as CustomEvent).detail;if(next==='professional')void choose(next);if(next==='fun')void choose('landing');};const pop=()=>{const next=routeMode();if(next===current.current)return;if(next)void choose(next,false);else showChoice(false);};window.addEventListener('lab:navigate',listener);window.addEventListener('popstate',pop);return()=>{window.removeEventListener('lab:navigate',listener);window.removeEventListener('popstate',pop);};},[choose,showChoice]);
 useEffect(()=>{document.body.classList.toggle('professional-mode',mode==='professional');document.body.classList.toggle('entry-choice-open',mode===null);document.body.classList.toggle('gali-landing-mode',mode==='landing');if(mode===null)entry.current?.focus({preventScroll:true});if(mode==='fun'){window.dispatchEvent(new Event('lab:theme'));window.dispatchEvent(new Event('resize'));}return()=>document.body.classList.remove('professional-mode','entry-choice-open','gali-landing-mode');},[mode]);
 return <>
  {Work&&<div hidden={mode!=='professional'}><Work active={mode==='professional'} onExplore={()=>void choose('landing')} onChoose={()=>showChoice()}/></div>}
  {mode==='landing'&&<GaliLanding onPlay={()=>void choose('fun')} onBack={()=>showChoice()} loading={pending==='fun'} error={error}/>}
  {Village&&mode==='fun'&&<Village onReady={ready} onError={failed} onExit={()=>void choose('landing')}/>}
  {mode===null&&<main className={"entry-gate entry-studio entry-playground entry-art"+(night?" folio-night":"")}>
   <header><div className="entry-brand-pair"><BrandMark kind="codes"/><a data-creator-target="writing" href="/writing" aria-label="Visit whenvanshwrites"><BrandMark kind="writes" compact/></a></div><div className="entry-utilities"><span>VANSH BHATI / PORTFOLIO</span><button className="entry-theme-toggle" onClick={toggleTheme} aria-label={night?'Switch to light mode':'Switch to dark mode'}>{night?'☼ Light':'☾ Dark'}</button></div></header>
   <div className="entry-intro"><p>Product · Data · Business · Creative experiments</p><h1 ref={entry} tabIndex={-1}>Two ways to <em>meet me.</em></h1></div>
   <div className="entry-paths">
    <button disabled={!!pending} onClick={()=>void choose('professional')} className="entry-path entry-work"><div className="entry-card-sun" aria-hidden="true"/><img className="entry-portrait" src="/vansh-portrait.webp" alt="" aria-hidden="true" fetchPriority="high"/><div className="entry-card-text"><span className="entry-path-number">THE DIRECT ROUTE</span><strong>See the<br/>work.</strong><p>Projects, analysis, design and the things I build.</p><span className="entry-route">{pending==='professional'?'Opening the work…':'View portfolio'}<span aria-hidden="true">↗</span></span></div></button>
    <button disabled={!!pending} onClick={()=>void choose('landing')} className="entry-path entry-world"><img className="entry-game-preview" src="/gali-assets/launch-cover.webp" alt="" aria-hidden="true"/><div className="entry-card-text"><span className="entry-path-number">THE SCENIC ROUTE</span><strong>Enter my<br/>world.</strong><p>Race and explore my hometown in a playable 3D city.</p><span className="entry-route">Discover GALI<span aria-hidden="true">↗</span></span></div></button>
   </div>
   <div className="entry-status" role="status" aria-live="polite">{pending&&!error&&<span className="art-loading-mark" aria-hidden="true"/>}{error||(pending?'Opening your chosen experience…':'')}</div>
   <nav className="entry-public-links" aria-label="Public experiences"><a data-creator-target="writing" href="/writing">Writing ↗</a><a data-creator-target="photography" href="/photography">Photography ↗</a></nav><footer><span>WHENVANSHCODES / WHENVANSHWRITES</span><span>Made with curiosity · Indore, India</span></footer>
  </main>}
  {mode==='fun'&&!villageReady&&<div className={"experience-loading"+(night?" folio-night":"")} role="status"><span className="art-game-loading-logo">GALI<span>✳</span></span><h2>Entering<br/>the city.</h2>{!villageFailed&&<div className="art-loading-track" aria-hidden="true"><i/></div>}<p>{villageFailed?"The game couldn’t finish loading. Check your connection and reload.":"Loading the game…"}</p>{villageFailed&&<button onClick={()=>window.location.reload()}>Reload game ↻</button>}</div>}
 </>;
}
