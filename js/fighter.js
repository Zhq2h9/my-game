// 以腰、肩、肘、膝和手脚的位置驱动分层矢量角色。所有姿势都朝右绘制。
(() => {
  'use strict';
  const outline='#19162a', {path,circle,label,poly}=Art;
  const style={
    goku:   [1,'#ff8a05','#d73e0a','#ffd73e','#104793','#051f56'],
    krillin:[.87,'#ef391c','#ad1820','#ff8842','#19213d','#090b1f'],
    bulma:  [1.03,'#ffe12d','#ce850e','#fff7a4','#4c546f','#29283b'],
    roshi:  [.97,'#ffb313','#db5a0c','#ffec69','#763a90','#542c70']
  };
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function between(g,a,b,len,fn){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    g.save();g.translate(...a);g.rotate(-Math.atan2(dx,dy));
    g.scale(1,Math.max(.14,Math.hypot(dx,dy)/len));fn();g.restore();
  }
  window.drawFighter=(g,f,time)=>{
    const {id,state,progress:p}=f;
    const goku=id==='goku',small=id==='krillin',tech=id==='bulma',old=id==='roshi';
    const [scale,cloth,shade,light,band,band2]=style[id];
    const skin=old?'#f5b380':tech?'#ffdab0':'#ffca94',skin2=old?'#bb6141':tech?'#ec946a':'#e38154';
    const P=(d,c,w=0,stroke=outline)=>path(g,d,c,stroke,w||undefined);
    const fill=(d,c)=>path(g,d,c);
    const line=(d,w=1.6,c=outline)=>path(g,d,null,c,w);
    const disc=(x,y,r,c,w)=>circle(g,x,y,r,c,w?outline:null,w);
    const step=state==='walk'?Math.sin(f.stateTime*15):0;
    const clock=time*5+f.index*1.6;
    const air=!f.grounded,low=f.crouching?1:0,block=state==='guard',win=state==='win',down=state==='ko';
    const windup=smooth(p/.14)*(1-smooth((p-.14)/.13));
    const snap=smooth((p-.1)/.21)*(1-smooth((p-.48)/.44));
    const kick=state==='kick'?snap:0,punch=state==='punch'?snap:0,shot=state==='special'?smooth((p-.26)/.18)*(1-smooth((p-.7)/.3)):0;
    const charge=state==='special'?smooth(p/.19)*(1-shot)*(1-smooth((p-.42)/.13)):0;
    const hit=state==='hit'?1-smooth(p):0;
    const fall=down?smooth(p):0;
    const bounce=(2.1*Math.sin(clock)+Math.abs(step)*4)*(1-kick-punch-shot);
    const hx=-5+11*punch+9*shot-4*kick-7*charge;
    const hy=-87+bounce+low*40-6*kick+(old?3:0);
    const lean=.125+(old?.10:0)+low*.21-.53*kick+.22*punch+.15*shot-.49*hit-(win?.22:0)-.15*windup*(state==='punch');
    const crouchScale=low?.82:1;
    const joint=(x,y)=>[hx+x*Math.cos(lean)-y*crouchScale*Math.sin(lean),hy+x*Math.sin(lean)+y*crouchScale*Math.cos(lean)];
    const shoulder=[joint(-17,-53),joint(17,-54)];
    const attackRise=f.height*(low?.66:1)/scale;
    const x=down?Math.max(178*scale,Math.min(1280-178*scale,f.x)):f.x;
    g.save();g.translate(f.x+(x-f.x)*fall,f.y);g.scale(f.dir*scale,scale);
    if(down){
      g.translate(63*fall,-31*fall-24*Math.sin(fall*Math.PI));
      g.rotate(-Math.PI*.5*fall);
    }
    g.lineCap='round';g.lineJoin='round';
    // 鞋底与绑带。转动支点位于踝骨。
    function shoe(foot,rot){
      g.save();g.translate(...foot);g.rotate(rot);
      if(old){
        P('M-7 -9L6 -8L8 1Q10 4 21 7Q25 11 20 13L-8 13Q-11 8 -7 -9Z',skin,2.2);
        fill('M-6 -3L-2 -1L2 8L12 11L-7 11Z',skin2);
        line('M-8 11L21 11 M-6 7L6 3L14 9',2.9,'#153d4e');
      }else if(small){
        P('M-8 -13H8L10 6H-9Z','#f6f0d7',2);
        P('M-11 1Q-1 6 9 0 Q15 4 20 4 Q28 7 21 13 Q1 16 -11 13 Z','#15285a',2.6);
        line('M-8 10 Q6 14 22 10',1.6,'#9cbed9');
      }else{
        P('M-10 -23L9 -22L11 0Q14 3 23 6Q28 12 21 14L-9 14Q-13 9 -10 -1Z',tech?'#fc791c':band,2.5);
        fill('M-9 -21L0 -19L-3 4L8 12L-10 12Z',tech?'#ae3e14':band2);
        if(tech){
          P('M-11 -22H10V-14H-12Z','#e96a14',2);
          P('M14 3Q29 6 22 13L9 13L8 7Z','#424763',1.7);
          line('M1 -9L8 -11 M1 -4L8 -6',1.5);
        }else{
          line('M4 -20L3 1L12 6L24 9',3,'#ec2d34');
          line('M-9 -3L8 -6L11 -4 M-7 -6L8 -3',2,'#f4b641');
        }
        line('M-9 11Q7 13 23 10',1.5,'#fff4c7');
      }
      g.restore();
    }
    function leg(front){
      const dir=front?1:-1;
      let foot=[dir*(51+step*22)-3,-14-Math.max(0,dir*Math.cos(f.stateTime*15)*Math.abs(step)*17)];
      let knee=[front?57+step*7:-32-step*17,-55+bounce+low*20];
      const hip=[hx+dir*12,hy-2];
      if(air){
        foot=front?[22,-42]:[-49,-24];knee=front?[51,-92]:[5,-47];
      }
      if(low){foot=front?[55,-14]:[-58,-14];knee=front?[51,-59]:[-20,-20]}
      if(down){knee=front?[26,-59]:[6,-42];foot=front?[14,-14]:[-14,-17]}
      let angle=front?0:.15;
      if(state==='kick'&&front){
        const target=[f.action?.reach/scale-21||125,-attackRise*.45];
        knee=mix(mix(knee,[39,hy-29],windup),[52,target[1]-5],kick);
        foot=mix(mix(foot,[20,hy+1],windup),target,kick);angle=-kick*1.3;
      }else if(!front){
        foot=mix(foot,[-34,-14],kick);knee=mix(knee,[-16,-54],kick);
      }
      if(front&&air)angle-=.15;
      const pants=old?'#fdfbe6':cloth,pants2=old?'#b0acbe':shade;
      if(!old) between(g,knee,foot,50,()=>{P('M-8 15H8V49H-8Z',small?'#f6f0d7':tech?'#424763':band,2)});
      shoe(foot,angle);
      const end=mix(foot,knee,old?.04:small?.19:.34);
      // 用同色内描线连接裤褶，避免关节露缝。
      between(g,knee,end,40,()=>{
        if(old){
          P('M-9 -3Q-10 10 -7 19L-6 41H6L9 18L8 -4Z',skin,2.6);
          fill('M-8 -2Q-6 12 -2 14L-4 32L3 40L-5 40Z',skin2);
          line('M5 7L2 20',1);
        }else{
          P('M-15 -8Q-21 4 -15 16L-15 24L-10 31L-12 37Q-10 44 11 41L14 35L12 30Q21 15 15 -4Z',pants,2.8);
          fill('M-15 -5Q-20 3 -12 20L-14 23L-8 32L5 28L-8 37L5 41L-10 40L-10 34L-14 28L-15 21Z',pants2);
          line('M-13 26L5 17M-9 32L5 29M10 38L13 31',1.3);
          if(tech)P('M-12 32L12 30L13 41L-12 42Z',light,1.7);
        }
      });
      between(g,hip,knee,53,()=>{
        if(tech)g.scale(.85,1);
        if(old){
          P('M-14 -6L-18 43L17 43L16 -6Z',pants,2.6);
          fill('M-14 0L4 8L-8 31L15 33L-16 37Z',pants2);
          line('M-16 35H17');
          P('M-9 44L-7 56Q0 61 8 53L10 44',skin,2.1);
        }else{
          P('M-15 -6Q-21 14 -17 33L-20 46L-15 56Q-6 63 11 58Q23 53 18 42L20 34L15 0Z',pants,2.8);
          fill('M-14 -3Q-18 19 -15 32L-18 46L-13 54L-5 57L13 51L-9 52L4 45L-9 48L-11 40L6 12L-14 17Z',pants2);
          fill('M11 8L12 26L16 37L10 30L6 39Z',light);
          line('M-14 33L-7 22 M-18 46L-9 42 M17 42L10 50L-4 54',1.4);
          if(tech){P('M-10 13H9L8 29L-9 28Z','#edb118',1.3);line('M-9 18L0 21L8 19',1)}
        }
      });
      if(!front){
        const shadePath=new Path2D();
        shadePath.moveTo(...hip);shadePath.lineTo(...knee);shadePath.lineTo(...end);
        g.lineWidth=old?13:20;g.strokeStyle='#43163328';g.stroke(shadePath);
      }
    }
    function trunk(){
      g.save();g.translate(hx,hy);g.rotate(lean);g.scale(tech?.87:1,crouchScale);
      if(old){
        P('M-21 -68Q-51 -64 -46 -22 Q-43 11 -16 6L-8 -21Z','#804d92',3);
        fill('M-22 -64L-42 -48L-39 -27L-27 -33Z','#af7bb2');
        line('M-45 -24L-34 -26L-22 -45L-35 -60 M-34 -26L-31 -4',2,'#4e265e');
      }
      P('M-24 -2Q-27 -14 -22 -30L-28 -50L-24 -61L-7 -68L12 -66L26 -58L30 -42L24 -30L21 -17L25 2L10 7L2 5L-10 10L-26 4Z',cloth,3);
      fill('M-22 -58L-7 -53L-9 -43L0 -23L-8 -31L-3 -17L14 -12L-1 -7L20 2L-5 5L-24 2L-20 -25L-25 -45Z',shade);
      fill('M8 -59L23 -54L27 -40L20 -44L17 -35L10 -44Z',light);
      if(old){
        fill('M-10 -50L3 -45L-5 -38ZM17 -36L25 -32L15 -25ZM-2 -4L8 -13L9 -5Z',band);
        line('M7 -48L10 -3 M14 -20H22',1.4);
        disc(1,-29,3,outline);disc(1,-29,1.3,cloth);disc(13,-45,6,'#ffec4c',1.7);
      }else if(tech){
        P('M-15 -61L-5 -69L20 -64L29 -50L18 -53L8 -28L-1 -52L-13 -48Z',light,1.7);
        P('M-4 -63L19 -62L8 -36Z',band,1.7);line('M8 -35L8 -3M12 -39L22 -41',2);
      }else{
        P('M-10 -66L10 -30L24 -60L16 -67Z',small?skin:band,2.1);
        line('M-9 -64L9 -23L26 -53 M-14 -21L-1 -13 M0 -16L-7 -31',1.5);
        disc(19,-32,9,'#fff8d6',1.6);
        g.save();g.translate(19,-32);g.scale(f.dir,1);
        label(g,small?'龟':'悟',0,0,11,outline,{weight:900});
        g.restore();
      }
      P('M-7 -87L-13 -63L10 -53L18 -63L14 -86Z',skin,2.4);
      fill('M-8 -74L9 -57L16 -68L13 -80Z',skin2);
      if(!old){
        P('M-24 -11Q0 -6 23 -13L24 -4Q0 2 -25 -2Z',band,2.2);
        line('M-18 -6L5 -5',1.6,tech?'#8c96a2':'#4879bf');
        if(tech)P('M4 -11H17V-2H4Z','#bfc4d1',2);
        else{
          g.save();g.translate(8,-7);g.rotate(.16+.13*Math.sin(clock)+step*.45+kick*.65);
          P('M-5 0Q-22 14 -17 39L-10 32L-4 33L0 6L6 37L15 39L5 1Z',band,2);
          fill('M-4 1L-14 33L-7 29L1 5L11 37L5 5Z',band2);
          disc(0,0,6,band,2);g.restore();
        }
      }
      g.restore();
    }
    function fist(x,y,angle){
      g.save();g.translate(x,y);g.rotate(angle);
      if(tech)g.scale(.82,.82);
      P('M-9 7L-11 -2L-6 -10L5 -11L10 -7L11 2L6 9L-3 10Z',skin,2.4);
      fill('M-8 0L-1 3L7 0L9 4L4 8L-6 8Z',skin2);
      P('M-9 1L-8 -5L-2 -5L3 -1L0 2L-4 0',skin,1.45);
      line('M3 -6L8 -6M5 -3L10 -3M6 1L10 1',1.15);
      g.restore();
    }
    function arm(front){
      const at=shoulder[front?0:1];
      const sway=step*(front?7:-6);
      let elbow=joint(front?-19:33,-19);
      let hand=joint(front?16:55,-50+sway+(front?4:-8));
      if(block){
        elbow=joint(front?4:28,-30);
        hand=joint(front?24:42,front?-86:-72);
      }
      if(air)elbow=joint(front?-39:37,-32);
      if(state==='kick'){
        elbow=mix(elbow,front?[-59,hy-18]:[28,hy-39],snap);
        hand=mix(hand,front?[-86,hy+7]:[37,hy-67],snap);
      }
      if(state==='punch'){
        const y=-attackRise*.56,reach=(f.action?.reach||110)/scale;
        elbow=mix(elbow,front?[-41,hy-17]:[36,hy-24],windup);
        elbow=mix(elbow,front?[reach*.48,y+3]:[30,hy-15],snap);
        hand=mix(hand,front?[reach-7,y]:[52,hy-68],snap);
      }
      if(state==='special'){
        const y=-attackRise*.48;
        elbow=mix(elbow,front?[-52,hy-26]:[5,hy-29],charge);
        hand=mix(hand,front?[-24,hy-13]:[-14,hy-41],charge);
        elbow=mix(elbow,[front?38:59,y+(front?6:-12)],shot);
        hand=mix(hand,[85/scale,y+(front?8:-8)],shot);
      }
      if(hit||down){
        elbow=mix(elbow,front?[-45,-120]:[20,-101],hit+fall);
        hand=mix(hand,front?[-59,-79]:[54,-81],hit+fall);
      }
      if(win&&front){elbow=joint(-40,-76);hand=joint(-27,-119)}
      const b=tech?band:skin,d=tech?band2:skin2;
      between(g,at,elbow,37,()=>{
        if(tech||old)g.scale(.83,1);
        P('M-11 -3Q-20 13 -10 28Q-11 44 1 46Q12 42 10 31L14 20Q18 5 8 -3Q-2 -9 -11 -3Z',b,2.5);
        fill('M-11 1Q-16 18 -8 29L-9 36L3 43L3 34L-4 21L-2 15Z',d);
        if(!tech&&!old)line('M-6 11Q2 19 9 12M5 25L2 32',1.3);
        if(!small){
          P('M-14 -2Q-7 -15 9 -8Q17 -4 16 15L-13 18L-17 14Z',cloth,2.5);
          fill('M-13 -1L-3 -5L-6 9L5 14L-14 15Z',shade);
          if(goku)P('M-14 11L15 8L15 17L-14 20Z',band,2.1);
          if(tech){disc(-2,4,8,'#fffad3',1.3);line('M1 0Q-8 -1 -5 7L1 8',2)}
          if(old)fill('M-6 -2L9 6L-4 10Z',band);
        }
      });
      between(g,elbow,hand,39,()=>{
        if(tech||old)g.scale(.86,1);
        P('M-9 -3Q-15 5 -10 18L-7 36H7L11 14Q12 5 8 -2',b,2.45);
        fill('M-8 -3L-10 8L-6 32H2L-4 17L1 7L-4 10Z',d);
        line('M8 5L6 14',1.25);
        if(!old){
          const wrist=small?'#1e4ba2':band;
          P('M-10 19Q0 22 10 19L9 31Q1 34 -9 31Z',wrist,2);
          line('M5 22L4 29',2,'#658ddd');
        }
      });
      fist(...hand,.4+punch*.94+shot);
    }
    leg(false);leg(true);arm(false);trunk();
    g.save();g.translate(...joint(old?12:4,-73));
    g.rotate(-lean*.62+.045+.13*low-.3*hit);
    if(small)g.scale(1.15,1.15);
    drawHead(g,id,down?'ko':state==='hit'?'hurt':punch+kick+charge+shot>.35?'attack':'normal',time);
    g.restore();arm(true);
    g.restore();
  };
})();

