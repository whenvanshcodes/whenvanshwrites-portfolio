'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {entryPath,description} from '../lib/archive-seo';
type Writing={id:string;title:string;category:string;excerpt:string;body:string;published:1|0|boolean};
type Series={id:string;title:string;description:string;photos:{id:string;url:string;caption:string}[]};
type Draft=Omit<Writing,'id'|'published'>;
type UploadPhoto={id:string;file:File;url:string;caption:string};
const blank:Draft={title:'',category:'Poem',excerpt:'',body:''};
const categories=['Poem','Story','Essay','Field note'];
const FILE_BUDGET=3_750_000;

async function request<T>(path:string,options?:RequestInit):Promise<T>{
 const response=await fetch(path,{...options,signal:AbortSignal.timeout(70000)}).catch(()=>{throw Error('Connection interrupted. Your unsaved content is still here. Please try again.');});
 let result:T&{error?:string};
 try{result=await response.json() as T&{error?:string};}catch{throw Error(response.status===413?'The upload is too large. Try fewer photos.':'The server did not return a valid response. Please try again.');}
 if(!response.ok)throw Error(result.error||'Could not complete this action.');
 return result;
}
const json=(method:string,value:unknown)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});

async function compactPhoto(file:File,maxBytes:number):Promise<File>{
 // Keep sufficiently small originals (including animated GIFs) unchanged.
 if(file.size<=maxBytes&&['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))return file;
 if(file.type==='image/gif')throw Error('An animated GIF is too large. Use a smaller GIF or static photo.');
 let bitmap:ImageBitmap;
 try{bitmap=await createImageBitmap(file);}catch{throw Error('Could not read '+file.name+'. Choose a JPG, PNG or WebP photo.');}
 try{
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Photo conversion is not available on this browser.');
 let factor=Math.min(1,2000/Math.max(bitmap.width,bitmap.height));
 for(let attempt=0;attempt<8;attempt++){
  canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [.86,.72,.58,.45]){
   const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',quality));
   if(blob&&blob.size<=maxBytes)return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.'+(blob.type==='image/webp'?'webp':'png'),{type:blob.type});
  }
  factor*=.77;
 }
 throw Error('Could not compress '+file.name+' enough. Please use a smaller photo.');
 }finally{bitmap.close();}
}

export default function ArchiveStudio({mode,active}:{mode:'writing'|'photos';active:boolean}){
 const [writings,setWritings]=useState<Writing[]>([]),[series,setSeries]=useState<Series[]>([]);
 const [listStatus,setListStatus]=useState(''),[loading,setLoading]=useState(false),[loaded,setLoaded]=useState<{writing:boolean;photos:boolean}>({writing:false,photos:false});
 const [draft,setDraft]=useState<Draft>(blank),[editing,setEditing]=useState<Writing|null>(null),[preview,setPreview]=useState(false),[query,setQuery]=useState(''),[filter,setFilter]=useState('all');
 const [title,setTitle]=useState(''),[intro,setIntro]=useState(''),[photos,setPhotos]=useState<UploadPhoto[]>([]),[publishedLink,setPublishedLink]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const photoRef=useRef<UploadPhoto[]>([]),fileInput=useRef<HTMLInputElement>(null);
 useEffect(()=>{photoRef.current=photos;},[photos]);
 useEffect(()=>()=>{photoRef.current.forEach(p=>URL.revokeObjectURL(p.url));},[]);
 const load=useCallback(async(kind:'writing'|'photos')=>{
 setLoading(true);setListStatus('');
 try{
 if(kind==='writing'){const result=await request<{writings:Writing[]}>('/api/writings?manage=1');setWritings(result.writings);}
 else{const result=await request<{series:Series[]}>('/api/series?manage=1');setSeries(result.series);}
 setLoaded(p=>({...p,[kind]:true}));
 }catch(err){setListStatus(err instanceof Error?err.message:'Collection unavailable.');setLoaded(p=>({...p,[kind]:false}));}
 finally{setLoading(false);}
 },[]);
 useEffect(()=>{if(active)void load(mode);setStatus('');setPublishedLink('');},[active,mode,load]);
 function update<K extends keyof Draft>(key:K,value:Draft[K]){setDraft(d=>({...d,[key]:value}));}
 function choose(w:Writing){setEditing(w);setDraft({title:w.title,category:w.category,excerpt:w.excerpt||'',body:w.body});setPreview(false);setStatus('');setPublishedLink('');}
 function reset(){setEditing(null);setDraft(blank);setPreview(false);setStatus('');setPublishedLink('');}
 async function saveWriting(published:boolean){
 if(busy||!draft.title.trim()||!draft.body.trim()){setStatus('Add a title and the full writing first.');return;}
 setBusy(true);setStatus(published?'Publishing…':'Saving draft…');setPublishedLink('');
 const previous=editing;
 try{
 const result=await request<{id:string}>('/api/writings',json(previous?'PATCH':'POST',{...draft,id:previous?.id,published}));
 const w:Writing={...draft,id:result.id,published:published?1:0};setEditing(w);
 setWritings(rows=>[w,...rows.filter(r=>r.id!==w.id)]);
 setStatus(published?'Published. Your public page and sitemap are updated automatically.':'Draft saved. It is not publicly visible.');
 if(published)setPublishedLink(entryPath('writing',w));
 await load('writing');
 }catch(e){setStatus(e instanceof Error?e.message:'Could not save. Your writing has been kept here.');}
 finally{setBusy(false);}
 }
 function addFiles(files:FileList|null){
 if(!files)return;
 const chosen=Array.from(files);if(chosen.some(f=>!f.type.startsWith('image/'))){setStatus('Choose image files only.');return;}
 if(photos.length+chosen.length>12){setStatus('Choose a maximum of 12 photos per series.');return;}
 setPhotos(prev=>[...prev,...chosen.map(file=>({id:crypto.randomUUID(),file,url:URL.createObjectURL(file),caption:''}))]);setStatus('');
 if(fileInput.current)fileInput.current.value='';
 }
 function removePhoto(id:string){const found=photos.find(p=>p.id===id);if(found)URL.revokeObjectURL(found.url);setPhotos(p=>p.filter(x=>x.id!==id));}
 function reorder(index:number,dir:number){setPhotos(old=>{const next=[...old],target=index+dir;if(target<0||target>=next.length)return old;[next[index],next[target]]=[next[target],next[index]];return next;});}
 async function publishPhotos(e:FormEvent<HTMLFormElement>){
 e.preventDefault();if(busy)return;if(!title.trim()||!photos.length){setStatus('Add a title and at least one photo.');return;}
 setBusy(true);setStatus('Preparing images for the web…');setPublishedLink('');
 try{
 const data=new FormData();data.set('title',title);data.set('description',intro);
 const maxBytes=Math.floor(FILE_BUDGET/photos.length);
 for(let i=0;i<photos.length;i++){setStatus('Preparing photo '+(i+1)+' of '+photos.length+'…');const file=await compactPhoto(photos[i].file,maxBytes);data.append('photos',file,file.name);data.append('caption_'+i,photos[i].caption);}
 setStatus('Publishing your photo series…');const result=await request<{id:string}>('/api/series',{method:'POST',body:data});
 setPublishedLink(entryPath('photography',{id:result.id,title}));setStatus('Published. Your public gallery and photo sitemap are updated automatically.');
 photos.forEach(p=>URL.revokeObjectURL(p.url));setPhotos([]);setTitle('');setIntro('');await load('photos');
 }catch(err){setStatus(err instanceof Error?err.message:'Could not publish your photos. Your selection is still here.');}finally{setBusy(false);}
 }
 const visible=writings.filter(w=>(filter==='all'||(filter==='published'?!!w.published:!w.published))&&[w.title,w.category,w.excerpt].join(' ').toLowerCase().includes(query.toLowerCase()));
 return <div className="archive-admin" aria-busy={busy}>
 <div className="archive-admin-head"><div><span className="archive-admin-kicker">WHENVANSHWRITES / PUBLISHING STUDIO</span><h2>{mode==='writing'?'Writing desk':'Photo series'}</h2><p>{mode==='writing'?'Write, preview, save drafts and publish directly to your public archive.':'Arrange your photographs, add captions and publish a visual story.'}</p></div><a href={mode==='writing'?'/writing':'/photography'} target="_blank" rel="noreferrer">Open public page ↗</a></div>
 {listStatus&&<div className="archive-admin-alert" role="alert">{listStatus} <button type="button" disabled={loading||busy} onClick={()=>void load(mode)}>Retry</button></div>}
 <div className="archive-admin-workspace">
 <aside className="archive-admin-list"><div className="archive-admin-list-head"><h3>{mode==='writing'?'Your writing':'Published series'}</h3><button type="button" disabled={busy||loading} onClick={()=>void load(mode)}>↻</button></div>
 {mode==='writing'?<><button type="button" className="admin-primary" disabled={busy} onClick={reset}>+ New writing</button><input aria-label="Search writings" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search titles…"/><select aria-label="Publication status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All writing</option><option value="published">Published</option><option value="draft">Drafts</option></select>
 {visible.map(w=><button type="button" className={'archive-admin-entry'+(editing?.id===w.id?' chosen':'')} key={w.id} disabled={busy} onClick={()=>choose(w)}><strong>{w.title}</strong><small>{w.category} · {w.published?'Published':'Draft'}</small></button>)}
 {loaded.writing&&!visible.length&&<p>No matching pieces.</p>}</>:<>
 {series.map(s=><a className="archive-admin-series" href={entryPath('photography',s)} key={s.id} target="_blank" rel="noreferrer">{s.photos[0]&&<img src={s.photos[0].url} alt="" loading="lazy"/>}<div><strong>{s.title}</strong><small>{s.photos.length} photos · Published ↗</small></div></a>)}
 {loaded.photos&&!series.length&&<p>No photo series yet.</p>}</>}
 {loading&&<p role="status">Loading collection…</p>}
 </aside>
 <div className="archive-admin-editor">
 {mode==='writing'?<><div className="archive-admin-toolbar"><div><small>{editing?(editing.published?'PUBLISHED':'DRAFT'):'NEW WRITING'}</small><h3>{editing?'Edit piece':'Compose a piece'}</h3></div><button type="button" onClick={()=>setPreview(v=>!v)}>{preview?'Back to editor':'Preview'}</button></div>
 {preview?<article className="archive-admin-preview"><small>{draft.category} · Vansh Bhati</small><h2>{draft.title||'Untitled'}</h2>{draft.excerpt&&<p><em>{draft.excerpt}</em></p>}<div>{draft.body||'Your writing will appear here.'}</div><p className="archive-admin-seo">Search description: {description(draft.excerpt||draft.body,'Writing by Vansh Bhati.')}</p></article>:<form onSubmit={e=>e.preventDefault()}><fieldset disabled={busy}><label>Title<input value={draft.title} onChange={e=>update('title',e.target.value)} maxLength={150} required placeholder="Name your piece"/></label><label>Category<select value={draft.category} onChange={e=>update('category',e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Short excerpt <small>Optional · used in search previews</small><textarea value={draft.excerpt} rows={3} maxLength={400} onChange={e=>update('excerpt',e.target.value)}/></label><label>Writing<textarea value={draft.body} rows={16} maxLength={30000} onChange={e=>update('body',e.target.value)} required placeholder="Start writing…"/></label><span className="archive-admin-length">{draft.body.trim()?draft.body.trim().split(/\s+/).length:0} words · {draft.body.length.toLocaleString()} / 30,000 characters</span></fieldset></form>}
 <div className="archive-admin-actions"><button type="button" disabled={busy||!draft.title.trim()||!draft.body.trim()} onClick={()=>void saveWriting(false)}>{editing?.published?'Unpublish & save draft':'Save draft'}</button><button type="button" className="admin-primary" disabled={busy||!draft.title.trim()||!draft.body.trim()} onClick={()=>void saveWriting(true)}>{editing?.published?'Update published piece':'Publish writing'}</button>{editing?.published&&<a href={entryPath('writing',editing)} target="_blank" rel="noreferrer">View published piece ↗</a>}</div>
 </>:<form onSubmit={publishPhotos}><fieldset disabled={busy}><h3>New photo series</h3><label>Series title<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} required placeholder="Name your visual story"/></label><label>Description<textarea value={intro} onChange={e=>setIntro(e.target.value)} maxLength={1600} rows={4} placeholder="Tell readers about the series"/></label><label className="archive-admin-drop">Add photographs<input ref={fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>addFiles(e.target.files)}/><span>{photos.length} / 12 selected · Images are optimized on your device before upload.</span></label>
 <div className="archive-admin-photos">{photos.map((p,i)=><div className="archive-admin-photo" key={p.id}><img src={p.url} alt={p.caption||'Selected photo '+(i+1)}/><div><strong>{i===0?'Cover photo':'Photo '+(i+1)}</strong><label>Caption<input value={p.caption} maxLength={300} placeholder="Describe this image" onChange={e=>setPhotos(old=>old.map(item=>item.id===p.id?{...item,caption:e.target.value}:item))}/></label><div className="archive-admin-reorder"><button type="button" disabled={i===0} onClick={()=>reorder(i,-1)} aria-label={'Move photo '+(i+1)+' earlier'}>↑</button><button type="button" disabled={i===photos.length-1} onClick={()=>reorder(i,1)} aria-label={'Move photo '+(i+1)+' later'}>↓</button><button type="button" onClick={()=>removePhoto(p.id)}>Remove</button></div></div></div>)}</div>
 <p className="admin-hint">Publishing makes these photos and captions public, including in Google Image search when crawled. The first photo becomes the cover.</p><button className="admin-primary" disabled={busy||!title.trim()||photos.length===0}>Publish photo series</button></fieldset></form>}
 {status&&<p className="archive-admin-result" role="status" aria-live="polite">{status}</p>}{publishedLink&&<a className="archive-admin-link" href={publishedLink} target="_blank" rel="noreferrer">Open the new public page ↗</a>}
 </div></div></div>;
}
