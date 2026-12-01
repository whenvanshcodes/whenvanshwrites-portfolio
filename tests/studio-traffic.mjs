import assert from 'node:assert/strict';
import {advanceTraffic,trafficPose,steeringRate,nearestRoad,blockedAt} from '../lib/village-drive.ts';
assert(steeringRate(2,false,false)>steeringRate(12,false,false));
assert(steeringRate(2,true,false)<0);
let s={angle:1.1,speed:.18};const obstacle=trafficPose(s.angle+.06,-.42);
for(let i=0;i<60;i++)s=advanceTraffic(s,1/60,[obstacle]);
assert(s.speed<.01,'traffic yields to nearby vehicle');
for(let i=0;i<120;i++)s=advanceTraffic(s,1/60,[]);
assert(s.speed>.02,'traffic resumes when clear');
const safe=nearestRoad(-19,-6);assert(!blockedAt(safe.x,safe.z));
console.log('PASS speed-sensitive steering, reverse, safe recovery and traffic yield/resume');
const {routeTo,buildings}=await import('../lib/village-drive.ts');
for(const [x,z] of buildings){const route=routeTo(-24,-13,x,z);assert(route.length>=2);assert(route.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));assert(Math.hypot(route.at(-1).x-x,route.at(-1).z-z)<=3);}
console.log('PASS GPS routes to all destinations');
