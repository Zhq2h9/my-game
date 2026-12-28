// 逻辑和画面分开。每 1/60 秒进行一次输入、移动、判定和结算。
(() => {
  'use strict';

  const GROUND = 600, LEFT = 58, RIGHT = 1222, COST = 40;
  const MAX_CHAIN = 6, BUFFER = 15, STAND_GAP = 108;
  const DT = 1 / 60, DODGE_DELAY = .9, DOUBLE_TAP = 14;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const gain = (f, amount) => { f.energy = Math.min(100, f.energy + amount); };
  const melee = (frames, reach, damage) => ({
    frames, reach, damage, start: Math.round(frames * .31)
  });
  const shot = (frames, speed, r, damage, count = 1) => ({
    frames, speed, r, damage, count, start: Math.round(frames * .45)
  });
  const roster = {
    goku: { height: 270, walk: 350, leap: 946,
      punch: melee(18,112,6), kick: melee(30,148,11), special: shot(39,835,28,17) },
    krillin: { height: 220, walk: 398, leap: 978,
      punch: melee(16,101,5), kick: melee(26,134,10), special: shot(33,1090,17,14) },
    bulma: { height: 258, walk: 365, leap: 920,
      punch: melee(18,108,5), kick: melee(29,145,10), special: shot(39,965,15,9,2) },
    roshi: { height: 234, walk: 313, leap: 924,
      punch: melee(21,110,7), kick: melee(34,148,13), special: shot(44,675,36,20) }
  };

  for (const data of Object.values(roster)) {
    data.launcher = melee(28, data.punch.reach + 12, data.punch.damage + 2);
  }

  function fighter(id, index) {
    return {
      id, index, height: roster[id].height,
      x: index ? 928 : 352, y: GROUND, dir: index ? -1 : 1, vx: 0, vy: 0,
      hp: 100, energy: 50, state: 'idle', stateTime: 0, progress: 0,
      grounded: true, crouching: false, combo: 0, comboTime: 0,
      stun: 0, recoil: 0, breakaway: false, hitVariant: 0, action: null,
      travelDir: 0, travel: 0, dashTap: 0, tapTTL: 0, dashBuffer: 0,
      dodgeBuffer: 0, dodgeCooldown: 0, invulnerable: false, airDash: true,
      chaseWindow: 0, launched: false, chasing: false, slam: false,
      held: {}, jumpBuffer: 0, inputs: [], series: []
    };
  }

  function state(f, next, restart = false) {
    if (next !== f.state || restart) {
      f.state = next;
      f.stateTime = f.progress = 0;
    }
  }

  // 按下的先后顺序有意义，特别是先点两次拳再按腿。命中停顿期间只收输入，不扣时限。
  function read(f, input) {
    if (input.up && !f.held.up) f.jumpBuffer = 9;
    const dir = Number(!!input.right) - Number(!!input.left);
    const pressed = dir && !(dir > 0 ? f.held.right : f.held.left);
    if (dir && input.guard && !f.held.guard && f.grounded && !f.dodgeCooldown) {
      f.dodgeBuffer = dir;
      f.dashBuffer = f.tapTTL = 0;
    } else if (pressed && !input.guard) {
      if (dir === f.dashTap && f.tapTTL > 0) {
        f.dashBuffer = dir;
        f.tapTTL = 0;
      } else {
        f.dashTap = dir;
        f.tapTTL = DOUBLE_TAP;
      }
    }
    for (const move of ['special', 'launcher', 'kick', 'punch']) {
      if (!input[move] || f.held[move]) continue;
      if (f.inputs.length === 2) f.inputs.shift();
      f.inputs.push({move, ttl:BUFFER});
      break;
    }
    f.held = { ...input };
  }

  // 重复同一招在第三段起额外衰减。布尔玛的两发子弹同属一招。
  function damageScale(moves, move) {
    const depth = move === 'special' && moves.at(-1) === 'special' ? moves.length - 1 : moves.length;
    const repeated = moves.at(-1) === move && moves.at(-2) === move;
    return Math.max(.55, 1 - .09 * depth) * (repeated ? .72 : 1);
  }

  function endsJuggle(f, target, move) {
    const start = f.series.indexOf('launcher');
    return target.launched && (move === 'kick' || (start >= 0 && f.series.length - start >= 3));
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
        this.recent = 1.1;
      }
      if (me.chaseWindow > 0 && !me.stun) return {up:true};
      if (me.chasing && !me.stun && !enemy.breakaway && me.series.length) {
        this.wait = 0;
        return me.series.at(-1) === 'punch' ? {kick:true} : {punch:true};
      }
      if (me.stun || me.action) {
        this.wait = 0;
        // 电脑偶尔确认命中后接一招，给玩家保留熟悉防守的空间。
        if (me.action?.hit && me.action.chain === 1 &&
            me.action.frame === me.action.hitFrame + 2 && Math.random() < .38) {
          return me.state === 'punch' ? {kick:true} : {punch:true};
        }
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
        if (r < .14 && !me.dodgeCooldown && gap < 210)
          return plan(.12, {guard:true, [forward]:true});
        if (r < .32) return plan(.5, {guard:true});
        if (r < .53 && gap > 205) return plan(.32, {up:true, [forward]:true});
      }
      if (this.repeats >= 2 && this.last !== 'special' && this.recent > 0 && d < 420) {
        const threat = roster[enemy.id][this.last].reach + 32;
        if (d > threat && me.energy >= COST && this.cooldown <= 0) return attack('special');
        if (enemy.action && d < threat + 65 && enemy.action.frame < enemy.action.start + 5) {
          if (r < .9) return plan(.22, d <= threat + 4 ? {guard:true} : {});
        } else if (d < stats.kick.reach + 29 && this.cooldown < .85) {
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
        if (close && r < .24 && me.grounded) return attack('launcher');
        return attack(close && r < .65 ? 'punch' : 'kick', r > .81);
      }
      if (r < .25) return plan(.3, {guard:true});
      if (r < .49) return plan(.24, {[back]: true});
      if (r < .71 && d > 112) return plan(.14, {[forward]:true});
      return plan(.25, {down:r > .91});
    }
  }

  class Combat {
    constructor(p1Id, p2Id, versusCPU = true, training = false) {
      this.training = training;
      this.ids = [p1Id, p2Id];
      this.versusCPU = versusCPU && !training;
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
      this.phase = this.training ? 'fight' : 'intro';
      if (this.training) for (const f of this.fighters) f.energy = 100;
      this.phaseTime = this.freeze = 0;
      this.timer = 60;
      this.winner = -1;
    }

    emit(type, f, x = f?.x ?? 640, y = f?.y ?? 320, move = '', damage = 0, dir = f?.dir ?? 1, details) {
      this.events.push({type, x, y, dir, player:f?.index ?? -1, move, damage, ...details});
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
      if (!this.training) this.timer = Math.max(0, this.timer - dt);
      if (this.timer < 1e-7) this.timer = 0;
      // 只要对手获得过一帧行动机会，下一击就重新起算。UI 仍可短暂保留上一段的读数。
      if (!b.stun || b.state !== 'hit') a.series.length = 0;
      if (!a.stun || a.state !== 'hit') b.series.length = 0;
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

    travel(f, dir, dodge) {
      const name = dodge ? 'dodge' : 'dash';
      state(f, name, true);
      f.travelDir = dir;
      f.travel = f.duration = dodge ? 18 : f.grounded ? 13 : 11;
      f.crouching = false;
      f.jumpBuffer = 0;
      if (dodge) {
        f.invulnerable = true;
        f.dodgeCooldown = DODGE_DELAY;
      } else if (!f.grounded) {
        f.airDash = false;
        f.vy = -60;
      }
      f.vx = dir * (dodge ? 620 : 900);
      this.emit(name, f, f.x, f.y, name, 0, dir, {air:!f.grounded});
    }

    chase(f, other) {
      // 越晚起跳，初速度越大，使追击者在约 14 帧后接近目标高度。
      f.action = null;
      f.chasing = true;
      f.chaseWindow = f.jumpBuffer = 0;
      f.crouching = f.grounded = false;
      f.vy = clamp(other.vy - (GROUND - other.y) * 60 / 14, -1090, -790);
      f.vx = 0;
      state(f, 'jump');
      this.emit('chase', f);
    }

    step(f, other) {
      const data = roster[f.id], keys = f.held;
      f.stateTime += DT;
      gain(f, 2 * DT);
      if ((f.comboTime -= DT) <= 0) f.combo = 0;
      const dash = f.dashBuffer, dodge = f.dodgeBuffer;
      f.dashBuffer = f.dodgeBuffer = 0;
      if (f.tapTTL) f.tapTTL--;
      f.dodgeCooldown = Math.max(0, f.dodgeCooldown - DT - 1e-9);
      if (f.jumpBuffer) f.jumpBuffer--;
      for (const input of f.inputs) input.ttl--;
      while (f.inputs.length && f.inputs[0].ttl < 0) f.inputs.shift();
      if (f.stun > 0) {
        f.progress = 1 - --f.stun / f.stunLength;
        return;
      }
      f.breakaway = false;
      if (f.chaseWindow > 0) {
        if (f.jumpBuffer && other.launched && !other.breakaway) {
          this.chase(f, other);
          return;
        }
        f.chaseWindow--;
      }
      if (f.travel > 0) {
        f.progress = 1 - --f.travel / f.duration;
        f.invulnerable = f.state === 'dodge' && f.travel >= 8;
        // 冲刺可用攻击打断，闪避后半段留给对方反击。
        const cancel = f.state === 'dash' && f.progress >= .23 && (f.inputs.length || f.jumpBuffer);
        if (f.travel && !cancel) {
          f.vx *= f.progress < .5 ? .98 : .82;
          return;
        }
        f.travel = 0;
        f.vx = 0;
      }
      const action = f.action;
      if (action && ++action.frame < action.end) {
        f.progress = Math.min(1, action.frame / action.frames);
        // 空挥、被挡和终结技必须收招。手动输入优先，长按稍后再自动接下一招。
        if (action.move === 'launcher' || !action.hit || action.finisher || !f.series.length || keys.guard) return;
        const elapsed = action.frame - action.hitFrame;
        if (elapsed >= 2 && (f.inputs.length || elapsed >= (f.state === 'punch' ? 6 : 8))) {
          this.nextAttack(f, other);
        }
        return;
      }
      f.action = null;
      f.dir = other.x >= f.x ? 1 : -1;
      f.crouching = f.grounded && !!keys.down;
      const direction = Number(!!keys.right) - Number(!!keys.left);
      if (f.grounded && dodge && !f.dodgeCooldown) return this.travel(f, dodge, true);
      if (f.grounded && keys.guard) {
        f.vx = 0;
        state(f, 'guard');
        return;
      }
      if (dash && !keys.guard && (f.grounded || f.airDash)) return this.travel(f, dash, false);
      if (f.grounded && f.jumpBuffer) {
        f.jumpBuffer = 0;
        f.crouching = f.grounded = false;
        f.vy = -data.leap;
        f.vx = direction * data.walk * 1.13;
        this.emit('jump', f);
      }
      if (f.grounded) f.vx = f.crouching ? 0 : direction * data.walk;
      else if (direction) f.vx += (direction * data.walk * 1.13 - f.vx) * .085;
      if (this.nextAttack(f,other)) return;
      state(f, !f.grounded ? 'jump' : f.crouching ? 'crouch' : f.vx ? 'walk' : 'idle');
    }

    nextAttack(f, other) {
      const move = f.inputs.shift()?.move || (f.held.kick ? 'kick' : f.held.punch ? 'punch' : null);
      if (!move || (move === 'launcher' && (!f.grounded || other.launched))) return false;
      if (move === 'special' && f.energy < COST) {
        this.emit('empty', f, f.x, f.y - f.height, 'special');
        return false;
      }
      const data = roster[f.id], shot = move === 'special';
      const chain = f.series.length + 1;
      const variant = f.series.filter(a => a === move).length % 2;
      const finisher = shot || chain >= MAX_CHAIN ||
        endsJuggle(f, other, move);
      f.crouching = move !== 'launcher' && f.grounded && !!f.held.down;
      state(f, move, true);
      const a = f.action = {...data[move], move, chain, variant, finisher, frame:0, spent:false, hit:false};
      if (shot) {
        if (!this.training) f.energy -= COST;
        if (chain > 1) {
          a.frames = Math.ceil(a.frames * .75);
          a.start = Math.round(a.frames * .45);
        }
      }
      a.end = a.frames;
      // 衔接命中时才有跟步。距离不足时不动，足够远时整段位移不超过半个身位。
      const gap = (other.x - f.x) * f.dir;
      a.advance = chain > 1 && f.grounded && other.grounded
        ? clamp(gap + other.recoil * f.dir * .1 - data.punch.reach, 0, 54) : 0;
      if (f.grounded) f.vx = 0;
      this.emit(move, f, f.x, f.y - f.height * .5, move, 0, f.dir, {air:!f.grounded});
      return true;
    }

    move(f) {
      const a = f.action;
      const enemy = this.fighters[1-f.index];
      if (f.chasing && enemy.launched && !enemy.breakaway && !f.travel) {
        const distance = (enemy.x - f.x) * f.dir;
        f.vx = f.dir * clamp((distance - 111) * 9, -95, 320);
      }
      const step = a && a.frame < a.start ? a.advance * f.dir / a.start : 0;
      f.x = clamp(f.x + (f.vx + f.recoil) * DT + step, LEFT, RIGHT);
      f.recoil *= .88;
      if (!f.grounded) {
        // 空中冲刺时短暂减小重力，结束后自然下落。
        f.vy += (f.travel ? 285 : 2090) * DT;
        f.y += f.vy * DT;
        if (f.y >= GROUND) {
          f.y = GROUND;
          f.vx = f.vy = 0;
          f.grounded = true;
          f.airDash = true;
          f.chasing = f.launched = false;
          if (f.slam) {
            this.emit('slam', enemy, f.x, f.y, 'kick');
            f.slam = false;
          } else this.emit('land', f);
        }
      }
    }

    separate(a,b) {
      // 按新体型为肩、手和前脚留出空间。腾空时逐步缩小碰撞宽度，允许越过对手。
      const min = clamp((150 - Math.abs(a.y - b.y)) * 1.3, 0, STAND_GAP);
      if (Math.abs(a.x - b.x) >= min) return;
      const [left, right] = a.x <= b.x ? [a,b] : [b,a];
      left.x = clamp((left.x + right.x - min) / 2, LEFT, RIGHT - min);
      right.x = left.x + min;
    }

    strike(f, target, hits) {
      const a = f.action;
      if (!a || a.spent) return;
      const {move, variant} = a, shot = move === 'special', punch = move === 'punch';
      const h = f.height * (f.crouching ? .66 : 1), gap = (target.x - f.x) * f.dir;
      const rise = h * (shot ? .48 : move === 'launcher' ? .66 : punch ? (variant ? .62 : .56) : (variant ? .57 : .45));
      // 衔接过迟时对方可能在本招起手中途恢复行动。保留已起手的姿势，取消末段锁定。
      if (!shot && a.chain > 1 && !f.series.length) {
        a.chain = 1;
        a.finisher = false;
      }
      // 打点和动画用同一组坐标。近身时收肘、屈膝，避免整只手脚穿过对手。
      a.contactX = shot ? 96 : clamp(gap - 19, 58, a.reach);
      a.contactY = !shot && target.crouching && f.grounded && target.grounded
        ? -Math.min(rise, target.height * .51) : -rise;
      if (f.chasing && target.launched && !shot) {
        const center = target.y - target.height * (punch ? .56 : .44);
        a.contactY = clamp(center - f.y, -h * .74, -h * .27);
      }
      if (a.frame < a.start) return;
      const x = f.x + f.dir * a.contactX, y = f.y + a.contactY;
      if (shot) {
        if ((a.frame - a.start) % 7 === 0) {
          this.projectiles.push({id:f.id, owner:f.index, x, y, dir:f.dir,
            speed:a.speed, r:a.r, age:0, damage:a.damage, last:a.count === 1});
          this.emit('launch', f, x, y, move);
          if (--a.count === 0) a.spent = true;
        }
        return;
      }
      if (a.frame >= a.start + (punch ? 4 : 6)) return;
      if (gap < 0 || gap > a.reach + 32 || !this.overlaps(target, y, 20)) return;
      a.spent = true;
      a.hit = target.state !== 'guard';
      a.hitFrame = a.frame;
      hits.push({f,target,move,damage:a.damage,x,y,dir:f.dir,variant});
    }

    overlaps(f,y,r) {
      return !f.invulnerable && !f.breakaway && y - r <= f.y && y + r >= f.y - f.height * (f.crouching ? .61 : .92);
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
          hits.push({f,target,move:'special',damage:p.damage,x:p.x,y:p.y,dir:p.dir,last:p.last});
        }
      }
      this.projectiles = list.filter(p => !p.gone && p.x > -p.r && p.x < 1280 + p.r);
    }

    impact({f,target:t,move,damage:base,x,y,dir,variant=0,last=true}) {
      const block = t.state === 'guard', shot = move === 'special', light = move === 'punch';
      const combo = block ? 0 : f.series.length + 1;
      const air = t.launched;
      const finisher = !block && (shot ? last : combo >= MAX_CHAIN || endsJuggle(f,t,move));
      const lift = !block && !finisher && move === 'launcher';
      const damage = block ? (shot ? 2 : 0) : Math.round(base * damageScale(f.series,move));
      if (!this.training) t.hp = Math.max(0, t.hp - damage);
      t.travel = t.chaseWindow = 0;
      t.chasing = t.invulnerable = false;
      t.vx = 0;
      t.action = null;
      t.stun = t.stunLength = block ? 6 : finisher ? 18 : light ? 22 : 27;
      t.recoil = dir * (block ? 185 : finisher ? 850 : light ? 48 : 78);
      t.breakaway = finisher;
      if (lift) {
        // 挑空只允许一次。起跳追击和空中补拳均沿用真实的受击硬直和命中检测。
        f.chaseWindow = 20;
        t.launched = true;
        t.crouching = t.grounded = false;
        t.stun = t.stunLength = 50;
        t.vy = -915;
        t.recoil = 76 * dir;
      } else if (finisher) {
        t.slam = air;
        t.vy = air ? 930 : -246;
        if (air) {
          t.recoil = dir * 1020;
          t.stun = t.stunLength = 23;
        }
        t.grounded = false;
        if (f.action?.move === move) f.action.end = Math.max(f.action.end, f.action.frame + t.stun + 4);
      } else if (air && !block) {
        // 空中轻拳延长滞空，限制上浮高度，第三记空中攻击强制收尾。
        t.vy = -clamp(200 + (t.y - 450)*2, 85, 470);
        t.stun = t.stunLength = 28;
        if (f.chasing) f.vy = t.vy - clamp((f.y - t.y - 20)*5, -350, 425);
      }
      if (f.action?.move === move && finisher) f.action.finisher = true;
      if ((finisher || block) && (dir > 0 ? RIGHT - t.x : t.x - LEFT) < 72 &&
          Math.abs(f.x-t.x) < 180) f.recoil = -dir * (finisher ? 690 : 185);
      if (!shot) gain(f, block ? 3 : light ? 7 : 10);
      gain(t, block ? 4 : 6);
      if (!block) {
        t.inputs.length = t.jumpBuffer = 0;
        t.hitVariant = !finisher && (move === 'kick' || (light && variant)) ? 1 : 0;
        state(t, 'hit', true);
        t.series.length = 0;
        t.combo = 0;
        f.series.push(move);
        f.combo = combo;
        f.comboTime = .73;
      }
      this.emit(block ? 'block' : 'hit', f, x, y, move, damage, dir, {combo,finisher,variant,air});
      this.freeze = Math.max(this.freeze, DT * (block ? 2 : finisher ? 7 : light ? 3 : shot ? 4 : 5));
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
        f.chasing = f.launched = f.slam = f.crouching = f.invulnerable = false;
        f.travel = f.chaseWindow = 0;
        if (won) f.recoil = 0;
        state(f, won ? 'win' : this.winner === -1 && f.hp ? 'idle' : 'ko', true);
      }
      this.emit('ko', this.fighters[this.winner]);
    }
  }

  Combat.DODGE_DELAY = DODGE_DELAY;
  window.Combat = Combat;
})();
