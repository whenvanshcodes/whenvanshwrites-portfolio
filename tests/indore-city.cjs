const assert=require('node:assert/strict');
require('node:vm').runInThisContext(require('node:fs').readFileSync('public/indore-city.js','utf8'));
const game=global.IndoreCity;
assert.equal(game.places.length,12);
assert(game.destinations.length>=39&&game.characters.length===13&&game.missions.length===11&&game.courses.length===7);
assert.equal(new Set(game.destinations.map(p=>p.id)).size,game.destinations.length);
assert.equal(game.spawn().vehicle,'walk');
for(const p of game.destinations){assert(Number.isFinite(p.doorX)&&Number.isFinite(p.doorZ));assert(game.clearAt(p.doorX,p.doorZ,.54),p.id+' must be reachable on foot');}
for(const q of game.missions){assert(q.steps.length>0&&q.reward>0);for(const id of q.steps)assert(game.destinations.some(p=>p.id===id),'missing mission target '+id);}
for(const n of game.characters){assert(n.line&&n.voice&&n.reply);if(n.quest)assert(game.missions.some(m=>m.id===n.quest));}
assert.equal(game.nearest(game.spawn()).id,'bhiya','spawn has local NPC interaction');
let p=game.spawn();for(let i=0;i<120;i++)game.step(p,new Set(['up']),1/60,0);
assert(p.z<38&&p.z>25,'walking moves forward');
p=game.spawn();for(let i=0;i<60;i++)game.step(p,new Set(['up']),1/60,Math.PI/2);
assert(p.x>4,'walking follows third-person camera');
p={...game.spawn(),vehicle:'car',x:0,z:50};for(let i=0;i<90;i++)game.step(p,new Set(['up','boost']),1/60);
assert(p.speed>26&&p.nitro<.7);
for(let i=0;i<120;i++)game.step(p,new Set(['brake']),1/60);
assert(Math.abs(p.speed)<.001);
for(const v of ['car','sport','auto','scooter']){let x={...game.spawn(),vehicle:v};for(let i=0;i<60;i++)game.step(x,new Set(['up']),1/60);assert(x.speed>0);}
for(const p of game.places)assert(!game.clearAt(p.x,p.z,.54),'building solid');
const mesh=game.cityMesh();assert(mesh.data.length>10000&&mesh.data.length%30===0);assert(mesh.data.every(Number.isFinite));
const chunks=game.districtMeshes();assert(chunks.length>=6);for(const c of chunks)assert(c.mesh.data.every(Number.isFinite));
console.log('Static triangles:',mesh.data.length/30,'District triangles:',chunks.reduce((m,c)=>m+c.mesh.data.length/30,0));
const r={gate:0,lap:0,laps:2,finish:0,startAt:1000};assert(!game.checkpoint(r,game.circuit[0],999));assert(!game.checkpoint(r,{x:999,z:999},1001));
for(let l=0;l<2;l++)for(let i=0;i<game.circuit.length;i++)assert(game.checkpoint(r,game.circuit[i],2000+l*2000+i*100));
assert(r.finish>0&&r.lap===2);
for(const c of game.courses){
  const radius=game.vehicles[c.vehicle].radius;
  for(let i=0;i<c.points.length;i++){const b=c.points[i],a=c.points[i-1]||b;for(let t=0;t<=1;t+=.025){const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;assert(game.clearAt(x,z,radius),c.id+' road segment blocked at '+[x,z]);}}
  const test={points:c.points,gate:0,lap:0,laps:1,finish:0,startAt:1000,parking:c.parking};
  for(let i=0;i<c.points.length;i++){const b=c.points[i];if(c.parking&&i===c.points.length-1)assert(!game.checkpoint(test,{...b,speed:5},2000+i*100),'parking requires stopping');assert(game.checkpoint(test,{...b,speed:0},2000+i*100));}
  assert(test.finish>0,c.id+' race finish');
  if(c.bots){const bot={...game.GRID[1],points:c.points,gate:0,lap:0,laps:1,finish:false,max:game.vehicles[c.vehicle].speed*.7,speed:0};for(let i=0;i<24000&&!bot.finish;i++)game.opponentStep(bot,1/60);assert(bot.finish,c.id+' bot finishes');}
}
const vp=game.mul(game.perspective(Math.PI/3,1,.1,100),game.lookAt([0,3,8],[0,1,0]));assert(game.project(vp,0,1,0));assert.equal(game.project(vp,0,3,100),null);
console.log('PASS: 39 unique destinations, local characters, all 11 missions, expanded geometry, vehicle controls, 7 navigable race circuits, parking stop, bot completion, and camera.');


