const assert=require('node:assert/strict');

(async()=>{
  const {advanceDrive,newDrive}=await import('../lib/village-drive.ts');
  const initial=newDrive();
  const left=advanceDrive(initial,{gas:false,brake:false,left:true,right:false,boost:false,reverse:false,handbrake:false},.05);
  const right=advanceDrive(initial,{gas:false,brake:false,left:false,right:true,boost:false,reverse:false,handbrake:false},.05);
  assert(left.heading<initial.heading,'left input must rotate the car left');
  assert(right.heading>initial.heading,'right input must rotate the car right');
  const reverseLeft=advanceDrive(initial,{gas:false,brake:false,left:true,right:false,boost:false,reverse:true,handbrake:false},.05);
  const reverseRight=advanceDrive(initial,{gas:false,brake:false,left:false,right:true,boost:false,reverse:true,handbrake:false},.05);
  assert(reverseLeft.heading>initial.heading,'reverse left input must counter-steer the vehicle');
  assert(reverseRight.heading<initial.heading,'reverse right input must counter-steer the vehicle');
  const forward=advanceDrive(initial,{gas:true,brake:false,left:false,right:false,boost:false,reverse:false,handbrake:false},.08);
  assert(forward.speed>0,'accelerator must move the car');
  const backwards=advanceDrive(initial,{gas:false,brake:false,left:false,right:false,boost:false,reverse:true,handbrake:false},.08);
  assert(backwards.speed>0&&backwards.vx* Math.sin(initial.heading)+backwards.vz*Math.cos(initial.heading)<0,'reverse must move opposite the heading');
  console.log('PASS: forward steering, reverse steering, acceleration and reverse direction');
})().catch(error=>{console.error(error);process.exit(1)});
