const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity;
assert.equal(g.pohaCoins.length,40);
assert(g.inPoha(g.pohaSpawn));
assert(g.clearAt(g.pohaSpawn.x,g.pohaSpawn.z,.8));
const route=g.loopPath(g.pohaRoute,2.2);
for(let s=0;s<route.total;s+=.2){
  const p=g.pathPose(route,s);
  assert(g.clearAt(p.x,p.z,.8)&&g.drivableAt(p.x,p.z,.8),'open riding line '+JSON.stringify(p));
}
// Market is not an isolated arcade: all four existing streets connect directly.
assert(g.pohaZone.d>=40&&g.pohaShops.length>=16&&g.pohaIslands.length===2);
for(const [x,z,xx,zz] of [[-62,32,-62,42],[-62,84,-62,76],[-34,58,-62,58],[-70,58,-42.2,58],[-42.2,32,-42.2,42],[-42.2,84,-42.2,76]]){
  for(let t=0;t<=1;t+=.025)assert(g.drivableAt(x+(xx-x)*t,z+(zz-z)*t,.85),'market connection is traversable');
}
for(const [a,b] of g.nala.spans)assert(!g.clearAt(g.nala.x,(a+b)/2,.4),'nala has real collision');
for(const bridge of g.nala.bridges)for(let x=24;x<=33;x+=.2)assert(g.clearAt(x,bridge.z,.85),'traversable bridge deck');
// All vehicles on the arterial roads clear the new water/rail footprints.
for(const path of g.trafficRoutes)for(let d=0;d<path.total;d+=.25){
  const p=g.pathPose(path,d);
  for(const b of g.nalaObstacles)assert(Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),Math.max(0,Math.abs(p.z-b.z)-b.d/2))>=1.55,'new nala does not obstruct traffic');
}
assert(g.streetLifeActors().filter(p=>g.inPoha(p)).length>=24,'dense market customers');
const bag=new Set();
for(const c of g.pohaCoins){
  assert(g.inPoha(c)&&g.clearAt(c.x,c.z,.8));
  assert.deepEqual(g.collectPoha({...c,vehicle:'walk'},bag),[]);
  assert.deepEqual(g.collectPoha({...c,vehicle:'car'},bag),[]);
  assert(g.collectPoha({...c,vehicle:'scooter'},bag).includes(c.id));
  assert.deepEqual(g.collectPoha({...c,vehicle:'scooter'},bag),[]);
}
assert.equal(bag.size,40);
const v={x:-62,z:75,yaw:0,vehicle:'scooter',speed:4};
const p={x:-61.4,z:71.5,speed:1};
assert(g.pedestrianYield(p,v,true));
assert.equal(p.reaction.kind,'yield');assert.equal(p.reaction.fall,false);
p.reaction.time=.85;const pos=g.pedestrianReactionPose(p);
assert(Math.abs(pos.x-p.x)>.5);assert(g.clearAt(pos.x,pos.z,.43));
const behind={x:-62,z:77};assert(g.pedestrianYield(behind,v,true));assert.equal(behind.reaction.kind,'alert');assert.equal(behind.reaction.dx,0);assert(!g.pedestrianYield({x:-62,z:89},v,true));
assert(!g.pedestrianYield({x:-61.4,z:71.5},{...v,vehicle:'walk'},true));
assert(g.pedestrianYield({x:-61.4,z:71.5},v,false));
const jammed={x:-61.4,z:71.5,speed:1};
assert(g.pedestrianYield(jammed,v,true,[],[{x:-61.4,z:71.5,w:10,d:10}]));
assert.equal(jammed.reaction.kind,'alert','when no safe path exists, react in place');
assert.equal(jammed.reaction.dx,0);

