const assert=require('node:assert/strict'),fs=require('node:fs'),{stripTypeScriptTypes}=require('node:module');
const vm=require('node:vm');vm.runInThisContext(fs.readFileSync('public/indore-city.js','utf8'));
const g=global.IndoreCity;
assert.deepEqual(g.renderSize(390,800,3,true,.6),[556,1141]);
const [w,h]=g.renderSize(1080,2400,3,true,.6);assert(w*h<1500000,'bounded mobile framebuffer');
assert(g.renderSize(390,800,3,true,1)[0]>390,'retina render buffer remains sharp');
assert(g.raceAhead({finish:1000,lap:1,gate:0},{finish:1300,lap:1,gate:0}));
assert(!g.raceAhead({finish:1400,lap:1,gate:0},{finish:1300,lap:1,gate:0}));
assert(g.courses.some(c=>c.id==='scooter'&&c.vehicle==='scooter'));
const channels=new Map();
function sync(list){queueMicrotask(()=>{for(const ch of list)for(const h of ch.handlers)if(h.type==='presence'&&h.event==='sync')h.fn()});}
function fakeClient(){return {realtime:{disconnect(){}},removeChannel(ch){const list=channels.get(ch.name);list.delete(ch);sync(list);return Promise.resolve('ok');},channel(name,opts){const list=channels.get(name)||new Set();channels.set(name,list);const ch={name,opts,handlers:[],presence:null,
on(type,filter,fn){this.handlers.push({type,event:filter.event,fn});return this;},
subscribe(fn){list.add(this);queueMicrotask(()=>{fn('SUBSCRIBED');sync(list)});return this;},
presenceState(){return Object.fromEntries([...list].filter(c=>c.presence).map(c=>[c.opts.config.presence.key,[c.presence]]));},
track(data){this.presence=data;sync(list);return Promise.resolve('ok');},
send({event,payload}){for(const other of list)if(other!==this)for(const h of other.handlers)if(h.type==='broadcast'&&h.event===event)h.fn({payload});return Promise.resolve('ok');}
};return ch;}};}
global.__galiFake=fakeClient;process.env.NEXT_PUBLIC_SUPABASE_URL='https://test.invalid';process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY='test-public-key';
const code=stripTypeScriptTypes(fs.readFileSync('lib/indore-race.ts','utf8').replace("import { createClient } from '@supabase/supabase-js';","const createClient=globalThis.__galiFake;"),{mode:'transform'});
(async()=>{const api=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));const results=Array.from({length:3},()=>({lobbies:[],starts:[],remote:[],reactions:[],errors:[]}));
const cb=i=>({onLobby:l=>results[i].lobbies.push(l),onStart:r=>results[i].starts.push(r),onRemote:(id,s)=>results[i].remote.push({id,s}),onLeave(){},onReaction:s=>results[i].reactions.push(s),onError:s=>results[i].errors.push(s)});
const id=api.newRoomCode();const host=await api.connectRaceRoom(id,true,cb(0));const guest=await api.connectRaceRoom(id,false,cb(1));const guest2=await api.connectRaceRoom(id,false,cb(2));await new Promise(r=>setTimeout(r,10));assert.equal(results[0].lobbies.at(-1).members.length,3);await host.start(1,'scooter');
assert(results.every(r=>r.starts.length===1&&r.starts[0].course==='scooter'&&r.starts[0].size===3));assert.equal(new Set(results.map(r=>r.starts[0].id)).size,1);assert.equal(new Set(results.map(r=>r.starts[0].index)).size,3);
host.sendState({raceId:results[0].starts[0].id,x:1,z:2,yaw:0,speed:10,lap:0,gate:1,finish:0});assert(results[1].remote.length===1&&results[2].remote.length===1);
host.react('Bhiyao!');assert.deepEqual(results[1].reactions,['Bhiyao!']);host.react('Kantaap!');assert.equal(results[1].reactions.length,1,'reaction rate limited');
await assert.rejects(host.start(1,'scooter'));guest.close();guest2.close();host.close();
const social=Array.from({length:2},()=>({lobbies:[],starts:[],remote:[],reactions:[],errors:[]}));
const socialCb=i=>({onLobby:l=>social[i].lobbies.push(l),onStart:r=>social[i].starts.push(r),onRemote:(id,s)=>social[i].remote.push({id,s}),onLeave(){},onError:s=>social[i].errors.push(s)});
const socialCode=api.newRoomCode(),socialHost=await api.connectRaceRoom(socialCode,true,socialCb(0)),socialGuest=await api.connectRaceRoom(socialCode,false,socialCb(1));await new Promise(r=>setTimeout(r,5));
await socialHost.start(1,'scooter',true);assert(social.every(r=>r.starts[0].cruise===true&&r.starts[0].course==='scooter'));assert.equal(social[0].starts[0].id,social[1].starts[0].id);
socialGuest.sendState({raceId:social[1].starts[0].id,x:65,z:-55,yaw:0,speed:2,lap:0,gate:0,finish:0,vehicle:'walk',crouch:.75,jumpY:.4});assert.equal(social[0].remote.length,1);assert.equal(social[0].remote[0].s.vehicle,'walk');assert.equal(social[0].remote[0].s.crouch,.75);assert.equal(social[0].remote[0].s.jumpY,.4);
socialGuest.close();socialHost.close();
console.log('PASS 3-client mocked Realtime: room presence, shared scooter course, synchronized start/roster, player states, reactions and close; direct no-timer group cruise. Render pixel budget and ranking validated.');
})().catch(e=>{console.error(e);process.exitCode=1;});
