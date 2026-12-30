import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArchiveShell } from '../../../components/archive-shell';
import WritingReader from '../../../components/writing-reader';
import { getWritings } from '../../../lib/public-archive';
import { absolute, siteOrigin, entryPath, entrySlug, findEntry, description, displayDate, dateISO, safeJsonLd } from '../../../lib/archive-seo';
export const dynamic = 'force-dynamic';
type Props={params:Promise<{slug:string}>};
async function resolve({params}:Props){const {slug}=await params;const w=findEntry(await getWritings(),slug);if(!w)notFound();return {w,slug};}
export async function generateMetadata(props:Props):Promise<Metadata>{
  const {w}=await resolve(props);const title=w.title+' | Vansh Bhati',desc=description(w.excerpt||w.body,'Writing by Vansh Bhati.'),url=absolute(entryPath('writing',w));
  return {title,description:desc,alternates:{canonical:url},robots:{index:true,follow:true},openGraph:{title,description:desc,url,type:'article',publishedTime:dateISO(w.created_at),modifiedTime:dateISO(w.updated_at),authors:['Vansh Bhati']},twitter:{card:'summary',title,description:desc}};
}
export default async function WritingDetail(props:Props){
  const {w,slug}=await resolve(props);const path=entryPath('writing',w);if(slug!==entrySlug(w))permanentRedirect(path);
  return <ArchiveShell active="writing"><article className="archive-article archive-writing-detail" lang={/[\u0900-\u097f]/.test(w.body)?'hi':'en'}>
    <a href="/writing" className="archive-back">← All writing</a><header className="archive-detail-hero"><div className="archive-detail-top"><span>{w.category}</span><time dateTime={dateISO(w.created_at)}>{displayDate(w.created_at)}</time></div><h1>{w.title}</h1><span className="archive-detail-author">BY VANSH BHATI / WHENVANSHWRITES</span></header>
    {w.excerpt&&<p className="archive-deck">{w.excerpt}</p>}<WritingReader title={w.title} body={w.body} category={w.category} domain={new URL(siteOrigin()).host} canonical={absolute(path)}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd({'@context':'https://schema.org','@type':'BlogPosting',headline:w.title,description:description(w.excerpt||w.body,'Writing by Vansh Bhati.'),articleBody:w.body,articleSection:w.category,datePublished:dateISO(w.created_at),dateModified:dateISO(w.updated_at),author:{'@type':'Person',name:'Vansh Bhati',url:absolute('/')},mainEntityOfPage:absolute(path),url:absolute(path)})}}/>
    <div className="archive-byline"><img src="/vansh-portrait.webp" alt="Vansh Bhati" loading="lazy"/><div><strong>Vansh Bhati</strong><div>More from <a href="/writing">whenvanshwrites</a>.</div></div></div></article></ArchiveShell>;
}
