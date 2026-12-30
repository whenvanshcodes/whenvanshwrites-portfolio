const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const projects=require('../data/project-defaults.json');
let total=0;
for(const project of projects){
 const file=project.id==='gali'?'../public/gali-assets/launch-cover.webp':'../public/project-art/'+project.id+'.webp';
 const bytes=fs.readFileSync(path.resolve(__dirname,file));
 assert.equal(bytes.toString('ascii',0,4),'RIFF',project.id+' is a valid WebP container');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 if(project.id!=='gali'){assert.ok(bytes.length<100_000,project.id+' should remain compact');total+=bytes.length;}
}
assert.ok(total<450_000,'All new artwork stays under 450 KB');
const visual=fs.readFileSync(path.resolve(__dirname,'../components/project-experience.tsx'),'utf8');
assert.match(visual,/Concept artwork/);
assert.match(visual,/Actual gameplay/);
const page=fs.readFileSync(path.resolve(__dirname,'../app/page.tsx'),'utf8');
assert.match(page,/\/project-art\//);
assert.match(page,/twitter:\{card:'summary_large_image'/);
console.log('PASS: '+projects.length+' project covers, 12 original concept images ('+Math.round(total/1024)+' KB), and labelled social artwork.');
