/* GALI / Indore — original browser-native open-world game. Procedural meshes and shaders. */
(function (root) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = s => [parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255];
  const seedRandom = seed => () => {seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;};
  const specs = [
    ['best','Rajwada Plaza','Best Work Village',0,-72,0,23,12,10,'#c0784f','#944c36','palace'],
    ['founder','Vijay Nagar Offices','Founder’s desk',-20,-58,PI/2,15,12,12,'#dfae68','#2f9a98','office'],
    ['data','Data Research Centre','Data greenhouse',20,-33,-PI/2,15,12,11,'#b5dfc9','#257d9f','lab'],
    ['book','Kitab Ghar','Book nook',-20,-7,PI/2,15,12,8,'#f3b955','#b64437','books'],
    ['creator','Creator Studio','Creator studio',20,-7,-PI/2,15,12,10,'#efa7ae','#9d4c8d','studio'],
    ['photo','Camera Gallery','Camera cabin',20,19,-PI/2,15,12,9,'#f8d58c','#277e84','photo'],
    ['game','Gali Motor Works','Rally garage',-20,45,PI/2,15,12,7,'#ead8b3','#da7034','garage'],
    ['writing','Kavita Café','whenvanshwrites',43,-7,-PI/2,15,11,9,'#f09f86','#528b58','cafe'],
    ['observatory','Idea Observatory','Idea observatory',20,-58,-PI/2,15,12,12,'#b7d6e6','#4276a4','observatory'],
    ['workshop','Karigar Workshop','Skills workshop',-20,19,PI/2,15,12,8,'#f0c290','#c46435','workshop'],
    ['resume','Indore Junction','Resume station',-20,-33,PI/2,15,12,8,'#ecc091','#aa483a','station'],
    ['music','Record Bazaar','Music Village',20,45,-PI/2,15,12,8,'#c9b6ed','#7652bc','music']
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
    walk:{speed:5.5,turn:2.4,radius:.54,label:'On foot'},
    scooter:{speed:18,turn:2.0,radius:.9,label:'Scooter'},
    auto:{speed:14,turn:1.7,radius:1.3,label:'Auto-rickshaw'},
    car:{speed:26,turn:1.65,radius:1.6,label:'City car'}
  };
  const pixel = {id:'pixel',name:'Pixel',room:'Say hello to the village cat',x:9,z:-48,doorX:9,doorZ:-48,h:1};
  const destinations = [...places,pixel];
  function clearAt(x,z,r){
    if(x-r<bounds.minX||x+r>bounds.maxX||z-r<bounds.minZ||z+r>bounds.maxZ)return false;
    return !obstacles.some(b=>Math.hypot(Math.max(Math.abs(x-b.x)-b.w/2,0),Math.max(Math.abs(z-b.z)-b.d/2,0))<r);
  }
  function spawn(){return {x:0,z:47,yaw:0,speed:0,vehicle:'walk',phase:0,nitro:1};}
  function nearest(p,r=7.8){let result=null,dist=r;for(const d of destinations){const n=Math.hypot(d.doorX-p.x,d.doorZ-p.z);if(n<dist){result=d;dist=n;}}return result;}
  function step(p,keys,dt,cameraYaw=p.yaw){
    dt=clamp(dt,0,.05);
    const v=vehicles[p.vehicle]||vehicles.walk;
    const f=(keys.has('up')?1:0)-(keys.has('down')?1:0),turn=(keys.has('right')?1:0)-(keys.has('left')?1:0);
    let x=p.x,z=p.z;
    if(p.vehicle==='walk'){
      const length=Math.hypot(f,turn);
      const target=length?v.speed*(keys.has('boost')?1.65:1):0;
      if(length){
        const dx=(Math.sin(cameraYaw)*f+Math.cos(cameraYaw)*turn)/length,dz=(-Math.cos(cameraYaw)*f+Math.sin(cameraYaw)*turn)/length;
        const want=Math.atan2(dx,-dz),delta=Math.atan2(Math.sin(want-p.yaw),Math.cos(want-p.yaw));
        p.yaw+=delta*(1-Math.exp(-dt*16));p.speed=lerp(p.speed,target,1-Math.exp(-dt*12));
        x+=dx*p.speed*dt;z+=dz*p.speed*dt;
      }else p.speed=0;
    }else{
      const target=keys.has('brake')?0:f*v.speed*(f<0?.38:1)*(keys.has('boost')&&p.nitro>0&&f>0?1.32:1);
      const acceleration=keys.has('brake')?12:f?3.3:1.8;
      p.speed=lerp(p.speed,target,1-Math.exp(-dt*acceleration));
      p.nitro=clamp((p.nitro??1)+(keys.has('boost')&&f>0?-.32:.135)*dt,0,1);
      if(Math.abs(p.speed)>.2)p.yaw=(p.yaw+turn*v.turn*dt*clamp(Math.abs(p.speed)/5,.18,1)*(p.speed<0?-1:1))%TAU;
      x+=Math.sin(p.yaw)*p.speed*dt;z-=Math.cos(p.yaw)*p.speed*dt;
    }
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
    m.box(x,.035,z,2.4*scale,.04,2.4*scale,'#b3a88a');m.ellipsoid(x+.48*scale,.03,z-.39*scale,1.52*scale,.018,1.39*scale,'#999c72',0,12,3);
    m.cylinder(x,0,z,.19*scale,3.5*scale,'#85664e',8);
    m.ellipsoid(x,3.5*scale,z,1.45*scale,1.65*scale,1.4*scale,'#5d954b',0,9,5);
    m.ellipsoid(x+.8*scale,3.6*scale,z+.25*scale,1.2*scale,1.3*scale,1.1*scale,'#7cae4e',0,8,5);
    m.ellipsoid(x-.55*scale,4.35*scale,z-.35*scale,1.15*scale,1.3*scale,1.1*scale,'#adc65e',0,8,5);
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
      m.box(.82,.015,-.68,w+2.8,.035,d+2.5,'#bda981');m.box(0,0,0,w+1.8,.24,d+2,'#ead8b8');m.box(0,.24,0,w,h,d,color);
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
  function bunting(m,z){
    const cols=['#c65342','#e9b554','#f0e1b8','#558d85','#db8c52'];
    for(const x of [-8.2,8.2]){m.cylinder(x,.14,z,.09,6.6,'#665f53',7);m.box(x-.2,6.44,z,.4,.12,.14,'#665f53');}
    for(let i=0;i<18;i++){
      const x=-8.2+i*16.4/18,nx=x+16.4/18,yy=x=>6.7-.73*(1-(x/8.2)**2),a=yy(x),b=yy(nx),c=(x+nx)/2;
      m.tri([x+.12,a-.09,z],[nx-.12,b-.09,z],[c,Math.min(a,b)-.63,z],cols[i%cols.length]);
      m.quad([x,a,z],[nx,b,z],[nx,b-.035,z],[x,a-.035,z],'#726a58');
    }
  }
  function bench(m,x,z){m.box(x,.52,z,2.3,.14,.62,'#865c46');m.box(x,.83,z-.26,2.3,.35,.14,'#865c46');for(const s of [-1,1])m.box(x+s*.82,0,z,.12,.52,.54,'#535b58');}
  function cityMesh(){
    const m=new Mesh(),rnd=seedRandom(46);
    m.box(0,-.32,0,300,.30,300,'#b6ba8b');m.box(0,-.025,-5,116,.045,158,'#dcbf91');
    for(const x of roads.vertical){const width=x===0?12:7;m.box(x,.025,-2,width+.9,.075,140,'#e3d1ab');m.box(x,.095,-2,width,.028,140,'#525e64');
      for(let z=-65;z<=65;z+=5)if(roads.horizontal.every(a=>Math.abs(z-a)>4.5))m.box(x,.128,z,.16,.013,2.4,'#d4c4a0');
    }
    for(const z of roads.horizontal){m.box(0,.024,z,111,.071,8,'#e3d1ab');m.box(0,.13,z,110,.022,7,'#525e64');
      for(let x=-52;x<=52;x+=5)if(roads.vertical.every(a=>Math.abs(x-a)>7))m.box(x,.156,z,2.4,.013,.16,'#d4c4a0');
      for(const off of [-1,1]){for(let x=-4.9;x<=5;x+=1.15)m.box(x,.17,z+off*4.8,.70,.018,1.65,'#e0d5bd');}
    }
    // Red sandstone plaza, stepped fountain and landscaped edges.
    m.box(0,.04,-60,24,.19,16,'#c69373');
    for(let x=-10;x<=10;x+=2)for(let z=-65;z<=-54;z+=2)m.box(x,.236,z,1.9,.02,1.9,(x+z)%4===0?'#d9b293':'#cba287');
    for(const x of [-10,10]){m.cylinder(x,.26,-56,2.1,.35,'#a87b61',16);m.cylinder(x,.61,-56,1.64,.10,'#8cbdc0',16);m.cylinder(x,.72,-56,.22,1.1,'#d5c5a4',10);m.cylinder(x,1.82,-56,.63,.18,'#d5c5a4',12);}
    for(const p of places)buildLandmark(m,p);
    for(const z of [-51,-19,7,33])bunting(m,z);
    for(let z=-48;z<-29;z+=3.4){stall(m,-9.7,z,PI/2,z%2?'#b74e3f':'#e0a63c');stall(m,9.7,z,-PI/2,z%2?'#218e90':'#c58440');}
    // Painted kerb stones, a bus shelter and vendor-cluster details in the market street.
    for(const z of [-48,-23,3,29,55])for(const x of [-6.7,6.7])for(let i=0;i<5;i++)m.box(x,.16,z+i*.56,.35,.16,.52,i%2?'#ded0ad':'#535a58');
    m.group(11.6,30,-PI/2,()=>{for(const x of [-1.8,1.8])m.box(x,.13,0,.11,2.8,.15,'#59716b');m.box(0,2.93,.15,4,.2,2.15,'#577e78');m.box(0,.7,-.75,3.5,.13,.53,'#ae7857');m.box(0,.18,-1,3.5,2.65,.13,'#c9cebd');});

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
    // Landmark square, painted median plantings, low walls and regional sandstone details.
    for(const x of [-11,11]){for(let k=0;k<4;k++){m.cylinder(x,.25,-67+k*2.6,.19,1.2,'#d8a775',9);m.ellipsoid(x,1.6,-67+k*2.6,.27,.38,.27,'#d89359',0,10,5);}}
    for(let z=-47;z<=58;z+=7){if(roads.horizontal.every(a=>Math.abs(z-a)>4.9)){m.box(-6.9,.14,z,.34,.22,2.2,'#e7d8b6');m.box(6.9,.14,z,.34,.22,2.2,'#e7d8b6');}}
    // Soft distant skyline adds depth without downloading a skybox or textures.
    const distant=['#acb7a7','#b5b6ab','#c6b7a7','#aebdc0','#c3bda8'];
    for(let i=0;i<22;i++){
      const x=-103+i*10+rnd()*3,z=-96-rnd()*17,h=5+rnd()*15,w=6+rnd()*4;
      m.box(x,-.02,z,w,h,7+rnd()*4,distant[i%distant.length]);m.box(x,h-.1,z,w+.4,.25,8,'#c0b7a6');
      if(i%3===0)m.box(x,h+.08,z,2.4,2.4,2.0,'#b3b7ac');
    }
    for(let i=0;i<7;i++){const x=-110+i*33,z=-115-rnd()*22,y=22+rnd()*9;m.ellipsoid(x,y,z,8+rnd()*6,1.9+rnd()*1.2,3.6,'#e4e9df',0,10,5);m.ellipsoid(x+4,y+.65,z,5.1,2.25,3.7,'#e9eee5',0,10,5);}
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
    const w=.28,cy=r;
    for(let i=0;i<16;i++){const a=i/16*TAU,b=(i+1)/16*TAU;
      const l=[x-w/2,cy+Math.cos(a)*r,z+Math.sin(a)*r],n=[x-w/2,cy+Math.cos(b)*r,z+Math.sin(b)*r],q=[x+w/2,n[1],n[2]],p=[x+w/2,l[1],l[2]];
      m.quad(l,n,q,p,'#252b31');m.tri([x-w/2,cy,z],n,l,'#39444a');m.tri([x+w/2,cy,z],p,q,'#39444a');
      const rr=r*.58;const a1=[x+w/2+.01,cy+Math.cos(a)*rr,z+Math.sin(a)*rr],a2=[x+w/2+.01,cy+Math.cos(b)*rr,z+Math.sin(b)*rr];m.tri([x+w/2+.01,cy,z],a1,a2,'#a6b1ad');
      m.tri([x-w/2-.01,cy,z],[x-w/2-.01,a2[1],a2[2]],[x-w/2-.01,a1[1],a1[2]],'#a6b1ad');
    }
  }
  function vehicleMesh(type,col='#c95648'){
    const m=new Mesh();
    if(type==='scooter'){wheel(m,0,-.87,.38);wheel(m,0,.80,.38);m.box(0,.47,.04,.66,.30,1.18,col);m.box(0,.75,.43,.50,.32,.83,'#26393d');m.box(0,.58,-.67,.58,.85,.41,col);m.box(0,1.46,-.74,1,.10,.12,'#344a4c');m.box(0,1.21,-.91,.36,.20,.08,'#ffe0a0',1);return m;}
    if(type==='auto'){wheel(m,-.65,.65,.42);wheel(m,.85,.65,.42);wheel(m,.12,-.88,.38);m.box(0,.45,.03,1.75,.58,2.65,'#438965');m.box(0,1.0,.4,1.68,.83,1.7,'#e9ba46');m.box(0,1.83,.15,1.85,.23,2.35,'#3b4242');m.box(0,1.08,-.95,1.45,.68,.08,'#648a98');for(const x of [-.72,.72])m.box(x,1.02,-.25,.07,.83,1.45,'#e5b64c');m.box(0,.62,-1.37,.36,.20,.1,'#ffe2a2',1);return m;}
    for(const x of [-1.02,1.02])for(const z of [-1.10,1.09])wheel(m,x,z,.42);
    const ring=(y,w,l,b)=>[[-w+b,y,-l],[w-b,y,-l],[w,y,-l+b],[w,y,l-b],[w-b,y,l],[-w+b,y,l],[-w,y,l-b],[-w,y,-l+b]];
    const rings=[ring(.36,.89,1.83,.25),ring(.55,1.07,1.95,.26),ring(.91,1.07,1.9,.26),ring(1.10,.94,1.75,.27)];
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<8;i++)m.quad(rings[j][i],rings[j][(i+1)%8],rings[j+1][(i+1)%8],rings[j+1][i],col);
    for(let i=0;i<8;i++)m.tri([0,1.10,0],rings[3][(i+1)%8],rings[3][i],col);
    m.box(0,1.085,-1.19,1.66,.045,.91,col);m.box(0,1.09,1.39,1.66,.045,.48,col);
    for(const x of [-1,1])m.box(x,.68,.1,.085,.11,1.45,'#8a9494');
    const a=[-.9,1.10,-.99],b=[.9,1.10,-.99],c=[.72,1.65,-.37],d=[-.72,1.65,-.37],e=[-.72,1.65,.59],f=[.72,1.65,.59],g=[.9,1.10,1.28],h=[-.9,1.10,1.28];
    m.quad(a,d,c,b,'#537d92');m.quad(e,h,g,f,'#476b81');m.quad(a,h,e,d,'#7799a7');m.quad(b,c,f,g,'#7799a7');m.quad(d,e,f,c,col);m.box(0,1.64,.11,1.30,.065,.78,col);
    for(const x of [-.81,.81]){m.box(x,1.11,.12,.07,.42,.09,col);m.box(x,.91,.35,.09,.09,.29,'#d4dbd4');m.box(x,1.18,-.73,.23,.15,.20,col);}
    m.box(0,.96,-1.93,1.6,.08,.08,'#b9ccd1');m.box(0,.55,-1.97,.76,.19,.06,'#e7e0ce');m.box(0,.54,1.97,.76,.19,.06,'#e7e0ce');m.box(0,.49,-1.9,1.94,.15,.14,'#3d5355');m.box(0,.49,1.9,1.94,.15,.14,'#3d5355');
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
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'default'});if(!gl)throw Error('WebGL is unavailable');
    function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
    const vert=shader(gl.VERTEX_SHADER,`
      attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;attribute float aGlow;
      uniform mat4 uVP;uniform vec3 uTranslate;uniform vec2 uRot;uniform vec2 uPitch;uniform float uNight;uniform vec3 uEye;
      varying vec3 vColor;varying float vDist;varying vec3 vWorld;
      void main(){vec3 a=vec3(aPosition.x,aPosition.y*uPitch.x-aPosition.z*uPitch.y,aPosition.y*uPitch.y+aPosition.z*uPitch.x);
      vec3 b=vec3(aNormal.x,aNormal.y*uPitch.x-aNormal.z*uPitch.y,aNormal.y*uPitch.y+aNormal.z*uPitch.x);
      vec3 p=vec3(uRot.x*a.x+uRot.y*a.z,a.y,-uRot.y*a.x+uRot.x*a.z)+uTranslate;
      vec3 n=vec3(uRot.x*b.x+uRot.y*b.z,b.y,-uRot.y*b.x+uRot.x*b.z);
      float light=max(0.0,dot(n,normalize(vec3(-.7,.95,.45))));
      vec3 day=aColor*(.73+.42*light)*vec3(1.06,1.02,.96);
      vec3 dark=aColor*(.38+.48*light)*vec3(.67,.83,1.02);
      dark=mix(dark,vec3(1.0,.72,.32),aGlow*.78);
      vColor=mix(day,dark,uNight);vWorld=p;vDist=length(p-uEye);gl_Position=uVP*vec4(p,1.0);}
    `);
    const frag=shader(gl.FRAGMENT_SHADER,`
      precision mediump float;varying vec3 vColor;varying float vDist;varying vec3 vWorld;uniform vec3 uSky;uniform float uFog;
      void main(){float fog=smoothstep(95.0,230.0,vDist);float grain=fract(sin(dot(mod(floor(vWorld*8.0),127.0),vec3(.129898,.38211,.7823)))*437.58);vec3 c=vColor*(.96+grain*.07);gl_FragColor=vec4(mix(c,uSky,fog*uFog),1.0);}
    `);
    const program=gl.createProgram();gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);
    const attr=['aPosition','aNormal','aColor','aGlow'].map(n=>gl.getAttribLocation(program,n));
    const u=Object.fromEntries(['uVP','uTranslate','uRot','uPitch','uNight','uEye','uSky','uFog'].map(n=>[n,gl.getUniformLocation(program,n)]));
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);const buffers=[];
    function upload(m){const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),gl.STATIC_DRAW);return {buffer:b,count:m.data.length/10};}
    function draw(m,x=0,y=0,z=0,yaw=0,pitch=0){gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);const sizes=[3,3,3,1],offsets=[0,12,24,36];for(let i=0;i<4;i++){gl.enableVertexAttribArray(attr[i]);gl.vertexAttribPointer(attr[i],sizes[i],gl.FLOAT,false,40,offsets[i]);}gl.uniform3f(u.uTranslate,x,y,z);gl.uniform2f(u.uRot,Math.cos(yaw),Math.sin(yaw));gl.uniform2f(u.uPitch,Math.cos(pitch),Math.sin(pitch));gl.drawArrays(gl.TRIANGLES,0,m.count);}
    function begin(vp,eye,night,overview){gl.useProgram(program);const sky=night?[.11,.17,.27]:[.61,.80,.87];gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.uEye,eye);gl.uniform3fv(u.uSky,sky);gl.uniform1f(u.uNight,night?1:0);gl.uniform1f(u.uFog,overview?.16:.72);}
    return {gl,upload,draw,begin,dispose(){for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program);}};
  }

  // Hand-built character with rounded torso, face, hair, sneakers, articulated arms and legs.
  function avatarMeshes(){
    const body=new Mesh(),arm=new Mesh(),leg=new Mesh();
    body.ellipsoid(0,1.22,0,.38,.48,.25,'#e6a13e',0,16,8);
    body.ellipsoid(0,.84,0,.30,.20,.22,'#354d61',0,12,6);
    body.cylinder(0,1.59,0,.13,.18,'#ae7651',10);
    body.ellipsoid(0,1.94,-.015,.29,.35,.27,'#bd875e',0,20,12);
    body.ellipsoid(0,2.09,.035,.31,.23,.30,'#2f3134',0,16,10);
    body.ellipsoid(-.28,1.93,0,.08,.12,.08,'#b98053',0,9,6);body.ellipsoid(.28,1.93,0,.08,.12,.08,'#b98053',0,9,6);
    for(const x of [-.10,.10]){body.ellipsoid(x,1.97,-.254,.055,.035,.027,'#efe7d0',0,10,6);body.ellipsoid(x,1.97,-.277,.025,.026,.012,'#2c3739',0,8,5);body.box(x,2.03,-.254,.11,.023,.022,'#40352e');}
    body.ellipsoid(0,1.92,-.266,.050,.049,.052,'#ba7a52',0,8,5);
    body.box(0,1.83,-.251,.12,.018,.025,'#694438');
    body.ellipsoid(0,1.26,.23,.30,.38,.15,'#38586c',0,14,8);body.box(0,1.27,.37,.29,.12,.025,'#f0c57a');
    for(const x of [-.25,.25])body.box(x,1.18,-.24,.055,.65,.07,'#38586c');
    arm.ellipsoid(0,-.17,0,.15,.24,.14,'#e6a13e',0,12,7);arm.ellipsoid(0,-.48,0,.104,.25,.103,'#bb8158',0,12,7);arm.ellipsoid(0,-.72,0,.10,.12,.10,'#bb8158',0,10,6);
    leg.ellipsoid(0,-.30,0,.156,.42,.16,'#354d61',0,12,7);leg.ellipsoid(0,-.69,-.07,.16,.13,.26,'#e7ddc7',0,14,7);leg.box(0,-.80,-.075,.30,.077,.47,'#676f69');leg.box(0,-.72,-.13,.29,.05,.09,'#d8ad62');
    return {body,arm,leg};
  }
  const signText={best:'राजवाड़ा PLAZA',founder:'VIJAY NAGAR',data:'DATA LAB',book:'किताब घर',creator:'CREATOR STUDIO',photo:'CAMERA GALLERY',game:'MOTOR WORKS',writing:'कविता CAFÉ',observatory:'OBSERVATORY',workshop:'कारीगर WORKS',resume:'INDORE JUNCTION',music:'RECORD BAZAAR'};
  // One atlas for all in-world storefront signs: 512 KB decoded, no network asset.
  function makeSigns(gl){
    const atlas=document.createElement('canvas');atlas.width=512;atlas.height=1024;const ctx=atlas.getContext('2d');if(!ctx)return null;
    const row=80;
    places.forEach((p,i)=>{const y=i*row;ctx.fillStyle=p.accent;ctx.fillRect(0,y,512,row-2);ctx.strokeStyle='#f5d590';ctx.lineWidth=4;ctx.strokeRect(5,y+5,502,row-12);ctx.fillStyle='#fff3d0';ctx.font='bold 35px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(signText[p.id]||p.name,256,y+34,482);ctx.font='15px system-ui';ctx.fillText(p.room.toUpperCase(),256,y+62,460);});
    function shader(t,src){const sh=gl.createShader(t);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
    let v=shader(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec2 uv;uniform mat4 vp;varying vec2 t;void main(){t=uv;gl_Position=vp*vec4(p,1.0);}`),
      f=shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D tex;varying vec2 t;void main(){gl_FragColor=texture2D(tex,t);}`);
    const program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const data=[];for(let i=0;i<places.length;i++){const p=places[i],z=p.d/2+.48,w=p.w*.55,h=p.id==='best'?.86:.54,y=p.id==='best'?6.0:3.65,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      const a=(x,y,u,v)=>[p.x+c*x+s*z,y,p.z-s*x+c*z,u,v],top=(i*row+2)/1024,bottom=(i*row+row-3)/1024;
      const l=a(-w/2,y,0,bottom),r=a(w/2,y,1,bottom),L=a(-w/2,y+h,0,top),R=a(w/2,y+h,1,top);data.push(...l,...r,...R,...l,...R,...L);
    }
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    const p=gl.getAttribLocation(program,'p'),uv=gl.getAttribLocation(program,'uv'),vp=gl.getUniformLocation(program,'vp'),tex=gl.getUniformLocation(program,'tex');
    return {draw(matrix){gl.useProgram(program);for(let i=0;i<4;i++)gl.disableVertexAttribArray(i);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(p);gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(p,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);gl.uniformMatrix4fv(vp,false,matrix);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(tex,0);gl.drawArrays(gl.TRIANGLES,0,data.length/5);},dispose(){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);}};
  }
  // Original dynamic sound effects, generated in the browser. No audio download or music.
  function gameAudio(){
    let ctx,master,engine,engineGain,windGain,wind,enabled=false,lastStep=0,lastBird=0;
    function open(){if(ctx)return;const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      ctx=new Audio();master=ctx.createGain();master.gain.value=.0;master.connect(ctx.destination);
      engine=ctx.createOscillator();engine.type='sawtooth';engine.frequency.value=38;const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=150;engineGain=ctx.createGain();engineGain.gain.value=0;engine.connect(filter);filter.connect(engineGain);engineGain.connect(master);engine.start();
      const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),arr=buf.getChannelData(0);let s=0;for(let i=0;i<arr.length;i++){s=(s+Math.random()*.08-.04)*.99;arr[i]=s*1.8;}
      wind=ctx.createBufferSource();wind.buffer=buf;wind.loop=true;const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=450;windGain=ctx.createGain();windGain.gain.value=.0;wind.connect(low);low.connect(windGain);windGain.connect(master);wind.start();
    }
    function set(on){enabled=on;try{open();if(!ctx)return;ctx.resume().catch(()=>{});master.gain.setTargetAtTime(on?.48:0,ctx.currentTime,.09);}catch{enabled=false;}}
    function tone(freq,end,duration,level=.2,type='sine'){if(!ctx||!enabled)return;const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(level,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+.02);}
    function hit(){tone(95,36,.16,.20,'triangle');}
    function update(p,paused){if(!enabled||!ctx)return;const t=ctx.currentTime,s=Math.abs(p.speed),drive=p.vehicle==='car';engineGain.gain.setTargetAtTime(paused?0:drive?.07+s*.007:0,t,.13);engine.frequency.setTargetAtTime(38+s*5.6,t,.12);windGain.gain.setTargetAtTime(paused?0:.13+s*.009,t,.2);
      if(!paused&&!drive&&s>.5&&t-lastStep>Math.max(.17,.38-s*.022)){lastStep=t;tone(75,34,.085,.075,'triangle');}
      if(!paused&&t-lastBird>6.5){lastBird=t;tone(1750,2800,.15,.022);tone(2300,1500,.24,.015);}
    }
    return {set,update,hit,horn(){tone(285,282,.36,.16,'triangle');tone(390,388,.36,.10,'triangle');},chime(){tone(580,870,.22,.12,'sine');},beep(go){tone(go?880:440,go?880:440,.20,.15,'triangle');},dispose(){if(ctx)ctx.close().catch(()=>{});}};
  }
  const circuit=[
    {x:0,z:32},{x:0,z:6},{x:0,z:-20},{x:0,z:-46},{x:34,z:-46},{x:34,z:-20},{x:34,z:6},{x:34,z:32},{x:34,z:58},{x:0,z:58},{x:0,z:49}
  ];
  const GRID=Array.from({length:6},(_,i)=>({x:i%2?-2.7:2.7,z:50+Math.floor(i/2)*4.3,yaw:0}));
  function checkpoint(r,p,now){
    if(!r||r.finish||now<r.startAt)return false;const g=circuit[r.gate];if(Math.hypot(p.x-g.x,p.z-g.z)>5.7)return false;
    r.gate++;if(r.gate>=circuit.length){r.gate=0;r.lap++;if(r.lap>=r.laps)r.finish=Math.max(0,now-r.startAt);}return true;
  }
  function racePosition(r){return r.lap*circuit.length+r.gate;}
  function opponentStep(bot,dt){const g=circuit[bot.gate];const dx=g.x-bot.x,dz=g.z-bot.z,dist=Math.hypot(dx,dz);if(bot.finish)return;
    const desired=Math.atan2(dx,-dz);const delta=Math.atan2(Math.sin(desired-bot.yaw),Math.cos(desired-bot.yaw));bot.yaw+=delta*(1-Math.exp(-dt*5));
    const speed=dist<6||Math.abs(delta)>.35?10:bot.max;bot.speed=lerp(bot.speed,speed,1-Math.exp(-dt*4));
    const move=Math.min(dist,bot.speed*dt);if(dist>.001){bot.x+=dx/dist*move;bot.z+=dz/dist*move;}
    if(dist<1.3){bot.gate++;if(bot.gate>=circuit.length){bot.gate=0;bot.lap++;if(bot.lap>=bot.laps)bot.finish=true;}}
  }
  const controlKeys={w:'up',arrowup:'up',s:'down',arrowdown:'down',a:'left',arrowleft:'left',d:'right',arrowright:'right',' ':'brake',shift:'boost'};
  function mount(host,hooks={}){
    if(!host)throw Error('Game host is missing');
    const $=id=>host.querySelector('#'+id),canvas=$('gali-canvas'),mini=$('gali-minimap'),mapCtx=mini.getContext('2d');
    const status=$('gali-objective'),nearby=$('gali-interact'),drive=$('gali-drive'),speedEl=$('gali-speed'),raceHud=$('gali-race-hud'),timer=$('gali-time'),position=$('gali-position'),progress=$('gali-progress'),countdown=$('gali-countdown'),nitro=$('gali-nitro'),district=$('gali-district'),progressExplore=$('gali-discovery'),waypointEl=$('gali-waypoint');
    const controls=[...host.querySelectorAll('[data-city-key]')], listeners=[];
    function on(el,n,fn,opts){el.addEventListener(n,fn,opts);listeners.push(()=>el.removeEventListener(n,fn,opts));}
    let r=renderer(canvas),signs=null;try{signs=makeSigns(r.gl);}catch(e){console.warn('Storefront signs disabled',e);}
    const city=r.upload(cityMesh()),cat=r.upload(catMesh()),parts=avatarMeshes(),avatar={body:r.upload(parts.body),arm:r.upload(parts.arm),leg:r.upload(parts.leg)};
    const carModels=['#e7663a','#e4bc42','#529fa4','#7894d2','#e2d7bf','#a26dba'].map(color=>r.upload(vehicleMesh('car',color)));
    const auto=r.upload(vehicleMesh('auto')),scooter=r.upload(vehicleMesh('scooter','#df9446'));
    const npcModels=['#a96aac','#44958d','#e3b354','#b56c52','#7b9fc9'].map((c,i)=>r.upload(personMesh(c,i%2?'#b77c53':'#cf9d70')));
    const shadow=new Mesh();shadow.ellipsoid(0,.009,0,1.02,.014,1.9,'#394749',0,14,3);const shadowModel=r.upload(shadow);
    const gateModel=new Mesh();for(const x of [-3.45,3.45]){gateModel.cylinder(x,0,0,.13,3.6,'#e7b74f',8);gateModel.box(x,3.45,0,.43,.30,.43,'#f8d875',1);}
    gateModel.box(0,3.5,0,7.15,.20,.20,'#efc15b',.4);for(let i=0;i<7;i++)gateModel.box(-3+i,3.15,0,.84,.4,.15,i%2?'#243e44':'#ffe196');
    const footShadow=new Mesh();footShadow.ellipsoid(.19,.01,-.12,.49,.017,.52,'#394b4e',0,14,4);const footShadowModel=r.upload(footShadow);
    const gate=r.upload(gateModel),coinMesh=new Mesh();coinMesh.cylinder(0,0,0,.35,.18,'#efca63',12);const coin=r.upload(coinMesh);
    const audio=gameAudio(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let player=spawn(),parked={x:3.3,z:50,yaw:0},keys=new Set(),touch=new Set(),cameraYaw=0,pitch=.25,orbit=0,cam=null,race=null,bots=[],remotes=new Map(),last=0,sim=0,raf=0,paused=false,disposed=false,drag=null,lastBroadcast=0,lastHud=0,lastCount=null,waypoint='',dirty=true,found=new Set();
    try{found=new Set(JSON.parse(localStorage.getItem('vansh-lab-rooms')||'[]'));}catch{}
    const traffic=[{model:auto,lane:2.5,offset:9,speed:6,dir:1},{model:carModels[2],lane:-2.6,offset:35,speed:9,dir:-1},{model:scooter,lane:2.2,offset:72,speed:6,dir:1},{model:carModels[4],lane:-2.4,offset:97,speed:8,dir:-1}];
    function clearKeys(){keys.clear();touch.clear();controls.forEach(b=>b.removeAttribute('data-held'));}
    function redraw(){dirty=true;if(!raf&&!disposed&&!document.hidden)raf=requestAnimationFrame(frame);}
    function openNearby(){if(paused||race)return;const p=nearest(player,7.2);if(!p)return;clearKeys();player.speed=0;paused=true;found.add(p.id);try{localStorage.setItem('vansh-lab-rooms',JSON.stringify([...found]));}catch{}audio.chime();hooks.onPlace?.(p.id);redraw();}
    function toggleCar(){
      if(paused||race)return;
      if(player.vehicle==='car'){const a=player.yaw;const pts=[[player.x+Math.cos(a)*2.0,player.z+Math.sin(a)*2.0],[player.x-Math.cos(a)*2.0,player.z-Math.sin(a)*2.0],[player.x,player.z+2.6]],q=pts.find(p=>clearAt(p[0],p[1],.54));if(!q)return;parked={x:player.x,z:player.z,yaw:player.yaw};player={...player,x:q[0],z:q[1],vehicle:'walk',speed:0};cameraYaw=player.yaw;audio.chime();}
      else if(Math.hypot(player.x-parked.x,player.z-parked.z)<5){player={...player,...parked,vehicle:'car',speed:0,nitro:1};cameraYaw=player.yaw;audio.chime();}
      else {waypoint='car';hooks.onNotice?.('Walk to your orange car to drive.');}
      orbit=0;clearKeys();redraw();
    }
    function openRace(){if(race)return;clearKeys();player.speed=0;paused=true;hooks.onRaceMenu?.();redraw();}
    function startRace(opts){
      const index=clamp(Number(opts.index)||0,0,5),slot=GRID[index];player={...spawn(),...slot,vehicle:'car',nitro:1};cameraYaw=0;orbit=0;cam=null;clearKeys();paused=false;remotes.clear();waypoint='';lastCount=null;
      const laps=clamp(Number(opts.laps)||1,1,3);
      race={id:opts.id,mode:opts.mode||'solo',startAt:opts.startAt,color:index,gate:0,lap:0,laps,finish:0,notified:false};
      bots=race.mode==='solo'?[1,2,3].map((i)=>({...GRID[i],max:14.1+i*1.65,speed:0,gate:0,lap:0,laps,finish:false,color:i})):[];audio.chime();canvas.focus({preventScroll:true});redraw();
    }
    function endRace(){if(player.vehicle==='car')parked={x:player.x,z:player.z,yaw:player.yaw};race=null;bots=[];remotes.clear();clearKeys();player.speed=0;paused=false;redraw();}
    function setPaused(v){paused=!!v;clearKeys();if(!v)canvas.focus({preventScroll:true});redraw();}
    function focus(){canvas.focus({preventScroll:true});redraw();}
    function setRemote(id,state){if(!race||race.id!==state.raceId||race.mode!=='online')return;const old=remotes.get(id);remotes.set(id,{...state,x:old?.x??state.x,z:old?.z??state.z,yaw:old?.yaw??state.yaw,tx:state.x,tz:state.z,tyaw:state.yaw,last:Date.now()});}
    function removeRemote(id){remotes.delete(id);}
    function setWaypoint(id){if(id==='car'||destinations.some(d=>d.id===id))waypoint=id;else waypoint='';redraw();}
    function state(){return {raceId:race?.id||'',x:player.x,z:player.z,yaw:player.yaw,speed:player.speed,lap:race?.lap||0,gate:race?.gate||0,finish:race?.finish||0};}
    const typing=()=>/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName);
    on(window,'keydown',e=>{if(disposed||paused||typing()||e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key.toLowerCase(),control=controlKeys[key];if(control){e.preventDefault();keys.add(control);redraw();return;}if(e.repeat)return;
      if(key==='e'){e.preventDefault();openNearby();}else if(key==='f'){e.preventDefault();toggleCar();}else if(key==='r'){e.preventDefault();openRace();}else if(key==='h'){audio.horn();}else if(key==='escape'){clearKeys();hooks.onEscape?.();}
    },true);
    on(window,'keyup',e=>{const c=controlKeys[e.key.toLowerCase()];if(c)keys.delete(c);});
    on(window,'blur',clearKeys);
    on(document,'visibilitychange',()=>{clearKeys();if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;audio.update(player,true);}else{last=0;redraw();}});
    controls.forEach(b=>{const k=b.dataset.cityKey;const down=e=>{if(paused)return;e.preventDefault();b.setPointerCapture?.(e.pointerId);touch.add(k);b.dataset.held='true';redraw();};const up=()=>{touch.delete(k);b.removeAttribute('data-held');};on(b,'pointerdown',down);for(const n of ['pointerup','pointercancel','lostpointercapture'])on(b,n,up);});
    on(canvas,'pointerdown',e=>{if(paused)return;canvas.focus({preventScroll:true});drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);});
    on(canvas,'pointermove',e=>{if(!drag||paused)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(player.vehicle==='walk')cameraYaw-=dx*.006;else orbit=clamp(orbit-dx*.004,-1.65,1.65);pitch=clamp(pitch+dy*.003,.03,.64);redraw();});
    for(const n of ['pointerup','pointercancel','lostpointercapture'])on(canvas,n,()=>drag=null);
    on(canvas,'webglcontextlost',e=>{e.preventDefault();disposed=true;cancelAnimationFrame(raf);hooks.onError?.('Graphics context lost. Reload to try again.');});
    on(window,'resize',redraw);on(nearby,'click',openNearby);on(drive,'click',toggleCar);on($('gali-horn'),'click',()=>audio.horn());on($('gali-race-shortcut'),'click',openRace);
    function drawAvatar(p){
      const yaw=-p.yaw,phase=p.phase*2.85,amp=Math.min(Math.abs(p.speed)/5,1),gait=reduced?0:Math.sin(phase)*amp*.62,bob=reduced?0:Math.abs(Math.sin(phase))*amp*.045;
      const pos=(dx,y,z)=>[p.x+Math.cos(yaw)*dx+Math.sin(yaw)*z,.16+y+bob,p.z-Math.sin(yaw)*dx+Math.cos(yaw)*z];
      r.draw(avatar.body,...pos(0,0,0),yaw);
      for(const side of [-1,1]){r.draw(avatar.arm,...pos(side*.40,1.59,0),yaw,side*gait*.8);r.draw(avatar.leg,...pos(side*.19,.84,0),yaw,-side*gait);}
    }
    function map(){
      const W=mini.width,H=mini.height;mapCtx.clearRect(0,0,W,H);mapCtx.fillStyle='#192f3b';mapCtx.fillRect(0,0,W,H);
      const f=(x,z)=>[W/2+x*(W-13)/116,7+(z+78)*(H-14)/148],line=(a,b,c,l)=>{mapCtx.beginPath();mapCtx.moveTo(...f(...a));mapCtx.lineTo(...f(...b));mapCtx.strokeStyle=c;mapCtx.lineWidth=l;mapCtx.stroke();};
      roads.vertical.forEach(x=>line([x,-66],[x,66],'#607476',x===0?8:5));roads.horizontal.forEach(z=>line([-53,z],[53,z],'#607476',5));
      for(const p of places){const [x,z]=f(p.x,p.z);mapCtx.fillStyle=found.has(p.id)?'#7fc9ac':'#dbc5a3';mapCtx.fillRect(x-2.8,z-2.8,5.6,5.6);}
      const g=race?circuit[race.gate]:waypoint==='car'?parked:destinations.find(p=>p.id===waypoint);
      if(g){const tx=g.doorX??g.x,tz=g.doorZ??g.z;mapCtx.setLineDash([3,3]);line([player.x,player.z],[tx,tz],'#ffcf5e',1.8);mapCtx.setLineDash([]);const [x,z]=f(tx,tz);mapCtx.beginPath();mapCtx.arc(x,z,4,0,TAU);mapCtx.fillStyle='#ffca52';mapCtx.fill();}
      if(player.vehicle==='walk'){const [x,z]=f(parked.x,parked.z);mapCtx.fillStyle='#ed7951';mapCtx.fillRect(x-2.4,z-3,4.8,6);}
      for(const b of [...bots,...remotes.values()]){const [x,z]=f(b.x,b.z);mapCtx.fillStyle='#58d5e2';mapCtx.fillRect(x-2,z-2,4,4);}
      const [x,z]=f(player.x,player.z);mapCtx.save();mapCtx.translate(x,z);mapCtx.rotate(player.yaw);mapCtx.beginPath();mapCtx.moveTo(0,-7);mapCtx.lineTo(4.7,4.4);mapCtx.lineTo(0,2);mapCtx.lineTo(-4.7,4.4);mapCtx.closePath();mapCtx.fillStyle='#fff1c6';mapCtx.fill();mapCtx.restore();
      mapCtx.font='bold 11px system-ui';mapCtx.fillStyle='#ffca52';mapCtx.fillText('N',W/2-4,12);
    }
    const setText=(el,t)=>{if(el.textContent!==t)el.textContent=t;};
    function hud(now,vp){
      const n=nearest(player,7.2),carNear=Math.hypot(player.x-parked.x,player.z-parked.z)<5;
      nearby.hidden=!n||!!race||paused;setText(nearby,n?'E · '+n.name+' ↗':'');
      drive.hidden=!!race||paused||(!carNear&&player.vehicle!=='car');setText(drive,player.vehicle==='car'?'F · Exit car':'F · Enter car');
      setText(district,player.z<-43?'RAJWADA / OLD CITY':player.z<-10?'SARAFA / BAZAAR':player.x>27?'EAST GALI':'MOTOR DISTRICT');
      setText(progressExplore,places.filter(p=>found.has(p.id)).length+' / 12 places');
      speedEl.hidden=player.vehicle!=='car';setText(speedEl,Math.round(Math.abs(player.speed)*3.6)+' km/h');nitro.style.width=Math.round(player.nitro*100)+'%';nitro.closest('.gali-boost').hidden=player.vehicle!=='car';
      const t=race?circuit[race.gate]:waypoint==='car'?parked:destinations.find(p=>p.id===waypoint);
      if(t){const tx=t.doorX??t.x,tz=t.doorZ??t.z,p=project(vp,tx,2,tz),dist=Math.round(Math.hypot(player.x-tx,player.z-tz));waypointEl.hidden=false;setText(waypointEl,(race?'CHECKPOINT':waypoint==='car'?'YOUR CAR':t.name)+' · '+dist+' m');
        waypointEl.style.left=p&&Math.abs(p[0])<.83&&Math.abs(p[1])<.72?((p[0]+1)*50)+'%':'50%';waypointEl.style.top=p&&Math.abs(p[0])<.83&&Math.abs(p[1])<.72?((1-p[1])*50)+'%':'21%';
      }else waypointEl.hidden=true;
      raceHud.hidden=!race;
      if(race){const elapsed=race.finish||Math.max(0,now-race.startAt);setText(timer,(elapsed/1000).toFixed(1)+' s');setText(progress,'LAP '+Math.min(race.lap+1,race.laps)+'/'+race.laps+' · '+Math.min(race.gate+1,circuit.length)+'/'+circuit.length);
        const rank=1+[...bots,...remotes.values()].filter(b=>racePosition(b)>racePosition(race)||b.finish&&!race.finish).length;setText(position,rank+' / '+(1+bots.length+remotes.size));
        const count=Math.ceil((race.startAt-now)/1000);countdown.hidden=count<=-1||race.finish>0;setText(countdown,count>0?String(count):'GO!');if(lastCount!==count&&count>=0&&count<=3){audio.beep(count===0);lastCount=count;}
        setText(status,race.finish?'FINISH · Race complete':'RACE · Follow the checkpoints');
      }else setText(status,found.has('best')?'EXPLORE · Discover the city':'EXPLORE · Visit Rajwada Plaza');
      map();
    }
    function frame(now){
      raf=0;if(disposed||document.hidden)return;
      // Keep computation local, clamp long frame times, and cap pixel ratio for laptops/phones.
      const dt=last?clamp((now-last)/1000,0,.05):0;last=now;const real=Date.now(),beforeSpeed=player.speed;
      if(!paused){const playing=!race||real>=race.startAt&&!race.finish; if(playing)step(player,new Set([...keys,...touch]),dt,cameraYaw);else player.speed=0;
        if(!reduced)sim+=dt;
        if(race&&playing){if(checkpoint(race,player,real))audio.chime();for(const b of bots)opponentStep(b,dt);if(race.finish&&!race.notified){race.notified=true;audio.chime();hooks.onFinish?.({time:race.finish,mode:race.mode,id:race.id});}}
        if(Math.abs(beforeSpeed)>6&&Math.abs(player.speed)<Math.abs(beforeSpeed)*.6)audio.hit();
      }
      const w=Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.45))),h=Math.max(1,Math.round(canvas.clientHeight*Math.min(devicePixelRatio||1,1.45)));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;cam=null;}
      const inCar=player.vehicle==='car',heading=inCar?player.yaw+orbit:cameraYaw,dist=inCar?7.8:6.5,lift=inCar?3.8:3.15;
      let eye=[player.x-Math.sin(heading)*dist, lift+pitch*5,player.z+Math.cos(heading)*dist],look=[player.x+Math.sin(heading)*4.7,1.65,player.z-Math.cos(heading)*4.7];
      // Do not put the chase camera inside a building when near a façade.
      for(let t=.2;t<=1;t+=.2){const cx=lerp(player.x,eye[0],t),cz=lerp(player.z,eye[2],t);if(!clearAt(cx,cz,.25)){const k=Math.max(.23,t-.18);eye=[lerp(player.x,eye[0],k),eye[1]+.65,lerp(player.z,eye[2],k)];break;}}
      if(!cam||reduced)cam={eye,look};else{const t=dt?1-Math.exp(-dt*9):1;cam.eye=cam.eye.map((v,i)=>lerp(v,eye[i],t));cam.look=cam.look.map((v,i)=>lerp(v,look[i],t));}
      const vp=mul(perspective((w/h<1?73:66)*PI/180,w/h,.18,315),lookAt(cam.eye,cam.look));
      r.begin(vp,cam.eye,false,false);r.draw(city);
      r.draw(cat,pixel.x,.17,pixel.z,0);
      // Crowd and traffic are lightweight local props. Disable moving traffic during races.
      if(!race){for(const t of traffic){const z=-50+((t.offset+sim*t.speed)%105);r.draw(t.model,t.lane,.15,t.dir===1?z:-z,t.dir===1?PI:0);}
        for(let i=0;i<14;i++){const x=i%2?8.0:-8.0,z=-48+((i*16+sim*(.6+i%3*.2))%109);r.draw(npcModels[i%5],x,.15,z,i%3===0?PI:0);}}
      // Parked vehicles in the market district.
      r.draw(auto,-8.9,.14,53,PI/2);r.draw(scooter,9.8,.14,17,PI/2);
      if(!inCar){r.draw(shadowModel,parked.x,.171,parked.z,-parked.yaw);r.draw(carModels[0],parked.x,.15,parked.z,-parked.yaw);r.draw(footShadowModel,player.x,.171,player.z,-player.yaw);drawAvatar(player);}else{r.draw(shadowModel,player.x,.171,player.z,-player.yaw);r.draw(carModels[race?.color??0],player.x,.15,player.z,-player.yaw);}
      if(race){const g=circuit[race.gate],prev=circuit[(race.gate+circuit.length-1)%circuit.length],yaw=Math.atan2(g.x-prev.x,g.z-prev.z);r.draw(gate,g.x,.17,g.z,yaw);
        for(const b of bots){r.draw(shadowModel,b.x,.17,b.z,-b.yaw);r.draw(carModels[b.color],b.x,.16,b.z,-b.yaw);}
        for(const [id,b] of remotes){if(real-b.last>12000){remotes.delete(id);continue;}b.x=lerp(b.x,b.tx,Math.min(1,dt*11));b.z=lerp(b.z,b.tz,Math.min(1,dt*11));b.yaw+=Math.atan2(Math.sin(b.tyaw-b.yaw),Math.cos(b.tyaw-b.yaw))*Math.min(1,dt*11);r.draw(carModels[b.color%carModels.length||1],b.x,.15,b.z,-b.yaw);}
      }else{for(const p of places){if(!found.has(p.id))r.draw(coin,p.doorX,.6+Math.sin(sim*2)*.1,p.doorZ,sim*.8);}}
      if(signs)signs.draw(vp);audio.update(player,paused);
      if(real-lastHud>80||dirty){hud(real,vp);lastHud=real;dirty=false;}
      if(race?.mode==='online'&&real-lastBroadcast>=125){lastBroadcast=real;hooks.onRaceState?.(state());}
      if(!disposed&&!document.hidden&&(!paused||race?.mode==='online'))raf=requestAnimationFrame(frame);else last=0;
    }
    // Start game with no additional page, no camera mode switch, no legacy portfolio UI.
    redraw();
    return {focus,setPaused,startRace,endRace,setRemote,removeRemote,setWaypoint,setSound:on=>audio.set(on),state,reset(){if(race)return;player=spawn();parked={x:3.3,z:50,yaw:0};cameraYaw=0;cam=null;clearKeys();redraw();},dispose(){disposed=true;cancelAnimationFrame(raf);clearKeys();listeners.forEach(fn=>fn());audio.dispose();signs?.dispose();r.dispose();}};
  }
  root.IndoreCity={places,destinations,roads,bounds,vehicles,spawn,step,clearAt,nearest,project,perspective,lookAt,mul,cityMesh,circuit,GRID,checkpoint,racePosition,opponentStep,mount};
})(globalThis);
