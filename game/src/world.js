// Tidebreak Duel — the fight simulation: two fighters, projectiles, rounds and the winner.
// Pure logic with no canvas access, so screenshot scenes can step the real rules forward.
import { FIGHTER, FLOOR_Y, MOVES, ROUND_SECONDS, ROUNDS_TO_WIN, WALL } from './config.js';

export const EV_HIT = 1;
export const EV_BLOCK = 2;
export const EV_KO = 4;
export const EV_ROUND = 8;

function makeFighter(cast, x, facing) {
  return {
    cast, x, y: FLOOR_Y, vx: 0, vy: 0, facing,
    health: FIGHTER.maxHealth, ghost: FIGHTER.maxHealth, meter: 20,
    state: 'idle', stateT: 0, move: null, moveHitDone: false,
    blocking: false, crouching: false, grounded: true,
    combo: 0, comboT: 0, wins: 0, flash: 0, walkPhase: 0,
  };
}

export class World {
  constructor() { this.resetMatch(); }

  resetMatch() {
    this.fighters = [makeFighter(0, 250, 1), makeFighter(1, 710, -1)];
    this.projectiles = [];
    this.sparks = [];
    this.floaters = [];
    this.round = 1;
    this.phase = 'intro'; // intro | fight | ko | matchover
    this.phaseT = 0;
    this.timer = ROUND_SECONDS;
    this.winner = -1;
    this.roundWinner = -1;
    this.lastMove = null; // { who, move } for the HUD move toast
    this.shake = 0;
    this.hitstop = 0;
    this.time = 0;
    this.events = [];
  }

  resetRound() {
    const wins = this.fighters.map((f) => f.wins);
    const meters = this.fighters.map((f) => f.meter);
    this.fighters = [makeFighter(0, 250, 1), makeFighter(1, 710, -1)];
    this.fighters[0].wins = wins[0]; this.fighters[1].wins = wins[1];
    this.fighters[0].meter = meters[0]; this.fighters[1].meter = meters[1];
    this.projectiles = []; this.sparks = []; this.floaters = [];
    this.phase = 'intro'; this.phaseT = 0; this.timer = ROUND_SECONDS;
    this.roundWinner = -1; this.lastMove = null; this.hitstop = 0; this.shake = 0;
  }

