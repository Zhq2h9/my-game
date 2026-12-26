// 逻辑和画面分开。每 1/60 秒进行一次输入、移动、判定和结算。
(() => {
  'use strict';

  const GROUND = 600, LEFT = 58, RIGHT = 1222, COST = 40;
  const DT = 1 / 60;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const gain = (f, amount) => { f.energy = Math.min(100, f.energy + amount); };
  const melee = (frames, reach, damage) => ({
    frames, reach, damage, start: Math.round(frames * .31)
  });
  const shot = (frames, speed, r, damage, count = 1) => ({
    frames, speed, r, damage, count, start: Math.round(frames * .45)
  });
  const roster = {
    goku: { height: 240, walk: 350, leap: 946,
      punch: melee(18,112,6), kick: melee(30,148,11), special: shot(39,835,28,17) },
    krillin: { height: 196, walk: 398, leap: 978,
      punch: melee(16,101,5), kick: melee(26,134,10), special: shot(33,1090,17,14) },
    bulma: { height: 230, walk: 365, leap: 920,
      punch: melee(18,108,5), kick: melee(29,145,10), special: shot(39,965,15,9,2) },
    roshi: { height: 213, walk: 313, leap: 924,
      punch: melee(21,110,7), kick: melee(34,148,13), special: shot(44,675,36,20) }
  };

  function fighter(id, index) {
    return {
      id, index, height: roster[id].height,
      x: index ? 928 : 352, y: GROUND, dir: index ? -1 : 1, vx: 0, vy: 0,
      hp: 100, energy: 50, state: 'idle', stateTime: 0, progress: 0,
      grounded: true, crouching: false, combo: 0, comboTime: 0,
      stun: 0, recoil: 0, action: null, held: {}, pending: {}
    };
  }

  function state(f, next, restart = false) {
    if (next !== f.state || restart) {
      f.state = next;
      f.stateTime = f.progress = 0;
    }
  }

  // 记录短按，在出招收尾和打击停顿期间也能提前输入下一招。
  function read(f, input) {
    for (const name of ['punch', 'kick', 'special', 'up']) {
      if (input[name] && !f.held[name]) f.pending[name] = 9;
    }
    f.held = { ...input };
  }

  // 电脑每隔一段时间选择一个意图，只在未受控时出招。
  class Rival {
    constructor() {
      this.wait = 0;
      this.cooldown = .65;
      this.plan = {};
      this.noticed = new WeakSet();
      this.repeats = 0;
      this.recent = 0;
    }

    choose(game) {
      const [enemy, me] = game.fighters;
      this.cooldown -= DT;
      // 连续看见同一招时，尝试等对手收招再反击。
      this.recent -= DT;
      if (enemy.action && this.seen !== enemy.action) {
        this.seen = enemy.action;
        this.repeats = this.recent > 0 && this.last === enemy.state ? this.repeats + 1 : 1;
        this.last = enemy.state;
        this.recent = .85;
      }
      if (me.stun || me.action) {
        this.wait = 0;
        return {};
      }
      if ((this.wait -= DT) > 0) return this.plan;
      const stats = roster[me.id], d = Math.abs(me.x - enemy.x);
      const forward = me.x < enemy.x ? 'right' : 'left';
      const back = forward === 'right' ? 'left' : 'right';
      const r = Math.random();
      const plan = (duration, keys) => {
        this.wait = duration;
        this.plan = keys;
        return keys;
      };
      const attack = (key, low = false) => {
        this.cooldown = 1.12 + Math.random() * 1.05;
        return plan(.1, { [key]: true, down: low });
      };
      for (const p of game.projectiles) {
        const gap = (me.x - p.x) * p.dir;
        if (p.owner === me.index || gap < 0 || gap > 335 || this.noticed.has(p)) continue;
        this.noticed.add(p);
        if (r < .32) return plan(.5, {guard:true});
        if (r < .53 && gap > 205) return plan(.32, {up:true, [forward]:true});
      }
      if (this.repeats >= 3 && this.last !== 'special' && this.recent > 0 && d < 420) {
        const threat = roster[enemy.id][this.last].reach + 32;
        if (d > threat && me.energy >= COST && this.cooldown <= 0) return attack('special');
        if (enemy.action && d < threat + 65 && enemy.action.frame < enemy.action.start + 5) {
          if (r < .74) return plan(.16, d <= threat ? {guard:true} : {});
        } else if (d < stats.kick.reach + 29 && this.cooldown < .65) {
          return attack(d < stats.punch.reach + 29 ? 'punch' : 'kick');
        } else if (d > stats.kick.reach + 25) return plan(.1, {[forward]:true});
      }
      if (this.cooldown <= 0 && me.energy >= COST && d < 700 && d > 175 &&
          r < (me.id === 'bulma' ? .43 : .23)) return attack('special');
      if (d > stats.kick.reach + 18) {
        if (r > .87 && d < 430 && me.grounded) return plan(.32, {up:true,[forward]:true});
        return plan(.16, {[forward]: true});
      }
      if (enemy.action && enemy.action.frame >= 3 && r < .38) return plan(.35, {guard:true});
      if (this.cooldown <= 0 && me.y - enemy.y < 142) {
        if (r < .1 && me.energy >= COST) return attack('special');
        const close = d < stats.punch.reach + 25;
        return attack(close && r < .65 ? 'punch' : 'kick', r > .81);
      }
      if (r < .25) return plan(.3, {guard:true});
      if (r < .49) return plan(.24, {[back]: true});
      if (r < .71 && d > 112) return plan(.14, {[forward]:true});
      return plan(.25, {down:r > .91});
    }
  }

  class Combat {
    constructor(p1Id, p2Id, versusCPU = true) {
      this.ids = [p1Id, p2Id];
      this.versusCPU = versusCPU;
      this.events = [];
      this.round = 0;
      this.wins = [0, 0];
      this.startRound();
    }

    startRound() {
      this.round++;
      this.fighters = this.ids.map(fighter);
      this.cpu = this.versusCPU ? new Rival() : null;
      this.projectiles = [];
      this.phase = 'intro';
      this.phaseTime = this.freeze = 0;
      this.timer = 60;
      this.winner = -1;
    }

    emit(type, f, x = f?.x ?? 640, y = f?.y ?? 320, move = '', damage = 0, dir = f?.dir ?? 1) {
      this.events.push({type, x, y, dir, player:f?.index ?? -1, move, damage});
    }

    update(dt, inputs = []) {
      this.events.length = 0;
      this.phaseTime += dt;
      if (this.phase === 'over') return;
      if (this.phase === 'intro') {
        if (this.phaseTime <= dt) this.emit('round');
        if (this.phaseTime >= 1.1 && this.phaseTime - dt < 1.1) this.emit('fight');
        if (this.phaseTime >= 1.65 - 1e-7) {
          this.phase = 'fight';
          this.phaseTime = 0;
        }
        return;
      }
      if (this.phase === 'ko') {
        for (const f of this.fighters) {
          f.stateTime += dt;
          f.progress = Math.min(1, f.stateTime / .46);
          this.move(f);
        }
        if (this.phaseTime >= 2.1 - 1e-7) {
          if (this.wins.includes(2)) {
            this.phase = 'over';
            this.phaseTime = 0;
          } else this.startRound();
        }
        return;
      }

      const [a,b] = this.fighters;
      read(a, inputs[0] || {});
      if (!this.cpu) read(b, inputs[1] || {});
      if (this.freeze > 0) {
        this.freeze = Math.max(0, this.freeze - dt - 1e-9);
        return;
      }
      if (this.cpu) read(b, this.cpu.choose(this));
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer < 1e-7) this.timer = 0;
      this.step(a,b);
      this.step(b,a);
      this.move(a);
      this.move(b);
      this.separate(a,b);

      // 同一帧的命中先汇总再结算，允许双方同时命中或双倒。
      const hits = [];
      this.strike(a,b,hits);
      this.strike(b,a,hits);
      this.bullets(hits);
      for (const hit of hits) this.impact(hit);
      if (!a.hp || !b.hp || !this.timer) this.finish();
    }

    step(f, other) {
      const data = roster[f.id], keys = f.held, q = f.pending;
      f.stateTime += DT;
      gain(f, 2 * DT);
      if ((f.comboTime -= DT) <= 0) f.combo = 0;
      for (const k in q) if (q[k]) q[k]--;
      if (f.stun > 0) {
        f.progress = 1 - --f.stun / f.stunLength;
        return;
      }
      const action = f.action;
      if (action && ++action.frame < action.frames) {
        f.progress = action.frame / action.frames;
        // 命中后允许拳接踢、拳脚接必杀，空挥或被挡时需完整收招。
        if (!action.hit || f.progress < .39) return;
        if (q.special && f.energy >= COST) return this.attack(f, 'special');
        if (q.kick && f.state === 'punch') return this.attack(f, 'kick');
        return;
      }
      f.action = null;
      f.dir = other.x >= f.x ? 1 : -1;
      f.crouching = f.grounded && !!keys.down;
      const direction = Number(!!keys.right) - Number(!!keys.left);
      if (f.grounded && keys.guard) {
        f.vx = 0;
        state(f, 'guard');
        return;
      }
      if (f.grounded && q.up) {
        q.up = 0;
        f.crouching = f.grounded = false;
        f.vy = -data.leap;
        f.vx = direction * data.walk * 1.13;
        this.emit('jump', f);
      }
      if (f.grounded) f.vx = f.crouching ? 0 : direction * data.walk;
      else if (direction) f.vx += (direction * data.walk * 1.13 - f.vx) * .085;
      if (q.special) {
        q.special = 0;
        if (f.energy >= COST) return this.attack(f, 'special');
        this.emit('empty', f, f.x, f.y - f.height, 'special');
      }
      if (q.kick || q.punch) return this.attack(f, q.kick ? 'kick' : 'punch');
      if (keys.kick || keys.punch) return this.attack(f, keys.kick ? 'kick' : 'punch');
      state(f, !f.grounded ? 'jump' : f.crouching ? 'crouch' : f.vx ? 'walk' : 'idle');
    }

    attack(f, move) {
      state(f, move, true);
      f.action = {...roster[f.id][move], frame:0, spent:false, hit:false};
      f.pending[move] = 0;
      if (move === 'special') f.energy -= COST;
      if (f.grounded) f.vx = 0;
      this.emit(move, f, f.x, f.y - f.height * .5, move);
    }

    move(f) {
      f.x = clamp(f.x + (f.vx + f.recoil) * DT, LEFT, RIGHT);
      f.recoil *= .88;
      if (!f.grounded) {
        f.vy += 2090 * DT;
        f.y += f.vy * DT;
        if (f.y >= GROUND) {
          f.y = GROUND;
          f.vx = f.vy = 0;
          f.grounded = true;
          this.emit('land', f);
        }
      }
    }

    separate(a,b) {
      // 足够高时才能飞越对手，落地时逐渐恢复站位间距。
      const min = clamp((150 - Math.abs(a.y - b.y)) * 1.3, 0, 76);
      if (Math.abs(a.x - b.x) >= min) return;
      const [left, right] = a.x <= b.x ? [a,b] : [b,a];
      left.x = clamp((left.x + right.x - min) / 2, LEFT, RIGHT - min);
      right.x = left.x + min;
    }

    strike(f, target, hits) {
      const a = f.action;
      if (!a || a.spent || a.frame < a.start) return;
      const move = f.state, h = f.height * (f.crouching ? .66 : 1);
      if (move === 'special') {
        if ((a.frame - a.start) % 7 === 0) {
          const x = f.x + f.dir * 96, y = f.y - h * .48;
          this.projectiles.push({id:f.id, owner:f.index, x, y, dir:f.dir,
            speed:a.speed, r:a.r, age:0, damage:a.damage});
          this.emit('launch', f, x, y, move);
          if (--a.count === 0) a.spent = true;
        }
        return;
      }
      if (a.frame >= a.start + (move === 'punch' ? 4 : 6)) return;
      const y = f.y - h * (move === 'punch' ? .56 : .45);
      const gap = (target.x - f.x) * f.dir;
      if (gap < 0 || gap > a.reach + 32 || !this.overlaps(target, y, 20)) return;
      a.spent = true;
      a.hit = target.state !== 'guard';
      hits.push({f,target,move,damage:a.damage,x:target.x-f.dir*24,y,dir:f.dir});
    }

    overlaps(f,y,r) {
      return y - r <= f.y && y + r >= f.y - f.height * (f.crouching ? .61 : .92);
    }

    bullets(hits) {
      const list = this.projectiles;
      if (!list.length) return;
      for (const p of list) {
        if (p.age) p.x += p.speed * p.dir * DT;
        p.age += DT;
      }
      for (const p of list) {
        if (p.gone) continue;
        const other = list.find(b => !b.gone && b.owner !== p.owner &&
          Math.hypot(p.x-b.x,p.y-b.y) <= p.r+b.r);
        const f = this.fighters[p.owner], target = this.fighters[1-p.owner];
        if (other) {
          p.gone = other.gone = true;
          this.emit('clash', f, (p.x+other.x)/2, (p.y+other.y)/2, 'special', 0, p.dir);
          this.freeze = 3 * DT;
        } else if (Math.abs(target.x - p.x) <= 32 + p.r && this.overlaps(target,p.y,p.r)) {
          p.gone = true;
          hits.push({f,target,move:'special',damage:p.damage,x:p.x,y:p.y,dir:p.dir});
        }
      }
      this.projectiles = list.filter(p => !p.gone && p.x > -p.r && p.x < 1280 + p.r);
    }

    impact({f,target:t,move,damage:base,x,y,dir}) {
      const block = t.state === 'guard', shot = move === 'special', light = move === 'punch';
      const damage = block ? (shot ? 2 : 0) : base;
      t.hp = Math.max(0, t.hp - damage);
      t.vx = 0;
      t.action = null;
      t.stun = t.stunLength = block ? 6 : light ? 14 : shot ? 23 : 20;
      t.recoil = dir * (block ? 185 : light ? 290 : shot ? 840 : 570);
      if (!shot && (dir > 0 ? RIGHT - t.x : t.x - LEFT) < 35) f.recoil = -dir * 310;
      if (!shot) gain(f, block ? 3 : light ? 7 : 10);
      gain(t, block ? 4 : 6);
      if (!block) {
        state(t, 'hit', true);
        t.combo = 0;
        f.combo++;
        f.comboTime = .73;
      }
      this.emit(block ? 'block' : 'hit', f, x, y, move, damage, dir);
      this.freeze = Math.max(this.freeze, DT * (block ? 2 : light ? 3 : shot ? 6 : 5));
    }

    finish() {
      const [a,b] = this.fighters;
      this.winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
      if (this.winner !== -1) this.wins[this.winner]++;
      this.phase = 'ko';
      this.phaseTime = this.freeze = 0;
      this.projectiles.length = 0;
      for (const f of this.fighters) {
        const won = f.index === this.winner;
        f.vx = 0;
        f.action = null;
        f.crouching = false;
        if (won) f.recoil = 0;
        state(f, won ? 'win' : this.winner === -1 && f.hp ? 'idle' : 'ko', true);
      }
      this.emit('ko', this.fighters[this.winner]);
    }
  }

  window.Combat = Combat;
})();
