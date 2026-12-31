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
assert(g.weapons.length===2&&g.weapons[0].automatic&&g.weapons.every(w=>w.cooldown>0&&w.capacity>0));
assert.deepEqual(g.arenaHit(p,0,0,g.arenaRivals,g.arcadeTargets),{kind:'rival',index:1});
assert.equal(g.arenaHit(p,0,.45,g.arenaRivals,g.arcadeTargets),null,'vertical aiming matters');
assert.equal(g.arenaHit({...p,vehicle:'car'},0,0,g.arenaRivals,g.arcadeTargets),null);
assert.equal(g.arenaHit(g.spawn(),0,0,g.arenaRivals,g.arcadeTargets),null);
assert(g.arenaRivalMesh().data.every(Number.isFinite));
assert.equal(g.arcadeVisual(g.spawn(),0,0,null),null,'arena graphics stay separate');
const city={x:0,z:-52,vehicle:'walk'},citizen={x:0,z:-55,speed:1};
const hit=g.cityPulseHit(city,0,0,[citizen]);assert(hit&&hit.actor===citizen);
assert(g.cityPulseReaction(citizen,city));assert.equal(citizen.reaction.kind,'defeated');assert.equal(citizen.reaction.fall,true);g.advancePedestrianReaction(citizen,.6,city);assert(Math.abs(g.pedestrianReactionPose(citizen).roll)>1);assert(!g.canCollideWithPerson(citizen));g.advancePedestrianReaction(citizen,3,city);assert(!g.visiblePerson(citizen));g.advancePedestrianReaction(citizen,12,city);assert(g.isDefeated(citizen));
assert.equal(g.cityPulseHit(city,0,0,[citizen]),null,'defeated NPC cannot score again');
assert.equal(g.cityPulseHit({...city,vehicle:'car'},0,0,[{x:0,z:-55}]),null);
assert.equal(g.cityPulseHit({x:0,z:-63,vehicle:'walk'},0,0,[{x:0,z:-73}]),null,'buildings block game pulses');
assert(g.cityPulseVisual(city,0,0,hit.point).hit);
for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
 const shot=g.arcadeVisual(p,yaw,.35,null);assert(shot&&!shot.hit);
 for(const [x,y,z] of [shot.from,shot.to]){assert(Math.abs(x-g.arcadeZone.x)<g.arcadeZone.w/2);assert(Math.abs(z-g.arcadeZone.z)<g.arcadeZone.d/2);assert(Number.isFinite(y));}
}
assert(g.arcadeVisual(p,0,0,g.arenaRivals[1]).hit);
for(const type of ['flash','bolt','spark'])assert(g.arcadeFxMesh(type).data.every(Number.isFinite));
for(let i=0;i<g.weapons.length;i++)assert(g.blasterMesh(i).data.length>0&&g.blasterMesh(i).data.every(Number.isFinite));
for(const active of [true,false])assert(g.arcadeTargetMesh(active).data.every(Number.isFinite));
const scene=g.districtMeshes(true).find(c=>c.x===75&&c.z===-22).mesh;
assert(scene.facades.filter(f=>f.tile===12||f.tile===14).length>=14);
const src=fs.readFileSync('components/indore-game.tsx','utf8');
for(const id of ['gali-weapon-photo','gali-police','gali-weapon','gali-aim','gali-fire','gali-reload','gali-swap','gali-reticle'])assert(src.includes('id="'+id+'"'));
console.log('PASS: Chappan plaza: 14 collidable food shops, walkable corridors, no traffic intrusion; distinct game-only arcade, two equipment meshes and range-limited target hits.');
// Exercise the controller in a renderer double: default equipment, navigation, aim, hit,
// ammo/reload and switch, and temporary city NPC pulse reactions.
const nodes=new Map(),handlers=new Map(),notices=[];
const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
function node(id){if(!nodes.has(id))nodes.set(id,{id,width:142,height:142,clientWidth:900,clientHeight:600,dataset:{},style:{},hidden:false,textContent:'',getContext:()=>ctx,closest:()=>node('parent'),focus(){},addEventListener(k,f){handlers.set(id+':'+k,f);},removeEventListener(k){handlers.delete(id+':'+k);}});return nodes.get(id);}
let pending=null,clock=1,seq=0;
global.window={matchMedia:()=>({matches:false}),addEventListener(k,f){handlers.set('window:'+k,f);},removeEventListener(k){handlers.delete('window:'+k);}};
global.document={hidden:false,activeElement:null,pointerLockElement:null,addEventListener(k,f){handlers.set('document:'+k,f);},removeEventListener(k){handlers.delete('document:'+k);},exitPointerLock(){this.pointerLockElement=null;handlers.get('document:pointerlockchange')?.();}};
global.localStorage={getItem:()=>null,setItem(){}};
global.devicePixelRatio=1;global.requestAnimationFrame=f=>{pending=f;return ++seq;};global.cancelAnimationFrame=()=>{pending=null;};
global.IndoreRender={createRenderer:()=>({cinematic:true,hasPhotoHorizon:true,makeSign(){},upload:m=>({n:m.data.length}),draw(m,...v){assert(m&&v.every(Number.isFinite));},begin(){},end(){},dispose(){}})};
const host={dataset:{},querySelector:s=>node(s.slice(1)),querySelectorAll:()=>[]};
node('gali-canvas').requestPointerLock=()=>{document.pointerLockElement=node('gali-canvas');handlers.get('document:pointerlockchange')();return Promise.resolve();};
node('gali-weapon-photo').complete=true;node('gali-weapon-photo').naturalWidth=960;
const game=g.mount(host,{onNotice:s=>notices.push(s)});
const realNow=Date.now;Date.now=()=>200000+clock;
function run(n=1){for(let i=0;i<n;i++){assert(pending);let fn=pending;pending=null;clock+=100;fn(clock);}}
function mouse(name,event={}){handlers.get('gali-canvas:'+name)({pointerType:'mouse',button:0,pointerId:1,clientX:450,clientY:300,preventDefault(){},...event});}
function key(k,up=false){handlers.get('window:'+(up?'keyup':'keydown'))({key:k,preventDefault(){}});}
function walk(k,condition,limit){key(k);for(let i=0;i<limit&&condition(game.state());i++)run();key(k,true);run(3);}
try{
 run(2);assert(node('gali-weapon-photo').hidden,'normal walking keeps the third-person view');
 key(' ');run(3);assert(game.state().jumpY>.4,'Space jumps in the real controller');key(' ',true);run(9);assert.equal(game.state().jumpY,0);
 assert.match(node('gali-weapon').textContent,/GALI rifle · Equipped/);
 assert.equal(host.dataset.mouseLocked,'false','no lock before explicit play');
 game.setPaused(true);game.setPaused(false);run();
 assert.equal(host.dataset.mouseLocked,'true','Play/Resume captures mouse by default');
 mouse('pointermove',{movementX:80,movementY:0});key('w');run(4);key('w',true);run(3);
 assert(game.state().x>g.spawn().x+.15,'mouse look controls walking direction without dragging');
 game.reset();run();
 game.setPaused(true);assert.equal(host.dataset.mouseLocked,'false','menu returns cursor');game.setPaused(false);run();assert.equal(host.dataset.mouseLocked,'true');
 key('q');run();assert(!node('gali-fire').hidden);assert(!node('gali-weapon-photo').hidden,'loaded first-person photo appears while aimed');assert.equal(host.dataset.weaponPhoto,'true');
 for(let i=0;i<5;i++)mouse('pointermove',{movementX:-100,movementY:0});
 run();mouse('pointerdown');mouse('pointerup');run();
 assert.match(node('gali-weapon').textContent,/1 NPC defeats/,'fictional city character defeated');
 assert(notices.some(s=>s.includes('NPC defeated')));assert(!node('gali-police').hidden,'nearby original patrol reacts to disturbance');assert.equal(game.state().policeLevel,1);
 key('x');run();assert.match(node('gali-weapon').textContent,/24\/24/);
 game.reset();run();
 walk('s',p=>p.z<71.7,255);walk('a',p=>p.x>-10.55,28);
 const at=game.state();assert(g.inArcade({...at,vehicle:'walk'}),'accessible arena: '+JSON.stringify(at));
 key('q');run(2);assert(!node('gali-fire').hidden,'aim mode enabled');
 assert.match(node('gali-weapon').textContent,/24\/24/);
 const rival=g.rivalPose(g.arenaRivals[1],(clock-101)/1000),yaw=Math.atan2(rival.x-at.x,at.z-rival.z);
 mouse('pointermove',{movementX:yaw/.0028,movementY:0});run();
 // Browser pointer-lock acquisition, automatic fire while pressed, and release.
 node('gali-canvas').requestPointerLock=()=>{document.pointerLockElement=node('gali-canvas');handlers.get('document:pointerlockchange')();return Promise.resolve();};
 mouse('pointerdown');run(6);assert.equal(document.pointerLockElement,node('gali-canvas'));
 const weapon=node('gali-weapon').textContent;
 assert.match(weapon,/GALI rifle · (?:1[0-9]|2[0-2])\/24/);
 assert.match(weapon,/1 KOs/,'aligned original opponent defeated');
 mouse('pointerup');run(6);assert.equal(node('gali-weapon').textContent,weapon,'release stops automatic fire');
 key('r');run();assert.match(node('gali-weapon').textContent,/24\/24/);
 key('2');run();assert(node('gali-weapon-photo').hidden,'other equipment keeps its own 3D model');assert.match(node('gali-weapon').textContent,/Pulse pistol · 8\/8/);
 document.exitPointerLock();run();assert(node('gali-weapon-photo').hidden);assert(node('gali-reticle').hidden,'pointer lock loss exits aim');
 walk('s',p=>p.z<77,30);run();assert(node('gali-fire').hidden,'lowered equipment after leaving arcade');mouse('pointerdown');mouse('pointerup');run();assert.match(node('gali-weapon').textContent,/NPC defeats/);key('q');run();assert(node('gali-fire').hidden);
 console.log('PASS controller: default mouse capture on resume, unlocked menu, free mouse-look, rifle pre-equipped, automatic firing, simulated opponent defeat, reload, switch, separate arcade scoring and non-graphic fictional NPC defeats.');

}finally{game.dispose();Date.now=realNow;}
