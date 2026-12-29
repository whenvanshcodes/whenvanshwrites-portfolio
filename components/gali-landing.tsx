'use client';
import {useEffect,useRef,type MouseEvent} from 'react';

type Props={onPlay:()=>void;onBack:()=>void;loading:boolean;error:string};
function navigate(e:MouseEvent<HTMLAnchorElement>,callback:()=>void){if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();callback();}}
export default function GaliLanding({onPlay,onBack,loading,error}:Props){
 const root=useRef<HTMLElement>(null);
 useEffect(()=>{root.current?.focus({preventScroll:true});},[]);
 return <main className="gali-landing" ref={root} tabIndex={-1}>
  <section className="gali-landing-hero">
   <img className="gali-hero-scene" src="/gali-assets/landing-rajwada.webp" alt="Rajwada and colourful streets in GALI's playable city" fetchPriority="high"/>
   <div className="gali-hero-shade" aria-hidden="true"/>
   <header className="gali-landing-nav"><a href="/" onClick={e=>navigate(e,onBack)}>← Portfolio</a><span>INDORE, MADHYA PRADESH</span><a className="gali-nav-play" href="#gali-about">Discover the city ↓</a></header>
   <div className="gali-hero-content">
    <p className="gali-landing-kicker">A city to call your own.</p>
    <h1>GALI<span>.</span></h1><p className="gali-hero-hindi" lang="hi">अपना इंदौर।</p>
    <p className="gali-hero-description">Race through the streets, explore Rajwada after dark, and leave Indore a little cleaner than you found it. No missions. No pressure. Just the city.</p>
    <a className="gali-play-button" href="/?play=1" aria-disabled={loading} onClick={e=>{if(loading)e.preventDefault();else navigate(e,onPlay);}}><span>{loading?'Entering the city…':'Play GALI'}</span><span aria-hidden="true">▶</span></a>
    <p className="gali-hero-note">Free browser game · Keyboard &amp; touch controls</p>
    {error&&<p className="gali-landing-error" role="alert">{error}</p>}
   </div>
   <div className="gali-hero-credit"><span>GALI / RAJWADA</span><span>Captured in-game</span></div>
  </section>
  <section id="gali-about" className="gali-landing-about">
   <div className="gali-about-heading"><h2>Indore.<br/>Your way<span>.</span></h2><p>One city, three ways to spend your time. The streets are yours to discover.</p></div>
   <div className="gali-landing-features">
    <article><img src="/gali-assets/landing-rajwada.webp" alt="Rajwada's streets and palace facade in the game" loading="lazy"/><div><h3>Race around Indore</h3><p>Take the fast route through the city circuit, beat your time, or challenge your friends with a room code.</p></div></article>
    <article><img src="/gali-assets/landing-sarafa.webp" alt="Nighttime Sarafa market with illuminated street stalls in GALI" loading="lazy"/><div><h3>Explore after dark</h3><p>Wander through the lanes, meet locals, hear Indori banter, and visit the street-food stalls on a night tour.</p></div></article>
    <article className="gali-clean-feature"><div className="gali-clean-visual" aria-hidden="true"><img src="/gali-assets/landing-rajwada.webp" alt="" loading="lazy"/><span>स्वच्छ<br/>इंदौर<span>.</span></span></div><div><h3>Keep Indore clean</h3><p>Pick up litter around the city at your own pace. A little care goes a long way.</p></div></article>
   </div>
   <div className="gali-landing-bottom"><div><h2>Chalo, bhiyao.</h2><p>Find your favourite corner of Indore.</p></div><a className="gali-play-button" href="/?play=1" aria-disabled={loading} onClick={e=>{if(loading)e.preventDefault();else navigate(e,onPlay);}}><span>{loading?'Loading…':'Enter the city'}</span><span aria-hidden="true">▶</span></a></div>
   <footer><a href="/" onClick={e=>navigate(e,onBack)}>← Back to portfolio</a><span>Designed &amp; built by Vansh Bhati · A stylised tribute to Indore</span></footer>
  </section>
 </main>
}
