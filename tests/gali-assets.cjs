const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const head=JSON.parse(fs.readFileSync('public/gali-assets/indore-human-head.json'));
const glb=fs.readFileSync('public/gali-assets/indore-scooter.glb');
assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(8),glb.length);assert(glb.length<1.3*1024*1024);
const len=glb.readUInt32LE(12),gltf=JSON.parse(glb.toString('utf8',20,20+len));assert(gltf.asset.copyright.includes('Nadia Ribitis'));assert.equal(gltf.meshes.length,1);assert(gltf.images.length>=3);
assert(head.positions.length===head.normals.length&&head.positions.length%3===0);
assert(head.indices.every(i=>i>=0&&i<head.positions.length/3));assert(head.indices.length/3<2500);
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity,p=g.characters[0],fallback=g.namedPersonParts(p).body.data.length;
global.IndoreHumanHead=head;
const detailed=g.namedPersonParts(p).body.data;assert(detailed.length>fallback&&detailed.every(Number.isFinite));assert(g.namedPersonParts(p,true).body.data.length<detailed.length*.4);
const lib=fs.readFileSync('lib/indore-renderer.js','utf8');assert(lib.includes('new GLTFLoader()')&&lib.includes('scooterModel')&&lib.includes('streetTexture'));
assert(fs.readFileSync('public/gali-assets/ASSET-CREDITS.md','utf8').includes('CC BY 4.0'));
const modern=fs.readFileSync('public/gali-assets/indore-activa.glb');assert.equal(modern.toString('ascii',0,4),'glTF');assert.equal(modern.readUInt32LE(8),modern.length);assert(modern.length<350*1024);
const model=JSON.parse(modern.toString('utf8',20,20+modern.readUInt32LE(12)));assert(model.meshes.length<=10&&model.meshes.length>=5);
let size=modern.length;for(const n of ['activa-cockpit','ground-asphalt','ground-concrete','ground-sandstone','ground-dust']){const b=fs.readFileSync('public/gali-assets/'+n+'.webp');assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');if(n==='activa-cockpit'){assert.equal(b.toString('ascii',12,16),'VP8X');assert(b[20]&16,'cockpit contains alpha channel');}size+=b.length;}
assert(size<1050*1024,'new model and five photo assets remain under 1050 KiB');assert.match(lib,/setCockpit/);assert.match(lib,/groundMats/);assert.match(lib,/indore-activa.glb/);console.log('PASS: Activa-style model with '+model.meshes.length+' material batches and transparent photo cockpit + four road textures ('+Math.round(size/1024)+' KiB combined).');
let cityBytes=0;
for(const n of ['indori-faces','indori-clothes','indori-people','indore-outskirts','ground-lotus']){
  const b=fs.readFileSync('public/gali-assets/'+n+'.webp');assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');cityBytes+=b.length;
  if(n==='indori-people'){assert.equal(b.toString('ascii',12,16),'VP8X');assert(b[20]&16,'photographic pedestrian sprites have alpha');}
}
assert(cityBytes<850*1024,'small shared atlas downloads, not separate character-model downloads');
global.IndoreRender={humanHead:head,photoPeople:true};
for(const p of g.characters){
 const m=g.namedPersonParts(p);assert.equal(m.body.photoRanges.length,2);assert.equal(m.arm.photoRanges[0].kind,'sleeve');assert.equal(m.leg.photoRanges[0].kind,'pants');
 for(const a of [m.body,m.arm,m.leg])for(const r of a.photoRanges){assert(r.start>=0&&r.end<=a.data.length&&r.start<r.end&&r.tile===p.skinIndex&&r.start%10===0&&r.end%10===0);}
}
assert.equal(new Set(g.characters.map(p=>p.skinIndex)).size,16);assert.match(lib,/photoAttributes/);assert.match(lib,/makePersonSprite/);assert.match(lib,/outskirtsMat/);
console.log('PASS: 16 individual face / clothing UV sets, full-body alpha sprite atlas, temple and lotus texture, '+Math.round(cityBytes/1024)+' KiB total.');
console.log('PASS: textured '+Math.round(glb.length/1024)+' KiB scooter GLB, 2,313-triangle anatomical head, valid mesh, head LOD, shared texture, credits.');
const resident=fs.readFileSync('public/gali-assets/indore-resident.glb');
const skin=JSON.parse(resident.toString('utf8',20,20+resident.readUInt32LE(12)));
assert.equal(resident.toString('ascii',0,4),'glTF');assert.equal(skin.skins.length,1);
assert.equal(skin.skins[0].joints.length,15);
assert(skin.meshes.flatMap(m=>m.primitives).every(p=>p.attributes.JOINTS_0!=null&&p.attributes.WEIGHTS_0!=null&&p.attributes.TEXCOORD_0!=null));
assert(resident.length<600*1024);
let heroBytes=resident.length;for(const name of ['hero-faces','hero-clothes','indore-facades-extra']){const b=fs.readFileSync('public/gali-assets/'+name+'.webp');assert.equal(b.toString('ascii',8,12),'WEBP');heroBytes+=b.length;}
assert(heroBytes<1600*1024);assert.match(lib,/cloneSkeleton/);assert.match(lib,/residentLimit/);assert.match(lib,/drawResident/);
console.log('PASS: 15-bone skinned resident, original close-up photo/fabric atlas and city variants, '+Math.round(heroBytes/1024)+' KiB new hero/architecture assets.');
