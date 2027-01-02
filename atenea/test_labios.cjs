const fs=require('node:fs'),assert=require('node:assert/strict');
const {AudioMouth,MouthVideo,validateTracking}=require('./labios.js');
const data=validateTracking(JSON.parse(fs.readFileSync(__dirname+'/boca_tracking.json','utf8')));
const env=new AudioMouth();
for(let t=0;t<20000;t+=40)assert.equal(env.step(t,0),0,'Sin señal, ninguna apertura autónoma');
assert.ok(env.step(20040,.8)>0);for(let t=20080;t<=20400;t+=40)env.step(t,0);
assert.equal(env.value,0,'El silencio cierra completamente después del sonido');
function context(){return {draws:[],drawImage(...args){this.draws.push(args)},save(){},restore(){},translate(){},scale(){},createRadialGradient(){return {addColorStop(){}}},fillRect(){},clearRect(){}}}
const view={requestAnimationFrame(){return 1},cancelAnimationFrame(){}};
const doc={defaultView:view,createElement(){const ctx=context();return {width:0,height:0,getContext:()=>ctx}}};
const main=context(),canvas={ownerDocument:doc,getContext:()=>main},video={readyState:2,currentTime:0};
let level=0;const engine=new MouthVideo(canvas,video,{id:'closed'},{id:'open'},data,()=>({connected:true,level}));
const active=engine.warped.getContext('2d');
for(let i=0;i<168;i++){video.currentTime=i/24;engine.last=-Infinity;engine.draw(i*42)}
assert.equal(active.draws.length,0,'El avance del vídeo no dibuja nunca la boca abierta en silencio');
assert.ok(main.draws.every(call=>call[0]===video||call[0]===engine.closed));
level=.8;engine.last=-Infinity;engine.draw(8000);assert.ok(active.draws.length>0);
level=0;for(let t=8040;t<8400;t+=42){engine.last=-Infinity;engine.draw(t)}
const before=active.draws.length;
for(let t=8400;t<14000;t+=42){video.currentTime=(t/1000)%7;engine.last=-Infinity;engine.draw(t)}
assert.equal(active.draws.length,before,'No reaparece el habla al seguir avanzando el vídeo neutro');
engine.stop();
console.log('OK: 20 s de silencio sin apertura, señal abre, silencio cierra, 168 fotogramas neutros sin boca abierta y sin reactivación autónoma.');
