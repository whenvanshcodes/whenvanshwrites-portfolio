export const siteOrigin = () => (process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'https://vansh-portfolio-latest-source.vercel.app')).replace(/\/+$/, '');
export const absolute = (path: string) => new URL(path, siteOrigin()).href;
export function entrySlug(entry: { title: string; id: string }) {
  const title = entry.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '') || 'entry';
  return title + '--' + entry.id;
}
export function entryPath(kind: 'writing' | 'photography', entry: { title: string; id: string }) {
  return '/' + kind + '/' + encodeURIComponent(entrySlug(entry));
}
export function findEntry<T extends {id:string;title:string}>(entries:T[], slug:string) {
  const id = slug.includes('--') ? slug.slice(slug.lastIndexOf('--') + 2) : slug;
  return entries.find(e => e.id === id);
}
export function description(text: string | null | undefined, fallback: string) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > 155 ? clean.slice(0, 152).trimEnd() + '…' : clean || fallback;
}
export function dateISO(value: number) {
  const d = new Date(value);
  return Number.isFinite(d.getTime()) && value > 0 ? d.toISOString() : undefined;
}
export function displayDate(value: number) {
  return dateISO(value) ? new Intl.DateTimeFormat('en-IN',{ day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata' }).format(value) : '';
}
export const safeJsonLd = (value: unknown) => JSON.stringify(value).replace(/</g,'\\u003c');
