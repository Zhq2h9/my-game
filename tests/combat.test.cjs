global.window=global;
require('../js/combat');
const assert=require('node:assert/strict');
const ids=['goku','krillin','bulma','roshi'];
let seed=1;
Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
function game(a='goku',b='goku',cpu=false){const g=new Combat(a,b,cpu);
const events=tick(g,99);assert.deepEqual(events.map(x=>x.type),['round','fight']);assert.equal(g.phase,'fight');return g;}
function tick(g,n,a,b){
const events=[];
for(let i=0;i<n;i++){
g.update(1/60,[a,b]);
for(const e of g.events){
assert([e.x,e.y,e.damage,e.player,e.dir].every(Number.isFinite));
events.push({...e});
}
for(const f of g.fighters){
assert(f.hp>=0&&f.hp<=100);
assert(f.x>=58&&f.x<=1222&&f.y<=600);
assert(f.energy>=0&&f.energy<=100);
assert(f.progress>=0&&f.progress<=1);
assert([-1,1].includes(f.dir));
}
}
return events;
}
let g=game();
tick(g,60,{right:true},{left:true});
assert.equal(g.fighters[1].x-g.fighters[0].x,108);
let ev=tick(g,8,{punch:true},{guard:true});
assert.equal(g.fighters[1].hp,100);
assert(ev.some(x=>x.type==='block'));
g=game();
tick(g,60,{right:true},{left:true});
let comboHits=tick(g,8,{punch:true}).concat(tick(g,16,{kick:true}),tick(g,43,{special:true}));
assert.deepEqual(comboHits.filter(x=>x.type==='hit').map(x=>x.move),['punch','kick','special']);assert.equal(g.fighters[0].combo,3);
g=game();tick(g,12,{down:true},{up:true});assert.equal(g.fighters[0].state,'crouch');assert.equal(g.fighters[1].state,'jump');assert(g.fighters[1].y<500);
ev=tick(g,50);assert(ev.some(x=>x.type==='land'));assert.equal(g.fighters[1].y,600);
g=game();ev=tick(g,120,{special:true},{special:true});assert(ev.some(x=>x.type==='clash'));assert.equal(g.fighters[0].hp,100);assert.equal(g.fighters[1].hp,100);
ev=tick(g,1,{});ev=tick(g,30,{special:true});assert(ev.some(x=>x.type==='empty'));
for(const id of ids) {
g=game(id);ev=tick(g,100,{special:true});
assert.equal(ev.filter(x=>x.type==='launch').length,id==='bulma'?2:1);
assert.equal(ev.filter(x=>x.type==='hit').length,id==='bulma'?2:1);
assert.equal(g.projectiles.length,0);
assert.equal(g.fighters[1].hp,100-[17,14,18,20][ids.indexOf(id)]);
}
g=game();tick(g,3600);assert.equal(g.winner,-1);assert.equal(g.phase,'ko');tick(g,126);assert.equal(g.round,2);assert.deepEqual(g.wins,[0,0]);
g=game();tick(g,60,{right:true},{left:true});g.fighters[0].hp=g.fighters[1].hp=1;ev=tick(g,10,{punch:true},{punch:true});assert.equal(ev.filter(x=>x.type==='hit').length,2);assert.equal(g.winner,-1);assert.equal(g.phase,'ko');
g=game();
for(let i=0;i<2;i++){
tick(g,60,{right:true},{left:true});g.fighters[1].hp=6;tick(g,7,{punch:true});
assert.equal(g.winner,0);assert.equal(g.phase,'ko');assert.equal(g.fighters[1].state,'ko');assert.equal(g.fighters[0].state,'win');
tick(g,126);assert.equal(g.phase,i?'over':'intro');if(!i)tick(g,99);
}
assert.equal(g.wins[0],2);assert.equal(g.winner,0);assert.equal(g.round,2);
console.log('Movement, guard, skill hit & clash, empty, time out, draw, double KO, victory OK');

