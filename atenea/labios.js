/* ATENEA: boca estática cerrada + apertura controlada SOLO por la señal de audio. */
(function(root){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function validateTracking(data){
  if(!data||data.version!==2||data.width!==360||data.height!==640||data.fps!==24||data.frames.length!==168||data.duration!==7)throw Error('Seguimiento neutro incompatible.');
  data.frames.forEach((f,i)=>{if(!Number.isFinite(f.x)||!Number.isFinite(f.y)||Math.abs(f.t-i/24)>.001||f.x<110||f.x>150||f.y<250||f.y>280)throw Error('Posición neutra inválida.')});
  return data;
 }
 function trackingAt(data,time){
  const pos=((time%data.duration)+data.duration)%data.duration*data.fps;
  const index=Math.min(data.frames.length-1,Math.floor(pos)),a=data.frames[index],b=data.frames[(index+1)%data.frames.length],mix=pos-Math.floor(pos);
  return {x:a.x+(b.x-a.x)*mix,y:a.y+(b.y-a.y)*mix};
 }
 class AudioMouth{
  constructor(){this.value=0;this.last=null;this.lastSignal=-Infinity}
  step(now,level){
   const target=Number.isFinite(level)?clamp(level,0,1):0;
   const dt=this.last===null?42:clamp(now-this.last,0,200);this.last=now;
   if(target>0)this.lastSignal=now;
   this.value+=(target-this.value)*(1-Math.exp(-dt/(target>this.value?35:45)));
   if(target===0&&(this.value<.015||now-this.lastSignal>=180))this.value=0;
   return this.value;
  }
  reset(){this.value=0;this.last=null;this.lastSignal=-Infinity}
 }
 function applyFeather(ctx){
  ctx.save();ctx.globalCompositeOperation='destination-in';ctx.translate(55,35);ctx.scale(55,35);
  const gradient=ctx.createRadialGradient(0,0,.60,0,0,1);gradient.addColorStop(0,'rgba(0,0,0,1)');gradient.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 class MouthVideo{
  constructor(canvas,video,closed,opened,data,getState){
   this.canvas=canvas;this.context=canvas.getContext('2d',{alpha:false});if(!this.context)throw Error('Canvas no disponible.');
   this.video=video;this.data=validateTracking(data);this.getState=getState;this.opened=opened;
   canvas.width=360;canvas.height=640;this.stopped=false;this.last=-Infinity;this.envelope=new AudioMouth();
   const doc=canvas.ownerDocument;this.closed=doc.createElement('canvas');this.warped=doc.createElement('canvas');
   for(const patch of [this.closed,this.warped]){patch.width=110;patch.height=70}
   const c=this.closed.getContext('2d');c.drawImage(closed,0,0,110,70);applyFeather(c);
   this.draw=this.draw.bind(this);this.reschedule();
  }
  draw(now){
   if(this.stopped)return;
   this.frameView=this.canvas.ownerDocument.defaultView;this.frame=this.frameView.requestAnimationFrame(this.draw);
   if(now-this.last<1000/24)return;this.last=now;if(this.video.readyState<2)return;
   const state=this.getState(),level=state.connected?state.level:0;
   const opening=this.envelope.step(now,level),track=trackingAt(this.data,this.video.currentTime),ctx=this.context;
   ctx.drawImage(this.video,0,0,360,640);
   // Siempre se cubre la boca grabada con la misma muestra cerrada.
   ctx.drawImage(this.closed,track.x,track.y,110,70);
   if(opening===0)return;
   const patch=this.warped.getContext('2d');patch.clearRect(0,0,110,70);
   const gap=1+opening*9,source=[0,18,38,70],target=[0,28-gap,28+gap,70];
   for(let i=0;i<3;i++)patch.drawImage(this.opened,0,source[i],110,source[i+1]-source[i],0,target[i],110,target[i+1]-target[i]);
   applyFeather(patch);ctx.save();ctx.globalAlpha=Math.min(1,opening*4);ctx.drawImage(this.warped,track.x,track.y,110,70);ctx.restore();
  }
  reschedule(){if(this.frameView){try{this.frameView.cancelAnimationFrame(this.frame)}catch{}}if(this.stopped)return;this.last=-Infinity;this.frameView=this.canvas.ownerDocument.defaultView;this.frame=this.frameView.requestAnimationFrame(this.draw)}
  stop(){this.stopped=true;this.envelope.reset();try{this.frameView.cancelAnimationFrame(this.frame)}catch{}}
 }
 root.AteneaMouth={MouthVideo,AudioMouth,validateTracking,trackingAt};
 if(typeof module!=='undefined')module.exports=root.AteneaMouth;
})(typeof window!=='undefined'?window:globalThis);
