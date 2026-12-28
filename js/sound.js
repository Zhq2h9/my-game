// 用音高滑动、包络和带通噪声合成音效，不需要下载音频。
(() => {
  'use strict';

  let ctx, mix, volume, noiseBuffer, enabled = true;
  const last = new Map();
  const level = .68;

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        ctx = new Audio();
        last.clear();
        mix = ctx.createDynamicsCompressor();
        mix.threshold.value = -12;
        mix.knee.value = 8;
        mix.ratio.value = 6;
        mix.attack.value = .003;
        mix.release.value = .14;
        volume = ctx.createGain();
        volume.gain.value = enabled ? level : 0;
        mix.connect(volume);
        volume.connect(ctx.destination);
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running' && ctx.resume) ctx.resume()?.catch(() => {});
    } catch {
      // 嵌入式浏览器可能限制音频，游戏仍可正常操作。
      ctx = null;
    }
  }

  function enable(on) {
    enabled = !!on;
    if (!ctx || ctx.state === 'closed') return;
    volume.gain.setTargetAtTime(enabled ? level : 0, ctx.currentTime, .006);
  }

  function voice(source, out, pitch, time, from, to, length, power, attack) {
    const env = ctx.createGain();
    const end = time + length;
    pitch.setValueAtTime(from, time);
    pitch.exponentialRampToValueAtTime(to, end);
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(power, time + attack);
    env.gain.exponentialRampToValueAtTime(power * .24, time + attack + (length - attack) * .43);
    env.gain.exponentialRampToValueAtTime(.0001, end);
    out.connect(env);
    env.connect(mix);
    source.start(time);
    source.stop(end);
  }

  function tone(t, from, to, length, power, type = 'sine', attack = .004) {
    const osc = ctx.createOscillator();
    osc.type = type;
    voice(osc, osc, osc.frequency, t, from, to, length, power, attack);
  }

  function air(t, from, to, length, power, attack = .003) {
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = .72;
    noise.connect(band);
    voice(noise, band, band.frequency, t, from, to, length, power, attack);
  }

  function thump(t, power) {
    tone(t, 158, 41, .22, power);
    tone(t, 285, 80, .09, power * .55, 'triangle');
    air(t, 960, 190, .13, power * .85);
  }

  function bell(t, hz, power) {
    tone(t, hz, hz, .85, power);
    tone(t, hz * 2.71, hz * 2.68, .48, power * .4);
    tone(t, hz * 4.13, hz * 4.1, .28, power * .2);
    air(t, 3800, 1650, .085, power);
  }

  function melody(t, notes, step, length) {
    notes.forEach((hz, i) => {
      const start = t + step * i;
      tone(start, hz, hz, length, .21, 'triangle');
      tone(start, hz / 2, hz / 2, length + .055, .13);
    });
  }

  const cues = {
    select(t) {
      tone(t, 510, 715, .09, .15, 'triangle');
      tone(t + .04, 880, 880, .13, .12);
      air(t, 2200, 1000, .055, .18);
    },
    start(t) {
      thump(t, .36);
      melody(t, [294, 440, 587, 880], .065, .26);
      air(t, 480, 3200, .36, .22, .16);
    },
    pause(t) { melody(t, [587, 440], .08, .18); },
    victory(t) {
      thump(t, .41);
      melody(t, [392, 494, 587, 784, 587, 988], .115, .35);
      bell(t + .77, 392, .23);
      melody(t + .77, [587, 784, 1175], .022, .76);
      tone(t + .77, 196, 196, .9, .21);
    },
    round(t) { bell(t, 293.66, .24); },
    fight(t) {
      thump(t, .48);
      air(t, 3000, 190, .46, .51);
      bell(t + .045, 392, .23);
    },
    jump(t) {
      air(t, 520, 2800, .22, .35, .045);
      tone(t, 126, 490, .21, .105, 'sine', .028);
    },
    land(t) {
      thump(t, .19);
      air(t + .028, 1300, 410, .16, .23);
    },
    dash(t) {
      air(t, 720, 4600, .08, .38, .025);
      air(t + .03, 3800, 360, .19, .50, .018);
      tone(t, 155, 55, .13, .16, 'sine', .015);
    },
    dodge(t) {
      air(t, 5000, 850, .21, .37, .024);
      tone(t + .018, 900, 170, .19, .065, 'sine', .024);
      air(t + .095, 800, 3100, .13, .2, .022);
    },
    launcher(t) {
      air(t, 240, 2900, .26, .56, .074);
      tone(t + .02, 66, 350, .18, .17, 'triangle', .05);
    },
    chase(t) {
      thump(t, .22);
      air(t + .015, 320, 4200, .32, .54, .075);
      tone(t + .035, 118, 690, .28, .085, 'sine', .03);
    },
    slam(t) {
      thump(t, .61);
      tone(t + .03, 96, 37, .4, .29);
      air(t, 1900, 140, .31, .65);
      // 碎石先后落地。
      for (const delay of [.07, .15, .21, .27]) {
        air(t + delay, 5000 - 8200 * delay, 960, .052, .29 - delay * .67);
      }
    },
    punch(t) {
      air(t, 2700, 365, .15, .42, .038);
      tone(t + .02, 218, 86, .1, .115, 'triangle');
    },
    kick(t) {
      air(t, 1660, 160, .26, .55, .085);
      air(t + .045, 3500, 510, .19, .21, .052);
      tone(t + .035, 180, 53, .21, .19, 'triangle', .048);
    },
    hit(t, event = {}) {
      const heavy = event.finisher || event.move === 'kick' || event.move === 'launcher';
      const pitch = 1 + (event.variant || 0) * .12 + (event.air ? .17 : 0);
      thump(t, heavy ? .62 : .45);
      air(t, 3300 * pitch, 600, .10, .72);
      air(t + .022, 1560, 160, heavy ? .26 : .14, heavy ? .5 : .33);
      tone(t + .012, 438 * pitch, 72, .08, .18, 'triangle');
      if (event.finisher) {
        tone(t + .04, 121, 43, .36, .28);
        air(t + .064, 2650, 250, .25, .33);
      }
    },
    block(t) {
      thump(t, .23);
      air(t, 4600, 1600, .12, .48);
      tone(t, 760, 730, .21, .16);
      tone(t + .009, 1290, 1250, .15, .10);
    },
    special(t) {
      air(t, 390, 2500, .3, .29, .21);
      tone(t, 140, 560, .29, .23, 'triangle', .22);
      tone(t, 207, 847, .31, .105, 'sine', .225);
    },
    launch(t) {
      thump(t, .37);
      air(t, 2760, 290, .53, .61);
      tone(t, 673, 84, .44, .16, 'triangle');
      tone(t + .033, 512, 82, .48, .12);
    },
    clash(t) {
      thump(t, .45);
      air(t, 3800, 260, .38, .59);
      bell(t + .028, 518, .185);
      air(t + .058, 1000, 2150, .34, .28);
    },
    ko(t) {
      thump(t + .065, .48);
      air(t + .055, 1520, 94, .75, .55);
      tone(t + .06, 156, 52, .91, .38, 'triangle');
      tone(t + .1, 232, 78, .84, .175);
    },
    empty(t) { melody(t, [220, 165], .075, .12); }
  };

  function play(name, event) {
    if (!enabled || !ctx || ctx.state === 'closed' ||
        !Object.prototype.hasOwnProperty.call(cues, name)) return;
    const t = ctx.currentTime + .005;
    // 双方同时出拳等情况只播放一次相同的音效。
    if (t - last.get(name) < .035) return;
    last.set(name, t);
    cues[name](t, event);
  }

  window.SFX = { unlock, enable, play };
})();
