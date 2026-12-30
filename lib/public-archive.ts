import { cache } from 'react';
import { getSupabaseAdmin } from './supabase/admin';

export type Writing = { id: string; title: string; category: string; excerpt: string; body: string; created_at: number; updated_at: number };
export type Photo = { id: string; caption: string; url: string };
export type PhotoSeries = { id: string; title: string; description: string; created_at: number; photos: Photo[] };
type SeriesRow = Omit<PhotoSeries,'photos'>;
type PhotoRow = {id:string;series_id:string;caption:string;sort_order:number};
const PAGE=200;
async function collect<T>(read:(from:number,to:number)=>PromiseLike<{data:unknown;error:unknown}>):Promise<T[]>{
 const rows:T[]=[];
 for(let from=0;;from+=PAGE){
  const {data,error}=await read(from,from+PAGE-1);
  if(error||!Array.isArray(data))throw new Error('The public archive is temporarily unavailable.');
  rows.push(...data as T[]);
  if(data.length<PAGE)return rows;
 }
}
export const getWritings = cache(async (): Promise<Writing[]> => {
 const db=getSupabaseAdmin();
 return collect<Writing>((from,to)=>db.from('writings')
  .select('id,title,category,excerpt,body,created_at,updated_at')
  .eq('published',1).order('created_at',{ascending:false}).order('id',{ascending:true}).range(from,to));
});
export const getPhotoSeries = cache(async (): Promise<PhotoSeries[]> => {
 const db=getSupabaseAdmin();
 const [series,photos]=await Promise.all([
  collect<SeriesRow>((from,to)=>db.from('photo_series').select('id,title,description,created_at').order('created_at',{ascending:false}).order('id',{ascending:true}).range(from,to)),
  collect<PhotoRow>((from,to)=>db.from('photos').select('id,series_id,caption,sort_order').order('series_id',{ascending:true}).order('sort_order',{ascending:true}).order('id',{ascending:true}).range(from,to)),
 ]);
 const grouped=new Map<string,Photo[]>();
 for(const p of photos){const list=grouped.get(p.series_id)||[];list.push({id:p.id,caption:p.caption||'',url:'/api/photo/'+encodeURIComponent(p.id)});grouped.set(p.series_id,list);}
 return series.map(s=>({...s,photos:grouped.get(s.id)||[]})).filter(s=>s.photos.length>0);
});
