// 赛璐璐角色绘制。先合并相连肢体的外轮廓，再绘制明暗、衣褶和缝线。
(() => {
  'use strict';
  const {joint,mix,offset,profiles}=FighterMotion;
  const {label,circle}=Art;
  const ink='#19162a';
  const palettes={
    goku:   ['#ff8e0b','#da430b','#9f2616','#ffcc32','#1656a0','#091f54','#448ddd'],
    krillin:['#ec361c','#b01523','#721227','#ff7534','#20233d','#0c0c22','#4d547a'],
    bulma:  ['#ffdf2f','#e99a12','#ad5313','#fff993','#505168','#29283d','#8589a5'],
    roshi:  ['#ffac17','#e75a0a','#992627','#fff075','#77378b','#412957','#b47ac2']
  };
  const paths=new Map();
  function shape(d){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    return paths.get(d);
  }
  function drawFighter(g,f,time,pose){
    const p=pose||FighterMotion.build(f,time);
    const {id}=f;
    const {scale,head}=profiles[id];
    const [fabric,dark,deep,sun,trim,navy,shine]=palettes[id];
    const goku=id==='goku',short=id==='krillin',tech=id==='bulma',old=id==='roshi';
    const skin=old?'#f5b286':tech?'#ffd7af':'#ffca94';
    const shadow=old?'#c56548':tech?'#ee916f':'#e38154';
    const reflected=tech?'#fff5d9':'#ffe6b9';
    const rim=old?'#994136':'#ad4432';
    const paint=(d,c,width=0,color=ink)=>{
      const path=shape(d);
      if(c){g.fillStyle=c;g.fill(path)}
      if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke(path)}
    };
    const line=(d,w=1.25,c=ink)=>paint(d,null,w,c);
    const dot=(x,y,r,c,w)=>circle(g,x,y,r,c,w?ink:null,w);
    function place(pos,rot,sx,sy,draw){
      g.save();g.translate(...pos);g.rotate(rot);g.scale(sx,sy);draw();g.restore();
    }
    // 本地 y 轴顺着骨骼。轮廓圆角保持原宽，衣料覆盖关节交界。
    const segment=(a,b,base,width,draw)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1];
      place(a,-Math.atan2(dx,dy),width,Math.max(.5,Math.hypot(dx,dy)/base),draw);
    };
    function leg(front){
      const hip=offset(p.hip,front?13:-14,0);
      const knee=front?p.frontKnee:p.backKnee;
      const ankle=front?p.frontFoot:p.backFoot;
      const footAngle=front?p.frontAngle:p.backAngle;
      const width=tech?.82:old?.92:short?1.02:1;
      const base=front?fabric:tech?'#f8bd1d':short?'#d82920':'#f77608';
      const shade=front?dark:deep;
      const thigh='M-20 -8 C-28 6 -32 20 -27 35 C-29 39 -29 48 -24 54 C-24 67 -15 77 1 77 Q21 77 23 59 C26 46 31 29 25 13 Q21 -11 5 -14 Q-11 -18 -20 -8Z';
      const calf='M-21 -7 Q-27 6 -23 22 C-25 33 -19 40 -15 47 Q-10 54 11 49 L19 43 Q24 38 21 31 Q26 16 21 -7 C15 -20 -11 -21 -21 -7Z';
      const cuff=mix(ankle,knee,short?.16:tech?.26:.32);
      const shoeScale=tech?.93:1;
      const boot=()=>place(ankle,footAngle,shoeScale,1,()=>{
        const shin=-Math.atan2(ankle[0]-knee[0],ankle[1]-knee[1]);
        const slope=Math.max(-.62,Math.min(.62,Math.sin(footAngle-shin)));
        g.transform(1,0,slope,1,0,0);
        FighterDetails.shoe(g,id);
      });
      const upper=fn=>segment(hip,knee,59,width,fn);
      const lower=fn=>segment(knee,cuff,48,width,fn);

      if(old){
        segment(knee,ankle,54,1,()=>{
          paint('M-11 -8 C-16 4 -12 14 -12 18 C-13 27 -8 37 -7 53 Q1 57 8 54 Q7 39 12 24 C13 19 9 9 11 -5Z',skin,2);
          paint('M-10 -4 Q-13 8 -7 14 Q-12 18 -6 29 L-4 25 L-3 45 L4 51 L-6 53 Q-7 37 -11 22Z',shadow);
          paint('M5 15 Q12 15 7 28 L5 34Z',reflected);
          line('M3 11 Q6 15 4 21 M-6 17 L-3 20',1,'#963b2f');
        });
        boot();
        upper(()=>{
          paint('M-15 23L-13 60 Q-9 70 1 69 C12 68 14 54 13 32Z',skin);
          line('M-14 38L-13 58 Q-12 64 -8 66 M13 34Q15 54 10 61',2.1);
          paint('M-11 37L9 42L-4 50 Q-9 57 5 67 Q-8 70 -11 58Z',shadow);
          line('M4 55Q10 55 9 62 M-8 53L-4 52',1,shadow);
          paint('M-19 -5Q-25 5 -23 23L-25 43 Q-15 50 3 47 L19 43L18 33 Q27 13 19 -7Z','#fffeef',2.4);
          paint('M-20 1 L4 5L-8 23L0 19L-9 31Q5 30 18 23L-1 38L-18 44L-23 42L-21 22Z','#a399b5');
          line('M-23 37Q-2 42 18 35 M12 12L5 27',1.4,'#56445d');
        });
        return;
      }

      // 靴筒与踝骨
      segment(knee,ankle,56,1,()=>{
        paint('M-10 8 Q-11 25 -9 41 L-9 54 L9 54 L11 12Z',short?'#fff8db':tech?'#ba4c13':'#173773',2.1);
        if(goku)line('M4 23L4 50',2.6,'#fa3136');
      });
      boot();
      upper(()=>line(thigh,4.3));
      lower(()=>line(calf,4.5));
      lower(()=>{
        paint(calf,base);
        paint('M-21 -5 Q-27 8 -21 23 C-22 34 -18 38 -14 46 L-2 47 L-9 42 Q6 40 15 30 Q2 36 -13 33 L-7 29 L-12 27 L8 20 Q-16 21 -21 -5Z',shade);
        paint('M-17 28 Q-10 31 2 28 L-4 33 L7 32 Q-10 39 -17 28 M-12 41 Q-2 46 8 39 L3 48 L-8 46Z',dark);
        paint('M13 5 Q23 11 20 24 L15 20 L10 28 Q15 12 13 5 M9 39L17 34L14 40Z',sun);
        line('M-22 24 Q-17 32 -6 32 M-8 43 Q9 41 18 31 M14 27L19 23',1.15,deep);
        if(tech){
          paint('M-18 36 Q0 40 17 35 L17 48 Q2 54 -16 48Z',fabric,1.8);
          paint('M-16 38L-7 39L-6 48L-15 47Z',dark);
        }else{
          paint('M-15 42 Q0 47 16 41 L13 50 Q1 55 -13 49Z',base,1.5);
          line('M-8 47L-2 51M10 45L6 50',1.3,deep);
        }
      });
      upper(()=>{
        paint(thigh,base);
        paint('M-18 -8 Q-31 10 -26 32 L-17 22 Q-25 35 -26 45 Q-24 51 -19 55 L-22 56 Q-15 76 1 76 Q16 76 20 62 Q8 68 -8 60 L0 60 Q-12 56 -16 45 Q-2 49 14 39 Q-10 43 -13 34 Q-12 22 8 5Z',shade);
        paint('M-17 3 Q-22 17 -22 32 L-8 12 L-9 21 L12 0 M-21 54 Q-12 64 6 66 Q-12 72 -21 54',deep);
        paint('M14 4 Q29 18 24 43 L19 34 L13 49 L16 26 L9 31 Q16 19 14 4 M6 56 Q16 54 21 45 Q18 59 11 60Z',sun);
        line('M-25 36 Q-19 22 -11 16 M-24 43Q-13 53 6 51 M-18 58 Q3 70 17 60 M21 24L23 32',1.15,deep);
        if(tech){
          paint('M-17 14Q-4 17 5 14L3 35Q-5 38 -18 34Z','#fbbb14',1.3);
          paint('M-17 14L5 14L4 20L-6 24L-17 20Z',fabric,1.2);
          dot(-6,20,1.4,navy);
        }
      });
    }

    function shell(){
      place(p.hip,p.lean,1,1,()=>{
        paint('M-18 -84 C-56 -84 -63 -54 -58 -29 C-54 -4 -23 9 -9 -4 L17 -43Z',trim,2.6);
        paint('M-23 -80 Q-52 -77 -55 -46 L-45 -31 L-36 -54 L-19 -52Z',shine);
        paint('M-55 -37 Q-43 -15 -21 -24 L-18 -7 Q-47 -7 -55 -37',navy);
        line('M-39 -10 Q-53 -36 -40 -67 M-57 -32L-45 -35L-32 -21L-30 -6 M-55 -59L-40 -57L-31 -73',2,navy);
      });
    }

    function torso(){
      // 送肩时压窄胸廓，衣领、徽记和腰带的位移随高度递增。
      const w=(tech?.84:old?1.02:short?1.05:1)*(1-.075*Math.abs(p.turn));
      place(p.hip,p.lean,w,1,()=>{
        g.transform(1,0,-.045*p.turn,1,0,0);
        const chest=tech?
          'M-25 -1 C-24 -17 -21 -23 -26 -37 Q-35 -55 -26 -69 Q-10 -82 14 -80 C27 -76 33 -65 34 -57 Q43 -43 32 -34 C26 -28 22 -19 25 -5 L27 3 Q1 13 -25 5Z':
          old?'M-33 -6 Q-40 -41 -30 -68 Q-26 -80 -5 -82 Q29 -85 35 -54 Q42 -30 39 0 L6 7 L0 -2 L-4 7 L-36 4Z':
          'M-27 -6 C-31 -12 -26 -19 -28 -25 Q-37 -46 -34 -59 Q-34 -70 -24 -75 Q-4 -84 17 -79 Q35 -75 36 -55 Q40 -47 34 -39 L27 -24 L30 -18 L26 -10 L27 1 Q5 9 -24 5Z';
        paint(chest,fabric,2.4);
        g.save();g.clip(shape(chest));
        paint('M-35 -79 L-11 -69 Q-18 -48 -5 -35 L-11 -48 Q-5 -42 7 -37 L-7 -58 L1 -52 L10 -73 L-3 -90 L-33 -86 M-38 -58 Q-20 -44 -9 -34 Q2 -28 15 -32 L7 -27 L23 -25 L11 -20 L-11 -25 Q-3 -19 14 -15 L-8 -14 L18 3 L-42 8Z',dark);
        paint('M-29 -16 L-12 -25 L-22 -39 L-12 -32 L-31 -58 L-42 -11 L-22 -4 M-22 -10 L-3 -9 L-16 -16 L5 -8 L17 1 L-22 3Z',deep);
        paint('M20 -76 Q33 -71 34 -53 L27 -60 L31 -50 L22 -52 L21 -39 L17 -47 L10 -42 L15 -60Z M15 -17 L27 -26 L22 -13 L9 -12Z',sun);
        line('M-6 -31 Q0 -26 16 -26 M-15 -22 L-4 -18 M17 -10L28 -19',1.1,deep);
        if(old){
          paint('M-22 -69L5 -66L1 -58L-7 -49L-10 -62 M-27 -15L-17 -36L-31 -33 M12 -33L27 -41L24 -27 M-8 -26L8 -21L-2 -17 M23 -3L31 -15L36 -10',trim);
          line('M-4 -4Q6 -24 3 -53 M16 -23L30 -25L31 -20L18 -19Z M-17 -43L-8 -37 M-11 -47L-6 -44',1.7);
          dot(8,-10,1.5,ink);dot(10,-31,1.5,ink);dot(-13,-11,4,ink);dot(-13,-11,1.8,fabric);
          paint('M-25 -72L-4 -51L7 -61L22 -47L25 -70L13 -81Z',sun,1.3);
        }else if(tech){
          paint('M-10 -74L13 -28L26 -73Z',trim,1.6);
          paint('M-24 -65L-13 -84L5 -78L12 -37L-9 -63L-23 -53Z M16 -74L13 -38L25 -61L35 -54L22 -80Z',sun,1.5);
          line('M13 -39L9 -7 M19 -43L31 -46L31 -42L20 -39Z',1.7);
          dot(12,-33,2,'#e8f0ff',1.1);
        }else{
          paint('M-17 -76 Q-8 -52 13 -33 Q22 -45 26 -72 L10 -84Z',short?skin:trim,1.7);
          paint('M-10 -68 Q5 -57 21 -64 L15 -57 L22 -61 Q21 -51 13 -45 Q10 -53 -10 -68',short?shadow:navy);
          line('M-20 -68 Q-10 -46 12 -28 Q28 -48 29 -66 M-12 -43L-3 -34',1.35,deep);
          if(goku)line('M-7 -65 Q5 -59 17 -63 M5 -54 L15 -55',1,shine);
          place([23-5*p.turn,-40],-.13-.1*p.turn,.9+.1*p.turn,1,()=>{
            dot(0,0,10,'#fffbd6',1.5);
            g.scale(f.dir,1);label(g,short?'龟':'悟',0,0,13,ink,{weight:900});
          });
        }
        g.restore();
        // 斜方肌自然延伸至下颌，领口压住两侧。
        paint('M-18 -74 Q-7 -79 -8 -96 L18 -98 Q12 -80 22 -72 Q18 -66 10 -63 Q-4 -66 -18 -74Z',skin,1.85);
        paint('M-9 -91L17 -91L14 -77L17 -70L10 -68L7 -75L7 -69L-5 -78Z',shadow);
        line('M-10 -77Q-3 -76 2 -69 M12 -72L14 -77',1.2,rim);
        if(!old){
          paint('M-27 -14 C-11 -9 12 -10 27 -16 L27 -4 Q9 3 -26 -2Z',trim,2);
          paint('M-24 -9 Q1 -6 24 -12 L24 -5Q9 1 -24 -3Z',navy);
          line('M-22 -11Q-9 -8 2 -9 M12 -10 L22 -13',1.5,shine);
          if(tech){
            paint('M0 -12L17 -14L18 -4L0 -1Z','#b8c6d2',1.8);paint('M5 -10L14 -11L14 -6L5 -5Z',trim);
          }else{
            place([8+3*p.turn,-7],.18+p.scarf,1,1,()=>{
              paint('M-5 -1 Q-13 13 -24 22 L-21 35 Q-7 26 0 6 Q5 26 2 40 L13 47 Q16 20 6 -1Z',trim,2);
              paint('M1 5L5 3Q14 21 11 41L6 34Q8 21 1 5 M-3 3Q-11 16 -21 25L-20 29L-5 17Z',navy);
              line('M-7 6L-16 19 M9 21L9 29',1.4,shine);
              paint('M-7 -4Q1 -8 8 -5L7 4L2 7L-6 5Z',trim,1.7);
              line('M-4 -3L4 2 M1 -4L6 0',1.25,shine);
            });
          }
        }
      });
    }

    function arm(near){
      const k=near?'near':'far',a=p[k+'Root'],b=p[k+'Elbow'],c=p[k+'Wrist'];
      const width=tech?.74:old?.84:short?.96:1;
      const muscle=tech?trim:skin,soft=tech?navy:shadow,pale=tech?shine:reflected;
      const upper=fn=>segment(a,b,43,width,fn);
      const lower=fn=>segment(b,c,42,width,fn);
      const bicep='M-14 -4 Q-19 6 -16 14 C-20 23 -17 32 -12 37 Q-10 53 1 53 Q12 51 12 41 Q19 28 15 18 Q20 4 13 -5 Q0 -20 -14 -4Z';
      const forearm='M-11 -1 C-15 3 -16 11 -13 19 Q-8 34 -8 44 L9 44 Q9 33 13 23 C19 8 12 -3 7 -7 Q-5 -13 -11 -1Z';
      upper(()=>line(bicep,4.2));
      lower(()=>line(forearm,4.2));
      upper(()=>{
        paint(bicep,muscle);
        paint('M-14 0 Q-18 8 -15 15 Q-18 22 -15 30 Q-14 32 -9 40 L6 45 L12 36 C7 40 -3 33 -3 27 L-6 19 L-1 14 L7 17 L12 11Z',soft);
        paint('M5 12 Q12 14 12 22 L9 19 Q14 27 9 33 Q9 21 5 22 L1 19Z M-11 1Q-2 -9 6 -6L0 -4L8 -3Q-7 -2 -11 1',pale);
        if(!tech){
          line('M-11 11Q-4 16 3 13 M-7 18Q-9 24 -6 30 M8 18Q12 22 11 26',1.15,rim);
          paint('M-14 18Q-12 14 -10 15 Q-13 26 -10 31Z',rim);
        }
      });
      if(!short){
        // 袖口贴合肩膀，避免手臂旋转时露出完整圆形接缝。
        const angle=-Math.atan2(b[0]-a[0],b[1]-a[1]);
        place(a,angle,width,1,()=>{
          paint('M-19 11 Q-21 2 -15 -9 Q-2 -21 11 -12 C18 -8 21 2 19 9 L22 13 Q-2 8 -17 20 L-21 16Z',fabric,2.1);
          paint('M-16 -6Q-10 -11 -4 -8Q-13 -5 -11 8L3 3L-4 10L-17 17Q-21 9 -16 -6',dark);
          paint('M-4 -12Q8 -16 16 -1 L8 -5 L10 2 Q4 -8 -4 -12',sun);
          line('M-12 11Q-5 5 2 4 M15 2L18 8',1.15,deep);
          if(goku){
            paint('M-18 15Q-4 6 19 10L18 17Q1 13 -15 22Z',trim,1.9);
            paint('M-16 16L-3 11L-8 14L-10 18L-15 20Z',navy);
            line('M4 11L14 12',1.2,shine);
          }else if(tech){
            dot(-1,-1,9,'#fffceb',1.2);
            line('M2 -6 Q-8 -6 -6 1 Q-4 6 2 4',2.1);
          }else paint('M-9 -7L6 3L-6 6Z M8 -3L15 5L8 6Z',trim);
        });
      }
      lower(()=>{
        paint(forearm,muscle);
        paint('M-10 -2C-15 2 -16 11 -11 22 L-7 39L3 40L-2 28 Q-10 15 -5 8 L-1 13 L-3 4 Q-6 -1 -10 -2Z',soft);
        paint('M3 -4Q13 1 12 14 L8 8 L9 16 L4 11 Q7 6 3 -4',pale);
        line('M-9 1Q-3 -2 3 4 M7 9Q9 15 6 21',1.05,tech?navy:rim);
        if(!tech)line('M-9 16Q-7 21 -3 23',1,shadow);
      });
      const handScale=tech?.85:old?.93:1;
      place(c,p[k+'Angle'],handScale,handScale,()=>FighterDetails.hand(g,id,p[k+'Open']>.55));
      if(!old){
        const color=short?'#2155a4':trim;
        place(c,-Math.atan2(c[0]-b[0],c[1]-b[1]),tech?.85:1,1,()=>{
          paint('M-12 -18 Q0 -13 12 -18 L11 -8 L12 -2 Q0 3 -10 0 L-12 -3Z',color,1.95);
          paint('M-11 -16L-2 -14L-5 -12L-4 -1L-10 -2Z',navy);
          line('M-9 -13L-7 -11M2 -13L8 -14 M-1 -3L7 -5',1.1,short?'#6f9ad3':shine);
        });
      }
    }

    g.save();
    const floorX=Math.max(182*scale,Math.min(1280-182*scale,f.x));
    g.translate(f.x+(floorX-f.x)*p.fall,f.y);
    g.scale(f.dir*scale,scale);
    if(p.fall){
      g.translate(73*p.fall,-34*p.fall-28*Math.sin(p.fall*Math.PI));
      g.rotate(-Math.PI*.5*p.fall);
    }
    g.lineJoin=g.lineCap='round';
    leg(false);
    if(old)shell();
    arm(false);
    // 胯部遮住两条腿交替抬起时的空隙，深色折面随踢腿转向。
    place(p.hip,-.18*p.hipTurn,tech?.84:1,1,()=>{
      paint('M-32 -6 Q-38 6 -27 19 Q-11 28 12 22 L33 13 L29 -6Z',old?'#a399b5':dark,2);
      paint('M-30 0 L26 6 L-5 13 L-2 20 Q-19 14 -30 0',old?'#726a94':deep);
    });
    leg(true);
    torso();
    const at=joint(p,old?10:4,-86);
    place(at,p.tilt,head,head,()=>{
      const face=f.state==='ko'?'ko':p.hurt>.05?'hurt':
        f.action&&f.progress>.16&&f.progress<.71?'attack':'normal';
      drawHead(g,id,face,time);
    });
    arm(true);
    g.restore();
  }
  window.drawFighter=drawFighter;
})();
