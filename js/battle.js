const Battle = (() => {
  'use strict';
  const {ink,red,blue,gold,byId,poly,box,path,circle,grad,label,ball,portrait,brush}=Art;
  const {key,icon}=Selection;
  const colors={goku:'#03bfff',krillin:'#ffae00',bulma:'#ff3b8d',roshi:'#a561ff'};
  const players=s=>['1P',Selection.secondTag(s)];
  const clamp=n=>Math.min(1,Math.max(0,n));
  function reset(){
    return {impact:Impact.create(),events:[],damage:[100,100],shake:0,time:0,clock:0,poses:[{},{}],zoom:1,pan:0};
  }
  function advance(b,game,dt){
    b.time+=dt;
    const [left,right]=game.fighters;
    // 近距离取景略收紧，跳跃和拉开距离时回到全景，HUD 保持固定。
    const center=(left.x+right.x)/2;
    const distance=Math.abs(left.x-right.x);
    const height=Math.max(0,600-Math.min(left.y,right.y));
    const close=clamp((525-distance)/380);
    const targetZoom=1+.16*close*clamp(1-height/160);
    const oldZoom=b.zoom;
    b.zoom+=(targetZoom-b.zoom)*(targetZoom<b.zoom?.24:.062);
    const pan=Math.max(0,Math.min(1280*(b.zoom-1),center*b.zoom-640));
    b.pan=Math.max(0,Math.min(1280*(b.zoom-1),(b.pan+center*(b.zoom-oldZoom))*.875+pan*.125));
    if(!game.freeze||game.events.length){
      b.clock+=dt;
      for(const f of game.fighters)FighterMotion.update(b.poses[f.index],f,b.clock,distance);
    }
    b.shake=Math.max(0,b.shake-dt*56);
    for(const item of b.events)item.age+=dt;
    b.events=b.events.filter(item=>item.age<.84);
    for(const f of game.fighters){
      b.damage[f.index]=Math.max(f.hp,b.damage[f.index]-dt*26);
    }
    for(const e of game.events){
      SFX.play(e.type,e);
      if(e.type==='round'){b.damage=[100,100];b.events=[];b.zoom=1;b.pan=0}
      if(e.type==='hit')b.shake=e.finisher?10:e.move==='kick'?4.5:2.6;
      if(e.type==='hit'&&e.move==='launcher')b.shake=6;
      if(e.type==='slam')b.shake=9;
      if(e.type==='clash')b.shake=6;
      if(e.type==='ko')b.shake=12;
      if(['hit','special','empty','chase'].includes(e.type))b.events.push({...e,age:0});
    }
    Impact.advance(b.impact,game,dt,b);
  }
  function hud(g,game,s,b){
    g.save();
    g.fillStyle=grad(g,0,0,0,108,'#132247bc','#13224700');g.fillRect(0,0,1280,108);
    for(const f of game.fighters){
      const i=f.index,accent=i?blue:red,c=byId[f.id];
      g.save();if(i){g.translate(1280,0);g.scale(-1,1)}
      const bar=(x,y,w,h,skew,value,color,trail)=>{
        box(g,x,y,w,h,skew,'#25213a',ink,5);
        g.save();g.clip(box(g,x,y,w,h,skew));
        if(trail)box(g,x,y,w*trail/100,h,skew,'#ed421f');
        if(value>0)box(g,x,y,w*value/100,h,skew,color);
        g.fillStyle='#ffffff5e';g.fillRect(x-skew,y+1,w+skew*2,3);
        g.restore();
      };
      box(g,91,14,214,30,6,'#111328');
      box(g,104,15,62,26,5,accent);
      bar(92,45,465,26,6,f.hp,grad(g,0,45,0,71,...(f.hp<25?['#ffda44','#ff7432','#eb3105']:['#eaff71','#95ef32','#41bf32'])),b.damage[i]);
      bar(92,80,291,12,3,f.energy,grad(g,0,80,0,92,'#eeffff','#49e2ff','#1685f6'));
      for(let n=1;n<5;n++)box(g,92+291*n/5,80,2,12,2,'#12172c');
      box(g,397,77,88,20,4,'#101224');
      const ready=!(f.dodgeCooldown>0);
      box(g,389,16,165,25,5,'#111328e8');
      box(g,455,24,87,9,2,'#363d5b');
      const charge=clamp(1-f.dodgeCooldown/Combat.DODGE_DELAY);
      if(charge>0)box(g,455,24,87*charge,9,2,ready?'#72fce7':'#faad49');
      for(let a=0;!s.training&&a<2;a++){
        if(game.wins[i]>a)ball(g,544-30*a,90,12,1);
        else circle(g,544-30*a,90,10,'#3a4057',ink,3);
      }
      g.save();
      box(g,23,12,84,89,7,ink,ink,8);
      const edge=box(g,23,12,84,89,7,c.light,accent,5);
      g.clip(edge);
      portrait(g,c,65,56,c.card[2]*.91,c.card[0],c.card[1]-6,false,false);
      g.restore();
      const flip=i?-1:1;
      if(i)g.scale(-1,1);
      label(g,players(s)[i],flip*136,28,i&&s.training?16:21,'white',{latin:!(i&&s.training),slant:.1});
      label(g,ready?'闪避':'冷却',flip*421,28,15,ready?'#bafef6':'#ffdd9b',{slant:.08});
      label(g,c.name,flip*234,28,21,'white',{slant:.13});
      label(g,'气  '+Math.floor(f.energy),flip*136,86,14,'#fff',{out:3});
      label(g,f.energy>=40?'必杀就绪':'蓄气中',flip*441,87,14,f.energy>=40?gold:'#ccd0da',{slant:.1});
      const skill=b.events.find(e=>e.player===i&&e.type==='special');
      if(skill){
        const slide=clamp(1-skill.age*8);
        g.save();
        g.globalAlpha=clamp((.84-skill.age)*5);
        g.translate(-flip*slide*175,0);
        box(g,i?-221:23,116,198,37,7,ink);
        box(g,i?-217:28,150,189,4,2,accent);
        label(g,c.move,flip*122,134,23,gold,{slant:.16});
        g.restore();
      }
      if(f.combo>1){
        const hit=b.events.findLast(e=>e.type==='hit'&&e.player===i);
        const age=hit?.age??1;
        const pop=1+.23*clamp(1-age*7);
        g.save();g.translate(flip*113,skill?210:170);
        g.scale(pop,pop);g.rotate(-.07);
        g.globalAlpha=clamp(f.comboTime*8);
        const color=grad(g,0,-28,0,22,'#fff799','#ffd00c',f.combo>=5?'#ff4810':'#ff9310');
        label(g,String(f.combo),-36,0,78,color,{slant:.16,out:9,latin:true});
        label(g,'HIT',23,-5,37,'#fff',{slant:.2,out:7,latin:true});
        box(g,-12,15,69,20,4,ink);
        label(g,hit?.finisher?'终结！':hit?.air?'追击！':'连击！',26,24,16,gold,{slant:.15});
        g.restore();
      }
      if(f.chaseWindow>0&&f.grounded&&!(s.cpu&&i)){
        const y=f.combo>1?246:159;
        box(g,i?-174:46,y-17,128,34,5,ink,gold,2);
        label(g,(s.pad?'↑':i?'↑':'W')+'  跳起追击',flip*110,y,18,gold,{slant:.1});
      }
      g.restore();
    }
    poly(g,[557,12,723,12,692,93,588,93],'#111327',ink,6);
    poly(g,[568,16,712,16,686,86,594,86],null,'#4a5067',2.5);
    if(s.training){
      path(g,'M640 51 C609 9 585 84 625 66 Q632 62 640 51 C671 9 695 84 655 66 Q648 62 640 51',null,'#fff',8);
    }else label(g,String(Math.ceil(game.timer)).padStart(2,'0'),640,53,63,game.timer<=10?'#ff4836':'#fff',{latin:true,slant:.07});
    box(g,591,88,98,25,5,ink);
    label(g,s.training?(s.practice.playing?'连招示范':'训练模式'):'第 '+game.round+' 回合',640,100,16,gold,{slant:.12});
    g.restore();
  }
  function glow(g,x,y,r,col){
    const a=g.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,'#fff');a.addColorStop(.22,'#fff');
    a.addColorStop(.48,col);a.addColorStop(1,col+'00');
    circle(g,x,y,r,a);
  }
  function projectile(g,p){
    const r=p.r,c=colors[p.id],disk=p.id==='krillin';
    g.save();g.translate(p.x,p.y);g.scale(p.dir,1);
    glow(g,0,0,r*2.4,c);
    if(disk){g.rotate(-.19);g.scale(2.6,.48)}
    if(p.id==='bulma')g.scale(1.55,.9);
    const len=-r*(disk?2:4.7);
    if(!disk){
      path(g,'M0 '+(-r)+' Q '+(len*.4)+' '+(-r*.7)+' '+len+' 0 L0 '+r,
        grad(g,len,0,0,0,c+'00',c,'white'));
      for(let i=0;i<4;i++){
        let y=(i-1.5)*r*.44;
        poly(g,[0,y-3,len*(.5+((p.age*3+i*.26)%1)*.6),y,0,y+3],i%2?'#e2fffe':c);
      }
    }
    circle(g,0,0,r,'#fff',c,4);
    circle(g,0,0,r*.89,'#fff','#fffd',3);
    if(p.id==='roshi'){
      g.rotate(p.age*19);
      for(let i=0;i<4;i++){
        g.rotate(Math.PI/2);path(g,'M12 -41 L39 -18 L35 -2 L55 12 L34 20',null,'#f7ef3b',3);
      }
    }
    g.restore();
  }
  function fx(g,e){
    const {type,age}=e;
    if(type==='empty'){
      g.save();g.globalAlpha=clamp((.8-age)*3);
      label(g,'气不足',Math.min(1210,Math.max(70,e.x)),e.y-30-age*30,22,gold,{out:5,slant:.14});
      g.restore();return;
    }
  }
  function special(g,f){
    const h=f.height*(f.crouching?.66:1);
    g.save();g.translate(f.x,f.y);g.scale(f.dir,1);
    if(f.state==='special'&&f.progress<.46){
      const p=f.progress/.46, c=colors[f.id],x=p<.6?-18:((p-.6)/.4)*115-18;
      glow(g,x,-h*.48,15+p*45,c);
      for(let j=0;j<6;j++){
        const a=p*2+Math.PI*j/3;
        circle(g,x+Math.cos(a)*(75-45*p),-h*.48+Math.sin(a)*(70-42*p),p*4,'white');
      }
    }
    if(f.state==='guard'){
      g.globalAlpha=.64;
      g.translate(26,-h*.48);
      path(g,'M1 -70Q65 -4 4 65Q53 0 1 -70','#aeffff','#fff',2);
    }
    g.restore();
  }
  const pad=[
    ['left','←',52,597],['right','→',208,597],['up','↑',130,527],['down','↓',130,662],
    ['punch','拳',1047,643],['kick','踢',1137,643],['launcher','挑',1227,643],
    ['guard','防',1092,556],['special','必',1182,556]
  ];
  function touchKeys(s){
    return s.training?pad.map(([a,k,x,y])=>[a,k,x,y-74]):pad;
  }
  function instructions(g,s,b){
    if(s.training)TrainingSession.render(g,s,b);
    if(s.pad){
      for(const [name,str,x,y] of touchKeys(s)){
        circle(g,x,y,39,s.pressed.has(name)?'#ffce21dc':'#11152ab3','#fff',3);
        label(g,str,x,y,35,'#fff',{out:3});
      }
      if(!s.training){
        circle(g,640,665,28,'#121325cc','#fff',2);icon(g,'pause',640,665);
      }
      return;
    }
    if(s.training)return;
    g.fillStyle='#0c1020ed';g.fillRect(0,661,1280,59);
    const controls=(x,name,keys,color)=>{
      label(g,name,x,691,21,color,{latin:true,slant:.1});
      const actions=['移动','跳','蹲','拳','踢','防','必杀','挑空'];
      for(let j=0;j<8;j++){
        const a=x+54+57*j+(j>0?33:0)+(j===7?20:0);
        key(g,keys[j],a,691,j===0?47:27);
        label(g,actions[j],a+(j===0?45:j>=6?37:28),691,15,j>=6?gold:'white');
      }
    };
    controls(s.cpu?106:31,'1P',['A D','W','S','J','K','L','U','I'],red);
    if(s.cpu){
      label(g,'空中追击    I → W → J → J → K',869,691,17,gold);
      key(g,'Esc',1091,691,46);label(g,'暂停',1148,691,17);
    }else{
      controls(702,'2P',['← →','↑','↓','7','8','9','0','6'],blue);
      icon(g,'pause',640,682,'white',.86);label(g,'Esc',640,706,13,'#babdd0');
    }
  }
  function announce(g,text,time,ko){
    g.save();g.translate(640,320);g.rotate(-.065);
    const z=1+.38*Math.max(0,1-time*8);
    g.scale(z,z);
    const w=ko?350:438;
    g.save();g.translate(-w*.42,0);brush(g,0,-60,w*.98,128,ink);g.restore();
    g.save();g.scale(-1,-1);g.translate(-w*.38,0);brush(g,0,-65,w*.96,130,ink,93);g.restore();
    const c=grad(g,0,-32,0,39,'#fffdda',ko?'#ff9721':'#ffdd17',ko?'#ff2812':'#ff8105');
    label(g,text,0,6,88,ink,{out:9,bold:2,slant:.16});
    label(g,text,0,0,88,c,{out:4,bold:2,slant:.16,stroke:'white'});
    g.restore();
  }
  function render(g,game,s,b,alpha=1){
    g.save();
    if(b.shake>0){
      const d=b.shake;
      g.translate(-d+d*Math.sin(b.time*161),-d+d*Math.cos(b.time*133));
      g.scale(1+d/640,1+d/360);
    }
    g.translate(-b.pan,-506*(b.zoom-1));
    g.scale(b.zoom,b.zoom);
    drawArena(g,b.time);
    const fs=game.fighters;
    for(const f of fs){
      g.beginPath();
      const x=f.state==='ko'?f.x+(Math.max(170,Math.min(1110,f.x))-f.x)*f.progress:f.x;
      g.ellipse(x,599,Math.max(40,82-(600-f.y)*.16),12,0,0,2*Math.PI);
      g.fillStyle='#452d4b53';g.fill();
    }
    Impact.behind(g,b.impact,game,b);
    // 出招者在最前层，防止近身时拳脚被对方的身体遮住。
    for(const f of fs[0].action?[fs[1],fs[0]]:fs){
      const c=b.poses[f.index];
      const t=game.freeze||game.events.some(e=>e.type==='hit')?1:alpha;
      const ready=c.f===f;
      const pose=ready?FighterMotion.interpolate(c.previous,c.current,t):null;
      g.save();
      if(ready)g.translate((c.lastX-c.x)*(1-t),(c.lastY-c.y)*(1-t));
      drawFighter(g,f,b.clock,pose);
      g.restore();
      special(g,f);
      if(fs[0].id===fs[1].id&&game.phase!=='ko'){
        const y=f.y-f.height*(f.crouching?.78:1)-36;
        box(g,f.x-26,y-11,52,23,3,f.index?blue:red,ink,2);
        label(g,players(s)[f.index],f.x,y,16,'white',{latin:!(f.index&&s.training)});
      }
    }
    game.projectiles.forEach(p=>projectile(g,p));
    Impact.front(g,b.impact,game,b);
    b.events.forEach(e=>fx(g,e));
    g.restore();
    hud(g,game,s,b);instructions(g,s,b);
    if(game.phase==='intro'){
      const t=game.phaseTime;
      if(t<1.1)announce(g,'第 '+game.round+' 回合',t,false);
      else announce(g,'开战！',t-1.1,false);
    }else if(game.phase==='ko'){
      announce(g,game.winner===-1?'平局':game.timer?'K.O.':'时间到',game.phaseTime,true);
    }
  }
  return {render,reset,advance,touchKeys};
})();
