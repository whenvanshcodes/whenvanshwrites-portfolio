const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity,instant=h=>Date.UTC(2026,11,31,h,0);
assert.equal(g.cityLight('local',instant(7)).night,0,'12:30 IST daylight');
assert.equal(g.cityLight('local',instant(21)).night,1,'02:30 IST night');
assert(g.cityLight('local',instant(13)).gold>.8,'18:30 IST golden hour');
assert.equal(g.cityLight('morning',0).dawn,1);
const appearance=[...g.cityMesh(true,true).facades,...g.districtMeshes(true).flatMap(c=>c.mesh.facades)];
assert(appearance.filter(f=>f.tile>=12).length>=35,'photographic storefronts across districts');
assert.equal(new Set(appearance.filter(f=>f.tile>=12&&f.tile<20).map(f=>f.tile)).size,8,'all 8 shop and quarter tiles');
const image=fs.readFileSync('public/gali-assets/indore-shopfronts.webp');assert.equal(image.toString('ascii',8,12),'WEBP');assert(image.length<420*1024);
for(const theme of ['rangpanchami','diwali','ganesh']){const mesh=g.festivalMesh(theme);assert(mesh.data.length>0&&mesh.data.length/30<2000&&mesh.data.every(Number.isFinite));}
const adda=g.destinations.find(p=>p.id==='adda');assert(adda&&g.clearAt(adda.x,adda.z,.54)&&g.marketCarts.some(c=>c.district==='adda'));
const trace=[{x:2,z:50,yaw:3.1,t:0},{x:2,z:45,yaw:-3.1,t:1000},{x:2,z:40,yaw:0,t:2000}];
assert(g.validRideTrace(trace));assert(!g.validRideTrace([{...trace[0]}, {...trace[1],x:120}]));assert(!g.validRideTrace([trace[0],trace[0]]));
const mid=g.rideSample(trace,500);assert.equal(mid.z,47.5);assert(Math.abs(mid.yaw-Math.PI)<.001,'angles interpolate across wrap');assert.equal(g.rideSample(trace,3000),null);
assert(g.validatedGhosts({'scooter:1':{time:2000,trace}})['scooter:1']);
const f=g.photoFraming({x:0,z:20,yaw:0,vehicle:'scooter'},{angle:90,height:4,fov:38});assert.equal(f.fov,38);assert(f.eye.every(Number.isFinite)&&f.look.every(Number.isFinite));
const nodes=new Map(),handlers=new Map(),storage=new Map([['gali-progress-v4',JSON.stringify({ghosts:{'scooter:1':{time:2000,trace}}})]]);
const ctx=new Proxy({}, {get(o,k){return k in o?o[k]:(()=>{});},set(o,k,v){o[k]=v;return true;}});
let tracksStopped=false;const stream={getTracks:()=>[{stop(){tracksStopped=true;}}]};
function node(id){if(!nodes.has(id))nodes.set(id,{id,width:142,height:142,clientWidth:390,clientHeight:800,dataset:{},style:{},textContent:'',hidden:false,getContext:()=>ctx,toDataURL:()=> 'data:image/jpeg;base64,TEST',captureStream:()=>stream,closest:()=>node('parent'),focus(){},addEventListener(k,f){handlers.set(id+':'+k,f);},removeEventListener(k){handlers.delete(id+':'+k);}});return nodes.get(id);}
const host={dataset:{},querySelector:s=>node(s.slice(1)),querySelectorAll:()=>[]};
let pending=null,seq=0,clock=1,frames=0,cameraFov=0,ghostDraws=0,photoURL='',lastProgress;
global.window={matchMedia:()=>({matches:false}),addEventListener(k,f){handlers.set('window:'+k,f);},removeEventListener(k){handlers.delete('window:'+k);}};
global.document={hidden:false,activeElement:null,createElement:()=>node('capture'),addEventListener(k,f){handlers.set('document:'+k,f);},removeEventListener(k){handlers.delete('document:'+k);}};
global.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};global.devicePixelRatio=1;global.requestAnimationFrame=f=>{pending=f;return ++seq;};global.cancelAnimationFrame=()=>{pending=null;};
global.MediaRecorder=class {
 static isTypeSupported(){return true;}
 constructor(){this.state='inactive';this.mimeType='video/webm';}
 start(){this.state='recording';}
 stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['mock encoder frames'],{type:this.mimeType})});this.onstop?.();}
};
global.IndoreRender={createRenderer:()=>({cinematic:true,hasPhotoHorizon:true,hasPhotoCockpit:true,makePersonSprite:()=>({}),setCockpit(){},makeSign(){},upload:m=>({ghost:m.material==='ghost'}),draw(m,...v){assert(m&&v.every(Number.isFinite));if(m.ghost)ghostDraws++;},begin(vp,eye,night,wet,look,fov){assert(eye.every(Number.isFinite)&&look.every(Number.isFinite));cameraFov=fov;},end(){frames++;},dispose(){}})};
const game=g.mount(host,{onPhoto:url=>{photoURL=url;},onProgress:p=>lastProgress=p,onError:err=>{throw Error(err);}});
function run(n,ms=16.667){for(let i=0;i<n;i++){assert(pending,'frame scheduled');const f=pending;pending=null;clock+=ms;f(clock);}}
(async()=>{
 run(2);assert.equal(lastProgress.ghosts['scooter:1'],2000);
 game.capturePhoto({angle:90,height:4,fov:38,filter:'warm'});run(1);assert(photoURL.startsWith('data:image/jpeg'));assert.equal(cameraFov,38,'photo lens works in portrait');
 game.setEnvironment({festival:true,festivalTheme:'diwali',time:'evening'});run(1);assert.equal(host.dataset.festival,'diwali');
 game.startRace({id:'ghost',startAt:Date.now()-200,mode:'solo',course:'scooter',index:0,laps:1,ghost:true});run(3);assert(ghostDraws>0,'ghost draws without adding collision');
 game.endRace();game.startRace({id:'social',startAt:Date.now()+4500,mode:'online',index:0,course:'scooter',size:2,laps:1,cruise:true});run(8);
 assert(node('gali-race-hud').hidden&&node('gali-countdown').hidden,'group cruise has no timer');assert.match(node('gali-objective').textContent,/FREE RIDE/);
 game.setPaused(true);run(1);game.capturePhoto({angle:0,height:3,fov:50,filter:'mono'});run(1);assert.equal(cameraFov,50);
 game.endRace();game.setPaused(true);run(1);const recording=game.recordReplay(trace,'scooter');for(let i=0;i<105&&pending;i++)run(1,100);const blob=await recording;assert(blob.size>0&&tracksStopped,'replay uses encoder and stops stream');game.dispose();
 console.log('PASS GALI 5: shop textures, 3 festivals, IST light, Apna Adda, timed ghost interpolation/render, portrait camera, no-timer cruise and mocked 3D replay encoder ('+frames+' frames).');
})().catch(e=>{console.error(e);process.exitCode=1;});
