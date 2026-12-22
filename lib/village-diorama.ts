import {roads,buildings,roadDistance,riverPath,ROAD_HALF_WIDTH,waterAt} from './village-drive.ts';
/** Procedural WebGL diorama. No external models, network textures, or rendering dependency. */
export type Vec=[number,number,number];
export type Camera={azimuth:number;elevation:number;zoom:number;target:Vec;perspective?:number};
export const initialCamera:Camera={azimuth:Math.PI*.25,elevation:.76,zoom:1,target:[0,0,0],perspective:.001};
export const destinations=[
 {id:'founder',name:'Founder’s desk',kind:'GLASS OFFICE',x:-19,z:-6},
 {id:'data',name:'Data greenhouse',kind:'DATA LAB',x:-7,z:-14},
 {id:'observatory',name:'Observatory',kind:'IDEAS',x:18,z:-9},
 {id:'workshop',name:'Skills workshop',kind:'STUDIO',x:-18,z:1},
 {id:'best',name:'Best Work Village',kind:'SELECTED WORK',x:2,z:0},
 {id:'music',name:'Music Village',kind:'RECORD SHOP',x:16,z:1},
 {id:'game',name:'Rally garage',kind:'DRIVE & RACE',x:27,z:13},
 {id:'book',name:'Book nook',kind:'LIBRARY',x:-9,z:13},
 {id:'writing',name:'Writing hut',kind:'WORDS',x:4,z:14},
 {id:'photo',name:'Camera cabin',kind:'GALLERY',x:-28,z:-1},
 {id:'resume',name:'Resume station',kind:'JOURNEY',x:9,z:25},
 {id:'creator',name:'Creator studio',kind:'CREATIVE WORK',x:4,z:-25},
] as const;
const rgb=(h:string):Vec=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
const sub=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:Vec):Vec=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n) as Vec};
const mix=(a:Vec,b:Vec,t:number):Vec=>a.map((x,i)=>x+(b[i]-x)*t) as Vec;
export class Mesh{
 data:number[]=[];
 tri(a:Vec,b:Vec,c:Vec,colour:Vec,emission=0){const n=unit(cross(sub(b,a),sub(c,a))),light=.66+.34*Math.max(0,dot(n,unit([-5,9,4])));for(const p of [a,b,c])this.data.push(...p,...colour.map(x=>x*light),emission);}
 quad(a:Vec,b:Vec,c:Vec,d:Vec,colour:Vec,emission=0){this.tri(a,b,c,colour,emission);this.tri(a,c,d,colour,emission);}
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:Vec,e=0){const a:Vec=[x-w/2,y,z-d/2],b:Vec=[x+w/2,y,z-d/2],cc:Vec=[x+w/2,y,z+d/2],dd:Vec=[x-w/2,y,z+d/2];const top=(p:Vec):Vec=>[p[0],p[1]+h,p[2]];this.quad(a,top(a),top(b),b,c,e);this.quad(b,top(b),top(cc),cc,c,e);this.quad(cc,top(cc),top(dd),dd,c,e);this.quad(dd,top(dd),top(a),a,c,e);this.quad(top(a),top(dd),top(cc),top(b),c,e);}
 prism(x:number,y:number,z:number,r:number,h:number,c:Vec,sides=24,topScale=1,depthScale=1,e=0){for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;const p:Vec=[x+Math.cos(a)*r,y,z+Math.sin(a)*r*depthScale],q:Vec=[x+Math.cos(b)*r,y,z+Math.sin(b)*r*depthScale],u:Vec=[x+Math.cos(a)*r*topScale,y+h,z+Math.sin(a)*r*topScale*depthScale],v:Vec=[x+Math.cos(b)*r*topScale,y+h,z+Math.sin(b)*r*topScale*depthScale];this.quad(p,u,v,q,c,e);this.tri([x,y+h,z],v,u,c,e);}}
 segment(a:Vec,b:Vec,width:number,c:Vec,e=0){const d=unit([b[0]-a[0],0,b[2]-a[2]]),p:Vec=[-d[2]*width/2,0,d[0]*width/2];this.quad([a[0]+p[0],a[1],a[2]+p[2]],[b[0]+p[0],b[1],b[2]+p[2]],[b[0]-p[0],b[1],b[2]-p[2]],[a[0]-p[0],a[1],a[2]-p[2]],c,e);}
 roof(x:number,y:number,z:number,w:number,d:number,h:number,c:Vec){const a:Vec=[x-w/2,y,z-d/2],b:Vec=[x+w/2,y,z-d/2],cc:Vec=[x+w/2,y,z+d/2],dd:Vec=[x-w/2,y,z+d/2],r1:Vec=[x,y+h,z-d/2],r2:Vec=[x,y+h,z+d/2];this.quad(a,dd,r2,r1,c);this.quad(b,r1,r2,cc,c);this.tri(a,r1,b,c);this.tri(dd,cc,r2,c);}
}
const lightFrame=rgb('d7e4e7');
const blue=rgb('537fbb'),glass=rgb('72b6c8'),white=rgb('e4e9e5'),mint=rgb('75b59b'),road=rgb('465b62'),wood=rgb('8e684a'),amber=rgb('fcd68d'),navy=rgb('233a57');
function ring(mesh:Mesh,rx:number,rz:number,width:number,c:Vec,y:number){let prev:Vec=[rx,y,0];for(let i=1;i<=96;i++){const t=i*Math.PI*2/96;const next:Vec=[rx*Math.cos(t),y,rz*Math.sin(t)];mesh.segment(prev,next,width,c);prev=next;}}
function smoothRiver(points:readonly (readonly [number,number])[],steps=8){const out:Vec[]=[];for(let i=0;i<points.length-1;i++){const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];for(let j=0;j<steps;j++){const t=j/steps,t2=t*t,t3=t2*t;const sample=(axis:0|1)=>.5*((2*p1[axis])+(-p0[axis]+p2[axis])*t+(2*p0[axis]-5*p1[axis]+4*p2[axis]-p3[axis])*t2+(-p0[axis]+3*p1[axis]-3*p2[axis]+p3[axis])*t3);out.push([sample(0),.012,sample(1)]);}}const end=points[points.length-1];out.push([end[0],.012,end[1]]);return out;}
function windows(m:Mesh,x:number,z:number,w:number,h:number,d:number,colour=glass){for(let i=-1;i<=1;i++){m.box(x+i*w*.27,.65,z+d/2+.026,w*.19,h*.45,.035,colour,1);}m.box(x,.04,z+d/2+.05,w*.23,.64,.05,navy);}
function building(m:Mesh,id:string,x:number,z:number){const w=id==='best'?4.5:2.5,d=id==='best'?3.4:2.25,h=id==='best'?2:1.55;
 m.prism(x,.035,z,w*.85,.018,rgb('647b68'),16,1,.75);
 m.box(x,.07,z,w+.35,.13,d+.4,rgb('a0b7b5'));
 if(id==='observatory'){m.prism(x,.2,z,1.3,1.25,white,16);m.prism(x,1.45,z,1.45,.38,blue,24,.78);m.prism(x,1.83,z,1.12,.5,blue,24,.15);m.box(x+.25,2.1,z,1.25,.3,.34,navy);m.box(x,.3,z+1.29,.46,.9,.04,glass,1);return}
 if(id==='data'){m.box(x,.2,z,w,1.45,d,glass);m.roof(x,1.65,z,w+.12,d+.12,.65,rgb('98d6d3'));for(let i=-1;i<=1;i++){m.box(x+i*.8,.2,z+d/2+.025,.07,1.45,.06,white);m.box(x-w/2-.03,.2,z+i*.65,.06,1.45,.07,white);}for(let i=0;i<4;i++)m.box(x-1+i*.65,.3,z+.35,.25,.35+i*.18,.25,mint,1);return}
 const walls=id==='writing'||id==='book'?rgb('b89676'):id==='music'?rgb('455b91'):id==='game'?rgb('7e8c9c'):id==='workshop'?rgb('9eabb1'):white;
 m.box(x,.2,z,w,h,d,walls);for(const side of [-1,1])for(let i=-1;i<=1;i++){m.box(x+side*(w/2+.025),.63,z+i*d*.27,.04,.65,.33,glass,1);m.box(x+side*(w/2+.049),.61,z+i*d*.27,.025,.035,.38,lightFrame);}
 if(id==='founder'||id==='best'||id==='photo'){m.box(x,.2+h,z,w+.23,.16,d+.23,navy);m.box(x,.38,z+d/2+.022,w*.78,h*.74,.045,glass,1);for(let i=-1;i<=1;i++)m.box(x+i*w*.25,.38,z+d/2+.06,.045,h*.74,.055,white);if(id==='best'){m.box(x,.2+h+.16,z,1.6,.65,1.2,blue);m.prism(x,2.98,z,.85,.65,mint,4,.08);}}
 else if(id==='game'){m.box(x,.2+h,z,w+.3,.18,d+.25,navy);m.box(x,.2,z+d/2+.035,1.9,1.15,.055,road);for(let i=0;i<5;i++)m.box(x,.4+i*.18,z+d/2+.067,1.85,.04,.03,rgb('a9bdcb'));}
 else if(id==='music'){m.box(x,.2+h,z,w+.28,.16,d+.28,navy);m.box(x,1.13,z+d/2+.045,w*.86,.3,.04,rgb('a0c8ff'),1);m.prism(x,1.91,z,.6,.14,navy,24);m.prism(x,2.05,z,.2,.035,mint,16,1,1,1);windows(m,x,z,w,h,d,amber);}
 else if(id==='workshop'){m.box(x,.2+h,z,w+.21,.17,d+.2,navy);m.box(x-.8,1.8,z,.35,.9,.4,road);windows(m,x,z,w,h,d,amber);}
 else if(id==='resume'){m.roof(x,.2+h,z,w+.34,d+.32,.7,blue);m.box(x,.2,z+d/2+.7,w+.8,.13,1.4,road);windows(m,x,z,w,h,d);}
 else{m.roof(x,.2+h,z,w+.32,d+.27,.65,id==='writing'?rgb('765245'):blue);m.box(x-.8,1.9,z-.45,.26,.65,.28,wood);windows(m,x,z,w,h,d,amber);}
}
function tree(m:Mesh,x:number,z:number,s=1){m.prism(x,-.065,z,.12*s,.82*s,rgb('60472d'),7);m.prism(x,.34*s,z,.68*s,.78*s,rgb('194e3b'),9,.62,.82);m.prism(x,.73*s,z,.57*s,.75*s,rgb('276c48'),9,.57,.78);m.prism(x,1.07*s,z,.38*s,.66*s,rgb('438b52'),8,.38,.72);}
function sunflower(m:Mesh,x:number,z:number,s=1){const petal=rgb('ffc83d'),centre=rgb('56391f');m.prism(x,-.065,z,.045,.49*s,rgb('3b7848'),6);for(let i=0;i<14;i++){const a=i*Math.PI*2/14,px=x+Math.cos(a)*.3*s,pz=z+Math.sin(a)*.3*s;m.prism(px,.40*s,pz,.16*s,.055,petal,10,.42,.74);}m.prism(x,.43*s,z,.17*s,.085,centre,12,.9,1);}
export function makeScene(){const m=new Mesh();
 m.box(0,-.4,0,68,.25,62,rgb('648348'),3);
 // Meandering river, a lake and a connected district road network.
 const river:Vec[]=smoothRiver(riverPath);
 for(let i=1;i<river.length;i++){m.segment(river[i-1],river[i],4.1,rgb('c6b887'));m.segment([river[i-1][0],.028,river[i-1][2]],[river[i][0],.028,river[i][2]],3.25,rgb('25a7a2'),2);}
 m.prism(-22,.025,22,5.2,.02,rgb('25a7a2'),38,1,.68,2);
 for(const path of roads)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],p:Vec=[a[0],.04,a[1]],q:Vec=[b[0],.04,b[1]];m.segment(p,q,ROAD_HALF_WIDTH*2+.7,rgb('c4cdc4'));m.segment([p[0],.06,p[2]],[q[0],.06,q[2]],ROAD_HALF_WIDTH*2,road);const length=Math.hypot(q[0]-p[0],q[2]-p[2]);for(let j=0;j<length;j+=1.5){const f=j/length,g=Math.min(1,(j+.65)/length);m.segment([p[0]+(q[0]-p[0])*f,.071,p[2]+(q[2]-p[2])*f],[p[0]+(q[0]-p[0])*g,.071,p[2]+(q[2]-p[2])*g],.07,white);}}
 // Join road strips with rounded asphalt junctions, then connect destination approaches.
 for(const path of roads)for(const [x,z] of path){m.prism(x,.035,z,ROAD_HALF_WIDTH+.35,.015,rgb('c4cdc4'),20);m.prism(x,.056,z,ROAD_HALF_WIDTH,.014,road,20);}
 for(const d of destinations){let px:number=d.x,pz:number=d.z,best=Infinity;for(const path of roads)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((d.x-a[0])*dx+(d.z-a[1])*dz)/(dx*dx+dz*dz))),x=a[0]+dx*t,z=a[1]+dz*t,dist=Math.hypot(x-d.x,z-d.z);if(dist<best){best=dist;px=x;pz=z;}}
 const direction=Math.atan2(pz-d.z,px-d.x),endX=d.x+Math.cos(direction)*2.5,endZ=d.z+Math.sin(direction)*2.5;m.segment([px,.045,pz],[endX,.045,endZ],1.4,rgb('88979a'));m.box(endX,.035,endZ,1.65,.03,1.55,rgb('77878e'));m.box(endX,.071,endZ,.08,.008,1.2,white);building(m,d.id,d.x,d.z);}

 for(let i=0;i<178;i++){const a=i*2.399963,r=5.5+Math.sqrt(i/178)*28,x=Math.cos(a)*r,z=Math.sin(a)*r*.88;if(Math.abs(x)>32||Math.abs(z)>29||buildings.some(([bx,bz])=>Math.hypot(bx-x,bz-z)<3.7)||roadDistance(x,z)<2.5||Math.hypot(x+22,z-22)<6)continue;tree(m,x,z,.68+(i%5)*.22);}
 for(let i=0;i<72;i++){const a=i*2.399963,r=8+Math.sqrt(i/72)*23,x=Math.cos(a)*r+Math.sin(i*1.73)*2,z=Math.sin(a)*r*.82;if(buildings.some(([bx,bz])=>Math.hypot(bx-x,bz-z)<4)||roadDistance(x,z)<2.4||waterAt(x,z)||Math.hypot(x+22,z-22)<6)continue;sunflower(m,x,z,.76+(i%4)*.16);}
 for(const path of roads)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2+1.7;if(roadDistance(x,z)<1.3)continue;m.prism(x,.02,z,.07,1.5,navy,6);m.box(x,1.5,z,.28,.2,.28,amber,1);}
 m.prism(-29,0,-25,3.2,2.2,rgb('91af94'),12,.35);m.prism(28,0,-24,4,3,rgb('8ba68f'),12,.25);
 return new Float32Array(m.data);
}
/** Ground reference used by the 3D car so its tyres meet each rendered surface. */
export function groundHeightAt(x:number,z:number){return waterAt(x,z)?-.02:roadDistance(x,z)<ROAD_HALF_WIDTH+.08?-.005:-.065;}
export function cameraBasis(cam:Camera,aspect:number){const eye:Vec=[Math.cos(cam.azimuth)*Math.cos(cam.elevation),Math.sin(cam.elevation),Math.sin(cam.azimuth)*Math.cos(cam.elevation)];const right=unit(cross([0,1,0],eye)),up=unit(cross(eye,right));const halfH=38/cam.zoom/Math.min(1,aspect/.95);return {eye,right,up,halfH,halfW:halfH*aspect};}
export function project(p:Vec,cam:Camera,aspect:number){const {right,up,halfH,halfW}=cameraBasis(cam,aspect),d=sub(p,cam.target);return {x:.5+dot(d,right)/halfW/2,y:.5-dot(d,up)/halfH/2};}
export function interpolate(a:Camera,b:Camera,t:number):Camera{return {azimuth:a.azimuth+(b.azimuth-a.azimuth)*t,elevation:a.elevation+(b.elevation-a.elevation)*t,zoom:a.zoom+(b.zoom-a.zoom)*t,target:mix(a.target,b.target,t),...((a.perspective!==undefined||b.perspective!==undefined)?{perspective:(a.perspective||0)+((b.perspective||0)-(a.perspective||0))*t}:{})};}

