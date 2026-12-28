/* Indore Scenic Route — original procedural WebGL city; no external engine, assets or trackers. */
(function (root) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = s => [parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255];
  const seedRandom = seed => () => {seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;};
  const specs = [
    ['best','Rajwada Plaza','Best Work Village',0,-72,0,23,12,10,'#c0784f','#944c36','palace'],
    ['founder','Vijay Nagar Offices','Founder’s desk',-20,-58,PI/2,15,12,12,'#c9a37c','#428b87','office'],
    ['data','Data Research Centre','Data greenhouse',20,-33,-PI/2,15,12,11,'#a7c5bb','#367a83','lab'],
    ['book','Kitab Ghar','Book nook',-20,-7,PI/2,15,12,8,'#dca76d','#ab5144','books'],
    ['creator','Creator Studio','Creator studio',20,-7,-PI/2,15,12,10,'#d0a3a7','#77558a','studio'],
    ['photo','Camera Gallery','Camera cabin',20,19,-PI/2,15,12,9,'#e4ce9a','#3e7274','photo'],
    ['game','Gali Motor Works','Rally garage',-20,45,PI/2,15,12,7,'#b0b2a2','#c15e38','garage'],
    ['writing','Kavita Café','whenvanshwrites',43,-7,-PI/2,15,11,9,'#d39185','#48695e','cafe'],
    ['observatory','Idea Observatory','Idea observatory',20,-58,-PI/2,15,12,12,'#a6b1c3','#536d91','observatory'],
    ['workshop','Karigar Workshop','Skills workshop',-20,19,PI/2,15,12,8,'#cbb291','#aa7445','workshop'],
    ['resume','Indore Junction','Resume station',-20,-33,PI/2,15,12,8,'#dfb085','#a34e3e','station'],
    ['music','Record Bazaar','Music Village',20,45,-PI/2,15,12,8,'#c2a7bf','#795086','music']
  ];
  const places = specs.map(([id,name,room,x,z,yaw,w,d,h,color,accent,kind]) => ({
    id,name,room,x,z,yaw,w,d,h,color,accent,kind,
    doorX:x+Math.sin(yaw)*(d/2+2.8),doorZ:z+Math.cos(yaw)*(d/2+2.8)
  }));
  const roads = {vertical:[-34,0,34],horizontal:[-46,-20,6,32,58]};
  const obstacles = places.map(p => ({x:p.x,z:p.z,w:Math.abs(Math.cos(p.yaw))*p.w+Math.abs(Math.sin(p.yaw))*p.d,d:Math.abs(Math.sin(p.yaw))*p.w+Math.abs(Math.cos(p.yaw))*p.d}));
  for(const x of [-46,46])for(const z of [-56,-31,-6,19,44])if(!(x>0&&z===-6))obstacles.push({x,z,w:11.1,d:12.2});
  const bounds = {minX:-54,maxX:54,minZ:-64,maxZ:64};
  const vehicles = {
    walk:{speed:8,turn:2.4,radius:.54,label:'On foot'},
    scooter:{speed:18,turn:2.0,radius:.9,label:'Scooter'},
    auto:{speed:14,turn:1.7,radius:1.3,label:'Auto-rickshaw'},
    car:{speed:25,turn:1.55,radius:1.6,label:'City car'}
  };
  const pixel = {id:'pixel',name:'Pixel',room:'Say hello to the village cat',x:9,z:-48,doorX:9,doorZ:-48,h:1};
  const destinations = [...places,pixel];
  function clearAt(x,z,r){
    if(x-r<bounds.minX||x+r>bounds.maxX||z-r<bounds.minZ||z+r>bounds.maxZ)return false;
    return !obstacles.some(b=>Math.hypot(Math.max(Math.abs(x-b.x)-b.w/2,0),Math.max(Math.abs(z-b.z)-b.d/2,0))<r);
  }
  function spawn(){return {x:0,z:36,yaw:0,speed:0,vehicle:'walk',phase:0};}
  function nearest(p,r=7.8){let result=null,dist=r;for(const d of destinations){const n=Math.hypot(d.doorX-p.x,d.doorZ-p.z);if(n<dist){result=d;dist=n;}}return result;}
  function step(p,keys,dt){
    dt=clamp(dt,0,.05);
    const v=vehicles[p.vehicle]||vehicles.walk;
    const f=(keys.has('up')?1:0)-(keys.has('down')?1:0),turn=(keys.has('right')?1:0)-(keys.has('left')?1:0);
    const speedTarget=keys.has('brake')?0:f*v.speed*(f<0?.58:1)*(keys.has('boost')&&p.vehicle==='walk'?1.35:1);
    p.speed=lerp(p.speed,speedTarget,1-Math.exp(-dt*(p.vehicle==='walk'?15:5)));
    const moving=Math.abs(p.speed)>.25;
    if(p.vehicle==='walk'||moving)p.yaw=(p.yaw+turn*v.turn*dt*(p.vehicle==='walk'?1:clamp(Math.abs(p.speed)/4,.25,1)*(p.speed<0?-1:1)))%TAU;
    const x=p.x+Math.sin(p.yaw)*p.speed*dt,z=p.z-Math.cos(p.yaw)*p.speed*dt;
    if(clearAt(x,z,v.radius)){p.x=x;p.z=z;}else if(clearAt(x,p.z,v.radius)){p.x=x;p.speed*=.75;}else if(clearAt(p.x,z,v.radius)){p.z=z;p.speed*=.75;}else p.speed=0;
    p.phase+=Math.abs(p.speed)*dt;
    return p;
  }

  // World-coordinate meshes with flat normals, baked colors and optional light emission.
  class Mesh{
    constructor(){this.data=[];this.tx=0;this.tz=0;this.angle=0;this.colors=new Map();}
    group(x,z,yaw,fn){const prev=[this.tx,this.tz,this.angle];this.tx=x;this.tz=z;this.angle=yaw;fn();[this.tx,this.tz,this.angle]=prev;}
    transf(v){const c=Math.cos(this.angle),s=Math.sin(this.angle);return [v[0]*c+v[2]*s+this.tx,v[1],-v[0]*s+v[2]*c+this.tz];}
    tri(a,b,c,color,glow=0){
      a=this.transf(a);b=this.transf(b);c=this.transf(c);
      const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
      let rgb=this.colors.get(color);if(!rgb){rgb=hex(color);this.colors.set(color,rgb);}
      for(const p of [a,b,c])this.data.push(...p,n[0]/l,n[1]/l,n[2]/l,...rgb,glow);
    }
    quad(a,b,c,d,col,g=0){this.tri(a,b,c,col,g);this.tri(a,c,d,col,g);}
    box(x,y,z,w,h,d,col,g=0){
      const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2];
      const A=[a[0],y+h,a[2]],B=[b[0],y+h,b[2]],C=[c[0],y+h,c[2]],E=[e[0],y+h,e[2]];
      this.quad(a,b,c,e,col,g);this.quad(A,E,C,B,col,g);
      this.quad(e,c,C,E,col,g);this.quad(b,a,A,B,col,g);this.quad(a,e,E,A,col,g);this.quad(c,b,B,C,col,g);
    }
    cylinder(x,y,z,r,h,col,sides=12,rt=r,g=0){
      for(let i=0;i<sides;i++){const a=i/sides*TAU,b=(i+1)/sides*TAU;
        const l=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],m=[x+Math.cos(b)*r,y,z+Math.sin(b)*r],u=[x+Math.cos(a)*rt,y+h,z+Math.sin(a)*rt],v=[x+Math.cos(b)*rt,y+h,z+Math.sin(b)*rt];
        this.quad(l,u,v,m,col,g);this.tri([x,y+h,z],v,u,col,g);this.tri([x,y,z],l,m,col,g);
      }
    }
    ellipsoid(x,y,z,rx,ry,rz,col,g=0,segments=12,rings=7){
      const point=(i,j)=>{const a=i/segments*TAU,p=j/rings*PI-PI/2;return[x+rx*Math.cos(p)*Math.cos(a),y+ry*Math.sin(p),z+rz*Math.cos(p)*Math.sin(a)];};
      for(let j=0;j<rings;j++)for(let i=0;i<segments;i++)this.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),col,g);
    }
    arch(x,y,z,w,h,col,g=0){const r=w/2,cy=y+h-r;this.quad([x-r,y,z],[x+r,y,z],[x+r,cy,z],[x-r,cy,z],col,g);for(let i=0;i<12;i++){const a=i/12*PI,b=(i+1)/12*PI;this.tri([x,cy,z],[x+r*Math.cos(a),cy+r*Math.sin(a),z],[x+r*Math.cos(b),cy+r*Math.sin(b),z],col,g);}}
  }
  const palette=['#e1ae8e','#e0c9a4','#c9bfab','#a7b9af','#cab0af','#dec7ad'];
  function tree(m,x,z,scale=1){
    m.box(x,.035,z,2.4*scale,.04,2.4*scale,'#b3a88a');
    m.cylinder(x,0,z,.19*scale,3.5*scale,'#85664e',8);
    m.ellipsoid(x,3.5*scale,z,1.45*scale,1.65*scale,1.4*scale,'#748c56',0,9,5);
    m.ellipsoid(x+.8*scale,3.6*scale,z+.25*scale,1.2*scale,1.3*scale,1.1*scale,'#8ca36a',0,8,5);
    m.ellipsoid(x-.55*scale,4.35*scale,z-.35*scale,1.15*scale,1.3*scale,1.1*scale,'#9caf71',0,8,5);
  }
  function lamp(m,x,z){m.cylinder(x,0,z,.095,5.6,'#535859',8);m.box(x+.42,5.45,z,.95,.12,.16,'#535859');m.box(x+.85,5.3,z,.36,.16,.35,'#f7d98f',1);}
  function pot(m,x,z){m.cylinder(x,.02,z,.38,.5,'#b5674d',8,.49);m.ellipsoid(x,.85,z,.44,.6,.43,'#73885b',0,8,4);}
  function windowFront(m,x,y,z,w,h,accent,arched=false){
    if(arched){m.arch(x,y,z,w+.28,h+.2,accent);m.arch(x,y+.12,z+.025,w,h,'#55747b',.58);}
    else{m.box(x,y,z,w+.22,h+.19,.13,accent);m.box(x,y+.1,z+.09,w,h,.06,'#557984',.48);}
    m.box(x,y+.01,z+.16,w+.42,.13,.27,'#e9d3b1');m.box(x,y+.1,z+.16,.07,h,.07,'#e2c5a5');
    m.box(x,y+h*.52,z+.16,w,.08,.06,'#e2c5a5');
  }
  function rooftop(m,w,d,h,accent){
    m.box(0,h,0,w+.5,.4,d+.5,accent);
    m.box(0,h+.4,d/2,w,.56,.3,'#e6cbb0');m.box(0,h+.4,-d/2,w,.56,.3,'#e6cbb0');m.box(-w/2,h+.4,0,.3,.56,d,'#e6cbb0');m.box(w/2,h+.4,0,.3,.56,d,'#e6cbb0');
    m.cylinder(-w*.24,h+.4,-d*.22,.72,1.25,'#536d72',12);
    m.cylinder(-w*.24,h+1.65,-d*.22,.75,.13,'#394f52',12,.52);
    m.box(w*.26,h+.4,-d*.25,2.1,1.8,2.1,'#c6b59a');
    m.box(w*.26,h+2.2,-d*.25,2.4,.15,2.4,accent);
    m.box(w*.3,h+.4,d*.26,2.9,.14,1.5,'#647e84');
  }
  function canopy(m,w,z,y,accent){
    for(let i=0;i<10;i++){const x=-w/2+w*(i+.5)/10;m.box(x,y,z,w/10+.015,.16,1.55,i%2? '#f2dfb9':accent);m.box(x,y-.22,z+.75,w/10+.015,.23,.10,i%2?'#f2dfb9':accent);}
    m.cylinder(-w/2+.12,0,z+.68,.065,y,accent,6);m.cylinder(w/2-.12,0,z+.68,.065,y,accent,6);
  }
  function palace(m,p){
    const w=p.w,d=p.d;
    m.box(0,0,0,w+2,.55,d+2,'#cfb18c');m.box(0,.55,0,w,8.4,d,'#bc7557');
    m.box(0,0,d/2+1,w*.37,.19,3.5,'#e1c79e');m.box(0,.19,d/2+.75,w*.36,.2,2.6,'#c6a77f');
    m.arch(0,.49,d/2+.04,4.7,6.4,'#643f39');m.arch(0,.52,d/2+.08,3.7,5.75,'#493b36');
    for(const f of [-1,1]){
      const x=f*(w/2-2.1);m.box(x,.55,0,4.2,11.6,d+.45,'#ce9470');
      m.box(x,12.15,0,4.7,.42,d+.9,'#f0cda5');m.cylinder(x,12.55,0,1.85,.9,'#9b5645',8,1.15);m.cylinder(x,13.45,0,1.15,1.1,'#b87750',8,.1);
      for(let k=0;k<3;k++)windowFront(m,x,2.7+k*2.8,d/2+.28,1.4,1.9,'#f0cda5',true);
      for(let k=0;k<3;k++)windowFront(m,f*(3.8+k*2.1),6.0,d/2+.08,1.4,1.9,'#edc9a0',true);
    }
    for(let i=0;i<3;i++){const y=8.9+i*1.35,ww=w*.59-i*3.3;m.box(0,y,0,ww,1.35,d*.72-i*1.1,'#ce9871');m.box(0,y+1.26,0,ww+.6,.23,d*.72-i*1.1+.6,'#eed0a7');}
    m.cylinder(0,12.9,0,1.55,1.1,'#ba7756',10,.52);m.cylinder(0,14,0,.12,1.45,'#e6c172',8,.04);
    for(let i=-5;i<=5;i++){m.box(i*1.9,.55,d/2+.24,.22,8.2,.35,'#edc9a0');m.box(i*1.9,8.1,d/2+.47,.47,.4,.55,'#efcda9');}
    m.box(0,5.6,d/2+.26,w*.7,.17,.46,'#edc9a0');m.box(0,8.5,d/2+.35,w+.4,.35,.65,'#f0cea2');
  }
  function buildLandmark(m,p){
    m.group(p.x,p.z,p.yaw,()=>{
      if(p.kind==='palace'){palace(m,p);return;}
      const {w,d,h,color,accent,kind}=p,front=d/2;
      m.box(0,0,0,w+1.8,.24,d+2,'#d8c7a3');m.box(0,.24,0,w,h,d,color);
      m.box(0,.24,front+.03,w,.45,.15,accent);
      m.box(0,3.3,front+.12,w+.12,.20,.42,'#f0d1ad');
      for(let level=0;level<Math.max(1,Math.floor((h-3.3)/2.8));level++){
        const yy=4.1+level*2.7;
        if(yy+1.65>h)break;
        for(let i=-2;i<=2;i++){const X=i*(w/6);windowFront(m,X,yy,front+.08,1.42,1.58,accent,kind==='books'||kind==='station'||kind==='cafe');
          if((i===-2||i===2)&&level===0){m.box(X,yy-.12,front+.56,2.15,.16,1.15,'#eee1c5');m.box(X,yy+.67,front+1.09,2.15,.09,.08,accent);for(let j=-4;j<=4;j++)m.box(X+j*.24,yy,front+1.09,.06,.73,.06,accent);}
        }
        m.box(0,yy+1.93,front+.15,w,.12,.37,'#e3c6a9');
      }
      for(const side of [-1,1]){
        for(let i=0;i<3;i++) m.box(side*(w/2+.05),4.1,-d*.3+i*d*.28,.12,1.35,1.4,'#7d9b9c',.4);
        m.box(side*(w/2-.2),.25,front+.17,.25,h-.2,.25,accent);
      }
      // Every building has its own storefront rather than a recolored cottage.
      let doorW=2.35;
      if(kind==='garage'||kind==='workshop'){
        for(const x of [-4.2,4.2]){m.box(x,.28,front+.11,5.0,2.95,.17,'#4e6568');for(let i=0;i<10;i++)m.box(x,.4+i*.275,front+.23,5.0,.045,.07,'#a6b7b2');}
        m.box(0,.24,front+.12,2.2,3,.2,'#735e52');
        for(const x of [-5.8,5.8]){m.cylinder(x,.25,front+1.65,.45,.5,'#3b454a',10);m.cylinder(x,.75,front+1.65,.45,.36,'#3b454a',10);}
      }else if(kind==='office'||kind==='lab'||kind==='studio'){
        m.box(0,.26,front+.12,w*.84,3,.19,accent);
        for(let i=-3;i<=3;i++){m.box(i*w*.105,.45,front+.25,w*.09,2.45,.09,'#648e98',.6);m.box(i*w*.105,.45,front+.32,.07,2.45,.07,'#d4d7c5');}
        m.box(0,.26,front+.36,doorW,2.75,.1,'#294e58');
        m.box(0,3.3,front+.8,w*.78,.22,1.95,accent);
        for(const x of [-w*.37,w*.37])m.box(x,.24,front+1.55,.18,3.10,.16,'#ecdbc2');
      }else{
        m.box(0,.26,front+.13,doorW,2.9,.16,'#5a4439');
        for(const x of [-4.4,4.4]){
          m.box(x,.55,front+.11,4.0,2.35,.18,accent);m.box(x,.72,front+.24,3.65,2.0,.10,'#52747a',.65);
          for(let j=-1;j<=1;j++)m.box(x+j*1.15,.72,front+.31,.08,2,.08,'#e7c8a8');
          if(kind==='books'||kind==='music'){for(let j=0;j<8;j++)m.box(x-1.55+j*.40,.80,front+.38,.25,.6+j%3*.15,.15,palette[j%palette.length]);}
        }
        canopy(m,w*.79,front+1.05,3.45,accent);
      }
      m.box(0,3.62,front+.29,w*.58,.58,.24,accent);
      m.box(0,3.67,front+.43,w*.54,.10,.025,'#e8d4b6');
      for(const x of [-w*.43,w*.43])pot(m,x,front+1.62);
      rooftop(m,w,d,h+.24,accent);
      if(kind==='observatory'){
        m.cylinder(0,h+.62,0,3.2,.8,accent,20);
        m.ellipsoid(0,h+1.25,0,3.2,2.65,3.2,'#c3d0d5',0,24,10);
        m.box(0,h+2.05,.2,.45,2.0,2.3,'#667b8f');m.cylinder(0,h+4,.2,.17,.65,'#d8b878',8);
      }
      if(kind==='station'){
        m.box(0,h+.4,front-1,5.1,2.8,3.1,'#d3aa89');m.box(0,h+3.2,front-1,5.6,.32,3.6,accent);
        m.arch(0,h+.76,front+.57,2.0,1.85,'#f5e9cc');m.box(0,h+1.6,front+.66,.12,.74,.13,'#5b6259');m.box(.35,h+1.6,front+.66,.74,.12,.13,'#5b6259');
      }
      if(kind==='cafe'){
        for(const x of [-4,3]){m.cylinder(x,h+.53,2.9,1.55,.12,'#efd3a3',12);m.cylinder(x,h+.65,2.9,.08,1.5,'#655a4e',8);m.cylinder(x,h+2,2.9,1.8,.44,accent,9,0);}
      }
    });
  }
  function stall(m,x,z,yaw,accent){m.group(x,z,yaw,()=>{
    m.box(0,.05,0,2.9,.95,1.7,'#a77550');m.box(0,1,0,3.0,.18,1.85,'#ead0a1');
    for(const xx of [-1.3,1.3])m.cylinder(xx,1.18,-.58,.07,1.75,'#725c48',6);
    for(let i=0;i<7;i++)m.box(-1.5+(i+.5)*3/7,2.94,0,3/7,.16,2.0,i%2?'#f5dbb4':accent);
    for(let i=0;i<4;i++)m.cylinder(-1.0+i*.48,1.18,.22,.16,.25,['#cf7d44','#d6c15e','#8ba461','#b65d44'][i],8,.2);
    m.box(.9,1.15,-.35,.6,.65,.62,'#587777');
  });}
  function bench(m,x,z){m.box(x,.52,z,2.3,.14,.62,'#865c46');m.box(x,.83,z-.26,2.3,.35,.14,'#865c46');for(const s of [-1,1])m.box(x+s*.82,0,z,.12,.52,.54,'#535b58');}
  function cityMesh(){
    const m=new Mesh(),rnd=seedRandom(46);
    m.box(0,-.32,0,300,.30,300,'#b7a689');m.box(0,-.025,-5,116,.045,158,'#cdbe9f');
    for(const x of roads.vertical){const width=x===0?12:7;m.box(x,.025,-2,width+.9,.075,140,'#e3d1ab');m.box(x,.095,-2,width,.028,140,'#565e60');
      for(let z=-65;z<=65;z+=5)if(roads.horizontal.every(a=>Math.abs(z-a)>4.5))m.box(x,.128,z,.16,.013,2.4,'#d4c4a0');
    }
    for(const z of roads.horizontal){m.box(0,.024,z,111,.071,8,'#e3d1ab');m.box(0,.13,z,110,.022,7,'#565e60');
      for(let x=-52;x<=52;x+=5)if(roads.vertical.every(a=>Math.abs(x-a)>7))m.box(x,.156,z,2.4,.013,.16,'#d4c4a0');
      for(const off of [-1,1]){for(let x=-4.9;x<=5;x+=1.15)m.box(x,.17,z+off*4.8,.70,.018,1.65,'#e0d5bd');}
    }
    // Red sandstone plaza, stepped fountain and landscaped edges.
    m.box(0,.04,-60,24,.19,16,'#c69373');
    for(let x=-10;x<=10;x+=2)for(let z=-65;z<=-54;z+=2)m.box(x,.236,z,1.9,.02,1.9,(x+z)%4===0?'#d9b293':'#cba287');
    for(const x of [-10,10]){m.cylinder(x,.26,-56,2.1,.35,'#a87b61',16);m.cylinder(x,.61,-56,1.64,.10,'#8cbdc0',16);m.cylinder(x,.72,-56,.22,1.1,'#d5c5a4',10);m.cylinder(x,1.82,-56,.63,.18,'#d5c5a4',12);}
    for(const p of places)buildLandmark(m,p);
    for(const x of [-8.5,8.5,-29.5,29.5]){
      for(let z=-43;z<=55;z+=12.5){if(roads.horizontal.some(a=>Math.abs(z-a)<4.6))continue;tree(m,x,z,.8+rnd()*.24);}
      for(let z=-47;z<=61;z+=19)lamp(m,x+(x<0?-.9:.9),z);
    }
    // Background blocks are individually colored Indian flat-roof residences with balconies and tanks.
    for(const x of [-46,46])for(const z of [-56,-31,-6,19,44]){if(x>0&&z===-6)continue;
      const h=5.8+rnd()*5, w=10+rnd()*2,d=9+rnd()*2,col=palette[Math.floor(rnd()*palette.length)];
      m.group(x,z,x<0?PI/2:-PI/2,()=>{m.box(0,.04,0,w,h,d,col);m.box(0,h,0,w+.35,.25,d+.35,'#d8c2a5');
        for(let i=-1;i<=1;i++){windowFront(m,i*w*.27,2.1,d/2+.06,1.3,1.65,'#9e8070');if(h>7)windowFront(m,i*w*.27,5,d/2+.06,1.3,1.6,'#9e8070');}
        m.box(0,.1,d/2+.1,1.7,2.3,.18,'#806d5e');rooftop(m,w,d,h,'#d5b798');
      });
    }
    // Sarafa-style street-food lane, chai carts, flower stalls and benches.
    for(const [x,z,yaw,col] of [[9,-49,-PI/2,'#b35b45'],[-9,-48,PI/2,'#d9a54d'],[9,-24,-PI/2,'#3b8989'],[-9,11,PI/2,'#b85a45'],[9,36,-PI/2,'#9670a2'],[-9,53,PI/2,'#ad7046'],[39,-2,0,'#d0a046']])stall(m,x,z,yaw,col);
    for(const z of [-51,-26,0,26,49]){bench(m,-10.1,z);bench(m,10.1,z);}
    // Railway track behind the station + boundary planting.
    for(let i=-60;i<64;i+=2.5){m.box(-52,.03,i,2.2,.14,.24,'#8b785d');}
    for(const x of [-52.75,-51.25])m.box(x,.17,0,.10,.12,130,'#555c5b');
    for(let z=-66;z<65;z+=8){tree(m,-55,z,.82);tree(m,55,z,.86);}
    // Parked scooters & auto-rickshaws, with no network-supplied art.
    return m;
  }
  function personMesh(shirt='#ca624a',skin='#b98664',player=false){
    const m=new Mesh();m.box(-.22,.02,0,.25,.76,.28,'#41545b');m.box(.22,.02,0,.25,.76,.28,'#41545b');m.box(-.23,0,.05,.30,.12,.47,'#384146');m.box(.23,0,.05,.30,.12,.47,'#384146');
    m.box(0,.77,0,.76,.79,.45,shirt);m.box(-.48,.78,0,.16,.68,.23,shirt);m.box(.48,.78,0,.16,.68,.23,shirt);
    m.ellipsoid(0,1.82,0,.29,.32,.27,skin,0,10,5);m.ellipsoid(0,2.02,.015,.30,.14,.30,'#394049',0,10,4);
    if(player){m.box(0,.91,.265,.48,.54,.15,'#596b5d');m.box(0,1.28,.36,.22,.10,.025,'#ecb75e');}
    return m;
  }
  function wheel(m,x,z,r=.40){
    // Long axle through a stylized tire, box tread plus hub details.
    m.box(x-r*.35,.06,z-r,.28,r*1.6,r*2,'#303a3e');m.box(x-r*.35,.22,z-r*.53,.32,r*.8,r*1.06,'#83918c');
  }
  function vehicleMesh(type,col='#c95648'){
    const m=new Mesh();
    if(type==='scooter'){wheel(m,0,-.87,.38);wheel(m,0,.80,.38);m.box(0,.47,.04,.66,.30,1.18,col);m.box(0,.75,.43,.50,.32,.83,'#26393d');m.box(0,.58,-.67,.58,.85,.41,col);m.box(0,1.46,-.74,1,.10,.12,'#344a4c');m.box(0,1.21,-.91,.36,.20,.08,'#ffe0a0',1);return m;}
    if(type==='auto'){wheel(m,-.65,.65,.42);wheel(m,.85,.65,.42);wheel(m,.12,-.88,.38);m.box(0,.45,.03,1.75,.58,2.65,'#438965');m.box(0,1.0,.4,1.68,.83,1.7,'#e9ba46');m.box(0,1.83,.15,1.85,.23,2.35,'#3b4242');m.box(0,1.08,-.95,1.45,.68,.08,'#648a98');for(const x of [-.72,.72])m.box(x,1.02,-.25,.07,.83,1.45,'#e5b64c');m.box(0,.62,-1.37,.36,.20,.1,'#ffe2a2',1);return m;}
    for(const x of [-1.02,1.16])for(const z of [-1.10,1.09])wheel(m,x,z,.42);
    m.box(0,.4,0,2.0,.69,3.7,col);m.box(0,1.08,.23,1.73,.57,1.74,'#678d9b');m.box(0,1.65,.23,1.82,.13,1.81,col);m.box(0,.49,-1.9,1.94,.15,.14,'#3d5355');m.box(0,.49,1.9,1.94,.15,.14,'#3d5355');
    for(const x of [-.66,.66]){m.box(x,.81,-1.88,.47,.19,.08,'#f7dfaa',1);m.box(x,.80,1.88,.39,.16,.07,'#d9574b',.85);}
    return m;
  }
  function catMesh(){const m=new Mesh();m.ellipsoid(0,.35,0,.32,.28,.56,'#cf8d53');m.ellipsoid(0,.56,-.49,.29,.29,.29,'#d89b5f');for(const x of [-.19,.19])m.cylinder(x,.73,-.45,.12,.25,'#c78a54',5,0);m.box(0,.32,.66,.11,.11,.57,'#c78a54');return m;}

  // Camera math: genuine perspective projection and depth buffer, no 2D painter trick.
  function mul(a,b){const out=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out;}
  function normalize(v){const n=Math.hypot(...v)||1;return v.map(x=>x/n);}
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  function lookAt(eye,target){const z=normalize(eye.map((v,i)=>v-target[i])),x=normalize(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}
  function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);}
  function project(m,x,y,z){const v=[x,y,z,1],a=[0,0,0,0];for(let r=0;r<4;r++)for(let c=0;c<4;c++)a[r]+=m[c*4+r]*v[c];if(a[3]<=0)return null;return [a[0]/a[3],a[1]/a[3],a[2]/a[3]];}
  function renderer(canvas){
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)throw Error('WebGL is unavailable');
    function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
    const vert=shader(gl.VERTEX_SHADER,`
      attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;attribute float aGlow;
      uniform mat4 uVP;uniform vec3 uTranslate;uniform vec2 uRot;uniform float uNight;uniform vec3 uEye;
      varying vec3 vColor;varying float vDist;
      void main(){vec3 p=vec3(uRot.x*aPosition.x+uRot.y*aPosition.z,aPosition.y,-uRot.y*aPosition.x+uRot.x*aPosition.z)+uTranslate;
      vec3 n=vec3(uRot.x*aNormal.x+uRot.y*aNormal.z,aNormal.y,-uRot.y*aNormal.x+uRot.x*aNormal.z);
      float light=max(0.0,dot(n,normalize(vec3(-.7,.95,.45))));
      vec3 day=aColor*(.72+.36*light);
      vec3 dark=aColor*(.38+.48*light)*vec3(.67,.83,1.02);
      dark=mix(dark,vec3(1.0,.72,.32),aGlow*.78);
      vColor=mix(day,dark,uNight);vDist=length(p-uEye);gl_Position=uVP*vec4(p,1.0);}
    `);
    const frag=shader(gl.FRAGMENT_SHADER,`
      precision mediump float;varying vec3 vColor;varying float vDist;uniform vec3 uSky;
      void main(){float fog=smoothstep(75.0,205.0,vDist);gl_FragColor=vec4(mix(vColor,uSky,fog*.9),1.0);}
    `);
    const program=gl.createProgram();gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);
    const attr=['aPosition','aNormal','aColor','aGlow'].map(n=>gl.getAttribLocation(program,n));
    const u=Object.fromEntries(['uVP','uTranslate','uRot','uNight','uEye','uSky'].map(n=>[n,gl.getUniformLocation(program,n)]));
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    function upload(m){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),gl.STATIC_DRAW);return {buffer:b,count:m.data.length/10};}
    function draw(m,x=0,y=0,z=0,yaw=0){gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);const sizes=[3,3,3,1],offsets=[0,12,24,36];for(let i=0;i<4;i++){gl.enableVertexAttribArray(attr[i]);gl.vertexAttribPointer(attr[i],sizes[i],gl.FLOAT,false,40,offsets[i]);}gl.uniform3f(u.uTranslate,x,y,z);gl.uniform2f(u.uRot,Math.cos(yaw),Math.sin(yaw));gl.drawArrays(gl.TRIANGLES,0,m.count);}
    function begin(vp,eye,night){const sky=night?[.11,.17,.27]:[.80,.85,.82];gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.uEye,eye);gl.uniform3fv(u.uSky,sky);gl.uniform1f(u.uNight,night?1:0);}
    return {gl,upload,draw,begin};
  }

  const controlKeys={w:'up',arrowup:'up',s:'down',arrowdown:'down',a:'left',arrowleft:'left',d:'right',arrowright:'right',' ':'brake',shift:'boost'};
  function mount(){
    const host=document.getElementById('indore-city');if(!host)return;
    const canvas=host.querySelector('canvas.city-render'),mini=host.querySelector('canvas.city-map'),mapCtx=mini.getContext('2d'),labels=host.querySelector('.city-labels');
    const scene=host.querySelector('.city-scene'),enter=host.querySelector('#city-enter'),status=host.querySelector('#city-nearby'),targetSelect=host.querySelector('#city-target'),vehicleSelect=host.querySelector('#city-vehicle'),viewButton=host.querySelector('#city-view'),dayButton=host.querySelector('#city-light'),full=host.querySelector('#city-fullscreen'),classic=host.querySelector('#city-classic');
    const main=host.closest('.world-main'),modal=document.getElementById('notebook');
    let r,staticMesh,models,traffic,pedestrians,cat,player=spawn(),keys=new Set(),touchKeys=new Set(),mode='street',yawOffset=0,night=document.body.classList.contains('night'),target='',raf=0,last=0,simTime=0,vp,cam=null,active=false,visible=true,wasOpen=false,contextFailed=false;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const labelButtons=new Map();
    for(const p of destinations){
      const option=document.createElement('option');option.value=p.id;option.textContent=p.name+' · '+p.room;targetSelect.append(option);
      const b=document.createElement('button');b.type='button';b.className='city-pin';b.textContent=p.name;b.title=p.room;b.setAttribute('aria-label','Visit '+p.name+' — '+p.room);b.dataset.cityRoom=p.id;b.hidden=true;labels.append(b);b.addEventListener('click',()=>visit(p,b));labelButtons.set(p.id,b);
    }
    const controls=[...host.querySelectorAll('[data-city-key]')];
    function resetKeys(){keys.clear();touchKeys.clear();player.speed=0;controls.forEach(b=>b.removeAttribute('data-held'));}
    function visit(p,trigger){
      if(modal?.open)return;
      resetKeys();wasOpen=true;if(document.fullscreenElement===host)document.exitFullscreen?.().catch(()=>{});host.classList.remove('city-expanded');
      if(p.id==='music'&&typeof openMusicHouse==='function')openMusicHouse(trigger||enter);
      else if(p.id==='pixel'){document.getElementById('cat')?.click();}
      else if(typeof openRoom==='function')openRoom(p.id,trigger||enter);
      if(!modal?.open)wasOpen=false;
    }
    modal?.addEventListener('close',()=>{if(wasOpen){wasOpen=false;canvas.focus({preventScroll:true});}requestFrame();});
    function setup(){
      r=renderer(canvas);staticMesh=r.upload(cityMesh());const person=r.upload(personMesh('#cf664b','#b57d58',true)),scooter=r.upload(vehicleMesh('scooter','#cf754e')),auto=r.upload(vehicleMesh('auto')),car=r.upload(vehicleMesh('car','#c45d48'));
      models={walk:person,scooter,auto,car};cat=r.upload(catMesh());
      traffic=[{model:r.upload(vehicleMesh('auto')),line:2.6,offset:9,speed:5,dir:1},{model:r.upload(vehicleMesh('car','#73969e')),line:-2.6,offset:35,speed:7,dir:-1},{model:r.upload(vehicleMesh('scooter','#c6a25c')),line:2.2,offset:72,speed:5.5,dir:1},{model:r.upload(vehicleMesh('car','#d7c1a2')),line:-2.4,offset:97,speed:6,dir:-1}];
      pedestrians=Array.from({length:12},(_,i)=>({model:r.upload(personMesh(['#a46a9d','#6a8c83','#d5a256','#a86e55','#7596ba'][i%5],['#bf8c64','#ae7a56','#d4a17b'][i%3])),x:i%2?7.8:-7.8,z:-43+(i*13)%98,speed:.65+(i%3)*.3,dir:i%3===0?-1:1}));
    }
    function classicMode(on){
      resetKeys();active=!on&&!contextFailed;host.classList.remove('city-expanded');const skip=document.getElementById('skip-content');if(skip)skip.href=active?'#city-render':'#viewport';main.classList.toggle('indore-active',active);host.classList.toggle('city-classic-mode',!active);scene.hidden=!active;classic.textContent=active?'Classic village ↗':'Return to 3D city ↗';classic.setAttribute('aria-pressed',String(!active));if(on)requestAnimationFrame(()=>{if(typeof resize==='function')resize();});else requestFrame();
    }
    function fail(){contextFailed=true;classicMode(true);classic.hidden=true;host.querySelector('#city-fallback').hidden=false;cancelAnimationFrame(raf);raf=0;}
    try{setup();}catch(e){console.warn('Indore 3D fallback:',e);fail();return;}
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail();});
    classic.addEventListener('click',()=>classicMode(active));
    document.getElementById('start-driving')?.addEventListener('click',()=>classicMode(true),true);
    window.addEventListener('lab:park',()=>{resetKeys();cancelAnimationFrame(raf);raf=0;});
    window.addEventListener('resize',()=>requestFrame());window.addEventListener('blur',resetKeys);
    document.addEventListener('visibilitychange',()=>{resetKeys();if(!document.hidden)requestFrame();});
    if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)requestFrame();else{resetKeys();cancelAnimationFrame(raf);raf=0;}},{threshold:.05}).observe(host);
    function syncNight(){night=document.body.classList.contains('night');dayButton.textContent=night?'☀ Day':'☾ Night';dayButton.setAttribute('aria-pressed',String(night));}syncNight();
    const observer=new MutationObserver(()=>{syncNight();if(shouldRender())requestFrame();else{resetKeys();cancelAnimationFrame(raf);raf=0;}});observer.observe(document.body,{attributes:true,attributeFilter:['class']});
    if('ResizeObserver'in window)new ResizeObserver(()=>requestFrame()).observe(scene);
    function shouldRender(){return active&&visible&&!document.hidden&&!document.body.classList.contains('professional-mode')&&!document.body.classList.contains('entry-choice-open')&&!document.body.classList.contains('driving')&&!!host.getClientRects().length;}
    function requestFrame(){if(!raf&&shouldRender()){last=0;raf=requestAnimationFrame(frame);}}
    function focused(){return host.contains(document.activeElement)&&!modal?.open&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)&&active&&shouldRender();}
    window.addEventListener('keydown',e=>{if(!focused())return;const k=e.key.toLowerCase();if(controlKeys[k]){if(k===' '&&document.activeElement!==canvas)return;e.preventDefault();e.stopImmediatePropagation();keys.add(controlKeys[k]);requestFrame();}
      else if(k==='e'){e.preventDefault();e.stopImmediatePropagation();const p=nearest(player);if(p)visit(p,enter);}
      else if(k==='c'){e.preventDefault();e.stopImmediatePropagation();toggleView();}else if(k==='escape'&&host.classList.contains('city-expanded')){host.classList.remove('city-expanded');full.textContent='Full screen';requestFrame();}
    },true);
    window.addEventListener('keyup',e=>{const k=controlKeys[e.key.toLowerCase()];if(k)keys.delete(k);},true);
    host.addEventListener('focusout',()=>requestAnimationFrame(()=>{if(!host.contains(document.activeElement))resetKeys();}));
    controls.forEach(b=>{const k=b.dataset.cityKey;function set(e){e.preventDefault();canvas.focus({preventScroll:true});b.setPointerCapture?.(e.pointerId);touchKeys.add(k);b.dataset.held='true';requestFrame();}function unset(){touchKeys.delete(k);b.removeAttribute('data-held');}b.addEventListener('pointerdown',set);for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,unset);});
    let drag=null;canvas.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{if(!drag)return;yawOffset=clamp(yawOffset+(e.clientX-drag.x)*.009,-PI,PI);drag.x=e.clientX;requestFrame();});
    for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,()=>drag=null);
    function toggleView(){mode=mode==='street'?'overview':'street';cam=null;viewButton.textContent=mode==='street'?'City map':'Street view';viewButton.setAttribute('aria-pressed',String(mode==='overview'));requestFrame();}
    viewButton.addEventListener('click',toggleView);
    dayButton.addEventListener('click',()=>{const theme=document.getElementById('theme');if(theme)theme.click();else document.body.classList.toggle('night');syncNight();requestFrame();});
    vehicleSelect.addEventListener('change',()=>{const t=vehicleSelect.value;if(!vehicles[t])return;if(!clearAt(player.x,player.z,vehicles[t].radius)){vehicleSelect.value=player.vehicle;status.textContent='Move into the road to switch vehicles.';return;}resetKeys();player.vehicle=t;canvas.focus({preventScroll:true});});
    targetSelect.addEventListener('change',()=>{target=targetSelect.value;canvas.focus({preventScroll:true});requestFrame();});
    host.querySelector('#city-reset').addEventListener('click',()=>{const v=player.vehicle;player=spawn();player.vehicle=v;cam=null;yawOffset=0;resetKeys();canvas.focus({preventScroll:true});requestFrame();});
    enter.addEventListener('click',()=>{const p=nearest(player);if(p)visit(p,enter);});
    host.querySelector('#city-visit-target').addEventListener('click',e=>{const p=destinations.find(d=>d.id===target);if(p)visit(p,e.currentTarget);});
    host.querySelector('#city-visit-target').disabled=true;
    full.addEventListener('click',async()=>{try{if(document.fullscreenElement===host)await document.exitFullscreen();else if(host.requestFullscreen)await host.requestFullscreen();else host.classList.toggle('city-expanded');}catch{host.classList.toggle('city-expanded');}full.textContent=document.fullscreenElement===host||host.classList.contains('city-expanded')?'Exit full screen':'Full screen';requestFrame();});
    document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement===host?'Exit full screen':'Full screen';requestFrame();});
    function drawMini(){
      const W=mini.width,H=mini.height;mapCtx.clearRect(0,0,W,H);mapCtx.fillStyle='#172d32';mapCtx.fillRect(0,0,W,H);
      const f=(x,z)=>[W/2+x*(W-18)/116,8+(z+80)*(H-16)/150],stroke=(a,b,color,lw)=>{mapCtx.beginPath();mapCtx.moveTo(...f(...a));mapCtx.lineTo(...f(...b));mapCtx.strokeStyle=color;mapCtx.lineWidth=lw;mapCtx.stroke();};
      roads.vertical.forEach(x=>stroke([x,-66],[x,66],'#587071',x===0?7:4));roads.horizontal.forEach(z=>stroke([-53,z],[53,z],'#587071',4));
      for(const p of places){const [x,z]=f(p.x,p.z);mapCtx.fillStyle=target===p.id?'#f7cf84':'#bba38b';mapCtx.fillRect(x-3,z-3,6,6);}
      const goal=destinations.find(p=>p.id===target);if(goal){mapCtx.setLineDash([3,3]);stroke([player.x,player.z],[goal.doorX,goal.doorZ],'#f2cf80',1.4);mapCtx.setLineDash([]);}
      const [x,z]=f(player.x,player.z);mapCtx.save();mapCtx.translate(x,z);mapCtx.rotate(player.yaw);mapCtx.beginPath();mapCtx.moveTo(0,-6);mapCtx.lineTo(4,4);mapCtx.lineTo(0,2);mapCtx.lineTo(-4,4);mapCtx.closePath();mapCtx.fillStyle='#f9d17f';mapCtx.fill();mapCtx.restore();
      mapCtx.font='bold 10px system-ui';mapCtx.fillStyle='#f6d79e';mapCtx.fillText('N',W/2-3,12);
    }
    function frame(now){
      raf=0;if(!shouldRender())return;
      const dt=last?clamp((now-last)/1000,0,.05):0;last=now;
      const paused=document.body.classList.contains('paused')||reduced||modal?.open;
      if(!modal?.open){step(player,new Set([...keys,...touchKeys]),dt);if(!paused)simTime+=dt;}
      const dpr=Math.min(devicePixelRatio||1,1.6),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const a=player.yaw+yawOffset, mobile=canvas.clientWidth<550;
      const overviewScale=mobile?1.45:1.12;const eye=mode==='overview'?[65*overviewScale*Math.sin(a+.7),118*overviewScale,65*overviewScale*Math.cos(a+.7)-4]:[player.x-Math.sin(a)*(mobile?18:23),mobile?15:18,player.z+Math.cos(a)*(mobile?18:23)];
      const look=mode==='overview'?[0,0,-4]:[player.x+Math.sin(a)*7,3.8,player.z-Math.cos(a)*7];
      if(!cam||reduced)cam={eye,look};else{const t=dt?1-Math.exp(-dt*7):1;cam.eye=cam.eye.map((v,i)=>lerp(v,eye[i],t));cam.look=cam.look.map((v,i)=>lerp(v,look[i],t));}
      vp=mul(perspective((mobile?65:54)*PI/180,w/h,.27,310),lookAt(cam.eye,cam.look));
      r.begin(vp,cam.eye,night);r.draw(staticMesh);
      r.draw(cat,pixel.x,.12,pixel.z,0);
      for(const t of traffic){const z=-50+((t.offset+simTime*t.speed)%105);r.draw(t.model,t.line,.15,t.dir===1?z:-z,t.dir===1?PI:0);}
      for(const p of pedestrians){const z=-50+((p.z+50+simTime*p.speed)%105);r.draw(p.model,p.x,.15,p.dir===1?z:-z,p.dir===1?PI:0);}
      const bob=player.vehicle==='walk'&&!paused?Math.abs(Math.sin(player.phase*2.2))*.105*Math.min(1,Math.abs(player.speed)):0;r.draw(models[player.vehicle],player.x,.17+bob,player.z,-player.yaw);
      const near=nearest(player);enter.disabled=!near;
      const goal=destinations.find(p=>p.id===target);host.querySelector('#city-visit-target').disabled=!goal;
      const nearbyText=near?'Nearby: '+near.name:goal?goal.name+' · '+Math.round(Math.hypot(goal.doorX-player.x,goal.doorZ-player.z))+' m':'Explore a landmark or select a destination.';
      if(status.textContent!==nearbyText)status.textContent=nearbyText;
      const speed=host.querySelector('#city-speed');speed.textContent=player.vehicle==='walk'?'WALK':Math.round(Math.abs(player.speed)*3.6)+' KM/H';
      for(const p of destinations){const b=labelButtons.get(p.id),q=project(vp,p.x,p.h+(p.id==='best'?5.8:p.id==='observatory'?4.9:2.1),p.z),distance=Math.hypot(p.x-player.x,p.z-player.z);
        const show=q&&Math.abs(q[0])<.93&&Math.abs(q[1])<.82&&q[2]<1&&(mode==='overview'||distance<48||p.id===target);
        b.hidden=!show;if(show){b.style.left=((q[0]+1)*50)+'%';b.style.top=((1-q[1])*50)+'%';b.classList.toggle('pin-target',p.id===target);b.classList.toggle('pin-near',near?.id===p.id);}
      }
      drawMini();
      // Keep idle/reduced-motion sessions cheap; interactions continue rendering on demand.
      if(shouldRender()&&(!paused||keys.size||touchKeys.size||Math.abs(player.speed)>.04||(!reduced&&!modal?.open&&Math.hypot(...cam.eye.map((v,i)=>v-eye[i]))>.04)))raf=requestAnimationFrame(frame);
    }
    classicMode(false);
    document.addEventListener('click',()=>{if(shouldRender())requestFrame();},true);
    canvas.addEventListener('focus',requestFrame);
    // When classic mode is selected, the regular map keeps using its existing keyboard/focus behavior.
  }
  root.IndoreCity={places,destinations,roads,bounds,vehicles,spawn,step,clearAt,nearest,project,perspective,lookAt,mul,cityMesh};
  if(typeof document!=='undefined')mount();
})(globalThis);
