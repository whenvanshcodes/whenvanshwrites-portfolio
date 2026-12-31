const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=IndoreCity;
const count=m=>m.data.length/30;
for(const type of ['car','sport','auto','scooter','bus','waste']){
  const m=g.streetVehicle(type,'#D9D8CC',2);
  assert.equal(m.wheels.length,type==='scooter'?2:type==='auto'?3:4);
  assert(m.wheels.some(w=>w.steer),'front wheels steer');
  const models=[...m.parts,m.head,m.brake,...m.indicators];
  for(const m of models)assert(m.data.length%30===0&&m.data.every(Number.isFinite));
  assert(models.reduce((s,m)=>s+count(m),0)<1600,'original foreground model is compact');
  for(const w of m.wheels)assert(count(g.wheelMesh(w.r))<300);
}
assert.notDeepEqual(g.streetVehicle('car','#D9D8CC',0).parts[0].data,g.streetVehicle('car','#D9D8CC',2).parts[0].data,'distinct hatchback and SUV silhouettes');
const skins=g.carSkinColors.map((color,i)=>g.streetVehicle('car',color,0,i));
assert.equal(skins.length,6);
for(const model of skins){const meshes=[...model.parts,model.head,model.brake,...model.indicators];assert(meshes.every(m=>m.data.every(Number.isFinite)));assert(meshes.reduce((n,m)=>n+count(m),0)<1600);}
assert.notDeepEqual(skins[0].parts[0].data,skins[3].parts[0].data,'wrap geometry changes with skin');
for(const p of g.characters){
  const hi=g.namedPersonMesh(p),lo=g.namedPersonMesh(p,true);
  assert(count(lo)<count(hi)*.4,'far actors reduce geometry by at least 60%');
  assert(lo.data.every(Number.isFinite));
}
for(const role of ['wave','serve','pour','phone','sweep','repair','chat']){
  for(let t=0;t<10;t+=.17){const pose=g.personGesture(role,t);assert(Object.values(pose).filter(v=>typeof v==='number').every(Number.isFinite));}
  assert.notDeepEqual(g.personGesture(role,1),g.personGesture(role,1,true));
}
const actors=g.streetLifeActors();assert(actors.length>=10&&actors.some(p=>p.nightOnly));
for(const p of actors){assert(g.clearAt(p.x,p.z,.44));if(!p.nightOnly)assert(g.roadDistance(p.x,p.z)>.3);}
const path=g.walkPaths[0],p={...g.pathPose(path,4),path,distance:4,pace:1.2,index:0,phase:0,speed:0};
for(let i=0;i<1000;i++){const old={...p};g.pedestrianStep(p,1/60,i/60,{x:100,z:100},[]);assert(Math.hypot(old.x-p.x,old.z-p.z)<.04,'no pedestrian teleport');}
const old={...p};for(let i=0;i<60;i++)g.pedestrianStep(p,1/60,20,{x:p.x,z:p.z},[]);assert.deepEqual([p.x,p.z],[old.x,old.z]);assert.equal(p.activity,'yield');