export function drawCar(m:Mesh,x:number,z:number,heading:number,player=false){
 const car=new Mesh(),paint:Vec=player?[.20,.65,.92]:[.23,.43,.9];
 car.box(0,.08,0,.46,.19,.82,paint);car.box(0,.27,-.08,.37,.21,.42,[.12,.23,.36]);car.box(0,.45,-.08,.28,.05,.32,[.65,.86,.98]);
 for(const a of [-1,1])for(const b of [-1,1])car.box(a*.24,.04,b*.25,.12,.17,.19,[.12,.16,.22]);
 car.box(-.13,.17,.414,.10,.07,.025,[.93,.95,.82],1);car.box(.13,.17,.414,.10,.07,.025,[.93,.95,.82],1);
 car.box(-.13,.15,-.414,.10,.07,.025,[.95,.24,.19],1);car.box(.13,.15,-.414,.10,.07,.025,[.95,.24,.19],1);
 const co=Math.cos(heading),si=Math.sin(heading);
 for(let i=0;i<car.data.length;i+=7){const a=car.data[i],b=car.data[i+2];m.data.push(x+a*co+b*si,car.data[i+1],z-a*si+b*co,...car.data.slice(i+3,i+7));}
}
export function makeInterior(id:string){
 const m=new Mesh(),floor=rgb('c5d2d2'),panel=rgb('a9b9c9'),dark=rgb('314b69'),light=rgb('e5edf2');
 m.box(0,-.12,0,7,.2,5.8,rgb('c7b69f'));m.box(0,.08,-2.85,7,3.1,.16,panel);m.box(-3.42,.08,0,.16,3.1,5.8,panel);
 for(let i=0;i<6;i++)m.box(-2.9+i*1.15,.1,0,.04,.015,5.5,dark);
 m.box(1.1,1.05,-2.72,2.8,1.65,.08,glass,1);m.box(1.1,1.05,-2.62,.05,1.65,.05,light);m.box(1.1,1.85,-2.62,2.8,.05,.05,light);
 // Furnished cutaway: baseboards, wall panels, rug, shelving, lamps and plants.
 m.box(0,.08,-2.68,7,.13,.08,light);m.box(-3.28,.08,0,.08,.13,5.8,light);
 m.box(0,.09,.7,4.7,.025,3.4,rgb('7a95a4'));m.box(0,.12,.7,4.3,.015,3,rgb('d6e1df'));
 for(let k=0;k<4;k++){m.box(-3.24,.8+k*.55,-.2,.035,.045,4.8,light);}
 for(const [x,z] of [[2.7,-2],[-2.7,2]]){m.prism(x,.1,z,.25,.46,wood,12,.8);m.prism(x,.55,z,.44,.65,mint,9,.2);}
 m.box(-2.4,.1,-1.85,1.15,.85,.85,dark);m.box(-2.4,.95,-1.85,1.2,.07,.9,wood);m.prism(-2.4,1.02,-1.85,.07,.6,dark,12);m.prism(-2.4,1.6,-1.85,.28,.2,amber,16,.7,1,1);
 m.box(-1.3,1.15,-2.66,.95,.8,.045,navy);m.box(-1.3,1.23,-2.61,.78,.65,.025,mint);
 const desk=(x:number,z:number)=>{m.box(x,.72,z,2.1,.13,1,wood);m.box(x,.13,z+.75,.72,.64,.68,dark);m.box(x,.77,z+1.03,.72,.58,.12,blue);m.box(x+.65,.86,z,.65,.045,.36,light);m.prism(x-.65,.86,z+.16,.1,.18,amber,12);for(const a of [-1,1])for(const b of [-1,1])m.box(x+a*.85,.1,z+b*.36,.13,.62,.13,dark);};
 if(['book','writing'].includes(id)){for(let k=0;k<3;k++){m.box(-2.6, .2+k*.86,-1.8,1.3,.1,1,dark);for(let j=0;j<6;j++)m.box(-3.12+j*.18,.3+k*.86,-1.8,.12,.58,.4,j%2?mint:blue);}desk(.5,-.8);m.box(.5,.85,-.7,.8,.06,.5,light);}
 else if(id==='music'){for(let i=0;i<4;i++){m.box(-2.6+i*1.6,.25,-1.85,1.3,.9,.6,dark);m.box(-2.6+i*1.6,1.15,-1.85,1.1,.1,.55,mint);m.prism(-2.6+i*1.6,1.25,-1.85,.4,.04,navy,24);}desk(.5,.8);m.prism(.5,.9,.8,.34,.05,navy,24);}
 else if(id==='photo'||id==='creator'){for(let i=0;i<4;i++){m.box(-2.6+i*1.65,1.1,-2.66,1.25,1,.07,dark);m.box(-2.6+i*1.65,1.2,-2.57,1.05,.8,.05,i%2?mint:blue);}}
 else if(id==='observatory'){m.prism(0,.15,0,.8,.75,navy,16);m.box(0,.9,0,2.5,.55,.65,blue);m.box(1.4,1.04,0,.3,.3,.45,glass,1);}
 else if(id==='game'){drawCar(m,0,0,.45,true);m.box(-2,.15,-1.4,1,.9,.7,dark);}
 else if(id==='data'){for(let i=0;i<4;i++){m.box(-2+i*1.25,.15,-1.2,1,.4,1,dark);m.box(-2+i*1.25,.55,-1.2,.2,.2+i*.25,.2,mint,1);}}
 else{desk(0,-.9);m.box(0,.85,-.95,1.15,.65,.12,dark);m.box(0,.91,-.87,.94,.48,.03,glass,1);m.box(-2,.2,1.1,1,.7,1,blue);}
 return new Float32Array(m.data);
}
