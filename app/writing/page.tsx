import type { Metadata } from 'next';
import { ArchiveShell } from '../../components/archive-shell';
import { getWritings } from '../../lib/public-archive';
import { absolute, entryPath, description, displayDate, safeJsonLd } from '../../lib/archive-seo';
export const dynamic = 'force-dynamic';
const desc = 'Poetry, short stories, essays and field notes by Vansh Bhati, the writer behind whenvanshwrites.';
export const metadata: Metadata = { title:'Writing & essays | Vansh Bhati', description:desc, alternates:{canonical:absolute('/writing')}, robots:{index:true,follow:true}, openGraph:{title:'Writing & essays | Vansh Bhati',description:desc,url:absolute('/writing'),type:'website'} };
export default async function WritingPage() {
  const writings = await getWritings().catch(() => null);
  return <ArchiveShell active="writing"><section className="archive-intro"><div><span className="archive-kicker">The writing archive</span><h1>Words I<br/>leave behind.</h1></div><p>Poems, stories, essays and field notes. A collection of things I have written along the way.</p></section>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd({'@context':'https://schema.org','@type':'CollectionPage',name:'Writing & essays by Vansh Bhati',url:absolute('/writing'),mainEntity:{'@type':'ItemList',itemListElement:(writings||[]).map((w,i)=>({'@type':'ListItem',position:i+1,url:absolute(entryPath('writing',w)),name:w.title}))}})}}/>
    {writings&&<div className="archive-count">{writings.length} published {writings.length===1?'piece':'pieces'}</div>}
    <section className="archive-list" aria-label="Published writing">{writings===null?<p className="archive-empty" role="status">The writing collection is temporarily offline. Please check back soon.</p>:writings.length?writings.map(w=><a className="archive-item" href={entryPath('writing',w)} key={w.id}><span className="archive-meta">{w.category}<br/>{displayDate(w.created_at)}</span><div><h2>{w.title}</h2><p>{description(w.excerpt||w.body,'Read this piece by Vansh Bhati.')}</p></div><span className="archive-arrow" aria-hidden="true">↗</span></a>):<p className="archive-empty">New writing will appear here when published.</p>}</section>
    <section className="archive-feature"><div><span className="archive-kicker">Published fiction</span><h2>Mannat Ka Dhaga</h2><p>A book by Vansh Bhati, published as part of the Pravah series.</p></div><a href="https://www.amazon.in/Mannat-Ka-Dhaga-Adhoori-Mohabbat-ebook/dp/B0GCHWSR8L" target="_blank" rel="noreferrer">Read the book ↗</a></section>
  </ArchiveShell>;
}
