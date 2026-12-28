// 选角画面。高密度的网点、速度线、立绘与墨迹在换人时重绘。
const Selection = (() => {
  const {ink,gold,red,blue,cast,paint,poly,box,path,circle,grad,label,rand,dots,star,ball,portrait,brush}=Art;
  let layer,cacheKey='';
  const thick={slant:.17,bold:1};
  function logo(g,x,y,scale){
    g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(-.038);
    poly(g,[-12,12,60,-18,197,-12,219,-27,207,-5,239,-9,185,14,218,19,57,25,5,27],'#f13712',ink,4);
    ball(g,24,-1,27);
    ['龙','珠','激','斗'].forEach((t,i)=>{
      g.save();g.translate(68+i*40,-1);g.transform(1,0,-.22,1,0,0);g.scale(1.04,1);
      const opt={bold:1.5};
      label(g,t,0,3,42,'#e63605',{...opt,out:7});
      label(g,t,0,0,42,grad(g,0,-16,0,16,...(i<2?['#fff779','#ffcb00','#ff8700']:['white','#ffffff','#c4d7fa'])),{...opt,out:5});
      g.restore();
    });
    g.restore();
  }
  function icon(g,v,x,y,col='#fff',s=1){
    g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';g.lineCap='round';
    const d=(a,w=2.4)=>path(g,a,null,col,w);
    if(v==='cpu'){
      path(g,'M-14 5 L-11 -5 Q-10 -10 -4 -8 Q0 -6 4 -8 Q10 -10 11 -5 L14 5 Q14 12 9 9 L5 5 L-5 5 L-9 9 Q-15 12 -14 5',col);
      const bg=col===ink?gold:ink;
      path(g,'M-10 -1h7 M-6.5 -4.5v7',null,bg,2);
      circle(g,4,0,1.5,bg);circle(g,8,-3,1.5,bg);
    }else if(v==='local'){
      for(const i of [-1,1]){
        circle(g,i*6.2,-5,4.4,col);g.save();g.scale(i,1);
        path(g,'M1 8 V5 Q1 0 6.5 0 Q13 0 13 6 V8Z',col);g.restore();
      }
    }else if(v==='training'){
      circle(g,0,0,11,null,col,2.6);
      circle(g,0,0,5.5,null,col,2);
      circle(g,0,0,1.8,col);
      d('M0 -14v5 M0 9v5 M-14 0h5 M9 0h5',2);
    }else if(v==='sound'||v==='mute'){
      path(g,'M-12 -4 H-7 L0 -10 V10 L-7 4 H-12Z',col);
      d(v==='sound'?'M4 -5 Q9 0 4 5 M8 -9 Q17 0 8 9':'M5 -4 L13 4 M5 4 L13 -4');
    }else if(v==='keyboard'){
      d('M-14 -8H14V8H-14Z',2);d('M-6 4H6',1.8);
      for(let i=-10;i<11;i+=5){d('M'+i+' -4h.5 M'+i+' 0h.5',1.65)}
    }else if(v==='pause'){d('M-5 -8v16 M5 -8v16',5)}
    else if(v==='close')d('M-8 -8L8 8 M8 -8L-8 8',3);
    else if(v==='arrow')path(g,'M-7 -11H0L9 0L0 11H-7L1 0Z',col);
    g.restore();
  }
  const modes=['人机对战','双人对战','训练模式'],modeX=397,modeWidth=162;
  const secondTag=s=>s.training?'陪练':s.cpu?'CPU':'2P';
  function tagText(g,s,i,x,y,size){
    const cn=i&&s.training;
    label(g,i?secondTag(s):'1P',x,y,cn?size*.74:size,'white',{latin:!cn,slant:.12});
  }
  function header(g,s){
    g.fillStyle='#0c0e19';g.fillRect(0,0,1280,75);
    poly(g,[0,0,343,0,274,73,0,73],'#171928');
    dots(g,0,0,360,74,6,'#393c51',(x,y)=>1.9*(1-x));
    poly(g,[288,75,355,0,366,0,299,75,307,75,375,0,380,0,314,75],'#262839');
    logo(g,30,41,.98);
    for(const [i,title] of modes.entries()){
      const a=s.mode===i,x=modeX+i*modeWidth,c=a?ink:s.hover==='mode'+i?'white':'#d2d5e4';
      box(g,x,14,modeWidth,46,6,a?grad(g,0,14,0,60,'#ffe751','#ffc306'):'#1f2233',ink,2);
      if(a)box(g,x+5,16,modeWidth-4,2,0,'#fff18d');
      icon(g,['cpu','local','training'][i],x+35,37,c,.88);
      label(g,title,x+97,37,20,c,{slant:.1,bold:.35});
    }
    const h=s.hover==='help'?gold:'#f5f5fa';
    icon(g,'keyboard',1084,37,h,.98);label(g,'按键说明',1145,37,18,h);
    g.fillStyle='#454658';g.fillRect(1204,24,1,26);
    icon(g,s.sound?'sound':'mute',1240,37,s.hover==='sound'?gold:'white');
    g.fillStyle=ink;g.fillRect(0,72,1280,6);
    g.fillStyle='#fff';g.fillRect(0,76,1280,2);
  }
  function burst(g,side){
    const r=rand(38264+side),x=365,y=338;
    const cols=side?['#d9ffff','#5cecff','#1489ff','#164bc4','#18166b']:['#fff7a1','#ffd133','#ff8015','#ed3010','#8e1027'];
    const a=g.createRadialGradient(x,y,30,x,y,490);
    cols.forEach((c,i)=>a.addColorStop(i/4,c));g.fillStyle=a;g.fillRect(0,65,750,465);
    for(let i=0;i<122;i++){
      const t=r()*Math.PI*2,d=r()*190,v=.002+r()**3*.17;
      poly(g,[x+Math.cos(t)*d,y+Math.sin(t)*d,
        x+Math.cos(t-v)*600,y+Math.sin(t-v)*600,
        x+Math.cos(t)*600,y+Math.sin(t)*600],
        [side?'#0b308833':'#c90b163b','#ffffff18','#fff8b32d',side?'#0040ef33':'#ff130022'][i%4]);
    }
    dots(g,-8,72,746,454,7,side?'#0c136363':'#a00b1166',
      (i,j)=>Math.max(0,.45-i+j*.25, i*.8-j*.46-.19, .65-j-i*.35)*5);
    for(let i=0;i<215;i++){
      const t=r()*Math.PI*2,d=154+r()*197,v=.002+r()**4*.041;
      const len=300+r()*400;
      poly(g,[x+Math.cos(t)*d,y+Math.sin(t)*d,x+Math.cos(t-v)*len,y+Math.sin(t-v)*len,
        x+Math.cos(t)*len,y+Math.sin(t)*len],['#fff8d961','#ffffffaf',side?'#bbeffe91':'#ffce2dbe','#fffddd44'][i%4]);
    }
    for(let i=0;i<65;i++){
      let tx=r()*720,ty=75+r()*433,k=1+r()**2*5;
      poly(g,[tx-k,ty+k*2,tx+k,ty-k,tx+k*2,ty-k*4,tx-k,ty-k],i%2?'#ffffffbd':cols[1]);
    }
  }
  function vs(g){
    g.save();g.translate(640,290);g.rotate(-.10);g.lineJoin='round';
    const rr=rand(1337);
    for(let i=0;i<110;i++){
      let a=rr()*Math.PI*2,d=rr()*70+57;
      let x=Math.cos(a)*d,y=Math.sin(a)*d*.8;
      circle(g,x,y,.7+rr()**3*3.9,ink);
    }
    g.save();g.rotate(-.2);
    brush(g,-85,-48,187,101,ink);g.scale(-1,-1);brush(g,-80,-53,183,102,ink,17);
    g.restore();
    const letters=[
      'M-93 -61 L-51 -54 L-57 -50 L-44 7 L0 -71 L28 -74 L18 -61 L40 -76 L-31 45 L-34 42 L-54 70 L-77 -33 L-76 -15 Z',
      'M99 -49 L86 -29 L88 -37 Q62 -40 36 -16 L74 0 Q94 11 71 30 Q46 51 -16 64 L2 51 L-24 59 L0 34 L-5 41 Q31 28 42 17 L8 2 Q-11 -8 17 -35 Q63 -76 108 -63 Z'
    ].map(d=>new Path2D(d));
    const fill=grad(g,0,-55,0,52,'#ffffa8','#ffe322','#ffb709','#ff5500');
    for(const p of letters){g.save();g.translate(2,6);paint(g,p,ink,ink,15);g.restore();paint(g,p,ink,ink,13)}
    for(const p of letters)paint(g,p,fill,'#fffae2',5);
    for(const p of letters)paint(g,p,fill);
    poly(g,[-83,-55,-69,-48,-58,14],'#fff9bb');
    poly(g,[14,-60,-10,-25,7,-56],'#fff9bb');
    g.restore();
  }
  function versus(g,s){
    g.save();g.beginPath();g.rect(0,75,1280,463);g.clip();
    const divider=[712,65,648,193,673,186,614,291,659,271,595,408,622,390,549,537];
    for(let side=0;side<2;side++){
      let c=cast[s.picks[side]];
      g.save();g.clip(poly(g,[side*1280,65,...divider,side*1280,540]));
      if(side){g.translate(1280,0);g.scale(-1,1)}
      burst(g,side);
      portrait(g,c,side?317:311,c.id==='bulma'?253:c.id==='roshi'?253:284,c.zoom,...c.center);
      // 前景的几笔飞白
      const rr=rand(424+side);
      for(let i=0;i<21;i++){
        let dx=rr()*170,dy=rr()*390+75;
        poly(g,[0,dy,dx,dy+(313-dy)*dx/380,0,dy+rr()*6],i%3===0?'#fff':'#fff8d886');
      }
      g.restore();
    }
    const bolt=new Path2D();bolt.moveTo(divider[0],divider[1]);
    for(let i=2;i<divider.length;i+=2)bolt.lineTo(divider[i],divider[i+1]);
    g.lineJoin='miter';g.miterLimit=6;
    paint(g,bolt,null,ink,25);paint(g,bolt,null,'#fff',11);
    paint(g,bolt,null,'#ffea52',4);
    vs(g);
    for(let i=0;i<2;i++)nameplate(g,s,i);
    g.restore();
  }
  function nameplate(g,s,i){
    const char=cast[s.picks[i]],c=i?blue:red,w=char.name.length*57;
    g.save();
    if(i){g.translate(1280,0);g.scale(-1,1)}
    g.translate(0,438);g.rotate(-.049);
    brush(g,-10,13,w+197,76,ink);
    brush(g,-15,53,w+137,17,i?'#0f7ce8':'#ef2a12',92);
    box(g,37,-16,71,41,5,c,ink,6);
    box(g,37,-16,71,41,5,null,'#fff',2);
    if(i)g.scale(-1,1);
    let sign=i?-1:1;
    tagText(g,s,i,sign*73,5,31);
    let cx=sign*(123+w*.5);
    label(g,char.name,cx,9,56,ink,{slant:.18,bold:2,out:10});
    label(g,char.name,cx,3,56,'#fff',{slant:.18,bold:2,out:8});
    g.restore();
    g.save();g.translate(i?1230:50,477);g.rotate(i?.049:-.049);
    label(g,char.type,i?-27:27,0,17,gold,{slant:.13});
    label(g,'/',i?-71:71,0,19,'#aaaabd',{slant:.14});
    label(g,char.move,i?-88:88,0,17,'white',{slant:.13,align:i?'right':'left'});
    g.restore();
  }
  function lower(g){
    const r=rand(663);
    g.fillStyle='#0d101e';g.fillRect(0,519,1280,201);
    poly(g,[0,521,441,521,243,720,0,720],'#171a2a');
    poly(g,[1280,521,1147,521,944,720,1280,720],'#1d2032');
    dots(g,0,525,1280,200,7,'#4c537144',(x,y)=>3.2*Math.abs(x*2-1));
    for(let i=0;i<3;i++){
      const x=1080+i*21;
      poly(g,[x,720,x+202,519,x+211,519,x+9,720],'#52577340');
    }
    for(let i=0;i<130;i++){
      let x=r()*1390,y=515+r()*9;
      poly(g,[x-165,y+r()*6,x+100,y-9*r(),x+55,y+6],'#0c0d17');
    }
    g.fillStyle='#090b14';g.fillRect(0,676,1280,44);
    g.fillStyle='#232739';g.fillRect(0,676,1280,1);
    label(g,'选择角色',126,569,30,'white',{...thick});
    for(let i=0;i<3;i++)box(g,38+i*8,557,5,24,4,[gold,'#f7960d','#f25209'][i]);
  }
  function card(g,s,i){
    const c=cast[i],x=255+i*166,y=s.hover==='pick'+i?539:546;
    let p=s.picks[0]===i,b=s.picks[1]===i;
    g.save();g.translate(x,y);
    let outline=p?red:b?blue:s.hover==='pick'+i?gold:'#777e94';
    box(g,0,5,149,110,10,ink,ink,7);
    box(g,0,0,149,110,10,ink,ink,9);
    box(g,0,0,149,110,10,ink,outline,p||b?6:3);
    if(p&&b)poly(g,[85,-3,163,-3,142,113,65,113],blue);
    g.save();g.clip(box(g,2,2,145,106,10,grad(g,90,107,45,0,c.light,c.color)));
    dots(g,-10,0,177,110,5,'#0e071e46',(x,y)=>1.9*Math.abs(x*2-1));
    for(let t=0;t<14;t++){
      const a=t*.45;
      poly(g,[78,54,75+130*Math.sin(a),45+130*Math.cos(a),75+130*Math.sin(a+.16),45+130*Math.cos(a+.16)],'#fff2');
    }
    portrait(g,c,72,53,c.card[2],c.card[0],c.card[1],false,false);
    g.fillStyle=grad(g,0,56,0,110,'#0c0c1600','#0c0c1688','#0c0c16fa');g.fillRect(-10,56,170,56);
    label(g,c.name,71,92,21,'white',{slant:.16,out:3,bold:.35});
    g.restore();
    for(let j=0;j<2;j++){
      if(s.picks[j]!==i)continue;
      const pos=j?111:6;
      box(g,pos,-11,49,24,3,j?blue:red,ink,2);
      tagText(g,s,j,pos+25,1,19);
    }
    g.restore();
  }
  function key(g,t,x,y,w=30){
    g.save();g.beginPath();g.roundRect(x-w/2,y-11,w,22,4);g.fillStyle='#202436';g.fill();
    g.lineWidth=1;g.strokeStyle='#606479';g.stroke();
    label(g,t,x,y,14,'#f3f4ff',{weight:700});g.restore();
  }
  function startButton(g,x,y,w,h,txt,active=true,arrows=true){
    g.save();g.translate(x,y);
    box(g,0,4,w,h,8,active?'#d26501':'#33374c',ink,8);
    box(g,0,0,w,h,8,active?grad(g,0,0,0,h,'#ffe746','#ffc300'):'#30364d',ink,3);
    if(active){
      box(g,9,2,w-3,3,0,'#fff598');
      poly(g,[-5,h-2,33,h-2,79,6,56,6],'#fff17a75');
      poly(g,[48,h-2,57,h-2,103,6,94,6],'#fff17a75');
    }
    const c=active?ink:'white';
    label(g,txt,w/2-(arrows?17:0),h/2,arrows?32:24,c,{slant:.15,bold:.75});
    if(arrows){
      icon(g,'arrow',w-46,h/2,c,1.15);icon(g,'arrow',w-31,h/2,c,1.15);
    }
    g.restore();
  }
  function paintScreen(g,s){
    header(g,s);versus(g,s);lower(g);
    for(let i=0;i<2;i++){
      const x=38+i*85,a=s.side===i,c=i?blue:red;
      box(g,x,603,80,40,6,a?c:'#252939',a?'#fff':s.hover==='side'+i?c:'#52586a',a?2:1.5);
      label(g,i?secondTag(s):'1P',x+40,624,i&&s.training?18:24,a?'white':'#bcc2d2',{slant:.12,latin:!(i&&s.training)});
    }
    cast.forEach((_,i)=>card(g,s,i));
    g.save();g.translate(0,s.hover==='start'?-4:0);
    startButton(g,974,563,254,71,s.training?'开始训练':'开始对战');g.restore();
    key(g,'A',344,698);key(g,'D',379,698);label(g,'选择 1P',435,698,15,'#c2c7d7');
    key(g,'←',549,698);key(g,'→',584,698);label(g,'选择 '+secondTag(s),649,698,15,'#c2c7d7');
    key(g,'Enter',804,698,64);label(g,s.training?'开始训练':'开始对战',879,698,15,'#c2c7d7');
  }
  function render(g,s,t){
    const k=[...s.picks,s.side,s.mode,s.hover,s.sound,g.canvas.width].join('/');
    if(k!==cacheKey){
      if(!layer)layer=document.createElement('canvas');
      layer.width=g.canvas.width;layer.height=g.canvas.height;
      const bg=layer.getContext('2d');bg.scale(layer.width/1280,layer.height/720);
      paintScreen(bg,s);cacheKey=k;
    }
    g.drawImage(layer,0,0,1280,720);
    const drift=(t*.2)%1;
    if(drift<.25){
      g.save();g.translate(974,563-(s.hover==='start'?4:0));g.clip(box(g,2,2,250,67,8));
      box(g,-26+drift*1230,0,27,72,28,'#fff8b055');g.restore();
    }
  }
  return {render,logo,icon,key,startButton,modes,modeX,modeWidth,secondTag};
})();
