'use client';

import {useEffect,useRef,useState} from 'react';
const chapters=[
 {title:'Understand the business problem',detail:'Frame the question, identify the people affected and define what a useful outcome would look like.'},
 {title:'Research and map the system',detail:'Trace the information, dependencies and handoffs. Separate assumptions from evidence.'},
 {title:'Design the architecture',detail:'Break the workflow into smaller, testable building blocks before committing to a solution.'},
 {title:'Build and validate',detail:'Prototype the interface and verify the important interactions using sample data and feedback.'},
 {title:'Measure and improve',detail:'Review what works, identify remaining limitations and decide what to improve next.'},
];
export default function StudioStory(){
 const root=useRef<HTMLElement>(null),[stage,setStage]=useState(0);
 useEffect(()=>{const el=root.current;if(!el)return;const articles=[...el.querySelectorAll<HTMLElement>('[data-chapter]')];const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)setStage(Number((e.target as HTMLElement).dataset.chapter));},{root:el.closest('.folio-editorial'),rootMargin:'-32% 0px -42% 0px'});articles.forEach(a=>observer.observe(a));return()=>observer.disconnect();},[]);
 return <section ref={root} id="folio-story" className="studio-story studio-story-v4" aria-label="How I work"><div className="folio-section-title"><h2>From complexity to clarity</h2><p>A practical method, from discovery to delivery.</p></div><div className="studio-story-route"><div className="studio-story-route-label"><span>MY APPROACH</span><strong>{String(stage+1).padStart(2,'0')} <i>/ 05</i></strong></div><div className="studio-story-chapters">{chapters.map((c,i)=><article data-chapter={i} data-active={stage===i} key={c.title}><span>{String(i+1).padStart(2,'0')}</span><div><h3>{c.title}</h3><p>{c.detail}</p></div></article>)}</div></div></section>
}
