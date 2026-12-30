'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {WRITES_MONOGRAM_PATHS,layoutCard,drawCard,canvasBlob,zipImages,shareFilename,sourceLines,selectLineRange,type CardLayout,type CardTheme} from '../lib/writing-cards';

type Props={title:string;body:string;category:string;domain:string;canonical:string};
const themes:{id:CardTheme;label:string}[]=[{id:'paper',label:'Mehfil'},{id:'ink',label:'Midnight'},{id:'acid',label:'Rebel'}];

function saveFile(blob:Blob,name:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);}

export default function WritingReader({title,body,category,domain,canonical}:Props){
 const bodyRef=useRef<HTMLDivElement>(null),canvasRef=useRef<HTMLCanvasElement>(null),studioRef=useRef<HTMLElement>(null);
 const [mode,setMode]=useState<'full'|'selection'>('full'),[selectionMode,setSelectionMode]=useState<'range'|'highlight'>('range'),[highlight,setHighlight]=useState(''),[chosen,setChosen]=useState('');
 const lines=useMemo(()=>sourceLines(body),[body]);const [first,setFirst]=useState(1),[last,setLast]=useState(Math.min(4,lines.length));
 const [shape,setShape]=useState<'single'|'social'>('single'),[theme,setTheme]=useState<CardTheme>('paper'),[format,setFormat]=useState<'png'|'jpg'>('png'),[layout,setLayout]=useState<CardLayout|null>(null),[page,setPage]=useState(0),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[nativeShare,setNativeShare]=useState(false);
 const cardText=mode==='full'?body:selectionMode==='highlight'?chosen:selectLineRange(body,first,last);
 useEffect(()=>{
  setNativeShare(typeof navigator.share==='function');
  const onSelect=()=>{const s=window.getSelection(),root=bodyRef.current;if(!root||!s||s.isCollapsed||!s.anchorNode||!s.focusNode||!root.contains(s.anchorNode)||!root.contains(s.focusNode))return;const text=s.toString().trim();if(text)setHighlight(text);};
  document.addEventListener('selectionchange',onSelect);return()=>document.removeEventListener('selectionchange',onSelect);
 },[]);
 useEffect(()=>{
  let live=true;setLayout(null);setPage(0);if(!cardText.trim())return;
  async function prepare(){
   try{
    // Font loads are independent of image export; fall back to installed fonts if a remote font is blocked.
    if(document.fonts)await Promise.race([Promise.allSettled([
     document.fonts.load("700 65px 'Space Grotesk'",title),
     document.fonts.load("italic 600 44px 'Fraunces'",'writes.'),
     document.fonts.load("500 43px 'Fraunces'",cardText.slice(0,120)),
     document.fonts.load("500 43px 'Noto Serif Devanagari'","लफ़्ज़ हिंदी"),
     document.fonts.load("500 20px 'DM Mono'",domain),
    ]),new Promise(resolve=>window.setTimeout(resolve,2500))]);
    if(!live)return;const ctx=document.createElement('canvas').getContext('2d');
    if(!ctx)throw Error('Image creation is unavailable in this browser.');
    setLayout(layoutCard(ctx,{title,body:cardText,category,domain,selected:mode==='selection'},shape==='single'));
   }catch(e){if(live)setStatus(e instanceof Error?e.message:'Unable to prepare the share image.');}
  }
  void prepare();return()=>{live=false;};
 },[title,cardText,category,domain,mode,shape]);
 useEffect(()=>{if(layout&&canvasRef.current)drawCard(canvasRef.current,layout,theme,page);},[layout,theme,page]);
 function useHighlight(){
  if(!highlight)return;setChosen(highlight);setMode('selection');setSelectionMode('highlight');window.getSelection()?.removeAllRanges();studioRef.current?.scrollIntoView({behavior:'smooth',block:'nearest'});
 }
 function startShare(){studioRef.current?.scrollIntoView({behavior:'smooth',block:'start'});}
 async function download(all=false){
  if(!layout||busy)return;setBusy(true);setStatus(all?'Preparing all image pages…':'Preparing image…');
  try{
   if(all&&layout.pages.length>1){
    const canvas=document.createElement('canvas'),entries:{name:string;blob:Blob}[]=[];
    for(let i=0;i<layout.pages.length;i++){
     drawCard(canvas,layout,theme,i);entries.push({name:shareFilename(title,i,format,true),blob:await canvasBlob(canvas,format)});
     if(i%5===0)setStatus('Preparing page '+(i+1)+' of '+layout.pages.length+'…');
    }
    saveFile(await zipImages(entries),shareFilename(title,0,format).replace(/\.[^.]+$/,'.zip'));setStatus('All pages downloaded as a ZIP.');
   }else{
    const canvas=document.createElement('canvas');drawCard(canvas,layout,theme,page);saveFile(await canvasBlob(canvas,format),shareFilename(title,page,format,layout.pages.length>1));setStatus('Image downloaded.');
   }
  }catch(e){setStatus(e instanceof Error?e.message:'Could not download the image.');}finally{setBusy(false);}
 }
 async function share(){
  if(!layout||busy)return;
  try{const canvas=canvasRef.current;if(!canvas)return;const blob=await canvasBlob(canvas,format),file=new File([blob],shareFilename(title,page,format,layout.pages.length>1),{type:blob.type});
   if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title});setStatus('Image shared.');}
   else{saveFile(blob,file.name);setStatus('Image saved. You can attach it to a message or post.');}
  }catch(e){if(!(e instanceof Error&&e.name==='AbortError'))setStatus('Direct sharing is unavailable. Use Download instead.');}
 }
 async function copyLink(){try{await navigator.clipboard.writeText(canonical);setStatus('Writing link copied.');}catch{setStatus('Use the address bar to copy this page link.');}}
 return <div className="archive-reader"><div className="archive-reader-text"><div className="archive-reading-toolbar"><span>THE ORIGINAL PIECE</span><button type="button" onClick={startShare}>Make a share card ↗</button></div>
  <div className="archive-article-body" ref={bodyRef} dir="auto">{body}</div>
  {highlight&&<button className="archive-highlight-action" type="button" onClick={useHighlight}>Share highlighted text ↗</button>}
  </div>
  <aside className="archive-share-studio" ref={studioRef} id="archive-share" aria-label="Share writing as an image">
   <div className="archive-share-heading"><svg className="archive-share-signature" width="38" height="38" viewBox="0 0 80 80" aria-hidden="true">{WRITES_MONOGRAM_PATHS.map((path,i)=><path d={path} key={i} fill="currentColor"/>)}</svg><div><h2>Make it a quote.</h2><p>Share an original writing as an image.</p></div></div>
   <div className="archive-share-tabs" role="group" aria-label="Text to share"><button type="button" aria-pressed={mode==='full'} onClick={()=>setMode('full')}>Entire piece</button><button type="button" aria-pressed={mode==='selection'} onClick={()=>setMode('selection')}>Selected lines</button></div>
   {mode==='selection'&&<div className="archive-range"><p>Highlight text in the poem, or choose a line range.</p>{highlight&&<button className="archive-highlight-option" type="button" aria-pressed={selectionMode==='highlight'} onClick={useHighlight}>Use highlighted text</button>}
    <div className="archive-line-inputs"><label>From line<input type="number" min={1} max={lines.length} value={first} onChange={e=>{const n=Math.max(1,Math.min(lines.length,Number(e.target.value)||1));setFirst(n);setLast(v=>Math.max(v,n));setSelectionMode('range');}}/></label><label>To line<input type="number" min={first} max={lines.length} value={last} onChange={e=>{setLast(Math.max(first,Math.min(lines.length,Number(e.target.value)||first)));setSelectionMode('range');}}/></label></div>
    <p className="archive-range-preview">{cardText||'Choose a line with text.'}</p>
   </div>}
   <div className="archive-card-shape" role="group" aria-label="Image layout"><button type="button" aria-pressed={shape==='single'} onClick={()=>setShape('single')}>Fit whole text</button><button type="button" aria-pressed={shape==='social'} onClick={()=>setShape('social')}>4:5 cards</button></div><div className="archive-share-themes" role="group" aria-label="Card style">{themes.map(t=><button type="button" className={'archive-theme-'+t.id} key={t.id} aria-pressed={theme===t.id} onClick={()=>setTheme(t.id)}><i aria-hidden="true"/>{t.label}</button>)}</div>
   <div className="archive-share-canvas">{!layout&&<div className="archive-canvas-placeholder">{cardText.trim()?'Preparing preview…':'Choose text to preview.'}</div>}<canvas ref={canvasRef} width={1080} height={1350} hidden={!layout} aria-label="Preview of the downloadable writing card"/></div>
   {layout&&<div className="archive-image-size">1080 × {layout.height} px{layout.pages.length>1?' · '+layout.pages.length+' images':''}</div>}{layout&&layout.pages.length>1&&<div className="archive-share-pages"><button type="button" disabled={page===0} onClick={()=>setPage(p=>p-1)} aria-label="Previous page">←</button><span>Page {page+1} of {layout.pages.length}</span><button type="button" disabled={page>=layout.pages.length-1} onClick={()=>setPage(p=>p+1)} aria-label="Next page">→</button></div>}
   <div className="archive-format"><span>Image format</span><div role="group" aria-label="Image format"><button type="button" aria-pressed={format==='png'} onClick={()=>setFormat('png')}>PNG</button><button type="button" aria-pressed={format==='jpg'} onClick={()=>setFormat('jpg')}>JPG</button></div></div>
   <button type="button" className="archive-download" disabled={!layout||busy} onClick={()=>void download(false)}>↓ Download {format.toUpperCase()}{layout&&layout.pages.length>1?' page':''}</button>
   {layout&&layout.pages.length>1&&<button type="button" className="archive-secondary-download" disabled={busy} onClick={()=>void download(true)}>Download all {layout.pages.length} images (ZIP)</button>}
   <div className="archive-share-links">{nativeShare&&<button type="button" disabled={!layout} onClick={()=>void share()}>Share image ↗</button>}<button type="button" onClick={()=>void copyLink()}>Copy page link</button></div>
   {status&&<p role="status" className="archive-share-status">{status}</p>}
  </aside>
 </div>;
}
