import assert from 'node:assert/strict';
import {makeScene,project,initialCamera,cameraBasis,destinations,interpolate} from '../lib/village-diorama.ts';
const geometry=makeScene();
assert.equal(geometry.length%21,0);
assert(geometry.length>1000&&geometry.length<500000,'lightweight procedural geometry budget');
assert(geometry.every(Number.isFinite));
assert.equal(new Set(destinations.map(d=>d.id)).size,destinations.length);
for(const aspect of [.46, .75, 1, 1.7, 2.5])for(const d of destinations){
 const p=project([d.x,3,d.z],initialCamera,aspect);
 assert(p.x>0&&p.x<1&&p.y>0&&p.y<1,'default map keeps destinations in view');
 const basis=cameraBasis(initialCamera,aspect);assert(Math.abs(Math.hypot(...basis.right)-1)<1e-8);
}
const target={...initialCamera,zoom:2,target:[8,1,-6]};
assert.deepEqual(interpolate(initialCamera,target,0),initialCamera);
assert.deepEqual(interpolate(initialCamera,target,1),target);
console.log('PASS procedural geometry budget, finite mesh, unique destinations, desktop/mobile projection and camera tween');