// Refinement regressions: persistent loop traversal, collision sweep, road cost, steering and map routing.
for (const route of [game.trafficRoute,game.trafficRoute2]){
  const length=route.reduce((sum,a,i)=>sum+Math.hypot(a[0]-route[(i+1)%route.length][0],a[1]-route[(i+1)%route.length][1]),0);
  for(let d=0;d<length;d+=.35){const p=game.patrol(route,d);assert(game.clearAt(p.x,p.z,1.5),'traffic must remain outside buildings');}
  const before=game.patrol(route,length-.02),after=game.patrol(route,length+.02);
  assert(Math.hypot(before.x-after.x,before.z-after.z)<.05,'traffic does not teleport when looping');
}
const collision={...game.spawn(),vehicle:'car',x:0,z:47};
for(let i=0;i<180;i++)game.step(collision,new Set(['up']),1/30,0,[{x:0,z:36,radius:1.5}]);
assert(collision.z>=39.09,'dynamic vehicle collision must not tunnel');
const swept={x:0,z:0};assert(game.moveSwept(swept,0,10,.54,(x,z)=>z<4));assert(swept.z<4);
const route=game.navigate({x:0,z:47},{x:0,z:-62},.54);
assert(route.length>5&&route.every(p=>game.clearAt(...p,.54)),'navigation avoids static obstacles');
assert(game.roadSurface(0,20)&&!game.roadSurface(16,12));
const car={...game.spawn(),vehicle:'car',speed:15};for(let i=0;i<30;i++)game.step(car,new Set(['up','right']),1/120);
assert(car.steer>0&&car.yaw>0,'steering interpolates');
console.log('PASS: collision sweep, traffic continuity, network-independent navigation, road surface and steering regressions.');

// Voice packs are validated by manifest and loaded on demand, with provisional mappings.
const voiceManifest=JSON.parse(require('node:fs').readFileSync('public/indore-voices/manifest.json','utf8'));
assert.equal(Object.keys(voiceManifest.clips).length,8);
assert.equal(Object.keys(voiceManifest.characters).length,8);
assert.equal(new Set(Object.values(voiceManifest.characters).map(x=>x.clip)).size,8);
assert.equal(game.resolveVoiceClip(voiceManifest,'bhiya').verifiedTranscript,false);
for(const clip of Object.values(voiceManifest.clips)){assert.equal(require('node:fs').statSync('public/indore-voices/'+clip.file).size,clip.bytes);assert(clip.seconds>0);}
for(const id of Object.keys(voiceManifest.characters)){assert(game.characters.some(c=>c.id===id));assert(game.resolveVoiceClip(voiceManifest,id));}
const mockManifest={...voiceManifest,characters:{bhiya:{clip:'163938',caption:'Test caption',start:1,end:3}}};
assert.equal(game.resolveVoiceClip(mockManifest,'bhiya').seconds,2);
assert.equal(game.resolveVoiceClip(mockManifest,'missing'),null);
assert(game.voiceGain(2)>game.voiceGain(10));assert.equal(game.voiceGain(18),0);
let lastMedia,stopped=0,fallbacks=0;
const playback=game.voicePlayback({createAudio:()=>lastMedia={pause(){stopped++;},removeAttribute(){},load(){},play(){return Promise.resolve();}},stopSpeech(){},speechBusy:()=>false,fallback(){fallbacks++;}});
assert.equal(playback.play('bhiya',game.resolveVoiceClip(mockManifest,'bhiya'),false,2),false);
playback.enable(true);assert(playback.play('bhiya',game.resolveVoiceClip(mockManifest,'bhiya'),false,2));assert.equal(playback.activeId(),'bhiya');
assert.equal(playback.play('bhiya',null,true,1),false);playback.update(10);assert(lastMedia.volume<game.voiceGain(2));
playback.enable(false);assert.equal(playback.activeId(),null);assert(stopped>0);
playback.enable(true);playback.play('missing',null,false,1);assert.equal(fallbacks,1);
console.log('PASS: voice pack file integrity, segment resolution, proximity gain, mute, overlap guard and fallback.');
