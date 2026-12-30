import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArchiveShell } from '../../../components/archive-shell';
import {ArchiveLinkShare} from '../../../components/archive-link-share';
import { getPhotoSeries } from '../../../lib/public-archive';
import { absolute, entryPath, entrySlug, findEntry, description, displayDate, dateISO, safeJsonLd } from '../../../lib/archive-seo';
export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>};
async function resolve({params}:Props){const {slug}=await params;const s=findEntry(await getPhotoSeries(),slug);if(!s)notFound();return {s,slug};}
export async function generateMetadata(props:Props):Promise<Metadata>{
  const {s}=await resolve(props),title=s.title+' | Photography by Vansh Bhati',desc=description(s.description,'A photographic series by Vansh Bhati.'),url=absolute(entryPath('photography',s)),images=s.photos.slice(0,3).map(p=>({url:absolute(p.url),alt:p.caption||s.title}));
  return {title,description:desc,alternates:{canonical:url},robots:{index:true,follow:true},openGraph:{title,description:desc,url,type:'website',images},twitter:{card:'summary_large_image',title,description:desc,images:images.map(p=>p.url)}};
}
export default async function PhotoDetail(props:Props){
  const {s,slug}=await resolve(props);const path=entryPath('photography',s);if(slug!==entrySlug(s))permanentRedirect(path);
  return <ArchiveShell active="photography"><article className="archive-article archive-photo-detail"><a className="archive-back" href="/photography">← All photo series</a><header className="archive-detail-hero"><div className="archive-detail-top"><span>{s.photos.length} photographs</span><time dateTime={dateISO(s.created_at)}>{displayDate(s.created_at)}</time></div><h1>{s.title}</h1><span className="archive-detail-author">PHOTOGRAPHY BY VANSH BHATI</span></header><ArchiveLinkShare title={s.title} url={absolute(path)}/>
  {s.description&&<p className="archive-deck" style={{whiteSpace:'pre-wrap'}}>{s.description}</p>}
  <div className="archive-photos">{s.photos.map((p,i)=><figure key={p.id}><div className="archive-frame-head"><span>FRAME {String(i+1).padStart(2,'0')}</span><a href={p.url} target="_blank" rel="noreferrer">View full image ↗</a></div><a href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt={p.caption||s.title+' — photograph '+(i+1)+' by Vansh Bhati'} loading={i===0?'eager':'lazy'}/></a><figcaption><span>{p.caption||s.title}</span><span>© VANSH BHATI</span></figcaption></figure>)}</div>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd({'@context':'https://schema.org','@type':'ImageGallery',name:s.title,description:s.description,url:absolute(path),datePublished:dateISO(s.created_at),creator:{'@type':'Person',name:'Vansh Bhati'},associatedMedia:s.photos.map(p=>({'@type':'ImageObject',contentUrl:absolute(p.url),caption:p.caption||s.title,creator:{'@type':'Person',name:'Vansh Bhati'}}))})}}/>
  <div className="archive-byline"><img src="/vansh-portrait.webp" alt="Vansh Bhati" loading="lazy"/><div><strong>Vansh Bhati</strong><div>More from <a href="/photography">the photo archive</a>.</div></div></div></article></ArchiveShell>;
}
