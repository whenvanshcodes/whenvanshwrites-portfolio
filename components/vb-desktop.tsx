'use client';

import Link from 'next/link';
import { useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react';
import projectDefaults from '../data/project-defaults.json';
import portfolioDefaults from '../data/portfolio-defaults.json';

const apps = [
  ['About', '/about', '◎'], ['Projects', '/work', '◈'], ['Resume', '/recruiter', '↗'],
  ['Music', 'https://somil-beats.vercel.app/', '♫'], ['Photography', '/photography', '▧'],
  ['Writing', '/writing', '✎'], ['Lab', '/lab', '✳'], ['Village', '/village', '⌖'],
] as const;
type AppName = typeof apps[number][0] | 'Terminal' | 'Settings';
type WindowState = { name: AppName; x: number; y: number; min: boolean; max: boolean; z: number };
type DragState = { name: AppName; x: number; y: number; ox: number; oy: number } | null;
function subscribePreferences(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('vb-os-preferences', callback);
  return () => { window.removeEventListener('storage', callback); window.removeEventListener('vb-os-preferences', callback); };
}
function preferenceSnapshot() {
  try { return (localStorage.getItem('vb-os-dark') !== 'false' ? 'dark' : 'light') + '|' + (localStorage.getItem('vb-os-wall') || 'cobalt'); }
  catch { return 'dark|cobalt'; }
}
function savePreference(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* preferences are optional */ }
  window.dispatchEvent(new Event('vb-os-preferences'));
}

function Application({ name }: { name: AppName }) {
  if (name === 'Projects') {
    return <>
      <p>Selected work, with company details intentionally kept private.</p>
      <div className="vb-os-project-list">{projectDefaults.filter(project => project.featured).slice(0, 4).map(project => <article key={project.id}>
        <small>{project.tag}</small><h3>{project.title}</h3><p>{project.summary}</p><Link href={'/work/' + project.id}>Read the case study ↗</Link>
      </article>)}</div>
    </>;
  }
  if (name === 'About') return <><p>{portfolioDefaults.profile.about}</p><p>{portfolioDefaults.profile.story}</p><Link href="/about">Read the full introduction ↗</Link></>;
  if (name === 'Resume') return <><p>{portfolioDefaults.resume.summary}</p><h3>Experience</h3>{portfolioDefaults.resume.experience.map(item => <article key={item.title}><strong>{item.title}</strong><small>{item.context}</small><p>{item.body}</p></article>)}<Link href="/resume">Open or download resume ↗</Link></>;
  if (name === 'Writing') return <><p>Poetry, stories, essays and field notes.</p><Link href="/writing">Browse published writing ↗</Link><p className="vb-os-note">Writing opens as a readable page with shareable links.</p></>;
  if (name === 'Photography') return <><p>Collections of moments, places and details seen along the way.</p><Link href="/photography">Browse photo collections ↗</Link></>;
  if (name === 'Music') return <><p>A personal listening project exploring more intentional ways to save recommendations, plan listening and connect music.</p><a href="https://somil-beats.vercel.app/" target="_blank" rel="noreferrer">Open Somil Beats ↗</a><p className="vb-os-note">The project opens in a new tab.</p></>;
  if (name === 'Lab') return <><p>Small, interactive prototypes using clearly labelled synthetic examples.</p><ul><li>Analytics and query exploration</li><li>Workflow and scenario simulators</li><li>Generative patterns and prioritization</li></ul><Link href="/lab">Open the digital lab ↗</Link></>;
  if (name === 'Village') return <><p>Explore the interactive 3D village. You can also use the destination list if you prefer not to drive.</p><Link href="/village">Enter the village ↗</Link></>;
  return null;
}

