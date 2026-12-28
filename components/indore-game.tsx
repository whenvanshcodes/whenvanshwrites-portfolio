'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import defaults from '../data/portfolio-defaults.json';
import seeds from '../data/project-defaults.json';
import type {Lobby,RaceRoom,RaceSnapshot,RaceStart} from '../lib/indore-race';

type Place={id:string;name:string;room:string};
type Controller={focus:()=>void;setPaused:(v:boolean)=>void;startRace:(r:RaceStart|{id:string;startAt:number;mode:'solo';index:number;laps:number})=>void;endRace:()=>void;setRemote:(id:string,state:RaceSnapshot&{color:number})=>void;removeRemote:(id:string)=>void;setWaypoint:(id:string)=>void;setSound:(on:boolean)=>void;reset:()=>void;dispose:()=>void};
type Finish={time:number;mode:'solo'|'online';id:string};
type Engine={destinations:Place[];mount:(host:HTMLElement,hooks:{onPlace:(id:string)=>void;onRaceMenu:()=>void;onEscape:()=>void;onNotice:(s:string)=>void;onError:(s:string)=>void;onRaceState:(s:RaceSnapshot)=>void;onFinish:(r:Finish)=>void})=>Controller};
type Project={id:string;title:string;room:string;summary:string;intro:string;question:string;work:string[];outcome:string;evidence:string;stack:string[];featured?:boolean;archived?:boolean;website?:string;repository?:string};
type Content={profile?:typeof defaults.profile;resume?:typeof defaults.resume;services?:typeof defaults.services}&Record<string,unknown>;
type Writing={id:string;title:string;body:string;excerpt?:string};
type Series={id:string;title:string;description:string;photos:{id:string;url:string;caption:string}[]};
type Panel='race'|'friends'|'map'|'pause'|'result'|'place'|null;
type Props={onReady?:()=>void;onError?:()=>void;onExit:()=>void};
const displayNames:Record<string,string>={best:'Rajwada Plaza',founder:'Vijay Nagar Offices',data:'Data Research Centre',book:'Kitab Ghar',creator:'Creator Studio',photo:'Camera Gallery',game:'Gali Motor Works',writing:'Kavita Café',observatory:'Idea Observatory',workshop:'Karigar Workshop',resume:'Indore Junction',music:'Record Bazaar',pixel:'Pixel'};
const colors=['#e7663a','#e4bc42','#529fa4','#7894d2','#e2d7bf','#a26dba'];
let loader:Promise<Engine>|null=null;
function loadEngine(){
  const w=window as Window&{IndoreCity?:Engine};if(w.IndoreCity)return Promise.resolve(w.IndoreCity);
  if(!loader)loader=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/indore-city.js?v=gali-3';s.async=true;s.onload=()=>{if(w.IndoreCity)resolve(w.IndoreCity);else{loader=null;s.remove();reject(Error('Game engine could not initialize.'));}};s.onerror=()=>{loader=null;s.remove();reject(Error('Game file failed to load.'));};document.head.appendChild(s);});
  return loader;
}
function linkStyle(){if(document.getElementById('gali-style'))return;const style=document.createElement('link');style.id='gali-style';style.rel='stylesheet';style.href='/indore-city.css?v=gali-3';document.head.appendChild(style);}
function validUrl(s?:string){return typeof s==='string'&&/^https?:\/\//i.test(s);}
function ProjectCard({p}:{p:Project}){return <details className="gali-project"><summary><strong>{p.title}</strong><span>{p.summary}</span></summary><p>{p.intro}</p><h4>The question</h4><p>{p.question}</p><h4>What I built</h4><ul>{p.work?.map((x,i)=><li key={i}>{x}</li>)}</ul><h4>Outcome</h4><p>{p.outcome}</p><div className="gali-tags">{p.stack?.map((s,i)=><span key={i}>{s}</span>)}</div><div className="gali-links">{validUrl(p.website)&&<a href={p.website} target="_blank" rel="noreferrer">Visit project ↗</a>}{validUrl(p.repository)&&<a href={p.repository} target="_blank" rel="noreferrer">Source code ↗</a>}</div></details>}
function PlaceContent({id,content,writing,series,onRace}:{id:string;content:Content;writing:Writing[];series:Series[];onRace:()=>void}){
  const projects=(seeds as Project[]).map(p=>({...p,...((content['project:'+p.id] as Partial<Project>)||{})})).filter(p=>!p.archived);
  const profile=content.profile||defaults.profile,resume=content.resume||defaults.resume,services=content.services||defaults.services;
  if(id==='best'||id==='founder'||id==='data'||id==='music'){const list=projects.filter(p=>id==='best'?p.featured:id==='music'?p.id==='wvl':p.room===id);return <><p>{id==='best'?'Selected things I have made.':id==='music'?'A more intentional way to listen.':'Explore my work and the problems behind it.'}</p>{list.map(p=><ProjectCard key={p.id} p={p}/>)}</>}
  if(id==='game')return <><p>Take the orange city car for a spin. Race across the city circuit or invite your friends.</p><button className="gali-primary" onClick={onRace}>Open race menu</button></>;
  if(id==='resume')return <><p>{resume.summary}</p>{resume.experience.map((x,i)=><article key={i}><h3>{x.title}</h3><small>{x.context}</small><p>{x.body}</p></article>)}<h3>Education</h3><ul>{resume.education.map((x,i)=><li key={i}>{x}</li>)}</ul><a href="/resume" target="_blank" rel="noreferrer">Open full résumé ↗</a></>;
  if(id==='workshop')return <><p>Tools and skills I use to make things work.</p><div className="gali-tags">{profile.skills.map((s,i)=><span key={i}>{s}</span>)}</div></>;
  if(id==='observatory')return <><h3>How I think</h3><p>{profile.approach}</p>{services.map((s,i)=><article key={i}><h3>{s.title}</h3><p>{s.description}</p><ul>{s.deliverables.map((d,j)=><li key={j}>{d}</li>)}</ul></article>)}</>;
  if(id==='book')return <><h3>Mannat Ka Dhaga</h3><p>{profile.story}</p><p>A published fiction book in the Pravah series.</p><a target="_blank" rel="noreferrer" href="https://www.instagram.com/whenvanshwrites/">More about the book ↗</a></>;
  if(id==='creator')return <><p>{profile.story}</p><div className="gali-links"><a target="_blank" rel="noreferrer" href="https://www.instagram.com/whenvanshwrites/">Instagram ↗</a><a target="_blank" rel="noreferrer" href="https://www.youtube.com/@whenvanshwrites">YouTube ↗</a></div></>;
  if(id==='writing')return <><p>Words from the world of @whenvanshwrites.</p>{writing.length?writing.map(w=><details key={w.id} className="gali-project"><summary>{w.title}</summary><p className="gali-prose">{w.body||w.excerpt}</p></details>):<a target="_blank" rel="noreferrer" href="https://www.instagram.com/whenvanshwrites/">Explore my writing ↗</a>}</>;
  if(id==='photo')return <>{series.length?series.map(s=><article key={s.id}><h3>{s.title}</h3><p>{s.description}</p><div className="gali-photos">{s.photos?.filter(p=>validUrl(p.url)||(typeof p.url==='string'&&p.url.startsWith('/'))).map(p=><figure key={p.id}><img src={p.url} alt={p.caption||s.title} loading="lazy"/><figcaption>{p.caption}</figcaption></figure>)}</div></article>):<p>Explore the photography collection from the professional portfolio when it is available.</p>}</>;
  return <><h3>Meow!</h3><p>Pixel has claimed the whole city as a personal playground.</p></>;
}
function GamePanel({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){const ref=useRef<HTMLDivElement>(null);useEffect(()=>{ref.current?.focus({preventScroll:true});},[]);return <div className="gali-modal" onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();onClose();}}}><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="gali-panel"><header><div><small>GALI / INDORE</small><h2>{title}</h2></div><button className="gali-close" aria-label="Close menu" onClick={onClose}>×</button></header><div className="gali-panel-body">{children}</div></div></div>}
export default function IndoreGame({onReady,onExit}:Props){
  const host=useRef<HTMLElement>(null),controller=useRef<Controller|null>(null),room=useRef<RaceRoom|null>(null),generation=useRef(0),alive=useRef(true),active=useRef(false),racingOnline=useRef(false),loadedContent=useRef(false),loadedWriting=useRef(false),loadedSeries=useRef(false);
  const [ready,setReady]=useState(false),[error,setError]=useState(''),[panel,setPanel]=useState<Panel>(null),[place,setPlace]=useState('best'),[sound,setSound]=useState(false),[notice,setNotice]=useState(''),[destinations,setDestinations]=useState<Place[]>([]),[content,setContent]=useState<Content>({}),[writing,setWriting]=useState<Writing[]>([]),[series,setSeries]=useState<Series[]>([]),[laps,setLaps]=useState(1),[lobby,setLobby]=useState<Lobby|null>(null),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[roomError,setRoomError]=useState(''),[result,setResult]=useState<Finish|null>(null),[copied,setCopied]=useState(false),[racing,setRacing]=useState(false);
  const noteTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  function notify(s:string){setNotice(s);clearTimeout(noteTimer.current);noteTimer.current=setTimeout(()=>setNotice(''),3200);}
  function leaveRoom(){generation.current++;room.current?.close();room.current=null;racingOnline.current=false;setLobby(null);setBusy(false);}
  function openPanel(p:Panel){if(active.current&&p!=='pause')return;controller.current?.setPaused(true);setPanel(p);}
  function closePanel(){if(panel==='result'){backToCity();return;}if(panel==='friends'&&!active.current)leaveRoom();setPanel(null);controller.current?.setPaused(false);}
  function backToCity(){leaveRoom();active.current=false;setRacing(false);controller.current?.endRace();controller.current?.setPaused(false);setPanel(null);setResult(null);}
  function raceStart(r:RaceStart|{id:string;startAt:number;mode:'solo';index:number;laps:number}){active.current=true;racingOnline.current=r.mode==='online';setRacing(true);setResult(null);setPanel(null);controller.current?.startRace(r);}
  function solo(){leaveRoom();raceStart({id:crypto.randomUUID(),startAt:Date.now()+3500,mode:'solo',index:0,laps});}
  async function join(create:boolean){
    if(busy||!ready)return;leaveRoom();const token=++generation.current;setBusy(true);setRoomError('');setCopied(false);
    try{
      const api=await import('../lib/indore-race');if(!alive.current||token!==generation.current)return;
      const value=create?api.newRoomCode():api.normalizeCode(code);setCode(value);
      const connection=await api.connectRaceRoom(value,create,{
        onLobby:l=>{if(alive.current&&token===generation.current)setLobby(l);},
        onStart:r=>{if(alive.current&&token===generation.current)raceStart(r);},
        onRemote:(id,s)=>{if(alive.current&&token===generation.current)controller.current?.setRemote(id,s);},
        onLeave:id=>controller.current?.removeRemote(id),
        onError:s=>{if(!alive.current||token!==generation.current)return;leaveRoom();setRoomError(s);if(active.current){active.current=false;setRacing(false);controller.current?.endRace();controller.current?.setPaused(true);setPanel('friends');}},
      });
      if(!alive.current||token!==generation.current){connection.close();return;}
      room.current=connection;setBusy(false);
    }catch(e){if(alive.current&&token===generation.current){setRoomError(e instanceof Error?e.message:'Could not connect to the room.');setBusy(false);}}
  }
  async function startFriends(){if(!room.current)return;setBusy(true);setRoomError('');try{await room.current.start(laps);}catch(e){setRoomError(e instanceof Error?e.message:'Start failed.');}finally{setBusy(false);}}
  useEffect(()=>{
    alive.current=true;linkStyle();document.body.classList.add('gali-playing');document.documentElement.classList.add('gali-playing');let cancelled=false;
    loadEngine().then(engine=>{
      if(cancelled||!host.current)return;
      controller.current=engine.mount(host.current,{onPlace:id=>{setPlace(id);setPanel('place');},onRaceMenu:()=>setPanel('race'),onEscape:()=>{controller.current?.setPaused(true);setPanel('pause');},onNotice:notify,onError:s=>setError(s),onRaceState:s=>room.current?.sendState(s),onFinish:r=>{controller.current?.setPaused(true);setResult(r);setPanel('result');}});
      setDestinations(engine.destinations);setReady(true);onReady?.();
    }).catch(e=>{if(!cancelled){setError(e instanceof Error?e.message:'This device could not start the 3D game.');onReady?.();}});
    return()=>{cancelled=true;alive.current=false;generation.current++;room.current?.close();room.current=null;controller.current?.dispose();controller.current=null;clearTimeout(noteTimer.current);document.body.classList.remove('gali-playing');document.documentElement.classList.remove('gali-playing');};
  },[onReady]);
  useEffect(()=>{
    if(panel!=='place')return;
    if(!loadedContent.current){loadedContent.current=true;fetch('/api/portfolio').then(async r=>r.ok?await r.json() as {content?:Content}:null).then(d=>{if(alive.current&&d?.content)setContent(d.content);}).catch(()=>{loadedContent.current=false;});}
    if(place==='writing'&&!loadedWriting.current){loadedWriting.current=true;fetch('/api/writings').then(async r=>r.ok?await r.json() as {writings?:Writing[]}:null).then(d=>{if(alive.current&&Array.isArray(d?.writings))setWriting(d.writings);}).catch(()=>{loadedWriting.current=false;});}
    if(place==='photo'&&!loadedSeries.current){loadedSeries.current=true;fetch('/api/series').then(async r=>r.ok?await r.json() as {series?:Series[]}:null).then(d=>{if(alive.current&&Array.isArray(d?.series))setSeries(d.series);}).catch(()=>{loadedSeries.current=false;});}
  },[panel,place]);
  const toggleSound=()=>{const next=!sound;controller.current?.setSound(next);setSound(next);};
  const title=panel==='place'?displayNames[place]||'Explore':panel==='race'?'City circuit':panel==='friends'?'Race with friends':panel==='map'?'Explore Indore':panel==='result'?'Finish line':'Game paused';
  return <main ref={host} id="gali-game" aria-label="Gali Indore open world">
    <canvas id="gali-canvas" tabIndex={0} aria-label="3D game world. WASD to move, F to drive, E to interact, R to race."/>
    <div className="gali-vignette" aria-hidden="true"/>
    <header className="gali-top"><div className="gali-brand"><strong>GALI<span>✳</span></strong><small>INDORE · MP, INDIA</small><div id="gali-district">MOTOR DISTRICT</div></div><nav className="gali-menu" aria-label="Game options"><button id="gali-race-shortcut" disabled={!ready||racing}>🏁 <span>Race</span></button><button disabled={!ready||racing} onClick={()=>openPanel('friends')}>♟ <span>Friends</span></button><button disabled={!ready||racing} onClick={()=>openPanel('map')}>⌖ <span>Places</span></button><button onClick={toggleSound} disabled={!ready} aria-pressed={sound}>{sound?'♪':'♩'} <span>{sound?'Sound on':'Sound off'}</span></button><button onClick={()=>openPanel('pause')} disabled={!ready} aria-label="Pause game">Ⅱ</button></nav></header>
    <div className="gali-objective"><span className="gali-dot"/><div><strong id="gali-objective">EXPLORE · Visit Rajwada Plaza</strong><small id="gali-discovery">0 / 12 places</small></div></div>
    <div id="gali-race-hud" hidden><div><small>POSITION</small><strong id="gali-position">1 / 4</strong></div><div><small>TIME</small><strong id="gali-time">0.0 s</strong></div><span id="gali-progress">LAP 1/1</span></div>
    <div id="gali-countdown" hidden>3</div><div id="gali-waypoint" hidden/>
    {notice&&<div className="gali-toast" role="status">{notice}</div>}
    <div className="gali-action"><button id="gali-drive" hidden>F · Enter car</button><button id="gali-interact" hidden>E · Enter</button></div>
    <div className="gali-bottom"><button className="gali-map-button" onClick={()=>openPanel('map')} disabled={racing||!ready} aria-label="Find a destination"><canvas id="gali-minimap" width={142} height={142}/><span>INDORE</span></button><div className="gali-keyboard"><span><kbd>W A S D</kbd> Move</span><span><kbd>F</kbd> Drive</span><span><kbd>E</kbd> Interact</span><span><kbd>SHIFT</kbd> Boost</span><span><kbd>SPACE</kbd> Brake</span><span>Drag to look</span></div><div className="gali-drive-hud"><strong id="gali-speed" hidden>0 km/h</strong><div className="gali-boost" hidden><small>NITRO</small><div><i id="gali-nitro"/></div></div><button id="gali-horn" aria-label="Sound horn">♬ Horn</button></div></div>
    <div className="gali-touch"><div className="gali-pad"><button data-city-key="up" aria-label="Forward">▲</button><button data-city-key="left" aria-label="Left">◀</button><button data-city-key="down" aria-label="Reverse">▼</button><button data-city-key="right" aria-label="Right">▶</button></div><div className="gali-pedals"><button data-city-key="brake">Brake</button><button data-city-key="boost">Boost</button></div></div>
    {!ready&&!error&&<div className="gali-loading"><strong>GALI<span>✳</span></strong><p>Loading the streets of Indore…</p></div>}
    {error&&<div className="gali-loading"><h2>Couldn’t start the city</h2><p>{error}</p><button onClick={onExit}>Return to portfolio</button></div>}
    {panel&&!error&&<GamePanel key={panel} title={title} onClose={closePanel}>
      {panel==='place'&&<PlaceContent id={place} content={content} writing={writing} series={series} onRace={()=>setPanel('race')}/>}
      {panel==='race'&&<><p>Race past Rajwada and through the bazaars. Follow the glowing checkpoint gates and beat the other drivers.</p><label className="gali-label">Laps<select value={laps} onChange={e=>setLaps(Number(e.target.value))}><option value={1}>1 lap</option><option value={2}>2 laps</option><option value={3}>3 laps</option></select></label><button className="gali-primary" onClick={solo}>Start solo race · 3 opponents</button><button className="gali-secondary" onClick={()=>{setRoomError('');setPanel('friends');}}>Race with friends</button></>}
      {panel==='friends'&&<><p>Invite up to five friends. Everyone needs an open game tab and the same seven-character code.</p>{lobby?<><div className="gali-room-code"><small>ROOM CODE</small><strong>{lobby.code}</strong><button onClick={()=>{navigator.clipboard.writeText(lobby.code).then(()=>setCopied(true)).catch(()=>notify('Select and copy the room code.'));}}>{copied?'Copied!':'Copy code'}</button></div><h3>Drivers · {lobby.members.length}/6</h3><ul className="gali-roster">{lobby.members.map((m,i)=><li key={m.id}><i style={{background:colors[i]}}/><span>{m.role==='host'?'Host':'Racer '+(i+1)}{m.id===lobby.self?' (you)':''}</span><small>Ready</small></li>)}</ul>{lobby.host?<><label className="gali-label">Laps<select value={laps} onChange={e=>setLaps(Number(e.target.value))}><option value={1}>1 lap</option><option value={2}>2 laps</option><option value={3}>3 laps</option></select></label><button className="gali-primary" disabled={busy||lobby.members.length<2} onClick={()=>void startFriends()}>{busy?'Starting…':lobby.members.length<2?'Waiting for friends…':'Start race'}</button></>:<p role="status">Waiting for the host to start…</p>}<button className="gali-secondary" onClick={leaveRoom}>Leave room</button></>:<><button className="gali-primary" disabled={busy} onClick={()=>void join(true)}>{busy?'Connecting…':'Create a race room'}</button><div className="gali-join"><label>Join a friend<input value={code} maxLength={7} autoCapitalize="characters" autoComplete="off" placeholder="ROOM CODE" onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/></label><button className="gali-secondary" disabled={busy||code.length!==7} onClick={()=>void join(false)}>Join</button></div></>}{roomError&&<p className="gali-error" role="alert">{roomError}</p>}</>}
      {panel==='map'&&<><p>Choose a place to mark it on your map. Walk or drive there to discover what’s inside.</p><div className="gali-destinations">{destinations.map(p=><button key={p.id} onClick={()=>{controller.current?.setWaypoint(p.id);setPanel(null);controller.current?.setPaused(false);}}><span>{p.name}<small>{p.room}</small></span><b>⌖</b></button>)}<button onClick={()=>{controller.current?.setWaypoint('car');setPanel(null);controller.current?.setPaused(false);}}>Find your car <b>⌖</b></button></div></>}
      {panel==='pause'&&<><button className="gali-primary" onClick={closePanel}>Resume game</button>{racing?<button className="gali-secondary" onClick={backToCity}>Leave race</button>:<button className="gali-secondary" onClick={()=>{controller.current?.reset();closePanel();}}>Reset position</button>}<button className="gali-secondary" onClick={onExit}>Exit to portfolio</button>{racingOnline.current&&<p>Other players continue racing while this menu is open.</p>}</>}
      {panel==='result'&&result&&<><div className="gali-result"><small>YOUR RACE TIME</small><strong>{(result.time/1000).toFixed(2)}s</strong></div><p>Nice drive! You completed the city circuit.</p><button className="gali-primary" onClick={backToCity}>Back to the city</button></>}
    </GamePanel>}
  </main>;
}
