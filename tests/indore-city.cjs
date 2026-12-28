const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('public/indore-city.js','utf8');
const model={};vm.createContext(model);vm.runInContext(source,model);
const city=model.IndoreCity;
assert.equal(city.places.length,12);
assert.equal(new Set(city.places.map(p=>p.id)).size,12);
assert.deepEqual(Array.from(city.places,p=>p.id).sort(),['best','book','creator','data','founder','game','music','observatory','photo','resume','workshop','writing']);
for(const p of city.places){
 assert(city.clearAt(p.doorX,p.doorZ,city.vehicles.walk.radius),p.id+' entrance is reachable');
 assert(!city.clearAt(p.x,p.z,.6),p.id+' building has collision');
 assert.equal(city.nearest({x:p.doorX,z:p.doorZ}).id,p.id);
}
for(const vehicle of Object.keys(city.vehicles)){
 const p=city.spawn();p.vehicle=vehicle;
 for(let i=0;i<120;i++)city.step(p,new Set(['up']),1/60);
 assert(p.z<30,vehicle+' moves forward');assert(city.clearAt(p.x,p.z,city.vehicles[vehicle].radius));
 for(let i=0;i<500;i++)city.step(p,new Set(['up']),1/60);
 assert(p.z>=city.bounds.minZ+city.vehicles[vehicle].radius,'no crossing city boundary');
}
let p=city.spawn();p.x=-10;p.z=-7;p.yaw=-Math.PI/2;
for(let i=0;i<240;i++)city.step(p,new Set(['up']),1/60);
assert(city.clearAt(p.x,p.z,.54));assert(p.x>-14,'cannot walk through the bookshop');
const vp=city.mul(city.perspective(Math.PI/3,1,0.2,300),city.lookAt([0,10,20],[0,0,0]));
const pr=city.project(vp,0,0,0);assert(Math.abs(pr[0])<1e-6&&Math.abs(pr[1])<1e-6);
const mesh=city.cityMesh();assert(mesh.data.length>10000&&mesh.data.length%30===0);assert(mesh.data.every(Number.isFinite));assert(mesh.data.length<3000000,'keep GPU geometry under 12 MB');
const html=fs.readFileSync('web/index.html','utf8'),markup=fs.readFileSync('portfolio-markup.ts','utf8');
assert(html.includes('id="indore-city"')&&html.includes('src="indore-city.js"'));
assert(markup.includes('/indore-city.js?v=')&&markup.includes('city-render'));
assert(html.includes('id="viewport"')&&html.includes('src="rally.js"'));
assert(fs.readFileSync('components/portfolio-shell.tsx','utf8').includes('/indore-city.css'));
console.log('PASS 12 portfolio landmarks, navigable entrances, movement, bounds, collision, perspective, finite geometry, legacy rally retained');

