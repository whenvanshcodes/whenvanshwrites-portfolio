const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=IndoreCity;
assert.equal(g.shopPoints.length,30);
for(const p of g.shopPoints){assert(g.clearAt(p.x,p.z,.54));assert(g.snacks[p.id]);assert(p.reply&&p.voice);}
assert.equal(new Set(g.shopPoints.map(p=>p.id)).size,30);
assert(g.streetProps.length>=6);
for(const p of g.streetProps){assert(g.clearAt(p.x,p.z,.55));assert(g.roadDistance(p.x,p.z)>.2);}
const lunch=[0,55,110].map(t=>g.cityEventAt(t));
assert.equal(new Set(lunch.map(p=>p.id)).size,3);
for(const p of lunch)assert(g.clearAt(p.x,p.z,.54));
for(const [theme,name] of [['rangpanchami','Rangpanchami Gair'],['ganesh','Ganesh Utsav'],['diwali','Diwali lights']])assert.equal(g.cityEventAt(110,{festival:true,festivalTheme:theme}).name,name);
const walker=(keys)=>{const p={...g.spawn(),x:0,z:24};for(let i=0;i<60;i++)g.step(p,new Set(keys),1/60);return p;};
const walking=walker(['up']),running=walker(['up','boost']),crouching=walker(['up','crouch']);
assert(running.speed>walking.speed*1.4);assert(crouching.speed<walking.speed*.5&&crouching.crouch===1);
g.step(crouching,new Set(['brake','crouch']),1/60);assert.equal(crouching.jumpY||0,0);
const brake=wet=>{const p={...g.spawn(),vehicle:'car',x:0,z:24,speed:12,vz:-12,wet};for(let i=0;i<20;i++)g.step(p,new Set(['brake']),1/60);return p;};
assert(brake(true).speed>brake(false).speed);
const player={x:0,z:16,vehicle:'walk'},npc={x:2,z:16,phase:0,speed:1};
assert(g.civilianAlarm(npc,player,'wary'));assert.equal(npc.reaction.kind,'wary');npc.reaction.time=.65;
assert(Math.hypot(g.pedestrianReactionPose(npc).x-player.x,g.pedestrianReactionPose(npc).z-player.z)>2);
assert(g.civilianAlarm(npc,player,'panic'));npc.reaction.time=1.1;
const displaced=g.pedestrianReactionPose(npc);assert(Math.hypot(displaced.x,displaced.z-16)>3);assert(g.clearAt(displaced.x,displaced.z,.35));
g.advancePedestrianReaction(npc,6,player);assert(!npc.reaction);
assert(!g.civilianAlarm({...npc,police:true},player,'panic'));
const heat={level:3,remaining:14,contact:.2};g.policeHeatStep(heat,13.5);assert.equal(heat.level,3);g.policeHeatStep(heat,.5);assert.deepEqual(heat,{level:0,remaining:0,contact:0});
const patrol={x:0,z:24,yaw:0,phase:0,speed:0};
for(let i=0;i<30;i++){const old={...patrol};g.patrolApproach(patrol,player,1/60);assert(g.clearAt(patrol.x,patrol.z,.37));assert(Math.hypot(patrol.x-old.x,patrol.z-old.z)<=.049);}
assert(patrol.z<23);
let broken=false;const car={x:0,z:20,yaw:0,vehicle:'car',vx:0,vz:-7,speed:7};
g.moveBody(car,.5,[{x:0,z:16,vehicle:'prop',radius:.4,onHit:s=>{broken=s>1.25;return broken;}}]);assert(broken);
console.log('PASS GALI 14: 30 reachable food counters, safe prop placement and impact, rotating neighbourhood events, festival themes, sprint/crouch, wet braking, crowd response/recovery and time-limited arcade patrol.');
