(() => {
  'use strict';
  const {cast,byId,ink,red,blue,gold,box,poly,grad,label,dots,ball}=Art;
  const {startButton,key,icon}=Selection;
  const canvas=document.getElementById('screen'),g=canvas.getContext('2d',{alpha:false});
  const controls=document.getElementById('controls'),loading=document.getElementById('loading');
  const s={page:'select',overlay:'',picks:[0,1],side:0,cpu:true,sound:true,hover:'',
           touch:matchMedia('(pointer:coarse)').matches,pressed:new Set()};
  const keys=new Set(), taps=new Set(),touches=new Map(),touchTaps=new Set();
  const mapping=[
    {left:['KeyA'],right:['KeyD'],up:['KeyW'],down:['KeyS'],punch:['KeyJ'],kick:['KeyK'],guard:['KeyL'],special:['KeyU']},
    {left:['ArrowLeft'],right:['ArrowRight'],up:['ArrowUp'],down:['ArrowDown'],
     punch:['Digit7','Numpad1'],kick:['Digit8','Numpad2'],guard:['Digit9','Numpad3'],special:['Digit0','Numpad4']}
  ];
  let game=null,effects=null,previous=0,lag=0,dirty=true;
  function input(index){
    const out={};
    for(const [action,codes] of Object.entries(mapping[index])){
      out[action]=codes.some(code=>keys.has(code)||taps.has(code))||
        (!index&&(s.pressed.has(action)||touchTaps.has(action)));
    }
    return out;
  }
  function clear(){
    keys.clear();taps.clear();s.pressed.clear();touches.clear();touchTaps.clear();lag=0;
  }
  function resize(){
    const factor=Math.min(2,Math.max(1,canvas.getBoundingClientRect().width*devicePixelRatio/1280));
    canvas.width=Math.round(1280*factor);canvas.height=Math.round(720*factor);
    g.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
    dirty=true;
  }
  function change(overlay='',page=s.page){
    clear();s.overlay=overlay;s.page=page;s.hover='';dirty=true;
    install();
  }
  function start(){
    game=new Combat(cast[s.picks[0]].id,cast[s.picks[1]].id,s.cpu);
    effects=Battle.reset();change('','fight');SFX.play('start');
  }
  function back(){
    game=effects=null;s.side=0;change('','select');SFX.play('select');
  }
  function pause(){
    if(s.page!=='fight'||s.overlay==='over')return;
    change(s.overlay?'':'pause');SFX.play('pause');
  }
  function select(side,id){
    s.side=side;s.picks[side]=(id+4)%4;dirty=true;SFX.play('select');
    canvas.setAttribute('aria-label','角色选择，1P '+cast[s.picks[0]].name+'，'+
      (s.cpu?'电脑':'2P')+' '+cast[s.picks[1]].name);
  }
  function toggleSound(){
    s.sound=!s.sound;SFX.enable(s.sound);dirty=true;
    SFX.play('select');
  }
  function button(id,name,x,y,w,h,fn){
    const el=document.createElement('button');
    el.type='button';el.setAttribute('aria-label',name);el.dataset.id=id;
    Object.assign(el.style,{left:x/12.8+'%',top:y/7.2+'%',width:w/12.8+'%',height:h/7.2+'%'});
    el.onpointerenter=()=>{s.hover=id;dirty=true};
    el.onpointerleave=()=>{if(s.hover===id)s.hover='';dirty=true};
    el.onclick=()=>{el.blur();SFX.unlock();fn();dirty=true};
    controls.appendChild(el);return el;
  }
  function install(){
    controls.replaceChildren();
    if(s.overlay==='help'){
      button('close','关闭按键说明',948,116,61,61,()=>change());
      button('ok','知道了',522,532,236,60,()=>change());
    }else if(s.overlay==='pause'){
      button('resume','继续对战',487,279,306,55,pause);
      button('restart','重新对战',487,350,306,55,start);
      button('back','返回选角',487,421,306,55,back);
      button('sound','音效开关',540,497,200,50,toggleSound);
    }else if(s.overlay==='over'){
      button('restart','再战一场',397,456,232,64,start);
      button('back','返回选角',651,456,232,64,back);
    }else if(s.page==='select'){
      for(const [i,name] of ['人机对战','双人对战'].entries()){
        button('mode'+i,name,473+167*i,10,167,53,()=>{
          s.cpu=!i;s.side=0;install();select(0,s.picks[0]);
        });
      }
      button('help','按键说明',1055,8,141,58,()=>{SFX.play('select');change('help')});
      button('sound','音效开关',1208,8,67,58,toggleSound);
      for(let i=0;i<2;i++){
        const choose=()=>select(i,s.picks[i]),tag=i?s.cpu?'CPU':'2P':'1P';
        button('side'+i,'为 '+tag+' 选择角色',34+i*85,599,85,49,choose);
        button('tag'+i,'选择 '+tag,i?972:0,392,308,117,choose);
      }
      cast.forEach((c,i)=>button('pick'+i,c.name,249+166*i,533,161,129,()=>select(s.side,i)));
      button('start','开始对战',963,548,277,99,start);
    }else{
      canvas.setAttribute('aria-label','对战中，按 Esc 暂停');
      if(s.touch&&s.cpu){
        for(const [action,caption,x,y] of Battle.touchKeys){
          const el=button(action,caption,x-39,y-39,78,78,()=>{});
          el.onpointerdown=e=>{
            e.preventDefault();SFX.unlock();el.setPointerCapture(e.pointerId);
            touches.set(e.pointerId,action);s.pressed.add(action);touchTaps.add(action);
          };
          el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
            touches.delete(e.pointerId);
            if(![...touches.values()].includes(action))s.pressed.delete(action);
          };
        }
        button('pause','暂停',605,628,70,74,pause);
      }else button('pause','暂停',s.cpu?1047:600,657,s.cpu?158:80,63,pause);
    }
  }
  function keydown(e){
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const code=e.code;
    if(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(code))return;
    if(!['Tab','F5','F11','F12'].includes(code))e.preventDefault();
    if(e.repeat)return;
    SFX.unlock();
    const confirm=code==='Enter'||code==='Space'||code==='NumpadEnter';
    if(code==='KeyM'){toggleSound();return}
    if(s.overlay==='help'){
      if(confirm||code==='Escape'||code==='KeyH')change();
      return;
    }
    if(s.overlay==='over'){
      if(confirm||code==='KeyR')start();
      else if(code==='Escape')back();
      return;
    }
    if(s.page==='select'){
      if(confirm)start();
      else if(code==='KeyA'||code==='KeyD')select(0,s.picks[0]+(code==='KeyA'?-1:1));
      else if(code==='ArrowLeft'||code==='ArrowRight')select(1,s.picks[1]+(code==='ArrowLeft'?-1:1));
      else if(code==='KeyH')change('help');
      else if(code==='Digit1'||code==='Digit2'){
        s.cpu=code==='Digit1';install();select(0,s.picks[0]);
      }
      return;
    }
    if(code==='Escape'||code==='KeyP'){pause();return}
    if(s.overlay==='pause'){
      if(confirm)pause();
      else if(code==='KeyR')start();
      else if(code==='KeyB')back();
      return;
    }
    keys.add(code);taps.add(code);
  }
  function panel(x,y,w,h){
    g.fillStyle='#040818bc';g.fillRect(0,0,1280,720);
    g.save();g.translate(x,y);
    box(g,5,9,w,h,0,ink,ink,8);
    box(g,0,0,w,h,0,grad(g,0,0,0,h,'#242c47','#111424'),'#505574',2);
    g.save();g.clip(box(g,0,0,w,h,0));
    dots(g,0,0,w,95,7,'#53587270',(x,y)=>2.4*(1-y));
    poly(g,[0,0,170,0,145,6,0,6],gold);
    poly(g,[w,h,w-167,h,w-142,h-6,w,h-6],gold);
    g.restore();g.restore();
  }
  const heavy={slant:.14,out:5,bold:.7};
  function option(id,y,name,primary){
    const hover=s.hover===id;
    startButton(g,487,y-(hover?3:0),306,54,name,primary||hover,false);
  }
  function overlay(){
    if(s.overlay==='help'){
      panel(260,105,760,510);
      icon(g,'close',980,146,s.hover==='close'?gold:'white');
      label(g,'按键说明',640,160,37,gold,heavy);
      const rows=[
        ['移动','跳跃','下蹲','轻拳','重踢','防御','必杀'],
        ['A D','W','S','J','K','L','U'],
        ['← →','↑','↓','7','8','9','0']
      ];
      for(let i=0;i<3;i++){
        if(i){
          box(g,311,214+i*49,62,33,4,i===1?red:blue);
          label(g,i+'P',342,231+i*49,23,'white',{latin:true,slant:.13});
        }
        for(let j=0;j<7;j++){
          if(i)key(g,rows[i][j],439+j*85,231+i*49,52);
          else label(g,rows[i][j],439+j*85,231,18,'#e0e6ff');
        }
      }
      label(g,'2P 也可以用小键盘 1 / 2 / 3 / 4 出拳、踢腿、防御和放必杀。',640,382,16,'#bec5df',{weight:500});
      g.fillStyle='#404965';g.fillRect(320,406,640,1);
      label(g,'每回合 60 秒，先赢两回合获胜。按住防御可以挡住拳脚。',640,436,18);
      label(g,'必杀消耗 40 气。击中后试试轻拳 → 重踢 → 必杀。',640,470,18,gold);
      label(g,'Esc 暂停或继续     /     M 开关音效',640,504,16,'#bec5df');
      startButton(g,522,532,236,55,'知道了',true,false);
    }else if(s.overlay==='pause'){
      panel(411,151,458,418);
      label(g,'对战暂停',640,219,42,gold,heavy);
      option('resume',279,'继续对战',true);option('restart',350,'重新对战');option('back',421,'返回选角');
      icon(g,s.sound?'sound':'mute',581,520,gold,.86);
      label(g,s.sound?'音效开启':'音效关闭',657,520,18,s.hover==='sound'?gold:'white');
    }else if(s.overlay==='over'){
      panel(321,145,638,421);
      const win=game.winner,tag=win?(s.cpu?'CPU':'2P'):'1P';
      const who=(game.ids[0]===game.ids[1]?tag+' ':'')+byId[game.ids[win]].name;
      ball(g,640,205,36);
      label(g,who+' 获胜！',640,286,49,gold,heavy);
      label(g,'1P',495,376,43,red,{latin:true,slant:.13,out:5});
      label(g,game.wins.join('  :  '),640,375,68,'white',{latin:true,slant:.1,out:5});
      label(g,s.cpu?'CPU':'2P',786,376,43,blue,{latin:true,slant:.13,out:5});
      startButton(g,397,456-(s.hover==='restart'?4:0),232,61,'再战一场',true,false);
      startButton(g,651,456-(s.hover==='back'?4:0),232,61,'返回选角',s.hover==='back',false);
    }
  }
  function frame(ms){
    const elapsed=Math.max(0,Math.min(.1,(ms-previous)/1000));previous=ms;
    if(s.page==='fight'&&!s.overlay){
      lag+=elapsed;
      while(lag>=1/60){
        lag-=1/60;
        game.update(1/60,[input(0),input(1)]);
        Battle.advance(effects,game,1/60);
        taps.clear();touchTaps.clear();
        if(game.phase==='over'){
          SFX.play('victory');change('over');break;
        }
      }
    }
    if(dirty||!s.overlay){
      if(s.page==='select')Selection.render(g,s,ms/1000);
      else Battle.render(g,game,s,effects);
      if(s.overlay)overlay();
      dirty=false;
    }
    requestAnimationFrame(frame);
  }
  function blur(){
    clear();
    if(s.page==='fight'&&!s.overlay)change('pause');
  }
  Art.load().then(()=>{
    resize();install();
    window.addEventListener('keydown',keydown);
    window.addEventListener('keyup',e=>keys.delete(e.code));
    window.addEventListener('blur',blur);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
    window.addEventListener('resize',resize);
    controls.addEventListener('contextmenu',e=>e.preventDefault());
    loading.remove();requestAnimationFrame(frame);
  }).catch(e=>{loading.textContent='无法加载游戏，'+e.message;console.error(e)});
})();
