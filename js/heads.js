// 以颈部为原点的战斗立绘。按角色分层，转头与身体动作由 fighter.js 控制。
(() => {
  'use strict';
  const ink = '#19162a', white = '#fffef9', paths = new Map();
  function path(d) {
    let p = paths.get(d);
    if (!p) { p = new Path2D(d); paths.set(d,p); }
    return p;
  }

  window.drawHead = function drawHead(g, id, expression = 'normal', time = 0) {
    const goku = id === 'goku', krillin = id === 'krillin', bulma = id === 'bulma', roshi = id === 'roshi';
    const attack = expression === 'attack', hurt = expression === 'hurt', ko = expression === 'ko';
    const blink = !ko && !hurt && !attack && (time + (goku ? .8 : krillin ? 1.6 : 2.4)) % 3.8 < .085;
    const closed = hurt || ko || blink;
    const skin = roshi ? '#f5b286' : bulma ? '#ffd7af' : '#ffca94';
    const shade = roshi ? '#c56548' : bulma ? '#ee916f' : '#e38154';
    const gold = '#ffedbc';
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    function draw(d, fill, width=0, color=ink) {
      const p=path(d);
      if (fill) { g.fillStyle=fill; g.fill(p); }
      if (width) { g.strokeStyle=color; g.lineWidth=width; g.stroke(p); }
    }
    function line(d, width=1, color=ink) { draw(d,null,width,color); }
    function oval(x,y,rx,ry,fill=ink,a=0) {
      const key = [x,y,rx,ry,a].join(',');
      let p = paths.get(key);
      if (!p) {
        p = new Path2D();
        p.ellipse(x,y,rx,ry,a,0,Math.PI*2);
        paths.set(key,p);
      }
      g.fillStyle=fill; g.fill(p);
    }

    if (goku) {
      // 轮廓清楚的大束背发，在头部转动时略滞后。
      g.save();
      g.rotate(attack ? -.032 : .013*Math.sin(time*5));
      g.scale(.93,1);
      draw('M-14 -10 Q-35 -11 -51 -6 L-31 -20 Q-41 -24 -62 -18 Q-50 -39 -26 -45 Q-38 -57 -59 -58 Q-38 -60 -29 -57 Q-40 -66 -53 -66 Q-29 -77 -9 -57 Q-8 -71 -15 -84 Q2 -73 4 -59 Q16 -57 23 -44 Q34 -49 43 -46 L29 -39 Q37 -39 43 -31 Q33 -32 23 -24 L33 -19 L17 -14 Z', '#121221', 2.8, '#100f1a');
      draw('M-16 -50 Q-23 -66 -45 -67 Q-31 -66 -22 -54 L-33 -60 Q-23 -54 -16 -50 M-15 -44 Q-33 -56 -51 -57 Q-33 -53 -26 -46 Z M-5 -57 L-10 -76 Q-2 -66 0 -53 M-21 -43 Q-45 -39 -57 -23 Q-43 -32 -34 -31 L-39 -33 Z M-40 -12 L-25 -21 L-15 -16 M22 -42 L37 -45 L27 -40 M24 -36 L36 -34 L24 -32', '#343448');
      draw('M-39 -67 Q-29 -65 -22 -57 Q-34 -66 -39 -67 M-9 -74 L-5 -61 L-7 -63 M-56 -24 Q-46 -35 -32 -38 L-47 -31 L-44 -31 Z M27 -35 L34 -34 L27 -33', '#77758b');
      g.restore();
    } else if (bulma) {
      draw('M-15 -7 Q-30 -18 -26 -39 Q-22 -61 0 -60 Q30 -59 26 -23 L12 -6 L-11 -3 L-9 -7 L-16 -3 Z', '#275d93', 2.6);
      draw('M-22 -20 L-16 -10 L-17 -15 L-11 -10 L-12 -17', '#478bcd');
    }

    // 颧骨和下颌，克林和龟仙人的头顶留出高光。
    const outline = krillin ?
      'M-21 -20 C-29 -41 -14 -54 1 -54 C21 -55 32 -37 25 -19 L24 -11 Q22 -4 12 -.5 Q7 1 1 -1 L-13 -11 Z' :
      roshi ? 'M-21 -16 Q-26 -55 2 -55 Q28 -56 23 -23 L23 -11 L18 -3 L7 1 L-14 -6 Z' :
      bulma ? 'M-18 -17 Q-25 -51 0 -51 Q25 -52 23 -21 L24 -15 Q23 -6 11 0 Q8 1 4 -1 Q-9 -6 -14 -14 Z' :
      'M-18 -16 Q-25 -53 1 -52 Q25 -52 23 -25 L24 -18 L22 -15 L24 -12 L19 -6 L12 0 L7 0 Q-3 -4 -14 -13 Z';
    draw(outline,skin,2.5);
    g.save();
    g.clip(path(outline));
    draw('M-12 -53 Q-22 -36 -8 -21 L-11 -23 L-6 -16 L-7 -18 L-1 -14 L-5 -14 Q-1 -5 11 0 L6 5 L-27 -5 L-27 -53 Z',shade);
    if (goku) {
      draw('M-18 -17 L-5 -23 L-2 -32 L5 -25 L10 -39 L16 -28 L17 -34 L22 -27 L27 -28 L28 -51 L-21 -49 Z',shade);
      draw('M-2 -16 L8 -17 L5 -15 M17 -16 L22 -17 L21 -15 M9 -5 L14 -5 L10 -4',shade);
    }
    if (bulma) draw('M-15 -12 L-12 -25 L6 -40 Q11 -35 25 -26 L29 -51 L-17 -54 Z',shade);
    if (roshi || krillin) {
      draw('M10 -53 Q23 -45 23 -31 Q26 -43 19 -51Z',gold);
      oval(-6.4,-48,6.1,2.5,'#fff3da',-.33);
      oval(2,-49.5,1.9,1.3,'#fff8ea');
    }
    g.restore();

    // 耳朵与耳饰
    draw('M-13 -23 C-17 -33 -27 -32 -25 -22 Q-24 -12 -16 -11 Q-13 -10 -12 -13',skin,2.25);
    draw('M-15 -24 Q-21 -32 -23 -24 Q-22 -17 -16 -14 L-18 -18 Z',shade);
    line('M-22 -23 Q-22 -29 -17 -24 L-19 -21 Q-15 -20 -16 -16 M-20 -21 L-19 -19',1.2);
    if (bulma) {
      oval(-16,-11,2.8,2.8);
      oval(-16,-11,1.8,1.8,'#5deeff');
      oval(-16.6,-11.6,.85,.85,white);
    }

    if (roshi) {
      // 厚眉、红框墨镜和镜片里的反射。
      line('M-9 -38 Q-7 -43 -1 -41 M1 -40 Q10 -34 14 -38 M15 -39 Q19 -44 22 -40',1.1,'#874333');
      draw('M-13 -29 L-12 -36 L-11 -34 Q-8 -44 4 -35 L10 -30 Q-4 -36 -10 -30 L-10 -32 Z M15 -30 Q23 -42 25 -32 L25 -29 Q21 -32 15 -30',white,1.55);
      g.save();
      g.rotate(ko ? .16 : hurt ? -.09 : 0);
      draw('M-16 -27 L-22 -27 L-24 -30 L-12 -29 Q-4 -32 8 -29 L13 -28 L18 -30 Q25 -31 27 -29 L27 -25 L26 -24 Q26 -15 20 -15 L16 -15 L13 -23 L11 -23 Q9 -15 4 -15 L-6 -15 Q-10 -15 -13 -23 Z','#f21a21',2.1);
      draw('M-11 -27 Q-5 -30 9 -26 Q9 -21 5 -18 Q3 -17 -6 -17 Q-10 -18 -11 -27 M15 -26 Q20 -29 25 -28 Q25 -20 22 -18 Q20 -17 17 -18 Z','#122f27',1.1);
      draw('M-8 -26 L-5 -27 Q-6 -21 -4 -18 Q-8 -19 -8 -26 M-3 -27 L2 -27 Q0 -21 2 -18 L-2 -18 Z M17 -26 L21 -27 L20 -19 L18 -19 Z','#9ee551');
      draw('M-7 -26 L-5 -26 L-5 -21 L-6 -21 M-3 -26 L-1 -26 L-2 -23 M17 -26 L19 -26 L18 -23 Z',white);
      g.restore();
      line('M-11 -12 L-8 -12 L-7 -8 M-12 -10 L-9 -9 M0 -13 L5 -14 M19 -13 L21 -12 L21 -10',1.25,'#854437');
      draw('M10 -21 L9 -15 L6 -12 L13 -7 L19 -9 L14 -22',shade);
      draw('M10 -21 L10 -14 L9 -12 L15 -9 L18 -11 L14 -21',skin,1.5);
      if (attack || hurt) draw('M-9 -3 Q13 -8 19 -3 L19 5 L-8 5 Z','#b1c4cd',1.7);
      g.save();
      g.translate(0,attack?4:hurt?2:0);
      g.rotate(Math.sin(time*4)*.021);
      draw('M-9 -6 Q8 -14 19 -5 C24 4 17 16 11 23 L10 21 L8 24 L5 20 L4 21 Q-7 15 -9 -6 Z','#b1c4cd',2.5);
      draw('M-7 0 Q7 -8 17 2 L15 14 L14 11 L11 20 L11 13 L9 19 L5 15 L6 19 Q-6 11 -7 0','#f3ffff');
      draw('M-6 4 L0 11 L-4 8 L2 17 M0 3 L6 8 L1 4 M19 0 L14 4 L18 2 M16 15 L13 18 L15 13','#9eafb9');
      if (attack || hurt) {
        draw('M4 -5 L17 -7 L15 1 L8 2 Z','#882030',1.3);
        draw('M8 1 Q11 -3 15 0 L11 1','#ff816f');
      } else line('M8 0 L13 -.5 L15 .5',1.3);
      g.restore();
      draw('M10 -10 L14 -8 L16 -9 Q28 -10 29 6 L24 1 L25 3 L19 0 L15 -4 L11 -6 L4 -2 L3 -3 L-4 2 L-3 0 L-10 6 L-9 2 L-15 7 Q-13 -8 2 -10 L8 -11 Z',white,2.05);
      draw('M-12 3 Q-3 -1 2 -6 L0 -3 L10 -8 L8 -5 L3 -3 L4 -4 L-3 0 L-1 -2 L-9 2 L-7 0 M13 -7 L19 -2 L18 -5 L27 2 L22 -1 L24 2 L16 -4 Z','#b1c4cd');
      line('M11 -7 L11 -4',1.2);
    } else {
      if (krillin) {
        for (let j=0;j<3;j++) for (const x of [4,13]) {
          oval(x+j,-44+j*5.6,1.58,1.4,'#a95437');
          oval(x+j+.2,-43.4+j*5.6,1.15,.66,'#c87749');
        }
      }
      if (closed) {
        line(ko || blink ? 'M-6 -22 Q1 -17 8 -21 M16 -21 Q19 -19 23 -22' :
          'M-7 -25 L7 -21 L-6 -18 M23 -25 L17 -21 L23 -19',2);
        if(hurt) line('M-6 -15 L2 -17 M18 -17 L22 -16',1.1);
      } else if (bulma) {
        draw('M-7 -18 C-8 -32 7 -32 8 -18 Q1 -16 -7 -18 Z M15 -18 Q14 -29 21 -29 Q24 -28 22 -18Z',white,1.4);
        for (const [x,r] of [[3,3.7],[19.5,2.5]]) {
          oval(x,-22.85,r,4.72);
          oval(x,-22.75,r*.75,4.05,'#2479c3');
          oval(x+.2,-23.5,r*.56,3.1,'#0d2046');
          oval(x+.25,-20.1,r*.48,.95,'#83ffff');
          oval(x-.8,-25,1.05,1.45,white);
        }
        draw('M-11 -27 L-7 -25 L-9 -30 L-5 -27 Q2 -33 8 -21 Q-1 -34 -7 -19 L-7 -23 L-10 -24 L-7 -24 Z M15 -22 Q19 -31 23 -27 L24 -31 L21 -29 Q15 -29 15 -22',ink);
      } else {
        draw('M-7 -28 Q-8 -17 2 -17 L10 -19 L8 -22 Q-2 -29 -7 -28 M15 -20 L16 -23 L23 -28 Q24 -17 16 -18 Z',white,krillin ? .85 : 1.26);
        draw('M-6 -27 Q-7 -23 -5 -21 L-4 -25 L6 -21 L-1 -27 M18 -23 L22 -24 L22 -26 Z','#e0d3cb');
        oval(4.2,-21.8,1.95,2.64);
        oval(20.4,-22.5,1.58,2.48);
        oval(4,-23,.66,.78,white);
        oval(20.1,-23.6,.55,.61,white);
      }
      if (krillin) {
        draw('M-11 -29 L-10 -35 Q1 -35 10 -23 L10 -21 L5 -25 L-6 -29 Z M14 -22 Q17 -32 24 -34 L25 -29 Q18 -27 14 -22',ink,.95);
        line('M-7 -17 L-2 -16 M19 -16 L22 -16',1.05);
      } else if (bulma) {
        draw('M-9 -31 Q-4 -36 2 -33 L10 -29 Q6 -28 0 -31 Q-4 -33 -9 -31 M14 -29 Q17 -34 23 -33 L17 -30 Z','#2b486f',.6);
        draw('M12 -20 L11 -15 L15 -13 L11 -13 Z',shade);
        line('M13 -17 L15 -14 L14 -13',1.15);
        line('M-6 -14 L-4 -16 M-3 -14 L-1 -16 M19 -15 L20 -16',.9,'#db6852');
      } else {
        draw('M-10 -31 Q-6 -34 -1 -30 L9 -23 L9 -21 L3 -25 L-6 -28 Z M15 -23 L22 -32 L24 -30 L15 -21 Z',ink,.95);
        draw('M12 -19 L17 -14 L10 -12 Z',shade);
        line('M14 -18 L17 -15 L13 -13 M-7 -15 L-3 -16 M-5 -13 L0 -15 M18 -15 L21 -14',1.25);
      }

      if (ko) {
        line('M6 -8 Q12 -8 15 -9',1.55);
      } else if (hurt) {
        draw('M1 -9 L16 -11 L17 -7 Q8 -8 3 -6 Z',white,1.4);
        line('M1 -9 L7 -9 M17 -9 L14 -9',.8);
      } else if (attack) {
        draw('M2 -10 Q11 -12 17 -11 L16 -4 Q13 -1 9 -4 Z','#721f36',1.5);
        draw('M3 -9.5 L16 -10.5 L15.5 -9 L5 -8 Z',white);
        draw('M8 -5.5 Q12 -8 15.5 -6 L15 -4 Q11 -2.5 8 -5.5','#fd7361');
      } else {
        line(goku ? 'M3 -10 Q8 -7 16 -10 M10 -6.5 L13 -6.7' : bulma ? 'M6 -9 Q11 -7 15 -10' : 'M5 -9 Q11 -10 15 -8',1.42);
      }
    }

    if (goku) {
      draw('M-26 -38 Q-15 -56 1 -55 Q19 -53 21 -43 Q29 -37 23 -24 L21 -34 L16 -30 Q17 -37 12 -42 Q6 -35 6 -26 Q2 -31 3 -38 Q-5 -35 -10 -20 L-11 -32 L-14 -25 Q-16 -33 -22 -31 Z','#121221',1.95,'#121221');
      draw('M-17 -33 L-12 -45 Q-15 -40 -14 -31 M-10 -38 Q-4 -46 5 -45 L-4 -40 L-9 -28 M6 -43 L11 -44 L6 -39 L5 -32 M16 -40 L21 -37 L18 -37 L18 -34','#383646');
      draw('M-9 -36 L-5 -41 L-9 -32 M5.5 -40 L8 -42 L5.2 -37','#78737e');
    } else if (bulma) {
      draw('M-17 -28 L-22 -30 L-25 -23 C-34 -46 -16 -61 1 -61 C22 -61 31 -45 25 -25 Q22 -33 6 -45 Q1 -37 -13 -29 L-14 -21 Z','#7bc5fb',2.35);
      draw('M-25 -25 C-28 -41 -20 -51 -9 -57 Q-19 -46 -19 -36 L-11 -42 L-16 -34 Q-3 -38 7 -48 Q19 -39 25 -30 L24 -25 Q20 -34 6 -45 L-12 -29 L-14 -24 L-16 -30 L-21 -32 Z','#3b89cc');
      draw('M-22 -43 Q-17 -56 -4 -57 L-9 -53 L0 -56 L-3 -52 L6 -54 L4 -50 L9 -52 L16 -47 L15 -50 L22 -44 Q19 -53 8 -57 Q-10 -64 -22 -43','#c5f9ff');
      draw('M-10 -55 L-5 -57 L-8 -54 M-3 -56 L2 -57 L-2 -54 M9 -55 L14 -53 L16 -50',white);
      line('M5 -44 Q17 -37 24 -27 M-13 -30 Q0 -39 6 -46 M-18 -34 L-12 -43 M-22 -33 Q-23 -46 -10 -54 M-8 -36 L-2 -43 M19 -36 L13 -42 M1 -59 L4 -58 M21 -43 Q26 -37 25 -29',1.05,'#1a3658');
    }
    g.restore();
  };
})();
