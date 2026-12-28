(() => {
  'use strict';
  const {cast,byId,ink,red,blue,gold,box,poly,grad,label,dots,ball}=Art;
  const {startButton,key,icon}=Selection;
  const canvas=document.getElementById('screen'),g=canvas.getContext('2d',{alpha:false});
  const controls=document.getElementById('controls'),loading=document.getElementById('loading');
  const s={page:'select',overlay:'',picks:[0,1],side:0,mode:0,practice:null,
           get training(){return this.mode===2},get cpu(){return this.mode===0},
           get pad(){return this.touch&&this.mode!==1},sound:true,hover:'',
           touch:matchMedia('(pointer:coarse)').matches,pressed:new Set()};
  const keys=new Set(), taps=new Set(),touches=new Map(),touchTaps=new Set();
  const mapping=[
    {left:['KeyA'],right:['KeyD'],up:['KeyW'],down:['KeyS'],punch:['KeyJ'],kick:['KeyK'],guard:['KeyL'],special:['KeyU'],launcher:['KeyI']},
    {left:['ArrowLeft'],right:['ArrowRight'],up:['ArrowUp'],down:['ArrowDown'],
     punch:['Digit7','Numpad1'],kick:['Digit8','Numpad2'],guard:['Digit9','Numpad3'],special:['Digit0','Numpad4'],launcher:['Digit6','Numpad5']}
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
    const ids=s.picks.map(i=>cast[i].id);
    s.practice=s.training?new TrainingSession(...ids):null;
    game=s.practice?s.practice.game:new Combat(...ids,s.cpu);
    effects=Battle.reset();change('','fight');SFX.play('start');
  }
  function back(){
    game=effects=s.practice=null;s.side=0;change('','select');SFX.play('select');
  }
  function pause(){
    if(s.page!=='fight'||s.overlay==='over')return;
    change(s.overlay?'':'pause');SFX.play('pause');
  }
  function setMode(index){
    s.mode=index;install();select(0,s.picks[0]);
  }
  function closeHelp(){
    change(s.page==='fight'?'pause':'');
  }
  function practiceAction(action){
    s.practice.command(action);
    game=s.practice.game;
    effects=Battle.reset();clear();dirty=true;
    syncPracticeButtons();
    SFX.play('select');
  }
  function syncPracticeButtons(){
    for(const b of s.practice.buttons){
      const el=controls.querySelector('[data-id="'+b.id+'"]');
      if(el)el.setAttribute('aria-label',b.text);
    }
  }
  function select(side,id){
    s.side=side;s.picks[side]=(id+4)%4;dirty=true;SFX.play('select');
    canvas.setAttribute('aria-label','角色选择，1P '+cast[s.picks[0]].name+'，'+
      Selection.secondTag(s)+' '+cast[s.picks[1]].name);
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
      button('close','关闭按键说明',1018,48,61,61,closeHelp);
      button('ok','知道了',522,608,236,60,closeHelp);
    }else if(s.overlay==='pause'){
      button('resume',s.training?'继续训练':'继续对战',487,279,306,55,pause);
      button('restart',s.training?'重置训练':'重新对战',487,350,306,55,()=>{if(!s.training)return start();practiceAction('reset');change()});
      button('back','返回选角',487,421,306,55,back);
      button('sound','音效开关',479,497,156,50,toggleSound);
      button('help','按键说明',645,497,156,50,()=>change('help'));
    }else if(s.overlay==='over'){
      button('restart','再战一场',397,456,232,64,start);
      button('back','返回选角',651,456,232,64,back);
    }else if(s.page==='select'){
      for(const [i,name] of Selection.modes.entries()){
        button('mode'+i,name,Selection.modeX+i*Selection.modeWidth,10,Selection.modeWidth,53,()=>setMode(i));
      }
      button('help','按键说明',1055,8,141,58,()=>{SFX.play('select');change('help')});
      button('sound','音效开关',1208,8,67,58,toggleSound);
      for(let i=0;i<2;i++){
        const choose=()=>select(i,s.picks[i]),tag=i?Selection.secondTag(s):'1P';
        button('side'+i,'为 '+tag+' 选择角色',34+i*85,599,85,49,choose);
        button('tag'+i,'选择 '+tag,i?972:0,392,308,117,choose);
      }
      cast.forEach((c,i)=>button('pick'+i,c.name,249+166*i,533,161,129,()=>select(s.side,i)));
      button('start',s.training?'开始训练':'开始对战',963,548,277,99,start);
    }else{
      canvas.setAttribute('aria-label',(s.training?'训练模式':'对战中')+'，按 Esc 暂停，H 查看按键');
      if(s.training){
        for(const {id,text,x,w} of s.practice.buttons){
          button(id,text,x,641,w,79,()=>practiceAction(id));
        }
        button('pause','暂停训练',1150,641,130,79,pause);
      }
      if(s.pad){
        for(const [action,caption,x,y] of Battle.touchKeys(s)){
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
      }
      if(!s.training){
        const edge=s.cpu&&!s.pad;
        button('pause','暂停',edge?1047:600,s.pad?626:657,edge?158:80,s.pad?78:63,pause);
      }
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
      if(confirm||code==='Escape'||code==='KeyH')closeHelp();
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
      else if(/^Digit[123]$/.test(code))setMode(+code[5]-1);
      return;
    }
    if(code==='KeyH'){change('help');return}
    if(code==='Escape'||code==='KeyP'){pause();return}
    if(s.overlay==='pause'){
      if(confirm)pause();
      else if(code==='KeyR')controls.querySelector('[data-id=restart]').click();
      else if(code==='KeyB')back();
      return;
    }
    if(s.training){
      const command=s.practice.buttons.find(b=>'Key'+b.key===code);
      if(command){practiceAction(command.id);return}
      if(s.practice.playing)return;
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
      panel(185,39,910,642);
      icon(g,'close',1049,79,s.hover==='close'?gold:'white');
      label(g,'按键说明',640,88,37,gold,heavy);
      const rows=[
        ['移动','跳跃','下蹲','轻拳','重踢','防御','必杀','挑空'],
        ['A D','W','S','J','K','L','U','I'],
        ['← →','↑','↓','7','8','9','0','6']
      ];
      for(let i=0;i<3;i++){
        const y=147+i*45;
        if(i){
          box(g,237,y-16,62,33,4,i===1?red:blue);
          label(g,i+'P',268,y,23,'white',{latin:true,slant:.13});
        }
        for(let j=0;j<8;j++){
          const x=361+j*94;
          if(i)key(g,rows[i][j],x,y,52);
          else label(g,rows[i][j],x,y,18,'#e0e6ff');
        }
      }
      label(g,'2P 的拳、踢、防御、必杀、挑空也可以用小键盘 1 / 2 / 3 / 4 / 5。',640,282,16,'#c5cde7',{weight:500});
      g.fillStyle='#424d69';g.fillRect(240,308,800,1);
      const tips=[
        ['移动技巧','快速按两次同一方向可冲刺，空中每次跳跃可冲刺一次。'],
        ['闪避','地面按住方向再按防御，短暂无敌。等闪避条充满再用。'],
        ['地面连招','J → J → K → J → K → U     最后一招消耗 40 气。'],
        ['空中追击','I 挑空 → W 跟跳 → J → J → K 击落。'],
        ['训练模式','G 换连招    T 换陪练行为    V 示范或停止    R 复位']
      ];
      for(const [i,[title,text]] of tips.entries()){
        const y=344+i*44;
        box(g,246,y-15,112,30,5,'#394362');
        label(g,title,302,y,18,gold,{slant:.12});
        label(g,text,395,y,19,i===3?'#ffe589':'#f5f7ff',{align:'left'});
      }
      label(g,'每回合 60 秒，先赢两回合获胜     /     Esc 暂停     /     H 按键说明     /     M 音效',640,565,16,'#c5cde7');
      startButton(g,522,608,236,55,'知道了',true,false);
    }else if(s.overlay==='pause'){
      panel(411,151,458,418);
      label(g,s.training?'训练暂停':'对战暂停',640,219,42,gold,heavy);
      option('resume',279,s.training?'继续训练':'继续对战',true);option('restart',350,s.training?'重置训练':'重新对战');option('back',421,'返回选角');
      icon(g,s.sound?'sound':'mute',506,520,gold,.86);
      label(g,s.sound?'音效开启':'音效关闭',576,520,18,s.hover==='sound'?gold:'white');
      icon(g,'keyboard',672,520,gold,.86);
      label(g,'按键说明',742,520,18,s.hover==='help'?gold:'white');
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
      lag+=elapsed*(s.practice?.playing ? .58 : 1);
      while(lag>=1/60){
        lag-=1/60;
        const inputs=[input(0),input(1)];
        if(s.practice){
          const playing=s.practice.playing;
          s.practice.update(1/60,inputs);
          if(playing&&!s.practice.playing){
            game=s.practice.game;effects=Battle.reset();clear();syncPracticeButtons();
          }
        }else game.update(1/60,inputs);
        Battle.advance(effects,game,1/60);
        taps.clear();touchTaps.clear();
        if(game.phase==='over'){
          SFX.play('victory');change('over');break;
        }
      }
    }
    if(dirty||!s.overlay){
      if(s.page==='select')Selection.render(g,s,ms/1000);
      else Battle.render(g,game,s,effects,s.overlay?1:lag*60);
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
