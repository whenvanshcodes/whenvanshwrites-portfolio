const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity;
const scenery=cinematic=>[g.cityMesh(cinematic),...g.districtMeshes(cinematic).map(c=>c.mesh),g.nightMarketMesh(cinematic)];
const triangles=meshes=>meshes.reduce((n,m)=>n+m.data.length/30+m.facades.length*2+m.foliage.length*4+(m.ground?.length||0)*2,0);
const classic=scenery(false),painted=scenery(true),baseline=triangles(classic),after=triangles(painted);
assert(after<baseline*.40,'painted scenery must remove at least 60% of environment triangles');
const count=painted.reduce((n,m)=>n+m.facades.length,0);
assert(count>=150,'all districts use the painted atlas');
assert(painted.some(m=>m.foliage.length>0),'lightweight foliage is used');
for(const m of painted){
 assert(m.data.length%30===0&&m.data.every(Number.isFinite));
 for(const f of m.facades){assert([0,1,2,3,4,5,6,8,9,10,11,12,13,14,15,16,17,18,19,20,21].includes(f.tile));assert(f.points.length===4&&f.points.flat().every(Number.isFinite));}
 const parts=g.partitionMesh(m);assert.equal(triangles(parts),triangles([m]),'partition must not drop scenery');
 assert.equal(parts.reduce((n,p)=>n+p.facades.length,0),m.facades.length);
 assert.equal(parts.reduce((n,p)=>n+p.foliage.length,0),m.foliage.length);
 assert.equal(parts.reduce((n,p)=>n+p.ground.length,0),m.ground.length);
 for(const q of m.ground)assert(q.points.length===4&&q.points.flat().every(Number.isFinite)&&q.metres>0);
}
const ground=painted.flatMap(m=>m.ground);assert(ground.length>30);assert.deepEqual([...new Set(ground.map(q=>q.tile))].sort(),['asphalt','concrete','dust','grass','lotus','pavers','sandstone','water']);
const atlas=fs.readFileSync('public/gali-assets/indore-facades.webp');
assert.equal(atlas.toString('ascii',0,4),'RIFF');assert.equal(atlas.toString('ascii',8,12),'WEBP');assert(atlas.length<350*1024,'compact shared atlas');
const renderer=fs.readFileSync('lib/indore-renderer.js','utf8');
assert.match(renderer,/quadGeometry/);assert.match(renderer,/buildSigns/);assert.match(renderer,/facadeAtlas/);
console.log('PASS cinematic scenery: '+baseline.toLocaleString()+' → '+after.toLocaleString()+' triangles ('+Math.round(100*(1-after/baseline))+'% fewer), '+count+' facade planes, '+Math.round(atlas.length/1024)+' KiB atlas, partition integrity.');
