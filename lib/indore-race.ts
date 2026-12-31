import { createClient } from '@supabase/supabase-js';

export type RaceSnapshot = {raceId:string;x:number;z:number;yaw:number;speed:number;lap:number;gate:number;finish:number;vehicle?:'walk'|'scooter'|'auto'|'car'|'sport';jumpY?:number;crouch?:number};
export type Racer = {id:string;role:'host'|'guest';joinedAt:number};
export type RaceCourse = 'rajwada'|'scooter';
export type RaceStart = {id:string;startAt:number;mode:'online';index:number;laps:number;course:RaceCourse;size:number;cruise?:boolean};
export type Lobby = {code:string;host:boolean;members:Racer[];self:string};
export const reactions=['Bhiyao!','Aaraam se!','Poha break?','Kantaap!','Chalo Rajwada!'] as const;
export type RaceReaction=typeof reactions[number];
type Callbacks = {onReaction?:(message:RaceReaction)=>void;onLobby:(l:Lobby)=>void;onStart:(r:RaceStart)=>void;onRemote:(id:string,s:RaceSnapshot&{color:number})=>void;onLeave:(id:string)=>void;onError:(s:string)=>void};
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newRoomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(7)),b=>alphabet[b%alphabet.length]).join('');
export const normalizeCode=(s:string)=>s.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
const validId=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s);
const numberIn=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
function validSnapshot(s:unknown):s is RaceSnapshot {
  if(!s||typeof s!=='object')return false;
  const v=s as RaceSnapshot;
  return validId(v.raceId)&&numberIn(v.x,-100,100)&&numberIn(v.z,-96,96)&&numberIn(v.yaw,-30,30)&&numberIn(v.speed,-50,50)&&numberIn(v.lap,0,3)&&Number.isInteger(v.lap)&&numberIn(v.gate,0,24)&&Number.isInteger(v.gate)&&numberIn(v.finish,0,3600000)&&(v.vehicle===undefined||['walk','scooter','auto','car','sport'].includes(v.vehicle))&&(v.jumpY===undefined||numberIn(v.jumpY,0,1))&&(v.crouch===undefined||numberIn(v.crouch,0,1));
}
export type RaceRoom={start:(laps:number,course:RaceCourse,cruise?:boolean)=>Promise<void>;sendState:(s:RaceSnapshot)=>void;react:(message:RaceReaction)=>void;close:()=>void};
export async function connectRaceRoom(codeInput:string,host:boolean,callbacks:Callbacks):Promise<RaceRoom>{
  const code=normalizeCode(codeInput);
  if(!/^[A-HJ-NP-Z2-9]{7}$/.test(code))throw Error('Enter a valid seven-character room code.');
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key)throw Error('The portfolio Realtime project is not configured.');
  // Race identities are anonymous and separate from the portfolio owner session.
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}),id=crypto.randomUUID(),me:Racer={id,role:host?'host':'guest',joinedAt:Date.now()};
  const channel=client.channel('indore-race:v4:'+code,{config:{private:false,broadcast:{self:false,ack:true},presence:{key:id}}});
  let closed=false,connected=false,tracked=false,active='',roster:string[]=[],members:Racer[]=[],lastSent=0,lastReaction=0,requesting=false,started=false,connectionIssue='',timeout:ReturnType<typeof setTimeout>|undefined;
  let resolveReady:()=>void=()=>{},rejectReady:(e:Error)=>void=()=>{};
  const ready=new Promise<void>((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
  function close(){if(closed)return;closed=true;clearTimeout(timeout);void client.removeChannel(channel).finally(()=>client.realtime.disconnect());}
  function fail(message:string){if(closed)return;close();if(connected)callbacks.onError(message);else rejectReady(Error(message));}
  function send(event:string,payload:object){return channel.send({type:'broadcast',event,payload});}
  function currentHost(){return members.find(m=>m.role==='host');}
  function sync(){
    if(closed)return;
    const previous=members;
    members=Object.values(channel.presenceState<Racer>()).flat().filter(m=>validId(m.id)&&(m.role==='host'||m.role==='guest')&&numberIn(m.joinedAt,0,Number.MAX_SAFE_INTEGER)).sort((a,b)=>Number(b.role==='host')-Number(a.role==='host')||a.joinedAt-b.joinedAt||a.id.localeCompare(b.id));
    members=members.filter((m,i)=>members.findIndex(other=>other.id===m.id)===i);
    if(previous.some(m=>m.role==='host')&&!currentHost()&&connected&&!host){fail('The host left the room.');return;}
    if(!host&&currentHost()&&!tracked&&!requesting){
      if(members.length>=6){fail('This room is full.');return;}
      requesting=true;
      void channel.track(me).then(result=>{if(result!=='ok')fail('Could not join the race room.');else{tracked=true;sync();}}).catch(()=>fail('Could not join the race room.'));
    }
    if(tracked&&currentHost()&&members.some(m=>m.id===id)){
      if(members.findIndex(m=>m.id===id)>=6){fail('This room is full.');return;}
      if(!connected){connected=true;clearTimeout(timeout);resolveReady();}
      callbacks.onLobby({code,host,members:members.slice(0,6),self:id});
    }
    previous.filter(p=>!members.some(m=>p.id===m.id)).forEach(p=>callbacks.onLeave(p.id));
  }
  function acceptStart(p:Record<string,unknown>){
    if(closed||started||(p.cruise!==undefined&&typeof p.cruise!=='boolean')||!['rajwada','scooter'].includes(String(p.course))||p.host!==currentHost()?.id||!validId(p.id)||!numberIn(p.startAt,Date.now()-1000,Date.now()+15000)||!numberIn(p.laps,1,3)||!Number.isInteger(p.laps)||!Array.isArray(p.roster)||p.roster.length<2||p.roster.length>6||!p.roster.every(validId)||new Set(p.roster).size!==p.roster.length||!p.roster.includes(id))return;
    active=p.id;roster=p.roster;started=true;lastSent=0;callbacks.onStart({id:active,startAt:p.startAt,mode:'online',index:roster.indexOf(id),laps:p.laps,course:p.course as RaceCourse,size:roster.length,cruise:p.cruise===true});
  }
  channel.on('presence',{event:'sync'},sync)
    .on('broadcast',{event:'start'},({payload})=>acceptStart(payload))
    .on('broadcast',{event:'state'},({payload})=>{
      if(!active||!validId(payload.id)||payload.id===id||!roster.includes(payload.id)||!members.some(m=>m.id===payload.id)||!validSnapshot(payload.state)||payload.state.raceId!==active)return;
      callbacks.onRemote(payload.id,{...payload.state,color:roster.indexOf(payload.id)});
    })
    .on('broadcast',{event:'reaction'},({payload})=>{if(active&&roster.includes(payload.id)&&payload.id!==id&&members.some(m=>m.id===payload.id)&&payload.raceId===active&&reactions.includes(payload.message))callbacks.onReaction?.(payload.message);})
    .on('broadcast',{event:'busy'},({payload})=>{if(!host&&!started&&payload.host===currentHost()?.id&&payload.id===id)fail('A race is already in progress. Ask the host to create a new room.');})
    .on('presence',{event:'join'},({newPresences})=>{if(host&&started)for(const p of newPresences){if(validId(p.id)&&!roster.includes(p.id))void send('busy',{host:id,id:p.id});}})
    .subscribe((status,err)=>{
      if(closed)return;
      if(status==='SUBSCRIBED'){if(host&&!tracked&&!requesting){requesting=true;void channel.track(me).then(result=>{if(result!=='ok')fail('Could not create room.');else{tracked=true;sync();}}).catch(()=>fail('Could not create room.'));}}
      else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
        const reason=String(err?.message||'').toLowerCase();
        connectionIssue=reason.includes('private')||reason.includes('unauthorized')||reason.includes('not authorized')?'Realtime channel access is not enabled for guests.':reason.includes('token')||reason.includes('jwt')?'The portfolio Realtime credentials were rejected.':reason.includes('too_many')||reason.includes('rate limit')?'Realtime is at its connection limit.':'Realtime connection unavailable ('+status+').';
        if(connected)fail(connectionIssue+' Try joining again.');else console.warn('[GALI] Realtime unavailable:',status,connectionIssue);
      }
    });
  timeout=setTimeout(()=>fail(connectionIssue||(host?'Could not create a room. Realtime may be unavailable.':'Room not found or Realtime is unavailable. Ask the host for a fresh code.')),12000);
  await ready;
  return {
    async start(laps,course,cruise=false){
      if(course!=='rajwada'&&course!=='scooter')throw Error('Select a valid racing vehicle.');
      if(!host||!connected||started||members.length<2)throw Error('Wait for at least one friend to join.');
      const ids=members.slice(0,6).map(m=>m.id);
      const payload={host:id,id:crypto.randomUUID(),startAt:Date.now()+4500,laps:Math.max(1,Math.min(3,Math.floor(laps))),roster:ids,course,cruise};
      const result=await send('start',payload);if(result!=='ok')throw Error('Start signal failed. Please try again.');acceptStart(payload);
    },
    sendState(state){if(!connected||!active||state.raceId!==active||Date.now()-lastSent<115)return;lastSent=Date.now();void send('state',{id,state}).catch(()=>{});},
    react(message){if(!connected||!active||!reactions.includes(message)||Date.now()-lastReaction<1800)return;lastReaction=Date.now();void send('reaction',{id,raceId:active,message}).catch(()=>{});},
    close,
  };
}
