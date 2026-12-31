const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 const {skylineQuads,skylineRows}=await import('../lib/indore-skyline.js');
 const quads=skylineQuads();assert.equal(quads.length,40);
 for(const layer of [0,1]){
  const ring=quads.filter(q=>q.layer===layer);assert.equal(ring.length,20);
  assert.equal(new Set(ring.map(q=>q.theme)).size,3,'rural and city scenery');
  for(const q of ring){
   assert(q.points.flat().every(Number.isFinite));assert(q.uv.every(x=>x>=0&&x<=1));
   assert(q.points.every(p=>Math.abs(p[0])>110||Math.abs(p[2])>106),'outside player and chase camera bounds');
   assert(q.points[2][1]>5&&q.points[2][1]<25,'grounded believable scale');
   assert.equal(q.points[0][1],-.16);
   const width=Math.hypot(q.points[1][0]-q.points[0][0],q.points[1][2]-q.points[0][2]);assert(width>40&&width<60);
  }
  for(let i=0;i<20;i++){
   const a=ring[i],b=ring[(i+1)%20];assert(Math.hypot(a.points[1][0]-b.points[0][0],a.points[1][2]-b.points[0][2])<2,'no gaps between panels or at corners');
  }
 }
 assert(Object.values(skylineRows).every(r=>r.variants.length===2));
 const b=fs.readFileSync('public/gali-assets/indore-horizon.webp');
 assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8X');assert(b[20]&16,'transparent rooflines');
 assert(b.length<650*1024,'single compact landscape image');
 vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
 const fallback=global.IndoreCity.cityMesh(true,false),photo=global.IndoreCity.cityMesh(true,true);
 const triangles=m=>m.data.length/30+m.facades.length*2+m.foliage.length*4+m.ground.length*2;
 assert(triangles(photo)+80<triangles(fallback),'replacement reduces geometry including both skyline layers');
 assert(photo.facades.every(f=>f.points.every(p=>Math.abs(p[0])<105&&Math.abs(p[2])<105)),'no leftover boundary blocks');
 const renderer=fs.readFileSync('lib/indore-renderer.js','utf8');assert.match(renderer,/horizonMesh=new T.Mesh\(quadGeometry\(skylineQuads\(\)\)/);assert.match(renderer,/hasPhotoHorizon:!!horizonMesh/);assert.match(renderer,/horizonMaterial.dispose\(\)/);
 console.log('PASS: 360-degree fixed skyline, 40 photo panels / 80 triangles, '+Math.round(b.length/1024)+' KiB, '+(triangles(fallback)-triangles(photo)-80)+' fewer scenery triangles, no collision changes.');
})().catch(e=>{console.error(e);process.exit(1);});
