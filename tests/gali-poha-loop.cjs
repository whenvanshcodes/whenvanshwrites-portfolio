const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity;
assert.equal(g.pohaCoins.length,22);
assert(g.inPoha(g.pohaSpawn));
assert(g.clearAt(g.pohaSpawn.x,g.pohaSpawn.z,.8));
const route=g.loopPath(g.pohaRoute,2.2);
for(let s=0;s<route.total;s+=.2){
  const p=g.pathPose(route,s);
  assert(g.clearAt(p.x,p.z,.8)&&g.drivableAt(p.x,p.z,.8),'open riding line '+JSON.stringify(p));
}
const bag=new Set();
for(const c of g.pohaCoins){
  assert(g.inPoha(c)&&g.clearAt(c.x,c.z,.8));
  assert.deepEqual(g.collectPoha({...c,vehicle:'walk'},bag),[]);
  assert.deepEqual(g.collectPoha({...c,vehicle:'car'},bag),[]);
  assert(g.collectPoha({...c,vehicle:'scooter'},bag).includes(c.id));
  assert.deepEqual(g.collectPoha({...c,vehicle:'scooter'},bag),[]);
}
assert.equal(bag.size,22);
const v={x:-62,z:75,yaw:0,vehicle:'scooter',speed:4};
const p={x:-61.4,z:71.5,speed:1};
assert(g.pedestrianYield(p,v,true));
assert.equal(p.reaction.kind,'yield');assert.equal(p.reaction.fall,false);
p.reaction.time=.85;const pos=g.pedestrianReactionPose(p);
assert(Math.abs(pos.x-p.x)>.5);assert(g.clearAt(pos.x,pos.z,.43));
assert(!g.pedestrianYield({x:-62,z:77},v,true));
assert(!g.pedestrianYield({x:-61.4,z:71.5},{...v,vehicle:'walk'},true));
assert(g.pedestrianYield({x:-61.4,z:71.5},v,false));
assert(fs.statSync('public/gali-assets/poha-loop-score.mp3').size<220000);
console.log('PASS: 22 unique scooter coins, continuous clear route, horn and approaching scooter yielding, compact soundtrack');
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
 assert(notices.some(s=>s.includes('Poha Loop')));
 game.setMusic(false);game.setMusic(true);key('c');run(2);key('c',true);
 assert(g.inPoha(game.state()));
 console.log('PASS: playable scooter spawn, HUD, movement, horn action, coin persistence and restart');
}finally{game.dispose();}
