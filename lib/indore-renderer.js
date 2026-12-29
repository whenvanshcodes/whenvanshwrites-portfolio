// GALI 3: lazy-loaded Three.js lighting/rendering and Rapier swept collision.
// Neither library is loaded on the professional portfolio route.
import * as T from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

let ready;
export async function prepareIndore(){
  if(!ready) ready=RAPIER.init().then(()=>true).catch(e=>{console.warn('GALI physics fallback',e);return false;});
  const physicsReady=await ready;
  return {createRenderer,createPhysics:physicsReady?createPhysics:null};
}
export function createPhysics(boxes){
  const world=new RAPIER.World({x:0,y:0,z:0});
  for(const b of boxes)world.createCollider(RAPIER.ColliderDesc.cuboid(b.w/2,5,b.d/2).setTranslation(b.x,5,b.z));
  world.step();
  const balls=new Map(),rot={x:0,y:0,z:0,w:1};
  return {move(x,z,dx,dz,radius){
    if(Math.hypot(dx,dz)<1e-7)return {x,z,hit:false};
    if(!balls.has(radius))balls.set(radius,new RAPIER.Ball(radius));
    const shape=balls.get(radius),cast=(x,z,dx,dz)=>world.castShape({x,y:1,z},rot,{x:dx,y:0,z:dz},shape,.015,1,false);
    const hit=cast(x,z,dx,dz);if(!hit)return{x:x+dx,z:z+dz,hit:false};
    const toi=Math.max(0,Math.min(1,hit.time_of_impact-.008)),px=x+dx*toi,pz=z+dz*toi;
    const remain=1-toi,n=hit.normal1,dot=(dx*n.x+dz*n.z)*remain;
    const sx=dx*remain-Math.min(0,dot)*n.x,sz=dz*remain-Math.min(0,dot)*n.z;
    const slide=cast(px,pz,sx,sz),k=slide?Math.max(0,slide.time_of_impact-.01):1;
    return{x:px+sx*k,z:pz+sz*k,hit:true};
  },dispose(){world.free();balls.clear();}};
}
export function createRenderer(canvas){
  const mobile=matchMedia('(pointer:coarse)').matches,low=mobile||(navigator.hardwareConcurrency||4)<4;
  const renderer=new T.WebGLRenderer({canvas,antialias:!low,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.15,300);
  const skyDay=new T.Color('#b9d5e9'),skyHorizon=new T.Color('#dac0a3'),skyNight=new T.Color('#122137'),skyWet=new T.Color('#9ea9ae');
  scene.fog=new T.Fog(skyDay.clone(),65,170);
  const hemi=new T.HemisphereLight('#c0d7e7','#91715c',2.15);scene.add(hemi);
  const sun=new T.DirectionalLight('#ffe4bc',3.15);sun.castShadow=!low;sun.shadow.mapSize.set(low?512:1024,low?512:1024);
  Object.assign(sun.shadow.camera,{left:-39,right:39,top:39,bottom:-39,near:.5,far:145});sun.shadow.bias=-.0003;sun.shadow.normalBias=.035;sun.shadow.radius=3;scene.add(sun,sun.target);
  const sky=new T.Mesh(new T.SphereGeometry(248,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{zenith:{value:skyDay.clone()},horizon:{value:skyHorizon.clone()},night:{value:0}},vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`varying vec3 vDir;uniform vec3 zenith;uniform vec3 horizon;uniform float night;void main(){vec3 d=normalize(vDir);float t=pow(clamp(d.y*1.8,0.0,1.0),.58);vec3 c=mix(horizon,zenith,t);float s=max(0.,dot(d,normalize(vec3(-.55,.50,.63))));c+=vec3(1.,.62,.30)*pow(s,65.)*(1.-night)*.22;gl_FragColor=vec4(c,1.);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace(';#include',';\n#include')}));sky.frustumCulled=false;sky.renderOrder=-20;scene.add(sky);
  // Original world-space plaster/asphalt mottling adds texture without external texture assets.
  const surface=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.9,metalness:.025});
  const lit=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.66,metalness:.10,emissive:0xffcc83,emissiveIntensity:.035});
  for(const material of [surface,lit]){
    material.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 galiWorld;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ngaliWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');shader.fragmentShader='varying vec3 galiWorld;\nfloat galiHash(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nfloat g=galiHash(floor(galiWorld*22.0));float coarse=galiHash(floor(galiWorld*2.3));diffuseColor.rgb*=.91+g*.095+coarse*.085;`);};
    material.customProgramCacheKey=()=> 'gali-world-texture-v3';
  }
  const models=[],signs=[],color=new T.Color();let frame=0,drawCalls=0,lastW=0,lastH=0;
  function upload(m){
    const n=m.data.length/10,pos=new Float32Array(n*3),normal=new Float32Array(n*3),colors=new Float32Array(n*3);let glow=0;
    for(let i=0;i<n;i++){const j=i*10,k=i*3;pos[k]=m.data[j];pos[k+1]=m.data[j+1];pos[k+2]=m.data[j+2];normal[k]=m.data[j+3];normal[k+1]=m.data[j+4];normal[k+2]=m.data[j+5];color.setRGB(m.data[j+6],m.data[j+7],m.data[j+8],T.SRGBColorSpace);colors[k]=color.r;colors[k+1]=color.g;colors[k+2]=color.b;glow+=m.data[j+9];}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeBoundingSphere();
    const model={geometry:g,instances:[],used:0,material:glow/n>.12?lit:surface};models.push(model);return model;
  }
  function draw(model,x=0,y=0,z=0,yaw=0,pitch=0){
    let obj=model.instances[model.used++];if(!obj){obj=new T.Mesh(model.geometry,model.material);obj.rotation.order='YXZ';obj.castShadow=true;obj.receiveShadow=true;scene.add(obj);model.instances.push(obj);}obj.visible=true;obj.position.set(x,y,z);obj.rotation.set(pitch,yaw,0,'YXZ');drawCalls++;
  }
  function makeSign(text,subtitle,x,y,z,yaw,width,height,color='#6b4230'){
    const a=document.createElement('canvas');a.width=512;a.height=128;const c=a.getContext('2d');c.fillStyle=color;c.fillRect(0,0,512,128);c.strokeStyle='#e3c38d';c.lineWidth=6;c.strokeRect(7,7,498,114);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff5df';c.font='bold 47px sans-serif';c.fillText(text,256,49,474);if(subtitle){c.font='bold 22px sans-serif';c.fillText(subtitle,256,93,470);}
    const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;const material=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const g=new T.PlaneGeometry(width,height),mesh=new T.Mesh(g,material);mesh.position.set(x,y,z);mesh.rotation.y=yaw;scene.add(mesh);signs.push({mesh,tex,g,material});
  }
  function begin(_vp,eye,night,wet,look,fov=66){
    frame++;drawCalls=0;for(const model of models)model.used=0;
    if(lastW!==canvas.width||lastH!==canvas.height){lastW=canvas.width;lastH=canvas.height;renderer.setSize(lastW,lastH,false);}
    camera.position.set(...eye);camera.lookAt(...look);camera.aspect=canvas.width/canvas.height;camera.fov=fov;camera.updateProjectionMatrix();sky.position.copy(camera.position);
    sky.material.uniforms.zenith.value.copy(skyDay).lerp(skyNight,night).lerp(skyWet,wet?.52:0);sky.material.uniforms.horizon.value.copy(skyHorizon).lerp(skyNight,night*.8).lerp(skyWet,wet?.55:0);sky.material.uniforms.night.value=night;
    scene.fog.color.copy(sky.material.uniforms.horizon.value);scene.fog.near=wet?32:69;scene.fog.far=wet?105:165;
    hemi.intensity=2.1-night*1.4;sun.intensity=wet?1.7:3.05-night*2.7;sun.color.set(night>.55?'#b6cbff':'#ffe2ba');lit.emissiveIntensity=.035+night*.8;
    const cx=Math.round(look[0]/4)*4,cz=Math.round(look[2]/4)*4;sun.target.position.set(cx,0,cz);sun.position.set(cx-36,57,cz+29);sun.target.updateMatrixWorld();if(frame%4===1)renderer.shadowMap.needsUpdate=true;
  }
  function end(){for(const model of models)for(let i=model.used;i<model.instances.length;i++)model.instances[i].visible=false;renderer.render(scene,camera);}
  function dispose(){for(const m of models){m.geometry.dispose();for(const obj of m.instances)scene.remove(obj);}for(const s of signs){s.tex.dispose();s.g.dispose();s.material.dispose();}surface.dispose();lit.dispose();sky.geometry.dispose();sky.material.dispose();sun.shadow.dispose();renderer.dispose();}
  return {upload,draw,begin,end,makeSign,dispose,stats:()=>({calls:drawCalls,triangles:renderer.info.render.triangles,quality:low?'low':'high'})};
}