function harness(noGL=false){
 let draws=0,visits=[],rafSequence=0,queue=new Map(),focused=null,night=0;
 class ClassList{constructor(){this.set=new Set()}contains(k){return this.set.has(k)}toggle(k,v){if(v===undefined)v=!this.set.has(k);if(v)this.set.add(k);else this.set.delete(k);return v}remove(k){this.set.delete(k)}}
 class Elem{
  constructor(id=''){this.id=id;this.classList=new ClassList();this.listeners={};this.style={};this.dataset={};this.hidden=false;this.children=[];this.value='';this.textContent='';this.tagName='BUTTON';this.attrs={};this.clientWidth=900;this.clientHeight=600;this.width=132;this.height=160;}
  addEventListener(n,fn){(this.listeners[n]??=[]).push(fn)}dispatch(n,extra={}){const e={currentTarget:this,target:this,preventDefault(){},stopImmediatePropagation(){},...extra};for(const f of this.listeners[n]||[])f(e);}
  click(){this.dispatch('click')}append(x){this.children.push(x)}setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k];if(k==='data-held')delete this.dataset.held}
  focus(){focused=this}contains(x){return x===this||this.children.includes(x)||Object.values(elements).includes(x)}getClientRects(){return [{}]}closest(){return main}
 }
 const ids=['indore-city','city-render','city-map','city-enter','city-nearby','city-target','city-vehicle','city-view','city-light','city-fullscreen','city-classic','city-fallback','city-reset','city-visit-target','city-speed','skip-content','notebook','cat','theme','start-driving'];
 const elements=Object.fromEntries(ids.map(id=>[id,new Elem(id)])),host=elements['indore-city'],main=new Elem(),scene=new Elem(),labels=new Elem(),body=new Elem(),modal=elements.notebook,canvas=elements['city-render'];body.classList=new ClassList();
 const noop=()=>{},ctx=new Proxy({},{get:()=>noop,set:()=>true});
 const gl=new Proxy({createShader:()=>({}),createProgram:()=>({}),createBuffer:()=>({}),getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>1,getUniformLocation:(_,n)=>n,uniform1f:(n,v)=>{if(n==='uNight')night=v},drawArrays:()=>draws++},{get:(o,k)=>k in o?o[k]:typeof k==='string'&&k===k.toUpperCase()?1:noop});
 canvas.getContext=()=>noGL?null:gl;canvas.tagName='CANVAS';elements['city-map'].getContext=()=>ctx;elements['city-target'].tagName='SELECT';elements['city-vehicle'].tagName='SELECT';
 host.querySelector=s=>s==='canvas.city-render'?canvas:s==='canvas.city-map'?elements['city-map']:s==='.city-labels'?labels:s==='.city-scene'?scene:elements[s.slice(1)];
 host.querySelectorAll=()=>[];
 elements.theme.addEventListener('click',()=>body.classList.toggle('night'));
 const doc=new Elem();doc.body=body;doc.hidden=false;doc.getElementById=id=>elements[id];doc.createElement=()=>new Elem();Object.defineProperty(doc,'activeElement',{get:()=>focused});
 const win=new Elem();const sandbox={document:doc,devicePixelRatio:1,console:{warn(){}},matchMedia:()=>({matches:false}),requestAnimationFrame:fn=>{let i=++rafSequence;queue.set(i,fn);return i;},cancelAnimationFrame:i=>queue.delete(i),MutationObserver:class{observe(){}},openRoom:(id)=>{visits.push(id);modal.open=true},openMusicHouse:()=>{visits.push('music');modal.open=true}};
 sandbox.window=win;win.matchMedia=sandbox.matchMedia;
 vm.createContext(sandbox);vm.runInContext(source,sandbox);
 function frame(now){const q=[...queue];queue.clear();for(const [,fn] of q)fn(now);}
 return {elements,main,scene,labels,body,modal,canvas,win,frame,visits,get draws(){return draws},get night(){return night}};
}
const h=harness();assert(h.main.classList.contains('indore-active'));assert.equal(h.scene.hidden,false);assert.equal(h.labels.children.length,13);
h.frame(10);assert(h.draws>=16,'static city plus dynamic objects are drawn');
h.elements['city-target'].value='book';h.elements['city-target'].dispatch('change');h.frame(27);h.elements['city-visit-target'].click();assert.equal(h.visits[0],'book');
h.modal.open=false;h.modal.dispatch('close');h.elements['city-light'].click();h.frame(44);assert.equal(h.night,1);
h.elements['city-vehicle'].value='car';h.elements['city-vehicle'].dispatch('change');
h.win.dispatch('keydown',{key:'w'});for(let i=0;i<60;i++)h.frame(60+i*17);h.win.dispatch('keyup',{key:'w'});
assert.match(h.elements['city-speed'].textContent,/\d+ KM\/H/);assert(parseInt(h.elements['city-speed'].textContent)>30);
h.elements['city-classic'].click();assert(!h.main.classList.contains('indore-active'));assert(h.scene.hidden);
h.elements['city-classic'].click();assert(h.main.classList.contains('indore-active'));
const fallback=harness(true);assert(fallback.scene.hidden);assert(!fallback.main.classList.contains('indore-active'));assert.equal(fallback.elements['city-fallback'].hidden,false);
console.log('PASS mocked WebGL/DOM mount, rendering calls, existing room routing, night switch, keyboard vehicle, classic switch and WebGL fallback');
