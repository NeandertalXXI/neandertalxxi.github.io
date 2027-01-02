'use strict';
const $=id=>document.getElementById(id),stage=$('stage'),rest=$('rest'),status=$('status'),connect=$('connect'),disconnect=$('disconnect');
let media=null,ctx=null,timer=null,generation=0,floating=null,mouthEngine=null,mouthLevel=0,lastSignalReport=-Infinity;
const report=text=>status.textContent=text;
function signal(value){$('meter').value=value;$('signal').textContent='Audio recibido: '+value.toFixed(4)}
function release(){
 generation++;clearTimeout(timer);mouthLevel=0;
 media?.getTracks().forEach(t=>t.stop());media=null;
 ctx?.close().catch(()=>{});ctx=null;signal(0);connect.disabled=false;disconnect.disabled=true;
}
function stop(){release();report('Voz desconectada. Boca cerrada.')}
async function startVideo(){try{await rest.play()}catch{report('Pulsa Solo avatar para iniciar la imagen.')}}
function image(path){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('No se pudo cargar '+path));img.src=path})}
connect.disabled=true;
Promise.all([fetch('boca_tracking.json').then(r=>{if(!r.ok)throw Error('Sin seguimiento');return r.json()}),image('boca/cerrada.webp'),image('boca/abierta.webp')]).then(([data,closed,opened])=>{
 mouthEngine=new AteneaMouth.MouthVideo($('mouthCanvas'),rest,closed,opened,data,()=>({connected:!!media,level:mouthLevel}));
 document.body.classList.add('enhanced');connect.disabled=false;report('Preparada. Abre ChatGPT y conecta su voz.');startVideo();
}).catch(error=>{connect.disabled=true;report('No se pudo preparar la boca: '+error.message);startVideo()});
connect.onclick=async()=>{
 release();const token=generation;connect.disabled=true;disconnect.disabled=false;report('Selecciona la pestaña de ChatGPT y activa Compartir audio.');
 try{
  if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Usa Edge o Chrome desde iniciar.py.');
  const selected=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,preferCurrentTab:false,systemAudio:'exclude'});
  if(token!==generation){selected.getTracks().forEach(t=>t.stop());return}
  media=selected;if(!media.getAudioTracks().length)throw Error('Falta audio. Selecciona la pestaña de ChatGPT y marca Compartir audio.');
  selected.getVideoTracks().forEach(t=>t.stop());
  const audio=new AudioContext();ctx=audio;await audio.resume();
  if(token!==generation){audio.close().catch(()=>{});return}
  const source=audio.createMediaStreamSource(new MediaStream(selected.getAudioTracks())),analyser=audio.createAnalyser();
  analyser.fftSize=1024;source.connect(analyser);const samples=new Float32Array(analyser.fftSize);
  selected.getAudioTracks().forEach(t=>t.addEventListener('ended',()=>{if(token===generation)stop()},{once:true}));
  report('Voz conectada. Esperando audio real.');startVideo();
  function tick(now){
   if(token!==generation)return;
   analyser.getFloatTimeDomainData(samples);const rms=Math.sqrt(samples.reduce((sum,value)=>sum+value*value,0)/samples.length);
   mouthLevel=rms>=.004?Math.max(0,Math.min(1,(rms-.003)/.065)):0;
   if(now-lastSignalReport>200){signal(rms);report(rms>=.004?'Recibiendo voz.':'Voz conectada · silencio recibido.');lastSignalReport=now}
   timer=setTimeout(()=>tick(performance.now()),40);
  }
  timer=setTimeout(()=>tick(performance.now()),40);
 }catch(error){if(token===generation){release();report(error.message)}}
};
disconnect.onclick=stop;$('open').onclick=()=>window.open('https://chatgpt.com/','_blank','noopener,noreferrer');
$('compact').onclick=()=>{document.body.classList.add('compact');startVideo()};$('back').onclick=()=>document.body.classList.remove('compact');
document.addEventListener('keydown',event=>{if(event.key==='Escape')document.body.classList.remove('compact')});
$('float').onclick=async()=>{
 if(floating){floating.close();return}
 if(!window.documentPictureInPicture){stage.requestFullscreen?.().catch(()=>report('Usa Solo avatar para ampliar la imagen.'));return}
 try{
  const win=await documentPictureInPicture.requestWindow({width:320,height:570});floating=win;
  const placeholder=document.createElement('div');placeholder.textContent='Avatar en ventana flotante';stage.before(placeholder);
  const style=win.document.createElement('style');style.textContent=document.querySelector('style').textContent+'body{height:100vh}.stage{height:100vh;width:100%;aspect-ratio:auto;border:0;border-radius:0}';
  win.document.head.append(style);win.document.body.classList.add('enhanced');win.document.body.classList.toggle('custom',document.body.classList.contains('custom'));win.document.body.append(stage);mouthEngine?.reschedule();if(typeof customAvatar!=='undefined')customAvatar.reschedule();
  win.addEventListener('pagehide',()=>{placeholder.replaceWith(stage);floating=null;mouthEngine?.reschedule();if(typeof customAvatar!=='undefined')customAvatar.reschedule();startVideo()},{once:true});startVideo();
 }catch(error){report('Ventana flotante: '+error.message)}
};
if(!window.documentPictureInPicture)$('float').textContent='Pantalla completa';
window.addEventListener('pagehide',()=>{release();mouthEngine?.stop();floating?.close()});
