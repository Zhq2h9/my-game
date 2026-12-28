global.window=global;
const assert=require('node:assert/strict');
require('../js/sound.js');
const cues='select start pause victory round fight jump land dash dodge launcher chase slam punch kick hit block special launch clash ko empty'.split(' ');
SFX.play('start');SFX.enable(false);SFX.unlock();SFX.enable(true);
window.AudioContext=class{constructor(){throw Error('not available')}};
SFX.unlock();SFX.play('hit');
const stops=[],starts=[];
let ctx,env,output;
function param(){
  let t=0;
  function assertPoint(v,next){assert(Number.isFinite(v));assert(next>=t);t=next}
  return {setValueAtTime:assertPoint,linearRampToValueAtTime:assertPoint,exponentialRampToValueAtTime:assertPoint,setTargetAtTime:assertPoint}
}
function node(){
 return {Q:{},frequency:param(),gain:param(),connect(target){assert(target)},start(t){starts.push(t)},stop(t){stops.push(t)}}
}
window.AudioContext=class {
  constructor(){ctx=this;this.currentTime=0;this.state='suspended';this.sampleRate=48000;this.destination={}}
  createDynamicsCompressor(){return {...node(),knee:{},threshold:{},ratio:{},attack:{},release:{}}}
  createGain(){env=node();if(!output)output=env;return env}
  createBuffer(){return {getChannelData:()=>new Float32Array(this.sampleRate)}}
  resume(){this.state='running';return Promise.resolve()}
  createBiquadFilter(){return node()}
  createBufferSource(){return node()}
  createOscillator(){return node()}
}
SFX.unlock();assert.equal(ctx.state,'running');const first=ctx;SFX.unlock();assert.equal(ctx,first);SFX.enable(false);SFX.play('start');assert.equal(starts.length,0);
SFX.enable(true);SFX.play('unknown');assert.equal(starts.length,0);
for(const name of cues){
 const prev=starts.length;
 ctx.currentTime+=2;
 SFX.play(name);
 const after=starts.length;
 assert(after>prev,name);
 SFX.play(name);
 assert.equal(starts.length,after);
 assert.equal(starts.length,stops.length);
 for(let i=prev;i<after;i++)assert(0<stops[i]-starts[i]&&stops[i]-starts[i]<1,name);
}
ctx.currentTime+=1;
const light=starts.length;
SFX.play('hit',{move:'punch',variant:1,air:true});
const heavy=starts.length;
ctx.currentTime+=1;
SFX.play('hit',{move:'launcher',finisher:true});
assert(heavy>light && starts.length-heavy>heavy-light);
assert.equal(starts.length,stops.length);
ctx.state='closed';SFX.play('empty');SFX.unlock();assert.notEqual(ctx,first);
console.log('OK',cues.length,'cues,',starts.length,'voices; muted, unsupported, denied, resume, duplicate, closed checks passed');

