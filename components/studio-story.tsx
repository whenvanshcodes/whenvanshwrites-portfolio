'use client';
import {useEffect,useRef,useState} from 'react';
import StudioScene from './studio-scene';
const chapters=[
 {title:'Understand the business problem',detail:'Frame the question, identify the people affected and define what a useful outcome would look like.',kind:'signal'},
 {title:'Research and map the system',detail:'Trace the information, dependencies and handoffs. Separate assumptions from evidence.',kind:'constellation'},
 {title:'Design the architecture',detail:'Break the workflow into smaller, testable building blocks before committing to a solution.',kind:'billing'},
 {title:'Build and validate',detail:'Prototype the interface and verify the important interactions using sample data and feedback.',kind:'operations'},
 {title:'Measure and improve',detail:'Review what works, identify remaining limitations and decide what to improve next.',kind:'growth'},
];
export default function StudioStory(){
 const root=useRef<HTMLElement>(null),[stage,setStage]=useState(0);const progress=useRef(0);
 useEffect(()=>{const el=root.current;if(!el)return;let disposed=false,cleanup=()=>{};const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const articles=[...el.querySelectorAll<HTMLElement>('[data-chapter]')];const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)setStage(Number((e.target as HTMLElement).dataset.chapter));},{rootMargin:'-25% 0px -40% 0px'});articles.forEach(a=>observer.observe(a));
 if(!reduced)void Promise.all([import('gsap'),import('gsap/ScrollTrigger')]).then(([g,t])=>{if(disposed)return;const gsap=g.gsap,ScrollTrigger=t.ScrollTrigger;gsap.registerPlugin(ScrollTrigger);const scroller=el.closest<HTMLElement>('.folio-editorial')||undefined;const context=gsap.context(()=>{for(const a of articles)gsap.fromTo(a,{opacity:.45,y:18},{opacity:1,y:0,duration:.7,ease:'power2.out',scrollTrigger:{trigger:a,scroller,start:'top 85%',toggleActions:'play none none reverse'}});ScrollTrigger.create({trigger:el,scroller,start:'top 70%',end:'bottom 35%',onUpdate:self=>{progress.current=self.progress;el.style.setProperty('--studio-story-progress',String(self.progress));}});},el);cleanup=()=>context.revert();}).catch(()=>{});
 return()=>{disposed=true;observer.disconnect();cleanup();};},[]);
 return <section ref={root} id="folio-story" className="studio-story studio-story-v4" aria-label="How I work"><div className="folio-section-title"><h2>From complexity to clarity</h2><p>A practical method, from discovery to delivery.</p></div><div className="studio-story-layout"><div className="studio-story-stage"><span className="studio-story-kicker">PROCESS / {String(stage+1).padStart(2,'0')}</span><StudioScene kind="story" stage={stage}/><strong>{chapters[stage].title}</strong><div className="studio-story-meter"><i style={{width:((stage+1)/chapters.length*100)+'%'}}/></div><nav aria-label="Story chapters">{chapters.map((c,i)=><button key={c.title} aria-current={stage===i?'step':undefined} onClick={()=>{setStage(i);root.current?.querySelector<HTMLElement>('[data-chapter="'+i+'"]')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}>{i+1}</button>)}</nav></div><div className="studio-story-chapters">{chapters.map((c,i)=><article data-chapter={i} key={c.title}><span>0{i+1}</span><div><h3>{c.title}</h3><p>{c.detail}</p></div></article>)}</div></div></section>
}
