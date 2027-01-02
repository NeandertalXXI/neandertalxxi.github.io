'use strict';
const customCanvas=document.getElementById('customCanvas'),picker=document.getElementById('avatarChoice');
const info=document.getElementById('customStatus'),store=new AvatarPersonal.Store();
let customData=null,customImage=null,customMode=false,customBusy=false,customGeneration=0;
const customAvatar=new AvatarPersonal.PhotoAvatar(customCanvas,()=>({active:customMode,connected:!!media,level:mouthLevel}));
function customReport(message){info.textContent=message}
function chooseAvatar(value){
 if(value==='custom'&&!customImage){customReport('Carga una imagen y marca su boca primero.');picker.value='atenea';return}
 customMode=value==='custom';picker.value=customMode?'custom':'atenea';document.body.classList.toggle('custom',customMode);floating?.document.body.classList.toggle('custom',customMode);
 try{localStorage.setItem('atenea.avatar.choice',picker.value)}catch{}
 if(!customMode){customAvatar.calibrating=false;rest.play().catch(()=>{})}
}
picker.onchange=()=>chooseAvatar(picker.value);
async function installPack(raw,save=true,generation=customGeneration){
 const {pack,image}=await AvatarPersonal.decodePack(raw);if(generation!==customGeneration)return;customData=pack;customImage=image;customAvatar.setImage(image,pack.mouth);customAvatar.calibrating=false;
 picker.querySelector('option[value="custom"]').disabled=false;chooseAvatar('custom');
 if(save){try{await store.put(pack);customReport('Avatar guardado en este navegador. Puedes exportarlo para conservar una copia.')}catch(error){customReport('Avatar listo en esta sesión. '+error.message+' Puedes exportarlo.')}}
}
function calibrate(){
 if(!customImage)return;customAvatar.points=[];customAvatar.patch=null;customAvatar.calibrating=true;chooseAvatar('custom');
 customReport('Marca sobre la imagen la comisura izquierda de la boca y después la derecha. Mejor una imagen frontal con la boca cerrada.');
}
document.getElementById('photo').onchange=async event=>{
 if(customBusy)return;const file=event.target.files[0];if(!file)return;
 customBusy=true;const generation=++customGeneration;customReport('Preparando imagen local…');
 try{const photo=await AvatarPersonal.readPhoto(file,document);if(generation!==customGeneration)return;customImage=photo.image;customData={format:'atenea-avatar',version:1,image:photo.data,mouth:[]};customAvatar.setImage(customImage);picker.querySelector('option[value="custom"]').disabled=false;calibrate()}
 catch(error){customReport(error.message)}finally{customBusy=false;event.target.value=''}
};
customCanvas.addEventListener('click',async event=>{
 if(!customAvatar.calibrating||!customImage||customBusy)return;
 const point=AvatarPersonal.containPoint(customCanvas.getBoundingClientRect(),customCanvas.width,customCanvas.height,event.clientX,event.clientY);if(!point)return;
 customAvatar.points.push(point);
 if(customAvatar.points.length===1){customReport('Ahora marca la otra comisura de la boca.');return}
 try{AvatarPersonal.validateMouth(customAvatar.points);customData.mouth=customAvatar.points.map(p=>({x:p.x,y:p.y}));customAvatar.buildPatch();customAvatar.calibrating=false;customBusy=true;
  try{await store.put(customData);customReport('Ajuste guardado. Conecta el audio de ChatGPT para probarlo.')}catch(error){customReport('Ajuste listo para esta sesión. Exporta una copia: '+error.message)}
 }catch(error){customAvatar.points=[];customReport(error.message)}finally{customBusy=false}
});
document.getElementById('recalibrate').onclick=()=>{if(!customBusy)calibrate()};
document.getElementById('exportAvatar').onclick=()=>{
 try{const pack=AvatarPersonal.validatePack(customData),url=URL.createObjectURL(new Blob([JSON.stringify(pack)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='Mi_avatar.atenea.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(error){customReport(error.message)}
};
document.getElementById('importAvatar').onchange=async event=>{
 if(customBusy)return;const file=event.target.files[0];if(!file)return;customBusy=true;
 try{if(file.size>4*1024*1024)throw Error('El archivo de avatar supera 4 MB.');await installPack(JSON.parse(await file.text()))}catch(error){customReport('No se pudo importar: '+error.message)}finally{customBusy=false;event.target.value=''}
};
document.getElementById('deleteAvatar').onclick=async()=>{
 if(customBusy)return;++customGeneration;customData=null;customImage=null;customAvatar.image=null;customAvatar.patch=null;customAvatar.calibrating=false;
 chooseAvatar('atenea');picker.querySelector('option[value="custom"]').disabled=true;
 try{await store.delete();customReport('Imagen y ajuste borrados de este navegador.')}catch(error){customReport('Retirada de la sesión. No se pudo borrar el almacenamiento: '+error.message)}
};
(async()=>{try{const generation=customGeneration,pack=await store.get();if(!pack||generation!==customGeneration||customBusy)return;const choice=localStorage.getItem('atenea.avatar.choice');await installPack(pack,false,generation);if(choice!=='custom')chooseAvatar('atenea');customReport('Tu avatar guardado está disponible.')}catch(error){customReport('Puedes usar una imagen en esta sesión y exportarla. '+error.message)}})();
window.addEventListener('pagehide',()=>customAvatar.stop());
