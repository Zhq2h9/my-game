// 所有姿势以角色自身面朝右、脚底为原点计算，最后统一进行缩放和镜像。
const FighterMotion = (() => {
  'use strict';
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const blend = (x, y, t) => x + (y - x) * t;
  const mix = (a, b, t) => [blend(a[0], b[0], t), blend(a[1], b[1], t)];
  const offset = (p, x, y) => [p[0] + x, p[1] + y];
  const pulse = (time,peak,release,end) => ease(time/peak)*(1-ease((time-release)/(end-release)));
  const profiles = {
    // 体型和步幅不同，冲刺的压身程度和拳架也不同。
    goku:    {scale:1,    waist:106, lean:.17, stance:63, head:.96, tempo:4.8, step:61, drive:.76},
    krillin: {scale:.855, waist:98,  lean:.24, stance:66, head:1.32,tempo:5.9, step:69, drive:.89},
    bulma:   {scale:.99,  waist:110, lean:.11, stance:54, head:1.02,tempo:4.4, step:58, drive:.59},
    roshi:   {scale:.94,  waist:101, lean:.28, stance:61, head:1.13,tempo:3.8, step:53, drive:.70}
  };
  function joint(p,x,y){
    const c=Math.cos(p.lean),s=Math.sin(p.lean);
    return [p.hip[0]+x*c-y*s, p.hip[1]+x*s+y*c];
  }

  // 弯曲两节骨骼，使腕或踝到达目标点，side 选择关节的弯曲方向。
  function bend(a,b,len,side){
    const x=b[0]-a[0],y=b[1]-a[1],d=Math.max(.1,Math.hypot(x,y));
    const h=Math.sqrt(Math.max(0,len*len-d*d*.25)) * side;
    return [(a[0]+b[0])*.5-y/d*h,(a[1]+b[1])*.5+x/d*h];
  }

  // 支撑脚随身体的移动等速后移，抬起的脚以一段平滑的弧线跨到下一步。
  function stride(f,profile) {
    if(f.state!=='walk')return {slide:0,lift:0};
    const facing=Math.sign(f.vx*f.dir||1);
    const period=(f.stateTime*Math.abs(f.vx)/(profile.step*2*profile.scale)+.25)%1;
    const phase=(period*2)%1;
    const lift=Math.sin(Math.PI*phase)*(period<.5?1:-1);
    const slide=(period<.5?.5-phase:phase-.5)*facing;
    return {slide,lift};
  }

  // 闪避与冲刺的动画只改变姿势。真实位移和无敌帧完全由 Combat 决定。
  function motionStyle(f){
    if(f.state!=='dash'&&f.state!=='dodge')return null;
    const {progress:t}=f;
    const forward=(f.travelDir||f.dir)*f.dir>0;
    const air=!f.grounded,dodge=f.state==='dodge';
    const drive=pulse(t+.075,.24,.62,1.075);
    const brake=pulse(t,.79,.82,1);
    const swing=Math.sin((t-.14)*Math.PI);
    const lean=profiles[f.id].drive;
    if(dodge){
      return forward
        ?{drive,brake,lean:.91,tilt:.20,hip:[-15,41],belt:.75,
          front:[57,-14],back:[-89,-19],angles:[0,.37],
          near:[[-43,-14],[-10,-22],-.38],far:[[48,-39],[51,-78],-1.27]}
        :{drive,brake,lean:-.64,tilt:-.3,hip:[-5,26],belt:-.72,
          front:[83,-23-swing*16],back:[-58,-14],angles:[-.42,.05],
          near:[[1,-22],[41,-26],-.3],far:[[54,-49],[82,-70],-.71]};
    }
    if(air){
      return forward
        ?{drive,brake:0,lean:1.04,tilt:.24,hip:[-5,-6],belt:1.03,
          front:[-12,-52],back:[-111,-57],angles:[.68,1.14],
          near:[[-49,-22],[-73,10],2.87],far:[[60,-83],[66,-122],-.58]}
        :{drive,brake:0,lean:-.68,tilt:-.2,hip:[0,0],belt:-.90,
          front:[87,-58],back:[7,-33],angles:[-.6,.12],
          near:[[0,-21],[23,-53],-.89],far:[[51,-36],[85,-56],-.26]};
    }
    return forward
      ?{drive,brake,lean,tilt:.10,hip:[-5,25],belt:1.05,
        front:[30+17*swing,-14],back:[-89,-24-6*swing],angles:[0,.57],
        near:[[-56,-35],[-76,-6],2.76],far:[[37,-39],[43,-77],-1.37]}
      :{drive,brake,lean:-.2,tilt:-.12,hip:[-13,13],belt:-.58,
        front:[74,-29],back:[-61,-14],angles:[-.31,.07],
        near:[[-17,-18],[13,-46],-1.02],far:[[46,-34],[68,-66],-1]};
  }

  function build(f,time,distance=300){
    const {id,state,progress:t}=f;
    const low=f.crouching&&state!=='launcher';
    const profile=profiles[id],{scale,waist,lean,stance,tempo}=profile;
    const close=ease((190-distance)/86),style=motionStyle(f);
    const act=f.action||{},old=id==='roshi',tech=id==='bulma',short=id==='krillin';
    const phase=time*tempo+f.index*2.3;
    const air=!f.grounded,guard=state==='guard',walking=state==='walk';
    const {slide,lift}=stride(f,profile);
    const walk=slide*2,cycle=Math.sin(phase);
    const weight=walking?4-8*Math.abs(lift):cycle*2.6;
    const attack=state==='punch'||state==='kick'||state==='special'||state==='launcher';
    const impact=act.start/act.frames||(state==='special'?.45:.31);
    const elapsed=t/impact;
    const wind=attack?pulse(elapsed,.47,.47,1):0;
    const extension=ease((elapsed-.38)/.62)*(1-ease((t-Math.max(.46,impact+.13))/.44));
    const punch=state==='punch'?extension:0;
    const kick=state==='kick'?extension:0;
    const upper=state==='launcher'?extension:0;
    const dip=state==='launcher'?wind:0;
    const follow=upper*ease((t-(act.hitFrame/act.frames||impact))/.17);
    const charge=state==='special'?ease(elapsed/.52)*(1-ease((elapsed-.60)/.4)):0;
    const cast=state==='special'?ease((elapsed-.60)/.4)*(1-ease((t-.70)/.30)):0;
    const alt=!!act.variant;
    const fall=state==='ko'?ease(t):0,win=state==='win'?ease(t*1.6):0;
    const launched=state==='hit'&&!!f.launched;
    const chase=air&&!!f.chasing;
    const rising=clamp(.5-f.vy/1600);
    const float=launched?clamp((600-f.y)/58):0;
    const pursuit=chase?(.48+.52*rising)*(1-.65*(kick+punch+cast)):0;
    const hurt=state==='hit'?Math.max(float,1-ease((t-.12)/.88)):0;
    const bodyHit=f.hitVariant===1;
    const reaction=f.breakaway?-.62:bodyHit?.27:-.37;
    const breathing=weight*(1-punch-kick-cast-upper);
    const targetX=(act.contactX??act.reach??110)/scale;
    const targetY=(act.contactY??(-f.height*(low?.66:1)*(state==='kick'?.45:.56)))/scale;
    const long=clamp((targetX-65)/56);
    const shift=(5+10*long)*punch+(1+12*long)*kick+cast*12-charge*11;
    const plant=state==='guard'&&f.stun?clamp(f.stun/6):0;
    // 先用腰胯蓄力，再送肩；受击初期向来拳方向反折，随后再收回拳架。
    const turn=(alt?-.55:1)*punch+.37*cast-.18*charge+upper-.34*wind;
    const p={
      hip:[-6+shift+Math.cos(phase)*1.7-8*wind-7*hurt+walk*3+upper*19-plant*4,
        -waist+breathing+(low?49:0)+(guard?4:0)+wind*8-kick*7+hurt*6-win*4+dip*21+upper*7-follow*17],
      lean:lean-.052*close+(low?.27:0)+(guard?.08:0)+punch*(alt?.12:.20)-kick*(alt?.55:.48)
          +cast*.13-charge*.18-wind*.14+hurt*reaction-win*.23+Math.sin(phase-.37)*.021
          +dip*.48+upper*.13-follow*.28+plant*-.18+pursuit*.14,
      tilt:.01+cycle*.025+guard*.09+low*.14+.13*punch-.19*kick+hurt*(bodyHit?.39:-.36)-.18*win
          +dip*.13-upper*.19-follow*.11-pursuit*.34,
      turn,hipTurn:kick,fall,win,hurt,cast,charge,wind,
      scarf:Math.sin(phase-.65)*.13+walk*.32+kick*.9+punch*.55+cast*.6+upper*.47+follow*.35-dip*.26+pursuit*.48,
      low:low?1:0
    };
    if(style){
      p.hip=offset(p.hip,style.hip[0]*style.drive,style.hip[1]*style.drive+style.brake*7);
      p.lean=blend(p.lean,style.lean,style.drive);
      p.tilt=blend(p.tilt,style.tilt,style.drive);
      p.scarf+=style.drive*style.belt;
    }
    if(launched){
      p.lean=blend(p.lean,-.79+.23*rising,float);
      p.tilt=blend(p.tilt,-.52,float);
      p.scarf-=float;
    }

    const travel=slide*profile.step;
    let back=[-stance-5-travel,-14-17*Math.max(0,lift)];
    let front=[stance-3+travel,-14-17*Math.max(0,-lift)];
    let frontAngle=(air?.23:0)+Math.min(0,lift)*.30;
    let backAngle=.06+Math.max(0,lift)*.42;
    if(air){
      front=[34,-38-32*rising];back=[-51,-36+14*rising];
      backAngle=.63;
      if(chase){
        front=[18,-81];back=[-66,-32];
        frontAngle=.43;backAngle=.94;
      }else if(launched){
        front=mix(front,[77,-92+32*rising],float);
        back=mix(back,[14,-34],float);
        frontAngle-=.95*float;
      }
    }else if(low){
      back=[-70,-14];front=[52,-14];backAngle=.19;
    }
    if(!air){
      back=mix(back,[-61,-14],punch);
      front=mix(front,[70,-14],punch);
      front[0]=blend(front[0],Math.min(32+travel*.36,front[0]),close);
      back=mix(back,[-56,-22],upper);
      backAngle+=upper*.31;
      front=mix(front,[40,-14],upper);
    }
    if(style){
      front=mix(front,style.front,style.drive);
      back=mix(back,style.back,style.drive);
      frontAngle=blend(frontAngle,style.angles[0],style.drive);
      backAngle=blend(backAngle,style.angles[1],style.drive);
    }
    if(state==='kick'){
      back=mix(back,air?[-73,-72]:[-31,-14],kick);
      const a=chase?-.79:alt?-1.40:-1.15;
      // 以鞋底前掌作为踢击点，踢腿角度改变时仍然覆盖实际判定。
      const point=[targetX-17*Math.cos(a)+13*Math.sin(a),targetY-17*Math.sin(a)-13*Math.cos(a)];
      front=mix(mix(front,[23,p.hip[1]+7],wind),point,kick);
      frontAngle=blend(frontAngle,a,kick);
    }
    front=mix(front,[31,-14],win);
    back=mix(back,[-42,-14],win);
    p.backFoot=mix(back,[-8,-10],fall);
    p.frontFoot=mix(front,[6,-16],fall);
    p.backAngle=backAngle+fall*.5;
    p.frontAngle=frontAngle+fall*.32;
    const frontHip=offset(p.hip,13,0),backHip=offset(p.hip,-14,0);
    let frontKnee=bend(frontHip,p.frontFoot,60,-1);
    if(!air)frontKnee[0]-=11*close;
    let backKnee=mix(backHip,p.backFoot,.52);
    backKnee=offset(backKnee,5+4*walk+13*Math.max(0,lift),5);
    if(air){
      frontKnee=mix(frontKnee,chase?[57,-132]:[60,-108],.8);
      backKnee=[-7,-54];
      if(launched)frontKnee=mix(frontKnee,[46,-119],float);
      if(style){
        backKnee=mix(backKnee,offset(mix(backHip,back,.5),10,7),style.drive);
        frontKnee=mix(frontKnee,offset(mix(frontHip,front,.5),22,17),style.drive);
      }
    }
    if(low){frontKnee=[57,-68];backKnee=[-30,-22]}
    if(state==='kick'){
      const mid=mix(frontHip,p.frontFoot,.52);
      frontKnee=mix(mix(frontKnee,[56,p.hip[1]-33],wind),offset(mid,4,-7-20*(1-long)),kick);
      backKnee=mix(backKnee,air?[-20,-68]:[-11,-64],kick);
    }
    p.frontKnee=mix(frontKnee,[17,-54],fall);
    p.backKnee=mix(backKnee,[-6,-59],fall);

    // 前后手轮替。肩膀跟随胸廓转动，手腕在判定帧准确到达击打点。
    const handScale=tech?.85:old?.93:1;
    for(const near of [false,true]){
      const k=near?'near':'far';
      const side=near?-1:1;
      const root=joint(p,side*(tech?18:22)+(near?13:3)*p.turn,-61-3*p.turn-(near?7:1)*upper);
      const sway=Math.sin(phase-.55)*2.3+walk*7;
      let wrist=joint(p,near?7:54,near?-51+sway:-70-sway);
      if(old)wrist=joint(p,near?9:60,near?-37+sway:-57-sway);
      if(tech)wrist=joint(p,near?9:46,near?-61+sway:-68-sway);
      if(short)wrist=joint(p,near?13:55,near?-48+sway:-62-sway);
      let elbow=joint(p,near?-31:40,near?-17:-25);
      let angle=near?-.75:-1.03;
      let open=old?1:0;
      if(!near){
        wrist[0]-=close*(old?28:22);
        elbow[0]-=close*11;
      }
      if(walking){
        elbow[0]+=side*walk*8;
        wrist[0]+=side*walk*6;
      }
      if(guard){
        elbow=joint(p,near?4:31,near?-34:-35);
        wrist=joint(p,near?20:42,near?-78:-75);
        angle=-1.25;
      }
      if(air){
        elbow=joint(p,near?-40:40,-28);wrist=joint(p,near?-12:52,-64);
      }
      if(chase){
        wrist=mix(wrist,near?[-3,-137]:[77,-239],pursuit);
        elbow=mix(elbow,near?[-38,-127]:[72,-196],pursuit);
        angle=blend(angle,near?-.67:-1.28,pursuit);open=0;
      }
      if(style){
        const [fore,hand,direction]=style[k];
        elbow=mix(elbow,joint(p,...fore),style.drive);
        wrist=mix(wrist,joint(p,...hand),style.drive);
        angle=blend(angle,direction,style.drive);
        if(near&&state==='dodge')open=Math.max(open,style.drive);
      }
      if(state==='launcher'){
        // 压低重心，拳头从腰侧划弧抬向下颌，过判定帧后继续抬肩送拳。
        if(near){
          const a=-1.20-follow*.23;
          const goal=[targetX-24*handScale*Math.cos(a)-follow*15,
                      targetY-24*handScale*Math.sin(a)-follow*55];
          const crease=offset(mix(root,goal,.50),7,29-18*follow);
          wrist=mix(mix(wrist,joint(p,1,-9),dip),goal,upper);
          elbow=mix(mix(elbow,joint(p,-44,-18),dip),crease,upper);
          angle=blend(angle,a,upper);open=0;
        }else{
          wrist=mix(wrist,joint(p,36,-72),dip);
          elbow=mix(elbow,joint(p,44,-33),dip);
          wrist=mix(wrist,joint(p,32,-43),upper);
          elbow=mix(elbow,joint(p,11,-16),upper);
        }
      }
      if(state==='punch'){
        const striking=near!==alt;
        if(striking){
          const punchAngle=alt?-.29:-.04;
          const goal=[targetX-23*handScale*Math.cos(punchAngle),targetY-23*handScale*Math.sin(punchAngle)];
          wrist=mix(mix(wrist,joint(p,near?-5:32,-43),wind),goal,punch);
          const folded=offset(mix(root,goal,.48),alt?-15:-23,31);
          const line=offset(mix(root,goal,.50),0,alt?8:2);
          const target=mix(folded,line,clamp(.07+long*.93));
          elbow=mix(mix(elbow,joint(p,near?-47:25,-22),wind),target,punch);
          angle=blend(angle,punchAngle,punch);
          open=0;
        }else{
          wrist=mix(wrist,joint(p,near?-1:22,near?-39:-71),punch);
          elbow=mix(elbow,joint(p,near?-42:22,-22),punch);
        }
      }
      if(state==='kick'){
        wrist=mix(wrist,near?[-77,chase?-137:-102]:[25,-160],kick);
        elbow=mix(elbow,near?[-68,chase?-169:-132]:[4,-125],kick);
        angle=blend(angle,near?2.17:-.85,kick);
      }
      if(state==='special'){
        const y=(act.contactY??-f.height*(low?.66:1)*.48)/scale;
        wrist=mix(wrist,near?[-32,y+13]:[-14,y-22],charge);
        wrist=mix(wrist,[71/scale,y+(near?11:-10)],cast);
        elbow=mix(elbow,near?[-63,y+24]:[17,y+6],charge);
        elbow=mix(elbow,[near?34:48,y+(near?13:-16)],cast);
        angle=blend(angle,near?-.38:.29,charge+cast);open=1;
      }
      if(state==='hit'||state==='ko'){
        const kHit=hurt+fall;
        const y=p.hip[1];
        wrist=mix(wrist,near?[-62,y+8]:[45,y-14],kHit);
        elbow=mix(elbow,near?[-56,y-28]:[13,y-22],kHit);
        angle=blend(angle,near?1.92:.47,kHit);open=1;
        if(launched){
          wrist=mix(wrist,near?[-131,y-3]:[37,y-2],float);
          elbow=mix(elbow,near?[-98,y-14]:[5,y-29],float);
          angle=blend(angle,near?2.86:.69,float);
        }
      }
      if(near){
        elbow=mix(elbow,[-36,-201],win);wrist=mix(wrist,[-18,-238],win);
        angle=blend(angle,-1.28,win);
      }
      p[k+'Root']=root;p[k+'Elbow']=elbow;p[k+'Wrist']=wrist;
      p[k+'Angle']=angle;p[k+'Open']=open;
    }
    return p;
  }

  // 每个格斗者独立保存上一帧姿势，取消收招时从实际关节位置过渡。
  function interpolate(a,b,t){
    if(!a||t>=1)return b;
    const p={};
    for(const k in b){
      if(Array.isArray(b[k]))p[k]=mix(a[k],b[k],t);
      else if(k.endsWith('Angle')){
        const delta=b[k]-a[k];
        p[k]=a[k]+Math.atan2(Math.sin(delta),Math.cos(delta))*t;
      }else p[k]=blend(a[k],b[k],t);
    }
    return p;
  }
  function update(cache,f,time,distance){
    const pose=build(f,time,distance);
    if(cache.f!==f){
      cache.x=f.x;cache.y=f.y;cache.dir=f.dir;
      cache.f=f;cache.current=pose;cache.duration=0;
    }else if(cache.action!==f.action||cache.state!==f.state||cache.grounded!==f.grounded||
             cache.crouching!==f.crouching){
      cache.from=cache.current;
      cache.since=time;
      const fast=f.state==='dash'||f.state==='dodge'||f.chasing;
      cache.duration=(f.state==='hit'?0:f.action?Math.min(f.action.start,3):fast?2:f.state==='guard'?3:5)/60;
    }
    cache.previous=cache.current;
    if(f.action?.frame>=f.action?.start)cache.duration=0;
    cache.current=cache.duration?interpolate(cache.from,pose,ease((time-cache.since+1/60)/cache.duration)):pose;
    cache.action=f.action;cache.state=f.state;cache.grounded=f.grounded;cache.crouching=f.crouching;
    cache.lastX=cache.dir===f.dir?cache.x:f.x;cache.lastY=cache.y??f.y;
    cache.x=f.x;cache.y=f.y;cache.dir=f.dir;
  }
  return {build,update,interpolate,profiles,joint,mix,offset};
})();
