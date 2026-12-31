'use client';
import {useEffect,useRef,useState,type MouseEvent} from 'react';
import {BrandMark} from './brand-mark';
import './gali-launch.css';

type Props={onPlay:()=>void;onBack:()=>void;loading:boolean;error:string};
const scenes=[
 {name:'Rajwada',time:'Daylight',image:'/gali-assets/landing-rajwada.webp',alt:'Actual game capture of the player and an orange car in front of Rajwada Palace',description:'The heart of the old city. Start near the palace, find your car and race through the surrounding streets.'},
 {name:'Sarafa Bazaar',time:'After dark',image:'/gali-assets/landing-sarafa.webp',alt:'Actual game capture of the illuminated Sarafa Bazaar street-food market at night',description:'Follow the lights into the night market. Meet the locals, hear Indori voices and discover the food stalls.'},
] as const;
function navigate(e:MouseEvent<HTMLAnchorElement>,callback:()=>void){if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();callback();}}
function Arrow({down=false}:{down?:boolean}){return <span aria-hidden="true">{down?'↓':'↗'}</span>;}
function GaliLogo(){return <span className="gl-logo" aria-label="GALI"><span>GALI</span><span aria-hidden="true">✳</span></span>;}
export default function GaliLanding({onPlay,onBack,loading,error}:Props){
 const root=useRef<HTMLElement>(null),[scene,setScene]=useState(0);
 const selected=scenes[scene];
 useEffect(()=>{root.current?.focus({preventScroll:true});},[]);
 function play(e:MouseEvent<HTMLAnchorElement>){if(loading)e.preventDefault();else navigate(e,onPlay);}
 return <main className="gali-landing gali-launch" ref={root} tabIndex={-1}>
  <section className="gl-hero" aria-labelledby="gali-launch-title">
   <div className="gl-hero-art"><img src="/gali-assets/launch-cover.webp" alt="" fetchPriority="high" decoding="async" width={1672} height={941} onError={e=>{if(!e.currentTarget.src.endsWith('/landing-rajwada.webp'))e.currentTarget.src='/gali-assets/landing-rajwada.webp';}}/></div>
   <div className="gl-hero-shadow" aria-hidden="true"/><div className="gl-grain" aria-hidden="true"/>
   <header className="gl-nav"><a className="gl-nav-logo" href="/?game=1" aria-label="GALI home"><GaliLogo/></a><nav aria-label="Game landing navigation"><a href="#gali-gameplay">The game</a><a href="#gali-story">Why I built it</a></nav><a className="gl-back" href="/" onClick={e=>navigate(e,onBack)}>Portfolio <Arrow/></a></header>
   <span className="gl-cover-caption">Illustrated cover</span>
   <div className="gl-hero-inner">
    <div className="gl-location"><span aria-hidden="true"/> Indore, Madhya Pradesh <span className="gl-location-divider" aria-hidden="true">/</span> India</div>
    <div className="gl-title-row"><h1 id="gali-launch-title">GALI<span aria-hidden="true">✳</span></h1></div>
    <p className="gl-hero-line">The city is yours.</p>
    <p className="gl-hero-hindi" lang="hi">अपना इंदौर, अपनी गलियाँ।</p>
    <p className="gl-description">A small open-world love letter to Indore. Take the wheel, chase the sunset, wander into Sarafa or leave the streets a little cleaner.</p>
    <div className="gl-actions"><a className="gl-play" href="/?play=1" aria-disabled={loading} onClick={play}><span className="gl-play-triangle" aria-hidden="true">▶</span>{loading?'Entering the city…':'Play GALI'}<Arrow/></a><a className="gl-text-link" href="#gali-gameplay">See gameplay <Arrow down/></a></div>
    <p className="gl-hero-note">Free to play <span>·</span> No download <span>·</span> Keyboard &amp; touch</p>
    {error&&<p className="gl-error" role="alert">{error}</p>}
   </div>
   <div className="gl-hero-bottom"><a href="#gali-gameplay" className="gl-scroll"><span aria-hidden="true">↓</span> Explore the streets</a><span>Actual game captures below</span></div>
  </section>
  <section className="gl-gameplay gl-wrap" id="gali-gameplay" aria-labelledby="gali-gameplay-title">
   <div className="gl-section-head"><div><p className="gl-overline">The playable city</p><h2 id="gali-gameplay-title">Your Indore.<br/>Your <em>rules.</em></h2></div><p>There’s no checklist to finish. Just a city, a few friends to challenge, and the freedom to take the long way home.</p></div>
   <div className="gl-scene">
    <div className="gl-scene-main"><img key={selected.image} src={selected.image} alt={selected.alt} width={1100} height={660} loading="lazy" decoding="async"/><span className="gl-capture-label"><i/> Earlier gameplay capture</span><div className="gl-scene-caption"><span>{selected.time}</span><strong>{selected.name}</strong></div></div>
    <div className="gl-scene-aside"><p className="gl-overline">Explore the world</p><div className="gl-scene-picker" aria-label="Choose a gameplay screenshot">{scenes.map((s,i)=><button key={s.name} type="button" aria-pressed={scene===i} onClick={()=>setScene(i)}><img src={s.image} alt="" width={1100} height={660} loading="lazy" decoding="async"/><span><small>{s.time}</small><strong>{s.name}</strong></span><Arrow/></button>)}</div><p className="gl-scene-description" aria-live="polite">{selected.description}</p></div>
   </div>
   <div className="gl-modes">
    <article><span className="gl-mode-icon gl-race" aria-hidden="true">↗</span><div><h3>Race the city.</h3><p>Race solo, challenge your personal ghost, or create a six-rider room for a race or a peaceful ride to Apna Adda. Online mode is experimental.</p></div></article>
    <article><span className="gl-mode-icon gl-roam" aria-hidden="true">☾</span><div><h3>Take the long way.</h3><p>Ride first person, explore photographic shopfronts and three festival atmospheres, follow real Indore time, or frame a city postcard.</p></div></article>
    <article><span className="gl-mode-icon gl-clean" aria-hidden="true">♻</span><div><h3>Leave it better.</h3><p>Pick up litter whenever you feel like it. A small playful nod to Indore’s culture of cleanliness.</p></div></article>
   </div>
  </section>
  <section className="gl-story" id="gali-story" aria-labelledby="gali-story-title">
   <div className="gl-story-inner"><div className="gl-story-title"><p className="gl-overline">A note from the creator</p><h2 id="gali-story-title">Home is not<br/>a place.<br/><em>It’s a feeling.</em></h2><div className="gl-story-signature"><img src="/vansh-portrait.webp" alt="Vansh Bhati" width={64} height={64} loading="lazy"/><div><strong>Vansh Bhati</strong><span>Creator of GALI · From Indore</span></div></div></div><div className="gl-story-copy"><p className="gl-story-lead">I didn’t want my portfolio to just tell you who I am. I wanted it to be somewhere you could go.</p><p>Indore is my hometown, so instead of building another generic game world, I started with a city that already has a personality: the lanes around Rajwada, the food at Sarafa, the people, the Indori humour, and that pride in keeping our city clean.</p><p>GALI is my experiment in turning a familiar place into an interactive product. Can a game feel personal and culturally specific, yet be simple enough for someone to open in their browser and enjoy without instructions, an installation, or a high-end machine?</p><p>That is why there are no compulsory missions. I chose racing for excitement, exploration for curiosity, and cleaning for a little sense of care. The portfolio becomes a place you can experience instead of a page you simply scroll.</p><div className="gl-story-quote" lang="hi">बियाओ, शहर अपना है। <span>✳</span></div></div></div>
  </section>
  <section className="gl-build gl-wrap" id="gali-build" aria-labelledby="gali-build-title">
   <div className="gl-section-head"><div><p className="gl-overline">Product &amp; engineering</p><h2 id="gali-build-title">Built small.<br/><em>Dreamed big.</em></h2></div><p>The challenge wasn't only designing a world. It was deciding what to leave out so the game could load directly from a portfolio.</p></div>
   <div className="gl-decisions"><article><span aria-hidden="true">01</span><h3>Local by design</h3><p>Indori dialogue, local typography, food stalls and familiar landmarks give the city an identity beyond its map.</p></article><article><span aria-hidden="true">02</span><h3>Freedom first</h3><p>A clear playing loop: drive, explore or clean. The same world supports different kinds of players without compulsory tasks.</p></article><article><span aria-hidden="true">03</span><h3>Browser first</h3><p>Skinned residents, photographic clothing, PBR surfaces, shared compressed artwork, adaptive graphics and on-demand game loading.</p></article></div>
   <div className="gl-architecture"><div className="gl-architecture-head"><h3>How it works</h3><span>On-demand game loading</span></div><div className="gl-flow"><div className="gl-node"><small>01 / Web</small><b>Next.js</b><span>Landing + React UI</span></div><span className="gl-flow-arrow" aria-hidden="true">→</span><div className="gl-node"><small>02 / Simulation</small><b>Three.js + Rapier</b><span>3D rendering + physics</span></div><span className="gl-flow-arrow" aria-hidden="true">→</span><div className="gl-node"><small>03 / Play</small><b>Browser</b><span>Controls + audio + local progress</span></div></div><div className="gl-online"><span className="gl-online-icon" aria-hidden="true">⌁</span><span><strong>Supabase Realtime</strong><small>Room-code multiplayer · experimental</small></span><a href="/?view=professional&amp;project=gali" className="gl-text-link">Read the full project <Arrow/></a></div></div>
  </section>
  <section className="gl-final" aria-labelledby="gali-final-title"><div className="gl-final-background" aria-hidden="true"/><div className="gl-final-inner"><p className="gl-overline">See you on the streets.</p><h2 id="gali-final-title">Chalo,<br/><em>bhiyao<span>✳</span></em></h2><a className="gl-play" href="/?play=1" aria-disabled={loading} onClick={play}><span className="gl-play-triangle" aria-hidden="true">▶</span>{loading?'Entering the city…':'Enter the city'}<Arrow/></a><p>No install. Just you and Indore.</p>{error&&<p className="gl-error" role="alert">{error}</p>}</div></section>
  <footer className="gl-footer"><a href="/" onClick={e=>navigate(e,onBack)}><BrandMark kind="codes"/></a><p>GALI is an independent, stylised tribute to Indore.<br/>Designed &amp; built by Vansh Bhati.</p><a href="/?view=professional">Back to portfolio <Arrow/></a></footer>
 </main>
}
