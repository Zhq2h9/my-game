// 无需浏览器，检查动画过渡及判定帧的手脚落点。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
global.window = global;
require('../js/combat.js');
const motion = vm.runInNewContext(fs.readFileSync(require.resolve('../js/motion.js'), 'utf8')+'\nFighterMotion');
const ids = Object.keys(motion.profiles);
let contacts = 0;
for (const id of ids) {
  for (const dir of [1, -1]) {
    for (const low of [false,true]) {
      const game = new Combat(id, 'krillin', false);
      const [a,b] = game.fighters;
      a.x=640; b.x=a.x+115*dir;
      const pose = {};
      const sequence = ['punch','punch','kick','punch','kick','special'];
      let clock = 0;
      for(let i=-110;i<175;i++) {
        const move=sequence[i/15];
        game.update(1/60,[{down:low,...(move?{[move]:true}:{})},{guard:i>10}]);
        if(game.freeze&&!game.events.length) continue;
        clock+=1/60;
        motion.update(pose,a,clock,Math.abs(b.x-a.x));
        const mid=motion.interpolate(pose.previous,pose.current,.5);
        assert.ok(Object.values(mid).flat().every(Number.isFinite));
        for(const hit of game.events) {
          if(hit.type!=='hit'||hit.move==='special')continue;
          const p=pose.current, unit=motion.profiles[id].scale;
          let x,y;
          if(hit.move==='punch') {
            const k=hit.variant?'far':'near';
            const size=id==='bulma'?.85:id==='roshi'?.93:1;
            x=p[k+'Wrist'][0]+24*size*Math.cos(p[k+'Angle']);
            y=p[k+'Wrist'][1]+24*size*Math.sin(p[k+'Angle']);
          } else {
            // 取踢出时前脚掌的中心，允许鞋型之间的少量差异。
            const angle=p.frontAngle;
            x=p.frontFoot[0]+17*Math.cos(angle)-13*Math.sin(angle);
            y=p.frontFoot[1]+17*Math.sin(angle)+13*Math.cos(angle);
          }
          const error=Math.hypot(a.x+dir*unit*x-hit.x, a.y+unit*y-hit.y);
          assert.ok(error<6, id+' '+hit.move+' contact error '+error);
          contacts++;
        }
      }
    }
  }
}
assert.equal(contacts,80);
console.log('Motion OK: '+contacts+' melee contacts, both directions, standing and crouched');
