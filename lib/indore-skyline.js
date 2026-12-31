// World-space matte paintings: fixed at the map perimeter, not attached to the camera.
// Each row is an original transparent photo-style panorama. The inner ring leaves
// the entire existing playable/collision area untouched, while the outer ring adds parallax.
// UVs refer to the source image's measured transparent row gaps, not equal thirds.
const sourceWidth=2172,sourceHeight=724;
export const skylineRows=Object.fromEntries([['old',1,272],['modern',288,507],['green',518,712]].map(([name,top,bottom])=>[name,{aspect:(sourceWidth/2)/(bottom-top),variants:[0,1].map(i=>[(i*sourceWidth/2+2)/sourceWidth,1-bottom/sourceHeight,((i+1)*sourceWidth/2-2)/sourceWidth,1-top/sourceHeight])}]));
export function skylineQuads(rows=skylineRows){
  const quads=[];
  // Camera/player bounds are x +/-100, z +/-96. The closest panels are beyond even
  // the chase camera. South-east is the Gulawat-inspired countryside.
  const layers=[{x:115,z:111,step:5,scale:1},{x:141,z:139,step:5,scale:1.30}];
  for(const [layer,{x,z,step,scale}] of layers.entries()){
    const sides=[
      {a:[-x,-z],b:[x,-z],themes:['old','old','old','old','modern']},
      {a:[x,-z],b:[x,z],themes:['modern','modern','modern','green','green']},
      {a:[x,z],b:[-x,z],themes:['green','green','old','old','old']},
      {a:[-x,z],b:[-x,-z],themes:['old','old','old','old','old']},
    ];
    for(const [side,{a,b,themes}] of sides.entries())for(let i=0;i<step;i++){
      const key=themes[i],row=rows[key];if(!row)continue;
      const t0=i/step,t1=(i+1)/step,dx=b[0]-a[0],dz=b[1]-a[1];
      const width=Math.hypot(dx,dz)/step;
      // Keep the actual photo proportions. Vary roof lines, but keep the foot
      // of each mural on the terrain, and overlap neighbours just enough to hide seams.
      const height=width/row.aspect*scale*(key==='modern'?1.25:1)*(.97+((i+side+layer)%3)*.07);
      const point=(t,y)=>[a[0]+dx*t,y,a[1]+dz*t];
      const overlap=.0035,base=-.16;
      // Order the endpoints left to right as seen from inside the city. All
      // building signage therefore remains unmirrored.
      quads.push({theme:key,layer,points:[point(t0-overlap,base),point(t1+overlap,base),point(t1+overlap,base+height),point(t0-overlap,base+height)],uv:row.variants[(i+side+layer)%2]});
    }
  }
  return quads;
}
