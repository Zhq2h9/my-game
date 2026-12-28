// 训练和实战共享战斗判定。示范只发送按键，通过真实命中推进下方的提示。
(() => {
  'use strict';
  const guides=[
    {name:'空中追击',keys:'IWJJK',frames:[0,15,24,39,54]},
    {name:'地面连招',keys:'JJKJKU',frames:[0,15,30,45,60,75]},
    {name:'进阶浮空',keys:'JJIWJJK',frames:[0,15,30,45,54,69,84]}
  ];
  const dummies=['站立','受击后防御','全程防御','定时出拳','2P 操作'];
  const actions={J:'punch',K:'kick',I:'launcher',W:'up',U:'special'};
  const tips={
    I:'按 I 挑空对手',W:'按 W 跳起追击',J:'按 J 出拳',K:'按 K 重踢',U:'按 U 释放必杀'
  };
  class TrainingSession {
    constructor(first,second){
      this.ids=[first,second];
      this.guideIndex=this.dummy=this.best=0;
      this.command('reset');
    }
    get guide(){return guides[this.guideIndex]}
    get buttons(){
      return [
        {id:'guide',key:'G',text:this.guide.name,x:0,w:199},
        {id:'dummy',key:'T',text:'陪练 · '+dummies[this.playing?0:this.dummy],x:640,w:222},
        {id:'demo',key:'V',text:this.playing?'停止示范':'看示范',x:862,w:164},
        {id:'reset',key:'R',text:'复位',x:1026,w:124}
      ];
    }
    command(id){
      if(id==='guide')this.guideIndex=(this.guideIndex+1)%guides.length;
      if(id==='dummy')this.dummy=(this.dummy+1)%dummies.length;
      this.playing=id==='demo'&&!this.playing;
      this.game=new Combat(...this.ids,false,true);
      this.game.fighters[0].x=580;
      this.game.fighters[1].x=700;
      this.frame=this.step=this.trail=this.blockTime=this.damage=this.total=0;
      this.message='';
    }
    opponent(input){
      if(this.playing)return {};
      switch(this.dummy){
        case 1:return {guard:this.blockTime>0};
        case 2:return {guard:true};
        case 3:return {punch:this.frame%96===64};
        case 4:return input;
        default:return {};
      }
    }
    get tip(){
      const f=this.game.fighters;
      if(this.message)return this.message;
      const next=this.guide.keys[this.step];
      if(!this.step&&Math.abs(f[0].x-f[1].x)>148)return '靠近对手，或按 R 复位';
      if(next==='K'&&f[0].chasing)return '按 K 将对手击落';
      return (!this.step?'近身':'')+tips[next];
    }
    feedback(message,ticks){
      this.message=message;this.trail=ticks;
    }
    update(dt,inputs){
      const {keys,frames}=this.guide;
      let player=inputs[0];
      if(this.playing){
        const index=frames.indexOf(this.frame-24);
        player=index<0?{}:{[actions[keys[index]]]:true};
      }
      this.game.update(dt,[player,this.opponent(inputs[1])]);
      this.frame++;
      if(this.blockTime>0)this.blockTime--;
      if(this.trail&&!--this.trail){
        this.message='';this.step=0;
      }
      for(const e of this.game.events){
        if(e.player!==0)continue;
        const hit=e.type==='hit';
        if(e.type==='block'){
          this.step=0;
          this.damage=e.damage;this.total=0;
          this.feedback(e.damage?'格挡削血 '+e.damage:'被防住了，按 T 可切换陪练',65);
        }
        if(hit){
          this.damage=e.damage;
          this.total=e.combo===1?e.damage:this.total+e.damage;
          if(!this.playing)this.best=Math.max(this.best,e.combo);
          this.blockTime=54;
        }
        if(!hit&&e.type!=='chase')continue;
        if(hit&&e.combo===1)this.step=0;
        if(this.step===keys.length)continue; // 多段必杀的后续命中
        const move=hit?e.move:'up';
        if(actions[keys[this.step]]===move){
          this.step++;
          if(this.step===keys.length)this.feedback(this.playing?'示范完成，马上轮到你':'连招完成！按 R 再来一次',105);
          else this.feedback('',45);
        }else{
          this.step=0;
          this.feedback('招式不同，按 R 复位重试',55);
        }
      }
      if(this.step>0&&this.step<keys.length&&!this.game.fighters[0].series.length){
        this.step=0;
        this.feedback('连招中断，按 R 复位重试',55);
      }
      if(this.playing&&this.frame>frames[frames.length-1]+104)this.command('reset');
    }
  }

  function render(g,s,b){
    const touchNames={J:'拳',K:'踢',U:'必',W:'↑',I:'挑',R:'复位',T:'陪练'};
    const {box,poly,grad,label,gold,ink}=Art;
    const t=s.practice;
    // 陪练反击时让出右上角，避免遮挡对方的连击数。
    const f=t.game.fighters[1];
    if(f.combo<2&&!f.chaseWindow&&!b.events.some(e=>e.player===1&&e.type==='special')){
      box(g,861,113,386,54,7,'#0d1229db','#a5c8ee73',1.5);
      const values=[t.damage,t.total,t.best];
      ['单次伤害','连招伤害','最高连击'].forEach((name,i)=>{
        const x=907+126*i;
        if(i)box(g,x-50,126,1.5,28,3,'#8190ab80');
        label(g,name,x,140,15,'#e2ebfb');
        label(g,String(values[i]),x+58,140,27,i===2?gold:'white',{latin:true,slant:.09});
      });
    }
    g.fillStyle='#0c1020f7';g.fillRect(0,641,1280,79);
    g.fillStyle='#6b87ba';g.fillRect(0,641,1280,2);
    const opts={slant:.12,bold:.36};
    const controls=t.buttons.concat({id:'pause',key:'Esc',text:'暂停',x:1150,w:130});
    for(const {id,key,text,x,w} of controls){
      const primary=id==='guide',active=id==='demo'&&t.playing,hover=s.hover===id;
      const fill=primary?grad(g,0,644,0,718,'#ffef72','#ffb914'):active?'#af2b20':hover?'#405074':'#202940';
      box(g,x+(primary?-10:8),primary?643:654,w+(primary?9:-16),primary?77:52,primary?10:5,fill);
      const kx=x+(key==='Esc'?40:primary?41:34);
      if(primary)box(g,kx-18,666,36,30,2,ink);
      Selection.key(g,key,kx,681,key==='Esc'?43:29);
      label(g,text,x+w*.5+(primary?22:20),681,primary?24:18,primary?ink:(active||hover?gold:'white'),opts);
    }
    const keys=t.guide.keys;
    for(let i=0;i<keys.length;i++){
      const x=418+(i-(keys.length-1)*.5)*55,passed=i<t.step,next=i===t.step;
      const shade=passed?'#5ae1c1':next?gold:'#303d5b';
      box(g,x-18,652,36,30,3,shade);
      label(g,s.pad?touchNames[keys[i]]:keys[i],x,667,s.pad?18:21,next||passed?ink:'white',{latin:!s.pad,slant:.06});
      if(i<keys.length-1)poly(g,[x+24,663,x+31,667,x+24,671],passed?'#5ae1c1':'#778599');
    }
    const done=keys.length===t.step;
    const tip=s.pad?t.tip.replace('R 复位','复位').replace(/[A-Z]/g,c=>touchNames[c]||c):t.tip;
    label(g,(t.playing&&!done?'慢放示范 · ':'')+tip,418,702,16,done?'#5ae1c1':t.message?gold:'#eaf2ff');
  }
  TrainingSession.render=render;
  window.TrainingSession=TrainingSession;
})();
