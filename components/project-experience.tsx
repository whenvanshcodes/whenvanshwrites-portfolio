'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';

export type ToolDetail={name:string;did:string;why:string};
export type FlowStage={title:string;technology:string;description:string;handoff?:string};
export type BuildDetails={architecture:string;tools:ToolDetail[];flow:FlowStage[];decisions:string[];status:string;kind:string;basis?:string};
type VisualProject={id:string;title:string;tag:string};
type Cover={title:[string,string];context:string;field:string;paper:string;ink:string;accent:string;motif:string};
const covers:Record<string,Cover>={
 offscript:{title:['off','script.'],context:'SOCIAL EXPERIENCE / AHMEDABAD',field:'#48235F',paper:'#D8F36A',ink:'#191919',accent:'#D8F36A',motif:'social'},
 signal:{title:['signal to','saturday.'],context:'VENUE OPERATIONS / CRM',field:'#F2A8D5',paper:'#D8F36A',ink:'#191919',accent:'#405CFF',motif:'ticket'},
 wvl:{title:['when vansh','listens.'],context:'MUSIC / SOUND ATLAS',field:'#405CFF',paper:'#191919',ink:'#F7F4EB',accent:'#D8F36A',motif:'record'},
 operations:{title:['work','flows.'],context:'SYSTEMS / AUTOMATION',field:'#D8F36A',paper:'#E8EDFF',ink:'#191919',accent:'#405CFF',motif:'nodes'},
 growth:{title:['growth','signals.'],context:'MARKET / PRODUCT STRATEGY',field:'#405CFF',paper:'#F2A8D5',ink:'#191919',accent:'#FF7048',motif:'growth'},
 billing:{title:['billing','in flow.'],context:'FINANCE / SYSTEMS',field:'#FF7048',paper:'#F7F4EB',ink:'#191919',accent:'#405CFF',motif:'ledger'},
 city:{title:['city','buddy.'],context:'DISCOVERY / CIVIC TECH',field:'#405CFF',paper:'#E8EDFF',ink:'#191919',accent:'#405CFF',motif:'map'},
 tickets:{title:['quick','tickets.'],context:'BOOKING / CHECKOUT',field:'#F2A8D5',paper:'#FF7048',ink:'#191919',accent:'#191919',motif:'seats'},
 churn:{title:['churn','decoded.'],context:'RETENTION / PREDICTION',field:'#405CFF',paper:'#D8F36A',ink:'#191919',accent:'#405CFF',motif:'chart'},
 fraud:{title:['fraud','signals.'],context:'RISK / CLASSIFICATION',field:'#FF7048',paper:'#191919',ink:'#F7F4EB',accent:'#FF7048',motif:'scan'},
 currency:{title:['real or','fake?'],context:'VISION / AUTHENTICITY',field:'#D8F36A',paper:'#F2A8D5',ink:'#191919',accent:'#405CFF',motif:'note'},
 business:{title:['operating','insight.'],context:'BUSINESS / PERFORMANCE',field:'#F2A8D5',paper:'#E8EDFF',ink:'#191919',accent:'#405CFF',motif:'bars'}
};
export function ProjectVisual({project}:{project:VisualProject}){
 if(project.id==='gali')return <div className="cinema-gali-art"><img src="/gali-assets/launch-cover.webp" alt="Original illustrated GALI cover: an orange car and Rajwada at sunset" width={1672} height={941} loading="lazy" decoding="async"/><div className="cinema-game-inset"><img src="/gali-assets/landing-sarafa.webp" alt="Actual game capture: Sarafa Bazaar at night" width={1100} height={660} loading="lazy" decoding="async"/><span>Actual gameplay</span></div><div className="cinema-gali-mark" aria-hidden="true">GALI<span>✳</span></div><span className="cinema-art-credit">Illustrated cover</span></div>;
 const art=covers[project.id];
 if(art)return <div className={'studio-project-cover '+(project.id==='offscript'?'studio-cover-offscript':'studio-cover-'+project.id)} style={{'--cover-accent':art.accent,'--cover-field':art.field} as CSSProperties} role="img" aria-label={project.title+' — original conceptual artwork'}><img className="studio-cover-image" src={'/project-art/'+project.id+'.webp'} alt="" width={553} height={466} loading="lazy" decoding="async"/><div className="studio-cover-gradient" aria-hidden="true"/><span className="studio-cover-context">{art.context}</span><strong className="studio-cover-type">{art.title.map((line,i)=><span key={i}>{line}</span>)}</strong><span className="studio-cover-credit">Concept artwork</span></div>;
 const c=covers[project.id]||{title:[project.title,''],context:project.tag,field:'#99948a',paper:'#e5e1d7',ink:'#24231f',accent:'#8c6c46',motif:'nodes'};
 return <div className={'cinema-project-art art-'+c.motif} style={{'--art-field':c.field,'--art-paper':c.paper,'--art-ink':c.ink,'--art-accent':c.accent} as CSSProperties} role="img" aria-label={project.title+' — original project artwork'}>
   <div className="cinema-art-poster"><span className="cinema-art-context">{c.context}</span><div className="cinema-art-graphic" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i}/>)}</div><strong className="cinema-art-title">{c.title.map((line,i)=><span key={i}>{line}</span>)}</strong><span className="cinema-art-foot">{project.title}</span></div><span className="cinema-art-credit">Project artwork</span>
 </div>;
}
export function TechChips({tools,onSelect,label='Technology',className='',selected}:{tools:string[];onSelect:(tool:string)=>void;label?:string;className?:string;selected?:string|null}){
 return <div className={'cinema-tech-chips '+className} role="group" aria-label={label}>{tools.map(name=><button type="button" key={name} onClick={()=>onSelect(name)} aria-pressed={selected!==undefined?selected===name:undefined} aria-label={'How I used '+name}>{name}<span aria-hidden="true">{selected===name?'−':'+'}</span></button>)}</div>;
}
export function ProjectTechPreview({tools,build,label}:{tools:string[];build?:BuildDetails;label:string}){
 const [selected,setSelected]=useState<string|null>(null);
 const names=Array.from(new Set([...tools.slice(0,3),...['Git','REST APIs','Postman'].filter(t=>tools.includes(t))]));
 const detail=build?.tools.find(t=>t.name===selected);
 return <div className="playground-card-tech"><TechChips tools={names} onSelect={name=>setSelected(previous=>previous===name?null:name)} label={label} selected={selected}/>{selected&&<div className="playground-inline-tool" role="status"><strong>{selected}</strong><p>{detail?.did||'This technology is included in the project stack. More implementation notes are not yet published.'}</p>{detail?.why&&<small>{detail.why}</small>}</div>}</div>;
}
export function TechnicalBuild({build,initialTool}:{build:BuildDetails;initialTool?:string|null}){
 const [selected,setSelected]=useState(initialTool&&build.tools.some(t=>t.name===initialTool)?initialTool:build.tools[0]?.name);
 const tool=build.tools.find(t=>t.name===selected)||build.tools[0];
 useEffect(()=>{if(initialTool&&build.tools.some(t=>t.name===initialTool)){setSelected(initialTool);}},[initialTool,build]);
 return <section className="cinema-build" aria-label="Technical case study">
   <h3>How I built it</h3><p>{build.architecture}</p>
   <section className="cinema-tool-explorer" aria-label="Technology explorer">
    <h4>Explore the technology</h4><p className="cinema-tech-instruction">Select a tool to see my contribution.</p>
    <div className="cinema-tech-chips cinema-explorer-chips" role="group" aria-label="Project technologies">{build.tools.map(t=><button type="button" key={t.name} aria-pressed={tool?.name===t.name} onClick={()=>setSelected(t.name)}>{t.name}<span aria-hidden="true">{tool?.name===t.name?'−':'+'}</span></button>)}</div>
    {tool&&<div className="cinema-tech-detail" aria-live="polite"><div className="cinema-tech-detail-title"><span>Technology</span><h5>{tool.name}</h5></div><div><h6>What I did</h6><p>{tool.did||tool.why}</p></div><div><h6>Why I used it</h6><p>{tool.why}</p></div></div>}
   </section>
   <ArchitectureFlow stages={build.flow} kind={build.kind||'Project workflow'}/>
   <h4>Design and engineering decisions</h4><ul>{build.decisions.map(d=><li key={d}>{d}</li>)}</ul>
   <div className="cinema-build-status"><strong>Current state</strong><p>{build.status}</p>{build.basis&&<small>{build.basis}</small>}</div>
 </section>;
}
function ArchitectureFlow({stages,kind}:{stages:FlowStage[];kind:string}){
 const [selected,setSelected]=useState(0),[run,setRun]=useState(0),[running,setRunning]=useState(false),[paused,setPaused]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=root.current;if(!el||typeof IntersectionObserver==='undefined')return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){if(!matchMedia('(prefers-reduced-motion: reduce)').matches){setRun(n=>n+1);}observer.disconnect();}},{threshold:.35});observer.observe(el);return()=>observer.disconnect();},[]);
 // Keep a single mounted diagram: restart its CSS animation, not the DOM tree.
 useEffect(()=>{if(!run||matchMedia('(prefers-reduced-motion: reduce)').matches)return;setRunning(false);setPaused(false);let second=0;const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>setRunning(true));});return()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);};},[run]);
 useEffect(()=>{if(!running||paused)return;const timer=window.setTimeout(()=>setRunning(false),stages.length*1050+900);return()=>window.clearTimeout(timer);},[run,running,paused,stages.length]);
 const current=stages[selected]||stages[0];
 function replay(){setRun(n=>n+1);}
 return <section className="cinema-architecture" aria-label={kind}><div className="cinema-flow-heading"><div><p className="cinema-flow-kind">{kind}</p><h4>How it works</h4></div><div className="cinema-flow-controls"><button type="button" onClick={replay}>Replay flow <span aria-hidden="true">↻</span></button>{running&&<button type="button" onClick={()=>setPaused(p=>!p)}>{paused?'Resume':'Pause'}</button>}</div></div>
 <p className="cinema-tech-instruction">Follow information from one stage to the next. Select a stage to see what happens there.</p>
 <div ref={root} className="cinema-flow-frame">
  <ol className={'cinema-flow-track'+(running?' is-running':'')+(paused?' is-paused':'')} style={{'--flow-count':stages.length} as CSSProperties}>
    {stages.map((stage,i)=><li key={stage.title} style={{'--flow-delay':(i*1050)+'ms'} as CSSProperties}><button type="button" aria-pressed={selected===i} onClick={()=>setSelected(i)} onAnimationEnd={e=>{if(i===stages.length-1&&e.animationName==='cinema-node-pulse')setRunning(false);}} className="cinema-flow-node"><span className="cinema-flow-layer">{stage.title}</span><strong>{stage.technology||stage.title}</strong></button>{i<stages.length-1&&<div className="cinema-flow-connector" aria-hidden="true"><i/><span>›</span></div>}</li>)}
  </ol>
  {current&&<div aria-live="polite" className="cinema-flow-detail"><div><span>{kind}</span><strong>{current.title}</strong></div><p>{current.description}</p>{current.handoff&&<p className="cinema-flow-handoff"><span aria-hidden="true">→</span> Next: <strong>{current.handoff}</strong></p>}</div>}
 </div>
 </section>;
}
const aliases:Record<string,string[]>={'javascript':['html / css / js','node.js'],'html':['html / css / js'],'css':['html / css / js','tailwind css'],'sql':['postgresql','mysql'],'product thinking':['product management'],'workflow automation':['automation','workflow design'],'business analysis':['business analysis','workflow design'],'data analysis':['data analysis'],'cnn':['mobilenetv2 / cnn']};
export function matchesTool(query:string,name:string){const q=query.toLowerCase().trim(),n=name.toLowerCase().trim();return q===n||n.split(' / ').includes(q)||n.split(' & ').includes(q)||(aliases[q]||[]).includes(n);}
