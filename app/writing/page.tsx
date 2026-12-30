import type { Metadata } from 'next';
import { ArchiveShell } from '../../components/archive-shell';
import { getWritings } from '../../lib/public-archive';
import { absolute,entryPath,description,displayDate,safeJsonLd } from '../../lib/archive-seo';
export const dynamic='force-dynamic';
const desc='Poetry, short stories, essays and field notes by Vansh Bhati, the writer behind whenvanshwrites.';
export const metadata:Metadata={title:'Writing & essays | Vansh Bhati',description:desc,alternates:{canonical:absolute('/writing')},robots:{index:true,follow:true},openGraph:{title:'Writing & essays | Vansh Bhati',description:desc,url:absolute('/writing'),type:'website'}};
export default async function WritingPage(){
 const writings=await getWritings().catch(()=>null),featured=writings?.[0];
 return <ArchiveShell active="writing">
 <section className="archive-intro archive-writing-intro"><div className="archive-hero-copy"><span className="archive-kicker">POETRY / STORIES / ESSAYS</span><h1>words with<br/>a <em>pulse.</em></h1><p>Poems, stories and everything in between. Written in the language that feels like home.</p></div>
 <div className="archive-zine"><span className="archive-zine-label">WHENVANSHWRITES / INDORE, IN</span><div className="archive-zine-word" lang="hi">लफ़्ज़<span>.</span></div>{featured?<a href={entryPath('writing',featured)} className="archive-zine-reading"><span>FROM THE ARCHIVE</span><strong>{featured.title}</strong><span>Read the piece ↗</span></a>:<a href="#archive-writing-list" className="archive-zine-reading"><strong>Explore writing</strong><span>Read ↘</span></a>}<span className="archive-zine-tape" aria-hidden="true"/></div></section>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd({'@context':'https://schema.org','@type':'CollectionPage',name:'Writing & essays by Vansh Bhati',url:absolute('/writing'),mainEntity:{'@type':'ItemList',itemListElement:(writings||[]).map((w,i)=>({'@type':'ListItem',position:i+1,url:absolute(entryPath('writing',w)),name:w.title}))}})}}/>
 <section className="archive-collection" id="archive-writing-list"><div className="archive-section-head"><h2>The collection<span>.</span></h2>{writings&&<span className="archive-count">{writings.length} published {writings.length===1?'piece':'pieces'}</span>}</div>
 <div className="archive-list">{writings===null?<p className="archive-empty" role="status">The writing collection is temporarily offline. Please check back soon.</p>:writings.length?writings.map((w,i)=><a className={'archive-item archive-writing-tile tile-'+(i%3)} href={entryPath('writing',w)} key={w.id}><div className="archive-tile-top"><span>{w.category}</span><span>{displayDate(w.created_at)}</span></div><h3>{w.title}</h3><p>{description(w.excerpt||w.body,'Read this piece by Vansh Bhati.')}</p><div className="archive-tile-bottom"><span>Read & share</span><span className="archive-arrow" aria-hidden="true">↗</span></div></a>):<p className="archive-empty">New writing will appear here when published.</p>}</div></section>
 <section className="archive-feature"><div><span className="archive-kicker">PUBLISHED FICTION</span><h2>Mannat Ka Dhaga<span>.</span></h2><p>A book by Vansh Bhati, published as part of the Pravah series.</p></div><a href="https://www.amazon.in/Mannat-Ka-Dhaga-Adhoori-Mohabbat-ebook/dp/B0GCHWSR8L" target="_blank" rel="noreferrer">Read the book ↗</a></section>
 </ArchiveShell>;
}
