// 战斗特效全部使用擂台坐标，不参与命中判定。寿命按逻辑帧更新，暂停时保持静止。
(() => {
  'use strict';
  const {path, poly, rand, circle, grad}=Art;
  const tau=Math.PI*2;
  const clamp=t=>Math.min(1,Math.max(0,t));
  const power={goku:'#19bfff',krillin:'#ffac16',bulma:'#ff4c98',roshi:'#ad72ff'};
  const life={hit:.31,block:.23,clash:.36,jump:.28,land:.31,dodge:.22,dash:.3,chase:.37,slam:.54};
  const color={dash:'#2ecfff',dodge:'#577dff',chase:'#ffbb29'};
  const dustShape='M-4 0Q-25 -2 -28 -11Q-29 -17 -21 -18C-26 -32 -6 -33 -2 -24Q11 -37 20 -23Q33 -22 28 -10Q22 0 -4 0Z';

  function create(){
    return {events:[],trail:[],pool:[],next:[0,0],clock:0};
  }

  // 残影只在移动时、每三帧绘制一次，并复用画布。整体透明度不会叠加到角色内部的线稿上。
  function stamp(s,b,f,tint,flash){
    if(typeof document==='undefined')return;
    const pose=b.poses[f.index]?.current;
    if(!pose)return;
    let canvas=s.pool.pop();
    if(!canvas){
      canvas=document.createElement('canvas');
      canvas.width=384;canvas.height=352;
    }
    const g=canvas.getContext('2d');
    g.clearRect(0,0,384,352);
    g.save();
    drawFighter(g,{...f,x:192,y:308},b.clock,pose);
    g.globalCompositeOperation='source-atop';
    g.globalAlpha=flash?1:.68;
    g.fillStyle=tint;
    g.fillRect(0,0,384,352);
    g.restore();
    s.trail.push({canvas,x:f.x-192,y:f.y-308,flash,age:0,life:flash?.067:.15});
  }

  function advance(s,game,dt,b){
    s.clock+=dt;
    for(let i=s.trail.length-1;i>=0;i--){
      const t=s.trail[i];
      if((t.age+=dt)>=t.life){
        s.pool.push(t.canvas);
        s.trail.splice(i,1);
      }
    }
    for(let i=s.events.length-1;i>=0;i--){
      const e=s.events[i];
      if((e.age+=dt)>=e.life)s.events.splice(i,1);
    }
    for(const e of game.events){
      if(e.type==='round'){
        for(const t of s.trail)s.pool.push(t.canvas);
        s.trail.length=s.events.length=0;
        s.next.fill(0);
      }
      if(!life[e.type])continue;
      const f=game.fighters[e.player];
      s.events.push({...e,age:0,life:life[e.type],seed:Math.round(s.clock*600)+e.player,id:f?.id});
      if(e.type==='hit'){
        const victim=game.fighters[1-e.player];
        if(victim?.state==='hit')stamp(s,b,victim,'#fff4d7',true);
      }
    }
    if(game.freeze)return;
    for(const f of game.fighters){
      const tint=color[f.state]||(f.chasing&&f.vy<-280?color.chase:null);
      if(!tint||s.clock<s.next[f.index])continue;
      s.next[f.index]=s.clock+.049;
      stamp(s,b,f,tint,false);
    }
  }

  function drawTrail(g,s,flash){
    for(const t of s.trail){
      if(t.flash!==flash)continue;
      g.globalAlpha=(flash?.38:.47)*(1-t.age/t.life);
      g.drawImage(t.canvas,t.x,t.y);
    }
    g.globalAlpha=1;
  }

  function ring(g,x,y,w,h,width,col,angle=0){
    g.beginPath();
    g.ellipse(x,y,w,h,angle,0,tau);
    g.lineWidth=width;
    g.strokeStyle=col;
    g.stroke();
  }

  function dust(g,e,t){
    const r=rand(e.seed),slam=e.type==='slam',chase=e.type==='chase';
    const burst=slam||chase;
    const scatter=1-(1-t)**3;
    const run=e.type==='dash'||e.type==='dodge';
    if(run&&e.y<598)return;
    g.save();
    g.translate(e.x,600);
    g.scale(e.dir||1,1);
    if(burst){
      g.globalAlpha=clamp(1-1.35*t);
      ring(g,0,0,18+scatter*150,3+scatter*16,4*(1-t),'#fff9ba');
      if(slam){
        // 每条石缝固定在落点，碎石按各自的抛物线运动。
        for(let i=0;i<10;i++){
          const angle=i*tau/10+.2*r(),x=Math.cos(angle)*(70+r()*64),y=Math.sin(angle)*28;
          poly(g,[0,-2,x*.4,y*.6+2,x*.39-8,y*.7+3,x,y,x*.5,y*.69,x*.48,y*.53,0,2],'#754331c9');
        }
      }
    }
    const count=slam?12:chase?8:5;
    for(let i=0;i<count;i++){
      const d=run?-1:i%2?1:-1;
      const reach=(run?13:20)+r()*28+scatter*(28+r()*55)*(burst?1.46:1);
      const y=4-t*(5+r()*26)*(burst?1.5:1);
      const size=(.28+r()*.5)*(.48+scatter*1.2)*(burst?1:.8);
      g.save();g.translate(d*reach,y);g.scale(d*size,size*(.61+.48*r()));
      g.globalAlpha=.84*clamp(1-(t*t)*1.4);
      path(g,dustShape,'#ead6b9','#ad9277',1.4);
      path(g,'M-19 -18C-23 -29 -8 -33 -1 -21C7 -33 19 -26 19 -20Q32 -21 26 -11Q23 -18 12 -13Q9 -23 -2 -17Q-5 -20 -19 -18','#fffce5');
      g.restore();
    }
    g.restore();
  }

  function debris(g,e,t){
    const rr=rand(e.seed+33);
    const count=e.type==='slam'?17:8;
    g.save();g.translate(e.x,600);
    for(let j=0;j<count;j++){
      const age=clamp(t*(1+rr()*.48));
      const y=-4*age*(1-age)*(18+rr()*58);
      const x=(j%2?1:-1)*(12+age*(45+rr()*124));
      const k=.39+rr()*.78;
      g.save();g.translate(x,y+rr()*7);g.rotate(age*(4+rr()*7));g.scale(k,k);
      g.globalAlpha=clamp((1-age)*5);
      path(g,'M-6 -1L-3 -6L5 -3L6 2L1 6L-6 3Z','#b5774a','#5e4544',1.3);
      path(g,'M-6 -1L-3 -6L5 -3L1 1Z','#ffdb8b');
      g.restore();
    }
    g.restore();
  }

  function streaks(g,f,time){
    const chase=f.chasing&&f.vy<-280;
    const tint=color[f.state]||(chase?color.chase:null);
    if(!tint)return;
    const size=f.height/270;
    const direction=chase?1:f.travelDir||f.dir;
    g.save();
    g.translate(f.x,f.y-f.height*(chase?.29:.39));
    if(chase)g.rotate(Math.atan2(f.vy,f.vx));
    g.scale(direction*size,size);
    const r=rand(f.index+214);
    for(let i=0;i<11;i++){
      const y=(r()-.5)*(chase?88:145);
      const slide=(time*5+r())%1;
      const x=33-slide*60, len=40+r()*105;
      const height=1.5+r()*3.4;
      g.globalAlpha=.85*(1-slide*slide);
      poly(g,[x,y,x-35,y+height,x-len,y+1,x-20,y-1],i%3?'#fff':tint);
    }
    g.restore();
  }


  // 拳风从手腕、腿风从前脚掌向后拖尾，近身收肘、空追和反向出招都随姿势移动。
  function swing(g,f,p){
    const a=f.action;
    if(!p||!a||!['kick','punch','launcher'].includes(a.move))return;
    const upper=a.move==='launcher';
    const t=(a.frame-a.start)/(upper?9:6);
    if(t<=-.45||t>=1)return;
    const scale=FighterMotion.profiles[f.id].scale;
    g.save();
    g.translate(f.x,f.y);
    g.scale(f.dir*scale,scale);
    g.globalAlpha=.91*clamp(1+t/.45)*clamp(1-t);
    if(a.move==='kick'){
      const [x,y]=p.frontFoot,angle=p.frontAngle;
      g.translate(x+17*Math.cos(angle)-13*Math.sin(angle),y+17*Math.sin(angle)+13*Math.cos(angle));
      if(f.chasing)g.rotate(.44);
      path(g,'M5 -21 Q17 39 -99 89 Q20 43 5 -21 M-13 30 Q-32 56 -87 68 Q-38 58 -13 30','#fff');
      path(g,'M7 -7 Q-2 48 -85 77 Q-11 42 7 -7',grad(g,0,0,-85,77,'#fff','#ffcf56','#ffcf5600'));
    }else if(upper){
      g.translate(...p.nearWrist);
      path(g,'M11 -25 Q33 53 -57 119 Q11 46 11 -25 M22 -16 Q36 25 15 56 Q28 24 22 -16',grad(g,0,-14,0,122,'white','#ffe036','#ff880000'));
      path(g,'M18 -20 Q31 49 -49 110 Q21 53 18 -20 M-13 10 Q-22 47 -57 66 Q-26 43 -13 10','#fff');
    }else{
      g.translate(...(a.variant?p.farWrist:p.nearWrist));
      g.rotate(a.variant?p.farAngle:p.nearAngle);
      path(g,'M8 -14L-96 -9L-29 -8Z M-6 12L-84 16L-16 8Z M-23 -1L-71 -1L-48 2Z','#fff');
    }
    g.restore();
  }

  function spark(g,e,t){
    const shield=e.type==='block',clash=e.type==='clash';
    const upper=e.move==='launcher',shot=e.move==='special';
    const heavy=!shield&&(e.finisher||upper||shot);
    const tint=shield?'#12caff':clash?'#977bff':shot?(power[e.id]||'#2992ff'):heavy?'#ff5926':'#ff9511';
    const light=shield||clash?'#b5ffff':shot?'#fff':'#ffed48';
    const r=rand(e.seed),slide=1-(1-t)**3;
    const size=shield?.83:clash?1.4:heavy?1.1:e.move==='kick'?.94:.76;
    g.save();
    g.translate(e.x,e.y);
    g.scale((e.dir||1)*size,size);
    if(!shield)g.rotate(upper?-1.18:e.air&&e.finisher?.95:e.variant?-.28:0);

    // 只在接触点附近画闪光，环形气浪迅速扩散后先于碎火花消退。
    g.globalAlpha=clamp(1-t*1.6);
    if(shield){
      const x=-slide*19;
      ring(g,x,0,12+slide*14,36+slide*45,5*(1-t),tint);
      ring(g,x,0,10+slide*14,35+slide*45,2,'#fff');
    }else if(heavy){
      const width=17+slide*(clash?107:46);
      ring(g,0,0,width,23+slide*94,5*(1-t),tint);
      ring(g,0,0,width+3,26+slide*94,2.2,'#fff');
    }
    const count=heavy?18:shield?9:12;
    for(let i=0;i<count;i++){
      const angle=shield?Math.PI*.58+(i+r())*Math.PI*.84/count:(i+r())*tau/count;
      const start=slide*(30+86*r()),len=(1-t)*(25+53*r());
      const w=(1-t)*(2+4*r());
      g.save();g.rotate(angle);
      g.globalAlpha=clamp(1.5-1.7*t);
      poly(g,[start-w*2,0,start+6,-w,start+len,0,start+8,w*.82],tint);
      poly(g,[start,0,start+6,-w*.66,start+len*.84,0,start+8,w*.47],i%3?'#fff':light);
      if(i%2){
        const x=start+len+7+r()*26;
        poly(g,[x,-5,x+12,-4,x+5,0,x,0],light,tint,1);
      }
      g.restore();
    }
    if(t<.48){
      const k=.9+Math.sin(t*10)*.17;
      g.scale(k,k);g.rotate(e.seed*.09);
      g.globalAlpha=clamp(1.8-t*4);
      path(g,'M-8 -15L-7 -42L6 -13L33 -29L14 -4L42 9L15 9L18 32L-4 15L-21 41L-16 9L-44 3L-19 -5L-28 -26Z',light,tint,3);
      circle(g,0,0,12,'#fff');
    }
    g.restore();
  }

  function behind(g,s,game){
    g.save();
    for(const e of s.events){
      if(e.type!=='hit'&&e.type!=='clash'&&e.type!=='block')dust(g,e,e.age/e.life);
    }
    drawTrail(g,s,false);
    for(const f of game.fighters)streaks(g,f,s.clock);
    g.restore();
  }

  function front(g,s,game,b){
    g.save();
    drawTrail(g,s,true);
    for(const f of game.fighters)swing(g,f,b.poses[f.index]?.current);
    for(const e of s.events){
      const t=e.age/e.life;
      if(e.type==='slam'||e.type==='chase'||(e.type==='hit'&&e.move==='launcher'&&!e.air))debris(g,e,t);
      if(e.type==='hit'||e.type==='clash'||e.type==='block')spark(g,e,t);
    }
    g.restore();
  }
  window.Impact={create,advance,behind,front};
})();
