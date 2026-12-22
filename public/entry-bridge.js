'use strict';
window.addEventListener('lab:park',()=>{if(driving)leaveCar();if(dialog.open)dialog.close();closeProfile();});

window.addEventListener('lab:open-room',event=>{const id=event.detail?.id;if(!['founder','data','observatory','workshop','best','music','game','book','writing','photo','resume','creator'].includes(id))return;drag.moved=false;if(id==='music'){if(typeof openMusicHouse==='function')openMusicHouse(document.activeElement);}else openRoom(id,document.activeElement);});
