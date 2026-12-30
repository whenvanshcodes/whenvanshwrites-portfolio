const assert=require('node:assert/strict');
(async()=>{
 const {entrySlug,entryPath,findEntry,description,safeJsonLd,siteOrigin,absolute}=await import('../lib/archive-seo.ts');
 // Hosting environment variables must not leak a deployment URL into public branding or SEO.
 const oldSite=process.env.NEXT_PUBLIC_SITE_URL,oldVercel=process.env.VERCEL_PROJECT_PRODUCTION_URL;
 try{
  process.env.NEXT_PUBLIC_SITE_URL='https://preview.example.com';
  process.env.VERCEL_PROJECT_PRODUCTION_URL='vansh-portfolio-latest-source.vercel.app';
  assert.equal(siteOrigin(),'https://whenvanshcodes.is-a.dev');
  assert.equal(absolute('/photography'),'https://whenvanshcodes.is-a.dev/photography');
  assert.equal(absolute('/writing'),'https://whenvanshcodes.is-a.dev/writing');
  assert.equal(absolute('/sitemap.xml'),'https://whenvanshcodes.is-a.dev/sitemap.xml');
 }finally{
  if(oldSite===undefined)delete process.env.NEXT_PUBLIC_SITE_URL;else process.env.NEXT_PUBLIC_SITE_URL=oldSite;
  if(oldVercel===undefined)delete process.env.VERCEL_PROJECT_PRODUCTION_URL;else process.env.VERCEL_PROJECT_PRODUCTION_URL=oldVercel;
 }
 const w={id:'1234-abcd',title:'मेरी कहानी'};
 assert.equal(findEntry([w],entrySlug(w)),w);
 assert.equal(findEntry([w],'old-title--1234-abcd'),w);
 assert.equal(findEntry([w],'draft--missing'),undefined);
 assert.ok(entryPath('writing',w).includes(encodeURIComponent('मेरी-कहानी')));
 assert.ok(!safeJsonLd({body:'</script>'}).includes('<'));
 assert.equal(description('', 'fallback'),'fallback');
 console.log('Public archive URL and escaping tests passed.');
})().catch(e=>{console.error(e);process.exit(1)});
