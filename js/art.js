// 统一使用 1280 × 720 的逻辑坐标。保留原图，用轮廓裁剪选角特写。
const Art = (() => {
  'use strict';
  const ink='#0a0b16', gold='#ffd126', red='#ff3531', blue='#1198ff';
  const cast = [
    {id:'goku',name:'孙悟空',type:'均衡型',move:'龟派气功',color:'#fb5819',light:'#ffc433',
     center:[222,155], zoom:1.74, card:[220,179,.92],
     mask:`M41 346 Q43 334 73 313 Q85 293 98 282 Q99 261 149 244 L172 228 L185 231 L195 210
       L190 204 L116 204 L177 173 Q111 158 78 174 Q130 114 163 117 Q125 95 76 93 Q106 90 154 98
       Q142 80 108 67 Q155 68 198 96 L154 33 Q186 49 207 77 L198 22 L217 79 L212 52
       Q227 62 234 89 L234 64 L238 98 Q252 103 263 122 Q294 102 339 104 Q295 105 273 123
       L362 124 L282 144 Q334 145 365 165 L272 184 L326 199 L253 205 L244 213 L246 235
       Q295 238 315 271 L317 287 L328 300 L326 307 Q368 351 339 383 L312 400 L307 412 L284 421
       L314 480 L350 666 L96 666 L148 434 L132 425 L112 409 L104 407 Q45 378 41 346Z`},
    {id:'krillin',name:'克林',type:'速度型',move:'气圆斩',color:'#0e73e6',light:'#63e3ff',
     center:[364,233], zoom:1.02, card:[376,268,.41], flip:true,
     mask:`M107 276 Q107 231 150 151 L167 132 Q163 119 184 103 Q183 80 210 70 Q205 43 243 41
       Q247 11 272 23 Q287 27 289 61 L303 93 Q383 59 453 100 Q515 139 511 213 Q509 267 476 290
       Q496 300 469 323 Q448 349 406 347 L388 364 Q429 378 457 410 L454 422 L478 441 L495 420
       Q496 381 513 384 L542 392 Q552 365 575 375 Q599 379 594 402 L575 417 Q593 429 575 449
       Q584 487 565 504 Q538 574 489 567 Q434 558 386 508 L363 542 L339 579 L412 578 L497 633
       L31 656 L55 562 L117 494 L111 483 L126 462 L148 349 Q111 314 107 276Z`},
    {id:'bulma',name:'布尔玛',type:'远程型',move:'胶囊连射',color:'#067b77',light:'#30fddf',
     center:[151,123], zoom:1.83, card:[147,140,.895], flip:true,
     mask:`M32 312 L44 284 L44 277 L75 241 L87 219 L115 207 L131 184 L136 184 L135 181
       Q101 172 94 141 Q76 106 92 72 Q109 31 158 34 Q195 32 206 80 Q212 104 201 130
       Q202 144 182 155 L180 168 L173 176 L173 182 L183 191 L186 200 L212 213 L227 220
       L273 283 L277 284 Q301 326 281 339 L210 389 L205 403 L190 409 L230 585 L73 585 L79 391
       L53 367 Q32 338 32 312Z`},
    {id:'roshi',name:'龟仙人',type:'力量型',move:'万国惊天掌',color:'#7639cc',light:'#eb88ff',
     center:[243,140],zoom:1.49,card:[240,131,.76],
     mask:`M49 266 L76 211 Q79 184 105 149 Q78 43 130 34 Q162 34 160 91 L184 84 Q191 25 242 23
       Q297 25 301 87 L311 91 Q328 83 353 119 L376 135 Q396 148 408 232 L420 276 L410 281
       Q414 305 403 342 L414 423 Q446 464 407 476 L395 475 L381 446 L389 470 L361 481
       L405 580 L70 580 L113 475 L98 473 L119 413 L105 371 Q81 349 73 330 Q38 339 64 287 Z`},
  ];
  const byId = Object.fromEntries(cast.map(c=>[c.id,c]));
  function load(){
    return Promise.all(cast.map(c=>new Promise((resolve,reject)=>{
      c.img=new Image(); c.clip=new Path2D(c.mask);
      c.img.onload=resolve; c.img.onerror=()=>reject(Error('找不到 人物图片/'+c.name+'.png'));
      c.img.src='./人物图片/'+c.name+'.png';
    })));
  }
  function paint(g,p,fill,stroke,width=1){
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }
  function poly(g,points,fill,stroke,width){
    const p=new Path2D(); p.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)p.lineTo(points[i],points[i+1]);
    p.closePath(); paint(g,p,fill,stroke,width); return p;
  }
  function box(g,x,y,w,h,skew,fill,stroke,width){
    return poly(g,[x+skew,y,x+w+skew,y,x+w-skew,y+h,x-skew,y+h],fill,stroke,width);
  }
  function path(g,d,f,s,w){paint(g,new Path2D(d),f,s,w)}
  function circle(g,x,y,r,f,s,w){
    const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);paint(g,p,f,s,w);
  }
  function grad(g,x,y,X,Y,...colors){
    const v=g.createLinearGradient(x,y,X,Y);
    colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));return v;
  }
  function label(g,s,x,y,size,col='#fff',opts={}){
    g.save();g.translate(x,y);g.transform(1,0,-(opts.slant||0),1,0,0);
    g.textAlign=opts.align||'center';g.textBaseline='middle';
    g.font=opts.latin?'normal '+size+'px Impact, "Arial Black", sans-serif':
      (opts.weight||900)+' '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';
    g.lineJoin='round';
    const b=opts.bold||0;
    if(opts.out){g.strokeStyle=opts.stroke||ink;g.lineWidth=opts.out+b;g.strokeText(s,0,0)}
    if(b){g.strokeStyle=col;g.lineWidth=b;g.strokeText(s,0,0)}
    g.fillStyle=col;g.fillText(s,0,0);g.restore();
  }
  function rand(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
  function dots(g,x,y,w,h,space,col,size){
    const p=new Path2D();
    for(let j=0;j<h;j+=space)for(let i=(j/space%2)*space*.5;i<w;i+=space){
      const r=typeof size==='number'?size:size(i/w,j/h);
      if(r>.28){p.moveTo(x+i+r,y+j);p.arc(x+i,y+j,r,0,Math.PI*2)}
    }
    g.fillStyle=col;g.fill(p);
  }
  function star(g,x,y,r,col){
    const pts=[];for(let i=0;i<10;i++){
      const a=i*Math.PI/5, d=i%2?r*.425:r;pts.push(x+Math.sin(a)*d,y-Math.cos(a)*d)
    }poly(g,pts,col);
  }
  function ball(g,x,y,r,stars=4){
    g.save();g.translate(x,y);g.scale(r/30,r/30);
    let a=g.createRadialGradient(-9,-10,3,0,0,30);
    a.addColorStop(0,'#ffff99');a.addColorStop(.52,'#ffb30a');a.addColorStop(.85,'#ff6b03');a.addColorStop(1,'#ffb20a');
    circle(g,0,0,30,a,ink,3);
    if(stars===1)star(g,0,0,16,'#d42a0d');
    else for(let i=0;i<4;i++)star(g,i%2?9:-9,i>1?9:-9,8,'#ce260b');
    path(g,'M-25 -9 Q-22 -24 -6 -26 Q-2 -22 -10 -20 Q-19 -16 -25 -9M6 25Q21 21 25 9Q26 25 6 25','#fff7af');
    circle(g,-14,-20,3,'white');g.restore();
  }
  function portrait(g,c,x,y,scale,cx,cy,flip=false,edge=true){
    g.save();g.translate(x,y);g.scale((c.flip?!flip:flip)?-scale:scale,scale);
    g.translate(-cx,-cy);g.lineJoin='round';
    if(edge){
      g.save();g.translate(-9/scale,7/scale);paint(g,c.clip,ink,ink,8/scale);g.restore();
      paint(g,c.clip,ink,'#fff6dd',10/scale);
    }
    paint(g,c.clip,ink,ink,3.5/scale);g.clip(c.clip);
    g.drawImage(c.img,0,0);g.restore();
  }
  // 斜切笔刷，从实心过渡到飞白。
  function brush(g,x,y,w,h,fill,seed=42){
    g.save();g.translate(x,y);g.scale(w/100,h/100);
    const rr=rand(seed);
    poly(g,[0,10,83,5,75,14,96,12,87,23,99,22,90,33,94,38,120,35,88,53,99,56,86,63,105,70,80,72,92,83,68,82,76,91,0,97],fill);
    for(let i=0;i<30;i++){
      const a=rr()*100;
      poly(g,[0,a,60+rr()*54,a-rr()*10,0,a+rr()*7],fill);
    }
    g.restore();
  }
  return {ink,gold,red,blue,cast,byId,load,paint,poly,box,path,circle,grad,label,rand,dots,star,ball,portrait,brush};
})();


