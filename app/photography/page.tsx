import type { Metadata } from 'next';
import { ArchiveShell } from '../../components/archive-shell';
import { getPhotoSeries } from '../../lib/public-archive';
import { absolute, entryPath, description, displayDate, safeJsonLd } from '../../lib/archive-seo';
export const dynamic = 'force-dynamic';
const desc='Original photographic series and visual stories by Vansh Bhati.';
export const metadata:Metadata={title:'Photography & photo series | Vansh Bhati',description:desc,alternates:{canonical:absolute('/photography')},robots:{index:true,follow:true},openGraph:{title:'Photography by Vansh Bhati',description:desc,url:absolute('/photography'),type:'website'}};
export default async function PhotographyPage(){
  const series=await getPhotoSeries();
  return <ArchiveShell active="photography"><section className="archive-intro"><div><span className="archive-kicker">The photo archive</span><h1>Through<br/>my lens.</h1></div><p>Places, moments and little details worth looking at twice. A visual journal, arranged in series.</p></section>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd({'@context':'https://schema.org','@type':'CollectionPage',name:'Photography by Vansh Bhati',url:absolute('/photography'),mainEntity:{'@type':'ItemList',itemListElement:series.map((s,i)=>({'@type':'ListItem',position:i+1,url:absolute(entryPath('photography',s)),name:s.title}))}})}}/>
  <div className="archive-count">{series.length} photo {series.length===1?'series':'series'}</div>
  <section className="archive-gallery" aria-label="Photo series">{series.length?series.map(s=><a href={entryPath('photography',s)} className="archive-gallery-card" key={s.id}><div className="archive-cover"><img src={s.photos[0].url} alt={s.photos[0].caption||s.title+' — photograph by Vansh Bhati'} loading="lazy"/></div><span className="archive-meta">{s.photos.length} photographs · {displayDate(s.created_at)}</span><h2>{s.title} ↗</h2><p>{description(s.description,'Explore the photographic series.')}</p></a>):<p className="archive-empty">Photo series will appear here when added.</p>}</section></ArchiveShell>;
}
