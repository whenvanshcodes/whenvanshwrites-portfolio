'use client';

import {useEffect,useMemo,useRef,useState} from 'react';
import previews from '../data/project-previews.json';

type Project={id:string;number:string;title:string;tag:string;summary:string;intro:string;question:string;room:string;stack:string[];work:string[];evidence:string;outcome:string;website?:string;pm?:Partial<Record<'problem'|'research'|'decisions'|'priorities'|'results'|'next',string>>};
type Preview={project_id:string;url:string;thumb_url?:string;caption:string;kind?:string};
const order=['somil','operations','growth','billing','wvl','signal'];
const angle:Record<string,string>={operations:'SYSTEMS / OPERATIONS',growth:'DISCOVERY / GROWTH',billing:'WORKFLOW / FINANCE',somil:'MUSIC / PRODUCT',wvl:'MOBILE / LISTENING',signal:'DATA / ANALYSIS'};
const localPreviews=previews as Preview[];

function ProjectArt({project,preview}:{project:Project;preview?:Preview}){
 if(preview)return <img src={preview.url} alt={preview.caption||project.title+' interface preview'} loading="lazy" decoding="async"/>;
 if(project.id==='somil')return <div className="journey-somil-ui" aria-label="Somil Beats music product illustration"><div className="journey-somil-top"><b>SOMIL<br/>BEATS</b><span>LISTEN A LITTLE CLOSER</span><i>♫</i></div><div className="journey-record"><span/><i/></div><div className="journey-wave" aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} style={{'--wave':`${18+Math.abs(Math.sin(i*.64)*57+Math.cos(i*.19)*23)}%`} as React.CSSProperties}/>)}</div><div className="journey-player"><span>NOW PLAYING</span><b>Find your next favourite.</b><i>▶</i></div></div>;
 if(project.id==='growth')return <div className="journey-growth-ui"><span>SEARCH DISCOVERY / ILLUSTRATIVE</span><div className="journey-growth-map"><i>QUESTION</i><b>→</b><i>STRUCTURE</i><b>→</b><i>LEARNING</i></div><div className="journey-growth-bars">{[26,42,37,64,58,79,74,94].map((v,i)=><i key={i} style={{height:`${v}%`}}/>)}</div><small>Research → pages → measurement</small></div>;
 return <div className={'journey-generic-ui journey-generic-'+project.id}><span>VANSH BHATI / {project.number}</span><b>{project.tag}</b><small>Illustrative project visual</small></div>;
}

export default function ProjectJourney({projects,onOpen}:{projects:Project[];onOpen:(project:Project)=>void}){
 const root=useRef<HTMLElement>(null),[activeId,setActiveId]=useState('');
 const featured=useMemo(()=>order.map(id=>projects.find(p=>p.id===id)).filter((p):p is Project=>Boolean(p)),[projects]);
 const active=featured.find(p=>p.id===activeId)||featured[0];
 const activePreview=active&&localPreviews.find(s=>s.project_id===active.id&&s.url.startsWith('/'));
 useEffect(()=>{const el=root.current;if(!el)return;const items=[...el.querySelectorAll<HTMLElement>('[data-project-step]')];if(!items.length)return;const observer=new IntersectionObserver(entries=>{const current=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(current)setActiveId((current.target as HTMLElement).dataset.projectStep||'');},{rootMargin:'-25% 0px -45% 0px',threshold:[0,.15,.4,.7]});items.forEach(item=>observer.observe(item));return()=>observer.disconnect();},[featured.length]);
 useEffect(()=>{const el=root.current;if(!el||matchMedia('(prefers-reduced-motion: reduce)').matches)return;let disposed=false,ctx:{revert:()=>void}|undefined;void Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([g,t])=>{if(disposed)return;g.gsap.registerPlugin(t.ScrollTrigger);ctx=g.gsap.context(()=>{el.querySelectorAll<HTMLElement>('[data-project-step]').forEach(item=>g.gsap.fromTo(item,{opacity:.45,y:22},{opacity:1,y:0,duration:.65,ease:'power2.out',scrollTrigger:{trigger:item,scroller:el.closest('.folio-editorial')||undefined,start:'top 83%',toggleActions:'play none none reverse'}}));},el);}).catch(()=>{});return()=>{disposed=true;ctx?.revert();};},[featured.length]);
 if(!featured.length)return null;
 return <section ref={root} className="project-journey" aria-labelledby="project-journey-title">
  <div className="project-journey-heading"><div><span className="folio-eyebrow">SELECTED WORK / A FIELD JOURNAL</span><h2 id="project-journey-title">From tangled questions<br/><em>to useful things.</em></h2></div><p>Projects across business systems, data, product and music. Each begins with a real question and ends with something people can use.</p></div>
  <div className="project-journey-layout"><div className="project-journey-visual" aria-live="polite" aria-label="Featured project preview">{active&&<figure key={active.id} className={'journey-visual-frame journey-visual-'+active.id}><ProjectArt project={active} preview={activePreview}/><figcaption><span>{angle[active.id]||active.tag}</span><strong>{active.title}</strong><small>{activePreview?.kind==='preview'?'INTERFACE PREVIEW':'PROJECT VISUAL'}</small></figcaption></figure>}</div>
   <div className="project-journey-chapters">{featured.map((p,i)=><article key={p.id} data-project-step={p.id} className={active?.id===p.id?'is-current':''} onMouseEnter={()=>setActiveId(p.id)} onFocus={()=>setActiveId(p.id)}><div className="project-journey-index"><span>{String(i+1).padStart(2,'0')}</span><i/></div><div className="project-journey-copy"><div className="project-journey-meta"><span>{angle[p.id]||p.tag}</span><span>{p.stack.slice(0,3).join(' · ')}</span></div><h3>{p.title}</h3><p className="project-journey-intro">{p.intro||p.summary}</p><div className="project-journey-detail"><span>THE QUESTION</span><p>{p.pm?.problem||p.question}</p></div><div className="project-journey-detail"><span>THE APPROACH</span><p>{p.pm?.decisions||p.pm?.priorities||p.work.slice(0,2).join(' ')||p.summary}</p></div><div className="project-journey-outcome"><span>WHAT CHANGED</span><p>{p.pm?.results||p.outcome}</p></div><button className="project-journey-open" onClick={()=>onOpen(p)}>Open case study <span>↗</span></button>{p.website&&<a className="project-journey-live" href={p.website} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()}>Visit the live project ↗</a>}<small className="project-journey-disclosure">Company work is anonymized. Illustrative visuals are labelled.</small></div></article>)}</div>
  </div>
 </section>;
}