// 首击后全程按防，检验真正的硬直衔接，而非仅依赖 HUD 上显示的连击数。
function checkRoute(id, opponent, gap, interval, corner, reverse, first = 'punch') {
  const g = game(id, opponent);
  const [player, target] = g.fighters;
  const direction = reverse ? -1 : 1;
  target.x = corner ? (reverse ? 58 : 1222) : 640;
  player.x = target.x - gap * direction;
  const route = [first,'punch','kick','punch','kick','special'];
  const expected = id === 'bulma' ? [...route,'special'] : route;
  const hits = [];
  const info = JSON.stringify({id,opponent,gap,interval,corner,reverse,first});
  for (let i=0; i<interval*5+95; i++) {
    const move = route[i/interval];
    const input = move ? {[move]:true} : {};
    const events = tick(g,1,input,{guard:hits.length>0});
    if (player.action) {
      const a = player.action;
      assert(Number.isFinite(a.contactX) && Number.isFinite(a.contactY),info);
      assert(a.contactX > 0 && a.contactY < 0,info);
    }
    for (const event of events) {
      assert.notEqual(event.type,'block',info);
      if (event.type !== 'hit') continue;
      hits.push(event);
      assert.equal(event.combo,hits.length,info);
      assert.equal(player.combo,hits.length,info);
      assert.equal(event.finisher,hits.length===expected.length,info);
      assert.equal(target.breakaway,event.finisher,info);
      if (event.move !== 'special') {
        const a = player.action;
        assert.equal(a.chain,hits.length,info);
        assert.equal(event.x,player.x+direction*a.contactX,info);
        assert.equal(event.y,player.y+a.contactY,info);
      }
    }
    if (hits.length && hits.length<expected.length) {
      assert.equal(target.state,'hit',info);
      assert((target.x-player.x)*direction<gap+50,info);
    }
  }
  assert.deepEqual(hits.map(e=>e.move),expected,info);
  if (first==='punch') assert.deepEqual(hits.slice(0,5).map(e=>e.variant),[0,1,0,0,1],info);
  assert(hits[3].damage<hits[1].damage,info);
  assert.equal(target.state,'guard',info);
  assert.equal(target.grounded,true,info);
  assert.equal(target.breakaway,false,info);
  assert((target.x-player.x)*direction>160,info);
}
for (const id of ids) {
  for (const other of ids) {
    for (const interval of [10,15,21]) {
      checkRoute(id,other,76,interval,false,false);
      checkRoute(id,other,133,interval,false,true);
      checkRoute(id,other,76,interval,true,true);
      checkRoute(id,other,120,interval,true,false);
    }
    checkRoute(id,other,id==='krillin'?166:id==='bulma'?177:180,16,false,false,'kick');
  }
  for (const move of ['punch','kick']) {
    // 压在墙边长按出招，也必须在第六击后让出防守窗口。
    const g = game(id);
    const [attacker,defender] = g.fighters;
    attacker.x = 1146; defender.x = 1222;
    const hits = [];
    let recovered = false;
    for (let i=0;i<240;i++) {
      const es = tick(g,1,{[move]:true},{guard:hits.length>0});
      hits.push(...es.filter(e=>e.type==='hit'));
      if (defender.state==='guard') recovered=true;
    }
    assert.equal(hits.length,6);
    assert.deepEqual(hits.map(e=>e.combo),[1,2,3,4,5,6]);
    assert(hits.at(-1).finisher && recovered && defender.hp>0);
    assert(hits.at(-1).damage<hits[0].damage);
  }
}
// 锁定期间可预输入两招，已被挡或落空时不可取消收招。
g = game();
g.fighters[0].x = 800;
ev = tick(g,7,{punch:true});
assert(g.freeze>0);
tick(g,1,{kick:true});
tick(g,1,{punch:true});
ev = tick(g,38);
assert.deepEqual(ev.filter(e=>e.type==='hit').map(e=>e.move),['kick','punch']);
for (const guard of [false,true]) {
  g = game();
  if (guard) g.fighters[0].x = 800;
  tick(g,7,{punch:true},{guard});
  ev = tick(g,10,{kick:true},{guard});
  assert.equal(g.fighters[0].state,'punch');
  assert.equal(g.fighters[0].combo,0);
  assert(!ev.some(e=>e.type==='kick'));
}
// 先松手直到对方恢复行动，再命中时第一段读数必须重置。
g = game();
g.fighters[0].x = 840;
tick(g,1,{punch:true}); tick(g,13);
tick(g,1,{punch:true}); tick(g,33);
assert.equal(g.fighters[0].combo,2);
assert.equal(g.fighters[1].state,'idle');
ev = tick(g,7,{punch:true});
assert.equal(ev.find(e=>e.type==='hit').combo,1);
console.log('Combo routes x208, corner escape, input buffer, whiff, guard, reset OK');

function keys(){const obj={};for(const k of ['left','right','up','down','punch','kick','guard','special'])obj[k]=Math.random()<.18;return obj;}
let rounds=0, wins=0, longest=0;
for(let i=0;i<160;i++){
g=game(ids[i%4],ids[i>>2&3],i%32<16);
for(let j=0;j<4000&&g.phase!=='over';j++)tick(g,9,keys(),keys());
assert.equal(g.phase,'over');
longest=Math.max(longest,g.round);rounds+=g.round;
wins+=g.winner===0;
}
console.log('Randomized matches x160',rounds,'rounds,',wins,'P1 wins, max rounds',longest);

