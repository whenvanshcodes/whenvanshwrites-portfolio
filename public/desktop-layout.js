'use strict';
// Fit the full illustration on desktop; keep the closer mobile driving camera.
const priorDesktopResize=resize;
resize=function(){if(window.innerWidth<=700){if(driving){priorDesktopResize();return;}const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;view.fit=Math.min(w/(1740*view.zoom),h/(1240*view.zoom));renderView();return;}const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;view.fit=Math.min(w/(1750*view.zoom),h/(1240*view.zoom));renderView();};
const priorDesktopLeaveCar=leaveCar;
leaveCar=function(...args){priorDesktopLeaveCar(...args);if(window.innerWidth>700){view.x=0;view.y=0;view.zoom=1.05;resize();}};
window.addEventListener('resize',()=>resize());requestAnimationFrame(()=>resize());
