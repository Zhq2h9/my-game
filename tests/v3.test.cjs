// 实战回归，包含换边、墙角和双方的输入。只使用普通对战的公开更新接口。
global.window=global;
require('../js/combat');
const assert=require('node:assert/strict');
const cast=['goku','krillin','bulma','roshi'];
const input={I:'launcher',W:'up',K:'kick',J:'punch'};
function tick(g,n,a={},b={}){
  const events=[];
  for(let i=0;i<n;i++){
    g.update(1/60,[a,b]);events.push(...g.events);
    for(const f of g.fighters){
      assert(f.x>=58&&f.x<=1222&&f.y<=600&&f.y>250);
      assert(f.progress>=0&&f.progress<=1);
      assert(!f.invulnerable||f.state==='dodge');
    }
  }
  return events;
}
function match(a='goku',b='krillin',gap=500){
  const g=new Combat(a,b,false);
  tick(g,99);
  g.fighters[0].x=640-gap/2;g.fighters[1].x=640+gap/2;
  return g;
}
function dash(g,key){
  tick(g,1,{[key]:true});tick(g,3);
  return tick(g,1,{[key]:true}).some(e=>e.type==='dash');
}
for(const dir of [-1,1]){
  const key=dir>0?'right':'left';
  const g=match(),[p]=g.fighters;
  const start=p.x;
  assert(dash(g,key));assert.equal(p.travelDir,dir);
  tick(g,14);
  assert((p.x-start)*dir>=125);
  tick(g,1,{up:true});
  assert(dash(g,key));assert(!p.airDash);
  tick(g,13);
  assert(!dash(g,key));assert(!p.grounded);
  tick(g,50);assert(p.grounded&&p.airDash);
  assert(dash(g,key));
  const h=match();
  tick(h,1,{[key]:true});tick(h,20);
  assert(!tick(h,1,{[key]:true}).some(e=>e.type==='dash'));
  const r=match('goku','goku',110),[f]=r.fighters;
  const dodge={[key]:true,guard:true};
  const e=tick(r,1,dodge,{punch:true});
  assert(e.some(e=>e.type==='dodge'&&e.dir===dir));assert(f.invulnerable);
  assert(!tick(r,10).some(e=>e.type==='hit'));assert.equal(f.hp,100);
  tick(r,10);assert(!f.invulnerable);assert(f.dodgeCooldown>0);
  assert(!tick(r,1,dodge).some(e=>e.type==='dodge'));assert.equal(f.state,'guard');
  tick(r,40);assert.equal(f.dodgeCooldown,0);
  assert(tick(r,1,dodge).some(e=>e.type==='dodge'));
}
let routes=0;
for(const a of cast)for(const b of cast)for(const side of [0,1]){
  for(const sign of [-1,1])for(const corner of [false,true]){
    const g=match(a,b,120),p=g.fighters[side],d=g.fighters[1-side];
    d.x=corner?(sign===1?1222:58):640+sign*60;
    p.x=d.x-sign*120;
    const events=[];
    for(let i=0;i<165;i++){
      const key='JJIWJJK'[[0,15,30,45,54,69,84].indexOf(i)];
      const atk=key?{[input[key]]:true}:{};
      const def=i>9?{guard:true}:{};
      events.push(...(side?tick(g,1,def,atk):tick(g,1,atk,def)));
    }
    const hits=events.filter(e=>e.type==='hit');
    const msg=[a,b,side,sign,corner].join(' ');
    assert.deepEqual(hits.map(e=>e.combo),[1,2,3,4,5,6],msg);
    assert(hits.every(e=>e.player===side));
    assert.deepEqual(hits.map(e=>e.air),[false,false,false,true,true,true]);
    for(const type of ['chase','slam'])assert.equal(events.filter(e=>e.type===type).length,1,msg);
    assert.equal(d.hp,100-hits.reduce((sum,e)=>sum+e.damage,0));
    assert(d.grounded&&p.grounded&&!d.launched&&!p.chasing);
    assert.equal(d.state,'guard');assert(!d.breakaway);
    routes++;
  }
}
for(const blocked of [false,true]){
  const g=match('goku','krillin',blocked?110:360);
  const events=tick(g,15,{launcher:true},{guard:blocked});
  assert.equal(events.some(e=>e.type==='block'),blocked);
  assert(!g.fighters[0].chaseWindow&&!g.fighters[1].launched);
  assert(!tick(g,15,{up:true}).some(e=>e.type==='chase'));
}
const g=match('goku','goku',120);
tick(g,15,{launcher:true});tick(g,1,{up:true});
const hits=tick(g,85,{punch:true}).filter(e=>e.type==='hit');
assert.equal(hits.length,3);assert(hits[2].finisher);
console.log('V3 movement, evasion, recovery, blocked/missed launch, juggle cap and '+routes+' live juggle routes OK');
