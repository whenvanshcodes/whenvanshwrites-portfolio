'use client';
import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import { feedInfo,layers,emptyFeed,type Feed,type Layer,type Point,type Snapshot } from '../lib/observatory';
import './observatory.css';

const number = (value:number|null|undefined) => value==null?'—':new Intl.NumberFormat('en-IN',{maximumFractionDigits:1}).format(value);
const compact = (value:number) => new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(value);
const timestamp=(value?:string)=>{if(!value)return 'Source time not supplied';const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString('en-GB',{timeZone:'UTC',dateStyle:'medium',timeStyle:'short'})+' UTC':'Source time not supplied';};
type Marker={point:Point;layer:Layer};
type Ring=number[][];

function WorldMap({markers,selected,onSelect}:{markers:Marker[];selected:Marker|null;onSelect:(m:Marker)=>void}){
  const canvas=useRef<HTMLCanvasElement>(null),[geography,setGeography]=useState<Ring[]>([]),[geoError,setGeoError]=useState(false);
  const screen=useRef<{x:number;y:number;m:Marker}[]>([]);
  useEffect(()=>{const controller=new AbortController();fetch('/observatory-world.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then((x:unknown)=>{if(Array.isArray(x))setGeography(x as Ring[]);else setGeoError(true);}).catch(()=>{if(!controller.signal.aborted)setGeoError(true);});return()=>controller.abort();},[]);
  useEffect(()=>{
    const el=canvas.current;if(!el)return;
    function draw(){
      if(!el)return;const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
      const dpr=Math.min(window.devicePixelRatio||1,1.5);el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
      const ctx=el.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);ctx.fillStyle='#101c23';ctx.fillRect(0,0,w,h);
      const project=(lon:number,lat:number):[number,number]=>[(lon+180)/360*w,(90-lat)/180*h];
      ctx.strokeStyle='#28404a';ctx.lineWidth=.7;
      for(let lon=-150;lon<180;lon+=30){const [x]=project(lon,0);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
      for(let lat=-60;lat<=60;lat+=30){const [,y]=project(0,lat);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
      for(const ring of geography){if(ring.length<3)continue;ctx.beginPath();for(let i=0;i<ring.length;i++){const [x,y]=project(ring[i][0],ring[i][1]);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fillStyle='#203a40';ctx.fill();ctx.strokeStyle='#41615f';ctx.lineWidth=.65;ctx.stroke();}
      ctx.font='10px DM Mono, monospace';ctx.fillStyle='#78969d';ctx.textAlign='center';
      for(const [label,lon,lat] of [['PACIFIC',-145,7],['ATLANTIC',-33,12],['INDIAN OCEAN',77,-26]] as [string,number,number][]){const [x,y]=project(lon,lat);if(w>480)ctx.fillText(label,x,y);}
      // Render less prominent aircraft density first, then the individually selectable signals.
      screen.current=[];
      for(const marker of [...markers].sort((a,b)=>Number(b.layer==='air')-Number(a.layer==='air'))){
        const {point:p,layer}=marker,[x,y]=project(p.lon,p.lat),color=feedInfo[layer].color;
        const size=layer==='air'?Math.max(2,(p.size||3)*.7):Math.max(3,Math.min(8,p.size||4));
        const isSelected=selected?.layer===layer&&selected.point.id===p.id;
        ctx.beginPath();ctx.arc(x,y,size+3,0,Math.PI*2);ctx.fillStyle=color+'27';ctx.fill();
        ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=color;ctx.globalAlpha=layer==='air'?.55:.93;ctx.fill();ctx.globalAlpha=1;
        if(isSelected){ctx.beginPath();ctx.arc(x,y,size+7,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.stroke();}
        if(layer==='orbit'||isSelected){ctx.fillStyle='#fff';ctx.font='bold 11px DM Sans, sans-serif';ctx.textAlign=x>w-130?'right':'left';ctx.fillText(layer==='orbit'?'ISS':p.label.slice(0,21),x+(x>w-130?-12:12),Math.max(14,y-10));}
        screen.current.push({x,y,m:marker});
      }
    }
    draw();const ro=new ResizeObserver(draw);ro.observe(el);return()=>ro.disconnect();
  },[geography,markers,selected]);
  function select(event:React.MouseEvent<HTMLCanvasElement>){const rect=event.currentTarget.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;let d=22,hit:Marker|null=null;for(const p of screen.current){const n=Math.hypot(p.x-x,p.y-y);if(n<d){d=n;hit=p.m;}}if(hit)onSelect(hit);}
  return <div className="obs-map-body"><canvas ref={canvas} onClick={select} aria-label="Interactive world map of public data signals. The adjacent lists provide keyboard-accessible details." role="img"/>{geoError&&<p className="obs-map-note">Map outline unavailable; coordinates are still shown.</p>}<div className="obs-map-corner">EQUIRECTANGULAR / WGS 84</div></div>;
}

export default function Observatory(){
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[enabled,setEnabled]=useState<Layer[]>(['earthquakes','earth','orbit','weather','air']),[focus,setFocus]=useState<Layer>('earthquakes'),[selected,setSelected]=useState<Marker|null>(null);
  const busy=useRef(false);
  const refresh=useCallback(async()=>{
    if(busy.current)return;busy.current=true;setLoading(true);setError('');
    try{const res=await fetch('/api/observatory',{signal:AbortSignal.timeout(18000)});if(!res.ok)throw Error();const data=await res.json() as Snapshot;if(!data?.feeds||typeof data.generatedAt!=='string'||!layers.every(l=>Array.isArray(data.feeds[l]?.points)))throw Error();setSnapshot(data);setSelected(null);}
    catch{setError('The data request could not finish. Any previously loaded values are retained.');}
    finally{busy.current=false;setLoading(false);}
  },[]);
  useEffect(()=>{void refresh();const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void refresh();},180000);return()=>clearInterval(timer);},[refresh]);
  const feed=(layer:Layer):Feed=>snapshot?.feeds[layer]||emptyFeed(layer);
  const current=feed(focus),markers=enabled.flatMap(layer=>feed(layer).points.map(point=>({layer,point})));
  const available=snapshot?layers.filter(l=>feed(l).state==='available').length:0;
  const chooseMarker=(marker:Marker)=>{setSelected(marker);setFocus(marker.layer);};
  return <main className="obs-shell">
    <header className="obs-header"><a className="obs-logo" href="/observatory"><span className="obs-logo-mark" aria-hidden="true">◉</span> OBSERVATORY <span>/</span> EARTH</a><nav aria-label="Portfolio links"><a href="/writing">Writing</a><a href="/photography">Photography</a><a href="/?view=professional">Portfolio ↗</a></nav></header>
    <section className="obs-hero"><div><p className="obs-eyebrow"><i/> A PUBLIC DATA EXPERIMENT BY VANSH BHATI</p><h1>The internet<br/><em>observatory.</em></h1><p>One window into a world that never stops moving. Explore signals from Earth, space, weather, airspace, and the public web.</p></div><div className="obs-live"><div className="obs-status"><i className={available?'online':''}/>{loading?'SYNCING SOURCES':available?available+' / 6 FEEDS AVAILABLE':'AWAITING DATA'}</div><p>{snapshot?'Snapshot · '+timestamp(snapshot.generatedAt):'Connecting to public data sources'}</p><button onClick={()=>void refresh()} disabled={loading}>{loading?'Refreshing…':'↻ Refresh snapshot'}</button></div></section>
    {error&&<p className="obs-error" role="status">{error}</p>}
    <section className="obs-metrics" aria-label="Data sources">{layers.map(layer=>{const f=feed(layer),info=feedInfo[layer];return <button className={'obs-metric'+(focus===layer?' selected':'')} key={layer} style={{'--signal':info.color} as CSSProperties} onClick={()=>{setFocus(layer);setSelected(null);if(layer!=='web'&&!enabled.includes(layer))setEnabled(e=>[...e,layer]);}} aria-pressed={focus===layer}><span className="obs-metric-top"><b>{info.title}</b><i/></span><strong>{f.count===null?'—':layer==='web'?compact(f.count):number(f.count)}</strong><small>{f.count===null?(snapshot?'Source unavailable':'Loading…'):f.unit}</small><span className="obs-source">{f.source}</span></button>})}</section>
    <section className="obs-workspace">
      <div className="obs-map-panel"><div className="obs-panel-title"><div><span className="obs-eyebrow">GLOBAL SIGNALS</span><h2>World map</h2></div><span className="obs-map-count">{number(markers.length)} mapped signals</span></div>
        <div className="obs-layers" aria-label="Map layers">{layers.filter(l=>l!=='web').map(l=><button type="button" key={l} aria-pressed={enabled.includes(l)} style={{'--signal':feedInfo[l].color} as CSSProperties} onClick={()=>{setEnabled(prev=>prev.includes(l)?prev.filter(a=>a!==l):[...prev,l]);if(selected?.layer===l)setSelected(null);}}><i/>{feedInfo[l].title}</button>)}</div>
        <WorldMap markers={markers} selected={selected} onSelect={chooseMarker}/>
        <div className="obs-map-footer"><span>Click a signal to inspect it, or select an item in the list.</span><span>Approximate overview · not for navigation</span></div>
        {selected&&<div className="obs-selection" style={{'--signal':feedInfo[selected.layer].color} as CSSProperties}><div><small>{feedInfo[selected.layer].title}</small><h3>{selected.point.label}</h3><p>{selected.point.detail} · {selected.point.lat.toFixed(2)}°, {selected.point.lon.toFixed(2)}°</p><p>{timestamp(selected.point.at||feed(selected.layer).asOf)}</p></div><button onClick={()=>setSelected(null)} aria-label="Clear map selection">×</button></div>}
      </div>
      <aside className="obs-detail" aria-label="Selected data feed" style={{'--signal':feedInfo[focus].color} as CSSProperties}><div className="obs-panel-title"><div><span className="obs-eyebrow">{current.source}</span><h2>{feedInfo[focus].title}</h2></div><i className={'obs-dot '+(current.state==='available'?'on':'')}/></div><p className="obs-note">{current.note}</p><p className="obs-time">{focus==='web'&&current.asOf?'Reporting date: '+current.asOf.slice(0,10)+' UTC':timestamp(current.asOf)}</p>
        {!snapshot?<p className="obs-empty">Waiting for data…</p>:current.state==='unavailable'?<p className="obs-empty">This source is currently unavailable. Try again later or visit the source directly.</p>:<>
          {current.points.length>0&&<div className="obs-events">{current.points.slice(0,focus==='air'?16:40).map(p=><button key={p.id} className={selected?.point.id===p.id?'active':''} onClick={()=>{if(!enabled.includes(focus))setEnabled(e=>[...e,focus]);chooseMarker({layer:focus,point:p});}}><span><strong>{p.label}</strong><small>{p.detail}</small></span><span aria-hidden="true">↗</span></button>)}</div>}
          {current.items.length>0&&<div className="obs-ranking">{current.items.map((item,i)=><div key={item.label}><div className="obs-rank-title"><span>{focus==='web'&&<small>{String(i+1).padStart(2,'0')} </small>}{item.url?<a href={item.url} target="_blank" rel="noreferrer">{item.label} ↗</a>:item.label}</span><strong>{number(item.value)} {item.detail||''}</strong></div>{focus==='web'&&<div className="obs-bar"><i style={{width:Math.min(100,item.value/Math.max(1,current.items[0].value)*100)+'%'}}/></div>}</div>)}</div>}
          {!current.points.length&&!current.items.length&&<p className="obs-empty">No mapped records returned by this source.</p>}
          {focus==='earthquakes'&&current.count!==null&&current.count>current.points.length&&<p className="obs-note">Showing the newest {current.points.length} of {current.count} recorded events.</p>}
        </>}
        <a className="obs-source-link" href={current.url} target="_blank" rel="noreferrer">Source documentation ↗</a>
      </aside>
    </section>
    <section className="obs-how"><div><span className="obs-eyebrow">BEHIND THE BUILD</span><h2>How the signals travel.</h2><p>Independent public REST feeds, normalized server-side, then rendered as one interactive map. No fake live values.</p></div><div className="obs-pipeline"><span>6 public APIs</span><b>→</b><span>Next.js · cached REST</span><b>→</b><span>React · Canvas dashboard</span></div></section>
    <footer className="obs-footer"><span>Data refreshes every 3 minutes while this page is visible; upstream schedules vary.</span><span>Map geometry: <a href="https://github.com/johan/world.geo.json" target="_blank" rel="noreferrer">world.geo.json (public domain)</a> · <a href="https://openskynetwork.github.io/opensky-api/" target="_blank" rel="noreferrer">OpenSky citation &amp; terms</a></span><a href="/">Back to portfolio ↗</a></footer>
  </main>;
}
