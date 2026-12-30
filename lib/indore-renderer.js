// GALI 3: lazy-loaded Three.js lighting/rendering and Rapier swept collision.
// Neither library is loaded on the professional portfolio route.
import * as T from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

let ready,signFont,facadeAtlas;
export async function prepareIndore(){
  if(!ready) ready=RAPIER.init().then(()=>true).catch(e=>{console.warn('GALI physics fallback',e);return false;});
  if(!signFont&&typeof FontFace!=='undefined'){signFont=new FontFace('Gali Hindi','url(/gali-assets/indori-signs.woff)',{weight:'700'}).load().then(f=>document.fonts.add(f)).catch(()=>null);}
  // A single 1024px WebP atlas contains the four painted building elevations.
  if(!facadeAtlas)facadeAtlas=new T.TextureLoader().loadAsync('/gali-assets/indore-facades.webp?v=1').then(tex=>{tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;}).catch(e=>{console.warn('GALI facade asset unavailable; using original geometry',e);facadeAtlas=null;return null;});
  const [physicsReady,,atlas]=await Promise.all([ready,signFont,facadeAtlas]);
  return {createRenderer:canvas=>createRenderer(canvas,atlas),createPhysics:physicsReady?createPhysics:null};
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
export function createRenderer(canvas,atlas=null){
  const mobile=matchMedia('(pointer:coarse)').matches,low=mobile||(navigator.hardwareConcurrency||4)<4,cinematic=!!atlas;
  const renderer=new T.WebGLRenderer({canvas,antialias:!low,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=cinematic?T.ACESFilmicToneMapping:T.NeutralToneMapping;renderer.toneMappingExposure=cinematic?1.08:1.02;
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.15,300);
  const skyDay=new T.Color(cinematic?'#80AABF':'#75B4DF'),skyHorizon=new T.Color(cinematic?'#F4C99F':'#D9D8BC'),skyNight=new T.Color('#0F1C39'),nightHorizon=new T.Color('#374569'),skyWet=new T.Color('#829CA6'),oldCityHorizon=new T.Color('#F8CF9E'),modernHorizon=new T.Color('#C8D5CC');
  scene.fog=new T.Fog(skyHorizon.clone(),50,136);
  const hemi=new T.HemisphereLight('#D4E5F8','#BE966F',1.55);scene.add(hemi);
  const sun=new T.DirectionalLight('#FFD3A1',2.1);sun.castShadow=!low;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-39,right:39,top:39,bottom:-39,near:.5,far:145});sun.shadow.bias=-.0003;sun.shadow.normalBias=.035;sun.shadow.radius=3;scene.add(sun,sun.target);
  const sky=new T.Mesh(new T.SphereGeometry(248,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{zenith:{value:skyDay.clone()},horizon:{value:skyHorizon.clone()},night:{value:0}},vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`varying vec3 vDir;uniform vec3 zenith;uniform vec3 horizon;uniform float night;void main(){vec3 d=normalize(vDir);float t=pow(clamp(d.y*1.8,0.0,1.0),.58);vec3 c=mix(horizon,zenith,t);float s=max(0.,dot(d,normalize(vec3(-.55,.50,.63))));c+=vec3(1.,.62,.30)*pow(s,65.)*(1.-night)*.22;float m=dot(d,normalize(vec3(.28,.52,-.75)));c+=vec3(.75,.83,1.)*(smoothstep(.9991,.9995,m)*.95+pow(max(0.,m),180.)*.11)*night;vec3 cell=floor(d*350.);float star=step(.9986,fract(sin(dot(cell,vec3(127.1,311.7,74.7)))*43758.5453));c+=vec3(.48,.61,.94)*star*night*smoothstep(.05,.4,d.y);gl_FragColor=vec4(c,1.);#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace(';#include',';\n#include')}));sky.frustumCulled=false;sky.renderOrder=-20;scene.add(sky);
  // Controlled, per-vertex emission: a lamp, sign or glowing window lights up, not the entire building.
  // At most five active practical lights regardless of the size of the map, plus cheap additive halos.
  const surface=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.86,metalness:.035});
  const nightValue={value:0},wetValue={value:0};
  surface.onBeforeCompile=shader=>{shader.uniforms.galiNight=nightValue;shader.uniforms.galiWet=wetValue;shader.vertexShader='attribute float galiEmission; varying float vGaliEmission; varying vec3 galiWorld;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\ngaliWorld=(modelMatrix*vec4(transformed,1.0)).xyz; vGaliEmission=galiEmission;');shader.fragmentShader='uniform float galiNight; uniform float galiWet; varying float vGaliEmission; varying vec3 galiWorld;\nfloat galiHash(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nfloat grain=galiHash(floor(galiWorld*13.0));diffuseColor.rgb*=.965+grain*.06;float ground=step(abs(galiWorld.y-.15),.08);diffuseColor.rgb*=1.-galiWet*ground*.15;`);shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(diffuseColor.rgb,vec3(1.,.61,.26),.62)*vGaliEmission*vGaliEmission*(.05+galiNight*2.2);');};
  surface.customProgramCacheKey=()=> 'gali-cinema-v1';
  const facadeMat=cinematic?new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,color:0xffffff}):null;
  if(atlas){atlas.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());atlas.needsUpdate=true;}
  // Original painted foliage generated locally once; two alpha-tested planes
  // per crown replace hundreds of triangles without using translucent sorting.
  function foliageTexture(){
    const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');let seed=184;
    const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const clusters=[[126,139,78,80],[74,130,48,57],[176,122,55,62],[107,70,51,54],[156,66,44,47],[143,172,57,44]];
    const colors=['#3c5637','#435f39','#597740','#688844','#81914c','#91a653','#b3b76b'];
    clusters.forEach(([x,y,rx,ry],i)=>{ctx.fillStyle=i%2?'#4b6b3d':'#3c5937';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();});
    for(let i=0;i<1150;i++){const cl=clusters[Math.floor(rnd()*clusters.length)],a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*.98,x=cl[0]+Math.cos(a)*cl[2]*r,y=cl[1]+Math.sin(a)*cl[3]*r,rr=2+rnd()*9;
      const shade=Math.min(colors.length-1,Math.floor((1-y/245)*4+rnd()*3));ctx.fillStyle=colors[Math.max(0,shade)];ctx.globalAlpha=.65+rnd()*.35;ctx.beginPath();ctx.ellipse(x,y,rr,rr*(.55+rnd()*.5),a,0,Math.PI*2);ctx.fill();}
    ctx.globalAlpha=1;const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  const foliageTex=cinematic?foliageTexture():null,foliageMat=foliageTex?new T.MeshLambertMaterial({map:foliageTex,alphaTest:.35,side:T.DoubleSide,color:0xffffff}):null;
  const practical=[];
  // Rajwada facade wash, food lane, road lamps and Chappan storefronts.
  for(const x of [-9,-4,4,9])practical.push({x,y:1.3,z:-63.4,w:44,c:'#FFC278',d:16});
  for(const x of [-8,8])for(const z of [-51,-39,-26,4,31,54])practical.push({x,y:4.6,z,w:32,c:'#FFCA84',d:14});
  for(const x of [-38,-30])for(let i=0;i<6;i++)practical.push({x,y:3.2,z:-82+i*3.8,w:27,c:i%2?'#FFF0C8':'#FFD58A',d:10,market:true});
  for(const x of [66,77])for(const z of [-53,-26,-6,9,32])practical.push({x,y:4.5,z,w:31,c:'#FBE1A6',d:15});
  for(const z of [-77,-69])practical.push({x:-79,y:2.5,z,w:42,c:'#FFC281',d:15});
  const activeLights=Array.from({length:cinematic?(low?1:2):(low?3:5)},()=>{const l=new T.PointLight('#FFC985',0,15,2);scene.add(l);return l;});
  const auraCanvas=document.createElement('canvas');auraCanvas.width=auraCanvas.height=64;const ctx=auraCanvas.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(255,243,199,.95)');grad.addColorStop(.18,'rgba(255,204,115,.30)');grad.addColorStop(.5,'rgba(255,160,58,.08)');grad.addColorStop(1,'rgba(255,124,32,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);const auraTex=new T.CanvasTexture(auraCanvas);auraTex.colorSpace=T.SRGBColorSpace;
  const halos=Array.from({length:low?5:10},()=>{const mat=new T.SpriteMaterial({map:auraTex,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});const sprite=new T.Sprite(mat);scene.add(sprite);return sprite;});
  const models=[],signSpecs=[],signBatches=[],color=new T.Color();let signAtlas=null,frame=0,drawCalls=0,lastW=0,lastH=0,lastLightX=Infinity,lastLightZ=Infinity,lastShadowX=Infinity,lastShadowZ=Infinity,shadowDowngraded=false,lastNight=-1,nearest=practical;
  function quadGeometry(quads,withColor=false){
    const n=quads.length*6,position=new Float32Array(n*3),uv=new Float32Array(n*2),colors=withColor?new Float32Array(n*3):null;
    let i=0;for(const q of quads){
      const [u0,v0,u1,v1]=q.uv||[0,0,1,1],uvs=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
      if(withColor)color.set(q.tint||'#ffffff');
      for(const k of [0,1,2,0,2,3]){position.set(q.points[k],i*3);uv.set(uvs[k],i*2);if(colors)colors.set([color.r,color.g,color.b],i*3);i++;}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));if(colors)g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  function upload(m,staticWorld=false){
    const parts=[];
    const n=m.data.length/10;
    if(n>0){const pos=new Float32Array(n*3),normal=new Float32Array(n*3),colors=new Float32Array(n*3),emission=new Float32Array(n);
      for(let i=0;i<n;i++){const j=i*10,k=i*3;pos[k]=m.data[j];pos[k+1]=m.data[j+1];pos[k+2]=m.data[j+2];normal[k]=m.data[j+3];normal[k+1]=m.data[j+4];normal[k+2]=m.data[j+5];color.setRGB(m.data[j+6],m.data[j+7],m.data[j+8],T.SRGBColorSpace);colors[k]=color.r;colors[k+1]=color.g;colors[k+2]=color.b;emission[i]=m.data[j+9];}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('galiEmission',new T.BufferAttribute(emission,1));g.computeBoundingSphere();parts.push({geometry:g,material:surface,cast:staticWorld||!cinematic});
    }
    if(facadeMat&&m.facades?.length){
      const quads=m.facades.map(f=>{const col=f.tile%2,row=Math.floor(f.tile/2),u=col*.5,v=(1-row)*.5,p=.0035;return {...f,uv:[u+p,v+p,u+.5-p,v+.5-(f.tile===0?.022:p)]};});
      parts.push({geometry:quadGeometry(quads,true),material:facadeMat,cast:false});
    }
    if(foliageMat&&m.foliage?.length){
      const quads=[];for(const t of m.foliage){const [x,y,z]=t.center,a=t.w/2;for(const theta of [Math.PI/4,3*Math.PI/4]){const dx=Math.cos(theta)*a,dz=Math.sin(theta)*a;quads.push({points:[[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+t.h,z+dz],[x-dx,y+t.h,z-dz]]});}}
      parts.push({geometry:quadGeometry(quads),material:foliageMat,cast:false});
    }
    const model={parts,instances:[],used:0};models.push(model);return model;
  }
  function draw(model,x=0,y=0,z=0,yaw=0,pitch=0){
    let obj=model.instances[model.used++];if(!obj){
      obj=new T.Group();obj.rotation.order='YXZ';
      for(const part of model.parts){const mesh=new T.Mesh(part.geometry,part.material);mesh.castShadow=part.cast;mesh.receiveShadow=true;obj.add(mesh);}
      scene.add(obj);model.instances.push(obj);
    }obj.visible=true;obj.position.set(x,y,z);obj.rotation.set(pitch,yaw,0,'YXZ');drawCalls+=model.parts.length;
  }
  function makeSign(text,subtitle,x,y,z,yaw,width,height,color='#6b4230',nightOnly=false){signSpecs.push({text,subtitle,x,y,z,yaw,width,height,color,nightOnly});}
  function buildSigns(){
    if(signAtlas||!signSpecs.length)return;const sw=256,sh=64,cols=4,rows=Math.ceil(signSpecs.length/cols),a=document.createElement('canvas');a.width=sw*cols;a.height=2**Math.ceil(Math.log2(rows*sh));const c=a.getContext('2d'),day=[],night=[];
    for(const [i,s] of signSpecs.entries()){
      const px=i%cols*sw,py=Math.floor(i/cols)*sh;c.save();c.translate(px,py);c.fillStyle=s.color;c.fillRect(0,0,sw,sh);c.strokeStyle='#e3c38d';c.lineWidth=3;c.strokeRect(3,3,sw-6,sh-6);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff5df';c.font='bold 25px Gali Hindi, Noto Sans Devanagari, Mangal, Nirmala UI, sans-serif';c.fillText(s.text,sw/2,25,sw-18);if(s.subtitle){c.font='bold 11px sans-serif';c.fillText(s.subtitle,sw/2,47,sw-18);}c.restore();
      const hw=s.width/2,hh=s.height/2,dx=Math.cos(s.yaw)*hw,dz=-Math.sin(s.yaw)*hw;
      const q={points:[[s.x-dx,s.y-hh,s.z-dz],[s.x+dx,s.y-hh,s.z+dz],[s.x+dx,s.y+hh,s.z+dz],[s.x-dx,s.y+hh,s.z-dz]],uv:[(px+1)/a.width,1-(py+sh-1)/a.height,(px+sw-1)/a.width,1-(py+1)/a.height]};(s.nightOnly?night:day).push(q);
    }
    signAtlas=new T.CanvasTexture(a);signAtlas.colorSpace=T.SRGBColorSpace;
    for(const [quads,nightOnly] of [[day,false],[night,true]])if(quads.length){const g=quadGeometry(quads),material=new T.MeshBasicMaterial({map:signAtlas,side:T.DoubleSide}),mesh=new T.Mesh(g,material);scene.add(mesh);signBatches.push({mesh,g,material,nightOnly});}
  }
  function begin(_vp,eye,night,wet,look,fov=66,quality=1){
    frame++;drawCalls=0;for(const model of models)model.used=0;buildSigns();
    if(lastW!==canvas.width||lastH!==canvas.height){lastW=canvas.width;lastH=canvas.height;renderer.setSize(lastW,lastH,false);}
    camera.position.set(...eye);camera.lookAt(...look);camera.aspect=canvas.width/canvas.height;camera.fov=fov;
    camera.updateProjectionMatrix();sky.position.copy(camera.position);
    const heritage=Math.max(0,1-Math.hypot(look[0],look[2]+65)/105);
    const modern=Math.max(0,1-Math.hypot(look[0]-70,look[2]+15)/90);
    sky.material.uniforms.zenith.value.copy(skyDay).lerp(skyNight,night).lerp(skyWet,wet?.52:0);
    sky.material.uniforms.horizon.value.copy(skyHorizon).lerp(oldCityHorizon,heritage*.65).lerp(modernHorizon,modern*.48).lerp(nightHorizon,night).lerp(skyWet,wet?.55:0);sky.material.uniforms.night.value=night;
    scene.fog.color.copy(sky.material.uniforms.horizon.value);scene.fog.near=wet?29:49;scene.fog.far=wet?92:137;
    hemi.intensity=(cinematic?1.48:1.75)-night*.62;hemi.color.set(night>.5?'#9BB4EC':'#D8E2ED');
    sun.intensity=wet?1.05:2.04-night*1.74;sun.color.set(night>.55?'#A1B9F8':'#FFD6A5');nightValue.value=night;wetValue.value=wet?1:0;
    if(facadeMat){facadeMat.color.setScalar(1-night*.12);facadeMat.emissive.setRGB(.045*night,.028*night,.014*night);}
    for(const s of signBatches){s.mesh.visible=!s.nightOnly||night>.48;s.material.color.setScalar(s.nightOnly?1:1-night*.25);}
    // Light selection runs only when the camera moves, not on every frame.
    if(Math.hypot(look[0]-lastLightX,look[2]-lastLightZ)>3||frame===1){lastLightX=look[0];lastLightZ=look[2];nearest=practical.map(p=>({p,d:Math.hypot(p.x-look[0],p.z-look[2])})).sort((a,b)=>a.d-b.d).map(a=>a.p);}
    for(let i=0;i<activeLights.length;i++){const p=nearest[i],l=activeLights[i];l.position.set(p.x,p.y,p.z);l.color.set(p.c);l.intensity=night*p.w*1.25;l.distance=p.d;}
    for(let i=0;i<halos.length;i++){const p=nearest[i],h=halos[i];h.position.set(p.x,p.y+.07,p.z);h.scale.setScalar(p.market?1.35:1.2);h.material.opacity=night*.67;h.visible=night>.08;}
    // Only static scenery is shadow-casted. Refresh when the view moves to a
    // new block, not several times a second. Low devices use baked/blob shadows.
    if(quality<.75&&!shadowDowngraded){shadowDowngraded=true;renderer.shadowMap.enabled=false;sun.castShadow=false;}
    const cx=Math.round(look[0]/8)*8,cz=Math.round(look[2]/8)*8;
    if(renderer.shadowMap.enabled&&(cx!==lastShadowX||cz!==lastShadowZ||Math.abs(lastNight-night)>.2)){
      lastShadowX=cx;lastShadowZ=cz;lastNight=night;sun.target.position.set(cx,0,cz);sun.position.set(cx-39,51,cz+32);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;
    }else if(!renderer.shadowMap.enabled){sun.target.position.set(0,0,0);sun.position.set(-39,51,32);}
  }
  function end(){for(const model of models)for(let i=model.used;i<model.instances.length;i++)model.instances[i].visible=false;renderer.render(scene,camera);}
  function dispose(){
    for(const m of models){for(const part of m.parts)part.geometry.dispose();for(const obj of m.instances)scene.remove(obj);}
    for(const s of signBatches){s.g.dispose();s.material.dispose();}signAtlas?.dispose();facadeMat?.dispose();foliageMat?.dispose();foliageTex?.dispose();
    surface.dispose();for(const h of halos)h.material.dispose();auraTex.dispose();sky.geometry.dispose();sky.material.dispose();sun.shadow.dispose();renderer.dispose();
  }
  return {upload,draw,begin,end,makeSign,dispose,cinematic,stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,quality:low||shadowDowngraded?'low':'high',art:cinematic?'painted':'classic'})};
}
