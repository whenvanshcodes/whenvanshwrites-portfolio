/** Procedural WebGL diorama. No external models, network textures, or rendering dependency. */
export type Vec=[number,number,number];
export type Camera={azimuth:number;elevation:number;zoom:number;target:Vec};
export const initialCamera:Camera={azimuth:Math.PI*.25,elevation:.76,zoom:1,target:[0,0,0]};
export const destinations=[
 {id:'founder',name:'Founder’s desk',kind:'GLASS OFFICE',x:-8,z:-5},
 {id:'data',name:'Data greenhouse',kind:'DATA LAB',x:0,z:-7},
 {id:'observatory',name:'Observatory',kind:'IDEAS',x:8,z:-6},
 {id:'workshop',name:'Skills workshop',kind:'STUDIO',x:-9,z:3},
 {id:'best',name:'Best Work Village',kind:'SELECTED WORK',x:0,z:0},
 {id:'music',name:'Music Village',kind:'RECORD SHOP',x:6,z:1},
 {id:'game',name:'Rally garage',kind:'DRIVE & RACE',x:10,z:6},
 {id:'book',name:'Book nook',kind:'LIBRARY',x:-5,z:7},
 {id:'writing',name:'Writing hut',kind:'WORDS',x:1,z:8},
 {id:'photo',name:'Camera cabin',kind:'GALLERY',x:-11,z:-1},
 {id:'resume',name:'Resume station',kind:'JOURNEY',x:7,z:10},
 {id:'creator',name:'Creator studio',kind:'CREATIVE WORK',x:-1,z:-11},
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
 segment(a:Vec,b:Vec,width:number,c:Vec){const d=unit([b[0]-a[0],0,b[2]-a[2]]),p:Vec=[-d[2]*width/2,0,d[0]*width/2];this.quad([a[0]+p[0],a[1],a[2]+p[2]],[b[0]+p[0],b[1],b[2]+p[2]],[b[0]-p[0],b[1],b[2]-p[2]],[a[0]-p[0],a[1],a[2]-p[2]],c);}
 roof(x:number,y:number,z:number,w:number,d:number,h:number,c:Vec){const a:Vec=[x-w/2,y,z-d/2],b:Vec=[x+w/2,y,z-d/2],cc:Vec=[x+w/2,y,z+d/2],dd:Vec=[x-w/2,y,z+d/2],r1:Vec=[x,y+h,z-d/2],r2:Vec=[x,y+h,z+d/2];this.quad(a,dd,r2,r1,c);this.quad(b,r1,r2,cc,c);this.tri(a,r1,b,c);this.tri(dd,cc,r2,c);}
}
const blue=rgb('537fbb'),glass=rgb('72b6c8'),white=rgb('e4e9e5'),mint=rgb('75b59b'),road=rgb('53677d'),wood=rgb('8e684a'),amber=rgb('fcd68d'),navy=rgb('233a57');
function ring(mesh:Mesh,rx:number,rz:number,width:number,c:Vec,y:number){let prev:Vec=[rx,y,0];for(let i=1;i<=96;i++){const t=i*Math.PI*2/96;const next:Vec=[rx*Math.cos(t),y,rz*Math.sin(t)];mesh.segment(prev,next,width,c);prev=next;}}
function windows(m:Mesh,x:number,z:number,w:number,h:number,d:number,colour=glass){for(let i=-1;i<=1;i++){m.box(x+i*w*.27,.65,z+d/2+.026,w*.19,h*.45,.035,colour,1);}m.box(x,.04,z+d/2+.05,w*.23,.64,.05,navy);}
function building(m:Mesh,id:string,x:number,z:number){const w=id==='best'?4.5:2.5,d=id==='best'?3.4:2.25,h=id==='best'?2:1.55;
 m.prism(x,.035,z,w*.85,.018,rgb('647b68'),16,1,.75);
 m.box(x,.07,z,w+.35,.13,d+.4,rgb('a0b7b5'));
 if(id==='observatory'){m.prism(x,.2,z,1.3,1.25,white,16);m.prism(x,1.45,z,1.45,.38,blue,24,.78);m.prism(x,1.83,z,1.12,.5,blue,24,.15);m.box(x+.25,2.1,z,1.25,.3,.34,navy);m.box(x,.3,z+1.29,.46,.9,.04,glass,1);return}
 if(id==='data'){m.box(x,.2,z,w,1.45,d,glass);m.roof(x,1.65,z,w+.12,d+.12,.65,rgb('98d6d3'));for(let i=-1;i<=1;i++){m.box(x+i*.8,.2,z+d/2+.025,.07,1.45,.06,white);m.box(x-w/2-.03,.2,z+i*.65,.06,1.45,.07,white);}for(let i=0;i<4;i++)m.box(x-1+i*.65,.3,z+.35,.25,.35+i*.18,.25,mint,1);return}
 const walls=id==='writing'||id==='book'?rgb('b89676'):id==='music'?rgb('455b91'):id==='game'?rgb('7e8c9c'):id==='workshop'?rgb('9eabb1'):white;
 m.box(x,.2,z,w,h,d,walls);
 if(id==='founder'||id==='best'||id==='photo'){m.box(x,.2+h,z,w+.23,.16,d+.23,navy);m.box(x,.38,z+d/2+.022,w*.78,h*.74,.045,glass,1);for(let i=-1;i<=1;i++)m.box(x+i*w*.25,.38,z+d/2+.06,.045,h*.74,.055,white);if(id==='best'){m.box(x,.2+h+.16,z,1.6,.65,1.2,blue);m.prism(x,2.98,z,.85,.65,mint,4,.08);}}
 else if(id==='game'){m.box(x,.2+h,z,w+.3,.18,d+.25,navy);m.box(x,.2,z+d/2+.035,1.9,1.15,.055,road);for(let i=0;i<5;i++)m.box(x,.4+i*.18,z+d/2+.067,1.85,.04,.03,rgb('a9bdcb'));}
 else if(id==='music'){m.box(x,.2+h,z,w+.28,.16,d+.28,navy);m.box(x,1.13,z+d/2+.045,w*.86,.3,.04,rgb('a0c8ff'),1);m.prism(x,1.91,z,.6,.14,navy,24);m.prism(x,2.05,z,.2,.035,mint,16,1,1,1);windows(m,x,z,w,h,d,amber);}
 else if(id==='workshop'){m.box(x,.2+h,z,w+.21,.17,d+.2,navy);m.box(x-.8,1.8,z,.35,.9,.4,road);windows(m,x,z,w,h,d,amber);}
 else if(id==='resume'){m.roof(x,.2+h,z,w+.34,d+.32,.7,blue);m.box(x,.2,z+d/2+.7,w+.8,.13,1.4,road);windows(m,x,z,w,h,d);}
 else{m.roof(x,.2+h,z,w+.32,d+.27,.65,id==='writing'?rgb('765245'):blue);m.box(x-.8,1.9,z-.45,.26,.65,.28,wood);windows(m,x,z,w,h,d,amber);}
}
function tree(m:Mesh,x:number,z:number,s=1){m.prism(x,.02,z,.10*s,.65*s,wood,6);m.prism(x,.38*s,z,.53*s,.9*s,mint,8,.12);m.prism(x,.75*s,z,.4*s,.75*s,rgb('467a68'),8,.08);}
export function makeScene(){const m=new Mesh();
 m.prism(0,-1.7,0,15.5,1.2,rgb('425b67'),48,.98,.92);m.prism(0,-.5,0,15.4,.5,rgb('a7bead'),48,1,.92);m.prism(0,-.01,0,15.4,.024,rgb('c0d6bd'),48,1,.92);
 ring(m,11,9,2.1,rgb('b5c2b8'),.031);ring(m,11,9,1.45,road,.042);for(let i=0;i<44;i++){const t=i*2*Math.PI/44;const a:Vec=[11*Math.cos(t),.053,9*Math.sin(t)],b:Vec=[11*Math.cos(t+.065),.053,9*Math.sin(t+.065)];m.segment(a,b,.06,white);}
 const river:Vec[]=[[-15,.042,-3],[-11,.042,-3.3],[-8,.042,-1.8],[-5,.042,-1.2],[-2,.042,2],[1,.042,4],[4,.042,4.5],[7,.042,7],[11,.042,9]];for(let i=1;i<river.length;i++){m.segment(river[i-1],river[i],1.45,rgb('5f9fc6'));m.segment([river[i-1][0],.05,river[i-1][2]-.27],[river[i][0],.05,river[i][2]-.27],.14,rgb('a2d4dd'));}
 for(const d of destinations)building(m,d.id,d.x,d.z);
 for(let i=0;i<58;i++){const t=i*2.399963,r=4+((i*19)%100)/100*10;const x=Math.cos(t)*r,z=Math.sin(t)*r*.86;if(destinations.some(d=>Math.hypot(d.x-x,d.z-z)<2.1))continue;tree(m,x,z,.65+(i%5)*.1);}
 for(let i=0;i<14;i++){const t=i*Math.PI*2/14,x=Math.cos(t)*12.1,z=Math.sin(t)*10.1;m.prism(x,.02,z,.055,.88,navy,6);m.box(x,.88,z,.19,.15,.19,amber,1);}
 m.box(-6,.08,-1.7,2.5,.23,1.2,wood);m.box(7,.08,7,1.8,.23,1.5,wood);
 return new Float32Array(m.data);
}
export function cameraBasis(cam:Camera,aspect:number){const eye:Vec=[Math.cos(cam.azimuth)*Math.cos(cam.elevation),Math.sin(cam.elevation),Math.sin(cam.azimuth)*Math.cos(cam.elevation)];const right=unit(cross([0,1,0],eye)),up=unit(cross(eye,right));const halfH=18/cam.zoom/Math.min(1,aspect/.95);return {eye,right,up,halfH,halfW:halfH*aspect};}
export function project(p:Vec,cam:Camera,aspect:number){const {right,up,halfH,halfW}=cameraBasis(cam,aspect),d=sub(p,cam.target);return {x:.5+dot(d,right)/halfW/2,y:.5-dot(d,up)/halfH/2};}
export function interpolate(a:Camera,b:Camera,t:number):Camera{return {azimuth:a.azimuth+(b.azimuth-a.azimuth)*t,elevation:a.elevation+(b.elevation-a.elevation)*t,zoom:a.zoom+(b.zoom-a.zoom)*t,target:mix(a.target,b.target,t)};}
