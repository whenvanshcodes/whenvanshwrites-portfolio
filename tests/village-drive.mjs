import assert from 'node:assert/strict';
import {newDrive,advanceDrive,emptyInput,roadPose,ROAD_HALF_WIDTH} from '../lib/village-drive.ts';
let s=newDrive();for(let i=0;i<12000&&!s.finished;i++)s=advanceDrive(s,{...emptyInput(),gas:true},1/60);
assert(s.finished);assert.equal(s.lap,1);assert(s.elapsed>8);assert(s.elapsed<60);
let corner=newDrive(3);for(let i=0;i<600;i++)corner=advanceDrive(corner,{...emptyInput(),gas:true,right:true},1/60);
assert(corner.collisions>0);assert(Math.abs(corner.offset)<=ROAD_HALF_WIDTH);assert(Number.isFinite(roadPose(corner.angle,corner.offset).x));
const before=corner.speed;for(let i=0;i<120;i++)corner=advanceDrive(corner,{...emptyInput(),brake:true},1/60);assert(corner.speed<before);
console.log('PASS 3D rally laps, checkpoint progression, braking and roadway collision limits');
