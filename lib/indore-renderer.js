// GALI 3: lazy-loaded Three.js lighting/rendering and Rapier swept collision.
// Neither library is loaded on the professional portfolio route.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import RAPIER from '@dimforge/rapier3d-compat';
import {skylineQuads} from './indore-skyline.js';

let ready,signFont,facadeAtlas,scooterAsset,humanHead,groundAssets,photoCockpit,peopleAssets,outskirtsAsset,residentAsset,heroAssets,extraFacades,horizonAsset,shopAssets,quarterAssets,canopyAsset,detailAssets;
export async function prepareIndore(){
  if(!ready) ready=RAPIER.init().then(()=>true).catch(e=>{console.warn('GALI physics fallback',e);return false;});
  if(!signFont&&typeof FontFace!=='undefined'){signFont=new FontFace('Gali Hindi','url(/gali-assets/indori-signs.woff)',{weight:'700'}).load().then(f=>document.fonts.add(f)).catch(()=>null);}
  // A single 1024px WebP atlas contains the four painted building elevations.
  if(!facadeAtlas)facadeAtlas=new T.TextureLoader().loadAsync('/gali-assets/indore-facades.webp?v=1').then(tex=>{tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;}).catch(e=>{console.warn('GALI facade asset unavailable; using original geometry',e);facadeAtlas=null;return null;});
  // Local, compact generated photography and original scooter geometry; no remote calls during play.
  const loadTexture=name=>new T.TextureLoader().loadAsync('/gali-assets/'+name+'.webp?v='+(name==='indore-horizon'||name==='indore-quarter-facades'?18:4)).then(tex=>{tex.colorSpace=T.SRGBColorSpace;return tex;}).catch(e=>{console.warn('GALI optional texture unavailable',name,e);return null;});
  if(!groundAssets)groundAssets=Promise.all(['asphalt','concrete','sandstone','dust','lotus'].map(async name=>[name,await loadTexture('ground-'+name)])).then(Object.fromEntries);
  if(!photoCockpit)photoCockpit=loadTexture('activa-cockpit');
  if(!peopleAssets)peopleAssets=Promise.all(['indori-faces','indori-clothes','indori-people'].map(loadTexture));
  if(!outskirtsAsset)outskirtsAsset=loadTexture('indore-outskirts');
  if(!residentAsset)residentAsset=new GLTFLoader().loadAsync('/gali-assets/indore-resident.glb?v=4').catch(()=>null);
  if(!heroAssets)heroAssets=Promise.all(['hero-faces','hero-clothes'].map(loadTexture));
  if(!extraFacades)extraFacades=loadTexture('indore-facades-extra');
  if(!horizonAsset)horizonAsset=loadTexture('indore-horizon');
  if(!shopAssets)shopAssets=loadTexture('indore-shopfronts');
  if(!quarterAssets)quarterAssets=loadTexture('indore-quarter-facades');
  if(!canopyAsset)canopyAsset=loadTexture('indore-canopies');
  if(!detailAssets)detailAssets=Promise.all(['grass','pavers','bark','plaster'].map(async name=>[name,await loadTexture('city-'+name)])).then(Object.fromEntries);
  if(!scooterAsset)scooterAsset=new GLTFLoader().loadAsync('/gali-assets/indore-activa.glb?v=2').catch(e=>{console.warn('GALI scooter asset unavailable',e);return null;});
  if(!humanHead)humanHead=fetch('/gali-assets/indore-human-head.json').then(r=>r.ok?r.json():null).catch(()=>null);
  const [physicsReady,,atlas,scooter,head,ground,cockpit,people,outskirts,resident,hero,extra,horizon,shops,quarter,canopies,detail]=await Promise.all([ready,signFont,facadeAtlas,scooterAsset,humanHead,groundAssets,photoCockpit,peopleAssets,outskirtsAsset,residentAsset,heroAssets,extraFacades,horizonAsset,shopAssets,quarterAssets,canopyAsset,detailAssets]);
  return {createRenderer:canvas=>createRenderer(canvas,atlas,scooter,ground,cockpit,people,outskirts,resident,hero,extra,horizon,shops,quarter,canopies,detail),createPhysics:physicsReady?createPhysics:null,humanHead:head,photoPeople:!!(people[0]&&people[1])};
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
export function createRenderer(canvas,atlas=null,scooterAsset=null,ground={},cockpitTexture=null,people=[],outskirts=null,resident=null,hero=[],extra=null,horizon=null,shops=null,quarter=null,canopies=null,detail={}){
  const mobile=matchMedia('(pointer:coarse)').matches,low=(navigator.hardwareConcurrency||4)<4||(navigator.deviceMemory||4)<3,cinematic=!!atlas;
  const renderer=new T.WebGLRenderer({canvas,antialias:!low,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  renderer.info.autoReset=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=cinematic?T.ACESFilmicToneMapping:T.NeutralToneMapping;renderer.toneMappingExposure=cinematic?1.08:1.02;
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.15,300);
  // Transparent original cockpit is a separate camera-space layer. It never clips through the 3D world.
  const cockpitScene=new T.Scene(),cockpitCamera=new T.OrthographicCamera(-1,1,1,-1,0,4);
  cockpitCamera.position.z=1;
  const cockpitMesh=cockpitTexture?new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:cockpitTexture,transparent:true,depthWrite:false,depthTest:false,toneMapped:false})):null;
  // Two mirror lenses sample one real, low-resolution rear-facing scene.
  // Render only on eligible quality tiers, and no more often than every 700 ms
  // (mobile: 1.2 s). A moving speedometer needle works in every tier.
  const rearCamera=new T.PerspectiveCamera(62,2,.24,64);
  const rearTarget=cockpitMesh&&!low?new T.WebGLRenderTarget(256,128,{depthBuffer:true,stencilBuffer:false,generateMipmaps:false}):null;
  if(rearTarget){rearTarget.texture.colorSpace=T.SRGBColorSpace;rearTarget.texture.minFilter=T.LinearFilter;rearTarget.texture.magFilter=T.LinearFilter;}
  const mirrorView={value:rearTarget?.texture||cockpitTexture},mirrorMix={value:0},dashSpeed={value:0};let mirrorQuality=1,mirrorClock=-Infinity,mirrorWasVisible=false;
  const rearDir=new T.Vector3(),rearLook=new T.Vector3();
  if(cockpitMesh){
    cockpitTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());cockpitScene.add(cockpitMesh);cockpitMesh.visible=false;
    cockpitMesh.material.onBeforeCompile=shader=>{
      shader.uniforms.galiMirror=mirrorView;shader.uniforms.galiMirrorMix=mirrorMix;shader.uniforms.galiNeedle=dashSpeed;
      shader.fragmentShader='uniform sampler2D galiMirror; uniform float galiMirrorMix; uniform float galiNeedle;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        #ifdef USE_MAP
        vec2 px=vec2(vMapUv.x*1280.0,(1.0-vMapUv.y)*645.0);
        float side=step(640.0,px.x);
        vec2 lens=vec2(mix(px.x,1280.0-px.x,side)-128.0,px.y-103.0);
        // A conservative interior ellipse preserves the original mirror housing.
        vec2 q=vec2(lens.x/99.0,lens.y/70.0);
        float mask=(1.0-smoothstep(.84,1.0,length(q)))*galiMirrorMix;
        if(mask>.0001){
          vec2 reflectedUv=vec2(mix(.74,.26,side)-q.x*.23*mix(1.0,-1.0,side),.54-q.y*.43);
          vec3 glass=texture2D(galiMirror,clamp(reflectedUv,vec2(.01),vec2(.99))).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,glass*vec3(.73,.82,.9)+vec3(.035,.045,.06),mask*.84);
        }
        vec2 gauge=px-vec2(644.0,312.0);
        float gaugeR=length(gauge);
        if(gaugeR<81.0){
          // Mask only the original red zero needle, not the dial lettering.
          float redNeedle=smoothstep(.10,.24,diffuseColor.r-diffuseColor.g)*(1.0-smoothstep(5.0,8.0,abs(gauge.y+gauge.x*.117)))*step(gauge.x,-7.0);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.12,.135),redNeedle);
          float theta=3.00+clamp(galiNeedle/120.0,0.0,1.0)*3.45;
          vec2 aim=vec2(cos(theta),sin(theta));
          float along=dot(gauge,aim),across=abs(gauge.x*aim.y-gauge.y*aim.x);
          float needle=(1.0-smoothstep(1.7,3.0,across))*smoothstep(5.0,11.0,along)*(1.0-smoothstep(66.0,76.0,along));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.14,.08),needle*.97);
        }
        #endif`);
    };
    cockpitMesh.material.customProgramCacheKey=()=> 'gali-live-mirror-dial-v16';
  }
  function setCockpit(visible,steer,speed,night,wet,time,reduced){
    if(!cockpitMesh)return;cockpitMesh.visible=visible;
    if(!visible){mirrorWasVisible=false;mirrorMix.value=0;return;}
    if(!mirrorWasVisible){mirrorClock=-Infinity;mirrorWasVisible=true;}
    dashSpeed.value=Math.abs(speed)*3.6;
    const aspect=canvas.width/Math.max(1,canvas.height),imageAspect=cockpitTexture.image.width/cockpitTexture.image.height;
    const width=Math.min(aspect<1?2.18:1.86,1.70*imageAspect/aspect),height=width*aspect/imageAspect;
    const lift=Math.min(height*.82,1.13),bob=reduced?0:Math.sin(time*(5+Math.min(speed*.16,4)))*Math.min(.013,speed*.0014);
    cockpitMesh.scale.set(width,height,1);cockpitMesh.position.set(reduced?0:steer*.035,-1+lift-height/2+bob,0);
    cockpitMesh.rotation.z=reduced?0:-steer*.028;cockpitMesh.material.color.setRGB(1-night*.47-(wet?.08:0),1-night*.38-(wet?.06:0),1-night*.23);
  }
  function renderRearView(){
    const enabled=!!rearTarget&&mirrorQuality>=(mobile?.90:.82);
    if(!enabled){mirrorMix.value=0;mirrorClock=-Infinity;return;}
    const now=performance.now();if(now-mirrorClock<(mobile?1200:700))return;
    mirrorClock=now;camera.getWorldDirection(rearDir);rearDir.y=0;rearDir.normalize().negate();
    rearCamera.position.copy(camera.position).addScaledVector(rearDir,.22);rearCamera.position.y+=.06;
    rearLook.copy(rearCamera.position).addScaledVector(rearDir,12);rearLook.y-=.30;rearCamera.lookAt(rearLook);
    renderer.setRenderTarget(rearTarget);renderer.clear();renderer.render(scene,rearCamera);renderer.setRenderTarget(null);mirrorMix.value=1;
  }
  const groundMats={};for(const [name,tex] of Object.entries({...ground,grass:detail.grass,pavers:detail.pavers})){if(!tex)continue;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;
    groundMats[name]=new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:name==='asphalt'?.034:name==='lotus'?.012:name==='grass'?.008:.028,color:name==='grass'?0xd1d5bf:name==='pavers'?0xded7cb:name==='asphalt'?0xa4a6a7:0xc5c2b9,roughness:name==='lotus'?.43:.96,metalness:0,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});}
  
  // Separate micro-normal and roughness maps from a small, seamless procedural
  // height field: the albedo photo supplies color, not the fine road normals.
  const microN=128,heights=new Float32Array(microN*microN),normalBytes=new Uint8Array(microN*microN*4),roughBytes=new Uint8Array(microN*microN*4);
  let microSeed=31729;for(let i=0;i<heights.length;i++){microSeed=(Math.imul(microSeed,1664525)+1013904223)>>>0;heights[i]=microSeed/4294967296;}
  const microAt=(x,y)=>heights[((y+microN)%microN)*microN+(x+microN)%microN];
  for(let y=0;y<microN;y++)for(let x=0;x<microN;x++){const i=(y*microN+x)*4,dx=(microAt(x+1,y)-microAt(x-1,y))*.56,dy=(microAt(x,y+1)-microAt(x,y-1))*.56,len=Math.hypot(dx,dy,1);normalBytes.set([Math.round(127.5*(1-dx/len)),Math.round(127.5*(1-dy/len)),Math.round(127.5*(1+1/len)),255],i);const r=185+Math.round(microAt(x,y)*65);roughBytes.set([r,r,r,255],i);}
  const microMap=bytes=>{const tex=new T.DataTexture(bytes,microN,microN);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;};
  const roadNormals=microMap(normalBytes),roadRoughness=microMap(roughBytes);
  if(groundMats.asphalt){groundMats.asphalt.bumpMap=null;groundMats.asphalt.normalMap=roadNormals;groundMats.asphalt.normalScale.set(.6,.6);groundMats.asphalt.roughnessMap=roadRoughness;}
  const rippleTime={value:0},waterSky={value:new T.Color('#a3bbcd')},waterNight={value:0},windStrength={value:.08};
  groundMats.water=new T.MeshStandardMaterial({color:'#4e7774',roughness:.30,metalness:.10,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  function waterSurface(mat,lotus){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.galiRipple=rippleTime;shader.uniforms.galiWaterSky=waterSky;shader.uniforms.galiWaterNight=waterNight;
      shader.vertexShader='varying vec3 vGaliWaterWorld;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGaliWaterWorld=(modelMatrix*vec4(position,1.0)).xyz;');
      shader.fragmentShader='uniform float galiRipple; uniform vec3 galiWaterSky; uniform float galiWaterNight; varying vec3 vGaliWaterWorld;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #ifdef USE_MAP
        vec2 ripple=vMapUv+vec2(sin(vMapUv.y*18.0+galiRipple*.7),cos(vMapUv.x*13.0+galiRipple*.5))*.007;
        diffuseColor*=texture2D(map,ripple);
        #endif
        vec2 galiWaterXZ=vGaliWaterWorld.xz;
        float galiWave=sin(galiWaterXZ.x*8.1+galiWaterXZ.y*4.2+galiRipple*.75)*sin(galiWaterXZ.y*6.7-galiWaterXZ.x*3.2-galiRipple*.55);
        float galiGrazing=pow(1.0-clamp(abs(normalize(cameraPosition-vGaliWaterWorld).y),0.0,1.0),2.0);
        float galiGleam=pow(max(0.0,galiWave),7.0);
        diffuseColor.rgb=mix(diffuseColor.rgb,galiWaterSky,(${lotus?'.09':'.16'}+galiGrazing*${lotus?'.24':'.43'}))*(.96+.04*galiWave);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=galiWaterSky*(.024+galiGleam*.13+galiGrazing*.055)*(1.0-galiWaterNight*.82);
      `);
    };mat.customProgramCacheKey=()=>lotus?'gali-malwa-lotus-v18':'gali-malwa-nala-v18';
  }
  if(groundMats.lotus)waterSurface(groundMats.lotus,true);
  waterSurface(groundMats.water,false);
  const skyDay=new T.Color(cinematic?'#80AABF':'#75B4DF'),skyHorizon=new T.Color(cinematic?'#F4C99F':'#D9D8BC'),skyNight=new T.Color('#0F1C39'),nightHorizon=new T.Color('#374569'),skyWet=new T.Color('#829CA6'),oldCityHorizon=new T.Color('#F8CF9E'),modernHorizon=new T.Color('#C8D5CC');
  scene.fog=new T.Fog(skyHorizon.clone(),50,136);
  const hemi=new T.HemisphereLight('#D4E5F8','#BE966F',1.55);scene.add(hemi);
  const sun=new T.DirectionalLight('#FFD3A1',2.1);sun.castShadow=!low;sun.shadow.mapSize.set(mobile?1024:1536,mobile?1024:1536);
  Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:.5,far:145});sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;sun.shadow.radius=2.5;scene.add(sun,sun.target);
  const sky=new T.Mesh(new T.SphereGeometry(248,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{zenith:{value:skyDay.clone()},horizon:{value:skyHorizon.clone()},night:{value:0},wet:{value:0},clock:{value:0},dream:{value:0}},vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`
    varying vec3 vDir; uniform vec3 zenith; uniform vec3 horizon;
    uniform float night; uniform float wet; uniform float clock; uniform float dream;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
    float cloudField(vec2 p){return noise(p)*.55+noise(p*2.13)*.29+noise(p*4.7)*.16;}
    void main(){
      vec3 d=normalize(vDir);float t=pow(clamp(d.y*1.5,0.0,1.0),.60);
      vec3 c=mix(horizon,zenith,t);
      vec3 sunDir=normalize(vec3(-.55,.45,.63));
      float s=max(0.0,dot(d,sunDir));
      // Broad, painted warm sky gradients behind a soft golden sunlight disc.
      c+=vec3(1.0,.63,.33)*pow(s,13.0)*.13*(1.0-night)*(1.0-wet*.66);
      c+=vec3(1.0,.85,.60)*(smoothstep(.9987,.9995,s)*.73+pow(s,92.0)*.19)*(1.0-night)*(1.0-wet*.84);
      // Two scales of wind-driven cloud banks: coloured underside and lit edge.
      vec2 cp=d.xz/max(.18,d.y)*1.95+vec2(clock*.009,.3);
      float cn=cloudField(cp),lit=cloudField(cp+vec2(.13,-.10));
      float cloud=smoothstep(.46-wet*.09,.70-wet*.07,cn)*smoothstep(.025,.20,d.y);
      float edge=clamp((cn-lit)*3.9+.46,0.0,1.0);
      vec3 shade=mix(vec3(.64,.58,.70),vec3(.11,.14,.27),night);
      vec3 rim=mix(vec3(1.0,.88,.78),vec3(.35,.40,.61),night);
      vec3 cloudColor=mix(shade,rim,edge);cloudColor=mix(cloudColor,vec3(.41,.47,.55),wet*.65);
      c=mix(c,cloudColor,cloud*(.69+wet*.22));
      float wisps=smoothstep(.58,.82,noise(d.xz/max(.22,d.y)*5.2+vec2(clock*.018,-.9)))*smoothstep(.12,.46,d.y);
      c=mix(c,mix(vec3(.99,.82,.86),vec3(.30,.32,.47),night),wisps*.23*(1.0-wet*.65));
      float m=dot(d,normalize(vec3(.28,.52,-.75)));
      c+=vec3(.75,.83,1.0)*(smoothstep(.9989,.9994,m)*.95+pow(max(0.0,m),100.0)*.15)*night*(1.0-wet*.75);
      vec3 cell=floor(d*350.0);float star=step(.9986,fract(sin(dot(cell,vec3(127.1,311.7,74.7)))*43758.5453));
      c+=vec3(.54,.67,.98)*star*night*smoothstep(.05,.4,d.y)*(1.0-wet*.88);
      gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));sky.frustumCulled=false;sky.renderOrder=-20;scene.add(sky);
  // Controlled, per-vertex emission: a lamp, sign or glowing window lights up, not the entire building.
  // At most five active practical lights regardless of the size of the map, plus cheap additive halos.
  const surface=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.86,metalness:.035});
  const asphaltCanvas=document.createElement('canvas');asphaltCanvas.width=asphaltCanvas.height=256;
  const asphaltCtx=asphaltCanvas.getContext('2d'),pixels=asphaltCtx.createImageData(256,256);let seed=21937;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,grit=(random()-.5)*63,cloud=Math.sin(x*.13+y*.043)*9+Math.cos(y*.11-x*.037)*7,lum=Math.max(95,Math.min(220,165+grit+cloud));pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=lum;pixels.data[i+3]=255;}
  asphaltCtx.putImageData(pixels,0,0);asphaltCtx.strokeStyle='rgba(48,46,43,.23)';asphaltCtx.lineWidth=1.25;
  for(let j=0;j<9;j++){let x=random()*256,y=random()*256;asphaltCtx.beginPath();asphaltCtx.moveTo(x,y);for(let k=0;k<6;k++){x+=(random()-.45)*18;y+=(random()-.45)*18;asphaltCtx.lineTo(x,y);}asphaltCtx.stroke();}
  const streetTexture=new T.CanvasTexture(asphaltCanvas);streetTexture.wrapS=streetTexture.wrapT=T.RepeatWrapping;streetTexture.anisotropy=4;
  const nightValue={value:0},wetValue={value:0};
  // Patchy puddles use the existing cheap prefiltered reflection environment.
  // No screen-space ray tracing, render-to-texture mirrors, or extra draw calls.
  if(groundMats.asphalt){
    groundMats.asphalt.onBeforeCompile=shader=>{
      shader.uniforms.galiRoadWet=wetValue;
      shader.fragmentShader='uniform float galiRoadWet;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      #ifdef USE_MAP
        vec2 p=vMapUv;
        float pools=smoothstep(.28,.67,sin(p.x*1.7+sin(p.y*.83))*sin(p.y*1.4+p.x*.18)*.5+.5);
        roughnessFactor=mix(roughnessFactor,mix(.62,.12,pools),galiRoadWet);
      #endif`);
    };
    groundMats.asphalt.customProgramCacheKey=()=> 'gali-wet-asphalt-v5';
  }
  surface.onBeforeCompile=shader=>{shader.uniforms.galiNight=nightValue;shader.uniforms.galiWet=wetValue;shader.uniforms.galiStreet={value:streetTexture};shader.vertexShader='attribute float galiEmission; varying float vGaliEmission; varying vec3 galiWorld;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 galiPosition=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\n galiPosition=instanceMatrix*galiPosition;\n#endif\n galiWorld=(modelMatrix*galiPosition).xyz; vGaliEmission=galiEmission;');shader.fragmentShader='uniform sampler2D galiStreet; uniform float galiNight; uniform float galiWet; varying float vGaliEmission; varying vec3 galiWorld;\nfloat galiHash(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nfloat grain=galiHash(floor(galiWorld*13.0));diffuseColor.rgb*=.965+grain*.06;float ground=step(abs(galiWorld.y-.15),.13);float aggregate=texture2D(galiStreet,galiWorld.xz*.42).r;float darkRoad=1.-smoothstep(.19,.42,dot(diffuseColor.rgb,vec3(.333)));diffuseColor.rgb*=mix(1.,.82+aggregate*.27,ground*mix(.35,1.,darkRoad));diffuseColor.rgb*=1.-galiWet*ground*.15;float contact=1.-smoothstep(.18,1.05,galiWorld.y);diffuseColor.rgb*=1.-contact*(1.-ground)*.19;`);shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(diffuseColor.rgb,vec3(1.,.61,.26),.62)*vGaliEmission*vGaliEmission*(.05+galiNight*2.2);');};
  surface.customProgramCacheKey=()=> 'gali-cinema-v16';
  // Shared materials, not unique shaders per car. Broad highlights read as painted metal.
  // Tiny procedural cubemap gives dark automotive glass and curved paint a
  // plausible sky/building reflection without fetching a heavy HDRI.
  const reflectionFaces=Array.from({length:6},(_,i)=>{
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,64);
    g.addColorStop(0,i===3?'#A59A8F':'#A4B7D3');g.addColorStop(.40,'#E8D4C9');g.addColorStop(.46,'#C5B6AC');g.addColorStop(1,'#55595A');x.fillStyle=g;x.fillRect(0,0,64,64);
    if(i!==2&&i!==3){for(let j=0;j<4;j++){const w=9+(j%2)*4,h=15+((j+i)%3)*5;x.fillStyle=j%2?'#A69581':'#D0C5AE';x.fillRect(j*17,29-h,w,h+14);x.fillStyle='#74838A';x.fillRect(j*17+2,30-h,5,h-3);}}return c;
  });
  const reflectionMap=new T.CubeTexture(reflectionFaces);reflectionMap.colorSpace=T.SRGBColorSpace;reflectionMap.needsUpdate=true;
  const vehiclePaint=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.33,metalness:.31,clearcoat:.75,clearcoatRoughness:.22,envMap:reflectionMap,envMapIntensity:.77});
  const vehicleGlass=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.19,metalness:.43,envMap:reflectionMap,envMapIntensity:1.08});
  const vehicleTrim=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84,metalness:.025});
  const vehicleLamp=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
  const shadeCtx=shadeCanvas.getContext('2d'),shadeGrad=shadeCtx.createRadialGradient(32,32,2,32,32,32);
  shadeGrad.addColorStop(0,'rgba(15,19,19,.65)');shadeGrad.addColorStop(.30,'rgba(18,22,22,.50)');shadeGrad.addColorStop(.63,'rgba(25,28,29,.18)');shadeGrad.addColorStop(1,'rgba(28,31,33,0)');
  shadeCtx.fillStyle=shadeGrad;shadeCtx.fillRect(0,0,64,64);
  const shadeTex=new T.CanvasTexture(shadeCanvas),shadeMat=new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false});
  const steamCanvas=document.createElement('canvas');steamCanvas.width=steamCanvas.height=64;const steamCtx=steamCanvas.getContext('2d'),mist=steamCtx.createRadialGradient(32,28,3,32,30,31);mist.addColorStop(0,'rgba(247,236,221,.30)');mist.addColorStop(.55,'rgba(247,236,221,.11)');mist.addColorStop(1,'rgba(247,236,221,0)');steamCtx.fillStyle=mist;steamCtx.fillRect(0,0,64,64);const steamTex=new T.CanvasTexture(steamCanvas),steamMat=new T.MeshBasicMaterial({map:steamTex,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const ghostMat=new T.MeshBasicMaterial({color:0x76d9ee,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide});
  const actorMaterials={ghost:ghostMat,paint:vehiclePaint,glass:vehicleGlass,trim:vehicleTrim,lamp:vehicleLamp,shadow:shadeMat,steam:steamMat};
  // District palettes are mixed by distance; no post-processing render targets.
  const grade=(x,z,day,horizon,sun,ambient,ground,exposure,fog)=>({x,z,day:new T.Color(day),horizon:new T.Color(horizon),sun:new T.Color(sun),ambient:new T.Color(ambient),ground:new T.Color(ground),exposure,fog});
  const grades=[
    grade(0,-75,'#7EAFC5','#F5C69B','#FFD0A0','#E1E9F5','#B78D6C',1.13,130),
    grade(-34,-74,'#86A5BC','#EAC2A2','#FFD0A1','#CCD9EC','#B18A72',1.10,112),
    grade(47,-73,'#8EB3C7','#F4DBBD','#FFE1B6','#E2EBF0','#AA9478',1.10,132),
    grade(70,-48,'#91B8D0','#D8DEE1','#FFF1CD','#D7E7F7','#9C9E9A',1.06,155),
    grade(74,-4,'#83B5CE','#F3C6A0','#FFE2AD','#DDE9F8','#BA946F',1.12,135),
    grade(77,29,'#92B5C8','#EAD7B8','#FFE6BE','#DCEBF6','#BAA38B',1.08,141),
    grade(0,45,'#83B0C6','#E7D2B4','#FFE1AC','#D4E6F6','#B1A38A',1.08,143),
    grade(78,72,'#91BED6','#E6E5C5','#FFF0C0','#D6E9F4','#9FAD83',1.10,162)
  ],mixDay=new T.Color(),mixHorizon=new T.Color(),mixSun=new T.Color(),mixAmbient=new T.Color(),mixGround=new T.Color(),nightSun=new T.Color('#859EC9'),nightAmbient=new T.Color('#9AAEDC'),nightGround=new T.Color('#705744');
  // Shared atlases for photographic, feathered skin / fabric on genuine animated 3D geometry.
  // Only body meshes with marked vertex ranges use this second shader. Buildings and arms retain the fast surface shader.
  const [faceTex,clothTex,peopleTex]=people;
  const photoSurface=faceTex&&clothTex?new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.92}):null;
  if(photoSurface){
    faceTex.anisotropy=clothTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    photoSurface.onBeforeCompile=shader=>{
      shader.uniforms.galiFaces={value:faceTex};shader.uniforms.galiClothes={value:clothTex};
      shader.vertexShader='attribute vec4 galiPhoto; varying vec4 vGaliPhoto;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGaliPhoto=galiPhoto;');
      shader.fragmentShader='uniform sampler2D galiFaces; uniform sampler2D galiClothes; varying vec4 vGaliPhoto;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec4 photographed=mix(texture2D(galiClothes,vGaliPhoto.xy),texture2D(galiFaces,vGaliPhoto.xy),step(.5,vGaliPhoto.w));
diffuseColor.rgb=mix(diffuseColor.rgb,photographed.rgb,clamp(vGaliPhoto.z*photographed.a,0.,1.));`);
    };photoSurface.customProgramCacheKey=()=> 'gali-photographic-residents-v1';
  }
  const peopleMat=peopleTex?new T.MeshLambertMaterial({map:peopleTex,side:T.DoubleSide,alphaTest:.57,transparent:false,depthWrite:true}):null;
  if(peopleTex)peopleTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const outskirtsMat=outskirts?new T.MeshStandardMaterial({map:outskirts,bumpMap:outskirts,bumpScale:.024,roughness:.89,vertexColors:true,side:T.DoubleSide,color:0xffffff}):null;
  if(outskirts)outskirts.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const eyeHeights=[.53,.55,.54,.55,.60,.63,.53,.56,.57,.55,.56,.56,.55,.60,.53,.54];
  const lim=(v,a,b)=>Math.max(a,Math.min(b,v));
  function photoAttributes(m,n){
    const uv=new Float32Array(n*4);
    for(const range of m.photoRanges||[]){
      const tile=range.tile%16,col=tile%4,row=Math.floor(tile/4),face=range.kind==='face';
      for(let j=range.start;j<range.end;j+=10){const i=j/10*4,x=m.data[j],y=m.data[j+1],z=m.data[j+2],u=face?.5+x/.32:range.kind==='sleeve'?.5+x/.19:range.kind==='pants'?.5+x/.20:.5+x/.53,v=face?eyeHeights[tile]+(y-1.684)*2.76:range.kind==='pants'?.025+.45*lim((y+.8)/.8,0,1):.525+.45*lim(range.kind==='sleeve'?(y+.28)/.34:(y-.78)/.70,0,1);
        uv[i]=(col+lim(u,.025,.975))/4;uv[i+1]=1-(row+1-lim(v,.025,.975))/4;
        uv[i+2]=face?lim((-z-.02)/.085,0,1)*lim((y-1.504)/.046,0,1)*lim((1.824-y)/.036,0,1)*.94:.82;uv[i+3]=face?1:0;
      }
    }return new T.BufferAttribute(uv,4);
  }
  const transform=new T.Object3D();
  const extraMat=extra?new T.MeshStandardMaterial({map:extra,bumpMap:extra,bumpScale:.022,roughness:.88,vertexColors:true,side:T.DoubleSide}):null;if(extra)extra.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const shopMat=shops?new T.MeshStandardMaterial({map:shops,roughness:.91,vertexColors:true,side:T.DoubleSide,emissiveMap:shops,emissive:0xffffff,emissiveIntensity:.03}):null;if(shops)shops.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const quarterMat=quarter?new T.MeshStandardMaterial({map:quarter,bumpMap:quarter,bumpScale:.033,roughness:.92,vertexColors:true,side:T.DoubleSide,emissiveMap:quarter,emissive:0x9d7852,emissiveIntensity:.02}):null;if(quarter)quarter.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const facadeMat=cinematic?new T.MeshStandardMaterial({map:atlas,bumpMap:atlas,bumpScale:.022,roughness:.88,vertexColors:true,side:T.DoubleSide,color:0xffffff}):null;
  if(atlas){atlas.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());atlas.needsUpdate=true;}
  const barkMat=detail.bark?new T.MeshStandardMaterial({map:detail.bark,bumpMap:detail.bark,bumpScale:.032,roughness:.97,vertexColors:true,side:T.DoubleSide}):new T.MeshStandardMaterial({color:0x82664b,roughness:.96,side:T.DoubleSide});
  const plasterMat=detail.plaster?new T.MeshStandardMaterial({map:detail.plaster,bumpMap:detail.plaster,bumpScale:.025,roughness:.94,vertexColors:true,side:T.DoubleSide}):null;
  for(const mat of [barkMat,plasterMat])if(mat?.map){mat.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());mat.map.wrapS=mat.map.wrapT=T.RepeatWrapping;mat.map.needsUpdate=true;}
  // Baked-like street-level ambient occlusion and less artificial building-wide glow.
  // The original photographic texture remains visible: this adds subtle depth without SSAO.
  for(const mat of [facadeMat,outskirtsMat,extraMat,shopMat,quarterMat,plasterMat])if(mat){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.galiArchWet=wetValue;
      shader.vertexShader='varying float vGaliWallHeight;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGaliWallHeight=(modelMatrix*vec4(position,1.)).y;');
      shader.fragmentShader='varying float vGaliWallHeight; uniform float galiArchWet;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float baseOcclusion=1.0-smoothstep(.18,1.65,vGaliWallHeight);
        diffuseColor.rgb*=1.0-baseOcclusion*(.22+galiArchWet*.08);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float warm=max(0.0,diffuseColor.r-diffuseColor.b);
        float lit=smoothstep(.18,.60,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
        totalEmissiveRadiance*=mix(.10,1.0,lit*smoothstep(.02,.19,warm));
      `);
    };mat.customProgramCacheKey=()=> 'gali-architecture-depth-v16';
  }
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
  const foliageTex=cinematic?(canopies||foliageTexture()):null,foliageMat=foliageTex?new T.MeshLambertMaterial({map:foliageTex,alphaTest:.50,side:T.DoubleSide,color:0xffffff}):null;
  if(foliageTex)foliageTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  if(foliageMat){
    foliageMat.onBeforeCompile=shader=>{
      shader.uniforms.galiWindTime=rippleTime;shader.uniforms.galiWindStrength=windStrength;
      shader.vertexShader='attribute float galiWindWeight; uniform float galiWindTime; uniform float galiWindStrength;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float breeze=sin(galiWindTime*.85+position.x*.27+position.z*.19)+.35*sin(galiWindTime*1.7+position.z*.52);
        transformed.x+=breeze*galiWindWeight*galiWindStrength;
        transformed.z+=cos(galiWindTime*.72+position.z*.25)*galiWindWeight*galiWindStrength*.64;
      `);
    };foliageMat.customProgramCacheKey=()=> 'gali-breeze-v18';
  }
  const practical=[];
  // Rajwada facade wash, food lane, road lamps and Chappan storefronts.
  for(const x of [-9,-4,4,9])practical.push({x,y:1.3,z:-63.4,w:44,c:'#FFC278',d:16});
  for(const x of [-8,8])for(const z of [-51,-39,-26,4,31,54])practical.push({x,y:4.6,z,w:32,c:'#FFCA84',d:14});
  for(const x of [-38,-30])for(let i=0;i<6;i++)practical.push({x,y:3.2,z:-82+i*3.8,w:27,c:i%2?'#FFF0C8':'#FFD58A',d:10,market:true});
  for(const x of [66,77])for(const z of [-53,-26,-6,9,32])practical.push({x,y:4.5,z,w:31,c:'#FBE1A6',d:15});
  for(const z of [-77,-69])practical.push({x:47,y:2.5,z,w:42,c:'#FFC281',d:15});
  const headlamp=new T.SpotLight('#fff0ca',0,23,Math.PI/7,.55,1.6);scene.add(headlamp,headlamp.target);
  function setHeadlamp(on,x,z,yaw,night){headlamp.intensity=on?night*24:0;headlamp.position.set(x,.78,z);headlamp.target.position.set(x+Math.sin(yaw)*13,.22,z-Math.cos(yaw)*13);}
  const activeLights=Array.from({length:cinematic?(low?1:2):(low?3:5)},()=>{const l=new T.PointLight('#FFC985',0,15,2);scene.add(l);return l;});
  const auraCanvas=document.createElement('canvas');auraCanvas.width=auraCanvas.height=64;const ctx=auraCanvas.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(255,243,199,.95)');grad.addColorStop(.18,'rgba(255,204,115,.30)');grad.addColorStop(.5,'rgba(255,160,58,.08)');grad.addColorStop(1,'rgba(255,124,32,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);const auraTex=new T.CanvasTexture(auraCanvas);auraTex.colorSpace=T.SRGBColorSpace;
  const halos=Array.from({length:low?5:10},()=>{const mat=new T.SpriteMaterial({map:auraTex,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});const sprite=new T.Sprite(mat);scene.add(sprite);return sprite;});
  const models=[],signSpecs=[],signBatches=[],color=new T.Color();let signAtlas=null,frame=0,drawCalls=0,lastW=0,lastH=0,lastLightX=Infinity,lastLightZ=Infinity,lastShadowX=Infinity,lastShadowZ=Infinity,shadowDowngraded=false,lastNight=-1,lastGold=-1,nearest=practical;
  function quadGeometry(quads,withColor=false){
    const n=quads.length*6,position=new Float32Array(n*3),uv=new Float32Array(n*2),colors=withColor?new Float32Array(n*3):null;
    let i=0;for(const q of quads){
      const [u0,v0,u1,v1]=q.uv||[0,0,1,1],uvs=q.metres?q.points.map(p=>[p[0]/q.metres,p[2]/q.metres]):[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
      if(withColor)color.set(q.tint||'#ffffff');
      for(const k of [0,1,2,0,2,3]){position.set(q.points[k],i*3);uv.set(uvs[k],i*2);if(colors)colors.set([color.r,color.g,color.b],i*3);i++;}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));if(colors)g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  // Two overlapping world-space skyline rings, one atlas, one unlit alpha-cutout draw.
  // Real 3D buildings, vehicles and trees occlude the skyline through the normal depth buffer.
  // The skyline never adds collision, shadows, point lights, transparency sorting or post processing.
  const horizonMaterial=horizon?new T.MeshBasicMaterial({map:horizon,side:T.DoubleSide,alphaTest:.48,depthWrite:true,transparent:false,fog:true}):null;
  let horizonMesh=null;
  if(horizonMaterial){
    horizonMaterial.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
        #ifdef USE_FOG
          float distantMist=smoothstep(fogNear*.55,fogFar+78.0,vFogDepth);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.14+distantMist*.72);
        #endif
      `);
    };horizonMaterial.customProgramCacheKey=()=> 'gali-malwa-matte-v18';
    horizon.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    horizonMesh=new T.Mesh(quadGeometry(skylineQuads()),horizonMaterial);
    horizonMesh.castShadow=false;horizonMesh.receiveShadow=false;
    scene.add(horizonMesh);
  }
  function upload(m,staticWorld=false){
    const parts=[];
    const n=m.data.length/10;
    if(n>0){const pos=new Float32Array(n*3),normal=new Float32Array(n*3),colors=new Float32Array(n*3),emission=new Float32Array(n);
      for(let i=0;i<n;i++){const j=i*10,k=i*3;pos[k]=m.data[j];pos[k+1]=m.data[j+1];pos[k+2]=m.data[j+2];normal[k]=m.data[j+3];normal[k+1]=m.data[j+4];normal[k+2]=m.data[j+5];color.setRGB(m.data[j+6],m.data[j+7],m.data[j+8],T.SRGBColorSpace);colors[k]=color.r;colors[k+1]=color.g;colors[k+2]=color.b;emission[i]=m.data[j+9];}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('galiEmission',new T.BufferAttribute(emission,1));g.computeBoundingSphere();if(m.material==='shadow'||m.material==='steam'){g.computeBoundingBox();const b=g.boundingBox,uv=new Float32Array(n*2);for(let i=0;i<n;i++){uv[i*2]=(pos[i*3]-b.min.x)/Math.max(.01,b.max.x-b.min.x);uv[i*2+1]=m.material==='steam'?(pos[i*3+1]-b.min.y)/Math.max(.01,b.max.y-b.min.y):(pos[i*3+2]-b.min.z)/Math.max(.01,b.max.z-b.min.z);}g.setAttribute('uv',new T.BufferAttribute(uv,2));}
      const photographic=photoSurface&&m.photoRanges?.length;
      if(photographic)g.setAttribute('galiPhoto',photoAttributes(m,n));
      parts.push({geometry:g,material:photographic?photoSurface:actorMaterials[m.material]||surface,cast:staticWorld||!cinematic});
    }
    if(m.ground?.length){for(const [tile,material] of Object.entries(groundMats)){const quads=m.ground.filter(q=>q.tile===tile);if(quads.length)parts.push({geometry:quadGeometry(quads),material,cast:false});}}
    if(m.facades?.length){
      for(const [material,kind] of [[facadeMat,0],[outskirtsMat,1],[extraMat,2],[shopMat,3],[quarterMat||facadeMat,4],[barkMat,5],[plasterMat,6]]){
        if(!material)continue;
        const quads=m.facades.filter(f=>kind===6?f.tile===21:kind===5?f.tile===20:kind===4?f.tile>=16&&f.tile<20:kind===3?f.tile>=12&&f.tile<16:kind===2?f.tile>=8&&f.tile<12:kind===1?f.tile>=4&&f.tile<8:(f.tile<4||f.tile>=8&&f.tile<12&&!extraMat||f.tile>=4&&f.tile<8&&!outskirtsMat)).map(f=>{if(kind>=5)return {...f,uv:f.uv||[.01,.01,.99,.99]};const tile=f.tile%4,col=tile%2,row=Math.floor(tile/2),u=col*.5,v=(1-row)*.5,p=.0035;return {...f,uv:[u+p,v+p,u+.5-p,v+.5-(f.tile===0?.022:p)]};});
        if(quads.length)parts.push({geometry:quadGeometry(quads,true),material,cast:false});
      }
    }
    if(foliageMat&&m.foliage?.length){
      const quads=[];for(const t of m.foliage){const [x,y,z]=t.center,a=t.w/2,hash=Math.abs(Math.floor(x*19.17+z*7.23)),tile=t.tile??(t.w<1?hash%3:hash%9===0?3:hash%3);
        const col=tile%2,row=Math.floor(tile/2),p=.006,uv=canopies?[col*.5+p,(1-row)*.5+p,(col+1)*.5-p,(2-row)*.5-p]:[0,0,1,1];
        for(const theta of [Math.PI/4,3*Math.PI/4]){const dx=Math.cos(theta)*a,dz=Math.sin(theta)*a;quads.push({points:[[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+t.h,z+dz],[x-dx,y+t.h,z-dz]],uv});}}
      const geometry=quadGeometry(quads),weight=new Float32Array(quads.length*6);
      for(let i=0;i<quads.length;i++)weight.set([0,0,1,0,1,1],i*6);
      geometry.setAttribute('galiWindWeight',new T.BufferAttribute(weight,1));
      parts.push({geometry,material:foliageMat,cast:false});
    }
    const model={parts,instances:[],used:0,staticWorld,batches:[],transforms:[]};models.push(model);return model;
  }
  function makePersonSprite(tile){
    if(!peopleMat)return null;tile=tile%16;
    const col=tile%4,row=Math.floor(tile/4),u=col/4,v=1-(row+1)/4,p=.0012;
    const h=1.89,w=h*144/256;
    const q={points:[[-w/2,0,0],[w/2,0,0],[w/2,h,0],[-w/2,h,0]],uv:[u+p,v+p,u+.25-p,v+.25-p]};
    const model={parts:[{geometry:quadGeometry([q]),material:peopleMat,cast:false}],instances:[],used:0,staticWorld:false,batches:[],transforms:[]};models.push(model);return model;
  }
  const residents=[],residentMaterials=[],residentMaps=[],baseResidentLimit=low?4:mobile?7:13;let residentLimit=baseResidentLimit;
  let residentUsed=0;
  if(resident?.scene&&hero[0]&&hero[1]){
    for(let i=0;i<(people[0]&&people[1]?20:4);i++){
      const tile=i<4?i:i-4,cols=i<4?2:4,assets=i<4?hero:people.slice(0,2);
      const maps=assets.map(source=>{const tex=source.clone();tex.flipY=false;tex.repeat.set(1/cols,1/cols);tex.offset.set(tile%cols/cols,Math.floor(tile/cols)/cols);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;residentMaps.push(tex);return tex;});
      const skin=['#ac704e','#b67e55','#9e6848','#b37b50'][tile%4];
      residentMaterials.push({
        GaliFabric:new T.MeshStandardMaterial({map:maps[1],roughness:.82,side:T.DoubleSide,bumpMap:maps[1],bumpScale:.010}),
        GaliDenim:new T.MeshStandardMaterial({map:maps[1],roughness:.93,side:T.DoubleSide,bumpMap:maps[1],bumpScale:.006}),
        GaliFace:new T.MeshStandardMaterial({map:maps[0],roughness:.72,side:T.DoubleSide,bumpMap:maps[0],bumpScale:.002}),
        GaliSkin:new T.MeshStandardMaterial({color:skin,roughness:.74,side:T.DoubleSide}),
        GaliHair:new T.MeshStandardMaterial({color:tile%7===5?'#4d4843':tile%5===3?'#33302d':'#201b18',roughness:.92,side:T.DoubleSide}),
        GaliShoes:new T.MeshStandardMaterial({color:i%2?'#353332':'#d9d0bf',roughness:.75,side:T.DoubleSide})
      });
    }
  }
  function drawResident(x,z,yaw,tile,velocity,phase,left=0,right=0,scale=1,player=false,height=0,carry=false,crouch=0){
    if(!residentMaterials.length||residentUsed>=residentLimit+(player?1:0))return false;
    let entry=residents[residentUsed++];const style=player||residentMaterials.length===4?tile%4:4+tile%16;
    if(!entry){const object=cloneSkeleton(resident.scene),bones={},meshes=[];object.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){meshes.push({o,name:o.material.name});o.frustumCulled=false;o.castShadow=false;o.receiveShadow=true;}});entry={object,bones,meshes,style:-1};residents.push(entry);scene.add(object);}
    if(entry.style!==style){for(const {o,name} of entry.meshes)o.material=residentMaterials[style][name]||o.material;entry.style=style;}
    entry.object.visible=true;entry.object.position.set(x,.16+height-crouch*.28+(Math.abs(Math.sin(phase))*.025*Math.min(1,velocity/2)),z);entry.object.rotation.y=yaw;entry.object.scale.set(scale*(player?1:[.94,1.06,.91,1.05,1.12,.96,1,.98][tile%8]),scale*(player?1:[1,.95,1.04,1.01,.94,1.04,.98,1.02][tile%8]),scale);
    const a=Math.min(1,Math.max(0,velocity)/2),run=Math.min(1,Math.max(0,(velocity-2.5)/3)),stride=phase*(1+run*.23),swing=Math.sin(stride)*a*(.43+run*.29), b=entry.bones,idle=(1-a)*Math.sin(phase*.85);
    // Bend joints instead of moving disconnected cylinders. Neutralize the A pose.
    if(b.root)b.root.rotation.set(0,0,Math.sin(phase)*a*.025);
    if(b.chest)b.chest.rotation.set(a*.05+run*.14+crouch*.22+idle*.011,Math.sin(stride)*a*.075,idle*.009);
    if(b.head)b.head.rotation.set(idle*.025,-Math.sin(stride)*a*.045+idle*.04,-idle*.014);
    for(const [side,sgn,gesture] of [['l',1,left],['r',-1,right]]){
      b['upperArm_'+side]?.rotation.set(carry?(side==='r'?.76:.94):sgn*swing*.84+gesture,carry?sgn*.14:0,carry?-sgn*.23:-sgn*(.57-run*.12));
      b['forearm_'+side]?.rotation.set(carry?-.72:-.15-a*.10-Math.max(0,sgn*swing)*.7,0,sgn*.055);
      b['thigh_'+side]?.rotation.set(crouch>.1?-.53*crouch-sgn*swing*.43:height>.03?(side==='l'?-.27:.16):-sgn*swing,0,-sgn*.18);
      b['shin_'+side]?.rotation.set(crouch>.1?.95*crouch:height>.03?.42:Math.max(0,sgn*swing)*(.9+run*.34),0,-sgn*.07);
      b['foot_'+side]?.rotation.set(-Math.max(0,sgn*swing)*.35,0,0);
    }
    return true;
  }
  let scooterModel=null,scooterModels=[],scooterWheels={},plates=[];
  function setPlate(index,value){const plate=plates[index%6];if(!plate)return;const ctx=plate.canvas.getContext('2d');ctx.fillStyle='#e4e1d6';ctx.fillRect(0,0,256,96);ctx.strokeStyle='#343333';ctx.lineWidth=4;ctx.strokeRect(4,4,248,88);ctx.fillStyle='#293231';ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.fillText('MP 09',128,31);ctx.font='bold 30px monospace';ctx.fillText(String(value||'GALI '+(index+1)).replace(/[^A-Z0-9 ]/gi,'').toUpperCase().slice(0,9),128,69,232);plate.texture.needsUpdate=true;}
  if(scooterAsset?.scene){
    const parts=[],wheelParts={front:[],rear:[]};scooterAsset.scene.updateMatrixWorld(true);
    // Original Activa-inspired model is authored in metres, with its nose facing world -Z.
    scooterAsset.scene.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);geometry.computeBoundingSphere();const material=o.material.clone();if(material.map)material.map.anisotropy=4;if(material.metalness>.15){material.envMap=reflectionMap;material.envMapIntensity=.65;}const wheel=o.name.startsWith('front__')?'front':o.name.startsWith('rear__')?'rear':null;if(wheel){geometry.translate(0,wheel==='front'?-.26:-.244,wheel==='front'?.64:-.64);geometry.computeBoundingSphere();wheelParts[wheel].push({geometry,material,cast:false});}else parts.push({geometry,material,cast:false});});
    for(const [name,parts] of Object.entries(wheelParts))if(parts.length){const model={parts,instances:[],used:0,staticWorld:false,batches:[],transforms:[]};models.push(model);scooterWheels[name]=model;}
    if(parts.length){
      const paints=['#a83d31','#dba739','#457d80','#627ca9','#d9d8cc','#9186a0'];
      scooterModels=paints.map((color,i)=>{const variants=parts.map(p=>{if(p.material.name!=='Slate blue metallic')return p;const material=p.material.clone();material.color.set(color);return {...p,material};});const plateCanvas=document.createElement('canvas');plateCanvas.width=256;plateCanvas.height=96;const texture=new T.CanvasTexture(plateCanvas);texture.colorSpace=T.SRGBColorSpace;plates.push({canvas:plateCanvas,texture});setPlate(i,'GALI '+(i+1));const geometry=new T.PlaneGeometry(.226,.088);geometry.translate(0,.476,.928);variants.push({geometry,material:new T.MeshStandardMaterial({map:texture,roughness:.7,side:T.DoubleSide}),cast:false});const model={parts:variants,instances:[],used:0,staticWorld:false,batches:[],transforms:[]};models.push(model);return model;});scooterModel=scooterModels[2];
    }
  }
  function draw(model,x=0,y=0,z=0,yaw=0,pitch=0,roll=0,scale=1){
    if(!model)return;
    const index=model.used++;
    if(!model.staticWorld){
      const matrix=model.transforms[index]||(model.transforms[index]=new T.Matrix4());
      transform.position.set(x,y,z);transform.rotation.set(pitch,yaw,roll,'YXZ');transform.scale.setScalar(scale);transform.updateMatrix();matrix.copy(transform.matrix);return;
    }
    let obj=model.instances[index];if(!obj){
      obj=new T.Group();obj.rotation.order='YXZ';
      for(const part of model.parts){const mesh=new T.Mesh(part.geometry,part.material);mesh.castShadow=part.cast;mesh.receiveShadow=true;obj.add(mesh);}
      scene.add(obj);model.instances.push(obj);
    }obj.visible=true;obj.position.set(x,y,z);obj.rotation.set(pitch,yaw,roll,'YXZ');obj.scale.setScalar(scale);drawCalls+=model.parts.length;
  }
  function flushActors(model){
    if(model.staticWorld)return;
    for(const [i,part] of model.parts.entries()){
      let batch=model.batches[i];if(!model.used){if(batch)batch.count=0;continue;}
      if(!batch||batch.instanceMatrix.count<model.used){
        if(batch){scene.remove(batch);batch.dispose();}
        batch=new T.InstancedMesh(part.geometry,part.material,Math.max(4,2**Math.ceil(Math.log2(model.used))));
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false;batch.castShadow=false;batch.receiveShadow=part.material!==shadeMat&&part.material!==steamMat;scene.add(batch);model.batches[i]=batch;
      }
      batch.count=model.used;for(let j=0;j<model.used;j++)batch.setMatrixAt(j,model.transforms[j]);batch.instanceMatrix.needsUpdate=true;drawCalls++;
    }
  }
  function makeSign(text,subtitle,x,y,z,yaw,width,height,color='#6b4230',nightOnly=false){signSpecs.push({text,subtitle,x,y,z,yaw,width,height,color,nightOnly});}
  // Keep the same materials, texture atlases and render pipeline. The look is a
  // shared uniform, not a second material set or a full-screen render target.
  const lookDream={value:0},lookNight={value:0},lookGold={value:0},graded=new WeakSet();
  function applyLook(material){
    if(!material||graded.has(material))return;graded.add(material);
    const original=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer);
      shader.uniforms.galiDream=lookDream;shader.uniforms.galiGradeNight=lookNight;shader.uniforms.galiGradeGold=lookGold;
      shader.fragmentShader='uniform float galiDream; uniform float galiGradeNight; uniform float galiGradeGold;\n'+shader.fragmentShader;
      const anchor=shader.fragmentShader.includes('#include <fog_fragment>')?'#include <fog_fragment>':'#include <colorspace_fragment>';
      shader.fragmentShader=shader.fragmentShader.replace(anchor,anchor+`
        vec3 galiBase=gl_FragColor.rgb;
        float galiLum=dot(galiBase,vec3(.2126,.7152,.0722));
        float galiDay=1.0-galiGradeNight*.72;
        float galiHighlights=smoothstep(.30,.94,galiLum);
        float galiShadows=1.0-smoothstep(.08,.73,galiLum);
        vec3 galiMemory=mix(vec3(galiLum),galiBase,.91);
        galiMemory*=mix(vec3(1.0),vec3(1.062,1.011,.926),galiDay);
        galiMemory+=vec3(.024,.012,.002)*galiShadows*galiDay;
        galiMemory=mix(galiMemory,vec3(1.0,.86,.65)*galiMemory, .08*galiHighlights*galiGradeGold);
        vec3 galiPastel=mix(vec3(galiLum),galiBase,.76);
        galiPastel+=vec3(.065,.052,.100)*galiShadows*galiDay;
        galiPastel=mix(galiPastel,vec3(1.0,.87,.97),galiHighlights*.075*galiDay);
        galiPastel*=mix(vec3(1.0),vec3(1.005,.985,1.055),.55+.45*galiGradeNight);
        gl_FragColor.rgb=clamp(mix(galiMemory,galiPastel,galiDream),0.0,1.0);
      `);
    };
    material.customProgramCacheKey=()=>key+'-gali-malwa-dream-v18';
  }
  for(const m of [sky.material,surface,...Object.values(groundMats),vehiclePaint,vehicleGlass,vehicleTrim,vehicleLamp,photoSurface,peopleMat,facadeMat,outskirtsMat,extraMat,shopMat,quarterMat,barkMat,plasterMat,foliageMat,horizonMaterial,...residentMaterials.flatMap(o=>Object.values(o)),...[...scooterModels,...Object.values(scooterWheels)].flatMap(m=>m.parts.map(p=>p.material))])applyLook(m);
  // One batched, world-space mote field. Camera-relative wrapping happens on
  // the GPU so particles remain around the rider and need no per-frame upload.
  const particleMax=low?36:mobile?64:120,particlePositions=new Float32Array(particleMax*3);
  let particleSeed=178;for(let i=0;i<particlePositions.length;i++){particleSeed=(Math.imul(particleSeed,1664525)+1013904223)>>>0;particlePositions[i]=particleSeed/4294967296;}
  const particleGeometry=new T.BufferGeometry();particleGeometry.setAttribute('position',new T.BufferAttribute(particlePositions,3));
  const particleUniforms={clock:{value:0},origin:{value:new T.Vector3()},viewport:{value:720},dream:lookDream,night:lookNight};
  const particleMaterial=new T.ShaderMaterial({uniforms:particleUniforms,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
    vertexShader:`
      uniform float clock; uniform vec3 origin; uniform float viewport; uniform float dream;
      varying float vFade; varying float vSeed;
      void main(){
        vSeed=fract(position.x*71.73+position.y*19.71);
        vec3 p=vec3(position.x*48.0+sin(clock*.21+vSeed*6.28)*2.1,.4+mod(position.y*7.5+clock*.12+sin(clock*.35+vSeed*6.28)*.35,7.5),position.z*48.0+cos(clock*.17+vSeed*6.28)*1.7);
        p.x=origin.x+mod(p.x-origin.x+24.0,48.0)-24.0;
        p.z=origin.z+mod(p.z-origin.z+24.0,48.0)-24.0;
        vec4 view=modelViewMatrix*vec4(p,1.0);
        float d=length(view.xyz);
        vFade=smoothstep(1.8,4.0,d)*(1.0-smoothstep(17.0,23.0,d));
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((.027+.047*dream)*viewport*(.65+.70*vSeed)/max(1.0,-view.z),1.0,12.0);
      }`,
    fragmentShader:`
      uniform float dream; uniform float night;
      varying float vFade; varying float vSeed;
      void main(){
        float r=length(gl_PointCoord-.5)*2.0;
        float halo=1.0-smoothstep(.17,1.0,r),core=1.0-smoothstep(.03,.34,r);
        vec3 dusk=mix(vec3(1.0,.73,.38),vec3(1.0,.91,.66),vSeed);
        vec3 pastel=mix(vec3(1.0,.76,.88),vec3(.76,.81,1.0),vSeed);
        gl_FragColor=vec4(mix(dusk,pastel,dream),(halo*.42+core*.46)*vFade*mix(.48,.85,dream)*(.85+night*.15));
        #include <colorspace_fragment>
      }`
  });
  const motes=new T.Points(particleGeometry,particleMaterial);motes.frustumCulled=false;motes.renderOrder=12;scene.add(motes);
  const malwaSky=new T.Color('#8CABB7'),malwaHorizon=new T.Color('#F6CCA2'),malwaSun=new T.Color('#FFD2A0');
  const dreamSky=new T.Color('#B4BCE5'),dreamHorizon=new T.Color('#F3C9D9'),dreamSun=new T.Color('#FFE7D3'),dreamAmbient=new T.Color('#E9E0FF'),dreamNightSky=new T.Color('#252743'),dreamNightHorizon=new T.Color('#665B84');
  function buildSigns(){
    if(signAtlas||!signSpecs.length)return;const sw=256,sh=64,cols=4,rows=Math.ceil(signSpecs.length/cols),a=document.createElement('canvas');a.width=sw*cols;a.height=2**Math.ceil(Math.log2(rows*sh));const c=a.getContext('2d'),day=[],night=[];
    for(const [i,s] of signSpecs.entries()){
      const px=i%cols*sw,py=Math.floor(i/cols)*sh;c.save();c.translate(px,py);c.fillStyle=s.color;c.fillRect(0,0,sw,sh);c.strokeStyle='#e3c38d';c.lineWidth=3;c.strokeRect(3,3,sw-6,sh-6);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff5df';c.font='bold 25px Gali Hindi, Noto Sans Devanagari, Mangal, Nirmala UI, sans-serif';c.fillText(s.text,sw/2,25,sw-18);if(s.subtitle){c.font='bold 11px sans-serif';c.fillText(s.subtitle,sw/2,47,sw-18);}c.restore();
      const hw=s.width/2,hh=s.height/2,dx=Math.cos(s.yaw)*hw,dz=-Math.sin(s.yaw)*hw;
      const q={points:[[s.x-dx,s.y-hh,s.z-dz],[s.x+dx,s.y-hh,s.z+dz],[s.x+dx,s.y+hh,s.z+dz],[s.x-dx,s.y+hh,s.z-dz]],uv:[(px+1)/a.width,1-(py+sh-1)/a.height,(px+sw-1)/a.width,1-(py+1)/a.height]};(s.nightOnly?night:day).push(q);
    }
    signAtlas=new T.CanvasTexture(a);signAtlas.colorSpace=T.SRGBColorSpace;
    for(const [quads,nightOnly] of [[day,false],[night,true]])if(quads.length){const g=quadGeometry(quads),material=new T.MeshBasicMaterial({map:signAtlas,side:T.DoubleSide}),mesh=new T.Mesh(g,material);applyLook(material);scene.add(mesh);signBatches.push({mesh,g,material,nightOnly});}
  }
  const goldenSky=new T.Color(0x819abd),dawnHorizon=new T.Color(0xf7bba0),duskHorizon=new T.Color(0xf6ae70),dawnSun=new T.Color(0xffc9a1),duskSun=new T.Color(0xffb45d),goldAmbient=new T.Color(0xd9c6e4);
  function begin(_vp,eye,night,wet,look,fov=66,quality=1,light={gold:0,dawn:0},_style='malwa-dream',reduced=false){
    frame++;mirrorQuality=quality;residentLimit=Math.max(4,Math.round(baseResidentLimit*(.62+.38*quality)));residentUsed=0;renderer.info.reset();drawCalls=0;for(const model of models)model.used=0;buildSigns();
    if(lastW!==canvas.width||lastH!==canvas.height){lastW=canvas.width;lastH=canvas.height;renderer.setSize(lastW,lastH,false);}
    camera.position.set(...eye);camera.lookAt(...look);camera.aspect=canvas.width/canvas.height;camera.fov=fov;
    camera.updateProjectionMatrix();sky.position.copy(camera.position);sky.material.uniforms.clock.value=reduced?0:performance.now()/1000;rippleTime.value=sky.material.uniforms.clock.value;
    let total=0,exposure=0,far=0;for(const c of [mixDay,mixHorizon,mixSun,mixAmbient,mixGround])c.setRGB(0,0,0);
    for(const g of grades){const d2=(look[0]-g.x)**2+(look[2]-g.z)**2,w=1/((d2+270)*(d2+270));total+=w;mixDay.setRGB(mixDay.r+g.day.r*w,mixDay.g+g.day.g*w,mixDay.b+g.day.b*w);mixHorizon.setRGB(mixHorizon.r+g.horizon.r*w,mixHorizon.g+g.horizon.g*w,mixHorizon.b+g.horizon.b*w);mixSun.setRGB(mixSun.r+g.sun.r*w,mixSun.g+g.sun.g*w,mixSun.b+g.sun.b*w);mixAmbient.setRGB(mixAmbient.r+g.ambient.r*w,mixAmbient.g+g.ambient.g*w,mixAmbient.b+g.ambient.b*w);mixGround.setRGB(mixGround.r+g.ground.r*w,mixGround.g+g.ground.g*w,mixGround.b+g.ground.b*w);exposure+=g.exposure*w;far+=g.fog*w;}
    for(const c of [mixDay,mixHorizon,mixSun,mixAmbient,mixGround])c.multiplyScalar(1/total);
    const gold=Math.max(0,Math.min(1,light.gold||0)),dawn=Math.max(0,Math.min(1,light.dawn||0));
    const dream=.64;lookDream.value=dream;lookNight.value=night;lookGold.value=gold;sky.material.uniforms.dream.value=dream;
    const count=reduced?0:Math.min(particleMax,Math.round(particleMax*.70*quality*(wet?.35:1)));
    motes.visible=count>0;particleGeometry.setDrawRange(0,count);particleUniforms.clock.value=sky.material.uniforms.clock.value;particleUniforms.origin.value.set(...eye);particleUniforms.viewport.value=canvas.height;
    mixDay.lerp(malwaSky,.20).lerp(dreamSky,.39);mixHorizon.lerp(malwaHorizon,.29).lerp(dreamHorizon,.46);
    mixSun.lerp(malwaSun,.48).lerp(dreamSun,.26);mixAmbient.lerp(dreamAmbient,.36);
    mixDay.lerp(goldenSky,gold*.38);mixHorizon.lerp(dawn>.5?dawnHorizon:duskHorizon,gold*.60);mixSun.lerp(dawn>.5?dawnSun:duskSun,gold*.56);mixAmbient.lerp(goldAmbient,gold*.23);
    sky.material.uniforms.zenith.value.copy(mixDay).lerp(skyNight,night).lerp(dreamNightSky,night*dream*.76).lerp(skyWet,wet?.52:0);
    sky.material.uniforms.horizon.value.copy(mixHorizon).lerp(nightHorizon,night).lerp(dreamNightHorizon,night*dream*.78).lerp(skyWet,wet?.55:0);sky.material.uniforms.night.value=night;sky.material.uniforms.wet.value=wet?1:0;
    scene.fog.color.copy(sky.material.uniforms.horizon.value);scene.fog.near=wet?23:night>.55?34:42;scene.fog.far=wet?95:((far/total)*(1-night*.45)+116*night*.45);waterSky.value.copy(sky.material.uniforms.horizon.value);waterNight.value=night;windStrength.value=reduced?0:wet?.16:.07;
    renderer.toneMappingExposure=(exposure/total)*(1.03-night*.10+dream*.025);vehiclePaint.envMapIntensity=.62-night*.38;vehicleGlass.envMapIntensity=.92-night*.63;
    hemi.intensity=1.02-night*.23+dream*.18;hemi.color.copy(mixAmbient).lerp(nightAmbient,night);hemi.groundColor.copy(mixGround).lerp(nightGround,night);
    sun.intensity=wet?1.06:2.72-night*2.29-gold*.32-dream*.38*(1-night);sun.color.copy(mixSun).lerp(nightSun,night);nightValue.value=night;wetValue.value=wet?1:0;for(const [name,mat] of Object.entries(groundMats)){mat.roughness=name==='lotus'||name==='water'?.29:wet?(name==='asphalt'?.54:name==='concrete'||name==='pavers'?.58:name==='sandstone'?.56:.87):.94;mat.envMap=reflectionMap;mat.envMapIntensity=name==='lotus'||name==='water'?.55-night*.28:wet?(name==='asphalt'?.58:name==='dust'?.08:.29):.025;mat.color.setHex(name==='water'?0x4e7774:name==='lotus'?0xc3d8c9:name==='asphalt'?(wet?0x747c83:0xa4a6a7):name==='grass'?(wet?0xafbcab:0xd1d5bf):name==='pavers'?(wet?0xb2aba2:0xded7cb):(wet?0xa5a5a0:0xc5c2b9));}
    if(horizonMaterial){
      // Neutral photographed daylight turns into cool, darker silhouettes at night.
      // Fog is the same district/monsoon fog used on the real geometry, so there is no sky-coloured rectangle.
      horizonMaterial.color.setRGB((1-night*.79)*(wet?.86:1),(1-night*.69)*(wet?.90:1),(1-night*.47)*(wet?.95:1));
    }
    for(const m of [facadeMat,outskirtsMat,extraMat])if(m){m.color.setScalar(1-night*.12);m.emissive.setRGB(.045*night,.028*night,.014*night);}
    if(shopMat){shopMat.emissiveIntensity=.025+night*.52;shopMat.color.setScalar(1-night*.12);}if(quarterMat){quarterMat.emissiveIntensity=.015+night*.18;quarterMat.color.setScalar(1-night*.14);}
    for(const s of signBatches){s.mesh.visible=!s.nightOnly||night>.48;s.material.color.setScalar(s.nightOnly?1:1-night*.25);}
    // Light selection runs only when the camera moves, not on every frame.
    if(Math.hypot(look[0]-lastLightX,look[2]-lastLightZ)>3||frame===1){lastLightX=look[0];lastLightZ=look[2];nearest=practical.map(p=>({p,d:Math.hypot(p.x-look[0],p.z-look[2])})).sort((a,b)=>a.d-b.d).map(a=>a.p);}
    for(let i=0;i<activeLights.length;i++){const p=nearest[i],l=activeLights[i];l.position.set(p.x,p.y,p.z);l.color.set(p.c);l.intensity=night*p.w*1.25;l.distance=p.d;}
    for(let i=0;i<halos.length;i++){const p=nearest[i],h=halos[i];h.position.set(p.x,p.y+.07,p.z);h.scale.setScalar((p.market?1.35:1.2)*(1+dream*.30));h.material.opacity=night*(.67+dream*.08);h.visible=night>.08;}
    // Only static scenery is shadow-casted. Refresh when the view moves to a
    // new block, not several times a second. Low devices use baked/blob shadows.
    if(!low){if(quality<.70&&!shadowDowngraded){shadowDowngraded=true;renderer.shadowMap.enabled=false;sun.castShadow=false;}else if(quality>.88&&shadowDowngraded){shadowDowngraded=false;renderer.shadowMap.enabled=true;sun.castShadow=true;lastShadowX=Infinity;}}
    const cx=Math.round(look[0]/8)*8,cz=Math.round(look[2]/8)*8;
    if(renderer.shadowMap.enabled&&(cx!==lastShadowX||cz!==lastShadowZ||Math.abs(lastNight-night)>.2||Math.abs(lastGold-gold)>.2)){
      lastShadowX=cx;lastShadowZ=cz;lastNight=night;lastGold=gold;sun.target.position.set(cx,0,cz);sun.position.set(cx-39,51-gold*28,cz+32);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;
    }else if(!renderer.shadowMap.enabled){sun.target.position.set(0,0,0);sun.position.set(-39,51-gold*28,32);}
  }
  function end(){for(let i=residentUsed;i<residents.length;i++)residents[i].object.visible=false;for(const model of models){if(model.staticWorld){for(let i=model.used;i<model.instances.length;i++)model.instances[i].visible=false;}else flushActors(model);}renderer.render(scene,camera);if(cockpitMesh?.visible){renderRearView();renderer.autoClear=false;renderer.clearDepth();renderer.render(cockpitScene,cockpitCamera);renderer.autoClear=true;}}
  function dispose(){
    scene.remove(motes);particleGeometry.dispose();particleMaterial.dispose();
    const disposedGeometries=new Set();for(const m of models){for(const part of m.parts)if(!disposedGeometries.has(part.geometry)){part.geometry.dispose();disposedGeometries.add(part.geometry);}for(const obj of m.instances)scene.remove(obj);for(const batch of m.batches){scene.remove(batch);batch.dispose();}}
    for(const e of residents)scene.remove(e.object);for(const set of residentMaterials)for(const m of Object.values(set))m.dispose();for(const t of residentMaps)t.dispose();for(const s of signBatches){s.g.dispose();s.material.dispose();}signAtlas?.dispose();quarterMat?.dispose();facadeMat?.dispose();shopMat?.dispose();outskirtsMat?.dispose();extraMat?.dispose();photoSurface?.dispose();peopleMat?.dispose();foliageMat?.dispose();if(!canopies)foliageTex?.dispose();
    if(horizonMesh){horizonMesh.geometry.dispose();horizonMaterial.dispose();scene.remove(horizonMesh);}streetTexture.dispose();roadNormals.dispose();roadRoughness.dispose();rearTarget?.dispose();barkMat?.dispose();plasterMat?.dispose();for(const mat of Object.values(groundMats))mat.dispose();if(cockpitMesh){cockpitMesh.geometry.dispose();cockpitMesh.material.dispose();}for(const plate of plates)plate.texture.dispose();for(const m of new Set([...scooterModels,...Object.values(scooterWheels)].flatMap(m=>m.parts.map(p=>p.material))))m.dispose();surface.dispose();for(const m of Object.values(actorMaterials))m.dispose();shadeTex.dispose();steamTex.dispose();reflectionMap.dispose();for(const h of halos)h.material.dispose();auraTex.dispose();sky.geometry.dispose();sky.material.dispose();sun.shadow.dispose();renderer.dispose();
  }
  return {upload,draw,begin,end,makeSign,dispose,cinematic,scooterModel,scooterModels,scooterWheels,drawResident:residentMaterials.length?drawResident:null,makePersonSprite:peopleMat?makePersonSprite:null,hasPhotoHorizon:!!horizonMesh,hasPhotoCockpit:!!cockpitMesh,setCockpit,setHeadlamp,setPlate,stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,quality:low||shadowDowngraded?'low':'high',art:cinematic?'painted':'classic'})};
}