  // input: { left, right, jump, block, jab, kick, bolt, surge, dash } booleans (pressed edges pre-filtered by caller for attacks)
  step(dt, inputs) {
    this.events = [];
    if (this.hitstop > 0) { this.hitstop -= dt; return this.events; }
    this.time += dt;
    this.phaseT += dt;
    this.shake = Math.max(0, this.shake - dt * 26);

    if (this.phase === 'intro' && this.phaseT > 1.1) { this.phase = 'fight'; this.phaseT = 0; }
    if (this.phase === 'ko' && this.phaseT > 2.2) {
      if (this.winner >= 0) { this.phase = 'matchover'; this.phaseT = 0; }
      else { this.round += 1; this.resetRound(); }
    }
    if (this.phase === 'fight') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 0;
        const [a, b] = this.fighters;
        this.endRound(a.health === b.health ? (a.meter >= b.meter ? 0 : 1) : (a.health > b.health ? 0 : 1), false);
      }
    }

    const canAct = this.phase === 'fight';
    for (let i = 0; i < 2; i += 1) {
      this.stepFighter(i, dt, canAct ? inputs[i] : EMPTY);
    }
    this.stepProjectiles(dt);
    this.resolveHits();
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 900 * dt; }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
    for (const f of this.floaters) { f.t += dt; f.y -= 46 * dt; }
    this.floaters = this.floaters.filter((f) => f.t < 0.85);
    for (const f of this.fighters) {
      f.flash = Math.max(0, f.flash - dt * 6);
      f.ghost += (f.health - f.ghost) * Math.min(1, dt * 2.2);
      if (f.comboT > 0) { f.comboT -= dt; if (f.comboT <= 0) f.combo = 0; }
    }
    return this.events;
  }

  stepFighter(i, dt, input) {
    const f = this.fighters[i];
    const foe = this.fighters[1 - i];
    f.stateT += dt;
    const busy = f.state === 'attack' || f.state === 'hit' || f.state === 'ko';
    f.blocking = false; f.crouching = false;

    if (!busy) {
      f.facing = foe.x >= f.x ? 1 : -1;
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (input.block && f.grounded) { f.blocking = true; f.crouching = true; f.vx = 0; f.state = 'block'; }
      else if (input.jump && f.grounded) { f.vy = -FIGHTER.jumpVel; f.grounded = false; f.state = 'jump'; f.stateT = 0; }
      else if (input.dash && f.grounded) { f.vx = f.facing * FIGHTER.dashSpeed; f.state = 'dash'; f.stateT = 0; }
      else {
        f.vx = dir * FIGHTER.walk * (f.grounded ? 1 : 0.82);
        f.state = !f.grounded ? 'jump' : dir !== 0 ? 'walk' : 'idle';
        if (dir !== 0 && f.grounded) f.walkPhase += dt * 11;
      }
      const want = input.surge && f.meter >= MOVES.surge.meterCost ? 'surge'
        : input.jab ? 'jab' : input.kick ? 'kick' : input.bolt ? 'bolt' : null;
      if (want) this.startMove(i, want);
    } else if (f.state === 'attack') {
      const m = MOVES[f.move];
      const total = m.startup + m.active + m.recovery;
      f.vx *= 0.8;
      if (m.projectile && !f.moveHitDone && f.stateT >= m.startup) {
        f.moveHitDone = true;
        this.projectiles.push({
          owner: i, x: f.x + f.facing * 44, y: f.y - 86,
          vx: f.facing * m.boltSpeed, damage: m.damage, surge: !!m.surge,
          push: m.push, stun: m.stun, life: 1.6,
        });
        this.events.push({ type: 'cast', who: i, surge: !!m.surge });
      }
      if (f.stateT >= total) { f.state = 'idle'; f.stateT = 0; f.move = null; }
    } else if (f.state === 'hit') {
      f.vx *= 0.86;
      if (f.stateT >= f.stunLeft) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'ko') {
      f.vx *= 0.9;
    }
    if (f.state === 'dash' && f.stateT > 0.18) { f.state = 'idle'; f.stateT = 0; }

    f.vy += FIGHTER.gravity * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR_Y) { f.y = FLOOR_Y; f.vy = 0; f.grounded = true; }
    f.x = Math.max(WALL.left, Math.min(WALL.right, f.x));
    // Bodies cannot pass through each other.
    const gap = foe.x - f.x;
    if (Math.abs(gap) < FIGHTER.width && Math.abs(foe.y - f.y) < 90) {
      const push = (FIGHTER.width - Math.abs(gap)) / 2 * Math.sign(gap || 1);
      f.x -= push; foe.x += push;
      f.x = Math.max(WALL.left, Math.min(WALL.right, f.x));
      foe.x = Math.max(WALL.left, Math.min(WALL.right, foe.x));
    }
  }

  startMove(i, key) {
    const f = this.fighters[i];
    const m = MOVES[key];
    f.state = 'attack'; f.stateT = 0; f.move = key; f.moveHitDone = false;
    if (m.surge) f.meter -= m.meterCost;
    this.lastMove = { who: i, move: key, t: 0 };
    this.events.push({ type: 'move', who: i, move: key });
  }

  stepProjectiles(dt) {
    for (const p of this.projectiles) {
      p.x += p.vx * dt; p.life -= dt;
      if (p.x < WALL.left - 30 || p.x > WALL.right + 30) p.life = 0;
    }
    // Opposing bolts cancel each other out with a spark burst.
    const [a, b] = this.projectiles;
    if (a && b && a.owner !== b.owner && Math.abs(a.x - b.x) < 26 && Math.abs(a.y - b.y) < 30) {
      a.life = 0; b.life = 0;
      this.burst((a.x + b.x) / 2, a.y, '#ffffff', 12);
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);
  }

  resolveHits() {
    if (this.phase !== 'fight') return;
    for (let i = 0; i < 2; i += 1) {
      const atk = this.fighters[i];
      const def = this.fighters[1 - i];
      if (def.state === 'ko') continue;
      if (atk.state === 'attack' && !atk.moveHitDone) {
        const m = MOVES[atk.move];
        if (!m.projectile && atk.stateT >= m.startup && atk.stateT <= m.startup + m.active) {
          const reachX = atk.x + atk.facing * (FIGHTER.width / 2 + m.reach);
          const near = atk.facing > 0 ? def.x - FIGHTER.width / 2 <= reachX && def.x > atk.x
            : def.x + FIGHTER.width / 2 >= reachX && def.x < atk.x;
          const heightOk = Math.abs((def.y - 60) - (atk.y - 60)) < 105;
          if (near && heightOk) { atk.moveHitDone = true; this.applyHit(i, m.damage, m.push, m.stun, m.meter, atk.move); }
        }
      }
    }
    for (const p of this.projectiles) {
      const def = this.fighters[1 - p.owner];
      if (def.state === 'ko') continue;
      if (Math.abs(p.x - def.x) < FIGHTER.width / 2 + 12 && p.y > def.y - FIGHTER.height && p.y < def.y) {
        p.life = 0;
        this.applyHit(p.owner, p.damage, p.push, p.stun, 5, p.surge ? 'surge' : 'bolt');
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);
  }

  applyHit(attackerIndex, damage, push, stun, meterGain, moveKey) {
    const atk = this.fighters[attackerIndex];
    const def = this.fighters[1 - attackerIndex];
    const hx = def.x - atk.facing * 20;
    const hy = def.y - 78;
    if (def.blocking && def.grounded) {
      def.health = Math.max(1, def.health - 1);
      def.vx = atk.facing * push * 0.45;
      atk.meter = Math.min(FIGHTER.maxMeter, atk.meter + 3);
      this.burst(hx, hy, '#9be7ff', 6);
      this.floaters.push({ x: def.x, y: def.y - 140, text: 'BLOCK', color: '#9be7ff', t: 0 });
      this.events.push({ type: 'block', who: attackerIndex });
      return;
    }
    def.health = Math.max(0, def.health - damage);
    def.flash = 1;
    def.vx = atk.facing * push;
    if (!def.grounded) def.vy = Math.min(def.vy, -160);
    atk.meter = Math.min(FIGHTER.maxMeter, atk.meter + meterGain);
    atk.combo += 1; atk.comboT = 1.1;
    this.hitstop = damage >= 11 ? 0.055 : 0.03;
    this.shake = Math.min(9, 2 + damage * 0.45);
    this.burst(hx, hy, atk.cast === 0 ? '#ffe066' : '#ff9ecb', damage >= 11 ? 14 : 9);
    this.floaters.push({ x: def.x, y: def.y - 148, text: `-${damage}`, color: '#ffffff', t: 0 });
    this.events.push({ type: 'hit', who: attackerIndex, damage, move: moveKey });
    if (def.health <= 0) {
      def.state = 'ko'; def.stateT = 0; def.vx = atk.facing * 260; def.vy = -320; def.grounded = false;
      this.endRound(attackerIndex, true);
    } else {
      def.state = 'hit'; def.stateT = 0; def.stunLeft = stun; def.move = null;
    }
  }

  endRound(winnerIndex, byKo) {
    if (this.phase === 'ko' || this.phase === 'matchover') return;
    this.roundWinner = winnerIndex;
    this.fighters[winnerIndex].wins += 1;
    if (this.fighters[winnerIndex].wins >= ROUNDS_TO_WIN) this.winner = winnerIndex;
    this.phase = 'ko'; this.phaseT = 0;
    this.events.push({ type: byKo ? 'ko' : 'timeup', who: winnerIndex });
  }

  burst(x, y, color, count) {
    for (let n = 0; n < count; n += 1) {
      const a = (n / count) * Math.PI * 2 + (n % 3) * 0.4;
      const sp = 90 + (n % 5) * 46;
      this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t: 0, life: 0.32 + (n % 4) * 0.05, color });
    }
  }
}

const EMPTY = { left: false, right: false, jump: false, block: false, jab: false, kick: false, bolt: false, surge: false, dash: false };
