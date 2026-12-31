const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity;
assert.equal(g.chappanShops.length,14);
assert.equal(g.chappanShops.filter(b=>b.yaw>0).length,7);
for(const b of g.chappanShops){assert(!g.clearAt(b.x,b.z,.3),'solid shop footprint');}
for(const x of [81,87.5])for(let z=-16;z<1;z+=.5){assert(g.clearAt(x,z,.42),'continuous pedestrian corridor '+x+','+z);assert(!g.drivableAt(x,z,.44),'no vehicle inside pedestrian plaza');}
for(let z=-18;z<=2;z++)assert(g.drivableAt(70,z,1.06),'traffic road stays clear');
for(const id of ['chappan','blaster','rinku','deliverybhai','clean3']){const p=g.destinations.find(d=>d.id===id);assert(p&&g.clearAt(p.doorX,p.doorZ,.44),id+' is reachable');}
assert(!g.cityInfill.some(b=>Math.abs(b.x-g.chappanZone.x)<(b.w+g.chappanZone.w)/2&&Math.abs(b.z-g.chappanZone.z)<(b.d+g.chappanZone.d)/2));
const p={x:-10.7,z:72,vehicle:'walk'};
assert(g.inArcade(p));assert.equal(g.arcadeHit(p,0),1);assert.equal(g.arcadeHit(p,Math.PI),-1);
assert.equal(g.arcadeHit(p,0,g.arcadeTargets.map((t,i)=>({...t,until:i===1?123:0}))),-1,'knocked-down target cannot score again');
assert.equal(g.arcadeHit({...p,vehicle:'scooter'},0),-1);assert.equal(g.arcadeHit(g.spawn(),0),-1);assert.equal(g.arcadeHit({x:84.3,z:-8,vehicle:'walk'},0),-1);
assert(!g.drivableAt(p.x,p.z,1.06));
assert(g.weapons.length===2&&g.weapons.every(w=>w.cooldown>0&&w.capacity>0));
for(let i=0;i<g.weapons.length;i++)assert(g.blasterMesh(i).data.length>0&&g.blasterMesh(i).data.every(Number.isFinite));
for(const active of [true,false])assert(g.arcadeTargetMesh(active).data.every(Number.isFinite));
const scene=g.districtMeshes(true).find(c=>c.x===75&&c.z===-22).mesh;
assert(scene.facades.filter(f=>f.tile===12||f.tile===14).length>=14);
const src=fs.readFileSync('components/indore-game.tsx','utf8');
for(const id of ['gali-weapon','gali-aim','gali-fire','gali-reload','gali-swap','gali-reticle'])assert(src.includes('id="'+id+'"'));
console.log('PASS: Chappan plaza: 14 collidable food shops, walkable corridors, no traffic intrusion; distinct game-only arcade, two equipment meshes and range-limited target hits.');
// Exercise the controller in a renderer double: default equipment, navigation, aim, hit,
// ammo/reload and switch, then escape the practice area and verify firing is disabled.
const nodes=new Map(),handlers=new Map(),notices=[];
const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
function node(id){if(!nodes.has(id))nodes.set(id,{id,width:142,height:142,clientWidth:900,clientHeight:600,dataset:{},style:{},hidden:false,textContent:'',getContext:()=>ctx,closest:()=>node('parent'),focus(){},addEventListener(k,f){handlers.set(id+':'+k,f);},removeEventListener(k){handlers.delete(id+':'+k);}});return nodes.get(id);}
let pending=null,clock=1,seq=0;
global.window={matchMedia:()=>({matches:false}),addEventListener(k,f){handlers.set('window:'+k,f);},removeEventListener(k){handlers.delete('window:'+k);}};
global.document={hidden:false,activeElement:null,addEventListener(){},removeEventListener(){}};
global.localStorage={getItem:()=>null,setItem(){}};
global.devicePixelRatio=1;global.requestAnimationFrame=f=>{pending=f;return ++seq;};global.cancelAnimationFrame=()=>{pending=null;};
global.IndoreRender={createRenderer:()=>({cinematic:true,hasPhotoHorizon:true,makeSign(){},upload:m=>({n:m.data.length}),draw(m,...v){assert(m&&v.every(Number.isFinite));},begin(){},end(){},dispose(){}})};
const game=g.mount({dataset:{},querySelector:s=>node(s.slice(1)),querySelectorAll:()=>[]},{onNotice:s=>notices.push(s)});
const realNow=Date.now;Date.now=()=>200000+clock;
function run(n=1){for(let i=0;i<n;i++){assert(pending);let fn=pending;pending=null;clock+=100;fn(clock);}}
function key(k,up=false){handlers.get('window:'+(up?'keyup':'keydown'))({key:k,preventDefault(){}});}
function walk(k,condition,limit){key(k);for(let i=0;i<limit&&condition(game.state());i++)run();key(k,true);run(3);}
try{
 run(2);assert.match(node('gali-weapon').textContent,/Pulse pistol · Equipped/);
 key('g');run();assert(node('gali-fire').hidden);
 key('q');run();assert(notices.some(s=>s.includes('GALI Arcade')));
 walk('s',p=>p.z<71.7,255);walk('a',p=>p.x>-10.55,28);
 const at=game.state();assert(g.inArcade({...at,vehicle:'walk'}),'accessible arcade: '+JSON.stringify(at));
 key('q');run(2);assert(!node('gali-fire').hidden,'aim mode enabled');
 assert.match(node('gali-weapon').textContent,/8\/8/);
 key('g');run(1);assert.match(node('gali-weapon').textContent,/7\/8 · Hits 1/);
 key('x');run();assert.match(node('gali-weapon').textContent,/8\/8/);
 key('2');run();assert.match(node('gali-weapon').textContent,/Foam repeater · 16\/16/);
 walk('s',p=>p.z<77,30);run();assert(node('gali-fire').hidden,'cannot fire outside arcade');key('g');run();assert.match(node('gali-weapon').textContent,/Equipped/);
 console.log('PASS controller: default blaster, walk to practice area, aim, score a target, reload, switch and suppress firing outside the practice area.');
}finally{game.dispose();Date.now=realNow;}
