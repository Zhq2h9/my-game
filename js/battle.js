const Battle = (() => {
  'use strict';
  const {ink,red,blue,gold,byId,paint,poly,box,path,circle,grad,label,rand,ball,portrait,brush}=Art;
  const {key,icon}=Selection;
  const colors={goku:'#03bfff',krillin:'#ffae00',bulma:'#ff3b8d',roshi:'#a561ff'};
  const players=s=>['1P',s.cpu?'CPU':'2P'];
  const clamp=n=>Math.min(1,Math.max(0,n));
  function reset(){
    return {events:[],damage:[100,100],shake:0,time:0};
  }
  function advance(b,game,dt){
    b.time+=dt;
    b.shake=Math.max(0,b.shake-dt*56);
    for(const item of b.events)item.age+=dt;
    b.events=b.events.filter(item=>item.age<.84);
    for(const f of game.fighters){
      b.damage[f.index]=Math.max(f.hp,b.damage[f.index]-dt*26);
    }
    for(const e of game.events){
      SFX.play(e.type);
      if(e.type==='round'){b.damage=[100,100];b.events=[]}
      if(e.type==='hit')b.shake=e.move==='special'?11:e.move==='kick'?7:4;
      if(e.type==='clash')b.shake=6;
      if(e.type==='ko')b.shake=12;
      b.events.push({...e,age:0});
    }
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
      for(let a=0;a<2;a++){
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
      label(g,players(s)[i],flip*136,28,21,'white',{latin:true,slant:.1});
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
        g.save();if(skill)g.translate(0,46);
        label(g,f.combo+' HIT',flip*114,156,54,gold,{slant:.2,out:9,latin:true});
        label(g,'连击！',flip*115,194,20,'white',{slant:.15,out:6});
        g.restore();
      }
      g.restore();
    }
    poly(g,[557,12,723,12,692,93,588,93],'#111327',ink,6);
    poly(g,[568,16,712,16,686,86,594,86],null,'#4a5067',2.5);
    label(g,String(Math.ceil(game.timer)).padStart(2,'0'),640,53,63,game.timer<=10?'#ff4836':'#fff',{latin:true,slant:.07});
    box(g,591,88,98,25,5,ink);
    label(g,'第 '+game.round+' 回合',640,100,16,gold,{slant:.12});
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
    if(age>.35)return;
    const t=age/.35,rr=rand(1234+e.player);
    g.save();g.translate(e.x,e.y);g.scale(e.dir,1);
    if(type==='land'||type==='jump'){
      for(let i=0;i<10;i++){
        g.globalAlpha=.66*(1-t);
        const x=(i%2?-1:1)*(14+rr()*40+t*61);
        circle(g,x,-t*(6+rr()*29),5+9*rr()+t*5,'#fffce4');
      }
    }else if(type==='hit'||type==='block'||type==='clash'){
      const guard=type==='block',heavy=e.move==='special';
      const c=guard?'#40eafa':heavy?'#ff9e13':'#ffcc00';
      g.globalAlpha=clamp(1.6-1.7*t);
      const size=(heavy?1.43:guard?.78:1)*(1+t*.55);
      g.scale(size,size);
      for(let j=0;j<12;j++){
        g.rotate(.53+rr()*.16);
        const dist=10+t*rr()*84, end=dist+(1-t)*(15+rr()*55);
        poly(g,[dist,-3*(1-t),end,0,dist,4*(1-t)],j%2?c:'#fff');
      }
      if(t<.5){
        const pts=[];g.rotate(t*.7);
        for(let j=0;j<24;j++){
          let a=Math.PI*j/12,r=(j%2?46*rr()+24:12+10*rr())*(1-t*1.7);
          pts.push(Math.cos(a)*r,Math.sin(a)*r);
        }
        poly(g,pts,'#ffffdf',c,4);
        glow(g,0,0,58*(1-t),c);
      }
      if(guard||heavy)circle(g,0,0,29+44*t,null,'#fff',4*(1-t));
    }
    g.restore();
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
    if((f.state==='kick'||f.state==='punch')&&f.progress>.18&&f.progress<.62){
      const p=(f.progress-.18)/.44,k=f.state==='kick';
      g.globalAlpha=Math.sin(p*Math.PI)*.87;
      g.translate(f.action.reach*(.46+.54*clamp(p*3)),-h*(k?.45:.56));
      path(g,k?'M4 -21 Q10 28 -87 79 Q14 20 4 -21':'M-18 -8L-98 2L-29 -1Z M-18 9L-63 10L-19 4Z','#fff');
    }
    if(f.state==='guard'){
      g.globalAlpha=.64;
      g.translate(26,-h*.48);
      path(g,'M1 -70Q65 -4 4 65Q53 0 1 -70','#aeffff','#fff',2);
    }
    g.restore();
  }
  const touchKeys=[
    ['left','←',52,597],['right','→',208,597],['up','↑',130,527],['down','↓',130,662],
    ['punch','拳',1055,643],['kick','踢',1145,643],['guard','防',1123,556],['special','必',1214,556]
  ];
  function instructions(g,s){
    if(s.touch&&s.cpu){
      for(const [name,str,x,y] of touchKeys){
        circle(g,x,y,39,s.pressed.has(name)?'#ffce21dc':'#11152ab3','#fff',3);
        label(g,str,x,y,35,'#fff',{out:3});
      }
      circle(g,640,665,28,'#121325cc','#fff',2);icon(g,'pause',640,665);
      return;
    }
    g.fillStyle='#0c1020ed';g.fillRect(0,661,1280,59);
    const controls=(x,name,keys,color)=>{
      label(g,name,x,691,21,color,{latin:true,slant:.1});
      const actions=['移动','跳','蹲','拳','踢','防','必杀'];
      for(let j=0;j<7;j++){
        const a=x+43+67*j+(j>0?35:0)+(j===0?13:0);
        key(g,keys[j],a,691,j===0?47:27);
        label(g,actions[j],a+(j===0?45:j===6?37:28),691,15,j===6?gold:'white');
      }
    };
    controls(s.cpu?125:31,'1P',['A D','W','S','J','K','L','U'],red);
    if(s.cpu){
      label(g,'必杀消耗 40 气',910,691,17,gold);
      key(g,'Esc',1091,691,46);label(g,'暂停',1148,691,17);
    }else{
      controls(710,'2P',['← →','↑','↓','7','8','9','0'],blue);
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
  function render(g,game,s,b){
    g.save();
    if(b.shake>0){
      const d=b.shake;
      g.translate(-d+d*Math.sin(b.time*161),-d+d*Math.cos(b.time*133));
      g.scale(1+d/640,1+d/360);
    }
    drawArena(g,b.time);
    const fs=game.fighters;
    for(const f of fs){
      g.beginPath();
      const x=f.state==='ko'?f.x+(Math.max(170,Math.min(1110,f.x))-f.x)*f.progress:f.x;
      g.ellipse(x,599,Math.max(40,82-(600-f.y)*.16),12,0,0,2*Math.PI);
      g.fillStyle='#452d4b53';g.fill();
    }
    for(const f of fs){
      drawFighter(g,f,b.time);
      special(g,f);
      if(fs[0].id===fs[1].id&&game.phase!=='ko'){
        const y=f.y-f.height*(f.crouching?.78:1)-36;
        box(g,f.x-26,y-11,52,23,3,f.index?blue:red,ink,2);
        label(g,players(s)[f.index],f.x,y,17,'white',{latin:true});
      }
    }
    game.projectiles.forEach(p=>projectile(g,p));
    b.events.forEach(e=>fx(g,e));
    g.restore();
    hud(g,game,s,b);instructions(g,s);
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
