import type { MetadataRoute } from 'next';
import { getWritings,getPhotoSeries } from '../lib/public-archive';
import { absolute,entryPath,dateISO } from '../lib/archive-seo';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const results=await Promise.allSettled([getWritings(),getPhotoSeries()]);
  const writings=results[0].status==='fulfilled'?results[0].value:[];
  const series=results[1].status==='fulfilled'?results[1].value:[];
  return [...['/','/resume','/writing','/photography'].map(path=>({url:absolute(path)})),
    ...writings.map(w=>({url:absolute(entryPath('writing',w)),lastModified:dateISO(w.updated_at)||dateISO(w.created_at)})),
    ...series.map(s=>({url:absolute(entryPath('photography',s)),lastModified:dateISO(s.created_at),images:s.photos.map(p=>absolute(p.url))}))];
}
