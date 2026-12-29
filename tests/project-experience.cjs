const assert = require('node:assert/strict');
const projects = require('../data/project-defaults.json');
assert.equal(projects.length, 13);
assert.equal(new Set(projects.map(p=>p.id)).size,projects.length);
let toolCount=0,stageCount=0;
for(const p of projects){
  const b=p.build;
  assert.ok(b&&b.architecture&&b.kind&&b.status&&b.basis,p.id+' needs implementation context');
  assert.ok(b.tools.length>0,p.id+' needs tool detail');
  assert.ok(p.stack.includes('Git'),p.id+' needs Git contribution');
  assert.equal(p.stack.includes('Postman'),p.stack.includes('REST APIs'),p.id+' needs paired API tools');
  assert.deepEqual(new Set(b.tools.map(t=>t.name)),new Set(p.stack),p.id+' stack and clickable tools must match');
  for(const t of b.tools){assert.ok(t.did&&t.why,p.id+': '+t.name+' needs contribution and rationale');toolCount++;}
  assert.ok(b.flow.length>=4&&b.flow.length<=5,p.id+' must have a readable flow');
  assert.equal(new Set(b.flow.map(s=>s.title)).size,b.flow.length);
  for(const [i,s] of b.flow.entries()){assert.ok(s.title&&s.technology&&s.description,p.id+' needs complete flow stages');if(i<b.flow.length-1)assert.ok(s.handoff,p.id+' needs data handoff');stageCount++;}
  assert.ok(b.decisions.length>=2,p.id+' needs genuine decisions');
}
assert.equal(projects.filter(p=>p.stack.includes('REST APIs')).length,9);
assert.equal(projects.find(p=>p.id==='offscript').build.flow[2].technology,'Supabase Auth / API');
assert.match(projects.find(p=>p.id==='gali').build.status,/experimental/i);
console.log('PASS:',projects.length,'project architectures,',toolCount,'clickable tool descriptions,',stageCount,'flow stages.');
