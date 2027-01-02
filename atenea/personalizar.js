/* Imágenes y configuración de avatar: procesamiento y almacenamiento en este navegador. */
(function(root){
 'use strict';
 const MAX_FILE=8*1024*1024,MAX_DATA=3*1024*1024;
 function validateMouth(mouth){
  if(!Array.isArray(mouth)||mouth.length!==2)throw Error('Marca las dos comisuras de la boca.');
  for(const p of mouth)if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)throw Error('Posición de boca inválida.');
  const width=Math.hypot(mouth[1].x-mouth[0].x,mouth[1].y-mouth[0].y);
  if(width<.02||width>.65)throw Error('Las comisuras están demasiado cerca o lejos. Vuelve a marcarlas.');
  return mouth;
 }
 function validatePack(pack){
  if(!pack||pack.format!=='atenea-avatar'||pack.version!==1||typeof pack.image!=='string'||pack.image.length>MAX_DATA||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(pack.image))throw Error('El archivo no es un avatar de ATENEA válido.');
  validateMouth(pack.mouth);return {format:'atenea-avatar',version:1,image:pack.image,mouth:pack.mouth.map(p=>({x:p.x,y:p.y}))};
 }
 function imageKind(bytes){
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpeg';
  if([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'png';
  if(String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'webp';
  throw Error('Usa una imagen PNG, JPG o WebP. No se admiten SVG ni archivos ejecutables.');
 }
 function containPoint(rect,width,height,clientX,clientY){
  const scale=Math.min(rect.width/width,rect.height/height),left=(rect.width-width*scale)/2,top=(rect.height-height*scale)/2;
  const x=(clientX-rect.left-left)/scale,y=(clientY-rect.top-top)/scale;
  if(x<0||x>width||y<0||y>height)return null;
  return {x:x/width,y:y/height};
 }
 function loadImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('No se pudo leer la imagen.'));img.src=url})}
 function checkSize(img){if(img.naturalWidth<64||img.naturalHeight<64||img.naturalWidth*img.naturalHeight>20000000)throw Error('La imagen debe tener al menos 64×64 píxeles y no superar 20 megapíxeles.')}
 async function readPhoto(file,doc){
  if(!file||file.size>MAX_FILE)throw Error('La imagen puede ocupar como máximo 8 MB.');
  imageKind(new Uint8Array(await file.slice(0,12).arrayBuffer()));
  const url=URL.createObjectURL(file);
  try{
   const img=await loadImage(url);checkSize(img);
   const scale=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight)),canvas=doc.createElement('canvas');
   canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);
   const ctx=canvas.getContext('2d');ctx.fillStyle='#06121e';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL('image/jpeg',.9);if(data.length>MAX_DATA)throw Error('La imagen preparada es demasiado grande. Prueba otra más pequeña.');
   return {image:await loadImage(data),data};
  }finally{URL.revokeObjectURL(url)}
 }
 async function decodePack(pack){pack=validatePack(pack);const image=await loadImage(pack.image);checkSize(image);return {pack,image}}
 class Store{
  async open(){return new Promise((resolve,reject)=>{const request=indexedDB.open('atenea-avatar-local',1);request.onupgradeneeded=()=>request.result.createObjectStore('avatar');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(Error('No se pudo abrir el almacenamiento local.'))})}
  async action(kind,value){const db=await this.open();return new Promise((resolve,reject)=>{const tx=db.transaction('avatar',kind==='get'?'readonly':'readwrite'),store=tx.objectStore('avatar');let result;const request=kind==='get'?store.get('custom'):kind==='put'?store.put(value,'custom'):store.delete('custom');request.onsuccess=()=>result=request.result;tx.oncomplete=()=>{db.close();resolve(result)};tx.onerror=()=>{db.close();reject(Error('No se pudo guardar el avatar en este navegador.'))};tx.onabort=()=>{db.close();reject(Error('Guardado cancelado.'))}})}
  get(){return this.action('get')}put(value){return this.action('put',validatePack(value))}delete(){return this.action('delete')}
 }
 class PhotoAvatar{
  constructor(canvas,getState){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.getState=getState;this.envelope=new root.AteneaMouth.AudioMouth();this.calibrating=false;this.points=[];this.stopped=false;this.last=-Infinity;this.draw=this.draw.bind(this);this.reschedule()}
  setImage(image,mouth=[]){this.image=image;this.canvas.width=image.naturalWidth;this.canvas.height=image.naturalHeight;this.points=mouth;this.envelope.reset();this.buildPatch()}
  buildPatch(){
   if(!this.image||this.points.length!==2)return;
   validateMouth(this.points);
   const w=this.canvas.width,h=this.canvas.height,points=this.points.map(p=>({x:p.x*w,y:p.y*h})).sort((a,b)=>a.x-b.x);
   this.cx=(points[0].x+points[1].x)/2;this.cy=(points[0].y+points[1].y)/2;
   this.angle=Math.atan2(points[1].y-points[0].y,points[1].x-points[0].x);this.mouthWidth=Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y);
   const doc=this.canvas.ownerDocument;this.patch=doc.createElement('canvas');this.warped=doc.createElement('canvas');
   const pw=Math.max(16,Math.round(this.mouthWidth*1.5)),ph=Math.max(12,Math.round(this.mouthWidth*.9));
   for(const c of [this.patch,this.warped]){c.width=pw;c.height=ph}
   const p=this.patch.getContext('2d');p.translate(pw/2,ph/2);p.rotate(-this.angle);p.drawImage(this.image,-this.cx,-this.cy);
  }
  draw(now){
   if(this.stopped)return;this.frameView=this.canvas.ownerDocument.defaultView;this.frame=this.frameView.requestAnimationFrame(this.draw);
   if(now-this.last<1000/24||!this.image)return;this.last=now;
   const ctx=this.ctx,state=this.getState();ctx.drawImage(this.image,0,0,this.canvas.width,this.canvas.height);
   const opening=this.envelope.step(now,!this.calibrating&&state.active&&state.connected?state.level:0);
   if(this.calibrating){ctx.fillStyle='#56eaff';for(const p of this.points){ctx.beginPath();ctx.arc(p.x*this.canvas.width,p.y*this.canvas.height,Math.max(3,this.canvas.width*.007),0,Math.PI*2);ctx.fill()}return}
   if(!this.patch||opening===0)return;
   const pw=this.patch.width,ph=this.patch.height,mid=ph/2,radius=this.mouthWidth/2,gap=opening*this.mouthWidth*.13,p=this.warped.getContext('2d');p.clearRect(0,0,pw,ph);
   for(let x=0;x<pw;x+=2){
    const width=Math.min(2,pw-x),weight=Math.max(0,1-Math.pow((x+width/2-pw/2)/radius,2)),g=gap*weight;
    p.fillStyle='#170c11';p.fillRect(x,mid-g,width,g*2+1);
    p.drawImage(this.patch,x,0,width,mid,x,0,width,mid-g);
    p.drawImage(this.patch,x,mid,width,ph-mid,x,mid+g,width,ph-mid-g);
   }
   p.save();p.globalCompositeOperation='destination-in';p.translate(pw/2,ph/2);p.scale(pw/2,ph/2);const fade=p.createRadialGradient(0,0,.7,0,0,1);fade.addColorStop(0,'black');fade.addColorStop(1,'transparent');p.fillStyle=fade;p.fillRect(-1,-1,2,2);p.restore();
   ctx.save();ctx.translate(this.cx,this.cy);ctx.rotate(this.angle);ctx.drawImage(this.warped,-pw/2,-ph/2);ctx.restore();
  }
  reschedule(){if(this.frameView){try{this.frameView.cancelAnimationFrame(this.frame)}catch{}}if(this.stopped)return;this.last=-Infinity;this.frameView=this.canvas.ownerDocument.defaultView;this.frame=this.frameView.requestAnimationFrame(this.draw)}
  stop(){this.stopped=true;this.envelope.reset();this.frameView.cancelAnimationFrame(this.frame)}
 }
 root.AvatarPersonal={validatePack,validateMouth,imageKind,containPoint,readPhoto,decodePack,Store,PhotoAvatar,MAX_FILE};
 if(typeof module!=='undefined')module.exports=root.AvatarPersonal;
})(typeof window!=='undefined'?window:globalThis);
