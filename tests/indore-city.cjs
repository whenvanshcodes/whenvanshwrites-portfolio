const assert=require('node:assert/strict');
require('node:vm').runInThisContext(require('node:fs').readFileSync('public/indore-city.js','utf8'));
const game=global.IndoreCity;
assert.equal(game.places.length,12);
assert(game.destinations.length>=39&&game.characters.length===16&&game.litter.length===6&&game.courses.length===2);
assert.equal(new Set(game.destinations.map(p=>p.id)).size,game.destinations.length);
assert.equal(game.spawn().vehicle,'walk');
assert(game.cityInfill.length+game.pohaShops.length>=25&&game.walkPaths.length>=18,'city has dense new structures and distributed walk paths');
for(const b of game.cityInfill)assert(!game.clearAt(b.x,b.z,.54),'new building consistently solid');
assert(game.streetLifeActors().length>=30,'street-life population expanded');
for(let i=1;i<game.countryRoad.length;i++){const a=game.countryRoad[i-1],b=game.countryRoad[i];for(let t=0;t<=1;t+=.025){assert(game.clearAt(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,1.6),'Gulawat scenic lane remains traversable');}}
for(const p of game.destinations){assert(Number.isFinite(p.doorX)&&Number.isFinite(p.doorZ));assert(game.clearAt(p.doorX,p.doorZ,.54),p.id+' must be reachable on foot');}
for(const n of game.characters)assert(n.line&&n.voice&&n.reply&&!n.quest);
for(const id of Object.keys(game.snacks))assert(game.destinations.some(n=>n.id===id&&(n.kind==='npc'||n.kind==='shop')));
const cleaned=[];assert.equal(game.nearestLitter(game.spawn(),cleaned).id,'clean1');
assert(!game.collectLitter(game.spawn(),cleaned,'clean1'),'out of range');
for(const item of [...game.litter].reverse()){const here={...game.spawn(),x:item.x,z:item.z};assert(!game.collectLitter({...here,vehicle:'car'},cleaned,item.id),'must clean on foot');assert(game.collectLitter(here,cleaned,item.id),'can collect in any order');assert(!game.collectLitter(here,cleaned,item.id),'cannot collect twice');}
assert.equal(cleaned.length,6);assert.equal(game.nearestLitter(game.spawn(),cleaned),null);
assert.equal(game.courses[0].id,'rajwada');
assert.equal(game.nearest(game.spawn()).id,'bhiya','spawn has local NPC interaction');
let p=game.spawn();for(let i=0;i<120;i++)game.step(p,new Set(['up']),1/60,0);
assert(p.z<game.spawn().z-9&&p.z>game.spawn().z-13,'walking moves forward');
p=game.spawn();for(let i=0;i<60;i++)game.step(p,new Set(['up']),1/60,Math.PI/2);
assert(p.x>game.spawn().x+4,'walking follows third-person camera');
p={...game.spawn(),vehicle:'car',x:0,z:50};for(let i=0;i<180;i++)game.step(p,new Set(['up','boost']),1/60);
assert(p.speed>26&&p.nitro<.7);
for(let i=0;i<120;i++)game.step(p,new Set(['brake']),1/60);
assert(Math.abs(p.speed)<.001);
for(const v of ['car','sport','auto','scooter']){let x={...game.spawn(),vehicle:v,x:0,z:50};for(let i=0;i<60;i++)game.step(x,new Set(['up']),1/60);assert(x.speed>0);}
for(const p of game.places)assert(!game.clearAt(p.x,p.z,.54),'building solid');
const mesh=game.cityMesh();assert(mesh.data.length>10000&&mesh.data.length%30===0);assert(mesh.data.every(Number.isFinite));
const chunks=game.districtMeshes();assert(chunks.length>=6);for(const c of chunks)assert(c.mesh.data.every(Number.isFinite));
console.log('Static triangles:',mesh.data.length/30,'District triangles:',chunks.reduce((m,c)=>m+c.mesh.data.length/30,0));
const r={gate:0,lap:0,laps:2,finish:0,startAt:1000};assert(!game.checkpoint(r,game.circuit[0],999));assert(!game.checkpoint(r,{x:999,z:999},1001));
for(let l=0;l<2;l++)for(let i=0;i<game.circuit.length;i++)assert(game.checkpoint(r,game.circuit[i],2000+l*2000+i*100));
assert(r.finish>0&&r.lap===2);
for(const c of game.courses){
  const radius=game.vehicles[c.vehicle].radius;
  for(let i=0;i<c.points.length;i++){const b=c.points[i],a=c.points[i-1]||b;for(let t=0;t<=1;t+=.025){const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;assert(game.drivableAt(x,z,radius),c.id+' road segment blocked at '+[x,z]);}}
  const test={points:c.points,gate:0,lap:0,laps:1,finish:0,startAt:1000,parking:c.parking};
  for(let i=0;i<c.points.length;i++){const b=c.points[i];if(c.parking&&i===c.points.length-1)assert(!game.checkpoint(test,{...b,speed:5},2000+i*100),'parking requires stopping');assert(game.checkpoint(test,{...b,speed:0},2000+i*100));}
  assert(test.finish>0,c.id+' race finish');
  if(c.bots){const bot={...game.GRID[1],points:c.points,gate:0,lap:0,laps:1,finish:false,max:game.vehicles[c.vehicle].speed*.7,speed:0};for(let i=0;i<24000&&!bot.finish;i++)game.opponentStep(bot,1/60);assert(bot.finish,c.id+' bot finishes');}
}
const vp=game.mul(game.perspective(Math.PI/3,1,.1,100),game.lookAt([0,3,8],[0,1,0]));assert(game.project(vp,0,1,0));assert.equal(game.project(vp,0,3,100),null);
assert(!game.drivableAt(14,12,1.6),'solid building remains blocked');
assert(!game.drivableAt(-34,-74,1.3),'Sarafa remains pedestrian-only');
// Road edges are a continuous surface, not an invisible wall.
assert(game.drivableAt(9,23,1.06),'open shoulder is accessible');
assert(game.surfaceGrip(0,24)>game.surfaceGrip(9,24),'off-road traction is lower');
const off={...game.spawn(),x:4.8,z:24,yaw:Math.PI/2,speed:8,vx:8,vehicle:'car'};
for(let i=0;i<30;i++)game.step(off,new Set(['up']),1/60);
assert(off.x>8&&off.speed>7&&off.impact===0,'road to shoulder is smooth');
// Every rendered cart has one collider and is outside the road, including cross streets.
const boxes=game.obstacles.filter(b=>b.kind==='cart');
assert.equal(boxes.length,game.marketCarts.length);
for(const c of game.marketCarts){
  const b=boxes.find(b=>b.x===c.x&&b.z===c.z);assert(b);
  assert(!game.clearAt(c.x,c.z,.54),'cart is solid for pedestrians');
  for(const dx of [-b.w/2,b.w/2])for(const dz of [-b.d/2,b.d/2])assert(game.roadDistance(c.x+dx,c.z+dz)>.15,'cart footprint outside road');
}
const car=(x,z,yaw=0,vx=0,vz=0)=>({...game.spawn(),vehicle:'car',x,z,yaw,vx,vz,speed:Math.hypot(vx,vz)});
let scrape=car(7.6,-37,0,3,-13),hit=0;
for(let i=0;i<15;i++){game.moveBody(scrape,1/60);hit=Math.max(hit,scrape.impact);}
assert(hit>0&&scrape.vz<-11&&scrape.z<-40,'glancing cart impact slides along edge');
const front=car(9.9,-34,0,0,-22);
for(let i=0;i<30;i++)game.moveBody(front,1/60);
assert(front.z>-36.5&&Math.abs(front.vz)<3,'fast frontal cart hit stops without tunnelling');
for(const d of game.bodyDiscs(front))assert(game.clearAt(d.x,d.z,d.r),'body does not penetrate stall');
const adjacent={vehicle:'car',x:2.3,z:23,yaw:0,speed:5};let side=car(0,24,0,3,-13);hit=0;
for(let i=0;i<15;i++){adjacent.z-=5/60;game.moveBody(side,1/60,[adjacent]);hit=Math.max(hit,side.impact);}
assert(hit>0&&side.vz<-10&&!game.bodyContact(side,adjacent),'car sideswipe preserves forward velocity');
const lead={vehicle:'car',x:0,z:23,yaw:0,speed:5};let trailing=car(0,30,0,0,-18);
for(let i=0;i<40;i++){lead.z-=5/60;game.moveBody(trailing,1/60,[lead]);}
assert(trailing.vz<-2&&trailing.vz>-7&&!game.bodyContact(trailing,lead),'rear-end contact slows toward lead car speed rather than zero');
// Verify three independent AI racing lines complete all 13 checkpoints.
for(const lane of [-1.55,0,1.55]){
  const bot={...game.GRID[1],vehicle:'car',lane,points:game.circuit,gate:0,lap:0,laps:1,finish:false,max:18,speed:0};
  for(let i=0;i<24000&&!bot.finish;i++)game.opponentStep(bot,1/60);
  assert(bot.finish,'lane '+lane+' completes race');
}
// The actual traffic routes stay outside solid props (including long buses).
for(const path of [...game.trafficRoutes,...game.raceTrafficRoutes])for(let d=0;d<path.total;d+=.2){
  const pose={...game.pathPose(path,d),vehicle:'bus'};
  assert(game.bodyDiscs(pose).every(c=>game.clearAt(c.x,c.z,c.r)),'traffic route stays clear of scenery');
}
for(const path of game.walkPaths)for(let d=0;d<path.total;d+=.2){
  const p=game.pathPose(path,d);assert(game.clearAt(p.x,p.z,.3),'pedestrian route does not cross scenery');
}
// A race begins on a clear grid, and all three AI cars can finish even
// when the player remains stationary at the starting position.
const traffic=Array.from({length:10},(_,i)=>({id:i,vehicle:['auto','car','scooter','car','car','bus','waste'][i%7]}));
game.divertTraffic(traffic,game.raceTrafficRoutes);
for(let i=0;i<traffic.length;i++){
  assert(traffic[i].x<-29,'traffic is diverted before the race countdown');
  for(let j=0;j<i;j++)assert(!game.bodyContact(traffic[i],traffic[j]),'diverted traffic has unique spawn spacing');
}
const racePlayer={...game.GRID[0],vehicle:'car',speed:0};
const ai=[{x:-2.7,z:50,yaw:0},{x:-.2,z:50,yaw:0},{x:-2.7,z:55,yaw:0}].map((p,i)=>({...p,color:i+1,vehicle:'car',max:18*(.86+i*.09),lane:[-1.65,0,-1.65][i],speed:0,points:game.circuit,laps:1,lap:0,gate:0,finish:false}));
for(let i=0;i<60*120;i++)for(const b of ai)game.opponentStep(b,1/60,[racePlayer,...ai]);
assert(ai.every(b=>b.finish&&b.z<45),'three AI racers finish and clear the finish gate');
const loop=game.loopPath([[-2,56],[-2,-44],[32,-44],[32,56]],1.8),before=game.pathPose(loop,loop.total-.01),after=game.pathPose(loop,loop.total+.01);assert(Math.hypot(before.x-after.x,before.z-after.z)<.04,'traffic loop never teleports');
const anchor=[0,1.5,-64],eye=game.cameraLimit([0,3,-81],anchor);assert(eye[2]>-70,'camera is shortened before palace wall');
console.log('PASS: expanded unique destinations, 6 optional litter pickups in any order, range/vehicle checks, snack vendors, one navigable city race, bot completion, camera, realistic shoulder transitions, cart placement, static and dynamic sliding impacts.');
