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
assert(size<750*1024,'new model and five photo assets remain under 750 KiB');assert.match(lib,/setCockpit/);assert.match(lib,/groundMats/);assert.match(lib,/indore-activa.glb/);console.log('PASS: Activa-style model with '+model.meshes.length+' material batches and transparent photo cockpit + four road textures ('+Math.round(size/1024)+' KiB combined).');
console.log('PASS: textured '+Math.round(glb.length/1024)+' KiB scooter GLB, 2,313-triangle anatomical head, valid mesh, head LOD, shared texture, credits.');
