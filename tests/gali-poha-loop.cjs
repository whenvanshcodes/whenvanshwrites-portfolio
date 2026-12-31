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
 console.log('PASS: playable scooter spawn, HUD, movement, horn action, coin persistence and restart');
}finally{game.dispose();}
