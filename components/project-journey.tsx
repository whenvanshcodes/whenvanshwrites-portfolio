'use client';

import {useEffect,useRef,useState} from 'react';
import StudioScene from './studio-scene';

type Project={id:string;number:string;title:string;tag:string;summary:string;intro:string;question:string;room:string;stack:string[];work:string[];evidence:string;outcome:string;pm?:Partial<Record<'problem'|'research'|'decisions'|'priorities'|'results'|'next',string>>};
const order=['operations','growth','billing','somil','wvl','signal'];
const angle:Record<string,string>={operations:'SYSTEMS / OPERATIONS',growth:'DISCOVERY / GROWTH',billing:'WORKFLOW / FINANCE',somil:'MUSIC / PRODUCT',wvl:'MOBILE / LISTENING',signal:'DATA / ANALYSIS'};

export default function ProjectJourney({projects,onOpen}:{projects:Project[];onOpen:(project:Project)=>void}){
 const root=useRef<HTMLElement>(null),[active,setActive]=useState(0);
 const featured=order.map(id=>projects.find(p=>p.id===id)).filter((p):p is Project=>Boolean(p));
 useEffect(()=>{const el=root.current;if(!el)return;const items=[...el.querySelectorAll<HTMLElement>('[data-project-step]')];const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)setActive(Number((e.target as HTMLElement).dataset.projectStep));},{root:el.closest('.folio-editorial'),rootMargin:'-38% 0px -42% 0px',threshold:0});items.forEach(x=>io.observe(x));let disposed=false,ctx:{revert:()=>void}|undefined;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)void Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([g,t])=>{if(disposed)return;g.gsap.registerPlugin(t.ScrollTrigger);ctx=g.gsap.context(()=>{items.forEach(item=>g.gsap.fromTo(item,{opacity:.42,y:24},{opacity:1,y:0,duration:.65,ease:'power2.out',scrollTrigger:{trigger:item,scroller:el.closest('.folio-editorial')||undefined,start:'top 78%',toggleActions:'play none none reverse'}}));},el);}).catch(()=>{});
  return()=>{disposed=true;io.disconnect();ctx?.revert();};},[featured.length]);
 if(!featured.length)return null;
 const jump=(i:number)=>{root.current?.querySelector<HTMLElement>(`[data-project-step="${i}"]`)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});};
 return <section ref={root} className="project-journey" aria-labelledby="project-journey-title">
  <div className="project-journey-heading"><div><span className="folio-eyebrow">SELECTED WORK / A FIELD JOURNAL</span><h2 id="project-journey-title">From tangled questions<br/><em>to useful things.</em></h2></div><p>Six projects, told as one continuous practice: understand the context, make a considered move, then learn from what happens.</p></div>
  <div className="project-journey-layout"><aside className="project-journey-visual" aria-label="Illustrative 3D project model"><div className="project-journey-visual-top"><span>VB / STUDIO OBJECT</span><span>{String(active+1).padStart(2,'0')} — {String(featured.length).padStart(2,'0')}</span></div><StudioScene kind="projects" stage={active}/><p>Illustrative models · project details remain in the page</p><nav aria-label="Selected project chapters">{featured.map((p,i)=><button key={p.id} aria-label={`Show ${p.title}`} aria-current={active===i?'step':undefined} onClick={()=>jump(i)}>{String(i+1).padStart(2,'0')}</button>)}</nav></aside>
   <div className="project-journey-chapters">{featured.map((p,i)=><article key={p.id} data-project-step={i} className={active===i?'is-current':''}><div className="project-journey-index"><span>{String(i+1).padStart(2,'0')}</span><i/></div><div className="project-journey-copy"><div className="project-journey-meta"><span>{angle[p.id]||p.tag}</span><span>{p.stack.slice(0,3).join(' · ')}</span></div><h3>{p.title}</h3><p className="project-journey-intro">{p.intro||p.summary}</p><div className="project-journey-note"><span>THE QUESTION</span><p>{p.pm?.problem||p.question}</p></div><div className="project-journey-note"><span>THE APPROACH</span><p>{p.pm?.decisions||p.pm?.priorities||p.work.slice(0,2).join(' ')||p.summary}</p></div><div className="project-journey-outcome"><span>WHAT CHANGED</span><p>{p.pm?.results||p.outcome}</p></div><button className="project-journey-open" onClick={()=>onOpen(p)}>Open case study <span>↗</span></button><small className="project-journey-disclosure">Company work is anonymized. Visual models and sample data are illustrative.</small></div></article>)}</div>
  </div>
 </section>;
}