export default function Desktop() {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [cmd, setCmd] = useState('');
  const [answer, setAnswer] = useState('Type help to discover commands.');
  const [theme, wall] = useSyncExternalStore(subscribePreferences, preferenceSnapshot, () => 'dark|cobalt').split('|');
  const dark = theme === 'dark';
  const top = useRef(1);
  const drag = useRef<DragState>(null);

  function open(name: AppName) {
    const z = ++top.current;
    setWindows(current => current.some(window => window.name === name)
      ? current.map(window => window.name === name ? { ...window, min: false, z } : window)
      : [...current, { name, x: 20 + (current.length % 5) * 18, y: 25 + (current.length % 5) * 16, min: false, max: false, z }]);
  }
  function patch(name: AppName, change: Partial<WindowState>) { setWindows(current => current.map(window => window.name === name ? { ...window, ...change } : window)); }
  function runCommand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const command = cmd.trim().toLowerCase();
    if (command === 'help' || command === 'apps') setAnswer('Commands: help, apps, about, projects, resume, writing, photography, music, lab, village, settings. Commands only open public portfolio sections.');
    else {
      const match = [...apps.map(([name]) => name), 'Settings', 'Terminal'].find(name => name.toLowerCase() === command);
      if (match) { open(match as AppName); setAnswer('Opened ' + match + '.'); }
      else setAnswer('Unknown command. Type help.');
    }
    setCmd('');
  }
  function moveByKeyboard(event: KeyboardEvent<HTMLElement>, window: WindowState) {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) || window.max) return;
    event.preventDefault();
    const step = event.shiftKey ? 24 : 8;
    patch(window.name, { x: Math.max(0, window.x + (event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0)), y: Math.max(0, window.y + (event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0)) });
  }

  return <section className={'vb-desktop vb-os ' + (dark ? 'vb-os-dark' : '')} data-wall={wall} aria-label="VB OS desktop">
    <header className="vb-os-top"><strong>VB OS <span aria-hidden="true">·</span> DIGITAL WORKSPACE</strong><button onClick={() => open('Settings')}>Settings ⚙</button></header>
    <div className="vb-os-icons" aria-label="Applications">
      {[...apps, ['Terminal', '', '›_'], ['Settings', '', '⚙']].map(([name, , icon]) => <button key={name} onClick={() => open(name as AppName)} aria-label={'Open ' + name}>
        <span aria-hidden="true">{icon}</span>{name}
      </button>)}
    </div>
    {!windows.length && <div className="vb-os-home"><div className="vb-os-home-intro"><small>WELCOME BACK / VB WORKSPACE</small><h2>A desk for curious work.</h2><p>Explore selected projects, writing and experiments. Choose an app above or start with a featured case study.</p><div className="vb-os-home-actions"><button onClick={() => open('Projects')}>Explore selected work ↗</button><Link href="/recruiter">Recruiter overview ↗</Link><Link href="/village">Enter the 3D world ↗</Link></div></div><div className="vb-os-home-work"><div><small>START HERE</small><span>SELECTED WORK / 0{Math.min(3, projectDefaults.filter(project => project.featured).length)}</span></div><div className="vb-os-home-projects">{projectDefaults.filter(project => project.featured).slice(0, 3).map((project, index) => <Link key={project.id} href={'/work/' + project.id}><small>0{index + 1} / {project.tag}</small><strong>{project.title}</strong><span>{project.summary}</span><b>Open case study ↗</b></Link>)}</div></div></div>}
    <div className={'vb-os-windows' + (windows.length ? ' has-windows' : '')}>
      {windows.map(window => <section key={window.name} hidden={window.min} role="dialog" aria-label={window.name + ' application'} aria-modal="false" className={'vb-os-window' + (window.max ? ' vb-os-max' : '')} style={{ left: window.x, top: window.y, zIndex: window.z }} onPointerDown={() => patch(window.name, { z: ++top.current })}>
        <header tabIndex={0} aria-label={window.name + ' window title bar. Use arrow keys to move.'} onKeyDown={event => moveByKeyboard(event, window)} onPointerDown={(event: PointerEvent<HTMLElement>) => {
          if (window.max || (event.target instanceof HTMLElement && event.target.closest('button'))) return;
          drag.current = { name: window.name, x: event.clientX, y: event.clientY, ox: window.x, oy: window.y };
          event.currentTarget.setPointerCapture(event.pointerId);
        }} onPointerMove={event => {
          const state = drag.current;
          if (!state || state.name !== window.name) return;
          const bounds = event.currentTarget.parentElement?.parentElement?.getBoundingClientRect();
          const panel = event.currentTarget.parentElement?.getBoundingClientRect();
          patch(window.name, { x: Math.max(0, Math.min(Math.max(0, (bounds?.width || 600) - (panel?.width || 430)), state.ox + event.clientX - state.x)), y: Math.max(0, Math.min(Math.max(0, (bounds?.height || 500) - (panel?.height || 180)), state.oy + event.clientY - state.y)) });
        }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
          <strong>{window.name}</strong><div><button aria-label={'Minimize ' + window.name} onClick={() => patch(window.name, { min: true })}>−</button><button aria-label={(window.max ? 'Restore ' : 'Maximize ') + window.name} onClick={() => patch(window.name, { max: !window.max })}>{window.max ? '❐' : '□'}</button><button aria-label={'Close ' + window.name} onClick={() => setWindows(current => current.filter(item => item.name !== window.name))}>×</button></div>
        </header>
        <div className="vb-os-content">
          {window.name === 'Terminal' ? <form onSubmit={runCommand}><p role="status" aria-live="polite">{answer}</p><label>Safe public command<input autoComplete="off" value={cmd} onChange={event => setCmd(event.target.value)} placeholder="help" /></label><button type="submit">Run command</button><small>Commands cannot access files, accounts or external systems.</small></form>
            : window.name === 'Settings' ? <><h2>Personalize your desktop</h2><label className="vb-os-setting">Theme<select value={dark ? 'dark' : 'light'} onChange={event => savePreference('vb-os-dark', String(event.target.value === 'dark'))}><option value="light">Porcelain</option><option value="dark">Obsidian</option></select></label><label className="vb-os-setting">Wallpaper<select value={wall} onChange={event => savePreference('vb-os-wall', event.target.value)}><option value="cobalt">Cobalt</option><option value="emerald">Emerald</option><option value="graphite">Graphite</option></select></label><p>Preferences are saved on this device only.</p></>
              : <><h2>{window.name}</h2><Application name={window.name} /></>}
        </div>
      </section>)}
    </div>
    <nav aria-label="Open applications" className="vb-os-dock">
      {windows.map(window => <button key={window.name} onClick={() => open(window.name)} aria-pressed={!window.min} aria-label={(window.min ? 'Restore ' : 'Focus ') + window.name}>{window.name}{window.min ? ' · minimized' : ''}</button>)}
      {!windows.length && <small>VB OS · Choose an application</small>}
    </nav>
  </section>;
}
