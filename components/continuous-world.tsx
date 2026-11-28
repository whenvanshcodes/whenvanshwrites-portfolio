'use client';

import {useEffect, useRef} from 'react';
import type * as Three from 'three';

/** One shared environment for the complete professional route. The page's real
 * content remains HTML; scrolling moves a single camera through the space. */
export default function ContinuousWorld({night=false,variant='portfolio'}:{night?:boolean;variant?:'portfolio'|'landing'}){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=host.current,scroller=el?.closest<HTMLElement>(variant==='landing'?'.entry-gate':'.folio-editorial');
  if(!el||!scroller)return;
  let disposed=false,frame=0,renderer:import('three').WebGLRenderer|undefined,cleanup=()=>{};
  let progress=0,targetProgress=0,last=0,targetX=0,targetY=2.25;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const readScroll=()=>{const range=scroller.scrollHeight-scroller.clientHeight;targetProgress=range>0?scroller.scrollTop/range:0;};
  readScroll();scroller.addEventListener('scroll',readScroll,{passive:true});
  const pointer=(event:PointerEvent)=>{if(variant!=='landing'||event.pointerType!=='mouse')return;targetX=((event.clientX/innerWidth)-.5)*1.6;targetY=2.25+((event.clientY/innerHeight)-.5)*-.55;};
  if(variant==='landing')window.addEventListener('pointermove',pointer,{passive:true});
  void import('three').then(T=>{
   if(disposed)return;
   try{
    renderer=new T.WebGLRenderer({alpha:false,antialias:innerWidth>700,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
    renderer.setClearColor(night?0x0b1019:0xf4f7fc,1);el.appendChild(renderer.domElement);
    const scene=new T.Scene();scene.background=new T.Color(night?0x0b1019:0xf4f7fc);scene.fog=new T.Fog(night?0x0b1019:0xf4f7fc,26,98);
    const camera=new T.PerspectiveCamera(48,1,.1,160);camera.position.set(0,2.4,5.5);
    scene.add(new T.HemisphereLight(night?0xc5d9ff:0xffffff,night?0x14213a:0x66758c,night?1.15:1.6));
    const key=new T.DirectionalLight(night?0x7ba7ff:0xffffff,night?2.2:2.7);key.position.set(-7,11,5);scene.add(key);
    const emerald=new T.PointLight(0x07976c,night?34:18,22);emerald.position.set(-5,3,-7);scene.add(emerald);
    const cobalt=new T.PointLight(0x2457e6,night?42:19,25);cobalt.position.set(5,4,-20);scene.add(cobalt);
    const mat=(color:number,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
    const floorMat=mat(night?0x18243a:0xdde5f0,.78,.08),wallMat=mat(night?0x111b2c:0xe9eef6,.82),edgeMat=mat(night?0x253a5a:0xc5d1e1,.58,.24),blueMat=mat(night?0x2457e6:0x6c8fe8,.4,.18),greenMat=new T.MeshStandardMaterial({color:0x07976c,roughness:.4,metalness:.12,emissive:0x07976c,emissiveIntensity:night?.28:.1}),glassMat=new T.MeshPhysicalMaterial({color:night?0x4972aa:0xa7c9e8,roughness:.18,metalness:.18,transparent:true,opacity:night?.27:.2,clearcoat:.6,side:T.DoubleSide});
    const box=(w:number,h:number,d:number,x:number,y:number,z:number,material:Three.Material,cast=false)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=cast;mesh.receiveShadow=true;scene.add(mesh);return mesh;};
    // A continuous architectural gallery: shared floor, curved route, ceiling ribs,
    // and connected room bays. These are parts of one environment, not display models.
    let route:Three.CatmullRomCurve3|undefined;
    if(variant==='landing'){
     const landingFloor=mat(night?0x152237:0xd8e2ef,.76,.12),portalBlue=mat(0x2457e6,.32,.25),portalGreen=new T.MeshStandardMaterial({color:0x07976c,roughness:.35,metalness:.18,emissive:0x07976c,emissiveIntensity:night?.55:.22}),portalGlass=new T.MeshPhysicalMaterial({color:night?0x2457e6:0x9fb9e7,roughness:.12,metalness:.2,transparent:true,opacity:night?.36:.32,clearcoat:.8,side:T.DoubleSide});
     box(32,.55,42,0,-1.25,-9,landingFloor);
     box(32,.2,.22,0,-.9,-29,edgeMat);box(32,.2,.22,0,-.9,11,edgeMat);
     for(let side of [-1,1]){box(.2,7,42,side*15,2,-9,wallMat);for(let i=0;i<5;i++)box(.12,7,.15,side*(4.7+i*2.1),2,-9,edgeMat);}
     for(let i=0;i<13;i++){const z=8-i*2.7;box(30,.045,.045,0,-.95,z,edgeMat);}
     for(let i=0;i<3;i++){
      const x=(i-1)*5.6,z=-12,w=3.15,h=5.8,frame=i===1?portalGreen:portalBlue;
      box(.19,h,.32,x-w/2,1.65,z,frame);box(.19,h,.32,x+w/2,1.65,z,frame);box(w,.19,.32,x,1.65+h/2,z,frame);
      box(w-.12,h-.12,.07,x,1.65,z+.15,portalGlass);
      box(w+.75,.08,.5,x,-.85,z,frame);
      // Threshold light is part of the architecture and links each route to the floor.
      box(w+.5,.05,1.4,x,-.88,z+1.1,i===1?portalGreen:portalBlue);
      const pointLight=new T.PointLight(i===1?0x07976c:0x2457e6,night?18:9,14);pointLight.position.set(x,2.4,z+1);scene.add(pointLight);
     }
     for(let i=0;i<7;i++){const z=-2-i*4;box(30,.12,.12,0,5.45,z,edgeMat);}
    }else{
    box(25,.48,150,0,-1.15,-66,floorMat);
    box(.18,.035,145,0,-.89,-65,edgeMat);
    const pathPts=[new T.Vector3(0,-.87,7),new T.Vector3(-1.1,-.87,-5),new T.Vector3(-.55,-.87,-17),new T.Vector3(1.25,-.87,-29),new T.Vector3(.55,-.87,-42),new T.Vector3(-1.3,-.87,-55),new T.Vector3(0,-.87,-72)];
    route=new T.CatmullRomCurve3(pathPts,false,'catmullrom',.42);
    const path=new T.Mesh(new T.TubeGeometry(route,220,1.58,12,false),mat(night?0x263754:0xb9c9dc,.72,.08));scene.add(path);
    const guide=new T.Mesh(new T.TubeGeometry(route,220,.035,8,false),greenMat);guide.position.y=.07;scene.add(guide);
    for(let side of [-1,1]){
     box(.2,4,143,side*8,1,-65,wallMat);
     // Glass openings between structural columns give the corridor depth.
     for(let i=0;i<8;i++){const z=-4-i*9;box(.09,5,.18,side*5.25,1.2,z,edgeMat);box(.035,4.55,7.6,side*5.25,1.15,z,glassMat);}
    }
    for(let i=0;i<9;i++){
     const z=3-i*9.1;
     // Repeated ceiling ribs make the travel legible without turning the page into a game.
     box(10,.12,.18,0,4.35,z,edgeMat);box(.16,5,.16,-5,1.75,z,edgeMat);box(.16,5,.16,5,1.75,z,edgeMat);
     const glow=box(.055,.035,2.1,i%2?-3.9:3.9,4.22,z-1.1,i%2?greenMat:blueMat);glow.rotation.y=i%2?.08:-.08;
     // Connected alcoves: low plinths, vertical partitions and lit thresholds.
     for(const side of [-1,1]){
      const x=side*(2.9+(i%2)*.6);
      box(4.4,.12,5.8,x,-.75,z-3,edgeMat);
      box(.12,3.25,5.8,x+side*2.18,.88,z-3,wallMat);
      box(.12,3.25,5.8,x-side*2.18,.88,z-3,wallMat);
      box(4.4,.12,.12,x,.02,z-5.9,greenMat);
      box(4.4,.1,.12,x,2.6,z-5.9,blueMat);
      // architectural wall planes and inset panels, not floating objects
      box(3.8,2.35,.12,x,1.12,z-5.72,side<0?glassMat:wallMat);
      for(let j=0;j<3;j++)box(.035,1.65,.035,x-1.1+j*1.1,1.12,z-5.62,edgeMat);
     }
     if(i<8){for(let side of [-1,1]){const lamp=box(.045,1.9,.045,side*4.55,.1,z-4.55,edgeMat);box(.27,.08,.27,side*4.55,1.08,z-4.55,i%2?greenMat:blueMat);}}
    }
    // A quiet vanishing-point feature gives the route a destination.
    const portalGroup=new T.Group();portalGroup.position.set(0,1.15,-72);scene.add(portalGroup);
    const archMat=blueMat;
    const arch=(w:number,h:number,d:number,x:number,y:number)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),archMat);m.position.set(x,y,0);portalGroup.add(m);};
    arch(.16,4.5,.2,-2.2,0);arch(.16,4.5,.2,2.2,0);arch(4.4,.16,.2,0,2.18);
    }
    const resize=()=>{if(!renderer)return;const w=el.clientWidth||innerWidth,h=el.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(variant==='landing'){camera.fov=innerWidth<700?58:46;camera.position.set(0,innerWidth<700?2.1:2.25,innerWidth<700?10:8.5);camera.lookAt(0,1.35,-10);camera.updateProjectionMatrix();}};
    const ro=new ResizeObserver(resize);ro.observe(scroller);resize();
    const tick=(now:number)=>{if(disposed)return;frame=requestAnimationFrame(tick);if(document.hidden||now-last<(innerWidth<700?50:33))return;last=now;
     progress=reduced?0:progress+(targetProgress-progress)*.075;
     if(variant==='portfolio'){
      const point=route!.getPointAt(Math.min(.999,progress));const ahead=route!.getPointAt(Math.min(.999,progress+.035));
      camera.position.set(point.x,1.15+(innerWidth<700?.05:.42),point.z+4.25);camera.lookAt(ahead.x,.05,ahead.z-2.4);
      emerald.position.z=-7-progress*55;cobalt.position.z=-20-progress*48;
     }else if(!reduced){camera.position.x+=(targetX-camera.position.x)*.035;camera.position.y+=(targetY-camera.position.y)*.035;camera.lookAt(0,1.35,-10);}
     renderer!.render(scene,camera);
    };
    frame=requestAnimationFrame(tick);
    cleanup=()=>{ro.disconnect();scene.traverse(obj=>{if(obj instanceof T.Mesh){obj.geometry.dispose();const materials=Array.isArray(obj.material)?obj.material:[obj.material];materials.forEach(m=>{if(m instanceof T.MeshPhysicalMaterial)m.map?.dispose();m.dispose();});}});renderer?.dispose();renderer?.domElement.remove();};
   }catch{el.dataset.failed='true';}
  }).catch(()=>{if(!disposed)el.dataset.failed='true';});
  return()=>{disposed=true;scroller.removeEventListener('scroll',readScroll);window.removeEventListener('pointermove',pointer);cancelAnimationFrame(frame);cleanup();};
 },[night,variant]);
 return <div ref={host} className={'continuous-world continuous-world-'+variant} aria-hidden="true" data-continuous-world="true"/>;
}
