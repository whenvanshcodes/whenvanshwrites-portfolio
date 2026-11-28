/** Shared world coordinates for the renderer and free-roam simulation. */
export const ROAD_X=11,ROAD_Z=9,ROAD_HALF_WIDTH=1.55,TAU=Math.PI*2;
export const roads=[ [[-24,-13],[-16,-20],[-5,-18],[8,-21],[21,-15],[26,-4],[23,10],[14,19],[0,22],[-15,17],[-25,7],[-24,-13]], [[-24,-13],[-11,-9],[0,-9],[11,-9],[26,-4]], [[-25,7],[-12,6],[0,6],[10,5],[23,10]], [[-5,-18],[-4,-9],[-4,6],[0,22]], [[14,19],[12,11],[10,5],[11,-9],[21,-15]], [[-15,17],[-12,6],[-11,-9],[-16,-20]] ] as const;
export const checkpoints=[[-16,-20],[8,-21],[26,-4],[23,10],[14,19],[-15,17],[-25,7],[-24,-13]] as const;
export const riverPath=[[-33,-27],[-19,-23],[-10,-11],[-2,-5],[6,3],[18,6],[30,24]] as const;
export const buildings=[[-19,-6],[-7,-14],[18,-9],[-18,1],[2,0],[16,1],[27,13],[-9,13],[4,14],[-28,-1],[9,25],[4,-25]] as const;
export type DriveInput={gas:boolean;brake:boolean;left:boolean;right:boolean;boost:boolean;reverse?:boolean;handbrake?:boolean};
export const emptyInput=():DriveInput=>({gas:false,brake:false,left:false,right:false,boost:false,reverse:false,handbrake:false});
export type DriveMode='free'|'rally'|'trial'|'drift'|'hunt'|'night';
export type DriveState={x:number;z:number;heading:number;vx:number;vz:number;angle:number;offset:number;speed:number;elapsed:number;progress:number;lap:number;checkpoint:number;collisions:number;finished:boolean;started:boolean;targetLaps:number;boost:number;mode:DriveMode;score:number;rideHeight?:number;blockedTime?:number;surface:'road'|'grass'|'water'};
export const newDrive=(targetLaps=1,mode:DriveMode='free'):DriveState=>({x:-24,z:-13,heading:Math.atan2(8,-7),vx:0,vz:0,angle:0,offset:0,speed:0,elapsed:0,progress:0,lap:0,checkpoint:0,collisions:0,finished:false,started:false,targetLaps,boost:1,mode,score:0,surface:'road'});
const loop=roads[0].slice(0,-1);
function smoothPoint(t:number){const n=loop.length,i=Math.floor(t),f=t-i,p=(k:number)=>loop[((k%n)+n)%n],a=p(i-1),b=p(i),c=p(i+1),d=p(i+2);return [0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(-a[k]+3*b[k]-3*c[k]+d[k])*f*f*f));}
export function trafficPose(angle:number,offset=0){const t=angle/TAU*loop.length,a=smoothPoint(t),b=smoothPoint(t+.002),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;return{x:a[0]+dz/len*offset,z:a[1]-dx/len*offset,heading:Math.atan2(dx,dz)};}
export function steeringRate(speed:number,reverse:boolean,drift:boolean){return (drift?3.8:3.2)/(1+speed*.13)*Math.min(1,.38+speed/.65)*(reverse?-1:1);}
export function nearestRoad(x:number,z:number){let best=Infinity,out={x:-24,z:-13,heading:Math.atan2(8,-7)};for(const path of roads)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz))),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(x-px,z-pz);if(d<best&&!blockedAt(px,pz)){best=d;out={x:px,z:pz,heading:Math.atan2(dx,dz)};}}return out;}
export function blockedAt(x:number,z:number){return Math.abs(x)>32||Math.abs(z)>29||buildings.some(([bx,bz],i)=>Math.abs(x-bx)<(i===4?2.65:1.65)&&Math.abs(z-bz)<(i===4?2.1:1.45));}
export function roadPose(angle:number,offset=0){const path=roads[0],n=path.length-1,t=((angle/TAU*n)%n+n)%n,i=Math.floor(t),f=t-i,a=path[i],b=path[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);return{x:a[0]+dx*f+dz/len*offset,z:a[1]+dz*f-dx/len*offset,heading:Math.atan2(dx,dz),lengthPerRadian:len*n/TAU};}
export function roadDistance(x:number,z:number){let min=Infinity;for(const path of roads)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));min=Math.min(min,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}return min;}
export function waterAt(x:number,z:number){if(roadDistance(x,z)<1.5)return false;if(Math.hypot(x+22,(z-22)/.68)<5.2)return true;for(let i=1;i<riverPath.length;i++){const a=riverPath[i-1],b=riverPath[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));if(Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<1.5)return true;}return false;}
export function advanceDrive(previous:DriveState,input:DriveInput,dt:number):DriveState{
 const s={...previous};dt=Math.max(0,Math.min(.08,dt));if(!dt||s.finished)return s;
 s.surface=waterAt(s.x,s.z)?'water':roadDistance(s.x,s.z)<ROAD_HALF_WIDTH?'road':'grass';const traction=s.surface==='road'?1:s.surface==='water'?.28:.8;
 if(input.gas||input.reverse)s.started=true;
 if(s.started)s.elapsed+=dt;
 const forward=Math.sin(s.heading)*s.vx+Math.cos(s.heading)*s.vz,steer=Number(input.left)-Number(input.right);
 s.heading+=steer*dt*steeringRate(Math.abs(forward),forward<-.1||Math.abs(forward)<.1&&!!input.reverse,!!input.handbrake);
 const throttle=input.gas?1:input.reverse?-0.65:0,accel=(input.boost&&s.boost>0?10:6)*traction;
 s.vx+=Math.sin(s.heading)*throttle*accel*dt;s.vz+=Math.cos(s.heading)*throttle*accel*dt;
 const side=s.vx*Math.cos(s.heading)-s.vz*Math.sin(s.heading),grip=1-Math.exp(-dt*(input.handbrake?2.5:18)*traction);
 s.vx-=Math.cos(s.heading)*side*grip;s.vz+=Math.sin(s.heading)*side*grip;
 const drag=Math.exp(-dt*(input.brake?9:input.handbrake?2.2:throttle?.38:1.2));s.vx*=drag;s.vz*=drag;
 const max=(input.boost&&s.boost>0?17:12)*traction,mag=Math.hypot(s.vx,s.vz);if(mag>max){s.vx*=max/mag;s.vz*=max/mag;}
 const x=s.x+s.vx*dt,z=s.z+s.vz*dt,blocked=blockedAt(x,z);
 if(blocked){if(mag>.8)s.collisions++;if(!blockedAt(x,s.z)){s.x=x;s.vz=0;}else if(!blockedAt(s.x,z)){s.z=z;s.vx=0;}else{s.vx*=.2;s.vz*=.2;}}else{s.x=x;s.z=z;} s.blockedTime=(input.gas||input.reverse)&&Math.hypot(s.x-previous.x,s.z-previous.z)<dt*.12?(previous.blockedTime||0)+dt:0;if(s.blockedTime>1.8){if(s.mode==='free'||s.mode==='night'){Object.assign(s,nearestRoad(s.x,s.z));s.vx=s.vz=0;}s.blockedTime=0;}
 s.speed=Math.hypot(s.vx,s.vz);s.boost=Math.max(0,Math.min(1,s.boost+(input.boost&&input.gas?-.28:.12)*dt));s.score+=input.handbrake?Math.abs(side)*s.speed*dt:0;
 if(['rally','trial','hunt'].includes(s.mode)){const gate=checkpoints[s.checkpoint];if(Math.hypot(s.x-gate[0],s.z-gate[1])<2.8){s.checkpoint++;if(s.checkpoint===checkpoints.length){s.checkpoint=0;s.lap++;if(s.lap>=s.targetLaps){s.finished=true;s.vx=s.vz=s.speed=0;}}}}
 return s;
}

