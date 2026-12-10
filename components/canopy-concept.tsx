'use client';

import { useEffect, useRef, useState } from 'react';

const projects = [
  { no: '01', category: 'CREATIVE TECHNOLOGY / MUSIC', title: 'Somil Beats', copy: 'A music experience shaped around discovery, sound and a distinct visual identity.', mode: 'somil', link: 'https://somil-beats.vercel.app/', action: 'Visit Somil Beats' },
  { no: '02', category: 'PRODUCT / OPERATIONS', title: 'Signal to Saturday', copy: 'A booking and customer insight workspace for offline gaming venues. Shown with illustrative interface data.', mode: 'signal', link: '/work/signal', action: 'Explore the case study' },
  { no: '03', category: 'MOBILE / LISTENING', title: 'WhenVanshListens', copy: 'An ad-free Android listening experience with an inbox, plans and a personal Sound Atlas.', mode: 'wvl', link: 'https://web-fawn-five-77.vercel.app/', action: 'Explore the product' },
];

export default function CanopyConcept() {
  const [dark, setDark] = useState(false);
  const heroArt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try { setDark(localStorage.getItem('vansh-lab-night') === 'true'); } catch { /* Keep the concept in its calm daylight palette. */ }
  }, []);
  function moveArt(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width - .5) * 2}`);
    event.currentTarget.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height - .5) * 2}`);
  }
  function resetArt() { heroArt.current?.style.setProperty('--mx', '0'); heroArt.current?.style.setProperty('--my', '0'); }
  function toggleTheme() {
    setDark(value => {
      const next = !value;
      try { localStorage.setItem('vansh-lab-night', String(next)); } catch { /* Theme still works for this page. */ }
      return next;
    });
  }

  return <main className={`canopy-concept${dark ? ' canopy-night' : ''}`}>
    <header className="cc-nav">
      <a className="cc-brand" href="#top" aria-label="Vansh Bhati home"><b>VB<span>✳</span></b><span><strong>VANSH BHATI</strong><small>ANALYSIS / BUSINESS / STARTUPS</small></span></a>
      <nav aria-label="Concept navigation"><a href="#work">Selected work</a><a href="#about">About</a><a href="/writing">Writing</a><a href="/photography">Photography</a><a href="/resume">Resume</a></nav>
      <div className="cc-nav-actions"><button className="cc-theme" onClick={toggleTheme} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>{dark ? '☼' : '☾'}<span>{dark ? 'Daylight' : 'Night'}</span></button><a className="cc-drive-link" href="/village">Take the 3D drive <span>↗</span></a></div>
    </header>

    <section className="cc-hero" id="top">
      <div className="cc-copy">
        <p className="cc-kicker"><i/> VANSH BHATI <span>·</span> INDORE, INDIA <span>·</span> ALWAYS CURIOUS</p>
        <h1>I follow the<br/>interesting question.<br/><em>Then I make things.</em></h1>
        <p className="cc-intro">Part analyst, part builder, always curious. I move between business, data, software, music and writing to make complicated things useful.</p>
        <div className="cc-hero-actions"><a className="cc-button" href="#work">Explore selected work <span>↓</span></a><a className="cc-text-link" href="/resume/vansh-bhati-resume.pdf" target="_blank" rel="noreferrer">Resume ↗</a></div>
        <div className="cc-traits"><span>ANALYSIS</span><i/><span>BUILDING</span><i/><span>STORIES</span></div>
      </div>
      <div className="cc-portrait-wrap" ref={heroArt} onPointerMove={moveArt} onPointerLeave={resetArt}>
        <div className="cc-sun"/><div className="cc-canopy-back"/><div className="cc-leaf cc-leaf-one"/><div className="cc-leaf cc-leaf-two"/><div className="cc-leaf cc-leaf-three"/>
        <svg className="cc-river" viewBox="0 0 640 700" fill="none" aria-hidden="true"><path className="cc-river-bank" d="M88 718c78-93 143-137 117-230-29-105 4-126 100-168s135-83 80-146 30-132 126-188"/><path className="cc-river-water" d="M88 718c78-93 143-137 117-230-29-105 4-126 100-168s135-83 80-146 30-132 126-188"/><path className="cc-river-shine" d="M88 718c78-93 143-137 117-230-29-105 4-126 100-168s135-83 80-146 30-132 126-188"/></svg>
        <img src="/images/vansh-sunflower-mobile.webp" width="540" height="720" alt="Vansh Bhati, surrounded by sunflowers" fetchPriority="high"/>
        <div className="cc-photo-caption"><span>VANSH BHATI</span><span>ANALYST · BUILDER · WRITER</span></div>
        <div className="cc-note cc-note-top"><small>FIELD NOTE / 01</small><strong>Make the complex<br/>feel human.</strong><i>↗</i></div>
        <div className="cc-note cc-note-bottom"><small>IN MY ELEMENT</small><strong>Systems, stories<br/>& sound.</strong></div>
        <span className="cc-portrait-index">VB — 001</span>
      </div>
      <div className="cc-scroll-hint"><span/> SCROLL TO EXPLORE</div>
    </section>

    <section className="cc-work" id="work">
      <div className="cc-section-head"><div><p className="cc-label">A FEW THINGS I’VE MADE <span>01 — 03</span></p><h2>Different questions.<br/><em>Useful answers.</em></h2></div><p>From music experiences to business systems, the work changes shape. The curiosity stays.</p></div>
      <div className="cc-project-list">{projects.map(project => <article className={`cc-project cc-project-${project.mode}`} key={project.no}>
        <div className="cc-project-copy"><p className="cc-label">{project.no} / {project.category}</p><h3>{project.title}</h3><p>{project.copy}</p><a href={project.link} target={project.link.startsWith('http') ? '_blank' : undefined} rel={project.link.startsWith('http') ? 'noreferrer' : undefined}>{project.action} <span>↗</span></a></div>
        <div className="cc-project-art" aria-label={`${project.title} visual concept`}>
          {project.mode === 'somil' ? <div className="cc-somil-stage"><div className="cc-somil-wordmark">SOMIL <i>BEATS</i><small>A LITTLE CLOSER TO THE MUSIC</small></div><div className="cc-record"><b>SB</b><i/></div><div className="cc-wave">{Array.from({length:35},(_,i)=><i key={i} style={{'--bar':`${16+Math.abs(Math.sin(i*.51)*55+Math.cos(i*.2)*22)}px`,'--delay':`${i*-32}ms`} as React.CSSProperties}/>)}</div><div className="cc-player"><span>NOW PLAYING</span><strong>Find your next favourite.</strong><b>▶</b></div></div>
          : project.mode === 'signal' ? <div className="cc-dashboard"><div className="cc-dash-top"><b>FIELDWORK / BOOKINGS</b><span>DEMO DATA</span></div><div className="cc-dash-rail"><i/><i/><i/><i/><i/></div><div className="cc-dash-title"><span>Good afternoon</span><b>Saturday, in focus.</b></div><div className="cc-dash-stats"><div><small>UPCOMING</small><b>08</b></div><div><small>THIS WEEK</small><b>24</b></div><div><small>RETURNING</small><b>61%</b></div></div><div className="cc-dash-chart">{[28,42,35,62,51,73,58,89,77,96,70,82].map((h,i)=><i key={i} style={{'--height':`${h}%`} as React.CSSProperties}/>)}</div><div className="cc-dash-bottom"><span>Bookings by day</span><span>Illustrative interface</span></div></div>
          : <div className="cc-phone"><div className="cc-phone-camera"/><span>WHENVANSHLISTENS</span><b>Your sound,<br/><em>your space.</em></b><div className="cc-album"><i>♫</i></div><small>THE SOUND ATLAS · 03:42</small><div className="cc-phone-controls"><i/> <b>Ⅱ</b> <i/></div></div>}
        </div>
      </article>)}</div>
      <div className="cc-archive-link"><span>MORE WORK ACROSS PRODUCT, ANALYSIS & AUTOMATION</span><a href="/work">View the project archive <b>↗</b></a></div>
    </section>

    <section className="cc-approach" id="about"><div className="cc-approach-top"><p className="cc-label">HOW I MOVE THROUGH A QUESTION</p><span>CURIOUS, THEN PRACTICAL.</span></div><div className="cc-approach-grid"><h2>Notice what’s<br/>not working.<br/><em>Make it work<br/>better.</em></h2><div><p>I like being at the edges between disciplines: where a business problem becomes a system, where a dataset becomes a decision, or where a feeling becomes a song, a story or an interface.</p><p>The work is different each time. I bring the same habits: listen closely, make the moving parts visible, and build toward something people can actually use.</p><a href="/about">A little more about me ↗</a></div></div><div className="cc-approach-line"><span>LISTEN</span><i/><span>UNDERSTAND</span><i/><span>MAKE</span><i/><span>REFINE</span></div></section>

    <section className="cc-world"><div className="cc-world-art"><div className="cc-world-hill cc-hill-one"/><div className="cc-world-hill cc-hill-two"/><div className="cc-world-river"/><div className="cc-world-road"/><div className="cc-world-sunflower cc-flower-one"/><div className="cc-world-sunflower cc-flower-two"/><div className="cc-world-car">VB</div><div className="cc-world-marker">A world to wander <span>↗</span></div></div><div className="cc-world-copy"><p className="cc-label">THE SCENIC ROUTE / OPTIONAL 3D WORLD</p><h2>Take the long way<br/><em>through the trees.</em></h2><p>A small world built for exploring: winding roads, places to pull over, and stories tucked inside the houses. Come for a drive when you feel like wandering.</p><a className="cc-button" href="/village">Enter the 3D world <span>↗</span></a></div></section>

    <footer className="cc-footer"><div><p className="cc-label">HAVE A GOOD QUESTION?</p><h2>Let’s make something<br/><em>worth wandering into.</em></h2></div><div className="cc-footer-actions"><a className="cc-button" href="mailto:vanshbhati522@gmail.com">Start a conversation <span>↗</span></a><div><a href="https://www.linkedin.com/in/vanshbhati/" target="_blank" rel="noreferrer">LinkedIn ↗</a><a href="https://github.com/whenvanshcodes" target="_blank" rel="noreferrer">GitHub ↗</a><a href="/writing">Writing ↗</a></div></div><small>© VANSH BHATI / MADE WITH CURIOSITY IN INDORE</small></footer>
  </main>;
}
