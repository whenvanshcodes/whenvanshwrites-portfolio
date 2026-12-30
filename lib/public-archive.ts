import { cache } from 'react';
import { getSupabaseAdmin } from './supabase/admin';

export type Writing = { id: string; title: string; category: string; excerpt: string; body: string; created_at: number; updated_at: number };
export type Photo = { id: string; caption: string; url: string };
export type PhotoSeries = { id: string; title: string; description: string; created_at: number; photos: Photo[] };

// Match the existing public CMS visibility rules. No draft or storage keys are selected.
export const getWritings = cache(async (): Promise<Writing[]> => {
  const { data, error } = await getSupabaseAdmin().from('writings')
    .select('id,title,category,excerpt,body,created_at,updated_at')
    .eq('published', 1).order('created_at', { ascending: false }).limit(200);
  if (error) throw new Error('Could not load published writing.');
  return (data || []) as Writing[];
});

export const getPhotoSeries = cache(async (): Promise<PhotoSeries[]> => {
  const db = getSupabaseAdmin();
  const [series, photos] = await Promise.all([
    db.from('photo_series').select('id,title,description,created_at').order('created_at', { ascending: false }),
    db.from('photos').select('id,series_id,caption,sort_order').order('sort_order', { ascending: true }),
  ]);
  if (series.error || photos.error) throw new Error('Could not load public photography.');
  const grouped = new Map<string, Photo[]>();
  for (const p of photos.data || []) {
    const list = grouped.get(p.series_id) || [];
    list.push({ id: p.id, caption: p.caption || '', url: '/api/photo/' + encodeURIComponent(p.id) });
    grouped.set(p.series_id, list);
  }
  // A photo series is public on upload in the existing CMS; there is no draft flag.
  return (series.data || []).map(s => ({ ...s, photos: grouped.get(s.id) || [] })).filter(s => s.photos.length > 0) as PhotoSeries[];
});
