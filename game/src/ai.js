// Tidebreak Duel — a simple solo opponent: it reads distance bands and picks the move
// whose range fits, blocks sometimes, and spends a full meter on a Surge.
import { MOVES } from './config.js';

export class Ai {
  constructor() { this.thinkT = 0; this.plan = 'approach'; this.seed = 7; }

  rand() { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed / 2147483648; }

  input(world, dt) {
    const me = world.fighters[1];
    const foe = world.fighters[0];
    const out = { left: false, right: false, jump: false, block: false, jab: false, kick: false, bolt: false, surge: false, dash: false };
    if (world.phase !== 'fight') return out;
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';
    this.thinkT -= dt;
    if (this.thinkT <= 0) {
      this.thinkT = 0.22 + this.rand() * 0.25;
      const r = this.rand();
      if (foe.state === 'attack' && dist < 170 && r < 0.45) this.plan = 'block';
      else if (dist > 330) this.plan = r < 0.55 ? 'bolt' : 'approach';
      else if (dist > 150) this.plan = r < 0.5 ? 'approach' : r < 0.72 ? 'kick' : 'bolt';
      else this.plan = r < 0.55 ? 'jab' : r < 0.8 ? 'kick' : 'retreat';
      if (me.meter >= MOVES.surge.meterCost && dist > 200 && r > 0.6) this.plan = 'surge';
    }
    if (this.plan === 'approach') out[toward] = true;
    else if (this.plan === 'retreat') out[away] = true;
    else if (this.plan === 'block') out.block = true;
    else if (this.plan === 'jab') { out.jab = true; this.plan = 'approach'; }
    else if (this.plan === 'kick') { out.kick = true; this.plan = 'approach'; }
    else if (this.plan === 'bolt') { out.bolt = true; this.plan = 'approach'; }
    else if (this.plan === 'surge') { out.surge = true; this.plan = 'approach'; }
    if (foe.y < me.y - 60 && this.rand() < 0.02) out.jump = true;
    return out;
  }
}
