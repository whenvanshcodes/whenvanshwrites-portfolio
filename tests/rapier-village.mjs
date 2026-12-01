import assert from 'node:assert/strict';
import {createVehicleWorld} from '../lib/rapier-village.ts';
import {newDrive,emptyInput,advanceDrive} from '../lib/village-drive.ts';
const turnDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
for(const direction of ['left','right']){
 let s=newDrive(),world=await createVehicleWorld(s);
 for(let i=0;i<120;i++)s=world.step(s,{...emptyInput(),gas:true},1/60);
 assert(s.speed>1);assert(Math.hypot(s.x+24,s.z+13)>2);const heading=s.heading;
 for(let i=0;i<45;i++)s=world.step(s,{...emptyInput(),gas:true,[direction]:true},1/60);
 const delta=turnDelta(heading,s.heading);
 assert(direction==='left'?delta>.1:delta<-.1,direction+' must turn driver-relative, got '+delta);
 assert(Number.isFinite(s.rideHeight));world.dispose();
 let fallback=newDrive();for(let i=0;i<90;i++)fallback=advanceDrive(fallback,{...emptyInput(),gas:true},1/60);const start=fallback.heading;
 for(let i=0;i<35;i++)fallback=advanceDrive(fallback,{...emptyInput(),gas:true,[direction]:true},1/60);
 assert(direction==='left'?turnDelta(start,fallback.heading)>0:turnDelta(start,fallback.heading)<0);
}
let r=newDrive(),reverse=await createVehicleWorld(r);for(let i=0;i<90;i++)r=reverse.step(r,{...emptyInput(),reverse:true},1/60);assert(r.x< -24);reverse.dispose();
console.log('PASS Rapier and fallback driver-relative left/right, acceleration, suspension and reverse');
