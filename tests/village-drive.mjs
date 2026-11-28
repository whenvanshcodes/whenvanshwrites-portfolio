import assert from 'node:assert/strict';
import {newDrive,advanceDrive,emptyInput,checkpoints,roadDistance} from '../lib/village-drive.ts';
let s=newDrive();for(let i=0;i<90;i++)s=advanceDrive(s,{...emptyInput(),gas:true},1/60);
assert(s.speed>0);assert(Math.hypot(s.x+24,s.z+13)>1);
const heading=s.heading;for(let i=0;i<60;i++)s=advanceDrive(s,{...emptyInput(),gas:true,right:true},1/60);assert(s.heading!==heading);
let reversed=newDrive();for(let i=0;i<60;i++)reversed=advanceDrive(reversed,{...emptyInput(),reverse:true},1/60);assert(reversed.speed>0);
let rally=newDrive(1,'rally');for(const [x,z] of checkpoints)rally=advanceDrive({...rally,x,z},emptyInput(),1/60);assert(rally.finished);assert.equal(rally.lap,1);
assert(roadDistance(-24,-13)<.001);
console.log('PASS independent steering, reverse, ordered checkpoints and shared road network');
