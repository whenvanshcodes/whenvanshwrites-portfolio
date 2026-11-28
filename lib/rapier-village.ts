import RAPIER from '@dimforge/rapier3d-compat';
import {buildings,checkpoints,roadDistance,waterAt,type DriveState,type DriveInput} from './village-drive.ts';
let init:Promise<void>|undefined;
export async function createVehicleWorld(initial:DriveState){
 await (init??=RAPIER.init());
 const world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=1/60;
 const fixed=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
 world.createCollider(RAPIER.ColliderDesc.cuboid(34,.1,31).setTranslation(0,-.1,0),fixed);
 for(let i=0;i<buildings.length;i++){const [x,z]=buildings[i];world.createCollider(RAPIER.ColliderDesc.cuboid(i===4?2.55:1.5,1.5,i===4?2:1.3).setTranslation(x,1.5,z),fixed);}
 for(const [x,z,w,d] of [[-34,0,.25,31],[34,0,.25,31],[0,-31,34,.25],[0,31,34,.25]])world.createCollider(RAPIER.ColliderDesc.cuboid(w,2,d).setTranslation(x,1,z),fixed);
 const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(initial.x,.43,initial.z).setRotation({x:0,y:Math.sin(initial.heading/2),z:0,w:Math.cos(initial.heading/2)}).setLinearDamping(.12).setAngularDamping(1.5));
 world.createCollider(RAPIER.ColliderDesc.cuboid(.24,.12,.44).setDensity(65).setFriction(.18),body);
 const vehicle=world.createVehicleController(body);vehicle.indexUpAxis=1;vehicle.setIndexForwardAxis=2;
 for(const x of [-.27,.27])for(const z of [-.29,.29]){vehicle.addWheel({x,y:-.08,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},.19,.16);const i=vehicle.numWheels()-1;vehicle.setWheelSuspensionStiffness(i,28);vehicle.setWheelSuspensionCompression(i,4.4);vehicle.setWheelSuspensionRelaxation(i,5);vehicle.setWheelMaxSuspensionTravel(i,.18);vehicle.setWheelMaxSuspensionForce(i,160);}
 let accumulator=0;return {step(prev:DriveState,input:DriveInput,dt:number):DriveState{
 if(prev.finished)return prev;const s={...prev};accumulator+=Math.min(.08,Math.max(0,dt));const surface=waterAt(s.x,s.z)?'water':roadDistance(s.x,s.z)<1.28?'road':'grass',traction=surface==='road'?1:surface==='water'?.25:.8;
 const throttle=input.gas?1:input.reverse?-.65:0,steer=(Number(input.left)-Number(input.right))*.43/(1+s.speed*.035);
 while(accumulator>=1/60){for(let i=0;i<4;i++){vehicle.setWheelSteering(i,i%2===1?steer:0);vehicle.setWheelEngineForce(i,throttle*(input.boost&&s.boost>0?48:30)*traction);vehicle.setWheelBrake(i,input.brake?2.5:input.handbrake&&i%2===0?1.2:throttle?0:.025);vehicle.setWheelFrictionSlip(i,input.handbrake?.85:2.8*traction);vehicle.setWheelSideFrictionStiffness(i,input.handbrake?.45:1.3);}
 vehicle.updateVehicle(1/60,RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);const av=body.angvel(),linear=body.linvel(),rotation=body.rotation();const yaw=Math.atan2(2*(rotation.w*rotation.y+rotation.x*rotation.z),1-2*(rotation.y*rotation.y+rotation.x*rotation.x)),forward=linear.x*Math.sin(yaw)+linear.z*Math.cos(yaw);if(throttle){const max=surface==='road'?12:surface==='grass'?8:3;if(Math.hypot(linear.x,linear.z)<max)body.applyImpulse({x:Math.sin(yaw)*throttle*.34*traction,y:0,z:Math.cos(yaw)*throttle*.34*traction},true);}const desired=steer*3.1*Math.min(1,Math.abs(forward)/.8)*Math.sign(forward||1);body.setAngvel({x:av.x,y:av.y+(desired-av.y)*.25,z:av.z},true);world.step();accumulator-=1/60;}
 const p=body.translation(),q=body.rotation(),v=body.linvel();s.x=p.x;s.z=p.z;s.rideHeight=Math.max(-.03,Math.min(.18,p.y-.43));s.heading=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x));s.vx=v.x;s.vz=v.z;s.speed=Math.hypot(v.x,v.z);s.surface=surface;s.started=s.started||!!throttle;if(s.started)s.elapsed+=dt;s.boost=Math.max(0,Math.min(1,s.boost+(input.boost&&input.gas?-.28:.12)*dt));if(prev.speed-s.speed>3&&!input.brake&&!input.handbrake)s.collisions++;if(input.handbrake)s.score+=Math.abs(v.x*Math.cos(s.heading)-v.z*Math.sin(s.heading))*s.speed*dt;
 if(['rally','trial','hunt'].includes(s.mode)){const gate=checkpoints[s.checkpoint];if(Math.hypot(s.x-gate[0],s.z-gate[1])<2.8){s.checkpoint++;if(s.checkpoint===checkpoints.length){s.checkpoint=0;s.lap++;if(s.lap>=s.targetLaps){s.finished=true;s.speed=0;body.setLinvel({x:0,y:0,z:0},true);}}}}
 if(p.y<-.8||Math.abs(q.x)>.75||Math.abs(q.z)>.75){body.setTranslation({x:s.x,y:.5,z:s.z},true);body.setRotation({x:0,y:Math.sin(s.heading/2),z:0,w:Math.cos(s.heading/2)},true);body.setLinvel({x:0,y:0,z:0},true);}
 return s;},dispose(){world.removeVehicleController(vehicle);world.free();}};
}
