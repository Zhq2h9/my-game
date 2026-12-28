'use strict';

global.window=global;
require('../js/combat');
require('../js/training');
const assert=require('node:assert/strict');
const ids=['goku','krillin','bulma','roshi'];
const moves={I:'launcher',W:'up',J:'punch',K:'kick',U:'special'};
const routes=['IWJJK','JJKJKU','JJIWJJK'];

function run(t,frames,p1={},p2={}){
  const events=[];
  for(let i=0;i<frames;i++){
    t.update(1/60,[p1,p2]);
    events.push(...t.game.events);
  }
  return events;
}

function checkReset(t,record){
  assert.equal(t.game.phase,'fight');
  assert.equal(t.playing,false);
  assert.deepEqual([t.frame,t.total,t.damage,t.step,t.best],[0,0,0,0,record]);
  assert.deepEqual(t.game.fighters.map(f=>f.id),t.ids);
  assert.deepEqual(t.game.fighters.map(f=>f.x),[580,700]);
  assert.equal(t.game.projectiles.length,0);
}

// 用实际命中判定检查教学。按键数包括跟跳，连击数只计命中，布尔玛必杀另有一击。
function checkGuide(t,keys,demo){
  const info=[...t.ids,keys,demo?'demo':'manual'].join(' / ');
  const {frames}=t.guide;
  assert.equal(t.guide.keys,keys);
  assert.equal(frames.length,keys.length);
  const record=t.best;
  if(demo)t.command('demo');
  const expected=Array.from(keys,k=>moves[k]);
  if(t.ids[0]==='bulma'&&keys.endsWith('U'))expected.push('special');
  const hits=[];
  let step=0,damage=0;
  for(let i=0;i<frames.at(-1)+80;i++){
    const key=keys[frames.indexOf(i)];
    // 示范期间输入干扰按键，手动练习时按同一节奏逐招发出。
    const player=demo?{left:true,guard:true}:key?{[moves[key]]:true}:{};
    const events=run(t,1,player,{guard:true});
    for(const e of events){
      assert.notEqual(e.type,'block',info);
      if(e.type!=='hit'&&e.type!=='chase')continue;
      assert.equal(e.player,0,info);
      const move=e.type==='chase'?'up':e.move;
      assert.equal(move,expected[step],info);
      step++;
      if(e.type==='hit'){
        hits.push(e.move);
        assert.equal(e.combo,hits.length,info);
        assert(e.damage>0,info);
        damage+=e.damage;
        assert.equal(t.damage,e.damage,info);
      }
    }
    assert.equal(t.total,damage,info);
    assert.equal(t.step,Math.min(step,keys.length),info);
    assert.equal(t.best,demo?record:Math.max(record,hits.length),info);
    assert(t.game.fighters.every(f=>f.hp===100&&f.energy===100),info);
  }
  assert.equal(step,expected.length,info);
  assert.match(t.tip,/完成/,info);
  if(demo){
    for(let i=0;t.playing&&i<120;i++)run(t,1);
  }else t.command('reset');
  checkReset(t,demo?record:Math.max(record,hits.length));
}

for(const a of ids)for(const b of ids){
  const t=new TrainingSession(a,b);
  checkReset(t,0);
  t.command('dummy'); // 首击后持续尝试防御，确保衔接期间没有恢复行动的机会。
  for(const route of routes){
    checkGuide(t,route,true);
    checkGuide(t,route,false);
    assert.equal(t.dummy,1);
    t.command('guide');
  }
  assert.equal(t.guide.keys,routes[0]);
}

const t=new TrainingSession('goku','krillin');
const has=(events,type,player)=>events.some(e=>e.type===type&&e.player===player);
assert.equal(t.dummy,0);
assert(has(run(t,12,{punch:true},{guard:true}),'hit',0));
run(t,50);
assert(has(run(t,12,{punch:true}),'hit',0));
assert.equal(t.total,t.damage); // 断招后重新计伤害
assert.equal(t.best,1);

t.command('dummy');
assert.equal(t.dummy,1);
assert(has(run(t,10,{punch:true}),'hit',0));
run(t,25);
assert(has(run(t,12,{punch:true}),'block',0));
t.command('dummy');
assert.equal(t.dummy,2);
assert(has(run(t,12,{launcher:true}),'block',0));
assert.equal(t.total,0);
assert.equal(t.step,0);
assert.match(t.tip,/防/);
t.command('demo');
run(t,46);
assert(t.playing&&t.step>0);
t.command('demo');
checkReset(t,1);
assert.equal(t.dummy,2);
assert(has(run(t,12,{punch:true}),'block',0));

t.command('dummy');
assert.equal(t.dummy,3);
assert(has(run(t,96),'hit',1));
assert.equal(t.total,0);
t.command('dummy');
assert.equal(t.dummy,4);
assert(!has(run(t,110),'hit',1));
assert(has(run(t,12,{},{punch:true}),'hit',1));
t.command('dummy');
assert.equal(t.dummy,0);
t.command('guide');
t.command('demo');
run(t,50);
t.command('reset');
checkReset(t,1);
assert.equal(t.guide.keys,routes[1]);
const timer=t.game.timer;
run(t,3700);
assert.equal(t.game.timer,timer);
assert.equal(t.game.phase,'fight');
console.log('Training OK: 48 demonstrations, 48 manual routes, 5 dummy modes, stats, reset, timer');
