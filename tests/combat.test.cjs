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
assert(Math.abs(g.fighters[0].x-g.fighters[1].x-(-76))<.001);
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

