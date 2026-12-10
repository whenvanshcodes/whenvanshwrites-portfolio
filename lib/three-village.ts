/** Three.js world renderer, sharing destinations and coordinates with the existing simulation. */
import * as T from 'three';
import {makeScene,makeInterior,destinations,cameraBasis,groundHeightAt,type Camera,type Vec} from './village-diorama';
import {roadPose,trafficPose,advanceTraffic,routeTo,checkpoints,type DriveState} from './village-drive';
const isMobile=()=>matchMedia('(max-width:700px)').matches;
function texture(kind:'grass'|'water'){
 const size=256,c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d')!,data=ctx.createImageData(size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4;if(kind==='grass'){const broad=Math.sin(x*.026+Math.sin(y*.019)*1.4)+Math.cos(y*.031-x*.014),grain=Math.sin((x+y)*.17)*.18+Math.cos(x*.21-y*.13)*.12,n=broad*.48+grain;data.data.set([Math.max(0,Math.min(255,103+n*10)),Math.max(0,Math.min(255,141+n*13)),Math.max(0,Math.min(255,82+n*8)),255],i);}else{const a=Math.sin(x*Math.PI/32+y*Math.PI/64),b=Math.cos(y*Math.PI/32-x*Math.PI/64),c=Math.sin((x+y)*Math.PI/38);data.data.set([128+a*38+c*17,128+b*38-a*11,252,255],i);}}
 ctx.putImageData(data,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(kind==='grass')t.colorSpace=T.SRGBColorSpace;return t;
}
function materials(){
 const grassMap=texture('grass'),waterNormal=texture('water');
 return {ordinary:new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide}),glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.12,emissive:0xffcf8b,emissiveIntensity:0,side:T.DoubleSide}),water:new T.MeshPhysicalMaterial({color:0x63c8c0,roughness:.17,metalness:.16,normalMap:waterNormal,normalScale:new T.Vector2(.28,.28),clearcoat:1,clearcoatRoughness:.14,side:T.DoubleSide}),grass:new T.MeshStandardMaterial({vertexColors:true,map:grassMap,roughness:1,side:T.DoubleSide}),grassMap,waterNormal};
}
type Mats=ReturnType<typeof materials>;
function geometryGroup(data:Float32Array,mats:Mats){
 const group=new T.Group();const kinds=[mats.ordinary,mats.glass,mats.water,mats.grass];
 for(let type=0;type<4;type++){const positions:number[]=[],colours:number[]=[],uv:number[]=[];
  for(let i=0;i<data.length;i+=21){const material=Math.max(0,Math.min(3,Math.round(data[i+6])));if(material!==type)continue;for(let j=i;j<i+21;j+=7){positions.push(data[j],data[j+1],data[j+2]);colours.push(...[data[j+3],data[j+4],data[j+5]].map(c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)));uv.push(data[j]/(type===3?5:4),data[j+2]/(type===3?5:4));}}
  if(!positions.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const mesh=new T.Mesh(g,kinds[type]);mesh.castShadow=type===0;mesh.receiveShadow=true;group.add(mesh);
 }return group;
}
function mesh(box:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,parent:T.Object3D){const m=new T.Mesh(box,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
type VehicleStyle='coupe'|'rally'|'van'|'roadster';
function makeVehicle(style:VehicleStyle='coupe'){
 const root=new T.Group(),body=new T.Group();root.add(body);
 const paintColour={coupe:0x2475d7,rally:0x0c9b78,van:0xe1a84b,roadster:0x8a62d8}[style];
 const paint=new T.MeshPhysicalMaterial({color:paintColour,metalness:.45,roughness:.23,clearcoat:1}),glass=new T.MeshPhysicalMaterial({color:0x172b43,roughness:.13,metalness:.2,clearcoat:1}),rubber=new T.MeshStandardMaterial({color:0x1a2028,roughness:.94}),alloy=new T.MeshStandardMaterial({color:0xc3d2dd,metalness:.8,roughness:.26}),light=new T.MeshStandardMaterial({color:0xfff5d5,emissive:0xffe9b0,emissiveIntensity:.4}),tail=new T.MeshStandardMaterial({color:0xf32139,emissive:0xf32139,emissiveIntensity:.4});
 const isVan=style==='van',isRoadster=style==='roadster',length=isVan?1.08:.91,width=isVan?.58:.52,roofH=isVan?.66:isRoadster?.47:.565;
 mesh(new T.BoxGeometry(width,.19,length),paint,0,.25,0,body);
 if(isVan){mesh(new T.BoxGeometry(.47,.43,.62),glass,0,.56,-.04,body);mesh(new T.BoxGeometry(.58,.06,.66),paint,0,.81,-.04,body);mesh(new T.BoxGeometry(.035,.38,.025),paint,-.255,.56,.2,body);mesh(new T.BoxGeometry(.035,.38,.025),paint,.255,.56,.2,body);}
 else {mesh(new T.BoxGeometry(isRoadster?.41:.43,isRoadster?.15:.22,isRoadster?.42:.43),glass,0,isRoadster?.39:.43,-.06,body);if(!isRoadster)mesh(new T.BoxGeometry(isVan?.58:.42,.05,isVan?.64:.45),paint,0,roofH,-.06,body);}
 mesh(new T.BoxGeometry(width-.02,.05,.18),paint,0,.33,length/2-.06,body);
 const wheels:T.Group[]=[],steering:T.Group[]=[],axleX=width/2+.01,axleZ=length*.32,wheelRadius=isVan?.17:.145;
 for(const x of [-axleX,axleX])for(const z of [-axleZ,axleZ]){const pivot=new T.Group();pivot.position.set(x,.16,z);root.add(pivot);const spin=new T.Group();pivot.add(spin);const tire=mesh(new T.CylinderGeometry(wheelRadius,wheelRadius,.12,16),rubber,0,0,0,spin);tire.rotation.z=Math.PI/2;const rim=mesh(new T.CylinderGeometry(wheelRadius*.58,wheelRadius*.58,.125,12),alloy,0,0,0,spin);rim.rotation.z=Math.PI/2;wheels.push(spin);if(z>0)steering.push(pivot);}
 for(const x of [-.17,.17]){mesh(new T.BoxGeometry(.12,.075,.025),light,x,.29,length/2+.01,body);mesh(new T.BoxGeometry(.12,.065,.025),tail,x,.28,-length/2-.01,body);}
 if(style==='rally'){mesh(new T.BoxGeometry(.58,.045,.08),paint,0,.46,-.53,body);for(const x of [-.2,.2])mesh(new T.BoxGeometry(.035,.16,.035),paint,x,.39,-.49,body);mesh(new T.BoxGeometry(.12,.22,.78),new T.MeshStandardMaterial({color:0xe9f3ff}),0,.255,.02,body);}
 if(style==='roadster'){mesh(new T.BoxGeometry(.16,.12,.07),paint,0,.36,-.24,body);}
 const lamps=new T.Group();root.add(lamps);const head=new T.SpotLight(0xfff1ce,7,16,.35,.65,1.5);head.position.set(0,.38,length/2);head.target.position.set(0,0,9);lamps.add(head,head.target);
 return {root,body,wheels,steering,head,tail,light,style};
}
export function createThreeVillage(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:!isMobile(),powerPreference:isMobile()?'low-power':'high-performance'});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.setClearColor(0x000000,0);
 const scene=new T.Scene(),mats=materials(),world=geometryGroup(makeScene(),mats);scene.add(world);
 const rooms=new Map<string,T.Group>();let activeRoom:string|null=null;
 const sky=new T.HemisphereLight(0xe2f0d9,0x465d3a,1.22);scene.add(sky);
 const sun=new T.DirectionalLight(0xffe7b9,2.35);sun.position.set(-24,45,22);sun.castShadow=true;sun.shadow.mapSize.set(isMobile()?1024:2048,isMobile()?1024:2048);Object.assign(sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:120});sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;scene.add(sun);
 const terrainMat=new T.MeshStandardMaterial({color:0xffffff,map:mats.grassMap,roughness:1});const terrainGeo=new T.PlaneGeometry(80,74,112,104);terrainGeo.rotateX(-Math.PI/2);const pos=terrainGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),edge=Math.max(0,Math.abs(x)-32,Math.abs(z)-29);pos.setY(i,-.065-Math.min(1.35,Math.pow(edge/6,1.55)*.17));}terrainGeo.computeVertexNormals();const uv=terrainGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*7,uv.getY(i)*7);const terrain=new T.Mesh(terrainGeo,terrainMat);terrain.receiveShadow=true;world.add(terrain);
 const cars:Record<VehicleStyle,ReturnType<typeof makeVehicle>>={coupe:makeVehicle('coupe'),rally:makeVehicle('rally'),van:makeVehicle('van'),roadster:makeVehicle('roadster')};for(const [style,vehicle] of Object.entries(cars)){world.add(vehicle.root);vehicle.root.visible=style==='coupe';vehicle.root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});}let car=cars.coupe;
 // An always-synchronized contact shadow anchors the vehicle even when the expensive
 // environment shadow map is refreshed less frequently.
 car.root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
 const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=64;const cc=contactCanvas.getContext('2d')!;const cg=cc.createRadialGradient(32,32,7,32,32,31);cg.addColorStop(0,'rgba(10,19,25,.5)');cg.addColorStop(1,'rgba(10,19,25,0)');cc.fillStyle=cg;cc.fillRect(0,0,64,64);const contactTexture=new T.CanvasTexture(contactCanvas);
 const contact=new T.Mesh(new T.PlaneGeometry(.95,1.35),new T.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.y=.018;for(const vehicle of Object.values(cars)){const shadow=contact.clone();shadow.position.y=.018;vehicle.root.add(shadow);}

 const pedestrians=[] as T.Group[];for(let i=0;i<5;i++){const person=new T.Group();const coat=new T.MeshStandardMaterial({color:[0x4775a0,0x85ae93,0xb9755c,0x546b90,0xd6bc7a][i]});mesh(new T.CapsuleGeometry(.12,.32,3,8),coat,0,.35,0,person);mesh(new T.SphereGeometry(.105,10,8),new T.MeshStandardMaterial({color:0xd0a68b}),0,.67,0,person);world.add(person);pedestrians.push(person);}
 const traffic=makeVehicle('rally');world.add(traffic.root);traffic.head.visible=false;let trafficState={angle:2.2,speed:.13};

 const marker=new T.Group(),markerMat=new T.MeshStandardMaterial({color:0x3dd998,emissive:0x2bb87d,emissiveIntensity:.5});const ring=mesh(new T.TorusGeometry(1.65,.045,8,48),markerMat,0,.12,0,marker);ring.rotation.x=Math.PI/2;mesh(new T.ConeGeometry(.25,.6,8),markerMat,0,3.8,0,marker);world.add(marker);
 const guideGeometry=new T.BufferGeometry(),guide=new T.Line(guideGeometry,new T.LineBasicMaterial({color:0x20dba1,transparent:true,opacity:.95,depthTest:false}));guide.renderOrder=15;world.add(guide);let lastGuide='',lastGuideX=Infinity,lastGuideZ=Infinity;
 const gate=mesh(new T.TorusGeometry(.8,.07,8,24),markerMat,0,.12,0,world);gate.rotation.x=Math.PI/2;
 const ortho=new T.OrthographicCamera(-1,1,1,-1,.1,300),persp=new T.PerspectiveCamera(45,1,.05,250);let frames=0,camera:T.Camera=ortho,last=0,lastHeading=0,lastW=0,lastH=0,lastNight=false;const v=new T.Vector3();
 function draw(cam:Camera,night:boolean,time:number,motion:boolean,drive:DriveState|null=null,interior:string|null=null,weather=0,parking:string|null=null,vehicleStyle:VehicleStyle='coupe'){
  const selected=cars[vehicleStyle]||cars.coupe;if(selected!==car){car.root.visible=false;car=selected;car.root.visible=true;renderer.shadowMap.needsUpdate=true;}
  if(!canvas.width||!canvas.height)return;if(canvas.width!==lastW||canvas.height!==lastH){lastW=canvas.width;lastH=canvas.height;renderer.setSize(lastW,lastH,false);}
  if(interior!==activeRoom){renderer.shadowMap.needsUpdate=true;activeRoom=interior;for(const room of rooms.values())room.visible=false;world.visible=!interior;if(interior){let room=rooms.get(interior);if(!room){room=geometryGroup(makeInterior(interior),mats);rooms.set(interior,room);scene.add(room);}room.visible=true;}}
  const aspect=lastW/lastH,b=cameraBasis(cam,aspect);const target=new T.Vector3(...cam.target);const eye=new T.Vector3(...b.eye);
  if(cam.perspective&&!interior){camera=persp;const d=Math.max(4,b.halfH/Math.tan(T.MathUtils.degToRad(45/2)));persp.aspect=aspect;persp.position.copy(target).addScaledVector(eye,d);persp.lookAt(target);persp.updateProjectionMatrix();}else{camera=ortho;ortho.left=-b.halfW;ortho.right=b.halfW;ortho.top=b.halfH;ortho.bottom=-b.halfH;ortho.position.copy(target).addScaledVector(eye,100);ortho.lookAt(target);ortho.updateProjectionMatrix();}
  if(night!==lastNight||last===0){renderer.shadowMap.needsUpdate=true;lastNight=night;sky.color.set(night?0x7d9bc7:0xd8ecff);sky.groundColor.set(night?0x21352e:0x6c7861);sky.intensity=night?.65:1.15;sun.color.set(night?0x8dafff:0xffe4bd);sun.intensity=night?.8:2.15;mats.glass.emissiveIntensity=night?.65:0;car.head.intensity=night?16:0;car.light.emissiveIntensity=night?2:.4;}
 scene.fog=interior?null:new T.FogExp2(night?0x14233a:0xbdd5be,weather?.018:cam.perspective?.0035:.0018);
  const dt=last?Math.min(.1,(time-last)/1000):0;last=time;if(motion){mats.waterNormal.offset.x=(time*.000026)%1;mats.waterNormal.offset.y=(time*.000014)%1;}
  const p=drive||trafficPose(motion?time*.00016:.4);const ground=groundHeightAt(p.x,p.z),surface=drive?.surface||'road',suspension=drive?T.MathUtils.clamp((drive.rideHeight||0)*.22,-.018,.025):0,bounce=motion?Math.sin(time*.012)*Math.min(.006,Math.max(0,Math.min(20,drive?.speed??2))*.00035):0;car.root.position.set(p.x,(surface==='road' ? .056 : surface==='water' ? .012 : ground-.015)+suspension+bounce,p.z);car.root.rotation.y=p.heading;const speed=drive?.speed??2;for(const w of car.wheels)w.rotation.x+=speed*dt/.16;const turn=T.MathUtils.clamp(Math.atan2(Math.sin(p.heading-lastHeading),Math.cos(p.heading-lastHeading))*8,-.55,.55);lastHeading=p.heading;for(const w of car.steering)w.rotation.y=T.MathUtils.lerp(w.rotation.y,turn,.3);car.body.rotation.z=T.MathUtils.lerp(car.body.rotation.z,-turn*.12,.2);car.body.position.y=motion?Math.sin(time*.013)*Math.min(.008,speed*.0005)+Math.max(-.018,Math.min(.018,(drive?.rideHeight||0)*.18)):0;
  const place=destinations.find(d=>d.id===parking);marker.visible=!!(drive&&place);if(place)marker.position.set(place.x,0,place.z);guide.visible=!!(drive&&place);if(drive&&place&&(lastGuide!==place.id||Math.hypot(drive.x-lastGuideX,drive.z-lastGuideZ)>2.5)){lastGuide=place.id;lastGuideX=drive.x;lastGuideZ=drive.z;guide.geometry.dispose();guide.geometry=new T.BufferGeometry().setFromPoints(routeTo(drive.x,drive.z,place.x,place.z).map(p=>new T.Vector3(p.x,.12,p.z)));guide.geometry.computeBoundingSphere();}gate.visible=!!(drive&&!drive.finished&&['rally','trial','hunt'].includes(drive.mode));if(gate.visible&&drive){const c=checkpoints[drive.checkpoint];gate.position.set(c[0],.12,c[1]);}
  for(let i=0;i<pedestrians.length;i++){const p=roadPose((motion?time*.000045:0)+i*1.1,1.8);pedestrians[i].position.set(p.x,.02+Math.sin(time*.005+i)*.025,p.z);pedestrians[i].rotation.y=p.heading;}
  if(motion&&!interior)trafficState=advanceTraffic(trafficState,dt,[{x:p.x,z:p.z}]);const other=trafficPose(trafficState.angle,-.42);traffic.root.position.set(other.x,.056,other.z);traffic.root.rotation.y=other.heading;for(const wheel of traffic.wheels)wheel.rotation.x+=dt*trafficState.speed*48;
  if(++frames%(isMobile()?18:10)===0)renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,camera);
 }
 return {draw,setQuality(shadows:boolean){if(renderer.shadowMap.enabled!==shadows){renderer.shadowMap.enabled=shadows;renderer.shadowMap.needsUpdate=true;}},project(p:Vec){v.set(...p).project(camera);return{x:(v.x+1)/2,y:(1-v.y)/2};},dispose(){scene.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});const all=new Set<T.Material>();scene.traverse(o=>{if(o instanceof T.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])all.add(m);}});all.forEach(m=>m.dispose());mats.grassMap.dispose();mats.waterNormal.dispose();contactTexture.dispose();guide.geometry.dispose();(guide.material as T.Material).dispose();renderer.dispose();}};
}