// Guard against the original crowd pile-up for a full circuit, not only one coin.
// Match the controller's walkers, customer positions and periodic avoidance scans.
const population=g.walkPaths.flatMap((path,j)=>{
  const count=Math.max(3,Math.min(8,Math.floor(path.total/6.7)));
  return Array.from({length:count},(_,i)=>{const index=j*11+i,distance=(i+.34)*path.total/count;return {path,distance,pace:.82+(index%4)*.14,speed:0,phase:0,index,...g.pathPose(path,distance)};}).filter(g.inPoha);
}).concat(g.streetLifeActors().filter(g.inPoha));
assert(population.length>=55);
const circuitBag=new Set();let blocking=0;
for(let t=0;t<route.total/4+.25;t+=.05){
  const rider={...g.pathPose(route,t*4),vehicle:'scooter',speed:4};
  for(const walker of population)g.advancePedestrianReaction(walker,.05,rider);
  if(Math.round(t/.05)%3===0)for(const walker of population.filter(w=>Math.hypot(w.x-rider.x,w.z-rider.z)<13).sort((a,b)=>Math.hypot(a.x-rider.x,a.z-rider.z)-Math.hypot(b.x-rider.x,b.z-rider.z)))g.pedestrianYield(walker,rider,true,population);
  for(const walker of population){
    if(walker.path)g.pedestrianStep(walker,.05,t,rider,[],population);
    if(g.canCollideWithPerson(walker)&&g.bodyContact(rider,{...g.pedestrianReactionPose(walker),vehicle:'walk'}))blocking++;
  }
  g.collectPoha(rider,circuitBag);
}
assert.equal(circuitBag.size,40);
assert.equal(blocking,0,'no crowd collision along the full coin line');
const hold={x:-61.4,z:71.5,speed:1};assert(g.pedestrianYield(hold,v,true));
for(let i=0;i<100;i++){g.advancePedestrianReaction(hold,.05,v);if(i%3===0)g.pedestrianYield(hold,v,true,[hold]);}
assert.equal(hold.reaction.kind,'yield','NPC waits for the stopped scooter to pass');
assert(Math.abs(g.pedestrianReactionPose(hold).x-v.x)>1.45);
assert(g.pedestrianHit(hold,3,1,0,[],'scooter'),'a yielding NPC can fall on actual impact');
assert(hold.reaction.fall);g.advancePedestrianReaction(hold,.7,v);assert(Math.abs(g.pedestrianReactionPose(hold).roll)>1);assert(!g.canCollideWithPerson(hold));
for(let i=0;i<80;i++)g.advancePedestrianReaction(hold,.05,{...v,x:-80,z:84});
assert(!hold.reaction,'fallen NPC gets back up after the rider leaves');
const recovering={x:-61.4,z:71.5};assert(g.pedestrianYield(recovering,v,true,[],[{x:-61.4,z:71.5,w:10,d:10}]));assert.equal(recovering.reaction.kind,'alert');
assert(g.pedestrianYield(recovering,v,true));assert.equal(recovering.reaction.kind,'yield','blocked NPC retries a free escape');
assert(fs.statSync('public/gali-assets/arcade-shot.mp3').size<20000);
console.log('PASS: full 40-coin path with '+population.length+' active market pedestrians, no crowd obstruction, stationary horn hold, scooter knockdown and recovery.');

for(const horn of ['car','scooter'])assert(fs.statSync('public/gali-assets/'+horn+'-horn.mp3').size<20000);
assert(fs.statSync('public/gali-assets/poha-loop-score.mp3').size<220000);
console.log('PASS: 40 unique scooter coins, continuous clear route, horn and approaching scooter yielding, compact soundtrack');
const nodes=new Map(),handlers=new Map(),notices=[],saved=new Map();
const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
function node(id){if(!nodes.has(id))nodes.set(id,{id,width:142,height:142,clientWidth:900,clientHeight:600,dataset:{},style:{},hidden:false,textContent:'',getContext:()=>ctx,closest:()=>node('parent'),focus(){},addEventListener(k,f){handlers.set(id+':'+k,f);},removeEventListener(k){handlers.delete(id+':'+k);}});return nodes.get(id);}
let pending=null,clock=1,seq=0;
global.window={matchMedia:()=>({matches:false}),addEventListener(k,f){handlers.set('window:'+k,f);},removeEventListener(k){handlers.delete('window:'+k);}};
global.document={hidden:false,activeElement:null,pointerLockElement:null,addEventListener(k,f){handlers.set('document:'+k,f);},removeEventListener(k){handlers.delete('document:'+k);},exitPointerLock(){this.pointerLockElement=null;}};
global.localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
global.devicePixelRatio=1;global.requestAnimationFrame=f=>{pending=f;return ++seq;};global.cancelAnimationFrame=()=>{pending=null;};
global.IndoreRender={createRenderer:()=>({cinematic:true,hasPhotoHorizon:true,makeSign(){},upload:m=>({n:m.data.length}),draw(m,...v){assert(m&&v.every(Number.isFinite));},begin(){},end(){},dispose(){}})};
const game=g.mount({dataset:{},querySelector:s=>node(s.slice(1)),querySelectorAll:()=>[]},{onNotice:s=>notices.push(s)});
function run(n=1){for(let i=0;i<n;i++){assert(pending);const fn=pending;pending=null;clock+=100;fn(clock);}}
function key(k,up=false){handlers.get('window:'+(up?'keyup':'keydown'))({key:k,preventDefault(){}});}
try{
 assert(game.startCoinRun());run(2);
 assert(g.inPoha(game.state()));assert(!node('gali-coin-hud').hidden);
 key('w');key('h');run(18);key('h',true);key('w',true);run(3);
 assert(game.gameProgress().coins>0,'coin pickup persisted: '+JSON.stringify(game.gameProgress()));
 assert([...saved.values()].some(v=>JSON.parse(v).coins>0));
 assert(notices.some(s=>s.includes('Poha Gali')));
 game.setMusic(false);game.setMusic(true);key('c');run(2);key('c',true);
 assert(g.inPoha(game.state()));
 key('f');run(2);key('f',true);assert.equal(game.state().vehicle,'walk');
 key('a');run(4);key('a',true);run(2);key('w');for(let i=0;i<18&&game.state().x< -56.5;i++)run();key('w',true);run(2);
 key('e');run(2);key('e',true);assert(game.tasteFood('food-poha-2'),'actual food counter serves the nearby walking player: '+JSON.stringify(game.state())+' prompt: '+node('gali-interact').textContent);
 assert.equal(game.gameProgress().foodTasted,1);assert(JSON.parse(saved.get('gali-progress-v4')).tasted.includes('food-poha-2'));
 console.log('PASS: playable scooter spawn, HUD, movement, horn action, coin persistence and restart');
}finally{game.dispose();}
