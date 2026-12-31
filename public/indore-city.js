/* GALI 3 / Indore — layered Three.js rendering, Rapier collision, original city assets. */
(function (root) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = s => [parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255];
  const seedRandom = seed => () => {seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;};
  const specs = [
    ['best','Rajwada Palace','Holkar heritage & selected work',0,-76,0,26,12,18,'#c0784f','#944c36','palace'],
    ['founder','Vijay Nagar Offices','Founder’s desk',-20,-58,PI/2,15,12,12,'#D5A66B','#4E7061','office'],
    ['data','Data Research Centre','Data greenhouse',20,-33,-PI/2,15,12,11,'#b5dfc9','#257d9f','lab'],
    ['book','Kitab Ghar','Book nook',-20,-7,PI/2,15,12,8,'#f3b955','#b64437','books'],
    ['creator','Creator Studio','Creator studio',20,-7,-PI/2,15,12,10,'#efa7ae','#9d4c8d','studio'],
    ['photo','Camera Gallery','Camera cabin',20,19,-PI/2,15,12,9,'#f8d58c','#277e84','photo'],
    ['game','Gali Motor Works','Rally garage',-20,45,PI/2,15,12,7,'#ead8b3','#da7034','garage'],
    ['writing','Kavita Café','whenvanshwrites',43,-7,-PI/2,15,11,9,'#f09f86','#528b58','cafe'],
    ['observatory','Idea Observatory','Idea observatory',20,-58,-PI/2,15,12,12,'#DBC4A3','#913F31','observatory'],
    ['workshop','Karigar Workshop','Skills workshop',-20,19,PI/2,15,12,8,'#f0c290','#c46435','workshop'],
    ['resume','Indore Junction','Resume station',-20,-33,PI/2,15,12,8,'#ecc091','#aa483a','station'],
    ['music','Record Bazaar','Music Village',20,45,-PI/2,15,12,8,'#c9b6ed','#7652bc','music']
  ];
  const places = specs.map(([id,name,room,x,z,yaw,w,d,h,color,accent,kind]) => ({
    id,name,room,x,z,yaw,w,d,h,color,accent,kind,
    doorX:x+Math.sin(yaw)*(d/2+2.8),doorZ:z+Math.cos(yaw)*(d/2+2.8)
  }));
  const roads = {vertical:[-70,-34,0,34,70],horizontal:[-88,-46,-20,6,32,58,84]};
  const countryRoad=[[34,58],[45,65],[56,75],[70,84],[84,78],[90,74],[92,64],[94,47],[86,37],[70,32]];
  const districts=[
    {id:'old',name:'RAJWADA / OLD CITY',x:0,z:-75},{id:'sarafa',name:'SARAFA',x:-34,z:-69},{id:'heritage',name:'KRISHNAPURA CHHATRI',x:47,z:-73},
    {id:'vijay',name:'VIJAY NAGAR',x:67,z:-52},{id:'chappan',name:'56 DUKAN',x:84,z:-8},{id:'khajrana',name:'KHAJRANA',x:82,z:29},
    {id:'poha-loop',name:'POHA GALI MARKET',x:-52,z:58},{id:'motor',name:'MOTOR DISTRICT',x:0,z:45},{id:'gulawat',name:'GULAWAT LOTUS VALLEY',x:76,z:72},{id:'annapurna',name:'ANNAPURNA / WEST INDORE',x:-82,z:25}
  ];
  const outerBlocks=[[-84,-50],[-84,-24],[-84,4],[-84,27],[-84,51],[-53,-72],[56,-54],[57,-28],[87,-53],[88,-31],[85,11],[-22,72],[20,72]];
  const point=(id,name,room,x,z,kind='landmark',district='old',extra={})=>({id,name,room,x,z,doorX:x,doorZ:z,h:1,kind,district,...extra});
  const landmarks=[
    point('poha-loop','Poha Loop','Scooter coin circuit',-62.5,75.4,'landmark','poha-loop',{description:'Two busy, connected Indori market blocks with narrow galis, street vendors and 40 scooter coins. Ride directly from the city streets; H sounds the horn, C restarts the coin ride.'}),
    point('adda','Apna Adda','Chai & scooter meet-up',66,-55.2,'landmark','vijay',{description:'A friendly gathering point by the chai stall. Mark it on the map and meet your room riders here.'}),
    point('sarafa','Sarafa Bazaar','Jewellery by day · street food by night',-34,-74,'landmark','sarafa',{description:'Wander the old market and try local snacks after dark.'}),
    point('chappan','56 Dukan','Pedestrian food plaza',81.5,1,'landmark','chappan',{description:'Explore Chappan’s yellow awnings, paved market promenade and food counters. Park outside and walk in for nashta.'}),
    point('blaster','GALI Arena','Fictional combat arcade',-10.5,74,'landmark','motor',{description:'An original game-only combat arena with simulated rival opponents. Walk into the arena, use the mouse to aim and click or hold to fire. X reloads, 1/2 switches equipment, Q toggles aiming. The arcade has its separate targets and score; simulated city characters can be defeated and return when the player leaves.'}),
    point('gopal','Gopal Mandir','Old-city temple lane',-34,-67,'landmark','sarafa',{description:'A compact stylised tribute to the temple precinct connecting Rajwada and Sarafa.'}),
    point('khan-nala','Khan Nala','Old-city river crossing',32.5,-67,'landmark','heritage',{description:'A compressed, stylised stretch of the Khan River beside Rajwada and Krishnapura, with stone retaining walls, ghat steps and road crossings.'}),
    point('chhatri','Krishnapura Chhatri','Heritage promenade',34,-73,'landmark','heritage',{description:'An original miniature of Indore’s sandstone memorial pavilions and their illuminated riverfront.'}),
    point('vijay','Vijay Nagar','Modern district & circuit',70,-54,'landmark','vijay',{description:'Modern buildings, wider roads and a dedicated racing loop.'}),
    point('gulawat','Gulawat Lotus Valley','Countryside & lake',89,74,'landmark','gulawat',{description:'Follow the scenic road around a lotus pond and discover the countryside circuit.'}),
    point('khajrana','Khajrana Ganesh','Quiet temple square',70,27,'landmark','khajrana',{description:'A quiet, respectfully stylised temple square. Racing stays on the outside roads.'}),
    point('annapurna','Annapurna Mandir','Temple courtyard & neighbourhood',-76,27,'landmark','annapurna',{description:'A respectful, originally modelled Malwa temple precinct inspired by the Annapurna Mandir neighbourhood.'}),
    point('cricket','Street Cricket Ground','A local neighbourhood game',-70,58,'landmark','motor',{description:'A little cricket ground with a scoreboard, wickets and spectators.'}),

  ];
  // One optional, persistent cleanup activity. All pieces exist in free roam; there is no quest chain.
  const litter=[
    point('clean1','Dropped wrapper','Pick up litter',-2.4,-54.5,'collect','old',{type:'wrapper'}),
    point('clean2','Empty cup','Pick up litter',8,-15,'collect','old',{type:'cup'}),
    point('clean3','Paper bag','Pick up litter',82.5,-5,'collect','chappan',{type:'bag'}),
    point('clean4','Plastic bottle','Pick up litter',-7,38,'collect','motor',{type:'bottle'}),
    point('clean5','Food wrapper','Pick up litter',-34.9,-69.2,'collect','sarafa',{type:'wrapper'}),
    point('clean6','Paper cup','Pick up litter',36,-70,'collect','heritage',{type:'cup'})
  ];
  const snacks={jeeravan:{name:'Poha & jalebi',line:'Garama garam poha-jalebi! Jeeravan bhi, bhiya.'},sarafaseth:{name:'Garadu chaat',line:'Khatta-meetha garadu! Sarafa ki baat hi alag hai.'},deliverybhai:{name:'Indori kachori',line:'Kachori taiyaar hai, bhiya. Mast nashta!'},chai:{name:'Kadak chai',line:'Chai ho gayi. Ab aaram se Indore ghoomo!'}};
  function nearestLitter(p,cleaned=[],radius=Infinity){let result=null,distance=radius;for(const item of litter){if(cleaned.includes(item.id))continue;const d=Math.hypot(item.x-p.x,item.z-p.z);if(d<distance){result=item;distance=d;}}return result;}
  function collectLitter(p,cleaned,id){const item=litter.find(x=>x.id===id);if(!item||p.vehicle!=='walk'||cleaned.includes(id)||Math.hypot(item.x-p.x,item.z-p.z)>2.4)return false;cleaned.push(id);return true;}
  const characters=[
    point('bhiya','Bhiyao Bhai','Local guide',-5.7,-51.5,'npc','old',{shirt:'#e69b34',skin:'#b77d55',style:'cap',voice:'भियाओ! और बड़े, किधर का पिरोगराम है? अपन का इंदौर घूम लो!',line:'Aur bhiyao! Kidhar ka pirogram hai? Apan ka Indore ghoom lo!',reply:'Ghoomo bhiya, apna Indore hai!',pitch:1.05,rate:1.03}),
    point('jeeravan','Jeeravan Joshi','Poha perfectionist',7,-39,'npc','old',{shirt:'#eac567',skin:'#c68e61',style:'apron',voice:'भिया, जीरावन नी डाला? पोहे खा रिया है या चावल?',line:'Bhiya, jeeravan ni daala? Pohe kha riya hai ya chawal?',reply:'Try a plate of poha-jalebi.',pitch:1.1,rate:.96}),
    point('shortcut','Shortcut Shukla','Self-appointed city GPS',-37,-50,'npc','old',{shirt:'#4b9674',skin:'#a96e4c',style:'cap',voice:'अपन को शॉर्टकट पता है। पहले पेट्रोल भरवा ले भिया!',line:'Apan ko shortcut pata hai. Pehle petrol bharwa le bhiya!',reply:'The map will guide you through the city.',pitch:.88,rate:1.05}),
    point('kalesh','Kalesh Kaka','Traffic commentator',8,11,'npc','motor',{shirt:'#865a9a',skin:'#a36b48',style:'moustache',voice:'कहाँ घुस रिया है भिया? गाड़ी चला रिया है कि रिश्तेदार ढूंढ रिया है?',line:'Kahan ghus riya hai bhiya? Gaadi chala riya hai ki rishtedaar dhoond riya hai?',reply:'Press R for the Indore race.',pitch:.77,rate:.94}),
    point('sarafaseth','Sarafa Seth','Food critic with no diet',-31.8,-79,'npc','sarafa',{shirt:'#d35252',skin:'#c99164',style:'apron',voice:'डाइट कल से भिया! आज गराड़ू और जलेबी खा लो।',line:'Diet kal se bhiya! Aaj garadu aur jalebi kha lo.',reply:'Try my garadu chaat, bhiya!',pitch:.94,rate:1.01}),
    point('rapper','Rapper Raju','Local independent rapper',-8,0,'npc','motor',{shirt:'#222f48',skin:'#a97558',style:'cap',voice:'इंदौर की गली, अपना अलग ही सीन। पोहे की प्लेट और सपने रंगीन!',line:'Indore ki gali, apna alag hi scene. Pohe ki plate aur sapne rangeen!',reply:'Record Bazaar is just down the road.',pitch:1.03,rate:1.11}),
    point('rinku','Reels Rinku','Always shooting another take',82,-12,'npc','chappan',{shirt:'#de7a9f',skin:'#c2855c',style:'camera',voice:'एक बार वापस आ भिया, सिनेमैटिक एंट्री लेनी है!',line:'Ek baar wapas aa bhiya, cinematic entry leni hai!',reply:'Press P whenever you find a great view.',pitch:1.28,rate:1.10}),
    point('safai','Safai Didi','Keeping the streets clean',-9,29,'npc','motor',{shirt:'#6eafbf',skin:'#bc855b',style:'broom',voice:'इंदौर है बेटा, डस्टबिन ढूंढ! सफाई में अपना शहर कड़क है।',line:'Indore hai beta, dustbin dhoond! Safai mein apna sheher kadak hai.',reply:'Press E near any litter to clean it up. No rush!',pitch:1.22,rate:.98}),
    point('malik','Mechanic Malik','Garage owner',-12.5,43,'npc','motor',{shirt:'#536c99',skin:'#aa7150',style:'moustache',voice:'अपन ऐसी गाड़ी बनाएंगे, हवा भी ओवरटेक नी करेगी!',line:'Apan aisi gaadi banayenge, hawa bhi overtake ni karegi!',reply:'Choose a scooter, auto, city car or sports car in the Garage.',pitch:.83,rate:1.04}),
    point('vansh','Vansh','The mysterious builder',27,-31,'npc','vijay',{shirt:'#3d4d5d',skin:'#c58d61',style:'bag',voice:'ये शहर भी अपन ने बनाया है भिया। बाकी कहानी किताब घर में है।',line:'Ye sheher bhi apan ne banaya hai bhiya. Baaki kahani Kitab Ghar mein hai.',reply:'Kitab Ghar has my stories.',pitch:.94,rate:.95}),
    point('deliverybhai','Nashta Nandu','56 Dukan delivery boss',87,-3,'npc','chappan',{shirt:'#db773e',skin:'#b77c56',style:'apron',voice:'ऑर्डर तैयार है भिया! गरम गरम नाश्ता पहुंचा दो।',line:'Order taiyaar hai bhiya! Garam garam nashta pahuncha do.',reply:'Have a hot kachori before you head out.',pitch:1.11,rate:1.07}),
    point('chai','Chai Champion','Roadside startup advisor',66,-51,'npc','vijay',{shirt:'#bda75d',skin:'#ad7658',style:'moustache',voice:'पहले चाय, फिर बिजनेस प्लान। हाओ भिया?',line:'Pehle chai, phir business plan. Hao bhiya?',reply:'Ek kadak chai ho jaye?',pitch:.90,rate:.92}),
    point('gair','Gair Guru','Festival organiser',5,-58,'npc','old',{shirt:'#db6bbb',skin:'#bf875f',style:'cap',voice:'रंगपंचमी की गेर में स्वागत है भिया! रंगों का मजा लो।',line:'Rangpanchami ki Gair mein swagat hai bhiya! Rangon ka maza lo.',reply:'Enjoy the colours of Malwa.',pitch:1.16,rate:1.08}),
    point('hasmukh','Hasmukh Bhai','Indori street comic',-5.8,-58.5,'npc','old',{shirt:'#BE9462',skin:'#BD885D',style:'moustache',voice:'भिया अपना इंदौर छोटा नी है, यहाँ हर गली में एक किस्सा है!',line:'Bhiya apna Indore chhota ni hai, yahan har gali mein ek kissa hai!',reply:'Chalo, ek aur chakkar Rajwada ka.',pitch:.88,rate:1.02}),
    point('shayar','Kalam Kaka','Malwa mushaira poet',-75.5,23.3,'npc','annapurna',{shirt:'#DDD6BC',skin:'#AB7652',style:'kurta',voice:'शहर वही अच्छा जहाँ अजनबी भी अपना लगे, भिया।',line:'Sheher wahi achha jahan ajnabi bhi apna lage, bhiya.',reply:'Thoda waqt nikaal, sheher ko paidal padh.',pitch:.78,rate:.90}),
    point('meera','Framewali Meera','Lotus Valley photographer',88.1,76.1,'npc','gulawat',{shirt:'#468366',skin:'#C58F69',style:'camera',voice:'भिया गूलावट का सूरज और ये कमल, फोटो में भी कम पड़ जाते हैं!',line:'Bhiya Gulawat ka suraj aur ye kamal, photo mein bhi kam pad jaate hain!',reply:'Take the scenic road around the lake and press P for a photo.',pitch:1.15,rate:1.02})
  ];
  for(const [i,p] of characters.entries())p.skinIndex=i;
  const recordedVoices={bhiya:'arjun',jeeravan:'krish-1',shortcut:'krish-2',kalesh:'chandan',sarafaseth:'krish-3',rinku:'krish-4',malik:'krish-5',vansh:'shubham'};
  for(const p of characters)p.recording=recordedVoices[p.id]||null;
  const byId=id=>destinations.find(p=>p.id===id);
  function districtAt(x,z){return districts.reduce((a,b)=>Math.hypot(b.x-x,b.z-z)<Math.hypot(a.x-x,a.z-z)?b:a).name;}

  const heritageBlocks=[[-21,-73,6,8],[-21,-82,6,7],[21,-73,6,8],[21,-82,6,7],[-10.5,-62.4,5.8,5.4],[10.5,-62.4,5.8,5.4]];
  // One source of truth for vendor geometry and physical footprints. Carts face
  // the sidewalk, leaving the full asphalt width and crossing approaches clear.
  const marketCarts=[
    ...[-1,1].flatMap(side=>[-52,-40,-29].map((z,i)=>({x:side*9.9,z,yaw:-side*PI/2,col:['#b74e3f','#e0a63c','#398e86'][i],district:'rajwada'}))),
    ...[[9.9,13,-PI/2,'#3b8989'],[-9.9,13,PI/2,'#b85a45'],[9.9,39,-PI/2,'#9670a2'],[-10.1,48,PI/2,'#ad7046'],[39.5,-2,0,'#d0a046']].map(([x,z,yaw,col])=>({x,z,yaw,col,district:'city'})),
    {x:64.1,z:-55.5,yaw:PI/2,col:'#896449',district:'adda'}
  ];
  const nightCarts=Array.from({length:7},(_,i)=>[-1,1].map(side=>({x:-34+side*4.1,z:-82+i*3.05,yaw:-side*PI/2,col:['#B52D34','#D49922','#267C6F','#863A62'][Math.abs(i+side)%4]}))).flat();
  function cartBox(c){const side=Math.abs(Math.sin(c.yaw))>.5;return {x:c.x,z:c.z,w:side?1.9:3,d:side?3:1.9,kind:'cart',height:3.12};}
  const streetBenches=[...[-26,0,26,51].flatMap(z=>[-10.1,10.1].map(x=>({x,z}))),...[-12,-4].map(z=>({x:85.4,z}))];
  const streetTrees=[-8.5,8.5,-29.5,29.5].flatMap(x=>Array.from({length:8},(_,i)=>({x,z:-43+i*12.5})).filter(p=>p.z<=55&&roads.horizontal.every(h=>Math.abs(p.z-h)>4.6)&&marketCarts.every(c=>Math.hypot(p.x-c.x,p.z-c.z)>1.9)));
  const streetLamps=[-8.5,8.5,-29.5,29.5].flatMap(x=>Array.from({length:6},(_,i)=>({x:x+(x<0?-.9:.9),z:-47+i*19})).filter(p=>roads.horizontal.every(h=>Math.abs(p.z-h)>4.6)&&marketCarts.every(c=>Math.hypot(p.x-c.x,p.z-c.z)>1.8)));
  const nightObstacles=nightCarts.map(cartBox);
  const pedestrianZone={x:-34,z:-73,w:8.6,d:20,kind:'pedestrian-zone'};
  const chappanZone={x:84.3,z:-8,w:19.0,d:20.4,kind:'pedestrian-zone'};
  const arcadeZone={x:-10.7,z:69.4,w:8.1,d:13.2,kind:'pedestrian-zone'};
  const pedestrianZones=[pedestrianZone,chappanZone,arcadeZone];
  // These two market blocks are ordinary city streets, with four open connectors.
  // Geometry, physics and navigation use the same footprints.
  const pohaZone={x:-52,z:58,w:28,d:44};
  const pohaIslands=[
    {x:-52,z:71,w:11.5,d:3.8,height:3.15,kind:'poha-island'},
    {x:-52,z:47,w:11.5,d:9.4,height:3.15,kind:'poha-island'}
  ];
  const pohaIsland=pohaIslands[0];
  const pohaShops=[
    ...[-55.4,-48.6].map(x=>[x,36.7,0]),
    ...[-55.4,-48.6].map(x=>[x,78.8,PI]),
    ...[-1,1].flatMap(side=>[41.8,47.7,53.3,64.4,70,75.2].map(z=>[-52+side*12.65,z,-side*PI/2]))
  ].map(([x,z,yaw],i)=>{
    const width=Math.abs(Math.sin(yaw))>.5?4.8:6.2,depth=1.65,side=Math.abs(Math.sin(yaw))>.5;
    return {x,z,w:side?depth:width,d:side?width:depth,width,depth,height:i%3===0?3.65:5.45,kind:'poha-shop',yaw,i};
  });
  const pohaEdges=[]; // No enclosure: ride in from the existing road grid.
  const pohaRoute=[[-62.0,76],[-42.2,76],[-42.2,39.5],[-62,39.5]];
  const pohaCoinPath=loopPath(pohaRoute,2.2);
  const pohaCoins=Array.from({length:40},(_,i)=>{const p=pathPose(pohaCoinPath,(i+.22)*pohaCoinPath.total/40);return {id:i,x:p.x,z:p.z};});
  const pohaSpawn={x:-61.1,z:76,yaw:PI/2};
  function inPoha(p){return Math.abs(p.x-pohaZone.x)<pohaZone.w/2&&Math.abs(p.z-pohaZone.z)<pohaZone.d/2;}
  function pohaLaneDistance(p){
    let best=Infinity;
    for(const {a,b,l} of pohaCoinPath.seg){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((p.x-a[0])*dx+(p.z-a[1])*dz)/(l*l),0,1);best=Math.min(best,Math.hypot(p.x-a[0]-t*dx,p.z-a[1]-t*dz));}
    return best;
  }
  function collectPoha(p,collected){if(p.vehicle!=='scooter'||!inPoha(p))return [];const hits=[];for(const c of pohaCoins)if(!collected.has(c.id)&&Math.hypot(p.x-c.x,p.z-c.z)<1.35){collected.add(c.id);hits.push(c.id);}return hits;}
  // Khan / Kanh nala, compressed to the scale of the city. Bridge spans remain open.
  const nala={x:28.35,w:3.9,spans:[[-95,-92.2],[-83.8,-70.5],[-63.5,-51.4]],bridges:[{z:-88,d:8.4},{z:-67,d:7}]};
  const nalaObstacles=[...nala.spans.map(([a,b])=>({x:nala.x,z:(a+b)/2,w:nala.w,d:b-a,height:.98,kind:'nala'})),...nala.bridges.flatMap(b=>[-1,1].map(side=>({x:nala.x,z:b.z+side*(b.d/2-.17),w:nala.w+1.2,d:.30,height:.95,kind:'nala-bridge-rail'})))];
  const chappanNames=[['पोहे जलेबी','MALWA NASHTA'],['कचौरी','GARAM KACHORI'],['नमकीन','SEV & MIXTURE'],['शिकंजी','CHILLED SHIKANJI'],['दही बड़ा','DAHI BADA'],['भुट्टे का कीस','MALWA CHAAT'],['मिठाई','MITHAI GHAR'],['चाय','KADAK CHAI'],['डोसा','SOUTH BITES'],['सैंडविच','STREET SANDWICH'],['कुल्फी','KULFI HOUSE'],['पाव भाजी','PAV BHAJI'],['गराड़ू','HOT GARADU'],['आइसक्रीम','ICE CREAM']];
  // A compact 14-shop interpretation of the real pedestrian street, not a surveyed replica.
  const chappanShops=Array.from({length:14},(_,i)=>({x:i<7?77.4:91.2,z:-16.4+(i%7)*2.7,yaw:i<7?PI/2:-PI/2,w:2.64,d:4.2,h:3.5,index:i}));
  const plazaPlanters=[{x:84.4,z:-15.1},{x:84.4,z:-8.5},{x:84.4,z:-1.2}];
  const arcadeTargets=[{x:-13.15,z:63.7},{x:-10.7,z:63.7},{x:-8.25,z:63.7}];
  const weapons=[{name:'GALI rifle',capacity:24,cooldown:135,color:'#C58249',automatic:true},{name:'Pulse pistol',capacity:8,cooldown:285,color:'#F49B38',automatic:false}];
  const arenaRivals=[{x:-13.22,z:65.9,seed:0},{x:-10.7,z:67.0,seed:2.1},{x:-8.20,z:66.1,seed:4.2}];
  function rivalPose(r,t){return {x:r.x+Math.sin(t*1.45+r.seed)*.48,z:r.z+Math.sin(t*.85+r.seed)*.28};}
  function arenaHit(p,yaw,pitch,rivals,targets){
    if(!inArcade(p))return null;
    let hit=null,best=Infinity;
    for(const [kind,list] of [['rival',rivals],['target',targets]])for(let i=0;i<list.length;i++){
      const r=list[i];if(r.until)continue;const dx=r.x-p.x,dz=r.z-p.z,dist=Math.hypot(dx,dz);
      if(dist<.9||dist>16)continue;const delta=differenceAngle(Math.atan2(dx,-dz),yaw);
      const horizontal=kind==='rival'?.32:.42,vertical=kind==='rival'?.76:.41;
      if(Math.abs(Math.sin(delta)*dist)>horizontal||Math.cos(delta)<.96||Math.abs(Math.tan(pitch)*dist)>vertical)continue;
      if(dist<best){best=dist;hit={kind,index:i};}
    }
    return hit;
  }
  // Fictional arcade combat: defeated simulated characters fall, disappear, and
  // respawn only when the player leaves the area. No graphic injury.
  function cityPulseHit(p,yaw,pitch,people,extra=[]){
    if(p.vehicle!=='walk'||inArcade(p))return null;
    let hit=null,best=Infinity;
    for(const actor of people){
      if(isDefeated(actor))continue;
      const q=pedestrianReactionPose(actor),dist=Math.hypot(q.x-p.x,q.z-p.z);
      if(dist<.75||dist>11||dist>=best)continue;
      const angle=differenceAngle(Math.atan2(q.x-p.x,p.z-q.z),yaw);
      if(Math.cos(angle)<.94||Math.abs(Math.sin(angle)*dist)>.40||Math.abs(Math.tan(pitch)*dist)>.72)continue;
      const steps=Math.ceil(dist/.35);let open=true;
      for(let i=1;i<steps;i++){const t=i/steps,x=lerp(p.x,q.x,t),z=lerp(p.z,q.z,t);if(!clearAt(x,z,.08)||extra.some(b=>circleBox(x,z,.08,b))){open=false;break;}}
      if(open){best=dist;hit={kind:'resident',actor,point:q};}
    }
    return hit;
  }
  function cityPulseReaction(actor,p){
    if(isDefeated(actor))return false;
    const pose=pedestrianReactionPose(actor),dx=pose.x-actor.x,dz=pose.z-actor.z;
    actor.reaction={kind:'defeated',time:0,duration:12,fromDx:dx,fromDz:dz,dx,dz,fall:true,roll:(actor.index??0)%2?-1:1,face:Math.atan2(pose.x-p.x,pose.z-p.z),horn:false};actor.speed=0;return true;
  }
  function cityPulseVisual(p,yaw,pitch,point){
    const from=[p.x+Math.sin(yaw)*.70,1.42,p.z-Math.cos(yaw)*.70],dest=point||{x:from[0]+Math.sin(yaw)*5.5,z:from[2]-Math.cos(yaw)*5.5};
    let x=from[0],z=from[2],dist=Math.hypot(dest.x-x,dest.z-z);const n=Math.max(1,Math.ceil(dist/.25));
    for(let i=1;i<=n;i++){const nx=lerp(from[0],dest.x,i/n),nz=lerp(from[2],dest.z,i/n);if(!clearAt(nx,nz,.08))break;x=nx;z=nz;}
    return {from,to:[x,clamp(1.42+Math.tan(pitch)*dist,.7,2.1),z],hit:!!point};
  }
  function inArcade(p){return p.vehicle==='walk'&&Math.abs(p.x-arcadeZone.x)<arcadeZone.w/2-.2&&p.z>66&&p.z<75.7;}
  function arcadeHit(p,yaw,targets=arcadeTargets){if(!inArcade(p))return -1;let best=-1,angle=.10;for(let i=0;i<targets.length;i++){const t=targets[i];if(t.until)continue;const dx=t.x-p.x,dz=t.z-p.z,a=Math.abs(Math.atan2(Math.sin(Math.atan2(dx,-dz)-yaw),Math.cos(Math.atan2(dx,-dz)-yaw)));if(a<angle){angle=a;best=i;}}return best;}
  const obstacles = places.map(p => ({x:p.x,z:p.z,w:Math.abs(Math.cos(p.yaw))*p.w+Math.abs(Math.sin(p.yaw))*p.d,d:Math.abs(Math.sin(p.yaw))*p.w+Math.abs(Math.cos(p.yaw))*p.d}));
  for(const x of [-46,46])for(const z of [-56,-31,-6,19,44])if(!(x>0&&z===-6)&&!(x===-46&&z===44))obstacles.push({x,z,w:11.1,d:12.2});
  for(const [x,z] of outerBlocks)obstacles.push({x,z,w:11,d:12});
  for(const x of [-41,-27])for(let z=-83;z<=-64;z+=5)obstacles.push({x,z,w:5.2,d:4.6});
  obstacles.push({x:81,z:69.5,w:13,d:6},{x:81,z:65,w:10,d:3},{x:81,z:74,w:7.8,d:2.4},{x:47,z:-73,w:9,d:15},{x:83,z:26,w:10,d:12});
  for(const [x,z,w,d] of heritageBlocks)obstacles.push({x,z,w:z<-68?d:w,d:z<-68?w:d});
  obstacles.push(...pohaIslands,...pohaShops,...pohaEdges,...nalaObstacles,...chappanShops.map(b=>({x:b.x,z:b.z,w:b.d,d:b.w,height:b.h,kind:'chappan-shop'})),...plazaPlanters.map(b=>({...b,w:1.30,d:1.30,height:1.2,kind:'plaza-planter'})),...[-17.8,1.75].map(z=>({x:84.3,z,w:3.8,d:.5,height:1.47,kind:'plaza-sign'})),{x:-10.7,z:62.8,w:8.2,d:.28,height:2.6,kind:'arcade-backstop'},...marketCarts.map(cartBox),...streetBenches.map(b=>({...b,w:2.3,d:.7,height:1.2})),...streetTrees.map(b=>({...b,w:.4,d:.4,height:2.4})),...streetLamps.map(b=>({...b,w:.25,d:.25,height:4.8})));
  const ruralHomes=[[52,91,5.8,4.8],[63,93,6.2,4.6],[95,91,5.0,4.8]];
  for(const [x,z,w,d] of ruralHomes)obstacles.push({x,z,w,d,height:3.3,kind:'rural-home'});
  // Densify unused plots without sacrificing the existing driving lanes and walkways.
  // Every new building uses the same dimensions for geometry and physics.
  const cityInfill=[];
  {
    const rng=seedRandom(612),candidates=[];
    for(const x of [-94,-84,-59,-48,-25,-13,13,25,48,59,84,94])for(const z of [-78,-65,-55,-37,-30,-12,-3,14,23,40,48,70,76,90]){
      if(circleBox(x,z,5,pohaZone)||circleBox(x,z,5,chappanZone)||circleBox(x,z,5,arcadeZone)||Math.abs(x)<32&&z<-45||Math.abs(x)<15&&z<58||x>51&&z>38||x>73&&z>16&&z<39)continue;
      candidates.push({x,z});
    }
    for(const {x,z} of candidates){
      const w=4.6+rng()*3.0,d=4.8+rng()*3.0,h=3.8+rng()*8.8;
      if(x-w/2<-98||x+w/2>98||z-d/2<-94||z+d/2>94)continue;
      if(obstacles.some(b=>Math.abs(b.x-x)<(b.w+w)/2+1.15&&Math.abs(b.z-z)<(b.d+d)/2+1.15))continue;
      if([...characters,...landmarks,...litter,...places.map(p=>({x:p.doorX,z:p.doorZ}))].some(p=>Math.abs(p.x-x)<w/2+2.5&&Math.abs(p.z-z)<d/2+2.5))continue;
      let clear=true;for(const xx of [-w/2,0,w/2])for(const zz of [-d/2,0,d/2])if(roadDistance(x+xx,z+zz)<1.8)clear=false;
      if(!clear)continue;
      const b={x,z,w,d,h,kind:'infill',tile:Math.abs(x)>75&&z>40?6:4,color:['#C9AB90','#B4BCB1','#D4B88D','#AE8D7A','#C4BFA7','#A8B8BB'][cityInfill.length%6]};
      cityInfill.push(b);obstacles.push({...b,height:h+1});
    }
  }
  const bounds = {minX:-100,maxX:100,minZ:-96,maxZ:96};
  const vehicles = {
    walk:{speed:5.5,turn:2.4,radius:.54,label:'On foot'},
    scooter:{speed:18,turn:2.0,radius:.9,label:'Scooter'},
    auto:{speed:14,turn:1.7,radius:1.3,label:'Auto-rickshaw'},
    car:{speed:26,turn:1.65,radius:1.6,label:'City car'},sport:{speed:35,turn:1.82,radius:1.65,label:'Sports car'}
  };
  const pixel = {id:'pixel',name:'Pixel',room:'Say hello to the village cat',x:9,z:-48,doorX:9,doorZ:-48,h:1};
  const destinations = [...places.map(p=>({...p,kind:'portfolio',district:districtAt(p.x,p.z)})),...landmarks,...characters,...litter,{...pixel,kind:'landmark',district:'old',description:'Pixel is the city’s independent little explorer.'}];
  function circleBox(x,z,r,b){
    const ax=x-b.x,az=z-b.z,hx=b.w/2,hz=b.d/2;
    if(Math.abs(ax)>=hx+r||Math.abs(az)>=hz+r)return null;
    const dx=ax-clamp(ax,-hx,hx),dz=az-clamp(az,-hz,hz),d2=dx*dx+dz*dz;
    if(d2>=r*r)return null;
    if(d2>1e-10){const d=Math.sqrt(d2);return {nx:dx/d,nz:dz/d,depth:r-d};}
    const ex=hx-Math.abs(ax),ez=hz-Math.abs(az);
    return ex<ez?{nx:ax>=0?1:-1,nz:0,depth:r+ex}:{nx:0,nz:az>=0?1:-1,depth:r+ez};
  }
  function obstacleIndex(boxes,cell=8){
    const cells=new Map(),key=(x,z)=>x+':'+z;
    for(const b of boxes){
      for(let x=Math.floor((b.x-b.w/2)/cell);x<=Math.floor((b.x+b.w/2)/cell);x++)
        for(let z=Math.floor((b.z-b.d/2)/cell);z<=Math.floor((b.z+b.d/2)/cell);z++){
          const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b);
        }
    }
    return {query(x,z,r){
      const x0=Math.floor((x-r)/cell),x1=Math.floor((x+r)/cell),z0=Math.floor((z-r)/cell),z1=Math.floor((z+r)/cell);
      if(x0===x1&&z0===z1)return cells.get(key(x0,z0))||[];
      const found=new Set();for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++)for(const b of cells.get(key(i,j))||[])found.add(b);
      return [...found];
    }};
  }
  const solidIndex=obstacleIndex(obstacles);
  function clearAt(x,z,r){
    if(x-r<bounds.minX||x+r>bounds.maxX||z-r<bounds.minZ||z+r>bounds.maxZ)return false;
    return !solidIndex.query(x,z,r).some(b=>circleBox(x,z,r,b));
  }
  const shopPoints=[];
  const menuPoha=['Poha & jalebi','Kachori','Kadak chai','Sev namkeen','Shikanji'];
  const menuChappan=['Poha & jalebi','Kachori','Namkeen','Shikanji','Dahi bada','Bhutte ka kees','Mithai','Kadak chai','Dosa','Sandwich','Kulfi','Pav bhaji','Garadu','Ice cream'];
  for(const [group,shops,menu] of [['poha',pohaShops,menuPoha],['chappan',chappanShops,menuChappan]]){
    for(const [i,b] of shops.entries()){
      const distance=(group==='poha'?b.depth:b.d)/2+.65,x=b.x+Math.sin(b.yaw)*distance,z=b.z+Math.cos(b.yaw)*distance;
      if(!clearAt(x,z,.54))continue;
      const id='food-'+group+'-'+i,name=menu[i%menu.length];
      const shop=point(id,name+' counter',group==='poha'?'Poha Gali · Nashta':'56 Dukan · Food counter',x,z,'shop',group==='poha'?'poha-loop':'chappan',{line:'Aao bhiya, '+name+' taiyaar hai!',reply:'Try a complimentary virtual snack · Y',voice:'आओ भिया, गरमा गरम नाश्ता तैयार है।'});
      shopPoints.push(shop);snacks[id]={name,line:'Mast nashta, bhiya! '+name+' tasted.'};
    }
  }
  destinations.push(...shopPoints);
  const streetProps=[[-6.7,-15],[6.7,-15],[-6.7,36],[6.7,36],[-74,62],[-74,24],[66,-50],[-52,65],[81,-8],[-9.0,-43],[8.8,-39]]
    .filter(([x,z])=>clearAt(x,z,.55)&&roadDistance(x,z)>.2&&!destinations.some(p=>Math.hypot(p.x-x,p.z-z)<1.1))
    .map(([x,z],i)=>({id:'prop-'+i,x,z,type:['crate','box','bin'][i%3],radius:.40,yaw:i*.71}));
  const cityEvents=[
    {id:'cricket',name:'Gully cricket',x:-74,z:62,description:'A neighbourhood game is underway.'},
    {id:'chai',name:'Chai break',x:66,z:-50,description:'Friends are gathering for a cup of chai.'},
    {id:'market',name:'Nashta rush',x:81,z:-8,description:'The food counters are busy.'}
  ];
  const cricketPitch={x:-74.6,z:62.8,name:'Gully cricket ground'};
  const cityJobStops={
    delivery:[{x:-62,z:76,name:'Poha Gali pickup'},{x:-34,z:-46,name:'Sarafa corner'},{x:70,z:-54,name:'Vijay Nagar delivery'}],
    auto:[{x:0,z:48,name:'Motor district passenger'},{x:34,z:32,name:'Khajrana crossing'},{x:70,z:6,name:'56 Dukan drop-off'}]
  };
  const cityPassport=[
    {id:'rajwada-stamp',name:'The Rajwada balcony',x:0,z:-60},
    {id:'sarafa-stamp',name:'Sarafa after dark',x:-34,z:-74},
    {id:'nala-stamp',name:'Khan river crossing',x:32.5,z:-67},
    {id:'chappan-stamp',name:'Nashta lane',x:81.5,z:1},
    {id:'gulawat-stamp',name:'Lotus valley',x:89,z:74}
  ];
  function jobStopReached(job,p){
    const stop=cityJobStops[job?.kind]?.[job.index];return !!stop&&p.vehicle===(job.kind==='delivery'?'scooter':'auto')&&Math.abs(p.speed)<1.6&&Math.hypot(p.x-stop.x,p.z-stop.z)<6;
  }
  function cricketShot(value){return value>=.66&&value<=.86?6:value>=.51&&value<=.95?2:0;}
  function cityPeriod(time,now,clock){
    if(['morning','day','evening','night'].includes(time))return time;
    const hour=time==='local'?((now/3600000+5.5)%24+24)%24:(7+clock/600*24)%24;
    return hour>=5.5&&hour<10?'morning':hour>=10&&hour<17?'day':hour>=17&&hour<20?'evening':'night';
  }
  function cityEventAt(time,env={}){
    if(env.festival)return {id:'festival',name:env.festivalTheme==='diwali'?'Diwali lights':env.festivalTheme==='ganesh'?'Ganesh Utsav':'Rangpanchami Gair',x:-5.5,z:-57,description:'The old city is celebrating.'};
    return cityEvents[Math.floor(Math.max(0,time)/55)%cityEvents.length];
  }
  function spawn(){return {x:-2.7,z:-51,yaw:0,speed:0,vehicle:'walk',phase:0,nitro:1,steer:0,vx:0,vz:0};}
  const initialParking=()=>({x:1.9,z:-50,yaw:0});
  function nearest(p,r=7.8){let result=null,dist=r;for(const d of destinations){const n=Math.hypot(d.doorX-p.x,d.doorZ-p.z);if(n<dist){result=d;dist=n;}}return result;}
  function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
  function roadDistance(x,z){
    let d=Infinity;
    if(z>-94&&z<94)for(const v of roads.vertical)d=Math.min(d,Math.abs(x-v)-(v===0?6:3.5));
    if(Math.abs(x)<98)for(const h of roads.horizontal)d=Math.min(d,Math.abs(z-h)-3.5);
    for(let i=1;i<countryRoad.length;i++)d=Math.min(d,segmentDistance(x,z,countryRoad[i-1],countryRoad[i])-3.6);
    return d;
  }
  // Asphalt -> shoulders -> open ground, without any invisible wall at the paint.
  function surfaceGrip(x,z){if(inPoha({x,z}))return .91;return 1-.66*clamp((roadDistance(x,z)+.1)/2.5,0,1);}
  function drivableAt(x,z,r=.9){return clearAt(x,z,r)&&!pedestrianZones.some(b=>circleBox(x,z,r,b));}
  function approach(v,target,amount){return v<target?Math.min(target,v+amount):Math.max(target,v-amount);}
  const bodyShapes={walk:[.44,0],bicycle:[.25,.58],scooter:[.46,.73],auto:[.92,.51],car:[1.06,.98],sport:[1.06,1.15],bus:[1.07,1.73],waste:[1.07,1.23]};
  function bodyDiscs(actor){
    const [r,along]=bodyShapes[actor.vehicle]||[actor.radius||.5,0],yaw=actor.yaw||0;
    const fx=Math.sin(yaw)*along,fz=-Math.cos(yaw)*along;
    return along?[{x:actor.x-fx,z:actor.z-fz,r},{x:actor.x,z:actor.z,r},{x:actor.x+fx,z:actor.z+fz,r}]:[{x:actor.x,z:actor.z,r}];
  }
  function bodyContact(a,b){
    let best=null;for(const c of bodyDiscs(a))for(const d of bodyDiscs(b)){
      const dx=c.x-d.x,dz=c.z-d.z,rr=c.r+d.r,d2=dx*dx+dz*dz;
      if(d2>=rr*rr)continue;
      const len=Math.sqrt(d2),depth=rr-len;
      if(!best||depth>best.depth){const dir=len>1e-6?{nx:dx/len,nz:dz/len}:{nx:Math.cos(a.yaw||0),nz:Math.sin(a.yaw||0)};best={...dir,depth};}
    }return best;
  }
  function moveBody(p,dt,dynamic=[],extra=[]){
    const driving=p.vehicle!=='walk',startX=p.x,startZ=p.z;
    // Broad phase once per movement step; nearby colliders only in the narrow phase.
    const reach=5+Math.hypot(p.vx,p.vz)*dt;
    const statics=[...solidIndex.query(p.x,p.z,reach),...extra,...(driving?pedestrianZones:[])].filter(b=>Math.abs(p.x-b.x)<b.w/2+reach&&Math.abs(p.z-b.z)<b.d/2+reach);
    const actors=dynamic.filter(o=>Math.hypot(p.x-o.x,p.z-o.z)<reach+4);
    const n=Math.max(1,Math.ceil(Math.hypot(p.vx,p.vz)*dt/.20)),sub=dt/n;let impact=0;
    function deepest(){
      let best=null;
      const add=(c,actor=null)=>{if(c&&(!best||c.depth>best.depth))best={...c,actor};};
      for(const d of bodyDiscs(p)){
        add(d.x-d.r<bounds.minX?{nx:1,nz:0,depth:bounds.minX-d.x+d.r}:null);
        add(d.x+d.r>bounds.maxX?{nx:-1,nz:0,depth:d.x+d.r-bounds.maxX}:null);
        add(d.z-d.r<bounds.minZ?{nx:0,nz:1,depth:bounds.minZ-d.z+d.r}:null);
        add(d.z+d.r>bounds.maxZ?{nx:0,nz:-1,depth:d.z+d.r-bounds.maxZ}:null);
        for(const b of statics)add(circleBox(d.x,d.z,d.r,b));
      }
      for(const o of actors)if(!o.inactive)add(bodyContact(p,o),o);
      return best;
    }
    for(let i=0;i<n;i++){
      const ox=p.x,oz=p.z;
      p.x+=p.vx*sub;p.z+=p.vz*sub;
      for(let pass=0;pass<5;pass++){
        const c=deepest();if(!c)break;
        // Resolve the actual penetration, not the whole displacement. A sideswipe
        // preserves forward movement; a head-on impact loses only inward momentum.
        p.x+=c.nx*(c.depth+.003);p.z+=c.nz*(c.depth+.003);
        const o=c.actor,ovx=o?(o.vx??Math.sin(o.yaw||0)*(o.speed||0)):0,ovz=o?(o.vz??-Math.cos(o.yaw||0)*(o.speed||0)):0;
        const inward=(p.vx-ovx)*c.nx+(p.vz-ovz)*c.nz;
        if(inward<0){if(driving&&o?.onHit&&o.onHit(-inward,-c.nx,-c.nz))o.inactive=true;impact=Math.max(impact,-inward);const restitution=driving&&inward<-4?.10:0;const impulse=-(1+restitution)*inward;p.vx+=c.nx*impulse;p.vz+=c.nz*impulse;const friction=driving?.985:.94;p.vx*=friction;p.vz*=friction;}
      }
      // A crowded corner must never tunnel through a solid cart or building.
      if(deepest()){p.x=ox;p.z=oz;break;}
    }
    p.phase=(p.phase||0)+Math.hypot(p.x-startX,p.z-startZ);
    p.impact=impact;
    if(impact>0)p.speed=Math.sign(p.speed||1)*Math.min(Math.abs(p.speed),Math.hypot(p.vx,p.vz));
    return p;
  }
  function jumpStep(p,held,dt){
    if(p.vehicle!=='walk'){p.jumpY=0;p.jumpV=0;p.jumpHeld=!!held;return 0;}
    if(held&&!p.jumpHeld&&(p.jumpY||0)<=.001){p.jumpV=4.55;p.jumpY=0;}
    p.jumpHeld=!!held;
    if((p.jumpY||0)>0||(p.jumpV||0)>0){p.jumpV=(p.jumpV||0)-12.5*dt;p.jumpY=Math.max(0,(p.jumpY||0)+p.jumpV*dt);if(p.jumpY===0)p.jumpV=0;}
    return p.jumpY||0;
  }
  function step(p,keys,dt,cameraYaw=p.yaw,physics=null,dynamic=[],extra=[]){
    dt=clamp(dt,0,.05);if(!dt)return p;const v=vehicles[p.vehicle]||vehicles.walk;
    const f=(keys.has('up')?1:0)-(keys.has('down')?1:0),turn=(keys.has('right')?1:0)-(keys.has('left')?1:0),brake=keys.has('brake'),boost=keys.has('boost');
    const driving=p.vehicle!=='walk';
    p.crouch=driving?0:approach(p.crouch||0,keys.has('crouch')&&(p.jumpY||0)<.02?1:0,dt*6);
    p.sprinting=!driving&&boost&&p.crouch<.2;
    jumpStep(p,brake&&p.crouch<.2&&!keys.has('crouch'),dt);
    if(!driving){
      const length=Math.hypot(f,turn),target=length?v.speed*(p.sprinting?1.55:1)*lerp(1,.46,p.crouch||0):0;
      p.speed=approach(p.speed,target,dt*(length?24:28));let tx=0,tz=0;
      if(length){
        const nx=(Math.sin(cameraYaw)*f+Math.cos(cameraYaw)*turn)/length,nz=(-Math.cos(cameraYaw)*f+Math.sin(cameraYaw)*turn)/length;
        const want=Math.atan2(nx,-nz),delta=Math.atan2(Math.sin(want-p.yaw),Math.cos(want-p.yaw));p.yaw+=delta*(1-Math.exp(-dt*13));tx=nx*p.speed;tz=nz*p.speed;
      }
      const k=1-Math.exp(-dt*18);p.vx=lerp(p.vx||0,tx,k);p.vz=lerp(p.vz||0,tz,k);
      // Rapier remains the optional static sweep for the walking avatar. The
      // same contact solver handles vehicles, stalls, actors and the fallback.
      if(physics&&length){const m=physics.move(p.x,p.z,p.vx*dt,p.vz*dt,.44);if(m.hit){p.vx=(m.x-p.x)/dt;p.vz=(m.z-p.z)/dt;}}
    }else{
      const grip=surfaceGrip(p.x,p.z)*(p.wet?.83:1),max=v.speed*(boost&&p.nitro>0&&f>0?1.32:1)*(.48+.52*grip)*(p.vehicle==='scooter'&&inPoha(p)?.53:1),power=p.vehicle==='sport'?13:p.vehicle==='auto'?7.8:p.vehicle==='scooter'?9.5:10.5;
      if(brake)p.speed=approach(p.speed,0,dt*(p.wet?19:23));
      else if(f&&p.speed*f<-.18)p.speed=approach(p.speed,0,dt*18);
      else if(f)p.speed=approach(p.speed,f*(f<0?v.speed*.33:max),dt*(Math.abs(p.speed)>max?6:power*(boost?1.55:1)*(.7+.3*grip)*(1-.50*clamp(Math.abs(p.speed)/Math.max(max,1),0,1))));
      else p.speed=approach(p.speed,0,dt*(2.0+Math.abs(p.speed)*(.19+.27*(1-grip))));
      p.nitro=clamp((p.nitro??1)+(boost&&f>0&&p.speed>0?-.28:.11)*dt,0,1);
      p.steer=lerp(p.steer||0,turn,1-Math.exp(-dt*8));const speed=Math.abs(p.speed),turnGrip=brake&&speed>5?.72:1;
      if(speed>.15)p.yaw+=p.steer*v.turn*(p.vehicle==='scooter'&&inPoha(p)?1.23:1)*dt*clamp(speed/3.2,0,1)*(1-.60*clamp(speed/v.speed,0,1))*(p.speed<0?-1:1)/turnGrip;
      const wantX=Math.sin(p.yaw)*p.speed,wantZ=-Math.cos(p.yaw)*p.speed,k=1-Math.exp(-dt*(brake?13:6.5+grip*2));
      p.vx=lerp(p.vx||0,wantX,k);p.vz=lerp(p.vz||0,wantZ,k);
      if(speed<.04){p.vx=0;p.vz=0;}
    }
    return moveBody(p,dt,dynamic,extra);
  }
  // Closed, rounded lane paths: vehicles keep their identity and never teleport at endpoints.
  function loopPath(nodes,r=1.6){const pts=[];for(let i=0;i<nodes.length;i++){const prev=nodes[(i+nodes.length-1)%nodes.length],p=nodes[i],n=nodes[(i+1)%nodes.length],d1=Math.hypot(p[0]-prev[0],p[1]-prev[1]),d2=Math.hypot(n[0]-p[0],n[1]-p[1]),cut=Math.min(r,d1*.25,d2*.25),a=[p[0]+(prev[0]-p[0])*cut/d1,p[1]+(prev[1]-p[1])*cut/d1],b=[p[0]+(n[0]-p[0])*cut/d2,p[1]+(n[1]-p[1])*cut/d2];for(let j=0;j<=5;j++){const t=j/5,u=1-t;pts.push([u*u*a[0]+2*u*t*p[0]+t*t*b[0],u*u*a[1]+2*u*t*p[1]+t*t*b[1]]);}}
    const seg=[];let total=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>1e-5){seg.push({a,b,l,start:total});total+=l;}}return {seg,total};}
  function pathPose(path,distance){const d=((distance%path.total)+path.total)%path.total,s=path.seg.find(s=>d<s.start+s.l)||path.seg.at(-1),t=(d-s.start)/s.l;return{x:lerp(s.a[0],s.b[0],t),z:lerp(s.a[1],s.b[1],t),yaw:Math.atan2(s.b[0]-s.a[0],s.a[1]-s.b[1])};}
  const trafficRoutes=[loopPath([[-2,60],[-2,-48],[36,-48],[36,60]],2.4),loopPath([[2,-44],[2,30],[32,30],[32,-44]],2.4),loopPath([[68,56],[68,-44],[36,-44],[36,56]],2.4),loopPath([[-36,60],[-36,-44],[-68,-44],[-68,60]],2.4)];
  // During an organised race the normal vehicles are diverted to neighbouring
  // streets before the start countdown; the same traffic entities stay alive.
  const raceTrafficRoutes=[
    loopPath([[-36,30],[-36,-44],[-68,-44],[-68,30]],2.4),
    loopPath([[-32,-22],[-32,60],[-72,60],[-72,-22]],2.4),
    loopPath([[-36,82],[-36,8],[-68,8],[-68,82]],2.4)
  ];
  function divertTraffic(traffic,routes){
    const used=[];
    for(const [i,t] of traffic.entries()){
      const path=routes[i%routes.length],initial=(i*27.4+12)%path.total;
      let distance=initial,pose=pathPose(path,distance);
      for(let j=0;j<Math.ceil(path.total/8);j++){
        distance=(initial+j*8)%path.total;pose=pathPose(path,distance);
        if(!used.some(o=>bodyContact({...t,...pose},o))&&bodyDiscs({...t,...pose}).every(d=>clearAt(d.x,d.z,d.r)))break;
      }
      Object.assign(t,pose,{path,distance,speed:0,scan:0,desired:null});used.push(t);
    }
  }
  const walkPaths=[loopPath([[-7.5,-53],[-7.5,-26],[-7.85,-26],[-7.85,-53]],.3),loopPath([[7.5,-53],[7.5,-26],[7.85,-26],[7.85,-53]],.3),loopPath([[-7.6,35],[-7.6,9],[-7.85,9],[-7.85,35]],.3),loopPath([[74.15,-15],[74.15,11],[74.65,11],[74.65,-15]],.3)];
  const pohaWalks=[
    [[-59.7,66.7],[-44.5,66.7]], [[-44.5,74.1],[-59.7,74.1]],
    [[-59.65,68.5],[-59.65,73.1]], [[-44.55,73.0],[-44.55,68.5]],
    [[-59.65,41.05],[-44.55,41.05]], [[-44.55,54.5],[-59.65,54.5]],
    [[-59.65,43.0],[-59.65,53.0]], [[-44.55,53.0],[-44.55,43.0]],
    [[-59.6,62.6],[-44.6,62.6]], [[-44.6,59.8],[-59.6,59.8]]
  ];
  const neighbourhoodWalks=[
    ...pohaWalks,
    [[81.0,-16],[81.0,0]], [[87.8,0],[87.8,-16]],
    [[-73.8,-79],[-73.8,-51]], [[-65.3,-42],[-65.3,-24]], [[-73.8,-16],[-73.8,2]],
    [[-65.3,10],[-65.3,28]], [[-73.8,36],[-73.8,54]], [[-65.3,62],[-65.3,79]],
    [[38.4,-41],[38.4,-24]], [[29.5,-15],[29.5,1]], [[38.4,10],[38.4,28]], [[29.5,36],[29.5,54]],
    [[65.3,-80],[65.3,-51]], [[74.5,-42],[74.5,-24]], [[65.3,11],[65.3,27]], [[73.9,64],[73.9,77]],
    [[-34,-83],[-34,-64]], [[89,76],[91,83]], [[-77,23],[-77,30]], [[-5,-57],[-5,-63]], [[5,-57],[5,-63]]
  ];
  for(const [a,b] of neighbourhoodWalks){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len*.65,nz=dx/len*.65;
    const path=loopPath([a,b,[b[0]+nx,b[1]+nz],[a[0]+nx,a[1]+nz]],.25);
    let safe=true;for(let d=0;d<path.total;d+=.3){const p=pathPose(path,d);if(!clearAt(p.x,p.z,.37)){safe=false;break;}}
    if(safe)walkPaths.push(path);
  }
  function cameraLimit(eye,anchor){let safe=1;for(let t=.08;t<=1.001;t+=.06){const x=lerp(anchor[0],eye[0],t),z=lerp(anchor[2],eye[2],t);const y=lerp(anchor[1],eye[1],t);if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ||solidIndex.query(x,z,.22).some(b=>(b.height==null||y-.20<b.height)&&circleBox(x,z,.22,b))){safe=Math.max(.06,t-.07);break;}}return [lerp(anchor[0],eye[0],safe),lerp(anchor[1],eye[1],safe)+(1-safe)*.28,lerp(anchor[2],eye[2],safe)];}

  // World-coordinate meshes with flat normals, baked colors and optional light emission.
  class Mesh{
    constructor(cinematic=false){this.data=[];this.facades=[];this.foliage=[];this.ground=[];this.cinematic=cinematic;this.tx=0;this.tz=0;this.angle=0;this.colors=new Map();}
    // Texture planes carry the architectural detail while the box behind them is solid 3D.
    facade(x,y,z,w,h,tile,tint='#ffffff'){
      const points=[[-w/2,0,0],[w/2,0,0],[w/2,h,0],[-w/2,h,0]].map(v=>this.transf([x+v[0],y+v[1],z]));
      this.facades.push({points,tile,tint});
    }
    // Photo textures ride directly on the world surface; UVs repeat in metres, not screen space.
    groundQuad(points,tile,metres){if(this.cinematic)this.ground.push({points:points.map(v=>this.transf(v)),tile,metres});}
    groundRect(x,y,z,w,d,tile,metres){this.groundQuad([[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]],tile,metres);}
    crown(x,y,z,w,h,tile){this.foliage.push({center:this.transf([x,y,z]),w,h,tile});}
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
      if(this.cinematic)sides=Math.min(sides,r<.6?6:10);
      for(let i=0;i<sides;i++){const a=i/sides*TAU,b=(i+1)/sides*TAU;
        const l=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],m=[x+Math.cos(b)*r,y,z+Math.sin(b)*r],u=[x+Math.cos(a)*rt,y+h,z+Math.sin(a)*rt],v=[x+Math.cos(b)*rt,y+h,z+Math.sin(b)*rt];
        this.quad(l,u,v,m,col,g);this.tri([x,y+h,z],v,u,col,g);this.tri([x,y,z],l,m,col,g);
      }
    }
    ellipsoid(x,y,z,rx,ry,rz,col,g=0,segments=12,rings=7){
      if(this.cinematic){segments=Math.min(segments,rx<.7?7:10);rings=Math.min(rings,rx<.7?3:5);}
      const point=(i,j)=>{const a=i/segments*TAU,p=j/rings*PI-PI/2;return[x+rx*Math.cos(p)*Math.cos(a),y+ry*Math.sin(p),z+rz*Math.cos(p)*Math.sin(a)];};
      const begin=this.data.length;for(let j=0;j<rings;j++)for(let i=0;i<segments;i++)this.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),col,g);
      const center=this.transf([x,y,z]),c=Math.cos(this.angle),s=Math.sin(this.angle);for(let i=begin;i<this.data.length;i+=10){const dx=this.data[i]-center[0],dz=this.data[i+2]-center[2],u=(dx*c-dz*s)/(rx*rx),v=(this.data[i+1]-y)/(ry*ry),w=(dx*s+dz*c)/(rz*rz),l=Math.hypot(u,v,w)||1;this.data[i+3]=(u*c+w*s)/l;this.data[i+4]=v/l;this.data[i+5]=(-u*s+w*c)/l;}

    }
    arch(x,y,z,w,h,col,g=0){const r=w/2,cy=y+h-r;this.quad([x-r,y,z],[x+r,y,z],[x+r,cy,z],[x-r,cy,z],col,g);for(let i=0;i<12;i++){const a=i/12*PI,b=(i+1)/12*PI;this.tri([x,cy,z],[x+r*Math.cos(a),cy+r*Math.sin(a),z],[x+r*Math.cos(b),cy+r*Math.sin(b),z],col,g);}}
  }
  // Partition opaque world geometry into spatial batches to let the GPU reject
  // whole streets outside the camera frustum. Long road/ground triangles remain
  // in a shared batch, so clipping never creates holes in the road network.
  function partitionMesh(mesh,cell=40){
    const chunks=new Map(),bucket=(x,z,wide=false)=>{
      const key=wide?'world':Math.floor(x/cell)+':'+Math.floor(z/cell);
      if(!chunks.has(key))chunks.set(key,{data:[],facades:[],foliage:[],ground:[],cinematic:mesh.cinematic});
      return chunks.get(key);
    };
    for(let i=0;i<mesh.data.length;i+=30){
      const d=mesh.data,x=(d[i]+d[i+10]+d[i+20])/3,z=(d[i+2]+d[i+12]+d[i+22])/3;
      const span=Math.max(Math.max(d[i],d[i+10],d[i+20])-Math.min(d[i],d[i+10],d[i+20]),Math.max(d[i+2],d[i+12],d[i+22])-Math.min(d[i+2],d[i+12],d[i+22]));
      const out=bucket(x,z,span>cell*1.25).data;
      for(let k=0;k<30;k++)out.push(d[i+k]);
    }
    for(const f of mesh.facades){const x=f.points.reduce((n,p)=>n+p[0],0)/4,z=f.points.reduce((n,p)=>n+p[2],0)/4;bucket(x,z).facades.push(f);}
    for(const t of mesh.foliage)bucket(t.center[0],t.center[2]).foliage.push(t);
    for(const q of mesh.ground){const xs=q.points.map(p=>p[0]),zs=q.points.map(p=>p[2]);bucket((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2,Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs))>cell*1.25).ground.push(q);}
    return [...chunks.values()];
  }
  const palette=['#D89159','#F0C36D','#D6D2B9','#91A99B','#C87362','#E6B98B','#729FA0','#BC835E'];
  function tree(m,x,z,scale=1){
    m.box(x,.035,z,2.4*scale,.04,2.4*scale,'#b3a88a');if(!m.cinematic){m.ellipsoid(x+.48*scale,.03,z-.39*scale,1.52*scale,.018,1.39*scale,'#999c72',0,12,3);m.cylinder(x,0,z,.19*scale,3.5*scale,'#85664e',8);}
    if(m.cinematic){
      // Actual six-sided, photo-barked trunk; canopy stays four triangles.
      for(let i=0;i<6;i++){const a=i*TAU/6,b=(i+1)*TAU/6,r=.194*scale,pts=[[x+Math.cos(a)*r,.08,z+Math.sin(a)*r],[x+Math.cos(b)*r,.08,z+Math.sin(b)*r],[x+Math.cos(b)*r,3.5*scale,z+Math.sin(b)*r],[x+Math.cos(a)*r,3.5*scale,z+Math.sin(a)*r]];
        m.facades.push({points:pts.map(p=>m.transf(p)),tile:20,tint:'#ffffff',uv:[i/6,.005,(i+1)/6,.995]});}
      m.groundRect(x,.077,z,2.22*scale,2.22*scale,'grass',1.35);
      m.crown(x,1.95*scale,z,4.45*scale,4.20*scale);return;
    }
    m.ellipsoid(x,3.5*scale,z,1.45*scale,1.65*scale,1.4*scale,'#3C793D',0,9,5);
    m.ellipsoid(x+.8*scale,3.6*scale,z+.25*scale,1.2*scale,1.3*scale,1.1*scale,'#5C903D',0,8,5);
    m.ellipsoid(x-.55*scale,4.35*scale,z-.35*scale,1.15*scale,1.3*scale,1.1*scale,'#83A84A',0,8,5);
  }
  function lamp(m,x,z){m.cylinder(x,0,z,.095,5.6,'#535859',8);m.box(x+.42,5.45,z,.95,.12,.16,'#535859');m.box(x+.85,5.3,z,.36,.16,.35,'#f7d98f',1);}
  function pot(m,x,z){m.cylinder(x,.02,z,.38,.5,'#b5674d',8,.49);if(m.cinematic)m.crown(x,.44,z,1.02,1.03);else m.ellipsoid(x,.85,z,.44,.6,.43,'#73885b',0,8,4);}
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
  const facadeTints=['#ffffff','#f9ead9','#e4f0ec','#fff1d6','#f1e5dc'];
  function paintedWalls(m,w,d,h,tile,tint='#ffffff'){
    const streetTile=tile>=16?(tile===19?6:tile===18?2:1):tile;
    m.facade(0,.24,d/2+.025,w,h,tile,tint);
    const sideTile=streetTile===0?1:streetTile;
    for(const side of [-1,1]){
      const px=side*(w/2+.025),py=.24;
      const points=[[px,py,side*d/2],[px,py,-side*d/2],[px,py+h,-side*d/2],[px,py+h,side*d/2]].map(v=>m.transf(v));
      m.facades.push({points,tile:sideTile,tint:'#e7ddd0'});
      const edge=side*(w/2+.039),base=.245,top=.56;
      m.facades.push({points:[[edge,base,side*d/2],[edge,base,-side*d/2],[edge,top,-side*d/2],[edge,top,side*d/2]].map(v=>m.transf(v)),tile:21,tint:'#d7d0c0',uv:[0,.02,d/1.35,.26]});
    }
    const points=[[w/2,.24,-d/2-.025],[-w/2,.24,-d/2-.025],[-w/2,h+.24,-d/2-.025],[w/2,h+.24,-d/2-.025]].map(v=>m.transf(v));
    m.facades.push({points,tile:sideTile,tint:'#dfddd0'});
  }
  function paintedPalace(m,p){
    const w=p.w,d=p.d,f=d/2;
    m.box(0,0,0,w+2,.50,d+2,'#bca080');
    m.box(0,.50,0,w,17.65,d,'#96715a');
    // Detailed front elevation on a single plane, with real roof silhouette and entrance steps.
    m.facade(0,.50,f+.045,w,17.65,0);
    for(const side of [-1,1]){
      const px=side*(w/2+.035),points=[[px,.50,side*d/2],[px,.50,-side*d/2],[px,18.15,-side*d/2],[px,18.15,side*d/2]].map(v=>m.transf(v));
      m.facades.push({points,tile:1,tint:'#cbb49c'});
      m.box(side*(w/2-.22),18.15,0,.44,.35,d+.35,'#c2a27d');
      m.box(side*(w/2-2.45),18.15,f-1.6,4.2,.62,3.55,'#bb9674');
      for(const x of [-1.5,1.5])m.cylinder(side*(w/2-2.45)+x,18.77,f-.2,.12,.58,'#a88155',7,.03);
    }
    m.box(0,18.15,f-.7,5.6,1.65,3.5,'#8b4334');
    m.box(0,19.8,f-.7,5.9,.3,3.8,'#d6b38b');
    m.ellipsoid(0,20.23,f-.32,.34,.49,.25,'#c3a070',0,9,4);
    for(const x of [-6,-3.8,3.8,6]){m.box(x,18.15,f-.12,1.0,.48,.48,'#b49971');m.cylinder(x,18.63,f-.12,.10,.25,'#d6bb91',6,.03);}
    m.box(0,.02,f+1.0,8.7,.23,3.6,'#ddc5a6');m.box(0,.25,f+.5,6.9,.25,2.45,'#c9a886');
    for(const x of [-9,-4,4,9]){m.box(x,.30,f+3.3,.66,.28,.44,'#423C34');m.box(x,.57,f+3.3,.43,.06,.26,'#FFD18A',1);}
  }
  function paintedBuilding(m,p){
    const {w,d,h,color,accent,kind}=p,front=d/2,tile=['office','lab','studio','observatory'].includes(kind)?2:['books','station','cafe','garage','workshop'].includes(kind)?1:3;
    m.box(0,.015,0,w+1.8,.065,d+1.8,'#a99b88');m.box(0,0,0,w+1.2,.24,d+1.2,'#d7b999');m.box(0,.24,0,w,h,d,color);
    paintedWalls(m,w,d,h,tile,facadeTints[Math.abs(Math.round(p.x+p.z))%facadeTints.length]);
    // Keep a bit of genuine relief: parapet, storefront sign and ground-frame.
    m.box(0,3.58,front+.12,w*.66,.48,.23,accent);
    m.box(0,3.45,front+.18,w*.70,.10,.32,'#d7bfa5');
    m.box(0,h+.24,0,w+.28,.24,d+.28,'#b99d85');
    // Small shadow-casting architectural ledges, not dozens of decorative window meshes.
    for(const side of [-1,1])m.box(side*w*.32,.24,front+.045,.15,3.16,.18,'#c4a58a');
    for(const x of [-w*.43,w*.43])pot(m,x,front+1.5);
    if(kind==='garage'||kind==='workshop'){for(const x of [-5.8,5.8])m.cylinder(x,.25,front+1.58,.42,.7,'#41484b',8);}
    if(kind==='observatory'){m.cylinder(0,h+.48,0,2.75,.45,accent,12);m.ellipsoid(0,h+.93,0,2.75,2.25,2.75,'#a4bfc3',0,16,8);}
    if(kind==='station'){m.box(0,h+.48,front-1,4.4,1.8,2.5,accent);m.box(0,h+2.28,front-1,4.65,.22,2.75,'#d4b28b');}
  }
  function shopfront(m,w,d,h,tile){
    if(!m.cinematic||h<4.1||w<3.5||Math.abs(m.tx)>100||Math.abs(m.tz)>96)return;
    const seed=Math.abs(Math.round(m.tx*7+m.tz*13)),old=m.tz<-42&&m.tx<25,modern=m.tx>50&&m.tz<18;
    const shop=old?(seed%2):modern?2:3;
    if(tile===6||(!old&&!modern&&seed%3===1))return;
    const count=w>9?2:1,bay=w/count;
    for(let i=0;i<count;i++){
      const x=-w/2+(i+.5)*bay,front=d/2+.11,sw=Math.min(bay-.28,5.25);
      m.facade(x,.24,front,sw,Math.min(3.08,h-.40),12+(count===2&&i===1?3:shop));
      m.box(x,.12,front+.06,sw+.08,.11,.31,'#AB9D86');
      m.box(x,3.34,front+.10,sw+.12,.13,.38,'#8F7F6A');
      for(const side of [-1,1])m.box(x+side*(sw/2+.06),.23,front+.02,.10,3.05,.20,'#B19C80');
    }
    if(h>6.4&&seed%2===0){
      const x=(seed%3-1)*Math.min(w*.22,1),front=d/2+.16;
      m.box(x,4.1,front+.21,Math.min(2.3,w*.65),.14,.65,'#b7a18a');
      for(let i=-2;i<=2;i++)m.box(x+i*.40,4.25,front+.48,.055,.65,.055,'#4d514a');
      m.box(x,4.91,front+.48,1.83,.08,.09,'#525d52');
      for(const side of [-1,1]){m.box(x+side*.63,4.26,front+.22,.28,.29,.28,'#A26742');m.crown(x+side*.63,4.66,front+.22,.46,.51);}
      m.box(-w*.29,3.77,front+.10,.51,.35,.34,'#BFC2B9');m.box(-w*.29,3.85,front+.29,.36,.20,.018,'#697676');
    }
  }
  function paintedBlock(m,w,d,h,col,tile=3){
    const baseTile=tile;
    const choice=Math.abs(Math.round(m.tx*3+m.tz*5))%4;
    if(tile===6&&Math.abs(m.tx)<100&&Math.abs(m.tz)<96)tile=19;
    else if((tile===1||tile===3||tile===4)&&m.tz<-42&&m.tx<25&&Math.abs(m.tx)<100&&h<10)tile=16+choice%2;
    else if((tile===1||tile===3||tile===4)&&h<8.2&&Math.abs(m.tx)<100&&Math.abs(m.tz)<96&&choice===0)tile=16;
    else if(tile===1||tile===3){if(choice<3)tile=choice===0?8:choice===1?9:10;}else if(tile===2&&choice!==0)tile=11;
    m.box(0,.04,0,w,h,d,col);paintedWalls(m,w,d,h-.20,tile,facadeTints[Math.abs(Math.round(m.tx+m.tz))%facadeTints.length]);
    m.box(0,h+.04,0,w+.30,.25,d+.30,'#b49a80');
    m.box(0,h+.29,-d/2,w,.30,.20,'#d4b89e');
    if(tile<16)shopfront(m,w,d,h,baseTile);
    else if(tile!==19){
      // The photographed balcony also has depth at grazing viewing angles.
      m.box(0,h*.49,d/2+.13,w*.67,.095,.32,'#876b52');
      m.box(0,h*.94,d/2+.13,w*.92,.10,.29,'#aa9380');
      for(const x of [-w*.43,w*.43])m.box(x,.24,d/2+.04,.065,h*.91,.10,'#ad9583');
      // Small flowering balcony planters add an actual 3D layer above the painted shopfronts.
      if(h>4.8&&w>3.6){for(const side of [-1,1]){const x=side*w*.22,y=h*.49+.14,z=d/2+.24;m.box(x,y,z,.50,.24,.30,'#a56b56');m.crown(x,y+.24,z,.66,.62,3);}}
    }
    if(h>6){
      const seed=Math.abs(Math.round(m.tx*7+m.tz*13));
      if(seed%3===0){m.box(-w*.23,h+.29,-d*.18,Math.min(2.4,w*.42),1.15,Math.min(2.0,d*.37),'#B6A58D');m.box(-w*.23,h+1.44,-d*.18,Math.min(2.55,w*.45),.10,Math.min(2.15,d*.4),'#A48B76');}
      else m.cylinder(-w*.24,h+.29,-d*.22,.62,.85,'#536d72',8);
      if(seed%2===0){m.box(0,h+.29,d*.47,w*.85,.24,.13,'#D1BEA6');}
    }
  }
  function templePrecinct(m,w,d,height,cinematic){
    const f=d/2,col='#D1B897';
    m.box(0,.04,0,w+.8,.26,d+.8,'#B29C80');m.groundRect(0,.302,0,w+.75,d+.75,'sandstone',2.0);
    m.box(0,.30,0,w,height,d,col);
    if(cinematic){m.facade(0,.32,f+.019,w-.04,height-.04,5,'#ffffff');m.facade(0,.32,-f-.019,w-.04,height-.04,5,'#b8aaa0');}
    else m.arch(0,.35,f+.04,w*.44,height-.28,'#705541');
    for(const side of [-1,1]){const x=side*w*.38;m.cylinder(x,.30,f+.14,.19,height,'#D9C2A2',12);m.box(x,height+.27,f+.14,.58,.26,.55,'#E1CBA8');}
    m.box(0,height+.30,0,w+.4,.22,d+.4,'#C7A780');
    for(let k=0;k<8;k++){const t=k/8,r=(w*.34)*(1-t*.78),y=height+.52+k*.47;m.cylinder(0,y,-.3,r,.46,'#D8B88A',12,r*.90);if(k%2===0)m.cylinder(0,y+.40,-.3,r*1.04,.075,'#B99466',12);}
    m.cylinder(0,height+4.35,-.3,.13,.63,'#C49948',9,.05);m.tri([0,height+5.0,-.3],[0,height+4.47,-.3],[.86,height+4.73,-.3],'#D76A32');
    // Individual frames provide real depth around the baked relief.
    for(const x of [-w*.25,w*.25])m.box(x,.32,f+.10,.12,height-.07,.22,'#C8AA85');
  }
  function palace(m,p){
    const w=p.w,d=p.d,f=d/2;
    m.box(0,0,0,w+2,.50,d+2,'#bca080');
    m.box(0,.5,0,w,7.5,d,'#9F927B');m.box(0,8,0,w,9.6,d,'#813526');
    // Lower stone floors, four timber upper levels, central gate and projecting jharokhas.
    for(let level=0;level<7;level++){
      const y=.5+level*2.45,upper=level>=3;
      m.box(0,y+2.33,f+.21,w+.4,.18,.64,upper?'#E7CCA0':'#C7B89B');
      if(upper){
        m.box(0,y+.15,f+.035,w-.85,2.03,.12,'#8F3026');
        for(let i=-5;i<=5;i++){
          const x=i*2.05;
          windowFront(m,x,y+.33,f+.22,1.5,1.64,'#F1D6A5',true);
          m.box(x,y+.18,f+.65,1.82,.14,.93,'#D8B789');
          m.box(x,y+.36,f+1.02,1.82,.08,.08,'#EAD4AB');
          for(let j=-3;j<=3;j++)m.box(x+j*.25,y+.24,f+1.02,.052,.6,.055,'#DFC5A0');
          m.box(x,y+2.01,f+.42,1.83,.15,.69,'#C49B6C');
          for(let j=-1;j<=1;j++)m.box(x+j*.47,y+.40,f+.35,.055,1.37,.065,'#cfb098');
        }
      }else for(let i=-5;i<=5;i++)if(level===2||Math.abs(i)>1){
        windowFront(m,i*2.05,y+.4,f+.10,1.38,1.64,'#DAC8A6',true);
      }
      for(let i=-6;i<=6;i++)m.box(i*2.03,y+.13,f+.19,.13,2.12,.22,upper?'#F0DCC0':'#CEBE9D');
    }
    m.arch(0,.50,f+.40,6.3,7.0,'#dfb597');m.arch(0,.51,f+.46,5.3,6.5,'#533c34');
    m.arch(0,.55,f+.49,4.6,6.05,'#79503b');for(let i=-4;i<=4;i++)for(let j=0;j<9;j++)m.box(i*.47,.8+j*.53,f+.52,.09,.09,.06,'#b8a180');
    m.box(0,.55,f+.55,.11,5.35,.10,'#332c29');
    for(const x of [-w/2+1.7,w/2-1.7]){
      m.cylinder(x,.5,0,1.82,17.4,'#b38066',12);m.cylinder(x,17.9,0,2.07,.35,'#d3a67e',12);
      for(let k=1;k<7;k++){m.cylinder(x,k*2.45+.45,0,1.95,.17,'#e0b18b',12);windowFront(m,x,k*2.45+.7,1.83,1.10,1.25,'#be9b76',true);}
      m.cylinder(x,18.25,0,1.8,.55,'#c5a17b',12,1.31);m.cylinder(x,18.8,0,1.3,.9,'#8e5c47',12,.22);m.cylinder(x,19.7,0,.13,.45,'#e4b667',8,.04);
    }
    m.box(0,17.85,0,w+.45,.34,d+.5,'#c7a685');
    for(let i=-5;i<=5;i++){m.box(i*2.1,18.19,f,1.5,.48,.32,'#b98c6a');m.box(i*2.1,18.67,f,1.65,.15,.44,'#e1ba91');}
    for(const x of [-6,0,6]){m.cylinder(x,18.2,f-2,1.12,.35,'#d9b188',12);for(let j=0;j<6;j++){const a=j*TAU/6;m.cylinder(x+Math.cos(a)*.89,18.55,f-2+Math.sin(a)*.89,.10,1.02,'#c9a37f',7);}m.cylinder(x,19.57,f-2,1.28,.37,'#bf8d65',12,.94);m.cylinder(x,19.94,f-2,.94,.84,'#8d5d48',12,.08);}
    for(const x of [-8.6,8.6]){const z=f+.46;for(let k=0;k<7;k++){const y=.52+k*2.45,high=k>=3,col=high?'#8D362C':'#9B917F';m.cylinder(x,y,z,2.48,2.29,col,8,2.35);m.cylinder(x,y+2.22,z,2.64,.18,high?'#EDD4A4':'#CABB9C',8,2.64);for(const off of [-.96,0,.96]){m.arch(x+off,y+.38,z+2.37,.68,1.42,'#EAD8B9');m.arch(x+off,y+.49,z+2.40,.47,1.21,'#443D35',.32);m.box(x+off,y+.42,z+2.44,.038,1.15,.03,'#C9AD82');}if(high){m.cylinder(x,y+.08,z,2.63,.16,'#D1AC79',8);for(let j=-3;j<=3;j++)m.box(x+j*.45,y+.25,z+2.56,.08,.31,.09,'#DAB887');} }m.cylinder(x,17.7,z,2.70,.24,'#E6CDA2',8,2.7);m.cylinder(x,17.94,z,2.38,.60,'#903B2D',8,2.15);for(let a=0;a<8;a++){const ang=a*TAU/8;m.cylinder(x+Math.cos(ang)*2.13,18.38,z+Math.sin(ang)*2.13,.14,.65,'#ECD6AC',8);}m.cylinder(x,19.02,z,2.47,.28,'#E1C29A',8,2.15);}
    m.box(0,17.9,f-.7,5.1,2.35,3.5,'#8A392D');for(let i=-1;i<=1;i++){m.arch(i*1.36,18.18,f+1.08,1.02,1.62,'#EBCE9D');m.arch(i*1.36,18.32,f+1.11,.70,1.38,'#553829');}m.box(0,20.2,f-.7,5.65,.30,4,'#E6CBA4');for(const x of [-2.35,2.35])m.box(x,20.49,f+1.17,.62,.60,.60,'#D8BD91');m.box(0,20.49,f+1.17,1.14,.76,.60,'#D8BD91');
    for(let yy=.65;yy<7.8;yy+=.58)for(let xx=-12.5;xx<12.8;xx+=1.4)if(Math.abs(xx)>3.5&&Math.abs(Math.abs(xx)-8.6)>2.5)m.box(xx,yy,f+.025,1.32,.027,.05,'#817A6B');
    // Small warm floodlights at the foot of the landmark (emissive only after dusk).
    for(const x of [-9,-4,4,9]){m.box(x,.30,f+3.3,.66,.28,.44,'#423C34');m.box(x,.57,f+3.3,.43,.06,.26,'#FFD18A',1);}
    m.box(0,.02,f+1.0,8.7,.23,3.6,'#ddc5a6');m.box(0,.25,f+.5,6.9,.25,2.45,'#c9a886');
  }
  function buildLandmark(m,p){
    m.group(p.x,p.z,p.yaw,()=>{
      if(m.cinematic){if(p.kind==='palace')paintedPalace(m,p);else paintedBuilding(m,p);return;}
      if(p.kind==='palace'){palace(m,p);return;}
      const {w,d,h,color,accent,kind}=p,front=d/2,heritage=p.id==='founder'||p.id==='observatory';
      m.box(.82,.015,-.68,w+2.8,.035,d+2.5,'#bda981');m.box(0,0,0,w+1.8,.24,d+2,'#ead8b8');m.box(0,.24,0,w,h,d,color);
      m.box(0,.24,front+.03,w,.45,.15,accent);
      m.box(0,3.3,front+.12,w+.12,.20,.42,'#f0d1ad');
      for(let level=0;level<Math.max(1,Math.floor((h-3.3)/2.8));level++){
        const yy=4.1+level*2.7;
        if(yy+1.65>h)break;
        for(let i=-2;i<=2;i++){const X=i*(w/6);windowFront(m,X,yy,front+.08,1.42,1.58,accent,heritage||kind==='books'||kind==='station'||kind==='cafe');
          if((i===-2||i===2)&&level===0){m.box(X,yy-.12,front+.56,2.15,.16,1.15,'#eee1c5');m.box(X,yy+.67,front+1.09,2.15,.09,.08,accent);for(let j=-4;j<=4;j++)m.box(X+j*.24,yy,front+1.09,.06,.73,.06,accent);}
        }
        if(heritage){m.box(0,yy-.16,front+.48,w-.68,.16,.86,'#CDB396');m.box(0,yy+.63,front+.90,w-.72,.07,.08,accent);for(let x=-w/2+.48;x<w/2-.3;x+=.30)m.box(x,yy,front+.9,.045,.60,.06,accent);for(let x=-w/2+.40;x<w/2-.3;x+=1.6)m.box(x,yy+.66,front+.35,.085,1.0,.09,'#D3B797');}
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
    if(m.cinematic){
      m.box(0,.35,0,2.9,.66,1.7,'#9a6848');m.box(0,.60,.855,2.6,.29,.04,accent);m.box(0,1.01,0,3,.17,1.85,'#e8cba0');
      for(const xx of [-1.35,1.35]){wheel(m,xx,.28,.32);m.box(xx,1.18,-.63,.075,1.75,.075,'#765f4b');}
      for(let i=0;i<7;i++){const xx=-1.5+(i+.5)*3/7;m.box(xx,2.94,0,3/7,.09,2.0,i%2?'#f3deb5':accent);m.box(xx,2.76,.96,3/7,.18,.07,i%2?'#f3deb5':accent);}
      for(const [xx,col] of [[-.86,'#EAC353'],[-.20,'#B67337'],[.44,'#A8B8B3']]){m.cylinder(xx,1.18,.17,.29,.17,'#464747',8);m.cylinder(xx,1.35,.17,.25,.065,col,8);}
      m.box(1.02,1.18,-.24,.61,.67,.61,'#4f6261');m.box(0,2.55,.94,2.65,.27,.09,accent);m.ellipsoid(0,2.67,.3,.10,.09,.10,'#FFE5B0',1,7,3);
      return;
    }
    m.box(0,.34,0,2.9,.66,1.7,'#a77550');m.box(0,1,0,3.0,.18,1.85,'#ead0a1');
    for(const xx of [-1.35,1.35])wheel(m,xx,.28,.32);m.box(0,.24,.28,2.72,.09,.09,'#60574B');
    for(const xx of [-1.3,1.3])m.cylinder(xx,1.18,-.58,.07,1.75,'#725c48',6);
    for(let i=0;i<7;i++)m.box(-1.5+(i+.5)*3/7,2.94,0,3/7,.16,2.0,i%2?'#f5dbb4':accent);
    for(let i=0;i<4;i++)m.cylinder(-1.0+i*.48,1.18,.22,.16,.25,['#cf7d44','#d6c15e','#8ba461','#b65d44'][i],8,.2);
    m.box(.9,1.15,-.35,.6,.65,.62,'#546966');
    m.cylinder(-.72,1.17,.22,.34,.10,'#333D3D',16);m.cylinder(-.72,1.27,.22,.30,.04,'#E9A843',16);for(let i=0;i<8;i++){const a=i*TAU/8;m.ellipsoid(-.72+Math.cos(a)*.19,1.33,.22+Math.sin(a)*.19,.078,.035,.078,'#CC630F',0,8,4);}
    m.cylinder(.04,1.18,.13,.32,.27,'#A9B7B4',16,.30);m.cylinder(.04,1.45,.13,.25,.045,'#E6C04D',16);m.cylinder(.62,1.19,.20,.23,.29,'#B4C2BC',12);m.cylinder(.62,1.48,.20,.19,.035,'#DCB16E',12);
    for(let i=0;i<5;i++){m.cylinder(-1.25+i*.21,1.17,-.38,.067,.16,'#D9C5A5',8,.09);m.ellipsoid(-1.25+i*.21,2.78,.88,.092,.11,.095,i%2?'#F0BA3B':'#E47923',0,8,4);}
    m.box(0,2.57,.91,2.65,.27,.10,accent);m.box(0,2.48,.966,2.50,.035,.02,'#F2DAB3');m.ellipsoid(0,2.72,.34,.11,.095,.12,'#FFF0B4',1,10,5);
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
  function streetSurfaceDetails(m){
    const rnd=seedRandom(1509);
    for(const x of [-70,-34,0,34,70])for(const z of [-78,-64,-38,-12,14,40,69]){
      if(roads.horizontal.some(h=>Math.abs(z-h)<5)||inPoha({x,z})||!clearAt(x,z,2.2))continue;
      const width=x===0?12:7,side=rnd()>.5?1:-1,px=x+side*(width*.5-.44);
      if(clearAt(px,z,.4)){
        m.box(px,.16,z,.58,.008,.68,'#454745');
        for(let i=0;i<4;i++)m.box(px-.20+i*.134,.169,z,.035,.007,.58,'#8a8c85');
      }
      const qx=x+(rnd()-.5)*width*.7;
      if(clearAt(qx,z+1.4,.65)){
        // Low-contrast resurfaced asphalt rectangle with an irregular-looking edge.
        const qz=z+1.4; m.quad([qx-.66,.158,qz-.57],[qx+.49,.158,qz-.67],[qx+.71,.158,qz+.55],[qx-.52,.158,qz+.66],'#424a4e');
      }
    }
  }
  function cityMesh(cinematic=false,photoHorizon=false){
    const m=new Mesh(cinematic),rnd=seedRandom(46);
    m.box(0,-.32,0,300,.30,300,'#9C9A6D');m.box(0,-.025,-5,202,.045,206,'#C1AC90');m.groundRect(0,.022,-5,202,206,'dust',3.6);
    for(const x of roads.vertical){const width=x===0?12:7;m.box(x,.025,-2,width+.9,.075,188,'#B2A79C');m.box(x,.095,-2,width,.028,188,cinematic?'#48515a':'#333A40');m.groundRect(x,.124,-2,width,188,'asphalt',3.1);for(const side of [-1,1])m.groundRect(x+side*(width/2+.225),.102,-2,.45,188,'dust',2.8);
      for(let z=-91;z<=91;z+=5)if(roads.horizontal.every(a=>Math.abs(z-a)>4.5))m.box(x,.128,z,.16,.013,2.4,'#bfbba9');
    }
    for(const z of roads.horizontal){m.box(0,.024,z,197,.071,8,'#B2A79C');m.box(0,.13,z,196,.022,7,cinematic?'#48515a':'#333A40');m.groundRect(0,.153,z,196,7,'asphalt',3.1);for(const side of [-1,1])m.groundRect(0,.098,z+side*3.75,196,.5,'dust',2.8);
      for(let x=-96;x<=96;x+=5)if(roads.vertical.every(a=>Math.abs(x-a)>7))m.box(x,.156,z,2.4,.013,.16,'#bfbba9');
      for(const off of [-1,1]){for(let x=-4.9;x<=5;x+=1.15)m.box(x,.17,z+off*4.8,.70,.018,1.65,'#c4c0ad');}
    }
    if(cinematic)streetSurfaceDetails(m);
    // Red sandstone plaza, stepped fountain and landscaped edges.
    m.box(0,.04,-60,28,.19,17,'#B08A64');m.groundRect(0,.253,-60,27.9,16.9,'sandstone',2.4);
    for(let x=-13;x<=13;x+=1)for(let z=-67;z<=-54;z+=1){const col=(x+z)%4===0?'#D0AD87':'#BA9575';if(cinematic){/* textured stone supplies joints without hundreds of overlapping quads */}else m.box(x,.236,z,.974,.015,.974,col);}
    for(const p of places)buildLandmark(m,p);
    for(const z of [-13,12,39])bunting(m,z);
    for(const side of [-1,1]){
      // Continuous raised sidewalk strips with breaks for cross streets.
      for(const [start,end] of [[-54,-50],[-41.8,-24.2]]){
        const x=side*9.1,z=(start+end)/2;
        m.box(x,.115,z,5.1,.095,end-start,'#C6A98B');m.groundRect(x,.212,z,5.08,end-start,'pavers',.92);
        for(let q=start+.4;q<end;q+=.85)m.box(x,.211,q,5.04,.012,.035,'#A9947E');
        m.box(side*6.55,.16,z,.28,.12,end-start,'#DFCFB0');
      }
    }
    for(const c of marketCarts.filter(c=>c.district!=='chappan'))stall(m,c.x,c.z,c.yaw,c.col);
    // Painted kerb stones, a bus shelter and vendor-cluster details in the market street.
    for(const z of [-53,-27,12,42,47])for(const x of [-6.7,6.7])for(let i=0;i<5;i++)m.box(x,.16,z+i*.56,.35,.16,.52,i%2?'#ded0ad':'#535a58');
    m.group(11.6,30,-PI/2,()=>{for(const x of [-1.8,1.8])m.box(x,.13,0,.11,2.8,.15,'#59716b');m.box(0,2.93,.15,4,.2,2.15,'#577e78');m.box(0,.7,-.75,3.5,.13,.53,'#ae7857');m.box(0,.18,-1,3.5,2.65,.13,'#c9cebd');});

    for(const t of streetTrees)tree(m,t.x,t.z,.8+rnd()*.24);
    for(const t of streetLamps)lamp(m,t.x,t.z);
    // Background blocks are individually colored Indian flat-roof residences with balconies and tanks.
    for(const x of [-46,46])for(const z of [-56,-31,-6,19,44]){if(x>0&&z===-6||x===-46&&z===44)continue;
      const h=5.8+rnd()*5, w=10+rnd()*2,d=9+rnd()*2,col=palette[Math.floor(rnd()*palette.length)];
      m.group(x,z,x<0?PI/2:-PI/2,()=>{if(cinematic){paintedBlock(m,w,d,h,col,3);return;}m.box(0,.04,0,w,h,d,col);m.box(0,h,0,w+.35,.25,d+.35,'#d8c2a5');
        for(let i=-1;i<=1;i++){windowFront(m,i*w*.27,2.1,d/2+.06,1.3,1.65,'#9e8070');if(h>7)windowFront(m,i*w*.27,5,d/2+.06,1.3,1.6,'#9e8070');}
        m.box(0,.1,d/2+.1,1.7,2.3,.18,'#806d5e');rooftop(m,w,d,h,'#d5b798');
      });
    }
    // Filled suburban blocks, varied street-level storefronts and rooftop tanks.
    for(const b of cityInfill)m.group(b.x,b.z,b.x<0?PI/2:-PI/2,()=>{
      const w=b.d,d=b.w;paintedBlock(m,w,d,b.h,b.color,cinematic?b.tile:3);
      if(cinematic){m.box(0,.04,d/2+.16,w+.25,.18,.60,'#B6A58A');m.box(0,2.7,d/2+.14,w-.3,.28,.32,'#816A58');}
      else{for(let y=2.2;y<b.h-.4;y+=2.4)for(const q of [-.25,.25])windowFront(m,q*w,y,d/2+.05,1.05,1.2,'#B9A185');}
    });
    // Optional photographic skyline replaces the perimeter geometry. Keep the
    // original textured fallback if the WebP could not load.
    if(!photoHorizon){
    for(const side of [-1,1])for(let i=0;i<17;i++){
      const x=side*(108+(i%3)*4),z=-94+i*12,h=6+(i*7%13),w=9+(i%3)*2,d=8+(i%4);
      if(side>0&&z>37){tree(m,x,z,1.3);tree(m,x+side*9,z+4,1.15);continue;}
      m.group(x,z,side<0?PI/2:-PI/2,()=>{if(cinematic)paintedBlock(m,d,w,h,palette[i%palette.length],4);else m.box(0,.02,0,d,h,w,palette[i%palette.length]);});
    }
    for(let i=0;i<17;i++){const x=-96+i*12,z=106+(i%3)*4;if(x>50){tree(m,x,z,1.3);continue;}m.group(x,z,PI,()=>{if(cinematic)paintedBlock(m,9,8,5+(i*7%10),palette[(i+3)%palette.length],4);else m.box(0,.02,0,9,6+i%6,8,palette[i%palette.length]);});}
    }else{
      // A dusty textured shoulder hides the change from playable streets to scenery.
      m.groundRect(0,-.015,-127,230,53,'dust',6.8);m.groundRect(-126,-.015,10,50,220,'dust',6.8);
      m.groundRect(126,-.015,-31,50,146,'dust',6.8);m.groundRect(-29,-.015,125,144,48,'dust',6.8);
    }
    // Sarafa-style street-food lane, chai carts, flower stalls and benches.

    for(const b of streetBenches.filter(b=>b.x<60))bench(m,b.x,b.z);
    // Railway track behind the station + boundary planting.
    for(let i=-60;i<64;i+=2.5){m.box(-52,.03,i,2.2,.14,.24,'#8b785d');}
    for(const x of [-52.75,-51.25])m.box(x,.17,0,.10,.12,130,'#555c5b');
    for(let z=-66;z<65;z+=8){tree(m,-55,z,.82);tree(m,55,z,.86);}
    if(cinematic){
      // Utility wires span above the carriageway. Ground grilles sit flush with the shoulders.
      for(const z of [-39,-15,14,40])for(let i=0;i<12;i++){
        const x=-8+i*16/12,nx=x+16/12,y=6.6-.68*(1-(x/8)**2),ny=6.6-.68*(1-(nx/8)**2);
        m.quad([x,y,z],[nx,ny,z],[nx,ny-.036,z],[x,y-.036,z],'#423f38');
      }
      for(const x of [-6.45,6.45])for(const z of [-43,-31,-14,-7,13,24,40,48]){
        m.box(x,.173,z,.38,.016,.75,'#514f48');for(let i=0;i<6;i++)m.box(x,.191,z-.29+i*.116,.37,.015,.035,'#89857b');
      }
    }
    // Landmark square, painted median plantings, low walls and regional sandstone details.
    for(const x of [-11,11]){for(let k=0;k<4;k++){m.cylinder(x,.25,-67+k*2.6,.19,1.2,'#d8a775',9);m.ellipsoid(x,1.6,-67+k*2.6,.27,.38,.27,'#d89359',0,10,5);}}
    for(let z=-47;z<=58;z+=7){if(roads.horizontal.every(a=>Math.abs(z-a)>4.9)){m.box(-6.9,.14,z,.34,.22,2.2,'#e7d8b6');m.box(6.9,.14,z,.34,.22,2.2,'#e7d8b6');}}
    // Classic fallback for browsers where the skyline texture is unavailable.
    if(!photoHorizon){
    const distant=['#acb7a7','#b5b6ab','#c6b7a7','#aebdc0','#c3bda8'];
    for(let i=0;i<22;i++){
      const x=-126+i*12+rnd()*3,z=-112-rnd()*17,h=5+rnd()*15,w=6+rnd()*4;
      const d=7+rnd()*4;m.group(x,z,0,()=>{if(cinematic)paintedBlock(m,w,d,h,distant[i%distant.length],4);else{m.box(0,-.02,0,w,h,d,distant[i%distant.length]);m.box(0,h-.1,0,w+.4,.25,d,'#c0b7a6');}});
    }
    }
    // Shader-based sky supplies clouds; no more solid floating cloud polygons.
    return m;
  }
  function festivalMesh(theme,cinematic=true){
    const m=new Mesh(cinematic),cols=theme==='rangpanchami'?['#f49649','#ce4d8d','#5caa72','#e9ca52','#6c8fc5']:theme==='diwali'?['#fcb962','#ffe4a5','#b66c36']:['#e2813b','#f0c975','#a94438'];
    for(const z of [-57,-50,-38])for(let i=0;i<16;i++){
      const x=-7.5+i*15/16,nx=x+15/16,y=6.1-.55*(1-(x/7.5)**2),ny=6.1-.55*(1-(nx/7.5)**2);
      m.quad([x,y,z],[nx,ny,z],[nx,ny-.035,z],[x,y-.035,z],'#665149');
      if(theme==='diwali')m.box(x+.22,y-.15,z,.10,.15,.10,cols[i%cols.length],1);
      else m.tri([x+.05,y-.05,z],[nx-.09,ny-.05,z],[(x+nx)/2,Math.min(y,ny)-.44,z],cols[i%cols.length]);
    }
    if(theme==='diwali')for(const x of [-12.2,12.2])for(let i=0;i<7;i++){const z=-64+i*.7;m.cylinder(x,.52,z,.12,.075,'#9C633B',6,.19);m.ellipsoid(x,.68,z,.065,.13,.065,'#ffd37c',1,6,3);}
    if(theme==='ganesh')for(const x of [-10.6,10.6])for(let j=0;j<7;j++){const z=-64.2+j*.55;m.ellipsoid(x,.93,z,.18,.19,.18,cols[j%cols.length],.15,6,3);}
    return m;
  }
  function roadStrip(m,pts,w,col='#505f61'){
    for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len*w/2,nz=dx/len*w/2;
      m.quad([a[0]+nx,.15,a[1]+nz],[b[0]+nx,.15,b[1]+nz],[b[0]-nx,.15,b[1]-nz],[a[0]-nx,.15,a[1]-nz],col);m.groundQuad([[a[0]+nx,.152,a[1]+nz],[b[0]+nx,.152,b[1]+nz],[b[0]-nx,.152,b[1]-nz],[a[0]-nx,.152,a[1]-nz]],'asphalt',3.1);
      const t=.5,px=(a[0]+b[0])/2,pz=(a[1]+b[1])/2;
      m.group(px,pz,Math.atan2(dx,dz),()=>m.box(0,.16,0,.15,.015,Math.min(3,len*.35),'#e1d0a0'));
    }
  }
  function pohaLoopScenery(m){
    // Broken pavement blocks leave the existing east-west arterial (z=58) intact.
    for(const [z,d] of [[45.75,19.5],[70.9,17.25]]){
      m.box(pohaZone.x,.083,z,pohaZone.w,.10,d,'#BFA98B');
      m.groundRect(pohaZone.x,.185,z,pohaZone.w,d,'pavers',.95);
    }
    for(const [x,z,w,d] of [[-52,39.5,23.8,4.2],[-52,76,23.8,4.1],[-62,45.75,4.5,19.5],[-42.2,45.75,4.5,19.5],[-62,70.9,4.5,17.25],[-42.2,70.9,4.5,17.25],[-62,33.9,4.5,5.0],[-42.2,33.9,4.5,5.0],[-62,81.3,4.5,4.1],[-42.2,81.3,4.5,4.1]]){
      m.box(x,.185,z,w,.022,d,'#4B5357');m.groundRect(x,.208,z,w,d,'asphalt',2.4);
    }
    // Crowded but physical market islands; no carts floating on the scooter lanes.
    for(const island of pohaIslands){
      m.box(island.x,.18,island.z,island.w,.22,island.d,'#DAC6A1');
      for(let i=0;i<3;i++)for(const sign of [-1,1]){
        const x=island.x-3.8+i*3.8,z=island.z+sign*(island.d/2-.70),yaw=sign<0?PI:0;
        m.group(x,z,yaw,()=>{const color=['#CD673A','#548578','#9F5467'][i];m.box(0,.38,0,3.55,2.36,1.28,'#CEB99B');m.box(0,.92,.66,3.28,.58,.13,'#6C5946');m.box(0,2.78,.67,3.64,.36,.10,color);if(m.cinematic)m.facade(0,.39,.72,3.41,2.33,i%2?14:12);
          m.box(0,3.14,.10,3.70,.17,1.55,color);m.box(0,2.66,1.02,3.64,.10,.09,'#F0C577');});
      }
      if(island.d>5){m.box(island.x,.38,island.z,island.w-.20,2.6,island.d-2.8,'#AB9375');m.box(island.x,3.0,island.z,island.w-.1,.20,island.d-2.5,'#99775E');}
    }
    for(const shop of pohaShops)m.group(shop.x,shop.z,shop.yaw,()=>{
      const w=shop.width,d=shop.depth,color=['#B9674E','#487B73','#C79B52','#98677D','#B67849'][shop.i%5],h=shop.i%3===0?3.4:5.2;
      m.box(0,.18,0,w,h,d,'#D9C3A5');m.box(0,2.65,d/2+.02,w-.15,.40,.10,color);
      if(m.cinematic){if(h>4&&shop.i%2===0)m.facade(0,.20,d/2+.044,w-.12,h-.10,18);else{m.facade(0,.28,d/2+.035,w-.24,2.32,shop.i%2===0?14:12);if(h>4)m.facade(0,3.1,d/2+.035,w-.16,h-3.0,shop.i%2===0?3:4);}}
      else{m.box(0,.4,d/2+.02,w-.25,2.1,.08,'#766757');if(h>4)for(const q of [-.25,.25])windowFront(m,q*w,3.35,d/2+.02,1.0,1.2,'#C7A286');}
      m.box(0,3.15,.26,w+.18,.12,d+.45,color);m.box(0,h+.18,0,w+.12,.11,d+.12,'#BDA78F');
    });
    for(const x of [-64.2,-39.9])for(const z of [38.6,55.5,61,77.8]){m.cylinder(x,.18,z,.10,2.8,'#4D6463',7);m.box(x,2.86,z,.32,.22,.32,'#F6E1A2',.9);}
    // Market street crossings, open exits and narrow mixed-traffic pavements.
    for(const z of [36.6,55.5,60.8,78.7])for(const x of [-62,-42.2])for(let j=0;j<4;j++)m.box(x-.9+j*.58,.219,z,.27,.01,1.3,'#e9dfc7');
    for(let i=0;i<5;i++){const x=-59+i*3.4;for(const z of [39.5,76])m.box(x,.213,z,.8,.012,.08,'#dfbc6e');}
    for(const z of [42.8,52.8,65.3,73.8]){for(let i=0;i<8;i++){const x=-63.5+i*3.25;m.box(x,3.78,z,.08,.08,.21,'#766453');const col=['#C54D3B','#EAC060','#568F77','#CE697C'][i%4];if(m.cinematic){m.quad([x+.12,3.69,z+.05],[x+.52,3.69,z+.05],[x+.52,3.97,z+.05],[x+.12,3.97,z+.05],col);m.quad([x+.52,3.69,z+.04],[x+.12,3.69,z+.04],[x+.12,3.97,z+.04],[x+.52,3.97,z+.04],col);}else m.box(x+.32,3.69,z+.03,.40,.28,.035,col);}m.box(-52,3.9,z,24,.035,.035,'#806E59');}
    // Shop nameplates, not an arena gate.
    m.box(-55.4,2.72,79.63,5.9,.47,.10,'#355F59');
  }
  function nalaScenery(m){
    // Low-cost water plane above the shared terrain, with higher banks giving depth.
    const x=nala.x,half=nala.w/2,rng=seedRandom(908);
    for(const [a,b] of nala.spans){
      const d=b-a,z=(a+b)/2;
      m.box(x,.027,z,nala.w,.055,d,'#435D56');
      m.box(x,.084,z,nala.w-.62,.022,d-.03,'#536F66');
      if(m.cinematic)m.groundRect(x,.114,z,nala.w-.64,d-.05,'water',2.2);
      if(!m.cinematic)for(let q=a+.35;q<b-.18;q+=.55){
        const shift=(rng()-.5)*2.5,len=.2+rng()*.7;
        if(m.cinematic)m.quad([x+shift-len/2,.11,q-.018],[x+shift-len/2,.11,q+.018],[x+shift+len/2,.11,q+.018],[x+shift+len/2,.11,q-.018],rng()>.5?'#759085':'#4D685C');else m.box(x+shift,.109,q,len,.004,.035,rng()>.5?'#759085':'#4D685C');
      }
      for(const side of [-1,1]){
        const bx=x+side*(half-.20);
        m.box(bx,.065,z,.40,.38,d,'#938673');m.box(bx,.445,z,.45,.09,d,'#B8A68C');
        for(let q=a+.45;q<b;q+=1.25){m.box(bx,.535,q,.085,.48,.085,'#5A635B');}
        m.box(bx,.94,z,.075,.075,d,'#5A635B');
        for(let q=a+.50;q<b-.1;q+=1.6){if(m.cinematic){const xx=bx-side*.203;m.quad([xx,.17,q-.021],[xx,.195,q-.021],[xx,.195,q+.021],[xx,.17,q+.021],'#716858');}else m.box(bx,.17,q,.405,.025,.042,'#716858');}
      }
    }
    // Existing main road stays on its alignment; the smaller local bridge is a new paved crossing.
    for(const bridge of nala.bridges){
      const z=bridge.z,d=bridge.d;
      m.box(x,.028,z,nala.w+1.1,.14,d,'#AFA08B');
      m.box(x,.172,z,nala.w+1.0,.035,d-.18,'#555A59');m.groundRect(x,.209,z,nala.w+1.0,d-.2,'asphalt',2.1);
      for(const side of [-1,1]){
        m.box(x,.20,z+side*(d/2-.17),nala.w+1.2,.22,.30,'#BBA88E');
        for(let xx=x-2.2;xx<=x+2.3;xx+=.7)m.box(xx,.42,z+side*(d/2-.14),.08,.48,.08,'#655C50');
        m.box(x,.87,z+side*(d/2-.14),nala.w+1.2,.08,.08,'#655C50');
      }
    }
    // Riverfront masonry and ghat accents visible from the bridge and road.
    for(const z of [-81.9,-80.9,-79.9])m.box(x+.77,.13,z,1.4,.12,.80,'#99856D');
  }
  function pohaCoinMesh(){
    const m=new Mesh(true);m.ellipsoid(0,0,0,.27,.27,.058,'#DCA532',.28,12,6);m.ellipsoid(0,0,.043,.195,.195,.022,'#FFE38B',.37,12,4);m.ellipsoid(0,0,-.043,.195,.195,.022,'#FFE38B',.37,12,4);m.box(0,-.12,.069,.065,.24,.018,'#BA8025',.12);m.box(0,-.12,-.087,.065,.24,.018,'#BA8025',.12);return m;
  }
  function chappanPlaza(m){
    m.box(chappanZone.x,.08,chappanZone.z,chappanZone.w,.10,chappanZone.d,'#d3c4ad');
    m.groundRect(chappanZone.x,.184,chappanZone.z,chappanZone.w,chappanZone.d,'pavers',.95);
    // Patterned bands are thin flat geometry rather than expensive individual paving blocks.
    for(let i=0;i<10;i++){const z=-17.4+i*2;m.box(84.3,.185,z,8.9,.014,.15,i%2?'#966e52':'#c59a70');}
    for(const b of chappanShops)m.group(b.x,b.z,b.yaw,()=>{
      const color=['#9F4037','#386A59','#BF763C','#673D46','#986E38','#345F6B','#B7473A'][b.index%7];
      m.box(0,.18,0,b.w,b.h,b.d,'#d6c6af');m.box(0,3.64,0,b.w,.14,b.d+.10,'#b9a88d');
      m.box(0,.25,2.12,b.w-.22,2.16,.07,'#3d3531');
      if(m.cinematic)m.facade(0,.25,2.17,b.w-.18,2.12,b.index%3===0?12:14);
      else {m.box(0,.71,2.18,b.w-.3,.53,.19,'#bb9570');m.box(0,1.27,2.2,b.w-.35,.08,.14,'#e7d6ae');}
      m.box(0,2.47,2.14,b.w-.04,.47,.12,color);
      // Identifying continuous ochre-yellow curved canopy across each row.
      const w=b.w/2;for(let j=0;j<4;j++){const a=j/4,c=(j+1)/4;const y=t=>3.23-.56*t*t,z=t=>2.10+.94*t;m.quad([-w,y(a),z(a)],[w,y(a),z(a)],[w,y(c),z(c)],[-w,y(c),z(c)],'#EBC258');}
      m.box(0,2.62,3.04,b.w,.13,.045,'#D9AC45');m.box(0,2.36,2.91,b.w-.28,.075,.055,'#FFF1B5',.8);
    });
    for(const b of plazaPlanters){m.box(b.x,.18,b.z,1.30,.43,1.30,'#8f8170');m.box(b.x,.61,b.z,1.19,.04,1.19,'#877b58');m.cylinder(b.x,.65,b.z,.10,2.25,'#80664a',7);if(m.cinematic)m.crown(b.x,2.0,b.z,2.2,2.3);else m.ellipsoid(b.x,2.8,b.z,1.10,1.13,1.10,'#598548',0,8,4);}
    for(const z of [-18.0,2.0])for(const x of [80.3,88.3]){m.cylinder(x,.18,z,.16,.78,'#666a60',8);m.box(x,.76,z,.31,.11,.31,'#eac25d');}
    // Free-standing street name and pedestrian entrance, with no obstructing gate.
    for(const z of [-17.8,1.75]){m.box(84.3,.18,z,3.8,.33,.5,'#766e5e');m.box(84.3,.51,z,3.5,.96,.16,'#A34536');}
    for(const z of [-12.5,-5.5]){m.cylinder(89,.18,z,.20,.81,'#2D655B',8);m.box(89,.98,z,.43,.08,.43,'#303e35');}
  }
  function arcadeScenery(m){
    m.box(arcadeZone.x,.095,arcadeZone.z,arcadeZone.w,.08,arcadeZone.d,'#557A73');
    m.groundRect(arcadeZone.x,.178,arcadeZone.z,arcadeZone.w,arcadeZone.d,'concrete',2);
    m.box(-10.7,.18,62.8,8.2,2.6,.28,'#273A40');
    m.box(-10.7,2.64,62.62,8.2,.15,.18,'#E9C263');
    m.box(-10.7,.185,72.2,7.6,.018,.12,'#EAC65F');
    for(const x of [-14.6,-6.7])for(const z of [64,67,70,73,75])m.cylinder(x,.18,z,.09,.68,'#E7AF52',7);
    for(const t of arcadeTargets){m.box(t.x,.18,t.z,.13,1.12,.16,'#434F51');m.box(t.x,.18,t.z,.70,.10,.48,'#434F51');}
  }
  function blasterMesh(index){
    const m=new Mesh(true),color=weapons[index].color;
    if(index===0){
      // Original low-poly fictional arcade rifle silhouette; decorative modeled surfaces only.
      m.box(0,0,-.16,.115,.15,.4,'#30383B');m.box(0,.10,-.19,.125,.040,.38,'#414B4D');
      m.box(0,-.04,.16,.13,.13,.24,color);m.box(0,-.03,.28,.14,.16,.055,'#3A4242');
      m.box(0,-.12,.015,.082,.155,.085,color);m.box(0,-.13,-.27,.09,.15,.116,'#3D4645');
      m.box(0,-.235,-.24,.09,.09,.14,'#424E4B');
      m.box(0,.025,-.445,.115,.11,.19,color);m.box(0,.04,-.61,.055,.055,.22,'#30383B');
      m.box(0,.035,-.72,.078,.071,.09,'#E3A34E');m.box(0,.14,-.43,.055,.050,.040,'#30383B');
      m.box(0,.11,-.025,.049,.055,.04,'#416C68');m.box(0,.055,-.38,.119,.022,.10,'#388C83');
    }else{
      m.box(0,0,-.09,.095,.13,.27,'#344448');m.box(0,-.11,.005,.085,.14,.095,color);
      m.box(0,.105,-.14,.10,.035,.28,color);m.box(0,.035,-.275,.116,.07,.065,'#F4C64D');
    }
    return m;
  }
  function arcadeFxMesh(kind){
    const m=new Mesh(true);
    if(kind==='flash'){m.ellipsoid(0,0,0,.13,.12,.19,'#FFD675',1,8,4);m.ellipsoid(0,0,-.12,.055,.05,.16,'#FFF5CD',1,8,3);}
    else if(kind==='bolt'){m.ellipsoid(0,0,0,.026,.026,.28,'#FFDB83',1,8,3);}
    else {m.ellipsoid(0,0,0,.10,.10,.10,'#F7D68C',1,8,4);}
    return m;
  }
  function arcadeVisual(p,yaw,pitch,hit){
    if(!inArcade(p))return null;
    const xMin=arcadeZone.x-arcadeZone.w/2+.27,xMax=arcadeZone.x+arcadeZone.w/2-.27,zMin=arcadeZone.z-arcadeZone.d/2+.27,zMax=arcadeZone.z+arcadeZone.d/2-.27,cap=(x,z)=>[clamp(x,xMin,xMax),clamp(z,zMin,zMax)];
    const [x,z]=cap(p.x+Math.sin(yaw)*.74+Math.cos(yaw)*.30,p.z-Math.cos(yaw)*.74+Math.sin(yaw)*.30);
    const dest=hit||{x:x+Math.sin(yaw)*2.2,z:z-Math.cos(yaw)*2.2};
    const [ex,ez]=cap(dest.x,dest.z);
    return {from:[x,1.42,z],to:[ex,clamp(1.42+Math.tan(pitch)*2,.72,2.3),ez],hit:!!hit};
  }
  function arenaRivalMesh(){
    const m=new Mesh(true);
    m.box(0,.82,0,.47,.53,.29,'#46565C');m.box(0,1.02,.16,.44,.31,.08,'#254F51');m.box(0,1.14,.21,.16,.07,.025,'#65D2BA',.6);
    m.box(0,.68,0,.43,.15,.30,'#293A40');
    for(const side of [-1,1]){m.ellipsoid(.29*side,1.19,0,.115,.115,.12,'#526970',0,9,5);m.box(.32*side,.78,.06,.14,.38,.17,'#394C52');m.box(.105*side,.21,0,.18,.45,.19,'#374449');m.box(.105*side,.06,.034,.21,.15,.28,'#29373B');}
    m.ellipsoid(0,1.53,0,.195,.235,.19,'#3E5158',0,12,7);m.box(0,1.48,.17,.27,.10,.055,'#6FD9C2',.8);
    return m;
  }
  function arcadeTargetMesh(active){
    const m=new Mesh(true);m.box(0,0,0,.79,.79,.085,active?'#E9B449':'#536F6B');
    if(active){m.box(0,.12,.054,.54,.54,.012,'#FCF3D4');m.box(0,.24,.066,.30,.30,.012,'#378A81');m.box(0,.335,.078,.11,.11,.015,'#E44F35');}
    return m;
  }
  function districtMeshes(cinematic=false){
    const out=[],rnd=seedRandom(77);
    const make=(x,z,fn)=>{const m=new Mesh(cinematic);fn(m);out.push({x,z,mesh:m});};
    make(-52,58,m=>pohaLoopScenery(m));
    make(nala.x,-73,m=>nalaScenery(m));
    // Rajwada precinct: garden behind low railings, sandstone paths, market frontages,
    // balconies, parked scooters and a respectfully stylised historic memorial silhouette.
    make(0,-65,m=>{
      for(const side of [-1,1]){
        const x=side*10.5;m.box(x,.26,-62.4,5.8,.22,5.4,'#bca18b');m.box(x,.48,-62.4,5.3,.07,4.8,'#84995c');
        for(let z=-64.8;z<-60;z+=.58){for(const xx of [x-2.7,x+2.7]){m.box(xx,.49,z,.062,.67,.062,'#414744');m.ellipsoid(xx,1.20,z,.055,.105,.055,'#a7946b',0,6,4);}}
        for(const xx of [x-2.7,x+2.7])for(const y of [.6,1.04])m.box(xx,y,-62.4,.10,.075,5.1,'#4b5146');
        for(const z of [-65.0,-59.8])for(let xx=x-2.7;xx<=x+2.8;xx+=.6)m.box(xx,.49,z,.06,.67,.06,'#434941');
        tree(m,x,-63.9,.72);for(let i=0;i<4;i++){m.ellipsoid(x-1.8,.65,-64+i*1.05,.55,.38,.59,'#597c45',0,9,5);m.ellipsoid(x+1.8,.65,-64+i*1.05,.55,.38,.59,'#6e8d46',0,9,5);}
        m.box(x,.50,-60,2.2,.25,2.6,'#c5b39a');m.cylinder(x,.76,-60,1.02,.22,'#9b846c',12);
        if(side<0){m.box(x,.98,-60,1.00,.85,1.05,'#cbb296');m.ellipsoid(x,2.08,-60,.38,.50,.3,'#796a52',0,12,7);m.ellipsoid(x,2.67,-60,.21,.25,.21,'#796a52',0,10,6);m.ellipsoid(x,2.35,-60,.45,.25,.29,'#847460',0,11,6);}
        else{m.cylinder(x,.98,-60,.88,.23,'#77a9b5',16);m.cylinder(x,1.21,-60,.13,.64,'#d9cbb3',10);m.ellipsoid(x,1.9,-60,.26,.17,.26,'#d7c7b2',0,10,5);}
      }
      for(const z of [-53.8,-67.4])for(const x of [-13.6,13.6]){m.cylinder(x,.26,z,.24,.97,'#cfb18b',9);m.ellipsoid(x,1.35,z,.25,.23,.25,'#b78e5b',0,10,5);}
      // Tight historic shops: hand-painted sign fascia, shutter, projecting balcony, canvas shade.
      for(const [x,z,w,d] of heritageBlocks.slice(0,4))m.group(x,z,x<0?PI/2:-PI/2,()=>{
        const col=x<0?'#cda38a':'#b8ab90',h=6.1+(z===-82?2.4:0);if(cinematic){paintedBlock(m,w,d,h,col,1);return;}m.box(0,.1,0,w,h,d,col);m.box(0,h+.1,0,w+.25,.28,d+.30,'#8d6854');
        const f=d/2;for(let q=-1;q<=1;q++){windowFront(m,q*1.7,3.9,f+.065,1.05,1.53,'#aa7151',true);m.box(q*1.7,3.5,f+.43,1.42,.15,.77,'#b6a18a');for(let b=-2;b<=2;b++)m.box(q*1.7+b*.22,3.65,f+.75,.046,.77,.06,'#554b3c');}
        for(let i=-1;i<=1;i++){m.box(i*1.9,.21,f+.06,1.68,2.45,.14,'#696966');for(let j=0;j<9;j++)m.box(i*1.9,.32+j*.25,f+.15,1.64,.045,.03,'#b9b0a4');}
        m.box(0,2.78,f+.20,w-.30,.62,.20,'#793f35');canopy(m,w-.26,f+.68,2.66,x<0?'#bb613f':'#5a836a');rooftop(m,w,d,h+.15,'#9c7962');
        m.box(2.2,2.1,f+.18,.6,.48,.27,'#b8c3bc');m.cylinder(2.2,2.15,f+.37,.17,.07,'#6d7470',10);
      });
      // Electric poles, street light arms, signal posts and weathered shop-side utensils.
      for(const x of [-7.7,7.7])for(const z of [-51,-25,1,27]){m.cylinder(x,.18,z,.12,6.8,'#6a6964',8);m.box(x,6.5,z,1.5,.09,.10,'#62625d');for(const xx of [x-.6,x,x+.6])m.cylinder(xx,6.58,z,.10,.16,'#c9cec0',6);}
      for(const x of [-7.1,7.1])for(const z of [-51,-25,1]){m.cylinder(x,.18,z,.075,3.7,'#5b625e',8);m.box(x,3.40,z,.42,.91,.40,'#303733');for(let i=0;i<3;i++)m.ellipsoid(x,3.58+i*.25,z+.22,.12,.10,.05,['#d24834','#eabf5b','#62b56d'][i],0,10,6);}

      // Directional signposts around the actual heritage district.
      for(const [x,z] of [[-7.4,-49],[7.4,-49]]){m.cylinder(x,.18,z,.10,3.25,'#4b5554',9);m.box(x,3.08,z,1.66,.52,.13,'#47746d');}
      // Overhead electric cables, cloth awnings and painted vendor carts are native geometry.
      for(const z of [-50,-39,-26])for(let i=0;i<19;i++){const x=-8.0+i*.85,nx=x+.85,y=6.5-.95*(1-(x/8)**2),ny=6.5-.95*(1-(nx/8)**2);m.quad([x,y,z],[nx,ny,z],[nx,ny-.033,z],[x,y-.033,z],'#363C38');if(i%2===0)m.ellipsoid(x,y-.10,z,.052,.085,.052,'#FFE6A0',.92,7,4);}
      for(const x of [-11.1,11.1])for(let z=-53;z>-59;z-=2.6){m.box(x,.25,z,.52,.53,.52,'#A45432');m.ellipsoid(x,.91,z,.58,.43,.57,'#36743D',0,12,6);for(let i=0;i<5;i++){const a=i*TAU/5;m.ellipsoid(x+Math.cos(a)*.35,1.14,z+Math.sin(a)*.35,.18,.15,.15,'#E9A125',0,8,5);}}
      // Street edge paving and bollards: keep center street clear for vehicles.
      for(const x of [-6.8,6.8])for(let z=-54;z<=-32;z+=.95)m.box(x,.16,z,.70,.14,.88,Math.round(z)%2?'#d1c7b5':'#b4aa9a');

      for(let i=0;i<12;i++){const x=-24+i*4.4,z=-90-(i%3)*1.2,h=8+i%4*2.4;if(cinematic){m.group(x,z,0,()=>paintedBlock(m,3.8,4.8,h,palette[i%palette.length],1));continue;}m.box(x,.04,z,3.8,h,4.8,palette[i%palette.length]);m.box(x,h+.03,z,4.05,.28,5,'#a88b75');for(let y=2.5;y<h-1;y+=2.5)windowFront(m,x,y,2.5+z,1.35,1.55,'#be9f7d',true);}
    });
    // Doorways and irregular old market lanes around the real-inspired palace.
    make(-35,-73,m=>{
      m.box(-34,.16,-73,8,.025,21,'#bb9b76');m.groundRect(-34,.187,-73,8,21,'sandstone',2.2);
      for(const x of [-41,-27])for(let z=-83;z<=-64;z+=5){
        m.group(x,z,x< -34?PI/2:-PI/2,()=>{if(x===-27&&z===-68){if(cinematic){templePrecinct(m,4.6,5.2,3.75,true);return;}m.box(0,.05,0,4.6,4.0,5.2,'#c0a280');m.box(0,.18,2.66,4.45,.35,.28,'#ab8c6b');m.box(0,.53,2.65,1.65,2.55,.10,'#584738');for(const q of [-1.67,1.67]){m.cylinder(q,.38,2.87,.17,3.55,'#cfae83',10);m.box(q,3.87,2.93,.46,.24,.42,'#d9b88c');}for(let j=0;j<6;j++){const w=4.25-j*.59;m.box(0,4.05+j*.42,0,w,.46,w,'#cfac82');}m.cylinder(0,6.7,0,.06,.9,'#b18a40',8);m.tri([0,7.55,0],[0,6.97,0],[.75,7.28,0],'#dd7934');return;}if(cinematic){paintedBlock(m,4.6,5.2,4.6,'#bca58c',1);
          const sideColor=['#8D4739','#2F7470','#8C7544','#C49552'][Math.abs(Math.round(z))%4];
          // Corrugated shutters, fabric awnings and merchandise inside the shop face.
          m.box(0,.22,2.63,3.78,2.07,.055,'#58605C');
          for(let h=.36;h<2.20;h+=.13)m.quad([-1.865,h,2.69],[1.865,h,2.69],[1.865,h+.026,2.69],[-1.865,h+.026,2.69],'#8A9488');
          m.box(0,2.40,2.68,4.2,.40,.115,sideColor);
          canopy(m,4.36,3.03,2.68,sideColor);
          for(let j=0;j<3;j++){const xx=-1.43+j*.32,col=['#BE7843','#97524E','#456962'][j];m.box(xx,1.36,2.71,.24,.76,.08,col);for(let h=1.43;h<2.04;h+=.17)m.quad([xx-.115,h,2.77],[xx+.115,h,2.77],[xx+.115,h+.025,2.77],[xx-.115,h+.025,2.77],'#D6C0A2');}
          m.facade(0,.20,2.806,4.46,4.38,16+(Math.abs(Math.round(x+z))%2));
          return;}m.box(0,0,0,4.6,4.6,5.2,palette[Math.abs(Math.round(z+x))%palette.length]);m.box(0,4.6,0,4.9,.25,5.5,'#823D2D');windowFront(m,0,2.65,2.65,1.6,1.3,'#e0c29c',true);m.box(0,.22,2.64,3.65,2.05,.12,'#5F605C');for(let a=0;a<10;a++)m.box(0,.32+a*.19,2.72,3.56,.026,.04,'#B6AEA1');m.box(0,2.47,2.75,4.28,.30,.16,'#8C362B');canopy(m,4.2,3.26,2.42,'#ba6348');});
      }
      // Bollards visibly mark the pedestrian entrance; cars can still use the cross streets.
      for(const z of [-63,-83])for(let x=-37.5;x<=-30.5;x+=1.4){m.cylinder(x,.18,z,.20,.62,'#7C736C',10);m.box(x,.62,z,.36,.13,.36,'#EEE0B6');}
      for(let i=0;i<9;i++){const z=-84+i*2.5;for(const x of [-37.7,-30.3])m.box(x,.175,z,.24,.11,1.8,i%2?'#d7bd99':'#825d4c');}
      for(const x of [-36.7,-31.3]){m.cylinder(x,.18,-63,.10,4.2,'#604B37',8);}m.box(-34,4.16,-63,5.7,.24,.23,'#8F4030');m.box(-34,3.55,-63,5.3,.62,.18,'#91382F');for(const x of [-3,3]){m.cylinder(x,.28,-59,.26,1.0,'#d5b187',10);m.ellipsoid(x,1.36,-59,.3,.45,.3,'#b4925e',0,10,6);}
      for(const x of [-11,11]){m.box(x,.23,-59,3.8,.20,6.2,'#829b59');for(let z=-61;z<-55;z+=1.3)m.ellipsoid(x,.58,z,.52,.49,.48,'#bb7d5e',0,8,5);}
    });
    // Chhatri: sandstone pavilions and stepped water/garden promenade.
    make(47,-74,m=>{m.box(47,.04,-73,20,.11,21,'#6b999d');m.box(47,.18,-73,13,.15,13,'#c7a784');m.groundRect(47,.332,-73,13,13,'sandstone',2.3);m.box(38.15,.16,-73,1.9,.10,21,'#c7a784');m.groundRect(38.15,.262,-73,1.9,21,'concrete',1.7);m.cylinder(38.8,.20,-73,.10,1.52,'#776450',10);
      for(const z of [-77,-69]){m.group(47,z,0,()=>{m.box(0,.33,0,7.4,.45,7.4,'#ceac87');for(const x of [-2.6,2.6])for(const y of [-2.6,2.6])m.cylinder(x,.8,y,.27,3.65,'#d3b08a',10);m.box(0,4.45,0,6.6,.3,6.6,'#d7b790');m.cylinder(0,4.75,0,3.17,.55,'#c5a47f',20,2.65);m.ellipsoid(0,5.64,0,2.7,1.65,2.7,'#d2af87',0,20,10);m.cylinder(0,7.2,0,.15,.57,'#ca9c65',8,.02);for(const x of [-3.2,3.2])m.box(x,.83,0,.17,.8,6.3,'#d0ad84');});}
      for(const z of [-86,-61]){tree(m,39,z,1.15);tree(m,52,z,.8);}
    });
    // 56 Dukan food street and modern Vijay Nagar commercial skyline.
    make(75,-22,m=>{
      for(const [x,z] of outerBlocks.filter(b=>b[0]>0&&b[1]<15)){const h=7+Math.round(rnd()*9),col=['#dda985','#8ab5b0','#96abc2','#e9d0a1'][Math.floor(rnd()*4)];
        m.group(x,z,x>70?-PI/2:PI/2,()=>{if(cinematic){paintedBlock(m,12,11,h,col,2);return;}m.box(0,0,0,12,h,11,col);for(let y=2.5;y<h-1.4;y+=2.5)for(let j=-2;j<=2;j++)windowFront(m,j*2,y,5.55,1.65,1.45,'#dfdfca');m.box(0,.2,5.61,10.4,2.3,.14,'#4f747d');rooftop(m,12,11,h,'#b7b5a0');});}
      chappanPlaza(m);
      for(const b of streetBenches.filter(b=>b.x>60))bench(m,b.x,b.z);
      for(const z of [-53,-27,12]){tree(m,65,z,.95);lamp(m,77,z);}
    });
    make(-10,69,m=>arcadeScenery(m));
    // Gulawat-inspired green outskirts, lotus pond, and a real curved road.
    make(77,69,m=>{
      m.box(76,.075,66,38,.045,42,'#a6b778');m.groundRect(76,.121,66,37.97,41.97,'grass',2.15);
      roadStrip(m,countryRoad,7.2);
      m.ellipsoid(81,.101,69.5,6.9,.055,7.1,'#6b929b',0,28,4);
      // Photo-mapped lotus surface is a genuine 3D ellipse, not a rectangular screenshot.
      for(let i=0;i<32;i++){const a=i*TAU/32,b=(i+1)*TAU/32,edge=t=>[81+6.88*Math.cos(t),.161,69.5+7.08*Math.sin(t)];m.groundQuad([[81,.161,69.5],edge(a),edge(b),[81,.161,69.5]],'lotus',5.7);}
      for(let i=0;i<28;i++){const a=i*TAU/28,b=(i+1)*TAU/28,ring=(t,k)=>[81+7.1*k*Math.cos(t),.168,69.5+7.3*k*Math.sin(t)];m.quad(ring(a,1),ring(b,1),ring(b,.95),ring(a,.95),'#9D9A63');}
      // Bamboo-like trees, terracotta village homes and distant fields frame the valley.
      for(const [x,z] of [[63,68],[56,81],[62,89],[95,90],[97,55],[53,63]]){for(let j=0;j<3;j++)tree(m,x+j*.65,z+j*.4,.72+j*.16);}
      for(const [x,z,w,d] of ruralHomes){
        m.group(x,z,PI,()=>{if(cinematic){paintedBlock(m,w,d,3.0,'#C1AB86',6);m.box(0,3.03,0,w+.65,.16,d+.65,'#9E6850');}else m.box(0,.05,0,w,3,d,'#C1AB86');});
      }
      for(const x of [65.6,70.4])m.cylinder(x,.11,90,.085,3.15,'#76624C',9);
      m.box(68,2.42,90,4.95,.76,.17,'#466A4D');
      for(let i=0;i<10;i++){const x=53+i*4.6,z=95;m.box(x,.025,z,2.8,.028,2.2,i%2?'#8BA665':'#A6AC61');}
      // Small viewing jetty sits inside the already-solid lake boundary.
      for(let i=0;i<9;i++)m.box(88.0-i*.28,.18,70.2, .26,.13,1.35,'#987451');
      for(const z of [69.6,70.8])for(let x=85.7;x<88.1;x+=.55)m.cylinder(x,.27,z,.035,.52,'#886C4B',7);
      for(const z of [69.6,70.8])m.box(86.9,.78,z,2.5,.055,.055,'#967753');
      m.ellipsoid(78,.19,68,.75,.18,1.58,'#936F44',0,14,5);m.ellipsoid(78,.29,68,.54,.10,1.35,'#4F5042',0,12,4);m.box(78,.38,68,.9,.06,.23,'#BA9667');
      for(let i=0;i<23;i++){const a=rnd()*TAU,r=Math.sqrt(rnd())*.82,x=81+Math.cos(a)*r*6.5,z=69.5+Math.sin(a)*r*6.6;
        m.cylinder(x,.185,z,.39,.035,'#72935b',8,.39);
        // Layered, pointed lotus petals replace the previous spherical flowers.
        if(cinematic){for(let j=0;j<8;j++){const q=a+j*TAU/8,dx=Math.cos(q),dz=Math.sin(q),sx=-dz*.095,sz=dx*.095,base=[x,.25,z],tip=[x+dx*.30,.40+(j%2)*.035,z+dz*.30],edge=[x+dx*.15+sx,.31,z+dz*.15+sz],other=[x+dx*.15-sx,.31,z+dz*.15-sz];m.tri(base,edge,tip,i%3?'#efafc0':'#fff0dc');m.tri(base,tip,other,i%3?'#cf7f9d':'#ead0b4');}m.cylinder(x,.27,z,.064,.095,'#e9c26d',7,.048);}
        else m.ellipsoid(x,.39,z,.23,.22,.23,i%3?'#e6a1ae':'#f0e6ce',0,8,5);
      }
      for(const [x,z] of [[61,59],[86,51],[91,83],[61,81],[93,65],[55,70]])tree(m,x,z,1.2);
      m.group(87,72,PI/2,()=>{m.box(0,.15,-1,5,.35,3.2,'#c4ad82');for(let x=-2;x<=2;x+=.8)m.box(x,.50,-2.37,.08,.7,.08,'#986a48');m.box(0,1.20,-2.37,4.4,.1,.13,'#986a48');});
      for(let i=0;i<12;i++)m.ellipsoid(56+i*4,.31,92,1.3,.6,.65,'#78994f',0,8,4);
    });
    make(78,26,m=>{
      m.group(83,26,-PI/2,()=>{if(cinematic){templePrecinct(m,10,12,4.9,true);return;}m.box(0,0,0,12,.35,14,'#eddbb8');m.box(0,.35,0,9.5,4.5,10.5,'#e9d6b0');m.arch(0,.4,5.35,3.4,4.1,'#c7a06e');m.arch(0,.4,5.38,2.7,3.45,'#745b49');for(let i=0;i<6;i++)m.cylinder(0,4.85+i*.6,-.5,2.7-i*.40,.60,'#d9ac70',12,2.3-i*.40);m.cylinder(0,8.45,-.5,.1,.7,'#b99a55',8,.025);for(const x of [-3.6,3.6])m.cylinder(x,.35,5.55,.30,4.4,'#cdb083',10);});
      tree(m,76,37,.8);lamp(m,64,23);
    });
    make(-77,45,m=>{
      for(const [x,z] of outerBlocks.filter(b=>b[0]<0||b[1]>55)){const h=5.5+rnd()*4;m.group(x,z,x<0?PI/2:-PI/2,()=>{if(x===-84&&z===27){templePrecinct(m,11,10,4.4,cinematic);return;}if(cinematic){paintedBlock(m,12,11,h,'#d6b991',4);return;}m.box(0,0,0,12,h,11,palette[Math.floor(rnd()*palette.length)]);for(let j=-2;j<=2;j++)windowFront(m,j*2.0,3,5.55,1.35,1.45,'#c9af95');m.box(0,.1,5.61,1.8,2.45,.13,'#73584f');rooftop(m,12,11,h,'#a28a73');});}
      m.box(-78,.12,65,13,.05,16,'#91ab6a');m.groundRect(-78,.171,65,12.98,15.98,'grass',1.8);m.box(-78,.18,65,2.0,.03,9,'#ceb993');
      for(const z of [61,69])for(const x of [-78.3,-78,-77.7])m.box(x,.21,z,.045,.65,.045,'#e6cfa0');
      for(let i=0;i<4;i++)tree(m,-94,58+i*8,.8);
    });
    return out;
  }
  function nightMarketMesh(cinematic=false){const m=new Mesh(cinematic);for(const c of nightCarts){const {x,z,yaw,col}=c;stall(m,x,z,yaw,col);m.ellipsoid(x,3.19,z,.105,.14,.11,'#FFF0C3',1,10,5);m.cylinder(x,.18,z+.83,.48,.18,'#929E97',12);m.cylinder(x,.36,z+.83,.41,.035,'#E7A334',12);}
    for(let k=0;k<6;k++){const z=-83+k*3.75;for(let i=0;i<20;i++){const f=i/20,g=(i+1)/20,x=-39.7+f*11.4,nx=-39.7+g*11.4,y=5.2-1.05*Math.sin(f*PI),ny=5.2-1.05*Math.sin(g*PI);m.quad([x,y,z],[nx,ny,z],[nx,ny-.026,z],[x,y-.026,z],'#383536');m.ellipsoid(x,y-.12,z,.055,.093,.055,i%5===0?'#FF9A42':'#FFE7AD',1,8,4);}}
    return m;}
  function ringBody(m,rings,col,segments=14){for(let j=0;j<rings.length-1;j++){const [y,a,b]=rings[j], [ny,na,nb]=rings[j+1];for(let i=0;i<segments;i++){const t=i*TAU/segments,u=(i+1)*TAU/segments;m.quad([a*Math.cos(t),y,b*Math.sin(t)],[na*Math.cos(t),ny,nb*Math.sin(t)],[na*Math.cos(u),ny,nb*Math.sin(u)],[a*Math.cos(u),y,b*Math.sin(u)],col);}}}
  // Original character silhouettes: adult proportions, collared clothes, kurta / dupatta, sandals and facial details.
  function anatomicalHead(body,skin){
    const asset=root.IndoreRender?.humanHead||root.IndoreHumanHead;
    if(!asset?.positions||!asset?.normals||!asset?.indices)return false;
    const c=hex(skin),p=asset.positions,n=asset.normals;
    for(const k of asset.indices){const i=k*3,x=p[i],y=p[i+1],z=p[i+2];
      // Natural tonal variation around lips, nose, jaw and eyelids; no oversized cartoon eyes.
      const lip=Math.abs(x)<.047&&y>1.596&&y<1.623&&z<-.105,cheek=Math.abs(x)>.055&&y>1.635&&y<1.70&&z<-.055;
      const shade=.96+.035*Math.sin(x*43+y*17)+.027*Math.cos(z*62),rgb=lip?[c[0]*.72,c[1]*.51,c[2]*.53]:cheek?[c[0]*1.025,c[1]*.96,c[2]*.94]:c.map(v=>v*shade);
      body.data.push(x,y,z,n[i],n[i+1],n[i+2],...rgb,0);
    }
    return true;
  }
  function humanParts(shirt,skin,style='shirt',pants='#354650',bag=false,lod=false,skinIndex=null){const body=new Mesh(lod),arm=new Mesh(lod),leg=new Mesh(lod),woman=style==='dupatta'||style==='broom';
    ringBody(body,[[.78,.19,.115],[.95,.205,.14],[1.13,.19,.125],[1.33,.243,.148],[1.43,.20,.12],[1.48,.10,.085]],shirt,16);
    const clothEnd=body.data.length;
    body.ellipsoid(0,.78,0,.195,.115,.132,pants,0,14,7);body.cylinder(0,1.45,0,.072,.135,skin,12,.076);
    const faceStart=body.data.length,anatomical=!lod&&anatomicalHead(body,skin),faceEnd=body.data.length,photos=skinIndex!=null&&root.IndoreRender?.photoPeople;
    if(photos&&anatomical)body.photoRanges=[{start:0,end:clothEnd,kind:'cloth',tile:skinIndex},{start:faceStart,end:faceEnd,kind:'face',tile:skinIndex}];
    if(anatomical){
      // Hair lies on the calibrated skull instead of a second spherical face.
      body.ellipsoid(0,1.818,.018,.132,.050,.113,'#292726',0,19,10);
      body.ellipsoid(0,1.755,.087,.119,.091,.062,'#292726',0,18,10);
      for(const x of [-.117,.117])body.ellipsoid(x,1.756,.004,.018,.060,.062,'#292726',0,12,7);
      if(!photos)for(const x of [-.049,.049]){body.ellipsoid(x,1.682,-.112,.019,.009,.013,'#E6DAD0',0,12,7);body.ellipsoid(x,1.682,-.125,.008,.009,.004,'#382D25',0,10,6);body.ellipsoid(x,1.708,-.121,.024,.006,.008,'#382E27',0,10,6);}
    }else{
      body.ellipsoid(0,1.68,-.018,.133,.184,.126,skin,0,22,13);body.ellipsoid(0,1.59,-.015,.107,.095,.105,skin,0,16,8);
      body.ellipsoid(0,1.788,.009,.139,.100,.129,'#292726',0,20,10);body.ellipsoid(0,1.71,.086,.129,.13,.072,'#292726',0,16,8);
      for(const x of [-.13,.13])body.ellipsoid(x,1.677,.005,.029,.045,.028,skin,0,10,7);
      for(const x of [-.049,.049]){body.ellipsoid(x,1.695,-.134,.025,.013,.009,'#F0DED0',0,10,6);body.ellipsoid(x,1.692,-.144,.010,.011,.004,'#382D25',0,8,5);body.box(x,1.726,-.137,.047,.011,.006,'#382E27');}
      body.ellipsoid(0,1.657,-.145,.025,.040,.026,skin,0,12,7);body.box(0,1.607,-.129,.055,.010,.010,'#874D3C');
    }
    if(woman){body.ellipsoid(0,1.655,.137,.08,.09,.077,'#262525',0,14,8);body.ellipsoid(0,1.725,-.139,.008,.008,.003,'#AB3532',0,8,4);body.box(-.10,.96,-.14,.18,.43,.045,'#C8672E');body.box(.035,1.36,-.15,.28,.07,.045,'#E6BE7A');}
    if((!photos||!anatomical)&&(style==='moustache'||style==='kurta'||style==='apron')){for(const x of [-.025,.025])body.ellipsoid(x,1.628,-.145,.035,.012,.010,'#44312B',0,9,5);}
    if(style==='police'){
      body.ellipsoid(0,1.805,.008,.145,.061,.143,'#88744e',0,20,8);
      body.ellipsoid(0,1.774,-.108,.137,.019,.092,'#3f372a',0,16,5);
      body.box(0,1.771,-.12,.045,.033,.018,'#d9c58c');
      body.box(0,.845,0,.40,.066,.26,'#473b2c');
      body.box(0,.845,-.139,.065,.042,.025,'#c2aa70');
      for(const x of [-.13,.13]){body.box(x,1.415,-.065,.09,.028,.12,'#776746');body.box(x,1.20,-.143,.083,.082,.018,'#a79365');}
      body.box(.13,1.285,-.15,.061,.023,.014,'#cfc6aa');
      body.box(-.17,.95,-.14,.059,.12,.041,'#333e3f');
    }
    if(style==='cap'){body.ellipsoid(0,1.80,.001,.148,.075,.14,'#34483B',0,20,9);body.ellipsoid(0,1.775,-.115,.145,.017,.095,'#34483B',0,16,5);}
    if(style==='kurta'){ringBody(body,[[.55,.22,.14],[.78,.205,.14],[1.00,.198,.13]],shirt,14);body.box(0,1.01,-.14,.028,.40,.016,'#DDD3AA');}
    else{body.quad([-.08,1.475,-.095],[-.16,1.405,-.137],[-.053,1.33,-.15],[0,1.405,-.145],'#DDCBB0');body.quad([.08,1.475,-.095],[0,1.405,-.145],[.053,1.33,-.15],[.16,1.405,-.137],'#DDCBB0');body.box(0,.93,-.14,.029,.38,.018,shirt);for(let i=0;i<3;i++)body.ellipsoid(0,1.09+i*.105,-.157,.013,.013,.007,'#DFD4BE',0,7,4);}
    if(!lod&&['shirt','moustache','camera','bag'].includes(style)){
      const accent=hex(shirt).map(v=>Math.round(Math.min(1,v*.74+.05)*255).toString(16).padStart(2,'0')).join('');
      const dark='#'+accent;
      for(let j=0;j<5;j++){const y=.90+j*.081;body.box(-.10,y,-.128,.075,.010,.015,dark);body.box(.105,y,-.128,.076,.010,.015,dark);}
      body.box(-.102,1.14,-.145,.092,.011,.021,dark);body.box(-.102,1.087,-.142,.010,.064,.019,dark);
    }
    if(style==='apron'){body.box(0,.65,-.145,.32,.64,.043,'#DFC69F');body.box(0,.78,-.174,.22,.14,.021,'#A2835D');for(const x of [-.09,.09])body.box(x,1.28,-.144,.030,.17,.018,'#DFC69F');}
    if(bag){body.ellipsoid(0,1.14,.166,.20,.235,.095,'#514639',0,18,10);body.box(0,1.10,.25,.26,.12,.045,'#73583B');body.box(0,1.15,.277,.20,.018,.012,'#D8B478');for(const x of [-.155,.155])body.box(x,.98,-.137,.030,.40,.027,'#594A3A');}
    if(style==='camera')body.box(.10,1.11,-.20,.19,.115,.10,'#292D30');if(style==='broom'&&lod){body.box(.32,.07,.03,.038,1.24,.035,'#8B623E');body.box(.32,.035,.03,.26,.21,.095,'#C9A058');}
    arm.ellipsoid(0,-.10,0,.087,.16,.083,shirt,0,16,8);if(photos&&!lod)arm.photoRanges=[{start:0,end:arm.data.length,kind:'sleeve',tile:skinIndex}];arm.ellipsoid(0,-.30,0,.058,.195,.058,skin,0,16,8);arm.ellipsoid(0,-.495,-.008,.057,.074,.042,skin,0,14,8);arm.ellipsoid(.036,-.47,-.02,.023,.038,.023,skin,0,10,6);
    leg.ellipsoid(0,-.22,0,.093,.28,.094,pants,0,16,8);leg.ellipsoid(0,-.52,0,.075,.25,.077,pants,0,16,8);if(photos&&!lod)leg.photoRanges=[{start:0,end:leg.data.length,kind:'pants',tile:skinIndex}];leg.ellipsoid(0,-.736,-.044,.084,.076,.156,style==='kurta'||style==='apron'?'#6C4F35':'#E0D9C9',0,14,8);leg.box(0,-.807,-.04,.154,.035,.27,'#464640');
    if(photos&&!lod){const width=[1.08,1.09,.91,1.10,1.12,.92,.93,.98,1.04,.92,.96,.96,1.02,1.1,.96,.92][skinIndex%16];for(let i=0;i<clothEnd;i+=10)body.data[i]*=width;}
    return {body,arm,leg};
  }
  function appendModel(m,part,x,y,z){for(let i=0;i<part.data.length;i+=10)m.data.push(part.data[i]+x,part.data[i+1]+y,part.data[i+2]+z,...part.data.slice(i+3,i+10));}
  function namedPersonParts(p,lod=false){const style=p.id==='bhiya'||p.id==='chai'?'kurta':p.id==='rinku'?'dupatta':p.style;return humanParts(p.shirt,p.skin,style,p.style==='police'?'#a18e65':p.id==='chai'?'#D7C4A1':'#3C4A4E',p.style==='bag',lod,p.skinIndex??null);}
  function namedPersonMesh(p,lod=false){const m=new Mesh(),parts=namedPersonParts(p,lod);appendModel(m,parts.body,0,0,0);for(const side of [-1,1]){appendModel(m,parts.arm,side*.235,1.37,0);appendModel(m,parts.leg,side*.105,.84,0);}return m;}
  const roleFor=id=>({bhiya:'wave',jeeravan:'serve',shortcut:'chat',kalesh:'chat',sarafaseth:'serve',rapper:'chat',rinku:'phone',safai:'sweep',malik:'repair',vansh:'phone',deliverybhai:'serve',chai:'pour',gair:'wave'})[id]||'chat';
  function personGesture(role,time,talking=false){
    const t=time*2.2,activity=Math.sin(t),slow=Math.sin(t*.43),idle=.035*Math.sin(t*.75);
    if(talking)return {left:.12+activity*.12,right:.82+activity*.22,leftRoll:.08,rightRoll:-.19,body:idle,prop:null};
    if(role==='serve')return {left:.77+slow*.11,right:.95+activity*.20,leftRoll:.18,rightRoll:-.17,body:.03,prop:'plate'};
    if(role==='pour')return {left:.62,right:1.0+activity*.25,leftRoll:.08,rightRoll:-.16,body:.04,prop:'cup'};
    if(role==='phone')return {left:.04,right:1.05+slow*.09,leftRoll:.04,rightRoll:-.05,body:.018,prop:'phone'};
    if(role==='sweep')return {left:.21,right:.57+slow*.38,leftRoll:.06,rightRoll:-.3+activity*.13,body:.025,prop:'broom'};
    if(role==='repair')return {left:.35,right:.45+Math.sin(t*1.8)*.31,leftRoll:.1,rightRoll:-.16,body:.05,prop:'spanner'};
    if(role==='wave'&&Math.sin(time*.55)>.6)return {left:.08,right:1.55+activity*.30,leftRoll:.04,rightRoll:-.32,body:.015,prop:null};
    return {left:.08+idle,right:.10+slow*.16,leftRoll:.08,rightRoll:-.08,body:idle,prop:null};
  }
  function streetLifeActors(){
    const actors=[];
    for(const [index,c] of [...marketCarts,...nightCarts].entries()){
      if(index%2===1)continue;const nightOnly=index>=marketCarts.length;
      const options=[[0,-2],[0,1.55],[0,2],[-2.4,0],[2.4,0],[-2,1.5],[2,1.5]];
      const pos=options.map(([lx,lz])=>({x:c.x+Math.cos(c.yaw)*lx+Math.sin(c.yaw)*lz,z:c.z-Math.sin(c.yaw)*lx+Math.cos(c.yaw)*lz})).find(p=>clearAt(p.x,p.z,.44)&&(!nightOnly||!nightObstacles.some(b=>circleBox(p.x,p.z,.44,b)))&&(nightOnly||roadDistance(p.x,p.z)>.3)&&characters.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>1.3));
      if(pos)actors.push({...pos,index,nightOnly,role:index%3===0?'pour':'serve',yaw:Math.atan2(pos.x-c.x,pos.z-c.z),phase:index*.83});
    }
    const groups=[[-5.4,-61.2],[5.4,-61.2],[-6.2,-55.7],[6.2,-55.7],[-36.1,-66.0],[81.2,-8.3],[87.8,-12],[83.0,-2.8],[87.8,-6.5],[74.6,15.9],[74.9,24.3],[-77.5,27.7],[89.8,78.2],[91.3,83.6],[64.5,68.0],[-64.5,49.2],[-74.5,-32.7],[65.2,-38.2]];
    for(const [x,z] of groups)for(let j=0;j<3;j++){
      const pos={x:x+Math.cos(j*TAU/3)*1.0,z:z+Math.sin(j*TAU/3)*.9};
      if(!clearAt(pos.x,pos.z,.43)||roadDistance(pos.x,pos.z)<.45||actors.some(q=>Math.hypot(q.x-pos.x,q.z-pos.z)<1.0)||characters.some(q=>Math.hypot(q.x-pos.x,q.z-pos.z)<1.3))continue;
      actors.push({...pos,index:actors.length+30,nightOnly:false,role:j===0?'phone':'chat',yaw:j*TAU/3+PI,phase:j*.92+actors.length});
    }
    // Former decorative Sarafa silhouettes are now real reactive NPCs at night.
    for(let i=0;i<11;i++){
      const side=i%2?-1:1,x=-34+side*(2.02+.26*Math.sin(i*2.4)),z=-82+(i%6)*3.2+.43*Math.sin(i*3.4);
      if(!clearAt(x,z,.43)||nightObstacles.some(b=>circleBox(x,z,.43,b))||actors.some(q=>Math.hypot(x-q.x,z-q.z)<.78))continue;
      const index=actors.length+115;actors.push({x,z,index,nightOnly:true,role:i%3===0?'phone':'chat',yaw:-side*PI/2,phase:i*.65,skinIndex:index%characters.length});
    }
    // Shoppers/vendor customers stand in small clusters next to market stalls.
    for(const shop of pohaShops){
      for(const offset of [-.65,.65]){
        const distance=shop.depth/2+.55;
        const pos={x:shop.x+Math.sin(shop.yaw)*distance+Math.cos(shop.yaw)*offset,z:shop.z+Math.cos(shop.yaw)*distance-Math.sin(shop.yaw)*offset};
        if(!clearAt(pos.x,pos.z,.36)||actors.some(q=>Math.hypot(q.x-pos.x,q.z-pos.z)<.85))continue;
        const index=actors.length+70;
        actors.push({...pos,index,nightOnly:false,role:offset<0?'chat':'phone',yaw:shop.yaw+PI,phase:index*.77,skinIndex:index%characters.length});
      }
    }
    return actors;
  }
  function isDefeated(p){return p.reaction?.kind==='defeated';}
  function canCollideWithPerson(p){return !isDefeated(p)&&!(p.reaction?.kind==='impact'&&p.reaction.fall&&p.reaction.time>=.16);}
  function visiblePerson(p){return !isDefeated(p)||p.reaction.time<3.1;}
  function clearPersonPath(x,z,tx,tz,extra=[],r=.43){
    const n=Math.max(2,Math.ceil(Math.hypot(tx-x,tz-z)/.35));
    for(let i=1;i<=n;i++){const t=i/n,xx=lerp(x,tx,t),zz=lerp(z,tz,t);if(!clearAt(xx,zz,r)||extra.some(b=>circleBox(xx,zz,r,b)))return false;}
    return true;
  }
  // A contact overrides an existing horn/yield gesture. A fallen NPC is not a
  // permanent invisible barrier; the first impact still produces a speed loss.
  function pedestrianHit(p,speed,nx,nz,extra=[],vehicle='car'){
    if(isDefeated(p)||p.reaction?.kind==='impact'||speed<.55)return false;
    const pose=pedestrianReactionPose(p),fall=speed>(vehicle==='scooter'?1.25:3.0),reach=fall?.85:.52;
    let tx=pose.x+nx*reach,tz=pose.z+nz*reach;
    if(!clearPersonPath(pose.x,pose.z,tx,tz,extra)){tx=pose.x;tz=pose.z;}
    p.reaction={kind:'impact',time:0,duration:fall?2.8:1.15,fromDx:pose.x-p.x,fromDz:pose.z-p.z,dx:tx-p.x,dz:tz-p.z,fall,roll:nx<0?-1:1,face:p.yaw||0,horn:false};p.speed=0;return true;
  }
  function pedestrianYield(p,vehicle,horn=false,others=[],extra=[]){
    if(vehicle.vehicle==='walk'||isDefeated(p)||p.reaction?.kind==='impact')return false;
    const pose=pedestrianReactionPose(p),heading=(vehicle.yaw||0)+((vehicle.speed||0)<-.5?PI:0);
    const fx=Math.sin(heading),fz=-Math.cos(heading),rx=Math.cos(heading),rz=Math.sin(heading);
    const dx=pose.x-vehicle.x,dz=pose.z-vehicle.z,dist=Math.hypot(dx,dz),forward=dx*fx+dz*fz,right=dx*rx+dz*rz;
    const range=horn?13:clamp(5.2+Math.abs(vehicle.speed||0)*.72,5.2,11.8),side=right>=0?1:-1,face=Math.atan2(pose.x-vehicle.x,pose.z-vehicle.z),clearance=vehicle.vehicle==='scooter'?1.45:2.05;
    if(dist>range||(!horn&&Math.abs(vehicle.speed||0)<.6))return false;
    // A person already outside the marked loop must never be sent across it
    // just because the scooter's tangent changes at a corner. Away from the
    // loop, keep the ordinary moving-vehicle corridor protection.
    const onPohaRoute=vehicle.vehicle==='scooter'&&inPoha(vehicle)&&inPoha(pose)&&pohaLaneDistance(vehicle)<.85;
    const safePoha=onPohaRoute&&pohaLaneDistance(pose)>1.16;
    const inLane=!safePoha&&forward>-.85&&Math.abs(right)<clearance+.18;
    if(p.reaction?.kind==='yield'){
      // Do not restart a successful step on every simulation tick. Maintain it
      // until the rider has actually cleared the base position.
      const q=p.reaction,tx=p.x+q.dx,tz=p.z+q.dz,sideOfTarget=Math.abs((tx-vehicle.x)*rx+(tz-vehicle.z)*rz);
      if(sideOfTarget>=clearance||q.time<q.duration*.22){if(horn){q.horn=true;q.face=face;}return horn;}
    }
    if(!inLane){
      if(horn&&dist<8.5&&!p.reaction){p.reaction={kind:'alert',time:0,duration:1.35,dx:0,dz:0,fall:false,roll:side,face,horn:true};p.speed=0;return true;}
      return false;
    }
    // Search both sidewalks and diagonal pockets, reserving the destination
    // against other NPCs' current positions and intended yield destinations.
    const nearby=others.filter(o=>o!==p&&!isDefeated(o)&&Math.hypot(o.x-p.x,o.z-p.z)<7);
    let best=null,bestCost=Infinity;
    for(const sign of [side,-side])for(const distance of [clearance+.23,clearance+.68,clearance+1.12,clearance+1.65])for(const along of [0,.65,-.65,1.3,-1.3]){
      const lateral=sign*distance,tx=vehicle.x+rx*lateral+fx*(forward+along),tz=vehicle.z+rz*lateral+fz*(forward+along),length=Math.hypot(tx-pose.x,tz-pose.z);
      if(length>4.1||forward+along<.10||length<.20||sign!==side&&Math.abs(right)>.45)continue;
      if(onPohaRoute&&pohaLaneDistance({x:tx,z:tz})<1.20)continue;
      const cost=length+(sign===side?0:.45)+Math.abs(along)*.25;
      if(cost>=bestCost||!clearPersonPath(pose.x,pose.z,tx,tz,extra))continue;
      if(nearby.some(o=>{const q=pedestrianReactionPose(o),a=o.reaction;return Math.hypot(tx-q.x,tz-q.z)<.72||a?.kind==='yield'&&Math.hypot(tx-o.x-a.dx,tz-o.z-a.dz)<.72;}))continue;
      best={tx,tz,sign};bestCost=cost;
    }
    if(best){
      p.reaction={kind:'yield',time:0,duration:horn?3.6:3.0,fromDx:pose.x-p.x,fromDz:pose.z-p.z,dx:best.tx-p.x,dz:best.tz-p.z,fall:false,roll:best.sign,face,horn};p.speed=0;return true;
    }
    // A blocked shopper reacts but retries escape on the next proximity scan.
    if(horn&&!p.reaction){p.reaction={kind:'alert',time:0,duration:1.35,dx:0,dz:0,fall:false,roll:side,face,horn:true};p.speed=0;return true;}
    return false;
  }
  function civilianAlarm(p,player,kind='wary',others=[],extra=[]){
    if(p.police||isDefeated(p)||p.reaction?.kind==='impact'||p.reaction?.kind==='defeated')return false;
    const pose=pedestrianReactionPose(p),dist=Math.hypot(pose.x-player.x,pose.z-player.z);
    if(dist>(kind==='panic'?14:7)||dist<.1||p.reaction?.kind==='panic'||kind==='wary'&&p.reaction)return false;
    const heading=Math.atan2(pose.x-player.x,pose.z-player.z),reach=kind==='panic'?2.65:.65;
    let target=null;
    for(const turn of [0,.55,-.55,1.10,-1.10]){
      const dx=Math.sin(heading+turn)*reach,dz=Math.cos(heading+turn)*reach,x=pose.x+dx,z=pose.z+dz;
      if(Math.hypot(x-player.x,z-player.z)<dist+.2||!clearPersonPath(pose.x,pose.z,x,z,extra)||others.some(q=>q!==p&&!isDefeated(q)&&Math.hypot(x-pedestrianReactionPose(q).x,z-pedestrianReactionPose(q).z)<.75))continue;
      if(inPoha(pose)&&pohaLaneDistance({x,z})<1.2)continue;
      target={x,z};break;
    }
    p.reaction={kind,time:0,duration:kind==='panic'?4.8:2.4,fromDx:pose.x-p.x,fromDz:pose.z-p.z,dx:target?target.x-p.x:pose.x-p.x,dz:target?target.z-p.z:pose.z-p.z,fall:false,roll:kind==='panic'?.65:.32,face:Math.atan2(pose.x-player.x,pose.z-player.z),horn:false};p.speed=0;return true;
  }
  function policeHeatStep(state,dt){
    // Abstract time-limited arcade encounter: no real-world pursuit mechanics.
    state.remaining=Math.max(0,state.remaining-dt);if(state.remaining===0){state.level=0;state.contact=0;}
    return state;
  }
  function patrolApproach(p,target,dt,extra=[]){
    const dist=Math.hypot(target.x-p.x,target.z-p.z);
    if(dist<.65){p.speed=0;return false;}
    const angle=Math.atan2(target.x-p.x,p.z-target.z),step=Math.min(dist,dt*2.9);
    // Same local obstacle clearance as regular walkers; no teleportation.
    for(const offset of [0,.65,-.65,1.25,-1.25]){
      const yaw=angle+offset,x=p.x+Math.sin(yaw)*step,z=p.z-Math.cos(yaw)*step;
      if(clearPersonPath(p.x,p.z,x,z,extra,.37)){
        p.x=x;p.z=z;p.yaw+=differenceAngle(yaw,p.yaw)*(1-Math.exp(-dt*9));p.speed=step/Math.max(dt,.001);p.phase+=step;return true;
      }
    }
    p.speed=0;return false;
  }
  function pedestrianReactionPose(p){
    const a=p.reaction;if(!a)return {x:p.x,z:p.z,roll:0,y:0};
    const t=a.time,duration=a.duration,entry=clamp(t/(a.kind==='defeated'?.42:duration*(a.kind==='yield'||a.kind==='panic'?.20:.25)),0,1),easeIn=entry*entry*(3-2*entry);
    const hold=a.kind==='defeated'?1:clamp((duration-t)/(duration*.32),0,1),easeOut=hold*hold*(3-2*hold),ease=easeIn*easeOut;
    const dx=lerp(a.fromDx||0,a.dx||0,easeIn)*easeOut,dz=lerp(a.fromDz||0,a.dz||0,easeIn)*easeOut;
    return {x:p.x+dx,z:p.z+dz,roll:a.fall?a.roll*1.48*ease:a.kind==='yield'?a.roll*.08*ease:a.kind==='panic'?a.roll*.32*ease:a.roll*.24*ease,y:a.fall?.045*ease:0};
  }
  function advancePedestrianReaction(p,dt,vehicle){
    const a=p.reaction;if(!a)return;
    const distance=Math.hypot(p.x-vehicle.x,p.z-vehicle.z);
    if(a.kind==='defeated'){
      a.time+=dt;
      // A game-only defeated character is gone from the scene and is restored
      // when the player leaves the neighborhood, never standing up in front of them.
      if(a.time>=a.duration&&distance>15)delete p.reaction;
      return;
    }
    const occupied=vehicle.vehicle!=='walk'&&!!bodyContact({...p,vehicle:'walk'},vehicle);
    const vehiclePassing=vehicle.vehicle!=='walk'&&(vehicle.crowdHolding||Math.abs(vehicle.speed||0)>.65||occupied);
    if((a.kind==='yield'||a.kind==='impact'&&a.fall)&&vehiclePassing&&distance<(a.kind==='yield'?7.0:3.2)&&a.time>=a.duration*.48){
      a.time=Math.min(a.time+dt,a.duration*.58);return;
    }
    a.time+=dt;if(a.time>=a.duration)delete p.reaction;
  }
  function pedestrianStep(p,dt,time,player,traffic,people=[]){
    if(p.reaction){p.speed=0;return;}
    const clock=(time+p.index*2.71)%31,calendarPause=!p.police&&clock>26&&clock<28,nearPlayer=Math.hypot(player.x-p.x,player.z-p.z)<1.25;
    const probe=pathPose(p.path,p.distance+.65),approachesVehicle=player.vehicle!=='walk'&&!!bodyContact({...probe,vehicle:'walk'},player);
    // Check only the person genuinely ahead on the same directed route. A
    // nearby opposite-direction lane is NOT a queue or invisible wall.
    const following=people.some(q=>{if(q===p||isDefeated(q)||q.path!==p.path)return false;const ahead=((q.distance-p.distance)%p.path.total+p.path.total)%p.path.total;return ahead>0&&ahead<.92&&Math.hypot(probe.x-pedestrianReactionPose(q).x,probe.z-pedestrianReactionPose(q).z)<.92;});
    const blocked=nearPlayer||approachesVehicle||Math.hypot(probe.x-player.x,probe.z-player.z)<1.0||traffic.some(t=>bodyContact({...probe,vehicle:'walk'},t))||following;
    const target=blocked||calendarPause?0:p.pace;
    p.speed=approach(p.speed||0,target,dt*2.6);p.activity=blocked?'yield':calendarPause?'phone':'walk';
    const distance=p.distance+p.speed*dt,next=pathPose(p.path,distance);
    if(!blocked&&clearAt(next.x,next.z,.3)){p.distance=distance;const yaw=p.yaw+differenceAngle(next.yaw,p.yaw)*(1-Math.exp(-dt*9));Object.assign(p,next,{yaw});p.phase+=p.speed*dt;}
    else p.speed=0;
    return p;
  }
  function differenceAngle(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
  function personMesh(shirt='#ca624a',skin='#b98664'){return namedPersonMesh({shirt,skin,style:'shirt'});}
  function wheel(m,x,z,r=.40){
    const w=.28,cy=r;
    for(let i=0;i<16;i++){const a=i/16*TAU,b=(i+1)/16*TAU;
      const l=[x-w/2,cy+Math.cos(a)*r,z+Math.sin(a)*r],n=[x-w/2,cy+Math.cos(b)*r,z+Math.sin(b)*r],q=[x+w/2,n[1],n[2]],p=[x+w/2,l[1],l[2]];
      m.quad(l,n,q,p,'#252b31');m.tri([x-w/2,cy,z],n,l,'#39444a');m.tri([x+w/2,cy,z],p,q,'#39444a');
      const rr=r*.58;const a1=[x+w/2+.01,cy+Math.cos(a)*rr,z+Math.sin(a)*rr],a2=[x+w/2+.01,cy+Math.cos(b)*rr,z+Math.sin(b)*rr];m.tri([x+w/2+.01,cy,z],a1,a2,'#a6b1ad');
      m.tri([x-w/2-.01,cy,z],[x-w/2-.01,a2[1],a2[2]],[x-w/2-.01,a1[1],a1[2]],'#a6b1ad');
    }
  }
  function parkedBicycle(){
    const m=new Mesh(true),frame='#356b68';
    const rod=(a,b,r,col)=>{const dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dy,dz)||1,ny=-dz/l*r,nz=dy/l*r;m.quad([a[0],a[1]+ny,a[2]+nz],[b[0],b[1]+ny,b[2]+nz],[b[0],b[1]-ny,b[2]-nz],[a[0],a[1]-ny,a[2]-nz],col);m.quad([a[0]-r,a[1],a[2]],[b[0]-r,b[1],b[2]],[b[0]+r,b[1],b[2]],[a[0]+r,a[1],a[2]],col);};
    for(const z of [-.64,.64]){
      for(let i=0;i<18;i++){const a=i*TAU/18,b=(i+1)*TAU/18,q=(t,r)=>[0,.36+Math.cos(t)*r,z+Math.sin(t)*r];m.quad(q(a,.35),q(b,.35),q(b,.302),q(a,.302),'#303334');if(i%3===0)rod([0,.36,z],q(a,.31),.006,'#b3b1a2');}
      m.ellipsoid(0,.36,z,.035,.035,.035,'#a6a39a',0,6,3);
    }
    const rear=[0,.36,.64],pedal=[0,.40,.08],seat=[0,.92,.23],head=[0,1.0,-.43],front=[0,.36,-.64];
    for(const [a,b] of [[rear,pedal],[rear,seat],[seat,pedal],[seat,head],[pedal,head],[head,front]])rod(a,b,.022,frame);
    rod(head,[0,1.12,-.53],.018,'#a4aaa5');m.box(0,1.10,-.53,.48,.045,.07,'#7e8481');m.box(0,.92,.23,.19,.07,.28,'#373a38');m.box(0,.37,.08,.22,.04,.09,'#696b66');
    return m;
  }
  function vehicleMesh(type,col='#c95648'){
    const m=new Mesh();
    if(type==='bus'||type==='waste'){
      const bus=type==='bus',length=bus?5.5:4.5,width=2.0;for(const x of [-1.01,1.01])for(const z of [-length*.33,length*.32])wheel(m,x,z,.46);
      m.box(0,.46,0,width,.75,length,bus?'#b8bbae':'#436e53');m.box(0,1.2,0,width-.05,bus?1.22:1.45,length-.18,bus?'#d9e0d4':'#79a785');
      m.box(0,bus?2.42:2.65,0,width+.04,.16,length-.02,'#52695d');m.box(0,1.5,-length/2+.02,1.78,.76,.08,'#608496');for(const x of [-.92,.92]){m.box(x,.92,0,.07,.16,length-.25,bus?'#c66643':'#d5dbad');for(let z=-length*.37;z<length*.37;z+=.95)m.box(x,1.66,z,.06,.64,.76,bus?'#507484':'#7e947e');m.box(x,.56,-length/2-.04,.28,.22,.07,'#ffe9be',1);m.box(x,.55,length/2+.04,.26,.19,.07,'#b7493d',.4);}
      m.box(0,.44,-length/2-.06,.65,.16,.05,'#ecded5');m.box(0,.42,length/2+.05,1.72,.15,.09,'#414541');return m;
    }
    if(type==='scooter'){wheel(m,0,-.87,.38);wheel(m,0,.80,.38);m.box(0,.47,.04,.66,.30,1.18,col);m.box(0,.75,.43,.50,.32,.83,'#26393d');m.box(0,.58,-.67,.58,.85,.41,col);m.box(0,1.46,-.74,1,.10,.12,'#344a4c');m.box(0,1.21,-.91,.36,.20,.08,'#ffe0a0',1);return m;}
    if(type==='auto'){wheel(m,-.65,.65,.42);wheel(m,.85,.65,.42);wheel(m,.12,-.88,.38);m.box(0,.45,.03,1.75,.58,2.65,'#297B4C');m.box(0,1.0,.4,1.68,.83,1.7,'#EFC342');m.box(0,1.83,.15,1.85,.23,2.35,'#3b4242');m.box(0,1.08,-.95,1.45,.68,.08,'#648a98');for(const x of [-.72,.72])m.box(x,1.02,-.25,.07,.83,1.45,'#e5b64c');m.box(0,.62,-1.37,.36,.20,.1,'#ffe2a2',1);return m;}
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
  // Original Indian street-car silhouettes, with separate paint, glass, trim,
  // illuminated lamps and articulated wheels. No imported meshes or textures.
  function softenVehiclePaint(mesh){
    const groups=new Map(),data=mesh.data;
    for(let i=0;i<data.length;i+=10){const key=[data[i],data[i+1],data[i+2]].map(n=>Math.round(n*10000)).join(':');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);}
    const normals=data.slice();
    for(const group of groups.values())for(const i of group){let x=0,y=0,z=0;for(const j of group){const dot=normals[i+3]*normals[j+3]+normals[i+4]*normals[j+4]+normals[i+5]*normals[j+5];if(dot>.36){x+=normals[j+3];y+=normals[j+4];z+=normals[j+5];}}const n=Math.hypot(x,y,z)||1;data[i+3]=x/n;data[i+4]=y/n;data[i+5]=z/n;}
  }
  const carSkinColors=['#8F302B','#D5A63C','#24666C','#324C77','#E3E2DB','#403D46'];
  const carSkinAccents=['#241F25','#22282B','#D8C8A0','#BAC7D6','#303D44','#AD3032'];
  function streetVehicle(type,col='#C6CBD1',variant=0,skin=0){
    const paint=new Mesh(),glass=new Mesh(),trim=new Mesh(),head=new Mesh(),brake=new Mesh(),indicatorLeft=new Mesh(),indicatorRight=new Mesh();
    paint.material='paint';glass.material='glass';trim.material='trim';head.material=brake.material=indicatorLeft.material=indicatorRight.material='lamp';
    const wheels=[];
    const wheelAt=(x,z,r=.40,steer=false)=>wheels.push({x,y:r,z,r,steer});
    const plate=(z,y=.58,w=.64)=>{
      trim.box(0,y,z,w,.19,.045,'#F8EDE0');const glyphs={'M':['101','111','111','101','101'],'P':['110','101','110','100','100'],'0':['111','101','101','101','111'],'9':['111','101','111','001','111']};
      const letters='MP09',unit=w/23,face=z<0?-1:1;
      for(let i=0;i<letters.length;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++)if(glyphs[letters[i]][j][k]==='1'){
        const x=(i*4+k-7.5)*unit*face,yy=y+.16-j*unit;trim.quad([x,yy,z+face*.024],[x+unit*.73*face,yy,z+face*.024],[x+unit*.73*face,yy-unit*.76,z+face*.024],[x,yy-unit*.76,z+face*.024],'#292D32');
      }
    };
    if(type==='scooter'){
      wheelAt(0,-.87,.34,true);wheelAt(0,.81,.34);paint.ellipsoid(0,.65,.13,.32,.27,.72,col,0,16,7);
      paint.ellipsoid(0,.94,-.57,.33,.48,.28,col,0,14,8);trim.ellipsoid(0,.94,.34,.28,.10,.48,'#34373A',0,14,5);
      trim.box(0,.43,-.12,.63,.11,.64,'#3B4145');paint.ellipsoid(0,1.36,-.74,.37,.17,.16,col,0,14,5);
      trim.box(0,1.43,-.69,.93,.075,.10,'#3C4146');for(const side of [-1,1]){trim.box(side*.34,1.46,-.69,.038,.27,.04,'#828C91');glass.ellipsoid(side*.37,1.72,-.66,.12,.075,.045,'#58788A',0,10,4);}
      head.ellipsoid(0,1.38,-.89,.23,.10,.045,'#FFF1C8',1,12,5);brake.box(0,.82,.84,.38,.09,.045,'#FA3F33',.9);plate(.87,.52,.32);
    }else if(type==='auto'){
      wheelAt(0,-.89,.37,true);wheelAt(-.74,.83,.41);wheelAt(.74,.83,.41);
      paint.ellipsoid(0,.73,-.47,.74,.48,.92,'#187A4B',0,16,7);paint.box(0,.43,.53,1.62,.55,1.65,'#2E8153');
      paint.box(0,.98,.62,1.62,.18,1.62,'#E5C457');paint.box(0,1.76,.23,1.72,.14,2.30,'#E8C451');trim.ellipsoid(0,1.90,.23,.91,.18,1.22,'#323C3D',0,16,6);
      for(const side of [-1,1]){trim.box(side*.76,1.05,-.70,.065,.76,.06,'#46534F');trim.box(side*.77,.98,1.20,.065,.88,.065,'#3C4947');paint.box(side*.77,1.01,.72,.065,.35,.93,'#DAB93D');trim.box(side*.70,.44,.1,.32,.12,.73,'#4A514B');}
      glass.quad([-.67,1.00,-1.04],[.67,1.00,-1.04],[.69,1.76,-.76],[-.69,1.76,-.76],'#6D94A4');
      trim.box(0,1.32,-.90,.042,.75,.055,'#34453F');trim.box(0,1.12,.70,1.38,.18,.54,'#50493B');trim.box(0,1.10,-.22,.70,.12,.48,'#363F3A');
      head.ellipsoid(0,.82,-1.36,.22,.13,.05,'#FFF0BC',1,12,5);for(const side of [-1,1])brake.box(side*.55,.65,1.38,.22,.13,.04,'#FF4A32',1);plate(1.42,.48);
    }else if(type==='bus'||type==='waste'){
      const bus=type==='bus',l=bus?5.5:4.5,r=.46;
      for(const x of [-1.01,1.01]){wheelAt(x,-l*.33,r,true);wheelAt(x,l*.32,r);}
      paint.box(0,.46,0,1.99,.75,l,bus?'#D3E1D2':'#337C58');paint.box(0,1.2,0,1.95,bus?1.22:1.45,l-.18,bus?'#C9D5C9':'#80AA7B');
      trim.box(0,bus?2.42:2.65,0,2.00,.14,l-.04,'#57716D');glass.box(0,1.53,-l/2+.015,1.77,.76,.05,'#567D8B');
      for(const x of [-1,1]){paint.box(x,.96,0,.035,.18,l-.26,bus?'#D37A43':'#EEF1CA');for(let z=-l*.35;z<l*.37;z+=.95)glass.box(x,1.68,z,.045,.62,.76,bus?'#587888':'#91AFA1');head.box(x*.76,.67,-l/2-.03,.34,.16,.065,'#FFF0CB',1);brake.box(x*.76,.65,l/2+.03,.25,.15,.055,'#FD4833',1);}
      trim.box(0,.48,-l/2-.045,1.91,.16,.09,'#434D4C');plate(-l/2-.09,.58);plate(l/2+.05,.58);
    }else{
      const sport=type==='sport',suv=variant===2&&!sport,hatch=variant===0&&!sport,zScale=sport?1.06:1;
      const roofY=sport?1.29:suv?1.74:hatch?1.54:1.49,hoodY=sport?.86:suv?1.12:.94,tailY=sport?.89:suv?1.10:hatch?1.01:.91;
      const radius=sport?.35:suv?.41:.36,wheelZ=[-1.18,1.12],accent=carSkinAccents[skin%6];
      // Narrower road-car proportions, sculpted sill, shoulder, bumper and
      // open elliptical wheel wells. Extra cross sections are foreground-only.
      const baseStations=[[-1.94,.79,.40,.70],[-1.80,.95,.36,hoodY-.12],[-1.43,1.01,.32,hoodY-.01],[-.85,1.04,.32,hoodY+.035],[.24,1.04,.32,hoodY+.045],[.67,1.04,.32,tailY],[1.43,1.015,.33,tailY],[1.79,.95,.35,tailY-.07],[1.94,.80,.42,tailY-.18]];
      function section(z){
        let i=0;while(i<baseStations.length-2&&z>baseStations[i+1][0])i++;
        const a=baseStations[i],b=baseStations[i+1],t=clamp((z-a[0])/(b[0]-a[0]),0,1);
        const w=lerp(a[1],b[1],t),base=lerp(a[2],b[2],t),top=lerp(a[3],b[3],t);
        let bottom=base;for(const wz of wheelZ){const distance=Math.abs(z-wz),r=radius+.065;if(distance<r)bottom=Math.max(bottom,radius+Math.sqrt(r*r-distance*distance)+.008);}
        bottom=Math.min(bottom,top-.055);return [z,w,bottom,top];
      }
      const zs=[...new Set([...baseStations.map(a=>a[0]),...wheelZ.flatMap(z=>[-1,-.78,-.5,0,.5,.78,1].map(q=>z+q*(radius+.065)))])].sort((a,b)=>a-b);
      const stations=zs.map(section),profile=([z,w,bot,top])=>{const mid=Math.min(bot+.075,top-.038),shoulder=Math.max(mid,top-.07);return [[-w*.83,bot,z*zScale],[-w*.995,mid,z*zScale],[-w,shoulder,z*zScale],[-w*.86,top,z*zScale],[0,top+.018,z*zScale],[w*.86,top,z*zScale],[w,shoulder,z*zScale],[w*.995,mid,z*zScale],[w*.83,bot,z*zScale]];};
      const rows=stations.map(profile);for(let j=0;j<rows.length-1;j++)for(let i=0;i<9;i++)paint.quad(rows[j][i],rows[j+1][i],rows[j+1][(i+1)%9],rows[j][(i+1)%9],col);
      for(const [row,rev] of [[rows[0],false],[rows.at(-1),true]])for(let i=1;i<8;i++)paint.tri(row[0],row[rev?i+1:i],row[rev?i:i+1],col);
      // Recessed fender liners emphasize that the tyres are inside the body.
      for(const side of [-1,1])for(const wz of wheelZ)for(let i=0;i<10;i++){
        const a=i*PI/10,b=(i+1)*PI/10,outer=radius+.063,inner=radius+.019;
        const point=(t,r)=>[side*(section(wz+Math.cos(t)*outer)[1]-.012),radius+Math.sin(t)*r,(wz+Math.cos(t)*r)*zScale];
        trim.quad(point(a,inner),point(b,inner),point(b,outer),point(a,outer),'#24282A');
      }
      const lf=[-.83,hoodY+.015,-.92*zScale],rf=[.83,hoodY+.015,-.92*zScale],lt=[-.70,roofY,-.30*zScale],rt=[.70,roofY,-.30*zScale],rearRoof=hatch?.84:suv?.93:sport?.42:.52,rearFoot=hatch?1.60:suv?1.73:1.25;
      const ltr=[-.70,roofY,rearRoof*zScale],rtr=[.70,roofY,rearRoof*zScale],lb=[-.84,tailY+.03,rearFoot*zScale],rb=[.84,tailY+.03,rearFoot*zScale];
      const windowColor='#253744',sideGlass='#334852';
      glass.quad(lf,lt,rt,rf,windowColor);glass.quad(ltr,lb,rb,rtr,windowColor);glass.quad(lf,lb,ltr,lt,sideGlass);glass.quad(rf,rt,rtr,rb,sideGlass);
      // Thin trim runs ALONG the glass, never standing above the bonnet.
      const strip=(a,b,axis,width=.038)=>{const shift=(v,f)=>v.map((n,i)=>n+axis[i]*f);trim.quad(shift(a,-width),shift(a,width),shift(b,width),shift(b,-width),'#253239');};
      for(const [a,b,side] of [[lf,lt,-1],[rf,rt,1],[lb,ltr,-1],[rb,rtr,1]])strip(a.map((n,i)=>n+(i===0?side*.014:0)),b.map((n,i)=>n+(i===0?side*.014:0)),[1,0,0],.045);
      for(const [a,b] of [[lf,rf],[lb,rb],[lt,rt],[ltr,rtr]])strip(a,b,[0,.55,.83],.025);
      for(const [f,b,ft,bt,side] of [[lf,lb,lt,ltr,-1],[rf,rb,rt,rtr,1]]){const q=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));const bottom=q(f,b,.48),top=q(ft,bt,.52);bottom[0]+=side*.014;top[0]+=side*.014;strip(bottom,top,[0,0,1],.045);strip(f,b,[0,1,0],.025);}
      // Wiper blades lie on the windshield instead of rising from the body.
      for(const side of [-1,1]){const x=side*.36;strip([x,hoodY+.06,-.86*zScale],[x+.28,hoodY+.19,-.70*zScale],[0,.2,-.4],.014);}
      
      const roofCol=skin===1||skin===4||skin===5?accent:col;
      paint.quad(lt,ltr,rtr,rt,roofCol);paint.box(0,roofY-.015,(rearRoof-.30)*.5*zScale,1.41,.04,(rearRoof+.30)*zScale,roofCol);
      // Painted wraps are actual surface decals, not a colour-only swatch.
      if(skin===1||skin===3||skin===5){
        const stripe=skin===5?'#B63F38':skin===1?'#292D2D':'#BAC7D6';
        for(const x of [-.15,.15]){
          const w=skin===1?.16:.105;
          paint.quad([x-w/2,roofY+.028,-.30*zScale],[x-w/2,roofY+.028,rearRoof*zScale],[x+w/2,roofY+.028,rearRoof*zScale],[x+w/2,roofY+.028,-.30*zScale],stripe);
          for(let j=0;j<stations.length-1;j++){const a=stations[j],b=stations[j+1];if(a[0]<-1.81||b[0]>-.93)continue;paint.quad([x-w/2,a[3]+.027,a[0]*zScale],[x-w/2,b[3]+.027,b[0]*zScale],[x+w/2,b[3]+.027,b[0]*zScale],[x+w/2,a[3]+.027,a[0]*zScale],stripe);}
        }
      }
      for(const side of [-1,1]){const x=side;
        // Four doors, chrome handles, shut lines and side skirt material.
        const panel=(z,y,w,h,c)=>{const px=side*(section(z)[1]+.005);trim.quad([px,y,z-w/2],[px,y,z+w/2],[px,y+h,z+w/2],[px,y+h,z-w/2],c);};
        for(const door of [-.70,.36, .92])panel(door,.45,.014,Math.max(.12,hoodY-.48),'#2E3336');
        for(const z of [-.40,.63])panel(z,hoodY-.16,.18,.032,'#C1C8C8');
        panel(.07,.43,1.18,.07,'#333B3F');panel(.08,hoodY-.095,1.18,.026,skin===2?accent:'#A4ADB0');
        if(skin===2||skin===3||skin===5)panel(.08,.67,1.45,.065,accent);
        paint.ellipsoid(x*.965,hoodY+.14,-.73*zScale,.175,.069,.135,col,0,12,5);trim.box(x*.95,hoodY+.072,-.74*zScale,.10,.09,.10,'#333A3D');
        glass.ellipsoid(x*1.02,hoodY+.14,-.67*zScale,.12,.05,.025,'#8FA5AE',0,10,4);
        for(const z of wheelZ)wheelAt(x*.99,z*zScale,radius,z<0);
        trim.box(x*.82,.52,-1.93*zScale,.28,.15,.075,'#313C40');trim.box(x*.72,tailY-.18,1.92*zScale,.39,.14,.055,'#9C211E');
        const fz=-1.965*zScale,rz=1.966*zScale;
        head.quad([side*.40,hoodY-.18,fz],[side*.87,hoodY-.14,fz+.035],[side*.88,hoodY-.065,fz+.055],[side*.48,hoodY-.095,fz],'#F4EDDA',1);
        trim.quad([side*.42,hoodY-.205,fz],[side*.88,hoodY-.165,fz+.035],[side*.88,hoodY-.144,fz+.04],[side*.42,hoodY-.184,fz],'#252F35');
        brake.quad([side*.48,tailY-.17,rz],[side*.88,tailY-.18,rz-.025],[side*.88,tailY-.08,rz-.025],[side*.48,tailY-.08,rz],'#D8282D',.85);(side<0?indicatorLeft:indicatorRight).box(x*.93,hoodY-.20,-1.85*zScale,.13,.075,.05,'#FFAD36',1);
      }
      trim.box(0,.59,-1.955*zScale,1.22,.18,.065,'#354047');for(let i=0;i<4;i++)trim.box(0,.61+i*.04,-1.994*zScale,1.21,.012,.017,'#A9B2B0');
      trim.box(0,.51,1.96*zScale,1.58,.12,.075,'#39464B');trim.box(0,tailY-.10,1.93*zScale,.24,.045,.045,'#B6C1BF');plate(-1.997*zScale,.45);plate(1.99*zScale,.50);
      if(sport){paint.box(0,.99,1.46,1.73,.08,.35,col);trim.box(0,.84,1.46,1.35,.18,.075,'#333E46');}
      if(suv){for(const x of [-.54,.54])trim.box(x,roofY+.045,.45,.065,.065,1.15,'#4D5B61');}
    }
    if(type==='car'||type==='sport'){
      // Reduce the width rather than making the vehicles look like chunky toys.
      const scale=.875;
      for(const m of [paint,glass,trim,head,brake,indicatorLeft,indicatorRight])for(let i=0;i<m.data.length;i+=10){
        m.data[i]*=scale;const x=m.data[i+3]/scale,y=m.data[i+4],z=m.data[i+5],n=Math.hypot(x,y,z)||1;m.data[i+3]=x/n;m.data[i+4]=y/n;m.data[i+5]=z/n;
      }
      for(const wheel of wheels)wheel.x*=scale;softenVehiclePaint(paint);
    }
    return {parts:[paint,glass,trim].filter(m=>m.data.length),head,brake,indicators:[indicatorLeft,indicatorRight],wheels};
  }
  function wheelMesh(radius){const m=new Mesh();m.material='trim';wheel(m,0,0,radius);for(let i=0;i<m.data.length;i+=10)m.data[i+1]-=radius;
    // Contrasting spokes make rotation visible at walking speed.
    for(const side of [-1,1])for(let k=0;k<8;k++){const a=k*TAU/8,b=a+.16,r=radius*.60,x=side*.154;m.quad([x,0,0],[x,r*Math.cos(a),r*Math.sin(a)],[x,r*Math.cos(b),r*Math.sin(b)],[x,0,.01],'#D5DBDC');}
    for(const side of [-1,1])for(let i=0;i<16;i++){
      const a=i*TAU/16,b=(i+1)*TAU/16,x=side*.156,r=radius*.67,inner=radius*.60;
      const q=(t,rr)=>[x,Math.cos(t)*rr,Math.sin(t)*rr];m.quad(q(a,inner),q(b,inner),q(b,r),q(a,r),'#929D9F');
    }
    return m;
  }
  function litterMesh(type){const m=new Mesh();
    if(type==='cup'){m.cylinder(0,.015,0,.10,.22,'#EEE4D2',12,.14);m.cylinder(0,.228,0,.144,.026,'#E9F3EF',12);m.cylinder(0,.105,0,.119,.056,'#C35E3C',12,.128);}
    else if(type==='bottle'){m.cylinder(0,.012,0,.09,.25,'#84B9C2',12,.09);m.cylinder(0,.262,0,.09,.07,'#84B9C2',12,.047);m.cylinder(0,.332,0,.046,.055,'#43808C',10);m.cylinder(0,.11,0,.094,.10,'#D8E8DB',12);}
    else if(type==='bag'){m.box(0,.012,0,.31,.09,.27,'#B98A59');m.box(0,.10,-.02,.22,.08,.19,'#D4B087');m.box(0,.18,.05,.16,.024,.065,'#8F6A45');}
    else{m.quad([-.19,.018,-.12],[.19,.026,-.10],[.16,.035,.13],[-.16,.025,.14],'#F1CE68');m.quad([-.17,.023,-.11],[.18,.031,-.10],[.16,.039,-.053],[-.16,.027,-.06],'#C45C38');m.box(.025,.029,.04,.14,.012,.065,'#F7E6BB');}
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
    function begin(vp,eye,night,wet,_look,_fov,_quality,_light,style){gl.useProgram(program);const day=[.74,.78,.86],dark=[.14,.16,.28],sky=day.map((v,i)=>lerp(v,dark[i],night)).map((v,i)=>wet?lerp(v,[.39,.48,.52][i],.44):v);gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.uEye,eye);gl.uniform3fv(u.uSky,sky);gl.uniform1f(u.uNight,night);gl.uniform1f(u.uFog,wet?1:.72);}
    return {gl,upload,draw,begin,dispose(){for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program);}};
  }

  // Hand-built character with rounded torso, face, hair, sneakers, articulated arms and legs.
  function avatarMeshes(shirt='#B06B35',variant=0,skinIndex=9){const looks=['shirt','dupatta','shirt'];return humanParts(shirt,['#A76E4D','#C18E63','#9F6848'][variant%3],looks[variant%3],['#333F43','#536165','#596172'][variant%3],variant===0,false,skinIndex);}
  const signText={best:'राजवाड़ा PLAZA',founder:'विजय नगर कार्यालय',data:'DATA LAB',book:'किताब घर',creator:'CREATOR STUDIO',photo:'CAMERA GALLERY',game:'MOTOR WORKS',writing:'कविता CAFÉ',observatory:'विचार भवन',workshop:'कारीगर WORKS',resume:'INDORE JUNCTION',music:'RECORD BAZAAR'};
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
    const data=[];for(let i=0;i<places.length;i++){const p=places[i];if(p.id==='best')continue;const z=p.d/2+.48,w=p.w*.55,h=p.id==='best'?.86:.54,y=p.id==='best'?6.0:3.65,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      const a=(x,y,u,v)=>[p.x+c*x+s*z,y,p.z-s*x+c*z,u,v],top=(i*row+2)/1024,bottom=(i*row+row-3)/1024;
      const l=a(-w/2,y,0,bottom),r=a(w/2,y,1,bottom),L=a(-w/2,y+h,0,top),R=a(w/2,y+h,1,top);data.push(...l,...r,...R,...l,...R,...L);
    }
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    const p=gl.getAttribLocation(program,'p'),uv=gl.getAttribLocation(program,'uv'),vp=gl.getUniformLocation(program,'vp'),tex=gl.getUniformLocation(program,'tex');
    return {draw(matrix){gl.useProgram(program);for(let i=0;i<4;i++)gl.disableVertexAttribArray(i);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(p);gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(p,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);gl.uniformMatrix4fv(vp,false,matrix);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(tex,0);gl.drawArrays(gl.TRIANGLES,0,data.length/5);},dispose(){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);}};
  }
  // Original dynamic sound effects, plus a compact original music track loaded on demand.
  function gameAudio(){
    let ctx,master,engine,engineGain,engineFilter,windGain,wind,shotNoise,ambience,scoreTrack,scorePlaying=false,scoreBlocked=false,musicEnabled=true,rideHomeMusic=false,ambiencePlaying=false,enabled=false,lastStep=0,lastBird=0,hornSamples={},shotSample=null,shotLoading=false;
    function open(){if(ctx)return;const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      ctx=new Audio();master=ctx.createGain();master.gain.value=.0;master.connect(ctx.destination);
      engine=ctx.createOscillator();engine.type='sawtooth';engine.frequency.value=38;const filter=ctx.createBiquadFilter();engineFilter=filter;filter.type='lowpass';filter.frequency.value=150;engineGain=ctx.createGain();engineGain.gain.value=0;engine.connect(filter);filter.connect(engineGain);engineGain.connect(master);engine.start();
      const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),arr=buf.getChannelData(0);let s=0;for(let i=0;i<arr.length;i++){s=(s+Math.random()*.08-.04)*.99;arr[i]=s*1.8;}
      shotNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.11),ctx.sampleRate);
      const sn=shotNoise.getChannelData(0);for(let i=0;i<sn.length;i++){const t=i/sn.length;sn[i]=(Math.random()*2-1)*Math.pow(1-t,4);}
      wind=ctx.createBufferSource();wind.buffer=buf;wind.loop=true;const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=450;windGain=ctx.createGain();windGain.gain.value=.0;wind.connect(low);low.connect(windGain);windGain.connect(master);wind.start();
    }
    function scorePlay(on){
      if(on&&enabled&&musicEnabled&&!scoreBlocked){if(!scoreTrack){scoreTrack=new Audio('/gali-assets/'+(rideHomeMusic?'ride-home-score':'poha-loop-score')+'.mp3');scoreTrack.loop=true;scoreTrack.preload='none';scoreTrack.volume=rideHomeMusic?.52:.38;}if(!scorePlaying){scorePlaying=true;scoreTrack.play().catch(()=>{scorePlaying=false;scoreBlocked=true;});}}
      else if(scoreTrack&&scorePlaying){scoreTrack.pause();scorePlaying=false;}
    }
    function setRideHome(on){if(rideHomeMusic===!!on)return;rideHomeMusic=!!on;if(scoreTrack){scoreTrack.pause();scoreTrack.src='';scoreTrack=null;}scorePlaying=false;scoreBlocked=false;}
    function setMusic(on){musicEnabled=!!on;scoreBlocked=false;scorePlay(musicEnabled);}
    function prepareHorns(){
      if(Object.keys(hornSamples).length||typeof Audio==='undefined')return;
      for(const key of ['scooter','car']){const a=new Audio('/gali-assets/'+key+'-horn.mp3');a.preload='auto';a.volume=key==='scooter'?.78:.68;a.load?.();hornSamples[key]=a;}
    }
    function prepareShot(){if(!ctx||shotSample||shotLoading||typeof fetch==='undefined')return;shotLoading=true;
      fetch('/gali-assets/arcade-shot.mp3').then(r=>{if(!r.ok)throw Error('shot sound');return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(b=>{shotSample=b;}).catch(()=>{}).finally(()=>{shotLoading=false;});
    }
    function set(on){enabled=on;scoreBlocked=false;try{open();if(!ctx)return;ctx.resume().catch(()=>{});master.gain.setTargetAtTime(on?.48:0,ctx.currentTime,.09);if(on){prepareHorns();prepareShot();if(!ambience){ambience=new Audio('/gali-assets/indore-market-ambience.mp3');ambience.loop=true;ambience.preload='none';ambience.volume=.01;}ambiencePlaying=true;ambience.play().catch(()=>{});scorePlay(true);}else{ambience?.pause();ambiencePlaying=false;for(const a of Object.values(hornSamples))a.pause();scorePlay(false);}}catch{enabled=false;}}
    function tone(freq,end,duration,level=.2,type='sine'){if(!ctx||!enabled)return;const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(level,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(master);o.start(t);o.stop(t+duration+.02);}
    function hit(strength=5){const k=clamp(strength/14,.14,1);tone(95,36,.12+.10*k,.08+.16*k,'triangle');}
    function update(p,paused,wet=false,period='day'){if(!enabled||!ctx)return;scorePlay(!paused);if(ambience){if(paused&&ambiencePlaying){ambience.pause();ambiencePlaying=false;}else if(!paused&&!ambiencePlaying){ambiencePlaying=true;ambience.play().catch(()=>{});}const market=Math.max(1-Math.hypot(p.x,p.z+70)/65,1-Math.hypot(p.x-72,p.z+5)/60,0),target=paused?0:.06+market*(period==='evening'||period==='night'?.31:.23);ambience.volume=lerp(ambience.volume,target,.08);}const t=ctx.currentTime,s=Math.abs(p.speed),drive=p.vehicle!=='walk';engineGain.gain.setTargetAtTime(paused?0:drive?.07+s*.007:0,t,.13);const base=p.vehicle==='auto'?47:p.vehicle==='scooter'?73:p.vehicle==='sport'?38:31,mult=p.vehicle==='scooter'?7.3:p.vehicle==='auto'?4.5:5.2;engine.frequency.setTargetAtTime(base+s*mult,t,.12);engineFilter.frequency.setTargetAtTime(110+s*17,t,.15);windGain.gain.setTargetAtTime(paused?0:(wet?.27:.11)+s*.009,t,.2);
      if(!paused&&!drive&&s>.5&&t-lastStep>Math.max(.17,.38-s*.022)){lastStep=t;const paved=roadDistance(p.x,p.z)<.1;tone(paved?102:68,paved?44:34,.073,paved?.055:.082,'triangle');}
      if(!paused&&t-lastBird>6.5){lastBird=t;if(p.z<-55){tone(625,605,.63,.032);tone(1070,1040,.45,.016);}else if(p.x>55&&p.z>35){tone(1750,2800,.15,.024);tone(2300,1500,.24,.014);}else{tone(260,258,.3,.013,'triangle');tone(390,387,.21,.01,'triangle');}}
    }
    return {set,setMusic,setRideHome,update,hit,blaster(){
      if(!ctx||!enabled)return;
      if(shotSample){const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=shotSample;gain.gain.value=.88;source.connect(gain);gain.connect(master);source.start();return;}
      tone(155,58,.09,.16,'triangle');tone(540,140,.045,.055,'square');
      if(shotNoise){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime;n.buffer=shotNoise;f.type='lowpass';f.frequency.value=1800;g.gain.setValueAtTime(.26,t);g.gain.exponentialRampToValueAtTime(.001,t+.10);n.connect(f);f.connect(g);g.connect(master);n.start(t);}
    },horn(vehicle){
      if(!enabled||vehicle==='walk')return;const scooter=vehicle==='scooter',fallback=()=>{tone(scooter?475:335,scooter?462:330,.23,.22,'triangle');tone(scooter?690:440,scooter?675:435,.22,.13,'square');};
      const a=hornSamples[scooter?'scooter':'car'];if(a&&a.readyState>=2){try{a.currentTime=0;a.play().catch(fallback);}catch{fallback();}}else fallback();
    },coin(){tone(720,980,.105,.10,'sine');tone(1040,1320,.16,.065,'triangle');},chime(){tone(580,870,.22,.12,'sine');},beep(go){tone(go?880:440,go?880:440,.20,.15,'triangle');},dispose(){for(const a of Object.values(hornSamples)){a.pause();a.src='';}if(ambience){ambience.pause();ambience.src='';}if(scoreTrack){scoreTrack.pause();scoreTrack.src='';}if(ctx)ctx.close().catch(()=>{});}};
  }
  const coords=pts=>pts.map(([x,z])=>({x,z}));
  const circuit=coords([[0,32],[0,6],[0,-20],[0,-46],[34,-46],[70,-46],[70,-20],[70,6],[70,32],[70,58],[34,58],[0,58],[0,49]]);
  const courses=[{id:'rajwada',name:'Race Around Indore',description:'One lap through the old city and Vijay Nagar.',vehicle:'car',points:circuit,bots:3},{id:'scooter',name:'Indore Scooter Club',description:'First-person scooter race through Indore.',vehicle:'scooter',points:circuit,bots:3}];
  const courseBy=id=>courses.find(c=>c.id===id)||courses[0];
  const pointsFor=r=>r?.points||circuit;
  const GRID=Array.from({length:6},(_,i)=>({x:i%2?-2.7:2.7,z:50+Math.floor(i/2)*4.3,yaw:0}));
  function checkpointGuide(p,t,cameraHeading=p.yaw||0){
    const dx=(t.doorX??t.x)-p.x,dz=(t.doorZ??t.z)-p.z,dist=Math.hypot(dx,dz);
    const angle=Math.atan2(dx,-dz)-cameraHeading,bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
    const direction=Math.abs(bearing)>2.25?'TURN AROUND':bearing>.48?'RIGHT':bearing<-.48?'LEFT':'STRAIGHT';
    const arrow=direction==='TURN AROUND'?'↶':direction==='RIGHT'?'→':direction==='LEFT'?'←':'↑';
    return {dist,bearing,direction,arrow};
  }
  function checkpoint(r,p,now){
    if(!r||r.finish||now<r.startAt)return false;const pts=pointsFor(r),g=pts[r.gate],final=r.parking&&r.gate===pts.length-1;
    if(!g||Math.hypot(p.x-g.x,p.z-g.z)>(final?2.6:5.7)||final&&Math.abs(p.speed)>1.5)return false;
    r.gate++;if(r.gate>=pts.length){r.gate=0;r.lap++;if(r.lap>=r.laps)r.finish=Math.max(1,now-r.startAt);}return true;
  }
  function racePosition(r){return r.lap*pointsFor(r).length+r.gate;}
  function photoFraming(target,options={}){
    const angle=Number.isFinite(options.angle)?clamp(options.angle,-180,180):0,height=Number.isFinite(options.height)?clamp(options.height,1.4,7):3.0,zoom=Number.isFinite(options.fov)?clamp(options.fov,38,85):65;
    const heading=target.yaw+angle*PI/180,dist=target.vehicle==='walk'?5.4:7.2;
    const look=[target.x,1.25,target.z],eye=cameraLimit([target.x-Math.sin(heading)*dist,height,target.z+Math.cos(heading)*dist],look);
    return {eye,look,heading,fov:zoom};
  }
  function cityLight(time,now,sim=0){
    const hour=time==='auto'?(7+sim/600*24)%24:((now/3600000+5.5)%24+24)%24;
    if(time==='day')return {night:0,gold:0,dawn:0};
    if(time==='night')return {night:1,gold:0,dawn:0};
    if(time==='evening')return {night:.16,gold:1,dawn:0};
    if(time==='morning')return {night:.12,gold:.85,dawn:1};
    if(time==='local'||time==='auto'){
      const daylight=clamp(Math.min((hour-5.5)/1.5,(19.5-hour)/1.5),0,1);
      const dawn=clamp(1-Math.abs(hour-6.5)/1.6,0,1),dusk=clamp(1-Math.abs(hour-18.25)/1.7,0,1);
      return {night:1-daylight,gold:Math.max(dawn,dusk),dawn:dawn>dusk?1:0};
    }
    const cycle=(sim/600)%1,night=clamp((Math.sin(cycle*TAU-PI/2)+.28)*1.25,0,1);
    return {night,gold:Math.max(0,1-Math.abs(night-.18)/.20)*.65,dawn:cycle>.5?1:0};
  }
  function renderSize(w,h,dpr,mobile,quality){const cap=mobile?1.55:1.7,maxPixels=mobile?1450000:2600000;const base=Math.min(dpr||1,cap,Math.sqrt(maxPixels/Math.max(1,w*h)));const scale=Math.max(Math.min(base,1),base*(.80+.20*quality));return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))];}
  function raceAhead(other,self){if(other.finish&&self.finish)return other.finish<self.finish;if(other.finish)return true;if(self.finish)return false;if(racePosition(other)!==racePosition(self))return racePosition(other)>racePosition(self);const g=pointsFor(self)[self.gate];return !!g&&Math.hypot(other.x-g.x,other.z-g.z)+.05<Math.hypot(self.x-g.x,self.z-g.z);}
  function opponentStep(bot,dt,dynamic=[]){
    const pts=pointsFor(bot),g=pts[bot.gate];if(!g)return;
    if(bot.finish){
      // Clear the finish gate instead of leaving a solid car blocking the next racer.
      const target=bot.finishTarget;if(!target)return;
      const dx=target.x-bot.x,dz=target.z-bot.z,d=Math.hypot(dx,dz);
      if(d<.18){bot.speed=bot.vx=bot.vz=0;return;}
      const yaw=Math.atan2(dx,-dz);bot.yaw+=Math.atan2(Math.sin(yaw-bot.yaw),Math.cos(yaw-bot.yaw))*(1-Math.exp(-dt*6));
      bot.speed=approach(bot.speed,Math.min(7,d*2),dt*5);
      const v=Math.min(bot.speed,d/Math.max(dt,.001));bot.vx=dx/d*v;bot.vz=dz/d*v;moveBody(bot,dt,dynamic.filter(o=>o!==bot));return;
    }
    bot.vehicle=bot.vehicle||'car';bot.yaw=bot.yaw||0;
    const prev=pts[(bot.gate+pts.length-1)%pts.length],next=pts[(bot.gate+1)%pts.length],lane=bot.lane||0;
    const ax=g.x-prev.x,az=g.z-prev.z,bx=next.x-g.x,bz=next.z-g.z,al=Math.hypot(ax,az)||1,bl=Math.hypot(bx,bz)||1;
    const nx=-az/al-bz/bl,nz=ax/al+bx/bl,nl=Math.hypot(nx,nz)||1;
    const tx=g.x+lane*nx/nl,tz=g.z+lane*nz/nl,dx=tx-bot.x,dz=tz-bot.z,dist=Math.hypot(dx,dz);
    const desired=Math.atan2(dx,-dz),delta=Math.atan2(Math.sin(desired-bot.yaw),Math.cos(desired-bot.yaw));
    bot.yaw+=delta*(1-Math.exp(-dt*8));
    let speed=dist<7||Math.abs(delta)>.35?Math.min(9,bot.max):bot.max;
    // AI yields to a slower vehicle, then looks for an unoccupied racing line if queued.
    let blocked=false;
    for(const d of [2.8,4.5,6.5]){const pose={...bot,x:bot.x+Math.sin(desired)*d,z:bot.z-Math.cos(desired)*d};
      if(dynamic.some(o=>o!==bot&&bodyContact(pose,o))){speed=Math.min(speed,d===2.8?0:d===4.5?4:8);blocked=d<=4.5;break;}}
    bot.queued=blocked&&bot.speed<2?(bot.queued||0)+dt:0;
    if(bot.queued>.65&&dist>4){
      const alternatives=[-2.2,0,2.2].filter(l=>Math.abs(l-lane)>1);
      for(const alt of alternatives){
        const ux=g.x+alt*nx/nl-bot.x,uz=g.z+alt*nz/nl-bot.z,ul=Math.hypot(ux,uz)||1;
        const free=[2.8,4.5,6.5].every(d=>{const pose={...bot,x:bot.x+ux/ul*d,z:bot.z+uz/ul*d,yaw:Math.atan2(ux,-uz)};return !dynamic.some(o=>o!==bot&&bodyContact(pose,o));});
        if(free){bot.lane=alt;bot.queued=0;break;}
      }
    }
    bot.speed=approach(bot.speed,speed,dt*(speed<bot.speed?7.5:5));
    const move=Math.min(dist,bot.speed*dt);
    bot.vx=dist>.001?dx/dist*move/Math.max(dt,.0001):0;bot.vz=dist>.001?dz/dist*move/Math.max(dt,.0001):0;
    if(dt>0)moveBody(bot,dt,dynamic.filter(o=>o!==bot));
    if(Math.hypot(tx-bot.x,tz-bot.z)<1.3){bot.gate++;if(bot.gate>=pts.length){bot.gate=0;bot.lap++;if(bot.lap>=bot.laps){bot.finish=true;bot.finishTarget={x:-4.35,z:45-(bot.color||1)*5};bot.speed=Math.min(bot.speed,7);}}}
  }
  function validRideTrace(trace){
    return Array.isArray(trace)&&trace.length>=2&&trace.length<=2400&&trace.every((p,i)=>p&&Number.isFinite(p.t)&&p.t>=0&&p.t<=3600000&&(i===0||p.t>trace[i-1].t)&&Number.isFinite(p.x)&&Math.abs(p.x)<=100&&Number.isFinite(p.z)&&Math.abs(p.z)<=96&&Number.isFinite(p.yaw)&&Math.abs(p.yaw)<=Math.PI+.001);
  }
  function rideSample(trace,elapsed){
    if(!trace||trace.length<2||elapsed<trace[0].t||elapsed>trace[trace.length-1].t)return null;
    let low=0,high=trace.length-1;while(high-low>1){const mid=(low+high)>>1;if(trace[mid].t<=elapsed)low=mid;else high=mid;}
    const a=trace[low],b=trace[high],v=clamp((elapsed-a.t)/Math.max(1,b.t-a.t),0,1);
    return {x:lerp(a.x,b.x,v),z:lerp(a.z,b.z,v),yaw:a.yaw+differenceAngle(b.yaw,a.yaw)*v,speed:Math.hypot(b.x-a.x,b.z-a.z)*1000/Math.max(1,b.t-a.t)};
  }
  function validatedGhosts(value){
    const result={};for(const key of ['rajwada:1','scooter:1']){const g=value?.[key];if(g&&Number.isFinite(g.time)&&g.time>0&&validRideTrace(g.trace)&&g.trace[g.trace.length-1].t<=g.time+250)result[key]=g;}return result;
  }
  function readSaved(){try{const v=JSON.parse(localStorage.getItem('gali-progress-v4')||'{}');return {coins:Number.isFinite(v.coins)?Math.max(0,v.coins):0,passport:Array.isArray(v.passport)?[...new Set(v.passport.filter(id=>cityPassport.some(p=>p.id===id)))]:[],deliveries:Number.isFinite(v.deliveries)?clamp(Math.floor(v.deliveries),0,999999):0,autoTrips:Number.isFinite(v.autoTrips)?clamp(Math.floor(v.autoTrips),0,999999):0,cricketBest:Number.isFinite(v.cricketBest)?clamp(v.cricketBest,0,36):0,coinBest:v.coinCourseVersion===2&&Number.isFinite(v.coinBest)&&v.coinBest>0?v.coinBest:null,coinCourseVersion:2,tasted:Array.isArray(v.tasted)?[...new Set(v.tasted.filter(id=>typeof id==='string'&&snacks[id]))]:[],done:Array.isArray(v.done)?v.done:[],words:Array.isArray(v.words)?v.words:[],records:v.records&&typeof v.records==='object'?v.records:{},ghosts:validatedGhosts(v.ghosts),cleaned:[...new Set(Array.isArray(v.cleaned)?v.cleaned.filter(id=>litter.some(p=>p.id===id)):[])]};}catch{return {coins:0,passport:[],deliveries:0,autoTrips:0,cricketBest:0,coinBest:null,coinCourseVersion:2,tasted:[],done:[],words:[],records:{},ghosts:{},cleaned:[]};}}
  const controlKeys={w:'up',arrowup:'up',s:'down',arrowdown:'down',a:'left',arrowleft:'left',d:'right',arrowright:'right',' ':'brake',shift:'boost',z:'crouch'};
  function mount(host,hooks={}){
    if(!host)throw Error('Game host is missing');
    const $=id=>host.querySelector('#'+id),canvas=$('gali-canvas'),mini=$('gali-minimap'),mapCtx=mini.getContext('2d');
    const status=$('gali-objective'),nearby=$('gali-interact'),drive=$('gali-drive'),speedEl=$('gali-speed'),raceHud=$('gali-race-hud'),timer=$('gali-time'),position=$('gali-position'),progress=$('gali-progress'),countdown=$('gali-countdown'),nitro=$('gali-nitro'),district=$('gali-district'),progressExplore=$('gali-discovery'),waypointEl=$('gali-waypoint');
    const controls=[...host.querySelectorAll('[data-city-key]')], listeners=[];
    function on(el,n,fn,opts){el.addEventListener(n,fn,opts);listeners.push(()=>el.removeEventListener(n,fn,opts));}
    let r,physics=null,signs=null;
    if(root.IndoreRender){try{r=root.IndoreRender.createRenderer(canvas);physics=root.IndoreRender.createPhysics?.(obstacles)||null;host.dataset.renderer='three';}catch(e){console.warn('GALI enhanced renderer unavailable',e);}}
    if(!r){r=renderer(canvas);host.dataset.renderer='webgl';}
    if(r.makeSign){for(const p of places){if(p.id==='best')continue;const z=p.d/2+.51,frontX=p.x+Math.sin(p.yaw)*z,frontZ=p.z+Math.cos(p.yaw)*z;r.makeSign(signText[p.id]||p.name,p.room.toUpperCase(),frontX,3.85,frontZ,p.yaw,p.w*.64,.83,p.accent);}
      for(const [x,z,label,sub] of [[-21,-73,'सराफा बाजार','SARAFA BAZAAR'],[-21,-82,'पोहे जलेबी','NASHTA & CHAI'],[21,-73,'राजवाड़ा मार्केट','OLD INDORE'],[21,-82,'नमकीन भंडार','SEV & NAMKEEN']])r.makeSign(label,sub,x+(x<0?4.20:-4.20),3.04,z,x<0?PI/2:-PI/2,5.5,.67,x<0?'#78442e':'#355c51');
      r.makeSign('सराफा बाजार','SARAFA BAZAAR',-34,3.88,-62.89,0,5.0,.55,'#8C3026');
      r.makeSign('गोपाल मंदिर','GOPAL MANDIR',-29.68,3.30,-68,-PI/2,3.9,.58,'#92593A');
      r.makeSign('← सराफा','SARAFA / GOPAL MANDIR',-7.4,3.22,-48.92,0,1.60,.45,'#47746d');
      r.makeSign('छत्री →','KRISHNAPURA',7.4,3.22,-48.92,0,1.60,.45,'#47746d');
      r.makeSign('कृष्णपुरा छत्री','KRISHNAPURA CHHATRI',38.8,1.50,-73,-PI/2,3.7,.62,'#765d42');
      r.makeSign('खजराना गणेश','KHAJRANA GANESH',76.95,3.6,26,-PI/2,5.2,.65,'#955D35');
      r.makeSign('अन्नपूर्णा मंदिर','ANNAPURNA MANDIR',-78.95,3.20,27,PI/2,5.5,.65,'#955D35');
      r.makeSign('गुलावट','GULAWAT LOTUS VALLEY',68,2.8,90,PI,4.7,.72,'#466A4D');
      for(const b of chappanShops){const [name,sub]=chappanNames[b.index];r.makeSign(name,sub,b.x+Math.sin(b.yaw)*2.23,2.73,b.z,b.yaw,b.w-.12,.39,['#8D332F','#315A50','#855331','#693E44'][b.index%4]);}
      r.makeSign('56 दुकान','CHAPPAN DUKAN',84.3,1.07,1.85,0,3.44,.82,'#9d3528');
      r.makeSign('56 दुकान','CHAPPAN DUKAN',84.3,1.07,-17.9,PI,3.44,.82,'#9d3528');
      r.makeSign('पोहा गली','POHA GALI MARKET',-55.4,2.95,79.71,0,5.64,.42,'#355F59');
      r.makeSign('खान नदी','KHAN NALA',31.03,1.16,-67.8,PI/2,2.1,.40,'#496D65');
      const loopNames=[['पोहे जलेबी','NASHTA'],['कचौरी','GARAM KACHORI'],['चाय','KADAK CHAI'],['नमकीन','SEV & MIXTURE'],['शिकंजी','THANDI SHIKANJI']];
      for(const shop of pohaShops)r.makeSign(...loopNames[shop.i%loopNames.length],shop.x+Math.sin(shop.yaw)*(shop.depth/2+.08),2.86,shop.z+Math.cos(shop.yaw)*(shop.depth/2+.08),shop.yaw,shop.width-.25,.32,['#A2533A','#3D7165','#9D793D'][shop.i%3]);
      r.makeSign('GALI ARENA','SIMULATED COMBAT',-10.7,2.34,62.99,0,7.5,.44,'#2d655b');
      const foodNames=[['पोहे जलेबी','INDORI NASHTA'],['जीरावन नमकीन','JEERAVAN & SEV'],['भुट्टे का कीस','MALWA SPECIAL'],['गराड़ू चाट','GARAM GARAM'],['दही बड़ा','DAHI BADA'],['मावा बाटी','MEETHA'],['शिकंजी','THANDI SHIKANJI']];for(let i=0;i<7;i++){const z=-82+i*3.05,entry=foodNames[i];for(const side of [-1,1])r.makeSign(...entry,-34+side*3.12,2.69,z,side<0?PI/2:-PI/2,2.62,.34,side<0?'#8C2B26':'#1B655B',true);}
      marketCarts.forEach((c,i)=>{const [t,sub]=c.district==='adda'?['अपना अड्डा','APNA ADDA · CHAI']:foodNames[i%foodNames.length];r.makeSign(t,sub,c.x+Math.sin(c.yaw)*1.01,2.69,c.z+Math.cos(c.yaw)*1.01,c.yaw,2.6,.34,c.col);});
    }else try{signs=makeSigns(r.gl);}catch(e){console.warn('Storefront signs disabled',e);}
    
    const cinematic=!!r.cinematic;
    host.dataset.visuals=cinematic?'cinematic':'classic';
    const uploadScenery=m=>(cinematic?partitionMesh(m):[m]).map(part=>r.upload(part,true));
    const festivals=new Map();
    const city=uploadScenery(cityMesh(cinematic,!!r.hasPhotoHorizon)),chunks=districtMeshes(cinematic).map(c=>({x:c.x,z:c.z,models:uploadScenery(c.mesh)})),nightMarket=uploadScenery(nightMarketMesh(cinematic)),cat=r.upload(catMesh()),avatars=['#9A4B30','#26796D','#C28D35','#A53C56','#D7C5A1','#375471'].map((color,i)=>{const parts=avatarMeshes(color,i%3,[9,6,2,7,11,5][i]);return {body:r.upload(parts.body),arm:r.upload(parts.arm),leg:r.upload(parts.leg)};});
    const carModels=carSkinColors.map(color=>r.upload(vehicleMesh('car',color)));
    const sportModels=carSkinColors.map(color=>{const m=vehicleMesh('car',color);for(let i=0;i<m.data.length;i+=10){m.data[i+1]*=.80;m.data[i+2]*=1.13;}m.box(0,1.03,1.65,1.7,.12,.28,'#34424b');return r.upload(m);});
    const auto=r.upload(vehicleMesh('auto')),scooter=r.upload(vehicleMesh('scooter','#df9446')),bus=r.upload(vehicleMesh('bus')),waste=r.upload(vehicleMesh('waste')),namedModels=new Map(characters.map(p=>[p.id,{far:r.upload(namedPersonMesh(p,true)),near:null}]));
    const crowdLooks=characters.map(p=>({shirt:p.shirt,skin:p.skin,style:p.style,skinIndex:p.skinIndex}));
    const crowdSprites=r.makePersonSprite?characters.map(p=>r.makePersonSprite(p.skinIndex)):[];
    function photoPerson(p,tile,yaw,scale=1){const sprite=crowdSprites[(tile??0)%characters.length];if(!sprite)return false;const facing=Math.atan2(p.x-(cam?.eye[0]??player.x),p.z-(cam?.eye[2]??player.z));const sway=reduced?0:Math.sin((p.phase||sim)*3.3)*.018; r.draw(sprite,p.x,.16+Math.abs(sway),p.z,facing,0,sway,scale);return true;}
    const policeLook={shirt:'#ae996d',skin:'#aa754f',style:'police'},policeModel={far:r.upload(namedPersonMesh(policeLook,true)),near:null};
    const npcModels=crowdLooks.map(p=>r.upload(namedPersonMesh(p,true))),crowdNear=crowdLooks.map(p=>({look:p,near:null})),localActors=streetLifeActors(),personHeadings=new WeakMap();
    const avatarFar=['#9A4B30','#26796D','#C28D35','#A53C56','#D7C5A1','#375471'].map((shirt,i)=>r.upload(namedPersonMesh({shirt,skin:['#A76E4D','#C18E63','#9F6848'][i%3],style:i%3===1?'dupatta':'shirt'},true)));
    const actorProps={};for(const kind of ['phone','plate','cup','broom','spanner']){const m=new Mesh(true);if(kind==='phone')m.box(0,-.055,-.032,.076,.13,.025,'#253A46');if(kind==='plate'){m.cylinder(0,-.025,0,.14,.025,'#C8C3B9',10);m.cylinder(0,0,0,.115,.028,'#E6AD4D',10);}if(kind==='cup')m.cylinder(0,-.06,0,.045,.12,'#A56D43',9,.06);if(kind==='broom'){m.box(0,-.63,0,.036,.96,.035,'#796342');m.box(0,-.66,0,.25,.18,.095,'#DEC17F');}if(kind==='spanner')m.box(0,-.09,0,.06,.22,.035,'#A8B3B3');actorProps[kind]=r.upload(m);}
    function uploadPerson(p){const model=namedPersonParts(p);return {body:r.upload(model.body),arm:r.upload(model.arm),leg:r.upload(model.leg)};}
    function posePerson(model,p,yaw,pose,scale=1){
      const pos=(x,y,z)=>[p.x+(Math.cos(yaw)*x+Math.sin(yaw)*z)*scale,.16+y*scale,p.z+(-Math.sin(yaw)*x+Math.cos(yaw)*z)*scale];
      r.draw(model.body,...pos(0,0,0),yaw,pose.body,0,scale);
      for(const side of [-1,1]){const pitch=side<0?pose.left:pose.right,roll=side<0?pose.leftRoll:pose.rightRoll;r.draw(model.arm,...pos(side*.235,1.37,0),yaw,pitch,roll,scale);r.draw(model.leg,...pos(side*.105,.84,0),yaw,0,0,scale);}
      if(pose.prop&&actorProps[pose.prop]){const pitch=pose.right,hand=pos(.235+.49*Math.sin(pose.rightRoll),1.37-.49*Math.cos(pitch),-.49*Math.sin(pitch));r.draw(actorProps[pose.prop],...hand,yaw,pose.prop==='broom'?.10:0,pose.prop==='broom'?-.13:0,scale);}
    }
    function renderLocal(p,modelInfo,dt,quality,night){
      if(!visiblePerson(p))return;
      const dist=Math.hypot(p.x-player.x,p.z-player.z),hasTalk=!!talking&&p.id!=null&&talking.id===p.id,near=hasTalk||dist<7+quality*6,scale=p.id==='safai'?.95:p.id==='kalesh'?1.04:p.index!=null?.94+(p.index%4)*.025:1;
      const defaultYaw=p.yaw!=null?p.yaw:(p.x<0?-PI/2:PI/2),face=Math.atan2(p.x-player.x,p.z-player.z),target=(hasTalk||dist<3.2)?face:defaultYaw+Math.sin(sim*.25+(p.x||0))*.16;
      const current=personHeadings.get(p)??target,yaw=current+differenceAngle(target,current)*(1-Math.exp(-Math.max(dt,.016)*5));personHeadings.set(p,yaw);
      if(p.reaction){const pose=pedestrianReactionPose(p);r.draw(footShadowModel,pose.x,.17,pose.z,yaw,0,0,scale);if(['yield','alert','pulse','panic','wary'].includes(p.reaction.kind)&&near&&r.drawResident?.(pose.x,pose.z,p.reaction.face,p.skinIndex??modelInfo.look?.skinIndex??0,p.reaction.kind==='panic'&&p.reaction.time<p.reaction.duration*.25?2.6:p.reaction.kind==='yield'&&p.reaction.time<p.reaction.duration*.22?.85:0,reduced?0:crowdClock*4,.38,p.reaction.kind==='panic'?1.4:p.reaction.kind==='wary'?1.15:p.reaction.kind==='pulse'?1.45:p.reaction.horn?1.25:.85,scale,false))return;r.draw(modelInfo.far,pose.x,.17+pose.y,pose.z,yaw,0,p.reaction.fall?pose.roll:reduced?0:pose.roll,scale);return;}
      r.draw(footShadowModel,p.x,.17,p.z,yaw,0,0,scale);
      if(!cinematic||!near){if(!photoPerson(p,p.skinIndex??modelInfo.look?.skinIndex,yaw,scale))r.draw(modelInfo.far,p.x,.17,p.z,yaw,0,0,scale);return;}
      const role=p.role||roleFor(p.id),routine=role==='chat'&&period==='morning'&&p.index%3===0?'pour':role==='phone'&&period==='evening'&&p.index%4===0?'serve':role;const pose=personGesture(routine,(reduced?0:sim)+(p.phase||p.x*.31),hasTalk);
      if(dist<10&&r.drawResident?.(p.x,p.z,yaw,p.skinIndex??modelInfo.look?.skinIndex??0,0,reduced?0:sim,pose.left*.72,pose.right*.72,scale,false)){
        if(pose.prop&&actorProps[pose.prop]){
          const hx=.25*scale,hz=-.36*Math.sin(pose.right)*scale;
          r.draw(actorProps[pose.prop],p.x+Math.cos(yaw)*hx+Math.sin(yaw)*hz,.16+(1.35-.36*Math.cos(pose.right))*scale,p.z-Math.sin(yaw)*hx+Math.cos(yaw)*hz,yaw,pose.prop==='broom'?.10:0,0,scale);
        }return;
      }
      if(!modelInfo.near)modelInfo.near=uploadPerson(modelInfo.look||p);posePerson(modelInfo.near,p,yaw,pose,scale);
    }
    const scooterBrake=(()=>{const m=new Mesh(true);m.ellipsoid(0,.715,.938,.19,.065,.023,'#ff3e24',1,12,6);return r.upload(m);})();
    const detailedVehicles=new Map(),wheelModels=new Map(),carMotion=new WeakMap(),ghostModels=new Map();
    function ghostModel(vehicle){if(!ghostModels.has(vehicle)){const m=vehicleMesh(vehicle,'#6ed2e7');m.material='ghost';ghostModels.set(vehicle,r.upload(m));}return ghostModels.get(vehicle);}
    const paintColors=['#A83D31','#E2B43E','#457D80','#627CA9','#D9D8CC','#9186A0'];
    function detailFor(type,color,variant){
      const key=type+':'+color+':'+variant;if(detailedVehicles.has(key))return detailedVehicles.get(key);
      const m=streetVehicle(type,(type==='car'||type==='sport'?carSkinColors:paintColors)[color%6]||paintColors[0],variant,color%6),model={parts:m.parts.map(p=>r.upload(p)),head:r.upload(m.head),brake:r.upload(m.brake),indicators:m.indicators.map(m=>m.data.length?r.upload(m):null),wheels:m.wheels.map(w=>{if(!wheelModels.has(w.r))wheelModels.set(w.r,r.upload(wheelMesh(w.r)));return {...w,model:wheelModels.get(w.r)};})};
      detailedVehicles.set(key,model);return model;
    }
    function streetVehicleModel(a,color=0,variant=0){return a.vehicle==='bus'?bus:a.vehicle==='waste'?waste:vehicleModel(a.vehicle,color);}
    function renderVehicle(a,color=0,variant=0,dt=0,night=0,quality=1,force=false){
      const distance=Math.hypot(a.x-player.x,a.z-player.z),yaw=-a.yaw,base=.15;
      if(a.vehicle==='scooter'&&r.scooterModel&&(force||distance<38+quality*12)){const previous=carMotion.get(a)||{yaw:a.yaw,spin:0,steer:0},speed=a.speed||0,steer=a.steer??clamp(Math.atan2(Math.sin(a.yaw-previous.yaw),Math.cos(a.yaw-previous.yaw))/Math.max(dt,.016)*.65,-1,1);previous.spin+=speed*dt;previous.steer=lerp(previous.steer,steer,1-Math.exp(-dt*12));previous.yaw=a.yaw;carMotion.set(a,previous);const roll=reduced?0:-previous.steer*clamp(Math.abs(speed)*.007,0,.10);r.draw(r.scooterModels?.[color%6]||r.scooterModel,a.x,base,a.z,yaw,0,roll);for(const [part,z,y] of [['front',-.64,.26],['rear',.64,.244]])if(r.scooterWheels?.[part]){const dx=-y*Math.sin(roll);r.draw(r.scooterWheels[part],a.x+Math.cos(yaw)*dx+Math.sin(yaw)*z,base+y*Math.cos(roll),a.z-Math.sin(yaw)*dx+Math.cos(yaw)*z,yaw+(part==='front'?-previous.steer*.28:0),reduced?0:-previous.spin/y,roll);}if(a!==player&&a.id!==null)r.draw(seatedRider,a.x,base,a.z,yaw,0,roll);if(night>.22||a.braking||a===player&&(keys.has('brake')||keys.has('down')))r.draw(scooterBrake,a.x,base,a.z,yaw,0,roll);return;}
      if(!cinematic||!force&&distance>35+quality*20){r.draw(streetVehicleModel(a,color,variant),a.x,base,a.z,yaw);return;}
      const m=detailFor(a.vehicle||'car',color,variant),previous=carMotion.get(a)||{speed:a.speed||0,yaw:a.yaw||0,spin:0,steer:0,pitch:0,roll:0};
      const speed=a.speed||0,delta=Math.atan2(Math.sin(a.yaw-previous.yaw),Math.cos(a.yaw-previous.yaw)),accel=dt>0?(speed-previous.speed)/dt:0,steer=a.steer??clamp(delta/Math.max(dt,.016)*.65,-1,1);
      previous.spin+=speed*dt;previous.steer=lerp(previous.steer,steer,1-Math.exp(-dt*12));previous.pitch=lerp(previous.pitch,clamp(accel*.003,-.035,.04),1-Math.exp(-dt*7));previous.roll=lerp(previous.roll,-previous.steer*clamp(Math.abs(speed)*.002,0,a.vehicle==='scooter'?.13:.04),1-Math.exp(-dt*7));previous.speed=speed;previous.yaw=a.yaw;carMotion.set(a,previous);
      const roll=reduced?0:previous.roll,pitch=reduced?0:previous.pitch;
      for(const part of m.parts)r.draw(part,a.x,base,a.z,yaw,pitch,roll);
      for(const wheel of m.wheels){const x=a.x+Math.cos(yaw)*wheel.x+Math.sin(yaw)*wheel.z,z=a.z-Math.sin(yaw)*wheel.x+Math.cos(yaw)*wheel.z;r.draw(wheel.model,x,base+wheel.y,z,yaw+(wheel.steer?-previous.steer*.38:0),reduced?0:-previous.spin/wheel.r,roll);}
      r.draw(m.head,a.x,base,a.z,yaw,pitch,roll);
      if(night>.30||accel<-2.4||a.braking||a===player&&(keys.has('brake')||keys.has('down')))r.draw(m.brake,a.x,base,a.z,yaw,pitch,roll);
      const signal=m.indicators[previous.steer<0?0:1];if(signal&&Math.abs(previous.steer)>.34&&Math.floor(sim*3)%2===0)r.draw(signal,a.x,base,a.z,yaw,pitch,roll);
    }
    function scooterCockpit(){
      // One near-field model only: preserve curved surfaces instead of using the
      // world-detail reduction applied to distant scenery.
      const m=new Mesh(false);
      m.ellipsoid(0,1.15,-.72,.42,.28,.36,'#476F70',0,20,10);
      m.ellipsoid(0,1.30,-.68,.49,.16,.26,'#557F80',0,22,10);
      m.ellipsoid(0,1.35,-.67,.31,.13,.21,'#31484B',0,20,10);
      m.cylinder(0,1.413,-.63,.195,.043,'#26373A',32);
      m.cylinder(0,1.456,-.63,.171,.008,'#E4DDCD',32);
      for(let i=0;i<13;i++){
        const a=-PI*.80+i*PI*1.60/12,r=i%3===0?.143:.148;
        m.group(Math.sin(a)*r,-.63-Math.cos(a)*r,-a,()=>m.box(0,1.465,0,i%3===0?.016:.009,.006,i%3===0?.034:.022,'#425354'));
      }
      m.cylinder(0,1.466,-.63,.026,.009,'#586361',16);
      m.box(0,1.417,-.527,.105,.008,.038,'#3B4D4A');m.box(0,1.426,-.527,.066,.002,.021,'#89A5A1');
      const needle=new Mesh();needle.box(0,0,-.048,.012,.009,.119,'#D76C42',.25);
      m.ellipsoid(0,1.29,-.64,.55,.053,.045,'#818B89',0,18,8);
      for(const side of [-1,1]){
        m.ellipsoid(side*.34,1.29,-.65,.16,.095,.10,'#557D7C',0,18,8);
        m.ellipsoid(side*.47,1.31,-.62,.13,.047,.050,'#2B3232',0,16,8);
        for(let j=0;j<5;j++)m.ellipsoid(side*(.405+j*.031),1.31,-.62,.012,.049,.052,'#343B3A',0,12,6);
        m.ellipsoid(side*.46,1.365,-.62,.090,.061,.090,'#B98058',0,18,10);
        m.ellipsoid(side*.41,1.337,-.554,.035,.038,.061,'#BC835C',0,16,8);
        m.ellipsoid(side*.49,1.315,-.43,.082,.092,.23,'#C08B66',0,18,10);
        m.ellipsoid(side*.53,1.26,-.215,.094,.099,.20,'#506D79',0,18,10);
        m.ellipsoid(side*.51,1.278,-.35,.095,.10,.045,'#3D555C',0,16,8);
        m.ellipsoid(side*.42,1.351,-.745,.13,.015,.024,'#C6C5AF',0,16,6);
        m.cylinder(side*.445,1.37,-.79,.014,.276,'#737D7C',12);
        m.ellipsoid(side*.514,1.636,-.79,.105,.062,.025,'#364341',0,20,10);
        m.ellipsoid(side*.514,1.638,-.768,.090,.050,.010,'#B2C6C6',0,18,8);
        m.ellipsoid(side*.537,1.657,-.757,.041,.010,.003,'#D9E5DF',.12,12,5);
      }
      return {body:r.upload(m),needle:r.upload(needle)};
    }
    const cockpit=scooterCockpit();
    const riderArms=(()=>{const m=new Mesh(false);
      function limb(a,b,rx,ry,col){
        const d=b.map((v,i)=>v-a[i]),length=Math.hypot(...d),forward=d.map(v=>v/length);
        const right=[forward[2],0,-forward[0]],rlen=Math.hypot(...right)||1;for(let i=0;i<3;i++)right[i]/=rlen;
        const up=[forward[1]*right[2]-forward[2]*right[1],forward[2]*right[0]-forward[0]*right[2],forward[0]*right[1]-forward[1]*right[0]];
        const c=a.map((v,i)=>(v+b[i])*.5),start=m.data.length;
        m.ellipsoid(0,0,0,rx,ry,length*.52,col,0,20,10);
        for(let i=start;i<m.data.length;i+=10){const [x,y,z,nx,ny,nz]=m.data.slice(i,i+6);for(let k=0;k<3;k++){m.data[i+k]=c[k]+right[k]*x+up[k]*y+forward[k]*z;m.data[i+3+k]=right[k]*nx+up[k]*ny+forward[k]*nz;}}
      }
      // Grip centers measured from the textured source mesh in normalized GALI units.
      for(const grip of [[-.336,1.041,-.205],[.287,1.205,-.474]]){
        const side=Math.sign(grip[0]),wrist=[grip[0]+side*.018,grip[1]-.025,grip[2]+.065],cuff=[side*.43,grip[1]-.16,.11],elbow=[side*.48,grip[1]-.22,.37];
        limb(cuff,wrist,.065,.063,'#B98058');limb(elbow,cuff,.091,.084,'#506D79');
        limb(cuff,[cuff[0]+side*.011,cuff[1]-.015,cuff[2]+.055],.09,.085,'#3D555C');
        m.ellipsoid(grip[0],grip[1]+.034,grip[2]+.017,.063,.044,.064,'#BA865F',0,20,11);
        for(let j=0;j<4;j++)m.ellipsoid(grip[0]+(j-1.5)*.021,grip[1]-.012,grip[2]-.026,.013,.022,.034,'#B98058',0,12,7);
        m.ellipsoid(grip[0]-side*.055,grip[1]+.008,grip[2]+.015,.017,.031,.044,'#B98058',0,14,8);
      }return r.upload(m);
    })();
    const seatedRider=(()=>{const m=new Mesh(false),parts=humanParts('#6B866E','#B77D55','shirt','#303B43',false,true);
      appendModel(m,parts.body,0,-.045,.23);
      for(const side of [-1,1]){
        m.ellipsoid(side*.17,.83,.16,.095,.105,.25,'#303B43',0,12,6);
        m.ellipsoid(side*.20,.58,-.03,.083,.25,.087,'#303B43',0,12,6);
        m.ellipsoid(side*.20,.37,-.08,.079,.064,.12,'#594C41',0,12,6);
        m.ellipsoid(side*.235,1.23,.07,.076,.085,.22,'#6B866E',0,12,6);
        m.ellipsoid(side*.30,1.15,-.28,.059,.056,.23,'#B77D55',0,12,6);
      }
      // Half-face helmet, recognizable silhouette at traffic LOD.
      m.ellipsoid(0,1.77,.25,.155,.105,.145,'#4F5656',0,14,8);m.ellipsoid(0,1.74,.138,.144,.027,.075,'#343C3E',0,12,6);
      return r.upload(m);
    })();
    const shadow=new Mesh();if(cinematic){shadow.material='shadow';shadow.quad([-1.45,.015,-2.4],[1.45,.015,-2.4],[1.45,.015,2.4],[-1.45,.015,2.4],'#ffffff');}else shadow.ellipsoid(0,.009,0,1.02,.014,1.9,'#394749',0,14,3);const shadowModel=r.upload(shadow);
    const gateModel=new Mesh();for(const x of [-3.45,3.45]){gateModel.cylinder(x,0,0,.13,3.6,'#e7b74f',8);gateModel.box(x,3.45,0,.43,.30,.43,'#f8d875',1);}
    gateModel.box(0,3.5,0,7.15,.16,.16,'#efc15b',.4);for(let i=0;i<7;i++)gateModel.box(-3+i,.025,0,.84,.025,.35,i%2?'#243e44':'#ffe196');
    for(const z of [-2.0,2.0])for(const side of [-1,1])gateModel.quad([side*.1,.045,z],[side*1.65,.045,z+Math.sign(z)*.7],[side*1.65,.045,z+Math.sign(z)*1.05],[side*.1,.045,z+Math.sign(z)*.35],'#F3D16A',.6);
    const footShadow=new Mesh();if(cinematic){footShadow.material='shadow';footShadow.quad([-.52,.012,-.48],[.52,.012,-.48],[.52,.012,.48],[-.52,.012,.48],'#ffffff');}else footShadow.ellipsoid(.19,.01,-.12,.49,.017,.52,'#394b4e',0,14,4);const footShadowModel=r.upload(footShadow);
    const gate=r.upload(gateModel),litterModels=Object.fromEntries(['wrapper','cup','bag','bottle'].map(type=>[type,r.upload(litterMesh(type))]));
    const ring=new Mesh();for(let i=0;i<24;i++){const a=i*TAU/24,b=(i+1)*TAU/24;ring.quad([.39*Math.cos(a),.027,.39*Math.sin(a)],[.45*Math.cos(a),.027,.45*Math.sin(a)],[.45*Math.cos(b),.027,.45*Math.sin(b)],[.39*Math.cos(b),.027,.39*Math.sin(b)],'#7FDC95',.65);}const litterRing=r.upload(ring);
    const streetDog=(()=>{const m=new Mesh(true),tan='#b8865c';m.ellipsoid(0,.20,0,.22,.19,.43,tan,0,12,7);m.ellipsoid(.06,.26,-.37,.18,.17,.19,'#c79b6c',0,12,7);m.ellipsoid(.06,.19,-.53,.11,.085,.135,'#d3aa7b');m.ellipsoid(.06,.195,-.64,.055,.045,.055,'#352b26');for(const x of [-.08,.19])m.ellipsoid(x,.38,-.35,.055,.14,.07,'#8a5d39',0,8,5);for(const x of [-.16,.16])for(const z of [-.30,.25])m.ellipsoid(x,.085,z,.095,.07,.23,tan,0,9,5);m.ellipsoid(.22,.16,.42,.23,.075,.095,'#a47249',0,9,5);return r.upload(m);})();
    const signalLights=['#ee4433','#ffd36a','#63e782'].map(col=>{const m=new Mesh(true);m.ellipsoid(0,0,0,.13,.108,.055,col,1,10,6);return r.upload(m);});
    function signalColour(time,z){const t=(time+Math.abs(z)*.31)%16;return t<7?0:t<9?1:2;}
    const pigeons=(()=>{const body=new Mesh(true),wing=new Mesh();body.ellipsoid(0,0,0,.095,.09,.22,'#697B85',0,8,4);body.ellipsoid(0,.07,-.15,.068,.08,.08,'#60797C',0,7,4);body.tri([-.03,.06,-.21],[.03,.06,-.21],[0,.045,-.29],'#D6AB73');body.tri([-.07,0,.14],[.07,0,.14],[0,-.03,.29],'#4E5C67');wing.quad([0,.01,-.10],[.27,0,-.055],[.39,0,.13],[.05,0,.15],'#758692');wing.tri([.15,0,.06],[.35,0,.10],[.38,0,.15],'#46555F');return {body:r.upload(body),wing:r.upload(wing)};})();
    const steam=new Mesh();steam.material='steam';steam.quad([-.4,0,0],[.4,0,0],[.4,1.3,0],[-.4,1.3,0],'#ffffff');const steamModel=cinematic?r.upload(steam):null;
    function drawStreetAtmosphere(dt,night,quality){
      if(!cinematic)return;
      for(const [x,z,yaw] of [[9.4,-43,1.7],[-9.7,13,-1.1],[75.4,-13,.3],[87,79,2]])if(Math.hypot(x-player.x,z-player.z)<34&&clearAt(x,z,.45)&&roadDistance(x,z)>.5)r.draw(streetDog,x,.16,z,yaw,0,0,1+Math.sin(sim*1.6)*.012);
      for(const x of [-7.1,7.1])for(const z of [-51,-25,1])if(Math.hypot(x-player.x,z-player.z)<48){const color=signalColour(crowdClock,z);r.draw(signalLights[color],x,3.58+color*.25,z+.23,0);}
      if(env.festival&&env.festivalTheme==='rangpanchami'&&Math.hypot(player.x,player.z+60)<45){for(let i=0;i<5;i++){const x=-5.5+i*2.6,z=-58-Math.sin(sim*.55+i*.45)*.7;if(clearAt(x,z,.35)&&roadDistance(x,z)>.2)photoPerson({x,z,phase:sim+i},(i+8)%16,0);}}
      if(Math.hypot(player.x,player.z+57)<54){
        const count=quality>.8?6:3;for(let i=0;i<count;i++){const t=sim*.36+i*.53,x=Math.sin(t)*14+i*.46,z=-52+Math.cos(t)*6.2+i*.28,y=5.4+i*.24+Math.sin(t*2.4)*.6,yaw=Math.atan2(Math.cos(t)*14,-Math.sin(t)*-6.2),flap=reduced?0:Math.sin(sim*8+i*.9)*.65;r.draw(pigeons.body,x,y,z,-yaw);r.draw(pigeons.wing,x,y,z,-yaw,0,flap);r.draw(pigeons.wing,x,y,z,PI-yaw,0,-flap);}
      }
      const carts=night>.48?[...marketCarts,...nightCarts]:marketCarts;let n=0;
      for(const c of carts){if(n>=(quality>.8?6:3)||Math.hypot(player.x-c.x,player.z-c.z)>24)continue;n++;const face=Math.atan2(cam.eye[0]-c.x,cam.eye[2]-c.z),v=(sim*.52+n*.71)%1;r.draw(steamModel,c.x+Math.sin(c.yaw)*.22+Math.sin(sim*.4+n)*.11,1.35+v*.40,c.z+Math.cos(c.yaw)*.22,face,0,0,.58+v*.25);}
    }
    const pohaCoinModel=r.upload(pohaCoinMesh());
    const weaponModels=weapons.map((_,i)=>r.upload(blasterMesh(i))),targetModels=[r.upload(arcadeTargetMesh(true)),r.upload(arcadeTargetMesh(false))],rivalModel=r.upload(arenaRivalMesh()),arcadeFx={flash:r.upload(arcadeFxMesh('flash')),bolt:r.upload(arcadeFxMesh('bolt')),spark:r.upload(arcadeFxMesh('spark'))};
    const audio=gameAudio(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mountBlend=null,replay=null;
    let vehicleChoice='car',paint=0,plateText='',outfit=0,player=spawn(),parked=initialParking(),keys=new Set(),touch=new Set(),cameraYaw=0,pitch=.25,orbit=0,cam=null,race=null,bots=[],remotes=new Map(),last=0,sim=0,raf=0,paused=false,disposed=false,drag=null,lastBroadcast=0,lastHud=0,lastCount=null,waypoint='',dirty=true,found=new Set(),save=readSaved(),cleanAssist=false,soundEnabled=false,env={time:'auto',weather:'clear',festival:false,festivalTheme:'rangpanchami',radio:false,quality:'auto'},lastVoice=-20,photoRequested=false,pauseAt=0,talking=null,voicePlayer=null,lastOrbit=0,lastImpact=-1000,frameMs=16.7,qualityScale=1,frames=0,intro=null,lastPedestrianNotice=-1000;
    let cityTags=0,lastTagNotice=-Infinity,weaponIndex=0,armed=true,ammo=weapons.map(w=>w.capacity),aiming=false,aimPitch=0,triggerHeld=false,mouseLocked=false,lockPending=false,intentionalUnlock=false,screenRecoil=0,visualShots=[],score=0,eliminations=0,lastShot=-Infinity,flashUntil=0,lastDry=-Infinity,targets=arcadeTargets.map(t=>({...t,until:0})),rivals=arenaRivals.map(t=>({...t,px:t.x,pz:t.z,until:0,downAt:0}));
    let cityJob=null,peaceful=false,worldClock=0,period='morning',coinRun=null,policeAlertUntil=0,policeHeat={level:0,remaining:0,contact:0},incidentAt=-Infinity,lastAlarm=-Infinity,aimSince=-Infinity,eventClock=0,breakCount=0;
    const coinHud=$('gali-coin-hud'),coinHudCount=$('gali-coin-count'),coinHudTime=$('gali-coin-time');
    const eventHud=$('gali-event'),weaponPhoto=$('gali-weapon-photo'),policeHud=$('gali-police'),weaponHud=$('gali-weapon'),aimBtn=$('gali-aim'),fireBtn=$('gali-fire'),reloadBtn=$('gali-reload'),swapBtn=$('gali-swap'),reticle=$('gali-reticle');
    function equip(index){if(paused||race||player.vehicle!=='walk')return;triggerHeld=false;weaponIndex=index%weapons.length;armed=true;redraw();}
    const desktopMouse=!window.matchMedia('(pointer:coarse)').matches;
    host.dataset.mouseSupported=desktopMouse&&typeof canvas.requestPointerLock==='function'?'true':'false';
    host.dataset.mouseLocked='false';
    function stopAim(){aiming=false;triggerHeld=false;aimPitch=0;screenRecoil=0;}
    function releaseMouse(){lockPending=false;if(document.pointerLockElement===canvas){intentionalUnlock=true;document.exitPointerLock?.();}}
    function requestMouse(){
      if(!desktopMouse||disposed||paused||intro||talking||lockPending||document.pointerLockElement===canvas||typeof canvas.requestPointerLock!=='function')return;
      lockPending=true;host.dataset.mouseSupported='true';
      try{const result=canvas.requestPointerLock();if(result&&typeof result.then==='function')result.then(()=>{lockPending=false;if(disposed||paused||intro||talking)releaseMouse();},()=>{lockPending=false;});else lockPending=false;}catch{lockPending=false;}
    }
    function policeWarning(reason,incident=true){
      if(race||peaceful||inArcade(player))return;
      const patrol=pedestrians.some(p=>p.police&&!isDefeated(p)&&Math.hypot(p.x-player.x,p.z-player.z)<22);
      if(!patrol)return;
      policeAlertUntil=Date.now()+6500;
      if(incident&&crowdClock-incidentAt>1.35){incidentAt=crowdClock;policeHeat.level=Math.min(3,policeHeat.level+1);policeHeat.remaining=policeHeat.level===1?8:14;policeHeat.contact=0;}
      if(policeHud)setText(policeHud,policeHeat.level>=2?'POLICE · Arcade pursuit '+('●'.repeat(policeHeat.level)):reason);
    }
    function crowdAlarm(kind,night){
      const people=activePeople(night),near=people.filter(p=>Math.hypot(p.x-player.x,p.z-player.z)<(kind==='panic'?14:7));
      let count=0;for(const p of near)if(civilianAlarm(p,player,kind,near,night>.48?nightObstacles:[]))count++;
      if(count&&crowdClock-lastAlarm>2){lastAlarm=crowdClock;hooks.onNotice?.(kind==='panic'?'Arre bhiya! The crowd is moving away.':'Bhiya, aaram se! People are nervous.');}
    }
    function clearPatrol(){policeHeat={level:0,remaining:0,contact:0};policeAlertUntil=0;incidentAt=-Infinity;}
    function updatePolice(dt,night){
      policeHeatStep(policeHeat,dt);
      const extra=night>.48?nightObstacles:[];
      const chasing=!race&&policeHeat.level>=2;
      const available=pedestrians.filter(p=>p.police&&!p.reaction);
      const responders=chasing?available.filter(p=>Math.hypot(p.x-player.x,p.z-player.z)<22).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z)).slice(0,policeHeat.level===3?2:1):[];
      let contact=false;
      for(const p of available){
        if(responders.includes(p)){p.pursuing=true;patrolApproach(p,player,dt,extra);if(Math.hypot(p.x-player.x,p.z-player.z)<1.55&&Math.abs(player.speed)<2.2)contact=true;}
        else if(p.pursuing){
          const home=pathPose(p.path,p.distance);
          if(Math.hypot(p.x-home.x,p.z-home.z)<.4){Object.assign(p,home);p.pursuing=false;}
          else patrolApproach(p,home,dt,extra);
        }
      }
      policeHeat.contact=contact?policeHeat.contact+dt:Math.max(0,policeHeat.contact-dt*2);
      if(chasing&&policeHeat.contact>.85){
        stopAim();stopTalk();coinRun=null;clearKeys();clearPatrol();
        if(player.vehicle!=='walk')parked={x:player.x,z:player.z,yaw:player.yaw};
        player={...spawn()};cameraYaw=0;cam=null;mountBlend=null;hooks.onNotice?.('Arcade patrol stopped you · restart at Rajwada.');audio.chime();redraw();
      }
    }
    function canPulse(){return player.vehicle==='walk'&&!paused&&!race&&!intro&&!talking&&!peaceful&&!cityJob;}
    function startAim(){if(!canPulse())return false;armed=true;if(!aiming){aimPitch=0;aimSince=crowdClock;}aiming=true;redraw();return true;}
    function aim(){if(!canPulse())return;if(aiming)stopAim();else startAim();redraw();}
    function currentRivals(){return rivals.map(t=>({...t,x:t.px,z:t.pz}));}
    function activeHit(){if(!canPulse())return null;if(inArcade(player))return arenaHit(player,cameraYaw,aimPitch,currentRivals(),targets);const night=cityLight(env.time,Date.now(),sim).night;return cityPulseHit(player,cameraYaw,aimPitch,activePeople(night).filter(p=>!p.police&&Math.hypot(p.x-player.x,p.z-player.z)<12),night>.48?nightObstacles:[]);}
    function reload(){if(!canPulse())return;ammo[weaponIndex]=weapons[weaponIndex].capacity;audio.chime();redraw();}
    function fire(inFrame=false){
      if(!canPulse()||!armed||!aiming||(player.jumpY||0)>.13)return;
      const now=Date.now(),w=weapons[weaponIndex];if(now-lastShot<w.cooldown)return;
      if(ammo[weaponIndex]<=0){if(now-lastDry>900){lastDry=now;hooks.onNotice?.('Reload · X');}return;}
      ammo[weaponIndex]--;lastShot=now;flashUntil=now+90;screenRecoil=reduced?0:Math.min(.09,screenRecoil+.036);audio.blaster();if(!inArcade(player))policeWarning('POLICE PATROL · Stop the disturbance, bhiya!');
      const hit=activeHit(),hitPoint=hit?(hit.kind==='resident'?hit.point:hit.kind==='rival'?currentRivals()[hit.index]:targets[hit.index]):null,visual=inArcade(player)?arcadeVisual(player,cameraYaw,aimPitch,hitPoint):cityPulseVisual(player,cameraYaw,aimPitch,hitPoint);
      if(visual){visualShots.push({...visual,at:now});if(visualShots.length>6)visualShots.shift();}
      if(hit){if(hit.kind==='resident'){if(cityPulseReaction(hit.actor,player)){cityTags++;if(now-lastTagNotice>1800){lastTagNotice=now;hooks.onNotice?.('NPC defeated · fictional game');}}}else{if(hit.kind==='rival'){const t=rivals[hit.index];t.until=now+3400;t.downAt=now;eliminations++;}else targets[hit.index].until=now+1500;score++;audio.chime();}}
      if(!inArcade(player)){
        crowdAlarm('panic',cityLight(env.time,now,sim).night);
      }
      if(inFrame)dirty=true;else redraw();
    }
    try{found=new Set(JSON.parse(localStorage.getItem('vansh-lab-rooms')||'[]'));}catch{}
    const saveProgress=()=>{try{localStorage.setItem('gali-progress-v4',JSON.stringify(save));}catch{}};
    function gameProgress(){return {coins:save.coins,coinBest:save.coinBest,passport:save.passport.length,deliveries:save.deliveries,autoTrips:save.autoTrips,cricketBest:save.cricketBest,foodTasted:save.tasted.length,totalFood:Object.keys(snacks).length,brokenProps:breakCount,cleaned:save.cleaned.length,totalLitter:litter.length,ghosts:Object.fromEntries(Object.entries(save.ghosts).map(([k,v])=>[k,v.time])),records:Object.fromEntries(Object.entries(save.records).filter(([k])=>k.startsWith('rajwada:')||k.startsWith('scooter:')).map(([k,v])=>[k,v.time]))};}
    function reportProgress(){hooks.onProgress?.(gameProgress());}
    function speak(id,ambient=false,radio=false){
      const char=destinations.find(p=>p.id===id&&(p.kind==='npc'||p.kind==='shop'));
      if(!soundEnabled||!char)return;
      if(ambient&&(voicePlayer&&!voicePlayer.paused||window.speechSynthesis?.speaking))return;
      if(voicePlayer){voicePlayer.pause();voicePlayer=null;}
      if(char.recording){window.speechSynthesis?.cancel();const a=new Audio('/gali-voices/'+char.recording+'.mp3');a.preload='none';a.volume=radio?.55:ambient?clamp(.43-Math.hypot(char.x-player.x,char.z-player.z)*.023,.1,.43):.84;voicePlayer=a;a.play().catch(()=>{if(voicePlayer===a)voicePlayer=null;});return;}
      if(!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;
      const synth=window.speechSynthesis;if(ambient&&synth.speaking)return;if(!ambient)synth.cancel();const voice=new SpeechSynthesisUtterance(char.voice);voice.lang='hi-IN';
      const voices=synth.getVoices(),hindi=voices.find(v=>v.lang.toLowerCase()==='hi-in')||voices.find(v=>v.lang.toLowerCase().startsWith('hi'));if(hindi)voice.voice=hindi;
      voice.pitch=char.pitch||1;voice.rate=char.rate||1;voice.volume=radio?.55:ambient?clamp(.43-Math.hypot(char.x-player.x,char.z-player.z)*.023,.1,.43):.85;try{synth.speak(voice);}catch{}
    }
    const radioLines=['भियाओ, आप सुन रिये हो गली एफ एम। अपना इंदौर, अपनी गलियाँ।','राजवाड़े की धूप हो या सराफे की रात, आज अपन आराम से शहर घूमेंगे।','पहले पोहे जलेबी, फिर लंबी राइड। और हाँ, इंदौर साफ रखना भिया!','गुलावट की तरफ़ जाओ तो थोड़ा रुकना। कमल और हवा का मज़ा लेना।'];
    let radioIndex=0;
    function radioHost(){
      const synth=window.speechSynthesis;if(!synth||typeof SpeechSynthesisUtterance==='undefined'||voicePlayer&&!voicePlayer.paused||synth.speaking)return false;
      const line=new SpeechSynthesisUtterance(radioLines[radioIndex++%radioLines.length]);line.lang='hi-IN';line.rate=.96;line.pitch=.97;line.volume=.54;const available=synth.getVoices().find(v=>v.lang.toLowerCase().startsWith('hi'));if(!available)return false;line.voice=available;
      try{synth.speak(line);return true;}catch{return false;}
    }
    function guideCleanup(){const next=nearestLitter(player,save.cleaned);if(next){waypoint=next.id;cleanAssist=true;}else{waypoint='';cleanAssist=false;}return next;}
    function startCleanup(){if(race)return false;stopActivity();stopTalk();const next=guideCleanup();hooks.onNotice?.(next?'Walk to the marked litter and press E. Pick up all six in any order.':'Shabash, bhiya! All six pieces of litter are cleared.');redraw();return !!next;}
    function resetCleanup(){if(race||save.cleaned.length<litter.length)return false;save.cleaned=[];saveProgress();reportProgress();startCleanup();return true;}
    function pickUp(p){if(!collectLitter(player,save.cleaned,p.id))return false;saveProgress();reportProgress();audio.chime();if(cleanAssist)guideCleanup();else if(waypoint===p.id)waypoint='';hooks.onNotice?.(save.cleaned.length===litter.length?'Shabash, bhiya! Indore is clean — 6/6!':'Litter picked up · '+save.cleaned.length+'/'+litter.length+' cleaned');redraw();return true;}
    function tasteFood(id){if(race&&!race.cruise||!talking||talking.id!==id||!snacks[id])return false;
      if(!save.tasted.includes(id)){save.tasted.push(id);saveProgress();reportProgress();}
      audio.chime();hooks.onNotice?.(snacks[id].name+' · '+snacks[id].line+' · Food diary '+save.tasted.length+'/'+Object.keys(snacks).length);stopTalk();redraw();return true;}
    function startNightTour(){if(race)return;stopTalk();player={...spawn(),x:-34,z:-62.5};parked={x:-32,z:-50,yaw:0};cameraYaw=0;cam=null;cleanAssist=false;waypoint='sarafa';clearKeys();setEnvironment({time:'night'});redraw();}
    function setEnvironment(change){env={...env,...change};host.dataset.look='malwa-dream';if(change.quality)qualityScale=change.quality==='battery'?.65:1;host.dataset.weather=env.weather;host.dataset.festival=env.festival?env.festivalTheme||'rangpanchami':'false';hooks.onEnvironment?.(env);redraw();}
    function vehicleModel(v,color=0){return v==='auto'?auto:v==='scooter'?scooter:v==='sport'?sportModels[color%sportModels.length]:carModels[color%carModels.length];}
    const introShots=[
      {duration:3.4,label:'RAJWADA · THE OLD CITY',from:[5,9,-43],to:[-2.5,4.5,-56],look:[0,6.4,-76]},
      {duration:2.8,label:'SARAFA · THE GALIS',from:[-33,3.2,-55],to:[-34,2.45,-62],look:[-34,2.1,-78]},
      {duration:2.8,label:'KRISHNAPURA · THE RIVERFRONT',from:[29,7,-59],to:[33.5,3.9,-73],look:[47,3.4,-73]},
      {duration:2.5,label:'GULAWAT · LOTUS VALLEY',from:[64,7,59],to:[69,4.6,66],look:[81,1,69.5]}
    ];
    function startIntro(){if(reduced)return false;stopTalk();stopAim();releaseMouse();paused=true;clearKeys();intro={time:0,started:null,index:-1};cam=null;host.dataset.intro='true';redraw();return true;}
    function skipIntro(){if(!intro)return;intro=null;host.dataset.intro='false';cam=null;last=0;hooks.onIntroEnd?.();redraw();}
    function stopActivity(){
      if(!cityJob&&!peaceful)return;cityJob=null;peaceful=false;waypoint='';if(audio.setRideHome)audio.setRideHome(false);redraw();
    }
    function startActivity(kind){
      if(race||intro)return false;
      stopActivity();stopTalk();stopAim();clearPatrol();coinRun=null;cleanAssist=false;clearKeys();
      if(kind==='home'){
        peaceful=true;setEnvironment({time:'evening',weather:'clear'});audio.setRideHome?.(true);hooks.onNotice?.('Ride home · No objectives. Just Indore.');
      }else if(kind==='passport'){
        peaceful=false;hooks.onNotice?.('City passport · Explore five old-city and countryside landmarks on foot to collect stamps.');
      }else if(kind==='cricket'){
        // An optional visit at the actual cricket site, never teleport the player.
        cityJob={kind,index:0,score:0,elapsed:0,hit:false};waypoint='cricket';hooks.onNotice?.('Gully cricket · Walk to the cricket ground and press E to bat.');
      }else if(cityJobStops[kind]){
        cityJob={kind,index:0,elapsed:0};setGarage(kind==='delivery'?'scooter':'auto',2);hooks.onNotice?.((kind==='delivery'?'Nashta delivery':'Auto ride')+' · Follow the marked stops and slow down to complete them.');
      }else return false;
      setPaused(false);if(kind==='home'){setGarage('scooter',2);if(player.vehicle==='walk')toggleCar();}else if(cityJobStops[kind]&&player.vehicle==='walk')toggleCar();
      redraw();return true;
    }
    function activityTarget(){
      if(!cityJob)return null;if(cityJob.kind==='cricket')return cricketPitch;return cityJobStops[cityJob.kind]?.[cityJob.index]||null;
    }
    function stepActivity(dt){
      if(race&&!race.cruise)return;
      if(player.vehicle==='walk'&&!race&&Math.abs(player.speed)<6){
        const stamp=cityPassport.find(p=>!save.passport.includes(p.id)&&Math.hypot(p.x-player.x,p.z-player.z)<3.5);
        if(stamp){save.passport.push(stamp.id);saveProgress();reportProgress();audio.chime();hooks.onNotice?.('City passport · '+stamp.name+' · '+save.passport.length+'/5');}
      }
      if(!cityJob)return;
      if(cityJob.kind==='cricket'){
        if(!cityJob.active)return;
        if(player.vehicle!=='walk'||Math.hypot(player.x-cityJob.x,player.z-cityJob.z)>4){cityJob.active=false;cityJob.elapsed=0;return;}
        cityJob.elapsed+=dt;
        if(cityJob.elapsed>=2.5){cityJob.index++;cityJob.elapsed=0;cityJob.hit=false;if(cityJob.index>=6){save.cricketBest=Math.max(save.cricketBest,cityJob.score);saveProgress();reportProgress();hooks.onNotice?.('Over complete · '+cityJob.score+' runs · Best '+save.cricketBest);cityJob=null;waypoint='';}}
        return;
      }
      if(jobStopReached(cityJob,player)){
        const stop=activityTarget();cityJob.index++;audio.chime();
        if(cityJob.index>=cityJobStops[cityJob.kind].length){
          if(cityJob.kind==='delivery')save.deliveries++;else save.autoTrips++;
          saveProgress();reportProgress();hooks.onNotice?.(cityJob.kind==='delivery'?'Nashta delivered · Shabash bhiya!':'Passenger dropped off · Shabash bhiya!');
          cityJob=null;waypoint='';
        }else hooks.onNotice?.(stop.name+' · Next stop: '+activityTarget().name);
      }
    }
    function cricketInteract(){
      const ground=cricketPitch;if(!cityJob||cityJob.kind!=='cricket'||player.vehicle!=='walk'||Math.hypot(player.x-ground.x,player.z-ground.z)>3.0||roadDistance(player.x,player.z)<.3)return false;
      if(!cityJob.active){cityJob.active=true;cityJob.x=player.x;cityJob.z=player.z;cityJob.elapsed=0;cityJob.hit=false;stopAim();hooks.onNotice?.('Batting · Press E when the marker reaches the golden zone. Six balls.');return true;}
      if(cityJob.hit)return true;
      cityJob.hit=true;const runs=cricketShot(cityJob.elapsed/2.5);cityJob.score+=runs;hooks.onNotice?.(runs===6?'SIX! Kantaap, bhiya!':runs?'+2 runs':'Dot ball · Try the next one');if(runs)audio.coin();return true;
    }
    function startCoinRun(){
      if(race||intro)return false;stopActivity();stopTalk();stopAim();setGarage('scooter',2);
      player={...spawn(),...pohaSpawn,vehicle:'scooter',speed:0,vx:0,vz:0,nitro:1};parked={x:player.x,z:player.z,yaw:player.yaw};cameraYaw=player.yaw;orbit=0;cam=null;mountBlend=null;waypoint='';cleanAssist=false;coinRun={collected:new Set(),elapsed:0,finish:0};
      setPaused(false);hooks.onNotice?.('Poha Gali · Collect the '+pohaCoins.length+' coins. H to honk, brake at corners.');audio.chime();redraw();return true;
    }
    function stepCoins(dt){
      if(race||player.vehicle!=='scooter'||!inPoha(player))return;
      if(!coinRun){coinRun={collected:new Set(),elapsed:0,finish:0};hooks.onNotice?.('Poha Gali · Collect coins as you ride.');}if(coinRun.finish)return;
      coinRun.elapsed+=dt*1000;
      const hits=collectPoha(player,coinRun.collected);
      if(hits.length){save.coins+=hits.length;audio.coin();if(coinRun.collected.size===pohaCoins.length){coinRun.finish=Math.max(1,Math.round(coinRun.elapsed));const best=!save.coinBest||coinRun.finish<save.coinBest;if(best)save.coinBest=coinRun.finish;hooks.onNotice?.('Shabash bhiya! All '+pohaCoins.length+' coins · '+(coinRun.finish/1000).toFixed(1)+'s'+(best?' · New best!':''));}saveProgress();reportProgress();dirty=true;}
    }
    function rideScooter(){if(race||intro)return false;setGarage('scooter',2);if(player.vehicle==='walk')toggleCar();else {cam=null;orbit=0;}return player.vehicle==='scooter';}
    function setGarage(v,c){if(race&&!race.cruise||!['car','sport','scooter','auto'].includes(v))return;vehicleChoice=v;paint=clamp(Number(c)||0,0,carModels.length-1);if(v==='scooter')r.setPlate?.(paint,plateText);if(player.vehicle!=='walk'){if(player.vehicle!==v){cam=null;mountBlend=null;}player.vehicle=v;player.speed=0;player.vx=player.vz=0;}redraw();}
    function setPlate(value){plateText=String(value||'').replace(/[^A-Z0-9 ]/gi,'').toUpperCase().slice(0,9);r.setPlate?.(paint,plateText);redraw();}
    function capturePhoto(options){if(disposed||replay||race&&!race.cruise)return;const wasPaused=paused;setPaused(true);photoRequested={...(options&&typeof options==='object'?options:{}),wasPaused};redraw();}
    function savePhoto(options){
      const filters={natural:'none',warm:'sepia(.19) saturate(1.16) contrast(1.04)',film:'contrast(1.14) saturate(.88)',mono:'grayscale(1) contrast(1.12)'};
      const filter=filters[options.filter]||'none';if(filter==='none')return canvas.toDataURL('image/jpeg',.90);
      const image=document.createElement('canvas');image.width=canvas.width;image.height=canvas.height;const c=image.getContext('2d');if(!c)return canvas.toDataURL('image/jpeg',.90);
      c.filter=filter;c.drawImage(canvas,0,0);return image.toDataURL('image/jpeg',.90);
    }
    // Export a real 3D camera reconstruction of the recorded path. Only the
    // rider trajectory is replayed; surrounding traffic is not a recorded event log.
    function recordReplay(trace,course){
      if(disposed||replay||!validRideTrace(trace)||typeof MediaRecorder==='undefined'||typeof canvas.captureStream!=='function')return Promise.reject(Error('3D video export is not supported on this device.'));
      if(!paused)return Promise.reject(Error('Pause on the finish screen before exporting.'));
      return new Promise((resolve,reject)=>{
        let stream,recorder;
        try{stream=canvas.captureStream(24);const mime=['video/webm;codecs=vp8','video/mp4','video/webm'].find(x=>MediaRecorder.isTypeSupported?.(x));recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:1800000});}
        catch(e){stream?.getTracks().forEach(t=>t.stop());reject(e);return;}
        const session={trace,vehicle:course==='scooter'?'scooter':'car',started:null,duration:10000,recorder,stream,chunks:[],resolve,reject,original:cam,cancelled:false};replay=session;
        recorder.ondataavailable=e=>{if(e.data.size)session.chunks.push(e.data);};
        recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(replay===session){replay=null;cam=session.original;redraw();}if(session.cancelled){reject(Error('Replay recording cancelled.'));return;}const blob=new Blob(session.chunks,{type:recorder.mimeType||'video/webm'});if(blob.size)resolve(blob);else reject(Error('No video frames were captured.'));};
        recorder.onerror=()=>{session.cancelled=true;if(recorder.state!=='inactive')recorder.stop();else{stream.getTracks().forEach(t=>t.stop());if(replay===session)replay=null;reject(Error('Video recording failed.'));}};
        redraw();
      });
    }
    function cancelReplay(){if(!replay)return;const s=replay;s.cancelled=true;if(s.recorder.state!=='inactive')s.recorder.stop();else{s.stream.getTracks().forEach(t=>t.stop());replay=null;s.reject(Error('Replay recording cancelled.'));}cam=s.original;}
    function localInteraction(){const trash=player.vehicle==='walk'?nearestLitter(player,save.cleaned,2.4):null;if(trash)return trash;let best=null,dist=player.vehicle==='walk'?4.3:5.7;for(const p of destinations){if(p.kind==='collect'||p.kind==='shop'&&player.vehicle!=='walk'||p.kind==='npc'&&(isDefeated(p)||p.reaction?.kind==='panic'))continue;const d=Math.hypot(p.doorX-player.x,p.doorZ-player.z);if(d<dist&&(p.kind!=='shop'||clearPersonPath(player.x,player.z,p.doorX,p.doorZ,[],.28))){best=p;dist=d;}}return best;}
    const breakables=streetProps.map(p=>({...p,brokenAt:null}));
    const propModels={};for(const kind of ['crate','box','bin']){
      const m=new Mesh(true),col=kind==='crate'?'#998364':kind==='box'?'#B29A70':'#45746A';
      m.box(0,.34,0,.66,.62,.62,col);m.box(0,.68,0,.72,.08,.67,kind==='bin'?'#254B4A':'#D2BE98');
      if(kind==='crate')for(const y of [.13,.33,.53])m.box(0,y,-.32,.64,.075,.04,'#6E5942');
      if(kind==='box')m.box(0,.70,0,.12,.016,.62,'#D9C9A2');
      propModels[kind]=r.upload(m);
    }
    const fragment=(()=>{const m=new Mesh(true);m.box(0,0,0,.22,.07,.14,'#9F8967');return r.upload(m);})();
    const puddleModel=(()=>{const m=new Mesh(true);m.ellipsoid(0,0,0,.75,.009,.34,'#597B80',.06,12,3);m.quad([-.55,.013,0],[.41,.013,-.05],[.49,.013,.01],[-.48,.013,.045],'#9AB5BB',.08);return r.upload(m);})();
    const eventBall=(()=>{const m=new Mesh(true);m.ellipsoid(0,0,0,.085,.085,.085,'#D88B5D',0,10,6);return r.upload(m);})();
    const puddleSites=[];for(const x of [-70,-34,0,34,70])for(const z of [-44,-18,8,34,60])if(clearAt(x+2.5,z,.9)&&drivableAt(x+2.5,z,.6))puddleSites.push({x:x+2.5,z});
    function nearestProp(){if(player.vehicle!=='walk')return null;return breakables.find(p=>p.brokenAt==null&&Math.hypot(p.x-player.x,p.z-player.z)<1.25&&clearPersonPath(player.x,player.z,p.x,p.z,[],.28))||null;}
    function breakProp(p){if(p.brokenAt!=null)return false;p.brokenAt=crowdClock;breakCount++;audio.hit(3.1);hooks.onNotice?.('Street prop broken · '+breakCount);reportProgress();return true;}
    function propColliders(){return breakables.filter(p=>p.brokenAt==null&&Math.hypot(p.x-player.x,p.z-player.z)<12).map(p=>({...p,vehicle:'prop',onHit:s=>s>1.25&&breakProp(p)}));}
    function updateProps(){for(const p of breakables)if(p.brokenAt!=null&&crowdClock-p.brokenAt>15&&Math.hypot(p.x-player.x,p.z-player.z)>9)p.brokenAt=null;}
    const umbrellas=['#456b7c','#a76645','#8b5665'].map(col=>{
      const m=new Mesh(true);m.cylinder(0,0,0,.025,.88,'#5b5750',6);for(let i=0;i<10;i++){const a=i*TAU/10,b=(i+1)*TAU/10;m.tri([0,1.12,0],[Math.cos(a)*.61,.85,Math.sin(a)*.61],[Math.cos(b)*.61,.85,Math.sin(b)*.61],i%2?col:'#c9ad88');}return r.upload(m);
    });
    const cricketBat=(()=>{const m=new Mesh(true);m.box(0,.02,0,.085,.60,.035,'#bd985e');m.cylinder(0,.61,0,.027,.24,'#3f594b',8);return r.upload(m);})();
    function drawLivingCity(night,quality){
      if(env.weather==='rain'){
        let n=0;for(const p of pedestrians){if(p.police||p.reaction||p.index%3!==0||Math.hypot(p.x-player.x,p.z-player.z)>26)continue;if(n++>=(quality>.77?13:7))break;r.draw(umbrellas[p.index%3],p.x,1.34,p.z,-p.yaw);}
      }
      if(cityJob?.kind==='cricket'&&cityJob.active){
        const x=cityJob.x,z=cityJob.z,t=clamp(cityJob.elapsed/2.5,0,1);
        r.draw(cricketBat,x+.56,.8,z-.05,player.yaw,cityJob.hit?-1.12:.27,.18);
        if(!cityJob.hit)r.draw(eventBall,x+.20,.30+Math.sin(t*PI)*.85,z-3.6+3.6*t);
      }
      for(const p of breakables){if(Math.hypot(p.x-player.x,p.z-player.z)>45)continue;if(p.brokenAt==null)r.draw(propModels[p.type],p.x,.16,p.z,p.yaw);else{const t=crowdClock-p.brokenAt;if(t<5)for(let i=0;i<4;i++){const a=p.yaw+i*PI/2,d=Math.min(1,t*2)*(.35+i*.10);r.draw(fragment,p.x+Math.sin(a)*d,.19+(reduced?0:Math.max(0,Math.sin(Math.min(1,t)*PI)*.55)),p.z+Math.cos(a)*d,a,reduced?0:t*3,0);}}}
      if(env.weather==='rain')for(const p of puddleSites)if(Math.hypot(p.x-player.x,p.z-player.z)<(quality>.7?37:24))r.draw(puddleModel,p.x,.18,p.z,p.z*.07);
      const event=cityEventAt(eventClock,env),distance=Math.hypot(event.x-player.x,event.z-player.z);
      if(distance>32)return;
      const n=quality>.75?5:3;
      for(let i=0;i<n;i++){
        const a=i*TAU/n,t=eventClock*.28+i,x=event.x+Math.sin(a)*(1.0+.5*Math.sin(t)),z=event.z+Math.cos(a)*(1.0+.5*Math.sin(t));
        if(!clearAt(x,z,.38)||roadDistance(x,z)<.2)continue;
        const look=(i+7)%characters.length;
        if(!r.drawResident?.(x,z,a+PI,look,.35,reduced?0:eventClock*2+i*.7,event.id==='festival'?.5:.1,event.id==='festival'?1.2:.65,.97,false))r.draw(npcModels[look],x,.16,z,a+PI,0,0,.97);
      }
      if(event.id==='cricket')r.draw(eventBall,event.x+.8*Math.sin(eventClock*2),.25+(reduced?0:Math.abs(Math.sin(eventClock*3))*.75),event.z+.7*Math.cos(eventClock*2));
    }
    const bicycleModel=r.upload(parkedBicycle());
    const streetParked=[{x:-8.9,z:53,yaw:-PI/2,vehicle:'auto',speed:0,id:null,color:2},{x:9.8,z:17,yaw:-PI/2,vehicle:'scooter',speed:0,id:null,color:2},...[
      [-10.5,-34,1],[10.5,-14,3],[63.8,-34,4],[76.2,21,0],[-76.2,45,5],[-28.5,-14,2]
    ].filter(([x,z])=>clearAt(x,z,1.35)&&roadDistance(x,z)>1.3).map(([x,z,color],i)=>({x,z,yaw:i%2?PI:0,vehicle:'scooter',speed:0,id:null,color})),...[
      [-28.5,-34],[28.5,21],[-63.8,40],[76.2,-8]
    ].filter(([x,z])=>clearAt(x,z,1.2)&&roadDistance(x,z)>1.2).map(([x,z],i)=>({x,z,yaw:i%2?PI:0,vehicle:'bicycle',speed:0,id:null}))];

    const traffic=Array.from({length:10},(_,i)=>{const path=trafficRoutes[i%4],distance=i*19.7%path.total;return {id:i,model:[auto,carModels[2],scooter,carModels[4],carModels[1],bus,waste][i%7],vehicle:['auto','car','scooter','car','car','bus','waste'][i%7],path,distance,speed:0,cruise:5.2+i%4*1.0,radius:i%7===2?.9:i%7>=5?2.15:1.35,...pathPose(path,distance)};});

    const pedestrians=walkPaths.flatMap((path,j)=>{
      const count=clamp(Math.floor(path.total/6.7),3,8);
      return Array.from({length:count},(_,i)=>{const index=j*11+i,distance=(i+.34)*path.total/count;return {path,distance,pace:.82+(index%4)*.14,speed:0,phase:index*.8,index,skinIndex:index%characters.length,police:i===0&&[0,3,12,21,26].includes(j),activity:'walk',...pathPose(path,distance)};});
    });
    const pedestrianGroups=new Map();for(const p of pedestrians){if(!pedestrianGroups.has(p.path))pedestrianGroups.set(p.path,[]);pedestrianGroups.get(p.path).push(p);}
    function stopTalk(){if(talking){talking=null;hooks.onNPC?.(null);}if(voicePlayer){voicePlayer.pause();voicePlayer=null;}window.speechSynthesis?.cancel();}
    function peopleForCollision(night){
      return [...characters,...pedestrians,...localActors].filter(p=>(!p.nightOnly||night>.48)&&canCollideWithPerson(p)&&Math.hypot(player.x-p.x,player.z-p.z)<12).map(p=>{
        const pose=pedestrianReactionPose(p);
        return {x:pose.x,z:pose.z,vehicle:'walk',speed:p.speed||0,yaw:p.yaw||0,onHit:(speed,nx,nz)=>{
          if(pedestrianHit(p,speed,nx,nz,night>.48?nightObstacles:[],player.vehicle)){
            const now=Date.now();if(now-lastPedestrianNotice>1450){lastPedestrianNotice=now;streetComplaint(p);policeWarning('POLICE PATROL · Aaraam se gaadi chalao!');}
            return !!p.reaction.fall;
          }
          return false;
        }};
      });
    }
    let yieldScan=0,hornUntil=0,crowdClock=0;
    function updateCrowd(dt,night){
      crowdClock+=dt;eventClock+=dt;updateProps();
      const vehicle={...player,crowdHolding:crowdClock<hornUntil||keys.has('up')||touch.has('up')};
      for(const p of [...characters,...pedestrians,...localActors])advancePedestrianReaction(p,dt,vehicle);
      yieldScan-=dt;
      if(yieldScan<=0){yieldScan=.15;const pushing=keys.has('up')||touch.has('up'),horn=crowdClock<hornUntil;
        if(!race&&aiming&&!inArcade(player)&&crowdClock-aimSince>1.25){crowdAlarm('wary',night);if(crowdClock-aimSince>2&&policeHeat.level===0)policeWarning('POLICE PATROL · Please lower the equipment.');}
        if(player.vehicle!=='walk'&&(horn||pushing||Math.abs(player.speed)>.6)){
          const people=activePeople(night),v=pushing&&Math.abs(player.speed)<.6?{...player,speed:.8}:player,near=people.filter(p=>Math.hypot(p.x-player.x,p.z-player.z)<13).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));
          for(const p of near)pedestrianYield(p,v,horn,people,night>.48?nightObstacles:[]);
        }
      }
    }
    function updateTraffic(dt,night){
      const parkedActors=[...streetParked,...(player.vehicle==='walk'?[{...parked,vehicle:vehicleChoice,speed:0}]:[])];
      const roadWalkers=pedestrians.filter(p=>canCollideWithPerson(p)&&roadDistance(p.x,p.z)<.6).map(p=>({...pedestrianReactionPose(p),vehicle:'walk',speed:p.speed,yaw:p.yaw}));
      for(const t of traffic){
        const walkers=roadWalkers.filter(p=>Math.hypot(p.x-t.x,p.z-t.z)<11);
        const others=[player,...parkedActors,...bots,...traffic.filter(o=>o!==t),...walkers].filter(o=>Math.hypot(o.x-t.x,o.z-t.z)<16);
        let target=t.desired??t.cruise*(race?.mode==='solo'?.72:1);
        t.scan=(t.scan||0)-dt;if(t.scan<=0){t.scan=.08;target=t.cruise*(race?.mode==='solo'?.72:1)*(env.weather==='rain'?.78:1)*(period==='evening'?.83:period==='night'?.90:1);
        // Look along the curved path, not just at a single point ahead.
        const horizon=4+t.speed*t.speed/7;
        if((!race||race.cruise)&&Math.abs(t.x)<4&&Math.abs(Math.cos(t.yaw))>.75){for(const z of [-51,-25,1]){const distance=(t.z-z)*Math.cos(t.yaw);if(distance>.35&&distance<horizon&&signalColour(crowdClock,z)===0)target=Math.min(target,Math.sqrt(6*Math.max(0,distance-.6)));}}
        for(let d=.65;d<=horizon;d+=.75){
          const pose={...t,...pathPose(t.path,t.distance+d)};
          if(others.some(o=>bodyContact(pose,o))){target=Math.min(target,Math.sqrt(7*Math.max(0,d-1.4)));break;}
        }t.desired=target;}
        t.braking=target<t.speed-.35;t.speed=approach(t.speed,target,dt*(target<t.speed?5.5:2.8));
        const next=(t.distance+t.speed*dt)%t.path.total,pose=pathPose(t.path,next);
        if(!others.some(o=>bodyContact({...t,...pose},o))){t.distance=next;Object.assign(t,pose);}else t.speed=0;
      }
      // Route-local queues prevent scanning every resident for every other resident.
      const nearVehicles=[...traffic,...streetParked];
      for(const p of pedestrians)if(!p.pursuing)pedestrianStep(p,dt,crowdClock,player,nearVehicles.filter(t=>Math.hypot(t.x-p.x,t.z-p.z)<5),pedestrianGroups.get(p.path));
      updatePolice(dt,night);

    }

    let complaintIndex=0;
    const complaints=[
      ['Abe bhiya, andha hai kya? Dekh ke chala!','अबे भिया, अंधा है क्या? देख के चला!'],
      ['Arre oye! Gaadi chalana aata hai ki ni?','अरे ओए! गाड़ी चलाना आता है कि नी?'],
      ['Bhiya, dimaag ghar pe rakh ke aaya kya?','भिया, दिमाग घर पे रख के आया क्या?'],
      ['Hatt re! Dheere chala, bhiya!','हट रे! धीरे चला, भिया!'],
      ['O bhai, pohe kha, logon ko mat gira!','ओ भाई, पोहे खा, लोगों को मत गिरा!']
    ];
    function streetComplaint(p){
      const [caption,hindi]=complaints[complaintIndex++%complaints.length];hooks.onNotice?.(caption);
      if(!soundEnabled||talking||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;
      try{const synth=window.speechSynthesis;if(voicePlayer&&!voicePlayer.paused)voicePlayer.pause();synth.cancel();const voice=new SpeechSynthesisUtterance(hindi);voice.lang='hi-IN';voice.rate=1.12;voice.pitch=.91+(complaintIndex%3)*.11;voice.volume=.85;const local=synth.getVoices().find(v=>v.lang.toLowerCase().startsWith('hi'));if(local)voice.voice=local;synth.speak(voice);}catch{}
    }
    let lastHonk=-Infinity,lastYieldNotice=-Infinity;
    function activePeople(night){return [...pedestrians,...characters,...localActors].filter(p=>(!p.nightOnly||night>.48)&&!isDefeated(p));}
    function honk(){
      const now=Date.now();if(paused||intro||now-lastHonk<250)return;lastHonk=now;audio.horn(player.vehicle);
      if(player.vehicle==='walk')return;
      const night=cityLight(race?.night?'night':env.time,now,sim).night,people=activePeople(night);let yielded=0;hornUntil=crowdClock+2.2;yieldScan=0;
      const near=people.filter(p=>Math.hypot(p.x-player.x,p.z-player.z)<13).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));
      for(const p of near)if(pedestrianYield(p,player,true,people,night>.48?nightObstacles:[]))yielded++;
      if(yielded&&now-lastYieldNotice>1600){lastYieldNotice=now;hooks.onNotice?.('Arre bhiya, side se! '+yielded+' people reacted');}
      redraw();
    }
    function clearKeys(){keys.clear();touch.clear();controls.forEach(b=>b.removeAttribute('data-held'));}
    function redraw(){dirty=true;if(!raf&&!disposed&&!document.hidden)raf=requestAnimationFrame(frame);}
    function openNearby(){
      if(paused||race&&!race.cruise)return;
      if(cricketInteract())return;
      const prop=nearestProp(),p=localInteraction();if(prop&&(!p||Math.hypot(prop.x-player.x,prop.z-player.z)<Math.hypot(p.doorX-player.x,p.doorZ-player.z))){stopTalk();breakProp(prop);redraw();return;}
      if(!p)return;if(talking?.id===p.id){stopTalk();requestMouse();return;}clearKeys();player.speed=0;player.vx=player.vz=0;found.add(p.id);try{localStorage.setItem('vansh-lab-rooms',JSON.stringify([...found]));}catch{}
      if(p.kind==='collect'){pickUp(p);return;}if(p.id==='poha-loop'){startCoinRun();return;}audio.chime();
      if(p.kind==='npc'||p.kind==='shop'){if(!save.words.includes(p.id)){save.words.push(p.id);saveProgress();}talking=p;stopAim();releaseMouse();reportProgress();speak(p.id);hooks.onNPC?.(p.id);}
      else{stopTalk();setPaused(true);hooks.onPlace?.(p.id);}
      redraw();
    }
    function toggleCar(){
      if(paused||race&&!race.cruise||(player.jumpY||0)>.05)return;stopTalk();const oldView=cam?{eye:cam.eye.slice(),look:cam.look.slice(),heading:cam.heading}:null,oldVehicle=player.vehicle;
      if(player.vehicle!=='walk'){const a=player.yaw;const pts=[[player.x+Math.cos(a)*2.0,player.z+Math.sin(a)*2.0],[player.x-Math.cos(a)*2.0,player.z-Math.sin(a)*2.0],[player.x,player.z+2.6]],q=pts.find(p=>clearAt(p[0],p[1],.54)&&!bodyContact({x:p[0],z:p[1],vehicle:'walk'},player)&&!traffic.some(t=>bodyContact({x:p[0],z:p[1],vehicle:'walk'},t)));if(!q)return;parked={x:player.x,z:player.z,yaw:player.yaw};player={...player,x:q[0],z:q[1],vehicle:'walk',speed:0,vx:0,vz:0,steer:0};cameraYaw=player.yaw;audio.chime();}
      else if(Math.hypot(player.x-parked.x,player.z-parked.z)<5){player={...player,...parked,vehicle:vehicleChoice,speed:0,nitro:1,vx:0,vz:0,steer:0};cameraYaw=player.yaw;if(waypoint==='car')waypoint='';audio.chime();}
      else {waypoint='car';hooks.onNotice?.('Walk to your parked vehicle to drive.');}
      if(cleanAssist&&player.vehicle!=='walk')guideCleanup();orbit=0;cam=null;if(!reduced&&oldView&&oldVehicle!==player.vehicle)mountBlend={from:oldView,t:0};clearKeys();redraw();
    }
    function openRace(){if(race)return;clearKeys();player.speed=0;setPaused(true);hooks.onRaceMenu?.();redraw();}
    function startRace(opts){
      stopActivity();coinRun=null;clearPatrol();stopTalk();const index=clamp(Number(opts.index)||0,0,5),slot=GRID[index],c=courseBy(opts.course);
      player={...spawn(),...slot,vehicle:c.vehicle,nitro:1};cameraYaw=0;orbit=0;cam=null;mountBlend=null;clearKeys();paused=false;pauseAt=0;remotes.clear();waypoint='';cleanAssist=false;lastCount=null;
      const laps=c.parking?1:clamp(Number(opts.laps)||1,1,3);
      const cruise=opts.mode==='online'&&opts.cruise===true,ghost=opts.mode==='solo'&&opts.ghost===true?save.ghosts[c.id+':'+laps]?.trace:null;
      race={id:opts.id,trace:[],sampleAt:-Infinity,cruise,ghost,mode:opts.mode||'solo',size:opts.size||1+c.bots,course:c.id,vehicle:c.vehicle,points:c.points,parking:c.parking,night:c.night,startAt:opts.startAt,color:index,gate:0,lap:0,laps,finish:0,notified:false};
      divertTraffic(traffic,cruise?trafficRoutes:raceTrafficRoutes);if(cruise){waypoint='adda';vehicleChoice=c.vehicle;}
      const max=vehicles[c.vehicle].speed*.71;bots=race.mode==='solo'&&!ghost?Array.from({length:c.bots},(_,j)=>({...[{x:-2.7,z:50,yaw:0},{x:-.2,z:50,yaw:0},{x:-2.7,z:55,yaw:0}][j],points:c.points,max:max*(.86+j*.09),speed:0,gate:0,lap:0,laps,finish:false,color:j+1,vehicle:c.vehicle,lane:[-1.65,0,-1.65][j%3]})):[];
      audio.chime();canvas.focus({preventScroll:true});requestMouse();redraw();
    }
    function continueCruise(){if(!race||race.mode!=='online'||!race.finish)return false;race.cruise=true;vehicleChoice=race.vehicle;waypoint='adda';paused=false;pauseAt=0;clearKeys();divertTraffic(traffic,trafficRoutes);redraw();return true;}
    function endRace(){cancelReplay();if(player.vehicle!=='walk'){parked={x:player.x,z:player.z,yaw:player.yaw};vehicleChoice=player.vehicle;}race=null;bots=[];remotes.clear();clearKeys();player.speed=0;player.vx=player.vz=0;paused=false;pauseAt=0;waypoint='';cleanAssist=false;redraw();}
    function setPaused(v){if(v){stopAim();releaseMouse();}if(!v)cancelReplay();if(v)stopTalk();if(v&&!paused&&race?.mode==='solo'&&!race.finish)pauseAt=Date.now();if(!v&&pauseAt&&race?.mode==='solo'){race.startAt+=Date.now()-pauseAt;pauseAt=0;}paused=!!v;clearKeys();if(!v){canvas.focus({preventScroll:true});requestMouse();}redraw();}
    function focus(){canvas.focus({preventScroll:true});requestMouse();redraw();}
    function setRemote(id,state){if(!race||race.id!==state.raceId||race.mode!=='online')return;const old=remotes.get(id);remotes.set(id,{...state,x:old?.x??state.x,z:old?.z??state.z,yaw:old?.yaw??state.yaw,tx:state.x,tz:state.z,tyaw:state.yaw,last:Date.now()});}
    function removeRemote(id){remotes.delete(id);}
    function setWaypoint(id){cleanAssist=false;if(id==='car'||destinations.some(d=>d.id===id&&(d.kind!=='collect'||!save.cleaned.includes(id))))waypoint=id;else waypoint='';redraw();}
    function state(){return {raceId:race?.id||'',x:player.x,z:player.z,yaw:Math.atan2(Math.sin(player.yaw),Math.cos(player.yaw)),speed:player.speed,vehicle:player.vehicle,jumpY:player.jumpY||0,crouch:player.crouch||0,policeLevel:policeHeat.level,lap:race?.lap||0,gate:race?.gate||0,finish:race?.finish||0};}
    const typing=()=>/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName);
    on(window,'keydown',e=>{if(intro&&(e.key==='Escape'||e.key===' ')){e.preventDefault();skipIntro();return;}if(disposed||paused||typing()||e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key.toLowerCase(),control=controlKeys[key];if(control){e.preventDefault();keys.add(control);redraw();return;}if(e.repeat)return;
      if(key==='e'){e.preventDefault();openNearby();}else if(key==='y'&&talking&&snacks[talking.id]){e.preventDefault();tasteFood(talking.id);}else if(key==='n'&&talking){e.preventDefault();stopTalk();requestMouse();}else if(key==='f'){e.preventDefault();toggleCar();}else if(key==='r'){e.preventDefault();if(aiming||inArcade(player))reload();else openRace();}else if(key==='q'){e.preventDefault();aim();}else if(key==='g'){e.preventDefault();fire();}else if(key==='x'){e.preventDefault();reload();}else if(key==='1'||key==='2'){e.preventDefault();equip(Number(key)-1);}else if(key==='h'){e.preventDefault();honk();}else if(key==='c'){e.preventDefault();if(!race)startCoinRun();}else if(key==='p'){e.preventDefault();capturePhoto();}else if(key==='m'&&(!race||race.cruise)){e.preventDefault();setPaused(true);hooks.onMap?.();}else if(key==='escape'){clearKeys();setPaused(true);hooks.onEscape?.();}
    },true);
    on(window,'keyup',e=>{const c=controlKeys[e.key.toLowerCase()];if(c)keys.delete(c);});
    on(window,'blur',()=>{clearKeys();stopAim();releaseMouse();});
    on(document,'visibilitychange',()=>{clearKeys();if(document.hidden){stopAim();releaseMouse();cancelReplay();if(raf)cancelAnimationFrame(raf);raf=0;if(voicePlayer)voicePlayer.pause();audio.update(player,true);}else{last=0;redraw();}});
    controls.forEach(b=>{const k=b.dataset.cityKey;const down=e=>{if(paused)return;e.preventDefault();b.setPointerCapture?.(e.pointerId);touch.add(k);b.dataset.held='true';redraw();};const up=()=>{touch.delete(k);b.removeAttribute('data-held');};on(b,'pointerdown',down);for(const n of ['pointerup','pointercancel','lostpointercapture'])on(b,n,up);});
    on(canvas,'pointerdown',e=>{
      if(paused||intro)return;canvas.focus({preventScroll:true});
      if(e.pointerType==='mouse'&&desktopMouse&&!talking)requestMouse();
      if(e.pointerType==='mouse'&&canPulse()&&(e.button===0||e.button===2)){
        e.preventDefault();if(!startAim())return;
        if(e.button===0){triggerHeld=weapons[weaponIndex].automatic;fire();}
        requestMouse();
        drag=null;return;
      }
      if(document.pointerLockElement===canvas&&e.pointerType==='mouse'){drag=null;return;}
      drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);
    });
    on(canvas,'pointermove',e=>{
      if(paused||intro)return;
      if(aiming&&canPulse()&&e.pointerType==='mouse'){cameraYaw+=clamp(e.movementX||0,-100,100)*.0028;aimPitch=clamp(aimPitch-(e.movementY||0)*.0022,-.45,.45);redraw();return;}
      if(e.pointerType==='mouse'&&document.pointerLockElement===canvas){
        const dx=clamp(e.movementX||0,-100,100),dy=clamp(e.movementY||0,-100,100);
        if(player.vehicle==='walk')cameraYaw+=dx*.0033;else{orbit=clamp(orbit+dx*.003,-1.65,1.65);lastOrbit=sim;}
        pitch=clamp(pitch+dy*.002,.03,.64);redraw();return;
      }
      if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
      if(aiming){cameraYaw+=dx*.006;aimPitch=clamp(aimPitch-dy*.004,-.45,.45);}
      else if(player.vehicle==='walk')cameraYaw-=dx*.006;else orbit=clamp(orbit-dx*.004,-1.65,1.65);
      lastOrbit=sim;if(!aiming)pitch=clamp(pitch+dy*.003,.03,.64);redraw();
    });
    for(const n of ['pointerup','pointercancel','lostpointercapture'])on(canvas,n,()=>{drag=null;triggerHeld=false;});
    for(const n of ['pointerup','pointercancel'])on(window,n,()=>{triggerHeld=false;});
    on(canvas,'contextmenu',e=>{if(canPulse())e.preventDefault();});
    on(document,'pointerlockchange',()=>{
      const locked=document.pointerLockElement===canvas,was=mouseLocked;
      mouseLocked=locked;lockPending=false;host.dataset.mouseLocked=locked?'true':'false';
      if(locked&&(paused||intro||talking||disposed)){releaseMouse();return;}
      if(was&&!locked){stopAim();clearKeys();const intentional=intentionalUnlock;intentionalUnlock=false;if(!intentional&&!paused&&!intro&&!talking&&hooks.onEscape){setPaused(true);hooks.onEscape();}}
      redraw();
    });
    on(document,'pointerlockerror',()=>{lockPending=false;});
    on(canvas,'webglcontextlost',e=>{e.preventDefault();stopAim();releaseMouse();cancelReplay();disposed=true;cancelAnimationFrame(raf);hooks.onError?.('Graphics context lost. Reload to try again.');});
    for(const [button,fn] of [[aimBtn,aim],[reloadBtn,reload],[swapBtn,()=>equip((weaponIndex+1)%weapons.length)]])if(button)on(button,'click',fn);
    if(fireBtn){
      on(fireBtn,'pointerdown',e=>{if(!startAim())return;e.preventDefault();fireBtn.setPointerCapture?.(e.pointerId);triggerHeld=weapons[weaponIndex].automatic;fire();});
      for(const name of ['pointerup','pointercancel','lostpointercapture'])on(fireBtn,name,()=>{triggerHeld=false;});
      on(fireBtn,'click',e=>{if(!e.detail&&startAim())fire();});
    }
    on(window,'resize',redraw);on(nearby,'click',openNearby);on(drive,'click',toggleCar);on($('gali-horn'),'click',honk);on($('gali-race-shortcut'),'click',openRace);
    function drawWalking(p,which=outfit,pace=1){
      if(p!==player&&!visiblePerson(p))return;
      const tile=p.skinIndex??p.index%characters.length,look=p!==player&&Number.isFinite(tile)?crowdNear[tile%crowdNear.length]:null;
      if(p.police){
        const yaw=-p.yaw,dist=Math.hypot(p.x-player.x,p.z-player.z),q=pedestrianReactionPose(p);
        if(p.reaction){r.draw(policeModel.far,q.x,.16+q.y,q.z,yaw,0,q.roll);return;}
        if(dist>38){r.draw(policeModel.far,p.x,.16,p.z,yaw);return;}
        if(!policeModel.near)policeModel.near=uploadPerson(policeLook);
        const gait=reduced?0:Math.sin(p.phase*3.2)*Math.min(1,p.speed)*.46;
        const pos=(x,y,z)=>[p.x+Math.cos(yaw)*x+Math.sin(yaw)*z,.16+y,p.z-Math.sin(yaw)*x+Math.cos(yaw)*z];
        r.draw(policeModel.near.body,...pos(0,0,0),yaw,0,0);
        for(const side of [-1,1]){r.draw(policeModel.near.arm,...pos(side*.235,1.37,0),yaw,side*gait,.055*side);r.draw(policeModel.near.leg,...pos(side*.105,.84,0),yaw,-side*gait);}
        return;
      }
      const yaw=-p.yaw,dist=Math.hypot(p.x-player.x,p.z-player.z),velocity=Math.abs(p.speed??p.pace??0),phase=p.phase*3.2,amp=clamp(velocity/2.2,0,1),gait=reduced?0:Math.sin(phase)*amp*.72,bob=reduced?0:Math.abs(Math.sin(phase))*amp*.045;
      if(p!==player&&dist<34&&!p.reaction)r.draw(footShadowModel,p.x,.171,p.z,yaw,0,0,.90);
      if(p.reaction){const q=pedestrianReactionPose(p);if(['yield','alert','pulse','panic','wary'].includes(p.reaction.kind)&&dist<12&&r.drawResident?.(q.x,q.z,p.reaction.face,Number.isFinite(tile)?tile:which,p.reaction.kind==='panic'&&p.reaction.time<p.reaction.duration*.25?2.6:p.reaction.kind==='yield'&&p.reaction.time<p.reaction.duration*.22?.85:0,reduced?0:crowdClock*4,.38,p.reaction.kind==='panic'?1.4:p.reaction.kind==='wary'?1.15:p.reaction.kind==='pulse'?1.45:p.reaction.horn?1.25:.85,1,false))return;r.draw(avatarFar[which],q.x,.16+q.y,q.z,yaw,0,p.reaction.fall?q.roll:reduced?0:q.roll);return;}
      if(p!==player&&dist>12+qualityScale*5&&dist<=18+qualityScale*12){r.draw(avatarFar[which],p.x,.16,p.z,yaw,0,0,1);return;}
      if(p!==player&&cinematic&&dist>18+qualityScale*12){if(!photoPerson(p,Number.isFinite(tile)?tile:which,yaw))r.draw(avatarFar[which],p.x,.16,p.z,yaw);return;}
      const airborne=p===player?p.jumpY||0:0,crouch=p===player?p.crouch||0:0,carrying=p===player&&armed&&!talking&&!intro&&!race&&!peaceful&&!cityJob;
      if((p===player||dist<7.5)&&r.drawResident?.(p.x,p.z,yaw,p===player?which:(Number.isFinite(tile)?tile:which),velocity,reduced?0:phase,carrying?.86:0,carrying?1.05:0,1,p===player,airborne,carrying,crouch))return;
      const avatar=look?(look.near||(look.near=uploadPerson(look.look))):avatars[which];
      if(p!==player&&p.activity==='phone'&&velocity<.3){posePerson(avatar,p,yaw,personGesture('phone',sim+p.index));return;}
      const pos=(dx,y,z)=>[p.x+Math.cos(yaw)*dx+Math.sin(yaw)*z,.16+y*(1-crouch*.19)+bob+airborne,p.z-Math.sin(yaw)*dx+Math.cos(yaw)*z];
      r.draw(avatar.body,...pos(0,0,0),yaw,velocity>5?.028:0);
      for(const side of [-1,1]){r.draw(avatar.arm,...pos(side*.235,1.37,0),yaw,carrying?(side===1?1.06:.86):side*gait*.80,carrying?-.33*side:.07*side);r.draw(avatar.leg,...pos(side*.105,.84,0),yaw,crouch>.2?-.28:airborne>.02?(side<0?.30:-.20):-side*gait);}
    }
    function map(target=mini,full=false){
      const ctx=target.getContext('2d'),W=target.width,H=target.height;if(!ctx)return;ctx.clearRect(0,0,W,H);ctx.fillStyle='#192f3b';ctx.fillRect(0,0,W,H);
      const scale=full?Math.min((W-15)/208,(H-18)/208):W/80,cx=full?0:player.x,cz=full?0:player.z,f=(x,z)=>[W/2+(x-cx)*scale,H/2+(z-cz)*scale],line=(a,b,c,l)=>{ctx.beginPath();ctx.moveTo(...f(...a));ctx.lineTo(...f(...b));ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke();};
      for(const [x,z,w,h,col] of [[-42,-67,37,40,'#795c50'],[70,-38,47,50,'#496b75'],[78,62,38,45,'#4e7854'],[47,-73,20,25,'#516e76'],[0,13,58,116,'#6f6755']]){const [px,pz]=f(x-w/2,z-h/2);ctx.fillStyle=col;ctx.fillRect(px,pz,w*scale,h*scale);}
      for(const [a,b] of nala.spans)line([nala.x,a],[nala.x,b],'#559B9C',scale*nala.w);
      for(const bridge of nala.bridges)line([nala.x-2.6,bridge.z],[nala.x+2.6,bridge.z],'#A9A397',scale*2);
      roads.vertical.forEach(x=>line([x,-94],[x,94],'#788685',x===0?scale*7:scale*4));roads.horizontal.forEach(z=>line([-97,z],[97,z],'#788685',scale*4));line([-34,-83],[-34,-63],'#DAB78B',scale*4);line([84.3,-18],[84.3,2],'#E0BC76',scale*6);for(let j=0;j<pohaRoute.length;j++)line(pohaRoute[j],pohaRoute[(j+1)%pohaRoute.length],'#D8B767',scale*3);if(coinRun)for(const c of pohaCoins)if(!coinRun.collected.has(c.id)){const [x,z]=f(c.x,c.z);ctx.fillStyle='#ffcf67';ctx.fillRect(x-1.5,z-1.5,3,3);}for(let i=1;i<countryRoad.length;i++)line(countryRoad[i-1],countryRoad[i],'#889b8a',scale*4);
      for(const b of cityInfill){if(!full&&Math.hypot(b.x-player.x,b.z-player.z)>42)continue;const [px,pz]=f(b.x-b.w/2,b.z-b.d/2);ctx.fillStyle='#746F64';ctx.fillRect(px,pz,b.w*scale,b.d*scale);}
      const [lx,lz]=f(81,69.5);ctx.fillStyle='#5ea0bb';ctx.beginPath();ctx.ellipse(lx,lz,6.9*scale,7.1*scale,0,0,TAU);ctx.fill();
      for(const p of destinations){if(p.kind==='collect'&&save.cleaned.includes(p.id)||p.kind==='npc'||!full&&(p.kind==='portfolio'||p.kind==='shop'))continue;const [x,z]=f(p.x,p.z);ctx.fillStyle=p.kind==='npc'?'#f3a3be':p.kind==='collect'?'#84DE9C':p.kind==='shop'?'#FFB779':found.has(p.id)?'#7fc9ac':p.kind==='portfolio'?'#dbc5a3':'#66c6d6';const size=full?(p.kind==='npc'?4:6):3.3;ctx.fillRect(x-size/2,z-size/2,size,size);}
      if(!race||race.cruise){const event=cityEventAt(eventClock,env),[x,z]=f(event.x,event.z);if(full||Math.hypot(event.x-player.x,event.z-player.z)<42){ctx.beginPath();ctx.arc(x,z,full?4:3,0,TAU);ctx.fillStyle='#f7a77f';ctx.fill();}}
      if(full){ctx.font='bold 9px system-ui';ctx.textAlign='center';for(const d of districts){const [x,z]=f(d.x,d.z);ctx.fillStyle='#d7e7da';ctx.fillText(d.name.split(' / ')[0],x,z-9);}ctx.textAlign='start';}
      const g=race&&!race.cruise?pointsFor(race)[race.gate]:waypoint==='car'?parked:activityTarget()||byId(waypoint);
      if(g){const tx=g.doorX??g.x,tz=g.doorZ??g.z;if(!race||race.cruise){ctx.setLineDash([3,3]);line([player.x,player.z],[tx,tz],'#ffcf5e',1.8);ctx.setLineDash([]);}const [x,z]=f(tx,tz);ctx.beginPath();ctx.arc(x,z,full?6:4,0,TAU);ctx.fillStyle='#ffca52';ctx.fill();}
      if(race&&!race.cruise){const pts=pointsFor(race);for(let i=1;i<pts.length;i++)line([pts[i-1].x,pts[i-1].z],[pts[i].x,pts[i].z],'#b59c61',1.1);for(let i=0;i<3;i++){const a=pts[(race.gate+i)%pts.length],b=pts[(race.gate+i+1)%pts.length];line([a.x,a.z],[b.x,b.z],i===0?'#ffda62':'#edc75f',i===0?2.7:1.5);}}
      if(player.vehicle==='walk'){const [x,z]=f(parked.x,parked.z);ctx.fillStyle='#ed7951';ctx.fillRect(x-2.4,z-3,4.8,6);}
      for(const b of [...bots,...remotes.values()]){const [x,z]=f(b.x,b.z);ctx.fillStyle='#58d5e2';ctx.fillRect(x-2,z-2,4,4);}
      const [x,z]=f(player.x,player.z);ctx.save();ctx.translate(x,z);ctx.rotate(player.yaw);ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(4.7,4.4);ctx.lineTo(0,2);ctx.lineTo(-4.7,4.4);ctx.closePath();ctx.fillStyle='#fff1c6';ctx.fill();ctx.restore();
      ctx.font='bold 11px system-ui';ctx.fillStyle='#ffca52';ctx.fillText('N',W/2-4,12);
    }
    const setText=(el,t)=>{if(el.textContent!==t)el.textContent=t;};
    function hud(now,vp){
      const n=localInteraction(),prop=nearestProp(),useProp=prop&&(!n||Math.hypot(prop.x-player.x,prop.z-player.z)<Math.hypot(n.doorX-player.x,n.doorZ-player.z)),carNear=Math.hypot(player.x-parked.x,player.z-parked.z)<5;
      nearby.hidden=(!n&&!useProp)||!!race&&!race.cruise||paused||!!talking;setText(nearby,useProp?'E · Break '+prop.type:n?'E · '+(n.kind==='npc'?'Talk to ':n.kind==='shop'?'Visit ':n.kind==='collect'?'Pick up ':'')+n.name:'');
      drive.hidden=!!race&&!race.cruise||paused||(!carNear&&player.vehicle==='walk');setText(drive,player.vehicle!=='walk'?'F · Exit '+vehicles[player.vehicle].label:'F · Enter '+vehicles[vehicleChoice].label);
      setText(district,districtAt(player.x,player.z));
      setText(progressExplore,race?.cruise?'Connected · '+(1+remotes.size)+' riders':race?'One city circuit':cleanAssist?save.cleaned.length+' / '+litter.length+' litter':save.cleaned.length+' / '+litter.length+' cleaned · '+save.passport.length+'/5 stamps');
      host.dataset.mouseActive=desktopMouse&&!paused&&!intro&&!talking?'true':'false';
      if(coinHud){coinHud.hidden=!coinRun||paused||!!race||!inPoha(player)||!!intro;if(coinRun){setText(coinHudCount,coinRun.collected.size+' / '+pohaCoins.length);setText(coinHudTime,coinRun.finish?'Complete · C to replay':(coinRun.elapsed/1000).toFixed(1)+' s · H horn');}}
      if(policeHud)policeHud.hidden=paused||!!intro||!!race||now>=policeAlertUntil&&policeHeat.level===0;
      if(eventHud){const event=cityEventAt(eventClock,env);eventHud.hidden=paused||!!intro||!!race&&!race.cruise;setText(eventHud,peaceful?'Ride home · '+period:cityJob?.kind==='cricket'&&cityJob.active?'CRICKET · '+cityJob.score+' runs · Ball '+(cityJob.index+1)+'/6':cityJob?activityTarget()?.name||event.name:event.name+' · '+(Math.hypot(event.x-player.x,event.z-player.z)<32?'Nearby':Math.round(Math.hypot(event.x-player.x,event.z-player.z))+' m'));}
      const cricketMeter=$('gali-cricket-meter'),cricketNeedle=$('gali-cricket-needle');
      if(cricketMeter){cricketMeter.hidden=paused||!cityJob?.active||cityJob.kind!=='cricket';if(cricketNeedle&&cityJob?.active)cricketNeedle.style.left=(clamp(cityJob.elapsed/2.5,0,1)*100)+'%';}
      if(cityJob?.kind==='cricket'&&cityJob.active){nearby.hidden=paused;setText(nearby,'E · Bat');}
      const practice=canPulse()&&(inArcade(player)||aiming);
      if(weaponHud){weaponHud.hidden=player.vehicle!=='walk'||paused||!!race||!!intro||peaceful||!!cityJob;setText(weaponHud,weapons[weaponIndex].name+' · '+(practice?ammo[weaponIndex]+'/'+weapons[weaponIndex].capacity+' · '+(inArcade(player)?eliminations+' KOs / '+score+' hits':cityTags+' NPC defeats'):'Equipped')); }
      if(aimBtn){aimBtn.hidden=player.vehicle!=='walk'||paused||!!race||!!intro||peaceful||!!cityJob;setText(aimBtn,aiming?'Q · Lower':'Q · Aim');}
      if(fireBtn)fireBtn.hidden=!practice;if(reloadBtn){reloadBtn.hidden=!practice;setText(reloadBtn,'R/X · Reload');}if(swapBtn)swapBtn.hidden=!practice;if(reticle){reticle.hidden=!practice||!aiming;reticle.dataset.hit=activeHit()?'true':'false';}
      speedEl.hidden=player.vehicle==='walk';setText(speedEl,Math.round(Math.hypot(player.vx||0,player.vz||0)*3.6)+' km/h');nitro.style.width=Math.round(player.nitro*100)+'%';nitro.closest('.gali-boost').hidden=player.vehicle==='walk';
      const t=race&&!race.cruise?pointsFor(race)[race.gate]:waypoint==='car'?parked:activityTarget()||byId(waypoint);
      if(t&&(!race?.finish||race.cruise)){const tx=t.doorX??t.x,tz=t.doorZ??t.z,g=checkpointGuide(player,t,cam?.heading+(player.vehicle!=='walk'&&player.vehicle!=='scooter'?orbit:0)||0),p=project(vp,tx,race&&!race.cruise?3.9:2,tz);
        const visible=p&&Math.abs(p[0])<.74&&Math.abs(p[1])<.64&&g.direction!=='TURN AROUND';
        const name=race&&!race.cruise?(race.parking&&race.gate===pointsFor(race).length-1?'PARK & STOP':'GATE '+(race.gate+1)+'/'+pointsFor(race).length):waypoint==='car'?'YOUR VEHICLE':t.name;
        waypointEl.hidden=false;waypointEl.dataset.direction=visible?'visible':'edge';
        setText(waypointEl,(visible?name:g.arrow+' '+(g.direction==='STRAIGHT'?'AHEAD':g.direction)+' · '+name)+' · '+Math.round(g.dist)+' m');
        waypointEl.style.left=visible?((p[0]+1)*50)+'%':g.direction==='LEFT'?'24%':g.direction==='RIGHT'?'76%':'50%';
        waypointEl.style.top=visible?((1-p[1])*50)+'%':'27%';
      }else waypointEl.hidden=true;
      raceHud.hidden=!race||!!race.cruise;
      if(race){const elapsed=race.finish||Math.max(0,now-race.startAt);setText(timer,(elapsed/1000).toFixed(1)+' s');setText(progress,'LAP '+Math.min(race.lap+1,race.laps)+'/'+race.laps+' · '+Math.min(race.gate+1,pointsFor(race).length)+'/'+pointsFor(race).length);
        const rank=1+[...bots,...remotes.values()].filter(b=>raceAhead(b,{...race,x:player.x,z:player.z})).length;setText(position,race.ghost?'GHOST':rank+' / '+(race.mode==='online'?race.size:1+bots.length));
        const count=Math.ceil((race.startAt-now)/1000);countdown.hidden=!!race.cruise||count<=-1||race.finish>0;setText(countdown,count>0?String(count):'GO!');if(!race.cruise&&lastCount!==count&&count>=0&&count<=3){audio.beep(count===0);lastCount=count;}
        setText(status,race.cruise?'FREE RIDE · With friends':race.ghost&&!race.finish?'GHOST RACE · Your best ride':race.finish?'FINISH · Race complete':courseBy(race.course).name.toUpperCase()+' · Follow checkpoints');
      }else {countdown.hidden=true;setText(status,peaceful?'RIDE HOME · Enjoy the city':cityJob?cityJob.kind==='cricket'?'GULLY CRICKET · '+cityJob.score+' runs':cityJob.kind==='delivery'?'NASHTA DELIVERY · '+(cityJob.index+1)+'/3':'AUTO RIDE · '+(cityJob.index+1)+'/3':coinRun&&inPoha(player)?'POHA GALI · Coin ride':inArcade(player)?'GALI ARENA · Simulated combat':cleanAssist?'CLEAN INDORE · Pick up litter':save.cleaned.length===litter.length?'CLEAN INDORE · All done!':waypoint==='sarafa'?'EXPLORE · Sarafa Bazaar':'FREE ROAM · Apna Indore');}
      map();
    }
    function frame(now){
      raf=0;if(disposed||document.hidden)return;
      // Keep computation local, clamp long frame times, and cap pixel ratio for laptops/phones.
      const raw=last?now-last:16.7;const dt=last?clamp(raw/1000,0,.12):0,ticks=Math.max(1,Math.ceil(dt/.033)),tick=dt/ticks;last=now;frameMs=lerp(frameMs,clamp(raw,8,100),.035);if(++frames%60===0){if(frameMs>28)qualityScale=Math.max(env.quality==='detail'?.78:.60,qualityScale-.10);else if(frameMs<19&&frames%240===0)qualityScale=Math.min(env.quality==='battery'?.65:1,qualityScale+.05);}const real=Date.now(),light=cityLight(race?.night?'night':env.time,real,worldClock),night=light.night;period=cityPeriod(race?.night?'night':env.time,real,worldClock);
      if(!canPulse()&&aiming)stopAim();
      if(!canPulse())visualShots=[];
      else visualShots=visualShots.filter(v=>real-v.at<230);
      screenRecoil*=Math.exp(-dt*19);
      for(const target of targets)if(target.until&&target.until<=real)target.until=0;
      for(const rival of rivals){if(rival.until&&rival.until<=real){rival.until=0;rival.downAt=0;}if(!rival.until&&!paused){const pose=rivalPose(rival,sim);rival.px=pose.x;rival.pz=pose.z;}}
      if(triggerHeld&&weapons[weaponIndex].automatic&&!paused)fire(true);
      if(!paused){const playing=!race||!!race.cruise||real>=race.startAt&&!race.finish;let impact=0;
        if(playing){
          const inputs=new Set([...keys,...touch]);for(let i=0;i<ticks;i++){
            updateCrowd(tick,night);
            const actors=[...traffic,...bots,...streetParked,...propColliders(),...(player.vehicle==='walk'?[{...parked,vehicle:vehicleChoice,speed:0}]:peopleForCollision(night))];
            player.wet=env.weather==='rain';step(player,inputs,tick,cameraYaw,physics,actors,night>.48?nightObstacles:[]);impact=Math.max(impact,player.impact||0);updateTraffic(tick,night);if(!peaceful&&!cityJob)stepCoins(tick);stepActivity(tick);worldClock+=tick;
            if(race&&!race.cruise&&!race.finish){if(checkpoint(race,player,real))audio.chime();for(const b of bots)opponentStep(b,tick,[player,...traffic,...bots,...streetParked]);}
          }
          if(talking&&Math.hypot(talking.x-player.x,talking.z-player.z)>5.5)stopTalk();
        }else{player.speed=0;player.vx=player.vz=0;}
        if(aiming&&canPulse())player.yaw=cameraYaw;else if(aiming)aiming=false;
        if(!reduced)sim+=dt;
        if(race&&playing){
          if(!race.cruise&&real>=race.startAt&&(real-race.sampleAt>=250||race.finish)){
            race.sampleAt=real;const t=race.finish||Math.max(0,real-race.startAt),lastSample=race.trace[race.trace.length-1];
            if(race.trace.length<2400&&(!lastSample||t>lastSample.t))race.trace.push({t:Math.round(t),x:+player.x.toFixed(3),z:+player.z.toFixed(3),yaw:+Math.atan2(Math.sin(player.yaw),Math.cos(player.yaw)).toFixed(5)});
          }
          if(race.finish&&!race.notified){race.notified=true;audio.chime();const key=race.course+':'+race.laps,record=save.records[key];const best=!record||race.finish<record.time;if(best)save.records[key]={time:race.finish};
            const ghostBest=race.mode==='solo'&&race.laps===1&&validRideTrace(race.trace)&&(!save.ghosts[key]||race.finish<save.ghosts[key].time);
            if(ghostBest)save.ghosts[key]={time:race.finish,trace:race.trace.slice()};
            if(best||ghostBest){saveProgress();reportProgress();}hooks.onFinish?.({time:race.finish,mode:race.mode,id:race.id,course:race.course,best,trace:race.trace.slice()});}
        }
        if(!race||race.cruise){
          if(soundEnabled&&!talking&&sim-lastVoice>(env.radio?18:25)){const p=env.radio?characters[Math.floor(sim/18)%characters.length]:characters.find(c=>!isDefeated(c)&&Math.hypot(c.x-player.x,c.z-player.z)<13);if(p){if(!env.radio||Math.floor(sim/18)%2!==0||!radioHost())speak(p.id,true,env.radio);lastVoice=sim;}}
        }
        if(impact>2.6&&real-lastImpact>280){audio.hit(impact);lastImpact=real;}player.impact=0;
      }
      const [w,h]=renderSize(canvas.clientWidth,canvas.clientHeight,devicePixelRatio,window.matchMedia('(pointer:coarse)').matches,qualityScale);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      if(intro){if(intro.started===null)intro.started=now;intro.time=(now-intro.started)/1000;sim+=dt;}
      const riding=player.vehicle==='scooter',inCar=player.vehicle!=='walk',speed=Math.hypot(player.vx||0,player.vz||0);if(inCar&&!drag&&sim-lastOrbit>1.5)orbit=lerp(orbit,0,1-Math.exp(-dt*2.25));
      const targetHeading=inCar?player.yaw:cameraYaw;const follow=cam&&inCar&&!reduced?cam.heading+Math.atan2(Math.sin(targetHeading-cam.heading),Math.cos(targetHeading-cam.heading))*(1-Math.exp(-dt*6)):targetHeading;
      const heading=follow+(inCar&&!riding?orbit:0),nearPalace=clamp((35-Math.hypot(player.x,player.z+68))/20,0,1)*clamp(Math.cos(heading),0,1),heritage=inCar?0:nearPalace,dist=inCar?lerp(6.9,9.2,clamp(speed/30,0,1)):lerp(5.1,7.3,heritage),lift=inCar?2.85:lerp(2.1,2.9,heritage);
      const ahead=inCar?2.0+speed*.075:lerp(1.15,5.5,heritage),shoulder=inCar?0:.52,fov=inCar?lerp(62,71,clamp(speed/30,0,1))+nearPalace*4:lerp(61,73,heritage);
      const crouchOffset=inCar?0:(player.crouch||0)*.48,airborne=inCar?0:player.jumpY||0,anchor=[player.x,1.48+airborne-crouchOffset,player.z],focus=talking&&!inCar?[lerp(player.x,talking.x,.38),1.57,lerp(player.z,talking.z,.38)]:[player.x+Math.sin(heading)*ahead,1.35+airborne*.70-crouchOffset+heritage*3.65+(inCar?nearPalace*.85:0),player.z-Math.cos(heading)*ahead];
      let eye=cameraLimit([player.x-Math.sin(heading)*dist+Math.cos(heading)*shoulder,lift+pitch*3.2+airborne*.78-crouchOffset,player.z+Math.cos(heading)*dist+Math.sin(heading)*shoulder],anchor);
      if(!cam||reduced)cam={eye,look:focus,heading:follow};else{cam.heading=follow;const a=dt?1-Math.exp(-dt*(inCar?6:9)):1,b=dt?1-Math.exp(-dt*7):1;cam.eye=cameraLimit(cam.eye.map((v,i)=>lerp(v,eye[i],a)),anchor);cam.look=cam.look.map((v,i)=>lerp(v,focus[i],b));}
      let cameraFov=fov;
      const photoAim=!!(aiming&&!intro&&!inCar&&!paused&&!talking&&weaponIndex===0&&weaponPhoto?.complete&&weaponPhoto.naturalWidth>0);
      if(aiming&&!intro){
        const h=cameraYaw,anchor=[player.x,1.50+airborne,player.z],e=photoAim?[player.x+Math.sin(h)*.18,1.57+airborne-crouchOffset,player.z-Math.cos(h)*.18]:cameraLimit([player.x-Math.sin(h)*2.7+Math.cos(h)*.62,1.84+airborne,player.z+Math.cos(h)*2.7+Math.sin(h)*.62],anchor);
        cam={eye:e,look:[e[0]+Math.sin(h)*8,e[1]+Math.tan(aimPitch+screenRecoil)*8,e[2]-Math.cos(h)*8],heading:h};cameraFov=photoAim?65:58;
      }
      if(riding){
        const h=player.yaw,lean=reduced?0:(player.steer||0)*clamp(speed/14,0,1)*.055;
        const back=r.hasPhotoCockpit ? .15 : r.scooterModel ? .34 : .20,eye=[player.x+Math.cos(h)*lean-Math.sin(h)*back,(r.hasPhotoCockpit?1.64:r.scooterModel?1.66:1.83)+(reduced?0:Math.min(.025,speed*.0015)*Math.sin(sim*8)),player.z+Math.sin(h)*lean+Math.cos(h)*back];
        cam={eye,look:[eye[0]+Math.sin(h)*12,r.hasPhotoCockpit?1.36:1.1,eye[2]-Math.cos(h)*12],heading:h};cameraFov=r.hasPhotoCockpit?70:76;
      }
      if(intro){
        let elapsed=intro.time,index=0;while(index<introShots.length&&elapsed>=introShots[index].duration){elapsed-=introShots[index].duration;index++;}
        if(index>=introShots.length){skipIntro();cam={eye,look:focus,heading:follow};}
        else {const shot=introShots[index],t=clamp(elapsed/shot.duration,0,1),q=t*t*(3-2*t);if(index!==intro.index){intro.index=index;hooks.onIntroShot?.(shot.label);}
          cam={eye:shot.from.map((v,i)=>lerp(v,shot.to[i],q)),look:shot.look,heading:0};cameraFov=60;
        }
      }
      if(mountBlend&&!intro){
        mountBlend.t+=dt;const v=clamp(mountBlend.t/.52,0,1),q=v*v*(3-2*v);
        cam={...cam,eye:cameraLimit(cam.eye.map((n,i)=>lerp(mountBlend.from.eye[i],n,q)),[player.x,1.48,player.z]),look:cam.look.map((n,i)=>lerp(mountBlend.from.look[i],n,q))};if(v>=1)mountBlend=null;
      }
      const originalCam=cam,photoOverride=photoRequested&&Number.isFinite(photoRequested.angle);
      if(photoOverride){cam=photoFraming(player,photoRequested);cameraFov=cam.fov;}
      let replayPose=null,replayDone=false;
      if(replay){
        if(replay.started===null){replay.started=now;try{replay.recorder.start(500);}catch{cancelReplay();}}
        if(replay){
          const v=clamp((now-replay.started)/replay.duration,0,1),trace=replay.trace,t=lerp(trace[0].t,trace[trace.length-1].t,v),sample=rideSample(trace,t);
          if(sample){replayPose={...sample,vehicle:replay.vehicle,id:'replay'};cam=photoFraming(replayPose,{angle:35+42*Math.sin(v*TAU),height:3.6+1.5*Math.sin(v*PI),fov:62});cameraFov=62;}
          replayDone=v>=1;
        }
      }
      const usePhotoAim=photoAim&&!photoOverride&&!replayPose&&!mountBlend;
      if(weaponPhoto){weaponPhoto.hidden=!usePhotoAim;if(usePhotoAim){const sway=reduced?0:Math.sin(player.phase*2.8)*Math.min(1,speed/3),kick=screenRecoil*400;weaponPhoto.style.transform=`translate3d(${sway*3}px,${Math.abs(sway)*3-kick+airborne*7}px,0) rotate(${sway*.4-screenRecoil*8}deg)`;}}
      host.dataset.weaponPhoto=usePhotoAim?'true':'false';
      const viewPlayer=replayPose||player;
      host.dataset.riding=riding?'scooter':inCar?'car':'walk';
      const actualFov=photoOverride||replayPose?cameraFov:w/h<1?Math.max(70,cameraFov):cameraFov,vp=mul(perspective(actualFov*PI/180,w/h,.15,300),lookAt(cam.eye,cam.look));
      r.begin(vp,cam.eye,night,env.weather==='rain',cam.look,actualFov,qualityScale,light,'malwa-dream',reduced);for(const part of city)r.draw(part);
      for(const chunk of chunks)if(Math.hypot(chunk.x-viewPlayer.x,chunk.z-viewPlayer.z)<150||chunk.x===-35)for(const part of chunk.models)r.draw(part);
      if(night>.48&&Math.hypot(viewPlayer.x+34,viewPlayer.z+74)<110)for(const part of nightMarket)r.draw(part);
      if(env.festival&&Math.hypot(player.x,player.z+55)<95){const theme=env.festivalTheme||'rangpanchami';if(!festivals.has(theme))festivals.set(theme,uploadScenery(festivalMesh(theme,cinematic)));for(const part of festivals.get(theme))r.draw(part);}
      host.dataset.night=night>.5?'true':'false';
      r.draw(cat,pixel.x,.17,pixel.z,0);
      // Traffic and people persist in every game mode and follow closed, continuous paths.
      for(const t of traffic){if(Math.hypot(t.x-player.x,t.z-player.z)<105){r.draw(shadowModel,t.x,.17,t.z,-t.yaw,0,0,t.vehicle==='scooter'?.62:1);renderVehicle(t,(t.id+2)%6,t.id%3,paused?0:dt,night,qualityScale);}}
      for(const p of characters)if(Math.hypot(p.x-player.x,p.z-player.z)<68)renderLocal(p,namedModels.get(p.id),paused?0:dt,qualityScale,night);
      const nearbyWalkers=pedestrians.filter(p=>Math.hypot(p.x-player.x,p.z-player.z)<56&&clearAt(p.x,p.z,.3));
      nearbyWalkers.sort((a,b)=>(a.x-player.x)**2+(a.z-player.z)**2-((b.x-player.x)**2+(b.z-player.z)**2));for(const p of nearbyWalkers)drawWalking(p,p.index%avatars.length,.55);
      drawStreetAtmosphere(paused?0:dt,night,qualityScale);drawLivingCity(night,qualityScale);
      // Street vendors work at the carts, without adding mission markers or blocking the road.
      for(const p of localActors){if(p.nightOnly&&night<.48||Math.hypot(p.x-player.x,p.z-player.z)>36)continue;const i=p.index%crowdLooks.length,info=crowdNear[i];info.far=npcModels[i];renderLocal(p,info,paused?0:dt,qualityScale,night);}
      // Parked vehicles in the market district.
      for(const t of streetParked)if(Math.hypot(t.x-player.x,t.z-player.z)<100){if(t.vehicle==='bicycle'){r.draw(footShadowModel,t.x,.17,t.z,-t.yaw,0,0,1.1);r.draw(bicycleModel,t.x,.16,t.z,-t.yaw,0,.06);}else renderVehicle(t,t.color??2,0,0,night,qualityScale);}
      if(replayPose){r.draw(shadowModel,replayPose.x,.17,replayPose.z,-replayPose.yaw);renderVehicle(replayPose,race?.color??paint,0,0,night,qualityScale,true);}else if(!inCar){r.draw(shadowModel,parked.x,.171,parked.z,-parked.yaw,0,0,vehicleChoice==='scooter'?.62:1);parked.vehicle=vehicleChoice;parked.id=null;renderVehicle(parked,paint,0,0,night,qualityScale,true);r.draw(footShadowModel,player.x,.171,player.z,-player.yaw);if(!usePhotoAim)drawWalking(player);}else{r.draw(shadowModel,player.x,.171,player.z,-player.yaw,0,0,riding?.62:1);if(riding&&!intro&&!mountBlend&&!photoOverride&&r.hasPhotoCockpit){/* cockpit is composited after world render */}else if(riding&&!intro&&!mountBlend&&!photoOverride&&r.scooterModel){renderVehicle(player,paint,0,paused?0:dt,night,qualityScale,true);r.draw(riderArms,player.x,.15,player.z,-player.yaw,0,reduced?0:-(player.steer||0)*clamp(Math.abs(player.speed||0)*.007,0,.10));}else if(riding&&!intro&&!mountBlend&&!photoOverride){const yaw=-player.yaw,steer=reduced?0:(player.steer||0)*.08;r.draw(cockpit.body,player.x,.15,player.z,yaw+steer);const z=-.63,angle=lerp(-PI*.8,PI*.8,clamp(speed/18,0,1));r.draw(cockpit.needle,player.x+Math.sin(yaw)*z,1.632,player.z+Math.cos(yaw)*z,yaw-angle);}else {renderVehicle(player,race?.color??paint,0,paused?0:dt,night,qualityScale,true);if(riding&&(photoOverride||mountBlend))r.draw(seatedRider,player.x,.15,player.z,-player.yaw);}}
      if(!replayPose&&!race&&!peaceful&&!cityJob&&Math.hypot(viewPlayer.x+52,viewPlayer.z-58)<50){
        for(const c of pohaCoins)if(!coinRun?.collected.has(c.id))r.draw(pohaCoinModel,c.x,.82+(reduced?0:Math.sin(sim*2+c.id*.5)*.11),c.z,reduced?0:sim*2+c.id*.28);
      }
      if(!replayPose&&Math.hypot(viewPlayer.x+10.7,viewPlayer.z-69.4)<55){
        for(const t of targets)r.draw(targetModels[t.until?1:0],t.x,1.10,t.z,0);
        // The arcade arena keeps its separate opponent score.
        for(const t of rivals){const yaw=Math.atan2(player.x-t.px,player.z-t.pz),fall=t.until?clamp((real-t.downAt)/360,0,1):0;if(fall>=1&&real>t.downAt+1600)continue;r.draw(rivalModel,t.px,.16+Math.abs(Math.sin(sim*5+t.seed))*.025*(1-fall),t.pz,yaw,0,fall*1.47);}
      }
      if(!inCar&&!replayPose&&!intro&&!race&&!peaceful&&!cityJob&&armed&&!talking&&!usePhotoAim){
        const h=player.yaw,kick=aiming?screenRecoil*.9:0,x=player.x+Math.cos(h)*.11+Math.sin(h)*(.39-kick),z=player.z+Math.sin(h)*.11-Math.cos(h)*(.39-kick),y=1.22+airborne-crouchOffset+kick*.1;
        r.draw(weaponModels[weaponIndex],x,y,z,-h,aiming?-(aimPitch+screenRecoil):.26);
        if(aiming&&real<flashUntil)r.draw(arcadeFx.flash,x+Math.sin(h)*(weaponIndex===0?.73:.34),y,z-Math.cos(h)*(weaponIndex===0?.73:.34),-h,0,0,.8);
      }
      if(!replayPose&&canPulse()){
        for(const shot of visualShots){const t=clamp((real-shot.at)/115,0,1),a=shot.from,b=shot.to,fxYaw=Math.atan2(a[0]-b[0],a[2]-b[2]);
          if(t<1)r.draw(arcadeFx.bolt,lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),fxYaw);
          if(shot.hit&&t>=.8)r.draw(arcadeFx.spark,...b,0,0,0,.75*(1-clamp((real-shot.at-90)/140,0,1)));
        }
      }
      if(race&&!replayPose){const pts=pointsFor(race),g=pts[race.gate],prev=pts[(race.gate+pts.length-1)%pts.length],yaw=Math.atan2(g.x-prev.x,g.z-prev.z);if(!race.cruise&&!race.finish)r.draw(gate,g.x,.17,g.z,yaw);
        if(race.ghost&&real>=race.startAt&&!race.finish){const ghost=rideSample(race.ghost,real-race.startAt);if(ghost)r.draw(ghostModel(race.vehicle),ghost.x,.19,ghost.z,-ghost.yaw);}
        for(const b of bots){r.draw(shadowModel,b.x,.17,b.z,-b.yaw);renderVehicle(b,b.color,0,paused?0:dt,night,qualityScale);}
        for(const [id,b] of remotes){if(real-b.last>12000){remotes.delete(id);continue;}b.x=lerp(b.x,b.tx,Math.min(1,dt*11));b.z=lerp(b.z,b.tz,Math.min(1,dt*11));b.yaw+=Math.atan2(Math.sin(b.tyaw-b.yaw),Math.cos(b.tyaw-b.yaw))*Math.min(1,dt*11);b.vehicle=race.cruise&&['walk','scooter','auto','car','sport'].includes(b.vehicle)?b.vehicle:race.vehicle;r.draw(shadowModel,b.x,.17,b.z,-b.yaw);if(b.vehicle==='walk'){const look=b.color%characters.length;if(!r.drawResident?.(b.x,b.z,-b.yaw,look,Math.abs(b.speed||0),reduced?0:crowdClock*4,0,0,1,false,b.jumpY||0,false,b.crouch||0))r.draw(npcModels[look],b.x,.16+(b.jumpY||0),b.z,-b.yaw);}else renderVehicle(b,b.color%carModels.length,0,dt,night,qualityScale);}
      }else{for(const p of litter){if(!save.cleaned.includes(p.id)&&Math.hypot(p.x-player.x,p.z-player.z)<60){r.draw(litterModels[p.type],p.x,.20,p.z,p.x*.37);if(waypoint===p.id)r.draw(litterRing,p.x,.20,p.z,0);}}}
      if(signs)signs.draw(vp);r.setCockpit?.(riding&&!intro&&!mountBlend&&!photoOverride&&!replayPose,player.steer||0,speed,night,env.weather==='rain',sim,reduced);r.setHeadlamp?.(inCar&&!intro&&!replayPose,player.x,player.z,player.yaw,night);r.end?.();if(photoRequested){const options=photoRequested;photoRequested=false;try{hooks.onPhoto?.(savePhoto(options));}catch{hooks.onNotice?.('Photo could not be saved on this device.');if(!options.wasPaused)setPaused(false);}}
      if(photoOverride||replayPose)cam=originalCam;
      if(replayDone&&replay&&replay.recorder.state!=='inactive')replay.recorder.stop();
      audio.update(player,paused,env.weather==='rain',period);
      if(real-lastHud>80||dirty){hud(real,vp);lastHud=real;dirty=false;}
      if(race?.mode==='online'&&real-lastBroadcast>=125){lastBroadcast=real;hooks.onRaceState?.(state());}
      if(!disposed&&!document.hidden&&(!paused||intro||replay||race?.mode==='online'))raf=requestAnimationFrame(frame);else last=0;
    }
    // Start game with no additional page, no camera mode switch, no legacy portfolio UI.
    setEnvironment({});reportProgress();
    return {focus,setPaused,startActivity,stopActivity,stopTalk,startIntro,skipIntro,rideScooter,startCoinRun,setMusic:on=>audio.setMusic(on),startNightTour,startRace,endRace,continueCruise,setRemote,removeRemote,setWaypoint,startCleanup,resetCleanup,tasteFood,gameProgress,setEnvironment,setGarage,setPlate,setOutfit:i=>{outfit=clamp(Number(i)||0,0,2);redraw();},speak,capturePhoto,recordReplay,drawMap:canvas=>map(canvas,true),setSound:on=>{soundEnabled=on;audio.set(on);if(!on){if(voicePlayer){voicePlayer.pause();voicePlayer=null;}window.speechSynthesis?.cancel();}},state,reset(){if(race)return;stopActivity();coinRun=null;stopAim();stopTalk();for(const p of [...characters,...pedestrians,...localActors])delete p.reaction;hornUntil=0;clearPatrol();player=spawn();for(const p of breakables)p.brokenAt=null;mountBlend=null;parked=initialParking();divertTraffic(traffic,trafficRoutes);cameraYaw=0;cam=null;waypoint='';cleanAssist=false;clearKeys();redraw();},dispose(){stopAim();releaseMouse();cancelReplay();disposed=true;for(const p of characters)delete p.reaction;cancelAnimationFrame(raf);clearKeys();listeners.forEach(fn=>fn());window.speechSynthesis?.cancel();stopTalk();physics?.dispose();audio.dispose();signs?.dispose();r.dispose();}};
  }
  root.IndoreCity={obstacleIndex,cityPeriod,cityJobStops,cityPassport,cricketPitch,jobStopReached,cricketShot,places,destinations,characters,cityInfill,countryRoad,districts,litter,snacks,nearestLitter,collectLitter,courses,roads,bounds,vehicles,spawn,step,jumpStep,civilianAlarm,policeHeatStep,patrolApproach,shopPoints,streetProps,cityEventAt,clearAt,drivableAt,roadDistance,surfaceGrip,marketCarts,nightCarts,trafficRoutes,raceTrafficRoutes,divertTraffic,walkPaths,bodyDiscs,bodyContact,moveBody,loopPath,pathPose,cameraLimit,obstacles,nearest,project,perspective,lookAt,mul,cityMesh,districtMeshes,nightMarketMesh,partitionMesh,circuit,GRID,checkpoint,racePosition,raceAhead,renderSize,checkpointGuide,pedestrianHit,pedestrianReactionPose,advancePedestrianReaction,canCollideWithPerson,isDefeated,visiblePerson,opponentStep,streetVehicle,carSkinColors,wheelMesh,namedPersonParts,namedPersonMesh,personGesture,pedestrianStep,streetLifeActors,cityLight,festivalMesh,photoFraming,validRideTrace,rideSample,validatedGhosts,parkedBicycle,chappanZone,chappanShops,arcadeZone,arcadeTargets,weapons,arenaRivals,rivalPose,arenaHit,cityPulseHit,cityPulseReaction,cityPulseVisual,inArcade,arcadeHit,blasterMesh,arenaRivalMesh,arcadeTargetMesh,arcadeVisual,arcadeFxMesh,pohaZone,pohaRoute,pohaCoins,pohaSpawn,pohaCoinMesh,pohaShops,pohaIslands,nala,nalaObstacles,inPoha,collectPoha,pedestrianYield,mount};
})(globalThis);
