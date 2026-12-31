const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity;
const meshes=[g.cityMesh(true,true),...g.districtMeshes(true).map(a=>a.mesh)];
const facades=meshes.flatMap(m=>m.facades),ground=meshes.flatMap(m=>m.ground),canopies=meshes.flatMap(m=>m.foliage);
assert(canopies.length>=55);
const bark=facades.filter(f=>f.tile===20),plaster=facades.filter(f=>f.tile===21);assert(bark.length>=150&&bark.every(f=>f.uv.length===4&&f.uv.every(Number.isFinite)));assert(plaster.length>=40);
assert(ground.some(q=>q.tile==='grass')&&ground.some(q=>q.tile==='pavers'));
let total=0;
for(const name of ['indore-canopies','city-grass','city-pavers','city-bark','city-plaster']){
  const asset=fs.readFileSync('public/gali-assets/'+name+'.webp');
  assert.equal(asset.toString('ascii',0,4),'RIFF');assert.equal(asset.toString('ascii',8,12),'WEBP');total+=asset.length;
  if(name==='indore-canopies'){assert.equal(asset.toString('ascii',12,16),'VP8X');assert(asset[20]&16,'alpha-tested canopy cutouts');}
}
assert(total<750*1024);
const r=fs.readFileSync('lib/indore-renderer.js','utf8');
assert.match(r,/new T.WebGLRenderTarget\(256,128/);
assert.match(r,/mobile\?1200:700/);
assert.match(r,/mirrorQuality>=\(mobile\?\.90:\.82\)/);
assert.match(r,/dashSpeed.value=Math.abs\(speed\)\*3.6/);
assert.match(r,/groundMats.asphalt.normalMap=roadNormals/);
assert.match(r,/roughnessMap=roadRoughness/);
assert.match(r,/vGaliWallHeight/);
assert.match(r,/mirrorMix.value=0/);
assert.match(r,/rearTarget\?\.dispose\(\)/);
console.log('PASS GALI 16: '+canopies.length+' photographic crowns, '+bark.length+' trunk photo faces, '+plaster.length+' weathered plinths, '+Math.round(total/1024)+' KiB compressed art, gated rear view and functional dial integration.');
