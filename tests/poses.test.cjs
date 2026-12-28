// 用同一套关节数据检查冲刺方向、上下肢衔接和新招式的真实落点。
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
global.window=global;
require('../js/combat.js');
const motion=vm.runInNewContext(fs.readFileSync(require.resolve('../js/motion.js'),'utf8')+'\nFighterMotion');
let samples=0, contacts=0;

for(const [id,{scale,step}] of Object.entries(motion.profiles)){
  for(const dir of [1,-1]){
    const f=new Combat(id,'krillin',false).fighters[0];
    const cache={};
    let time=0;
    function pose(){
      motion.update(cache,f,time+=1/60,130);
      const tween=motion.interpolate(cache.previous,cache.current,.5);
      assert.ok(Object.values(tween).flat().every(Number.isFinite),id+' '+f.state);
      samples++;
      return cache.current;
    }
    f.dir=dir;
    // 起步后，站在地上的脚要抵消角色自身的水平位移。
    Object.assign(f,{state:'walk',vx:dir*325,stateTime:0});
    const a=motion.build(f,0).frontFoot[0];
    f.stateTime=step*scale*.15/325;
    const b=motion.build(f,0).frontFoot[0];
    assert.ok(Math.abs((b-a)*scale*dir+f.vx*f.stateTime)<1e-6);
    for(const grounded of [true,false]){
      for(const state of (grounded?['dash','dodge']:['dash'])){
        for(const way of [1,-1]){
          Object.assign(f,{state,grounded,y:grounded?600:450,travelDir:dir*way});
          for(let frame=0;frame<=16;frame++){
            f.progress=frame/16;
            const p=pose();
            if(frame===7)assert.ok(p.lean*way>.15,id+' '+state+' direction');
          }
        }
      }
    }
    Object.assign(f,{state:'hit',launched:true,vy:-550,progress:.25});
    assert.ok(pose().lean<-.4);
    Object.assign(f,{state:'jump',chasing:true,launched:false});
    for(let frame=0;frame<5;frame++)pose();
    assert.ok(cache.current.farWrist[1]<cache.current.farRoot[1]-45);
    for(const state of ['kick','launcher']){
      const kick=state==='kick';
      for(const contactX of [68,102]){
        const contactY=-f.height*(kick?.34:.66);
        const action={move:state,start:8,frames:28,contactX,contactY};
        Object.assign(f,{action,state,crouching:!kick,chasing:kick,grounded:!kick,y:kick?440:600});
        for(let frame=0;frame<=action.frames;frame++){
          action.frame=frame;
          f.progress=frame/action.frames;
          const p=pose();
          if(frame!==action.start)continue;
          const [sx,sy]=kick?p.frontFoot:p.nearWrist;
          const angle=kick?p.frontAngle:p.nearAngle;
          const reach=kick?17:24*(id==='bulma'?.85:id==='roshi'?.93:1);
          const offset=kick?13:0;
          const x=sx+reach*Math.cos(angle)-offset*Math.sin(angle);
          const y=sy+reach*Math.sin(angle)+offset*Math.cos(angle);
          const error=Math.hypot(dir*(x*scale-contactX),y*scale-contactY);
          assert.ok(error<1,id+' '+state+' contact error '+error);
          contacts++;
        }
      }
    }
  }
}
assert.equal(contacts,32);
console.log('Poses OK: '+samples+' frames, '+contacts+' launcher and air kick contacts');