// Jump is edge-triggered, lands normally, continues to honor vehicle brake and walls.
const jumper=g.spawn();let peak=0;
for(let i=0;i<90;i++){g.step(jumper,new Set(['brake']),1/60);peak=Math.max(peak,jumper.jumpY);}
assert(peak>.60&&peak<.9);assert.equal(jumper.jumpY,0,'holding Space does not repeatedly jump');
g.step(jumper,new Set(),1/60);g.step(jumper,new Set(['brake']),1/60);assert(jumper.jumpY>0,'release then press again jumps');
const scooter={...g.spawn(),vehicle:'scooter',speed:4,vz:-4};g.step(scooter,new Set(['brake']),1/60);assert.equal(scooter.jumpY,0);assert(scooter.speed<4);
// Nearby opposite-direction walkers used to deadlock on tight parallel lanes.
const narrow=g.loopPath([[0,16],[0,26],[.65,26],[.65,16]],.25);
const makeWalker=(distance,index)=>({...g.pathPose(narrow,distance),path:narrow,distance,index,pace:1.05,phase:0,speed:0});
const a=makeWalker(3,0),b=makeWalker(narrow.total-3.65,1),initial=a.distance;
for(let i=0;i<120;i++){g.pedestrianStep(a,1/60,i/60,{x:90,z:90,vehicle:'walk'},[],[a,b]);g.pedestrianStep(b,1/60,i/60,{x:90,z:90,vehicle:'walk'},[],[a,b]);}
assert(a.distance>initial+1.2,'opposite walking lane no longer blocks movement');
const officer=g.namedPersonMesh({shirt:'#ae996d',skin:'#aa754f',style:'police'},true);
assert(officer.data.length>0&&officer.data.every(Number.isFinite));
assert.notDeepEqual(officer.data,g.namedPersonMesh({shirt:'#ae996d',skin:'#aa754f',style:'shirt'},true).data,'uniform is not just a civilian shirt');
assert(fs.statSync('public/gali-assets/arcade-carbine-hands.webp').size<150*1024);
console.log('PASS: edge-triggered jumping, vehicle braking, opposing walking lanes, original patrol uniform, compact photo HUD.');
assert(fs.statSync('public/gali-assets/indore-market-ambience.mp3').size<125*1024);
const renderer=fs.readFileSync('lib/indore-renderer.js','utf8');assert.match(renderer,/new T\.InstancedMesh/);assert.match(renderer,/instanceMatrix\*galiPosition/);assert.match(renderer,/const grades=/);
console.log('PASS: 6 vehicle classes, distinct body silhouettes, steerable wheels, compact meshes, 16 character LODs, gestures, '+actors.length+' market actors, continuous pedestrian behaviour, instanced renderer and compact ambience.');
// Run real controller frames against a finite-transform renderer double, including
// the draw path for every vehicle, night market, NPC interaction and race.
const nodes=new Map(),handlers=new Map(),storage=new Map(),events=[];
const ctx2=new Proxy({}, {get(o,k){return k in o?o[k]:(()=>{});},set(o,k,v){o[k]=v;return true;}});
function node(id){if(!nodes.has(id))nodes.set(id,{id,width:142,height:142,clientWidth:1024,clientHeight:640,dataset:{},style:{},textContent:'',hidden:false,getContext:()=>ctx2,closest:()=>node('parent'),focus(){},addEventListener(k,f){handlers.set(id+':'+k,f);},removeEventListener(k){handlers.delete(id+':'+k);}});return nodes.get(id);}
const host={dataset:{},querySelector:s=>node(s.slice(1)),querySelectorAll:()=>[]};let pending=null,seq=0,draws=0,frames=0,clock=10,cockpitVisible=false,spriteDraws=0,renderLook=null,envLook=null;
global.window={matchMedia:()=>({matches:false}),addEventListener(k,f){handlers.set('window:'+k,f);},removeEventListener(k){handlers.delete('window:'+k);}};
global.document={hidden:false,activeElement:null,addEventListener(k,f){handlers.set('document:'+k,f);},removeEventListener(k){handlers.delete('document:'+k);}};
global.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
global.devicePixelRatio=1;global.requestAnimationFrame=f=>{pending=f;return ++seq;};global.cancelAnimationFrame=()=>{pending=null;};
global.IndoreRender={photoPeople:true,humanHead:JSON.parse(fs.readFileSync('public/gali-assets/indore-human-head.json','utf8')),createRenderer:()=>({cinematic:true,makePersonSprite:tile=>({sprite:true,tile}),hasPhotoCockpit:true,setCockpit(visible,steer,speed){assert(Number.isFinite(steer)&&Number.isFinite(speed));cockpitVisible=visible;},makeSign(){},upload:m=>({count:m.data.length}),draw(m,...v){assert(m&&v.every(Number.isFinite),'finite visible actor transform');draws++;if(m.sprite)spriteDraws++;},begin(...args){renderLook=args[8];},end(){frames++;},dispose(){}})};
storage.set('gali-look-v1','dream');
const game=g.mount(host,{onEnvironment:e=>{envLook=e.look;},onNPC:id=>events.push(id),onIntroShot:id=>events.push(id),onIntroEnd:()=>events.push('intro-end'),onError:err=>{throw Error(err)}});
function run(n,ms=16.667){for(let i=0;i<n;i++){assert(pending,'frame scheduled');const f=pending;pending=null;clock+=ms;f(clock);}}
assert.equal(host.dataset.look,'dream','restore saved visual style');
assert.equal(envLook,'dream');run(2);assert.equal(renderLook,'dream','dream reaches renderer');
game.setEnvironment({look:'malwa'});run(2);assert.equal(host.dataset.look,'malwa');assert.equal(envLook,'malwa');assert.equal(renderLook,'malwa');assert.equal(storage.get('gali-look-v1'),'malwa');
game.setEnvironment({look:'dream',weather:'rain'});run(2);assert.equal(renderLook,'dream');assert.equal(host.dataset.weather,'rain');
game.setEnvironment({weather:'clear'});run(2);assert.equal(renderLook,'dream','weather does not reset look');
game.setEnvironment({look:'invalid'});run(2);assert.equal(renderLook,'malwa','unknown style falls back safely');
assert.equal(g.normalizeLook(undefined),'malwa');assert.equal(g.normalizeLook('dream'),'dream');
console.log('PASS GALI 17: stored look restored, both visual styles delivered to renderer, weather independent, invalid look normalized.');
function key(k,up=false){handlers.get('window:'+(up?'keyup':'keydown'))({key:k,preventDefault(){}});}
// A checkpoint behind the driver is never presented as 'straight'.
assert.equal(g.checkpointGuide({x:0,z:-60,yaw:0},{x:0,z:-46}).direction,'TURN AROUND');
assert.equal(g.checkpointGuide({x:0,z:-46,yaw:0},{x:34,z:-46}).direction,'RIGHT');
assert.equal(g.checkpointGuide({x:0,z:-46,yaw:0},{x:-34,z:-46}).direction,'LEFT');
assert.equal(g.checkpointGuide({x:0,z:-35,yaw:0},{x:0,z:-46}).direction,'STRAIGHT');
assert(g.districts.find(d=>d.id==='heritage').x>g.districts.find(d=>d.id==='old').x);
assert(g.destinations.find(d=>d.id==='sarafa').x<0);
const human={x:0,z:16,speed:1};assert(g.pedestrianHit(human,7,1,0));assert(human.reaction.fall);human.reaction.time=.7;assert(Math.abs(g.pedestrianReactionPose(human).roll)>1);assert(!g.pedestrianHit(human,7,1,0));human.reaction.time=human.reaction.duration;assert(Math.abs(g.pedestrianReactionPose(human).roll)<.001);
const slow={x:0,z:18};assert(g.pedestrianHit(slow,1.2,1,0));assert(!slow.reaction.fall);
let contacted=false;const car={x:0,z:20,yaw:0,vehicle:'car',vx:0,vz:-10,speed:10};
g.moveBody(car,.4,[{x:0,z:16,vehicle:'walk',onHit:s=>{contacted=s>3.5;}}]);assert(contacted,'vehicle collision invokes pedestrian reaction');
const scooterPed={x:0,z:16,speed:1},scooterBody={x:0,z:20,yaw:0,vehicle:'scooter',vx:0,vz:-6,speed:6};
g.moveBody(scooterBody,.7,[{...scooterPed,vehicle:'walk',onHit:(s,nx,nz)=>{g.pedestrianHit(scooterPed,s,nx,nz,[],'scooter');return !!scooterPed.reaction?.fall;}}]);
assert(scooterPed.reaction?.fall,'real contact solver triggers scooter fall');
g.advancePedestrianReaction(scooterPed,.7,scooterBody);assert(!g.canCollideWithPerson(scooterPed),'fallen NPC does not leave an invisible roadblock');
assert(game.startIntro());run(8);assert.equal(host.dataset.intro,'true');assert(events.some(x=>String(x).includes('RAJWADA')));game.skipIntro();assert(events.includes('intro-end'));assert(game.startIntro());run(115,100);if(pending)run(1,100);assert.equal(host.dataset.intro,'false');assert(events.some(x=>String(x).includes('SARAFA'))&&events.some(x=>String(x).includes('KRISHNAPURA')));game.setPaused(false);assert(game.rideScooter());run(40);assert.equal(host.dataset.riding,'scooter');assert(cockpitVisible);key('f');run(4);game.reset();run(2);assert(!cockpitVisible);
run(4);key('e');run(4);game.stopTalk();key('f');run(4);for(const vehicle of ['car','sport','auto','scooter']){game.setGarage(vehicle,2);key('w');run(16);key('w',true);}
game.startNightTour();run(8);assert.equal(host.dataset.night,'true');
game.startRace({id:'test',startAt:Date.now()-10,mode:'solo',index:0,laps:1,course:'rajwada'});run(30);assert.equal(game.state().raceId,'test');game.endRace();run(4);
game.startRace({id:'cruise',mode:'online',cruise:true,index:0,size:2,laps:1,startAt:Date.now()-10,course:'scooter'});run(4);assert.equal(game.state().vehicle,'scooter');
key('f');run(3);assert.equal(game.state().vehicle,'walk','friends may dismount');
key('z');run(12);assert(game.state().crouch>.9);key('z',true);run(12);
game.setRemote('friend',{raceId:'cruise',x:0,z:49,yaw:0,speed:2,vehicle:'walk',jumpY:.3,crouch:.5,lap:0,gate:0,finish:0,color:1});run(10);
key('f');run(4);assert.equal(game.state().vehicle,'scooter','friends may remount');game.endRace();run(4);
game.reset();run(3);assert(game.startActivity('home'));run(12);assert.match(node('gali-objective').textContent,/RIDE HOME/);assert.equal(game.state().vehicle,'scooter');
game.stopActivity();game.setEnvironment({quality:'battery',weather:'rain'});run(12);assert.equal(host.dataset.weather,'rain');
assert(game.startCoinRun());run(6);assert(game.startActivity('delivery'));run(8);assert.match(node('gali-objective').textContent,/NASHTA DELIVERY/);
assert(game.startActivity('auto'));run(8);assert.equal(game.state().vehicle,'auto');assert.match(node('gali-objective').textContent,/AUTO RIDE/);
game.stopActivity();assert(game.startActivity('cricket'));run(4);assert.match(node('gali-objective').textContent,/GULLY CRICKET/);game.stopActivity();game.dispose();assert(frames>100&&draws>1000&&spriteDraws>0);console.log('PASS: '+frames+' controller frames across free-roam, vehicles, night, race, and dispose (renderer double; no GPU benchmark).');
