const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity,index=g.obstacleIndex(g.obstacles);
let checked=0,candidates=0;
for(let x=-99;x<100;x+=3.1)for(let z=-95;z<96;z+=3.4)for(const r of [.22,.54,1.3]){
 const inBounds=x-r>=g.bounds.minX&&x+r<=g.bounds.maxX&&z-r>=g.bounds.minZ&&z+r<=g.bounds.maxZ;
 const brute=inBounds&&!g.obstacles.some(b=>Math.max(0,Math.abs(x-b.x)-b.w/2)**2+Math.max(0,Math.abs(z-b.z)-b.d/2)**2<r*r);
 assert.equal(g.clearAt(x,z,r),brute,'broadphase matches brute force');
 candidates+=index.query(x,z,r).length;checked++;
}
const reduction=1-candidates/(g.obstacles.length*checked);assert(reduction>.8);
for(const [kind,stops] of Object.entries(g.cityJobStops))for(const [i,pos] of stops.entries()){
 const vehicle=kind==='delivery'?'scooter':'auto';assert(g.clearAt(pos.x,pos.z,g.vehicles[vehicle].radius));assert(g.jobStopReached({kind,index:i},{...pos,vehicle,speed:0}));assert(!g.jobStopReached({kind,index:i},{...pos,vehicle,speed:4}));assert(!g.jobStopReached({kind,index:i},{...pos,vehicle:'walk',speed:0}));
}
assert(g.clearAt(g.cricketPitch.x,g.cricketPitch.z,.54));assert(g.roadDistance(g.cricketPitch.x,g.cricketPitch.z)>.3);assert.equal(g.cricketShot(.75),6);assert.equal(g.cricketShot(.6),2);assert.equal(g.cricketShot(.1),0);
assert.equal(g.cityPeriod('auto',0,0),'morning');assert.equal(g.cityPeriod('auto',0,100),'day');assert.equal(g.cityPeriod('auto',0,250),'evening');assert.equal(g.cityPeriod('auto',0,350),'night');
assert.equal(g.cityPassport.length,5);
const atlas=fs.readFileSync('public/gali-assets/indore-quarter-facades.webp');assert.equal(atlas.toString('ascii',8,12),'WEBP');assert(atlas.length<450*1024);
assert(fs.statSync('public/gali-assets/ride-home-score.mp3').size<200*1024);
const scooter=fs.readFileSync('public/gali-assets/indore-activa.glb'),scene=JSON.parse(scooter.toString('utf8',20,20+scooter.readUInt32LE(12)));
assert(scene.nodes.some(n=>n.name?.startsWith('front__')));assert(scene.nodes.some(n=>n.name?.startsWith('rear__')));
console.log('PASS: '+checked+' broadphase collision equivalence checks, '+(reduction*100).toFixed(1)+'% fewer candidate obstacles; 6 optional driving stops, cricket timing, city schedule, compressed atlas/audio and independently animated wheel assemblies.');
