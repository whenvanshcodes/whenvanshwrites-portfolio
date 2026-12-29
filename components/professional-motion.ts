'use client';
import {useEffect,type RefObject} from 'react';

/* Motion enhances existing controls; no scroll hijacking or continuous render loop. */
export function useCinematicWork(root:RefObject<HTMLElement|null>,active:boolean){
 useEffect(()=>{
  const el=root.current;if(!el||!active)return;
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  if(preference.matches)return;
  el.classList.add('folio-motion-ready');
  let frame=0;let pointerFrame=0;let x=0,y=0;let target:HTMLElement|null=null;
  const render=()=>{frame=0;const max=el.scrollHeight-el.clientHeight;el.style.setProperty('--folio-progress',String(max>0?el.scrollTop/max:0));el.style.setProperty('--hero-scroll',String(Math.min(1,el.scrollTop/Math.max(1,el.clientHeight))));};
  const scroll=()=>{if(!frame)frame=requestAnimationFrame(render);};
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('folio-motion-entered');observer?.unobserve(entry.target);}}},{root:el,threshold:.08});
  const observe=()=>el.querySelectorAll<HTMLElement>('.folio-section-title,.cinema-feature,.folio-project,.folio-about-row,.folio-contact,.folio-game-feature,.folio-service-card,.folio-experience,.folio-toolkit,.folio-creative-zone').forEach(node=>{if(observer&&!node.classList.contains('folio-motion-entered')){node.classList.add('folio-motion-reveal');observer.observe(node);}});
  const changes=new MutationObserver(observe);changes.observe(el,{childList:true,subtree:true});observe();render();
  const reset=()=>{if(target){target.style.removeProperty('--tilt-x');target.style.removeProperty('--tilt-y');target=null;}};
  const move=(event:PointerEvent)=>{if(event.pointerType!=='mouse')return;const next=(event.target as Element).closest<HTMLElement>('.folio-project-image');if(next!==target){reset();target=next;}if(!target)return;const r=target.getBoundingClientRect();x=(event.clientX-r.left)/Math.max(r.width,1)-.5;y=(event.clientY-r.top)/Math.max(r.height,1)-.5;if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;if(target){target.style.setProperty('--tilt-x',String(x*8)+'deg');target.style.setProperty('--tilt-y',String(-y*8)+'deg');}});};
  el.addEventListener('scroll',scroll,{passive:true});el.addEventListener('pointermove',move,{passive:true});el.addEventListener('pointerleave',reset);
  const reduced=()=>{if(preference.matches){el.classList.remove('folio-motion-ready');el.querySelectorAll('.folio-motion-reveal').forEach(node=>node.classList.remove('folio-motion-reveal'));reset();}};preference.addEventListener('change',reduced);
  return()=>{observer?.disconnect();changes.disconnect();el.removeEventListener('scroll',scroll);el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',reset);preference.removeEventListener('change',reduced);cancelAnimationFrame(frame);cancelAnimationFrame(pointerFrame);reset();el.classList.remove('folio-motion-ready');el.querySelectorAll('.folio-motion-reveal').forEach(node=>node.classList.remove('folio-motion-reveal','folio-motion-entered'));};
 },[root,active]);
}
