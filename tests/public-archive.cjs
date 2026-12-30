const assert=require('node:assert/strict');
(async()=>{
 const {entrySlug,entryPath,findEntry,description,safeJsonLd}=await import('../lib/archive-seo.ts');
 const w={id:'1234-abcd',title:'मेरी कहानी'};
 assert.equal(findEntry([w],entrySlug(w)),w);
 assert.equal(findEntry([w],'old-title--1234-abcd'),w);
 assert.equal(findEntry([w],'draft--missing'),undefined);
 assert.ok(entryPath('writing',w).includes(encodeURIComponent('मेरी-कहानी')));
 assert.ok(!safeJsonLd({body:'</script>'}).includes('<'));
 assert.equal(description('', 'fallback'),'fallback');
 console.log('Public archive URL and escaping tests passed.');
})().catch(e=>{console.error(e);process.exit(1)});
