/** The playable route uses exactly the same ellipse as the diorama's road mesh. */
export const ROAD_X=11, ROAD_Z=9, ROAD_HALF_WIDTH=.725, TAU=Math.PI*2;
export type DriveInput={gas:boolean;brake:boolean;left:boolean;right:boolean;boost:boolean};
export const emptyInput=():DriveInput=>({gas:false,brake:false,left:false,right:false,boost:false});
export type DriveState={angle:number;offset:number;speed:number;elapsed:number;progress:number;lap:number;checkpoint:number;collisions:number;finished:boolean;started:boolean;targetLaps:number;boost:number};
export const newDrive=(targetLaps=1):DriveState=>({angle:0,offset:0,speed:0,elapsed:0,progress:0,lap:0,checkpoint:0,collisions:0,finished:false,started:false,targetLaps,boost:1});
export function roadPose(angle:number,offset=0){const dx=-ROAD_X*Math.sin(angle),dz=ROAD_Z*Math.cos(angle),len=Math.hypot(dx,dz);return {x:ROAD_X*Math.cos(angle)+dz/len*offset,z:ROAD_Z*Math.sin(angle)-dx/len*offset,heading:Math.atan2(dx,dz),lengthPerRadian:len};}
export function advanceDrive(previous:DriveState,input:DriveInput,dt:number):DriveState{
 const s={...previous};dt=Math.max(0,Math.min(.08,dt));if(!dt||s.finished)return s;
 if(input.gas||input.brake)s.started=true;
 const accel=input.gas?(input.boost&&s.boost>0?3.7:2.5):input.brake?-5.0:-1.2;
 let speed=s.speed+accel*dt;if(!input.gas&&!input.brake)speed=Math.max(0,speed);speed=Math.max(0,Math.min(input.boost&&s.boost>0?8.8:7,speed));
 const steering=(input.right?1:0)-(input.left?1:0),edge=ROAD_HALF_WIDTH-.24;
 let offset=s.offset+steering*speed*.46*dt;if(!steering)offset*=Math.exp(-dt*1.4);
 if(Math.abs(offset)>edge){if(Math.abs(s.offset)<edge-.001)s.collisions++;offset=Math.max(-edge,Math.min(edge,offset));speed*=Math.pow(.5,dt*4);}
 s.speed=speed;s.offset=offset;s.boost=Math.max(0,Math.min(1,s.boost+(input.boost&&input.gas?-.32:.13)*dt));
 const da=speed*dt/roadPose(s.angle).lengthPerRadian;s.angle=(s.angle+da)%TAU;s.progress+=da;if(s.started)s.elapsed+=dt;s.checkpoint=Math.floor((s.progress%TAU)/(TAU/4));s.lap=Math.floor(s.progress/TAU);
 if(s.lap>=s.targetLaps){s.finished=true;s.speed=0;s.checkpoint=0;}return s;
}
