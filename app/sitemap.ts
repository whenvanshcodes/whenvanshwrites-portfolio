import type { MetadataRoute } from 'next';
import { getWritings,getPhotoSeries } from '../lib/public-archive';
import { absolute,entryPath,dateISO } from '../lib/archive-seo';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const [writings,series]=await Promise.all([getWritings(),getPhotoSeries()]);
  return [...['/','/resume','/writing','/photography','/observatory'].map(path=>({url:absolute(path)})),
    ...writings.map(w=>({url:absolute(entryPath('writing',w)),lastModified:dateISO(w.updated_at)||dateISO(w.created_at)})),
    ...series.map(s=>({url:absolute(entryPath('photography',s)),lastModified:dateISO(s.created_at),images:s.photos.map(p=>absolute(p.url))}))];
}
