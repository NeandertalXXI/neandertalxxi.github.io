const assert=require('node:assert/strict');
const api=require('./personalizar.js');
const mouth=[{x:.35,y:.6},{x:.65,y:.6}],pack={format:'atenea-avatar',version:1,image:'data:image/jpeg;base64,/9j/AAAA',mouth};
assert.deepEqual(api.validatePack(pack),pack);
for(const bad of [{...pack,image:'https://example.com/image.jpg'},{...pack,image:'data:image/svg+xml;base64,AAAA'},{...pack,mouth:[{x:NaN,y:.6},mouth[1]]},{...pack,mouth:[{x:.5,y:.6},{x:.5,y:.6}]},{...pack,version:99}])assert.throws(()=>api.validatePack(bad));
assert.equal(api.imageKind(Uint8Array.from([255,216,255])),'jpeg');
assert.equal(api.imageKind(Uint8Array.from([137,80,78,71,13,10,26,10])),'png');
assert.equal(api.imageKind(Uint8Array.from(Buffer.from('RIFF0000WEBP'))),'webp');
assert.throws(()=>api.imageKind(Uint8Array.from(Buffer.from('<svg onload='))));
assert.deepEqual(api.containPoint({left:0,top:0,width:300,height:600},600,600,150,300),{x:.5,y:.5});
assert.equal(api.containPoint({left:0,top:0,width:300,height:600},600,600,150,10),null);
// En silencio el render de una foto solo pinta la imagen original, nunca el interior de boca.
global.AteneaMouth=require('./labios.js');
const {PhotoAvatar}=api;
function context(){return {draws:[],drawImage(...a){this.draws.push(a)},translate(){},rotate(){},save(){},restore(){},clearRect(){},fillRect(){},scale(){},createRadialGradient(){return {addColorStop(){}}}}}
const view={requestAnimationFrame(){return 1},cancelAnimationFrame(){}};
const doc={defaultView:view,createElement(){const ctx=context();return {getContext:()=>ctx}}};
const ctx=context(),canvas={ownerDocument:doc,getContext:()=>ctx};let level=0;
const renderer=new PhotoAvatar(canvas,()=>({active:true,connected:true,level}));
const image={naturalWidth:600,naturalHeight:800};renderer.setImage(image,mouth);
for(let t=0;t<10000;t+=50){renderer.last=-Infinity;renderer.draw(t)}
assert.ok(ctx.draws.every(call=>call[0]===image));
level=.8;renderer.draw(10100);assert.ok(ctx.draws.some(call=>call[0]===renderer.warped));
level=0;for(let t=10150;t<10500;t+=50){renderer.last=-Infinity;renderer.draw(t)}
const calls=ctx.draws.length;renderer.last=-Infinity;renderer.draw(10600);
assert.equal(ctx.draws.length,calls+1);assert.equal(ctx.draws.at(-1)[0],image);renderer.stop();
console.log('OK: formatos, rechazo de URLs/SVG, importación validada, calibración con bandas, foto inmóvil en silencio y apertura solo por audio.');
