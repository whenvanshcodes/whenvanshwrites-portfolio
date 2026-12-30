export const dynamic = 'force-dynamic';
export const maxDuration = 60;
import {
  json,
  isOwner,
  sameOrigin,
  supabaseAdmin,
  clean,
  imageType,
} from '../../../lib/portfolio-api';
import { getPhotoSeries } from '../../../lib/public-archive';

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get('manage') === '1' && !(await isOwner(request))) return json({ error: 'Owner access required.' }, 403);
  try { return json({ series: await getPhotoSeries() }); }
  catch { return json({ error: 'The photography database is temporarily unavailable. Please try again.' }, 503); }
}

export async function POST(request: Request) {
  if (!(await isOwner(request)) || !sameOrigin(request))
    return json({ error: 'Owner access required.' }, 403);

  if (Number(request.headers.get('content-length') || 0) > 4200000)
    return json({ error: 'The upload exceeds the server limit. Optimize photos or use fewer images.' }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: 'Could not read the upload.' }, 400);
  }

  const title = clean(form.get('title'), 120);
  const description = clean(form.get('description'), 1600);
  const files = form.getAll('photos').filter((x): x is File => x instanceof File);

  if (!title || !files.length || files.length > 12)
    return json({ error: 'Add a title and 1–12 photos.' }, 400);

  if (
    files.some(x => x.size > 3800000) ||
    files.reduce((n, f) => n + f.size, 0) > 3800000
  )
    return json({ error: 'Keep optimized photos under 3.8 MB total.' }, 400);

  const supabase = supabaseAdmin();
  const seriesId = crypto.randomUUID();
  const uploaded: string[] = [];
  let createdSeries = false;
  const entries: { id: string; key: string; mime: string; caption: string; sort: number }[] = [];

  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const bytes = new Uint8Array(await file.arrayBuffer());
      const mime = imageType(bytes);
      if (!mime) throw new Error('Use JPG, PNG, WebP, or GIF photos.');
      const id = crypto.randomUUID();
      const key = 'series/' + seriesId + '/' + id;

      const { error: uploadError } = await supabase.storage
        .from('portfolio-media')
        .upload(key, bytes, { contentType: mime, upsert: true });

      if (uploadError) throw uploadError;
      uploaded.push(key);
      entries.push({
        id,
        key,
        mime,
        caption: clean(form.get('caption_' + i), 300),
        sort: i,
      });
    }

    const { error: seriesError } = await supabase.from('photo_series').insert({
      id: seriesId,
      title,
      description,
      created_at: Date.now(),
    });

    if (seriesError) throw seriesError;
    createdSeries = true;

    const { error: photosError } = await supabase.from('photos').insert(
      entries.map(p => ({
        id: p.id,
        series_id: seriesId,
        object_key: p.key,
        mime: p.mime,
        caption: p.caption,
        sort_order: p.sort,
      }))
    );

    if (photosError) throw photosError;

    return json({ ok: true, id: seriesId }, 201);
  } catch (e) {
    if (createdSeries) await supabase.from('photo_series').delete().eq('id', seriesId);
    if (uploaded.length) {
      await supabase.storage.from('portfolio-media').remove(uploaded);
    }
    return json(
      {
        error:
          e instanceof Error && e.message.startsWith('Use ')
            ? e.message
            : 'The upload did not finish. Please try again.',
      },
      400
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isOwner(request)) || !sameOrigin(request))
    return json({ error: 'Owner access required.' }, 403);

  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
    if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Error();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }

  const id = clean(b.id, 80);
  const supabase = supabaseAdmin();

  if (!id) return json({ error: 'Choose a photo series.' }, 400);
  const { data: photos, error: photosError } = await supabase
    .from('photos')
    .select('object_key')
    .eq('series_id', id);

  if (photosError) return json({ error: 'Could not find the series.' }, 503);
  const { error: deleteError } = await supabase.from('photo_series').delete().eq('id', id);
  if (deleteError) return json({ error: 'Could not remove the series.' }, 503);

  if (photos && photos.length > 0) {
    await supabase.storage.from('portfolio-media').remove(photos.map(p => p.object_key));
  }

  return json({ ok: true });
}

