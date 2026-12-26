// 海岛武道场。静态远景只绘制一次，海面、飞鸟、彩旗和观众逐帧更新。
(() => {
  'use strict';

  const width = 1280, height = 720;
  const ink = '#423852';
  const tau = Math.PI * 2;
  let scenery, g, fanStrip, railClip;
  let seed = 418;
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  }
  const pick = a => a[Math.floor(random() * a.length)];
  const path = (d, fill, stroke, w = 1) => {
    const p = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) { g.fillStyle = fill; g.fill(p); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(p); }
  };
  function poly(points, fill, stroke, w) {
    const p = new Path2D();
    p.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) p.lineTo(points[i], points[i + 1]);
    if (fill) p.closePath();
    path(p, fill, stroke, w);
  }
  function rect(x, y, w, h, fill, stroke, lw) {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lw;
      g.strokeRect(x, y, w, h);
    }
  }
  function oval(x, y, rx, ry, fill, stroke, w) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, 0, 0, tau);
    path(p, fill, stroke, w);
  }
  function wash(y1, y2, ...colors) {
    const gradient = g.createLinearGradient(0, y1, 0, y2);
    colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
    return gradient;
  }
  function place(x, y, sx, sy, draw) {
    g.save();
    g.translate(x, y);
    g.scale(sx, sy);
    draw();
    g.restore();
  }
  function mirror(draw) {
    draw();
    place(width, 0, -1, 1, draw);
  }

  function cloud(x, y, scale, reverse = false) {
    place(x, y, reverse ? -scale : scale, scale, () => {
      path('M-186 0 Q-160 -4 -140 -6 Q-130 -22 -107 -21 Q-105 -34 -85 -33 Q-89 -54 -62 -62 Q-48 -99 -13 -89 C-8 -120 46 -124 54 -80 Q80 -74 73 -52 Q99 -56 110 -27 Q140 -32 157 -9 L201 -2 Q92 9 -186 0Z', '#fffcf3');
      path('M-160 0 Q-98 -5 -86 -14 Q-63 -27 -50 -21 Q-35 -30 -40 -50 Q-23 -47 -20 -63 Q-13 -49 -25 -31 Q14 -45 30 -28 Q50 -29 48 -51 Q64 -41 52 -27 Q83 -45 98 -22 Q122 -17 127 -8 L167 -2 Z', '#c1e8f7');
      path('M-47 -67 Q-27 -86 -2 -74 Q3 -100 33 -98 Q-6 -109 -9 -82 Q-29 -88 -47 -67M-1 -16 Q23 -26 36 -12 Q58 -25 77 -11 Q47 -16 45 -7 Q30 -14 -1 -16Z', '#d3f2fa');
      path('M-208 6 L-83 4 L-153 9Z M60 11 L201 7 L130 13Z M-16 20 L86 18 L60 22Z', '#f8fffa');
    });
  }
  function coast() {
    rect(0, 0, width, 352, wash(0, 350, '#1785d3', '#48c5ff', '#a6f0f5'));
    path('M-100 201 Q321 70 781 48 Q333 86 -100 218 M906 158 Q1141 104 1380 110 L1342 116 Q1195 112 906 158', '#ffffff44');
    cloud(516, 128, .47, true);
    cloud(859, 105, .36);
    cloud(1151, 282, 1.44, true);
    cloud(112, 265, 1.24);
    cloud(397, 289, .69, true);
    cloud(952, 315, .65);
    cloud(106, 346, .85, true);
    cloud(688, 348, 1.75);
    rect(0, 349, width, 148, wash(349, 420, '#2e9bd1', '#36c4df', '#80ede0'));
    rect(0, 349, width, 1, '#efffff');
    for (let i = 0; i < 145; i++) {
      const x = random() * width, y = 350 + random() * 69;
      poly([x, y, x + random() * 48 + 6, y, x + 9, y + 1.7], pick(['#f9fffc99', '#a7f3f990', '#178db853']));
    }
    function island() {
      path('M0 372 L15 324 L38 325 L52 306 L70 301 Q91 264 112 298 Q137 294 149 314 L166 316 L187 336 L205 340 Q229 309 255 343 Q270 341 285 357 L319 367Z', '#53b5c0', '#438eae', 1);
      path('M0 371 Q38 330 57 340 Q60 302 85 303 Q100 329 121 318 L147 341 L168 334 L189 361 L237 343 L256 359 L296 368Z', '#388fa8');
      path('M17 366 Q38 346 51 352 Q73 328 88 346 Q95 333 123 351 Q130 348 135 353 Q157 346 176 355 L231 370Z', '#68c99c');
      path('M-9 369 L76 364 L169 367 L345 370 L194 372 L125 370 L10 374Z', '#f9ffd9');
    }
    island();
    place(1280, 47, -1.17, .86, island);
    // White sails keep the horizon visible between the palms.
    for (const [x, y, k] of [[297, 372, .9], [928, 363, .6], [963, 378, .85]]) {
      place(x, y, k, k, () => {
        path('M-18 0 H14 L10 4 H-12Z', '#376994');
        path('M1 -31 L1 -3 H-14 Q-3 -13 1 -31Z', '#fff9e2');
        path('M3 -23 Q12 -14 11 -4 L3 -3Z', '#e0edff');
        path('M-32 5 H21 L-11 7Z', '#f1fff9');
      });
    }
  }

  // Each palm frond has two tones, a curved spine and a tapered, split edge.
  function frond(length, up, drop, light, dark) {
    const blade = new Path2D();
    blade.moveTo(0, 0);
    blade.bezierCurveTo(length * .23, -up - 24, length * .78, -up - 25, length, drop);
    const yAt = t => -3 * t * (1 - t) * up + t ** 3 * drop;
    for (let i = 14; i > 0; i--) {
      const t = i / 15, rise = Math.sin(t * Math.PI);
      blade.lineTo(length * t + 13, yAt(t) + rise * (18 + random() * 17));
      blade.lineTo(length * t, yAt(t) + rise * (random() * 14 - 2));
    }
    blade.closePath();
    path(blade, dark, '#1a6060', 1.6);
    const shine = new Path2D();
    shine.moveTo(0, 0);
    shine.bezierCurveTo(length * .23, -up - 22, length * .78, -up - 23, length, drop);
    shine.bezierCurveTo(length * .76, -up, length * .25, -up, 0, 0);
    path(shine, light, '#206963', .7);
    for (let i = 2; i < 11; i++) {
      const t = i / 12;
      poly([length * t, yAt(t), length * t + 9, yAt(t + .06) - 9, length * t + 4, yAt(t)], dark);
    }
  }
  function palm() {
    const trunk = new Path2D('M-108 367 Q12 190 -6 2 L8 0 Q33 176 -53 367Z');
    path(trunk, '#b66c54', '#493954', 2.5);
    g.save();
    g.clip(trunk);
    path('M-99 359 Q12 185 -4 2 L1 0 Q15 166 -82 356Z', '#f5b167');
    path('M-52 356 Q6 192 6 99 Q7 247 -39 352Z', '#8c5350');
    for (let i = 1; i < 19; i++) {
      const t = i / 19, x = -9 + 36 * t - 138 * t * t, y = 365 * t;
      poly([x, y, x + 8, y + 7, x + 27 + 42 * t, y + 5, x + 9, y + 11], '#794351');
    }
    g.restore();
    const leaf = (dir, len, lift, bend, color, shade) => place(0, 0, dir, 1, () => frond(len, lift, bend, color, shade));
    leaf(-1, 139, 86, 55, '#80c947', '#178260');
    leaf(1, 148, 72, -47, '#83ca45', '#198a63');
    leaf(1, 201, 59, 35, '#b5dd47', '#279b5d');
    leaf(-1, 192, 35, 65, '#9ad040', '#1d8859');
    leaf(-1, 88, 16, 147, '#5cbd4b', '#167065');
    leaf(1, 125, 36, 115, '#78c642', '#147b5d');
    oval(-7, 11, 10, 14, '#96604d', ink, 1.6);
    oval(8, 15, 11, 13, '#b47746', ink, 1.6);
    oval(12, 9, 4, 3, '#efb75f');
  }

  function lantern() {
    rect(-1, 0, 2, 26, ink);
    rect(-2, 51, 4, 15, '#dd5c38');
    oval(0, 34, 16, 20, '#c53d33', ink, 1.5);
    oval(-4, 31, 11, 16, '#ff7036');
    oval(-8, 28, 4, 8, '#ffbf45');
    for (let i = -1; i < 2; i++) {
      const y = 33 + i * 8;
      path(`M-14 ${y} Q0 ${y + 5} 14 ${y}`, null, '#bd3b36', 1);
    }
    rect(-8, 13, 16, 5, '#ffd353', ink, 1.5);
    rect(-8, 50, 16, 5, '#ffd353', ink, 1.5);
  }

  function pavilion() {
    // Set the entrance in shade behind a series of vermilion pillars.
    rect(390, 283, 500, 212, '#ffedc5', ink, 3);
    rect(390, 283, 500, 82, '#d7997a');
    rect(539, 326, 202, 156, '#6a3642', ink, 3);
    rect(558, 343, 164, 140, wash(343, 480, '#343756', '#4b6279'), ink, 2);
    mirror(() => {
      rect(562, 353, 75, 125, '#4c526c', ink);
      for (let x = 570; x < 635; x += 11) rect(x, 354, 3, 120, '#393751b0');
      for (const y of [359, 418, 453]) rect(562, y, 75, 5, '#6f5362', ink);
      oval(626, 423, 5, 6, '#d89c4d', ink);
      rect(424, 345, 76, 115, '#91473c', ink);
      rect(429, 350, 66, 105, '#586786');
      for (let x = 436; x < 495; x += 10) rect(x, 350, 3, 105, '#a6533c', ink);
      for (let y = 363; y < 455; y += 18) rect(429, y, 66, 3, '#b26541', ink);
      for (const x of [394, 514]) {
        rect(x, 305, 26, 170, '#aa473b', ink, 2);
        rect(x + 3, 348, 13, 124, '#e9683d');
        rect(x + 4, 349, 4, 125, '#ff9a4b');
        rect(x + 18, 341, 6, 129, '#863b41');
        for (const y of [339, 453]) rect(x - 2, y, 30, 7, '#ffc253', ink, 1.5);
        rect(x - 6, 329, 38, 9, '#972e35', ink, 2);
        rect(x - 5, 462, 36, 18, '#bcb6af', ink, 2);
        rect(x - 5, 462, 36, 5, '#fff0cd');
      }
    });
    rect(376, 476, 528, 14, '#b49084', ink, 2);
    rect(376, 476, 528, 4, '#ffefcb');
    rect(365, 487, 550, 16, '#b49084', ink, 2);
    rect(365, 487, 550, 5, '#ffefcb');

    // Brackets, carved beams and the underside of the eaves.
    rect(372, 287, 536, 42, '#9e3b3b', ink, 2);
    rect(372, 316, 536, 7, '#ffb647', ink, 2);
    for (let x = 380; x < 901; x += 26) {
      poly([x, 281, x + 14, 281, x + 13, 308, x + 8, 314, x + 1, 307], '#f6753e', ink, 1.5);
      rect(x + 4, 303, 7, 5, '#ffcb4d', ink);
    }
    path('M340 280 L940 280 L903 302 L376 302Z', '#8a4546', ink, 2);
    const thatch = 'M322 267 Q430 267 574 164 L706 164 Q850 267 958 267 L936 289 Q641 306 344 289Z';
    path(thatch, wash(164, 302, '#ed993b', '#ffcc53', '#ffe183', '#d77b34'), ink, 3);
    g.save();
    g.clip(new Path2D(thatch));
    for (let i = 0; i < 240; i++) {
      const x = 315 + 660 * random(), y = 171 + 123 * random();
      const dx = (x - 640) * .006;
      const length = 6 + random() * 19;
      poly([x, y, x + 2 + random() * 3, y, x + length * dx, y + length], pick(['#b551232e', '#b75b273c', '#fffed054']));
    }
    path('M338 269 Q633 282 936 269 Q627 294 338 269 M411 258 Q630 271 868 258 Q627 279 411 258', '#c87b3355');
    g.restore();
    mirror(() => {
      path('M587 154 C477 225 367 286 319 242 Q311 265 341 280 C398 275 463 250 587 169Z', '#18618a', ink, 2.5);
      path('M584 156 Q378 286 320 247 Q344 300 586 160Z', '#65d4cb');
      path('M319 243 Q323 262 342 263 Q321 269 319 243Z', '#ffdb61');
      oval(319, 245, 10, 11, '#ffb845', ink, 2);
      oval(316, 241, 4, 4, '#fff49b');
      place(369, 300, 1, 1, lantern);
      place(476, 322, .76, .76, lantern);
    });
    rect(562, 148, 156, 20, '#16779a', ink, 2);
    for (let x = 560; x < 724; x += 12) {
      rect(x, 146, 8, 21, '#209aaa', ink, 1.3);
      rect(x, 147, 7, 6, '#81e6d6');
    }
    // Gold-rimmed sun crest with stylized waves.
    oval(640, 168, 32, 32, '#f9ae32', ink, 2.5);
    oval(640, 168, 26, 26, '#ffef9b', '#a9412b', 1.5);
    oval(640, 165, 17, 17, '#f25535');
    path('M593 174 Q608 164 619 172 Q633 181 640 175 Q654 163 667 172 Q677 177 686 173 Q678 187 662 182 Q645 180 641 187 Q629 190 615 183 Q606 179 598 184Z', '#1d94ae', ink, 1.5);
    path('M600 174 Q608 170 621 176 Q633 182 642 176 Q653 169 664 175 Q650 173 641 180 Q633 185 619 178Z', '#a2fff0');

    // The hand-painted sign hangs from the main ridge.
    rect(483, 217, 314, 76, '#813438', ink, 3);
    rect(487, 221, 306, 64, '#ffb43b', ink, 1.8);
    rect(494, 226, 292, 54, wash(226, 280, '#fff8be', '#ffedaa', '#ffce6a'), '#8c4437', 2);
    for (const x of [487, 793]) {
      for (const y of [221, 285]) oval(x, y, 5, 5, '#ffd25e', '#914031', 1.7);
    }
    g.save();
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = 'bold 39px KaiTi, STKaiti, "Noto Serif SC", serif';
    [...'天下第一武道会'].forEach((c, i) => {
      const x = 523 + i * 39;
      g.fillStyle = '#fffcdf';
      g.fillText(c, x, 257);
      g.fillStyle = '#472638';
      g.fillText(c, x, 255);
    });
    g.restore();
  }

  // Tourists on the terraces. A few spectators in the front row wave to the ring.
  const shirts = ['#ee7663', '#5a81ae', '#32a7a2', '#ffc95d', '#fff0d3', '#9568a4', '#89c857'];
  const skin = ['#fece9c', '#d88a54', '#ffbf8a', '#f7b181', '#ac6c54'];
  const hair = ['#4e4150', '#785050', '#404766', '#e78858', '#394862', '#c0704d'];
  const fans = [];
  function spectator(s) {
    const {face, top, hat, style} = s;
    path('M-13 23 Q-14 7 -9 6 L-3 3 L4 3 Q14 5 14 23Z', top, ink, 1.5);
    path('M-12 22 L-11 11 L-6 18 L-3 18 L-3 22Z M10 9 L10 18 L5 22 H13Z', '#3f4f712e');
    path('M-5 6 Q0 11 5 6', null, '#582f455c', 1.6);
    oval(0, -3, 8.3, 9.6, face, ink, 1.35);
    oval(1, -1, 6.7, 6, '#ffdfad59');
    oval(-8, -1, 1.7, 2.4, face, ink, .8);
    oval(8, -1, 1.7, 2.4, face, ink, .8);
    if (style === 0) {
      path('M-9 -1 C-14 -15 -4 -16 3 -15 L1 -18 Q9 -17 11 -6 L8 -1 L6 -8 L0 -5 L2 -9 Q-5 -6 -7 -6Z', hat, ink, 1.1);
    } else if (style === 1) {
      oval(-4, -12, 5, 5, hat, ink, 1);
      path('M-8 2 C-20 -17 14 -21 9 1 L4 -5 L4 -8 Q0 -4 -6 -5Z', hat, ink, 1.2);
    } else if (style === 2) {
      path('M-8 -1 Q-8 -8 7 -7 L8 0 Q14 -15 0 -15 Q-13 -15 -8 -1Z', hat, ink, 1.2);
      path('M-9 -8 Q0 -11 9 -8 L9 -5 Q0 -8 -9 -5Z', '#f2f5f2', ink, .7);
    } else if (style === 3) {
      path('M-11 -7 C-10 -20 10 -19 10 -7Z', top, ink, 1.2);
      oval(1, -7, 13, 2.2, '#ffda88', ink, 1);
    } else if (style === 4) {
      path('M-9 1 C-15 -19 12 -20 9 1 L6 -5 L4 -6 L3 -9 L1 -6 L-5 -6Z', hat, ink, 1);
    }
    if (style === 5) {
      rect(-8, -4, 16, 1, ink);
      oval(-3.6, -2, 3.7, 3.2, '#446385', ink, 1);
      oval(3.6, -2, 3.7, 3.2, '#446385', ink, 1);
    } else {
      oval(-3, -2, .82, 1.5, ink);
      oval(3, -2, .82, 1.5, ink);
    }
    if (style & 1) oval(0, 2.6, 1.7, 2, '#8e3e43');
    else path('M-2 2 Q0 5 2 2', null, ink, 1);
  }

  function audience() {
    fans.length = 0;
    // Leave the pavilion stairway open in the middle.
    for (const right of [false, true]) {
      const from = right ? 774 : -12, to = right ? 1295 : 507;
      rect(from, 433, to - from, 64, '#69708c');
      for (let row = 0; row < 3; row++) {
        for (let x = from; x < to; x += 20 + row * 3 + random() * 5) {
          const y = 422 + row * 19 + random() * 9;
          const s = {
            x, y, k: .87 + .12 * row + random() * .16,
            face: pick(skin), top: pick(shirts), hat: pick(hair),
            style: Math.floor(random() * 6), dir: random() > .5 ? 1 : -1,
            phase: random() * tau
          };
          if (row === 2 && random() > .63) fans.push(s);
          else place(x, y, s.k, s.k, () => spectator(s));
        }
        if (row < 2) {
          const horizon = 395 + row * 15;
          rect(from, horizon, to - from, 60, wash(horizon,horizon+60,'#d9f9ff00','#d9f9ff26','#d9f9ff30'));
        }
      }
    }
    mirror(() => {
      rect(-6, 485, 532, 26, '#bd7762', ink, 2);
      rect(-6, 483, 532, 7, '#ffdfab', ink, 1.5);
      rect(-6, 491, 532, 3, '#895059');
      for (let x = 10; x < 534; x += 102) {
        rect(x, 480, 17, 30, '#d85d39', ink, 2);
        rect(x + 2, 481, 7, 26, '#ff9742');
        rect(x - 2, 478, 21, 5, '#954940', ink, 1);
        rect(x - 3, 475, 23, 4, '#ffcd66', ink, 1.2);
      }
    });
  }

  function prepareFans() {
    // Cache the faces in a single strip. Only the arms need redrawing.
    const previous = g;
    fanStrip = document.createElement('canvas');
    fanStrip.width = Math.max(1, fans.length) * 72;
    fanStrip.height = 100;
    g = fanStrip.getContext('2d');
    g.scale(2,2);
    g.lineCap = g.lineJoin = 'round';
    fans.forEach((s, i) => {
      s.offset = i * 72;
      place(i * 36 + 18,22,1,1,() => spectator(s));
    });
    g = previous;
    railClip = new Path2D();
    railClip.rect(0, 394, width, 88);
    for (let x = 10; x < 534; x += 102) {
      railClip.rect(x - 3, 474, 23, 8);
      railClip.rect(width - x - 20, 474, 23, 8);
    }
  }
  function cheer(s, t) {
    const swing = Math.sin(t * 5.8 + s.phase);
    place(s.x, s.y - 1 + 2.7 * swing, s.k * s.dir, s.k, () => {
      g.drawImage(fanStrip, s.offset, 0, 72, 100, -18, -22, 36, 50);
      g.translate(9, 10);
      g.rotate(.43 + swing * .17);
      path('M-2 -4 Q0 -12 -3 -22 L3 -22 Q7 -5 5 1 Q4 6 0 5', s.face, ink, 1.2);
      oval(0, -23, 4, 4, s.face, ink, 1.2);
      path('M-3 -6 L5 -6 L5 2 Q3 7 -2 5', s.top, ink, 1);
    });
  }

  // Slightly worn limestone, with joints converging toward the sea horizon.
  function platform() {
    const floor = wash(505, 720, '#fff4d1', '#ffedcc', '#e2b994');
    rect(0, 504, width, 217, floor);
    const project = (i, y) => 640 + i * (y - 353) * .78;
    const rows = [505, 535, 582, 651, 761];
    for (let j = 1; j < rows.length; j++) {
      const y1 = rows[j - 1], y2 = rows[j];
      for (let i = -6; i < 6; i++) {
        const a = project(i, y1), b = project(i+1, y1);
        const c = project(i+1, y2), d = project(i, y2);
        if (Math.max(b, c) < 0 || Math.min(a, d) > width) continue;
        poly([a, y1, b, y1, c, y2, d, y2], pick(['#ba74511c', '#fffdc52a', '#fbddcf4b', '#bf93aa18', '#fff0c954']), '#896d6c', 1 + j * .36);
        poly([a+2, y1+1, b-2, y1+1, b-1, y1+2+j, a+4, y1+2+j], '#fffbd9');
        const offset = j * 1.8;
        poly([a+1, y1+2, a+offset+1, y1+2, d+offset, y2-1, d+1, y2-1], '#ac777064');
        poly([b-1, y1+2, b-4, y1+2, c-offset, y2-1, c-1, y2-1], '#fffae473');
        poly([a+1, y1+1, a+8+j*2, y1+2, a+4, y1+5], '#87646b94');
        const start = a + random() * (b - a) * .9;
        poly([start, y1, start+3+j*3, y1, start+5, y1+2, start+3, y1+4], '#89645e94');
        if (random() > .47) {
          path(`M${start+3} ${y1+3} l${j * 4} ${j * 2} l-5 3 l13 7 l-9 -7 l5 -3Z`, '#82646775');
        }
      }
    }
    for (let i = 0; i < 335; i++) {
      const x = width * random(), y = 505 + 215 * random(), r = (y - 285) / 280;
      poly([x, y, x + (random() ** 3 * 19 + 2) * r, y - 1, x + r*3, y + 1], pick(['#80545b36', '#b8785d42', '#fff8d8bd']));
    }
    rect(0, 503, width, 2, '#705266');
    rect(0, 505, width, 3, '#fffadc');
    // Off-screen palm branches cast shadows over the near corners.
    mirror(() => {
      path('M0 574 Q43 583 106 616 L24 601 L145 660 L102 649 L127 662 Q64 645 0 619Z M-10 632 Q97 688 173 699 L145 703 Q244 709 332 735 L-10 735Z', '#69588733');
      path('M-10 627 Q52 642 61 653 L45 649 L92 672 L49 661 Q80 689 140 714 L79 702 L149 730 H-10Z', '#62538237');
    });
  }

  function pennant(x, y, color, t) {
    place(x, y, 1, 1, () => {
      const a = Math.sin(4 * t), b = Math.sin(4 * t - 2);
      const flag = `M0 0 Q-21 ${8*a} -42 3 T-91 ${-2+8*b} L-64 ${13+6*b} L-88 ${29+5*b} C-50 39 -25 ${24+12*a} 0 29Z`;
      path(flag, color, ink, 1.5);
      path(`M-1 21 Q-20 ${19+13*a} -40 25 Q-55 30 -70 25 L-81 ${28+4*b} C-46 38 -25 ${23+11*a} -1 28Z`, '#8e294748');
      path('M-22 4 L-19 11 L-11 11 L-17 17 L-14 24 L-22 20 L-29 24 L-27 17 L-33 11 L-25 11Z', '#fff3b8');
      rect(-1, -3, 4, 34, '#ffc24e', ink);
    });
  }

  function ambient(t) {
    for (let i = 0; i < 6; i++) {
      const progress = (i * .36 + t * .017) % 1;
      const x = progress * 1480 - 100;
      const lift = 76 * Math.exp(-((x - 640) ** 2) / 39000);
      const y = 149 + 21 * Math.sin(progress * 14 + i) + i * 4 - lift;
      const size = .6 + (i % 3) * .22;
      place(x, y, size, size, () => {
        const h = 6 * Math.cos(t * 3.9 + i * 7) - 3;
        path(`M-12 ${h} Q-6 ${h-2} 0 0 Q5 ${h-2} 13 ${h} Q6 ${h+2} 0 3 Q-5 ${h+2} -12 ${h}Z`, '#4e7894');
      });
    }
    for (let i = 0; i < 22; i++) {
      const x = 115 + (i * 67 % 219), y = 382 + (i * 15 % 25);
      const r = 2.2 * (1 + Math.sin(i * 8 + t * 3.7));
      const u = i % 2 ? x : width - x;
      poly([u-r*3, y, u-1, y-1, u, y-r, u+1, y-1, u+r*3, y, u+1, y+1, u, y+r, u-1, y+1], '#fffdf6');
    }
    pennant(335, 167, '#f4543b', t);
    pennant(943, 167, '#4287e5', t+.24);
    g.save();
    g.clip(railClip, 'evenodd');
    for (const s of fans) cheer(s, t);
    g.restore();
  }

  function paintScenery(scale) {
    const layer = document.createElement('canvas');
    layer.width = Math.round(width * scale);
    layer.height = Math.round(height * scale);
    g = layer.getContext('2d', {alpha: false});
    g.scale(scale, scale);
    g.lineCap = g.lineJoin = 'round';
    seed = 418;
    coast();
    place(18, 269, .54, .55, palm);
    place(1229, 257, -.59, .61, palm);
    place(118, 177, .95, .9, palm);
    place(1150, 201, -1, .85, palm);
    mirror(() => {
      rect(334, 157, 4, 118, '#ffbd57', ink, 1.3);
      oval(336, 156, 5, 6, '#ffdf45', ink, 1.5);
    });
    pavilion();
    audience();
    prepareFans();
    platform();
    scenery = layer;
  }

  window.drawArena = function (ctx, timeInSeconds = 0) {
    const scale = Math.min(2, Math.max(1, ctx.canvas.width / width));
    if (!scenery || scenery.width !== Math.round(width * scale)) paintScenery(scale);
    g = ctx;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    g.drawImage(scenery, 0, 0, width, height);
    ambient(timeInSeconds);
    g.restore();
  };
})();
