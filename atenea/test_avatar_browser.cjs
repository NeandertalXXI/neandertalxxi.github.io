const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(__dirname+'/avatar.js','utf8');
(async()=>{
 let level=0,id=0,timers=new Map(),state;
 const elements=Object.fromEntries(['stage','rest','status','connect','disconnect','mouthCanvas','meter','signal','open','compact','back','float'].map(id=>[id,{style:{},classList:{add(){},remove(){}},play:async()=>{},textContent:'',disabled:false}]));
 const audio={stop(){this.stopped=true},addEventListener(){}},video={stop(){this.stopped=true}};
 const media={getAudioTracks:()=>[audio],getVideoTracks:()=>[video],getTracks:()=>[audio,video]};
 const env={console,Float32Array,Math,Number,Image:class{set src(value){queueMicrotask(()=>this.onload())}},
  AteneaMouth:{MouthVideo:class{constructor(...args){state=args[5]}stop(){}}},
  fetch:async()=>({ok:true,json:async()=>({})}),document:{getElementById:id=>elements[id],body:{classList:{add(){}}},addEventListener(){}},
  window:{addEventListener(){},open(){}},navigator:{mediaDevices:{getDisplayMedia:async()=>media}},
  AudioContext:class{async close(){}async resume(){}createMediaStreamSource(){return {connect(){}}}createAnalyser(){return {getFloatTimeDomainData(data){data.fill(level)}}}},
  MediaStream:class{},performance:{now:()=>0},setTimeout(fn){timers.set(++id,fn);return id},clearTimeout:id=>timers.delete(id)};
 vm.createContext(env);vm.runInContext(script,env);await new Promise(setImmediate);
 assert.equal(elements.connect.disabled,false);await elements.connect.onclick();
 function tick(now,value){level=value;const [id,fn]=timers.entries().next().value;timers.delete(id);env.performance.now=()=>now;fn()}
 tick(1000,.06);assert.ok(state().level>0);assert.ok(elements.meter.value>0);
 tick(1300,0);assert.equal(state().level,0);assert.match(elements.status.textContent,/silencio/);
 for(let t=1400;t<4000;t+=50){tick(t,0);assert.equal(state().level,0)}
 elements.disconnect.onclick();assert.equal(timers.size,0);assert.ok(audio.stopped);
 assert.ok(!script.includes('hablando.mp4'));assert.ok(!script.includes('Math.sin'));
 console.log('OK: captura simulada usa RMS real de entrada, el silencio entrega cero y Desconectar libera audio. Sin vídeo de habla ni generador periódico.');
})().catch(error=>{console.error(error);process.exitCode=1});