/** Ambient traffic follows a curved main-road route; player vehicles receive priority. */
export type TrafficState={angle:number;speed:number};
export function advanceTraffic(state:TrafficState,dt:number,obstacles:readonly {x:number;z:number}[]=[]):TrafficState{
 dt=Math.max(0,Math.min(.1,dt));const p=trafficPose(state.angle,-.42),ahead=trafficPose(state.angle+.06,-.42);
 const curvature=Math.abs(Math.atan2(Math.sin(ahead.heading-p.heading),Math.cos(ahead.heading-p.heading)));
 const target=obstacles.some(o=>Math.hypot(ahead.x-o.x,ahead.z-o.z)<2.8||Math.hypot(p.x-o.x,p.z-o.z)<1.8)?0:Math.max(.035,.20-curvature*.35);
 const speed=state.speed+(target-state.speed)*(1-Math.exp(-dt*(target===0?9:3)));
 return {angle:(state.angle+speed*dt)%TAU,speed};
}

/** Route guide over the connected street graph. Endpoints are approached off the
 * street only through the final parking leg, outside the building collider. */
export function routeTo(x:number,z:number,dx:number,dz:number):{x:number;z:number}[]{
 const nodes=new Map<string,{x:number;z:number;links:Map<string,number>}>(),key=(a:number,b:number)=>a+','+b;
 for(const road of roads){for(const [a,b] of road){const k=key(a,b);if(!nodes.has(k))nodes.set(k,{x:a,z:b,links:new Map()});}for(let i=1;i<road.length;i++){const [ax,az]=road[i-1],[bx,bz]=road[i],a=key(ax,az),b=key(bx,bz),length=Math.hypot(ax-bx,az-bz);nodes.get(a)!.links.set(b,length);nodes.get(b)!.links.set(a,length);}}
 const closest=(a:number,b:number)=>[...nodes.entries()].sort(([,u],[,v])=>Math.hypot(u.x-a,u.z-b)-Math.hypot(v.x-a,v.z-b))[0][0];
 const from=closest(x,z),to=closest(dx,dz),dist=new Map<string,number>([[from,0]]),prev=new Map<string,string>(),remaining=new Set(nodes.keys());
 while(remaining.size){const next=[...remaining].sort((a,b)=>(dist.get(a)??Infinity)-(dist.get(b)??Infinity))[0];if(next===to||!Number.isFinite(dist.get(next)))break;remaining.delete(next);for(const [n,w] of nodes.get(next)!.links){const d=dist.get(next)!+w;if(d<(dist.get(n)??Infinity)){dist.set(n,d);prev.set(n,next);}}}
 const path=[to];while(path[0]!==from&&prev.has(path[0]))path.unshift(prev.get(path[0])!);if(path[0]!==from)return[];const end=nodes.get(to)!;const d=Math.hypot(dx-end.x,dz-end.z)||1,px=dx+(end.x-dx)*Math.min(1,2.9/d),pz=dz+(end.z-dz)*Math.min(1,2.9/d);
 return [{x,z},...path.map(k=>({x:nodes.get(k)!.x,z:nodes.get(k)!.z})),{x:px,z:pz}];
}
