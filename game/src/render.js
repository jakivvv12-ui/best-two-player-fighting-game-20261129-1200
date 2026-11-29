// Tidebreak Duel — canvas art: a sunset pier arena, two hand-drawn vector fighters,
// angled health bars with damage ghosts, move-range toasts, and the KO banner.
import { CAST, FIGHTER, FLOOR_Y, MOVES, ROUNDS_TO_WIN, VIEW } from './config.js';

export const SCREEN_MENU = 'menu';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_HELP = 'help';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawArena(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#1b2450');
  sky.addColorStop(0.45, '#5b3a7a');
  sky.addColorStop(0.72, '#d96f5a');
  sky.addColorStop(1, '#f7b267');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun low over the water, with a slow shimmer.
  const sunY = 330 + Math.sin(time * 0.6) * 3;
  const glow = ctx.createRadialGradient(480, sunY, 10, 480, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(240, 120, 480, 420);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(480, sunY, 46, 0, Math.PI * 2); ctx.fill();
  // Distant headland + lighthouse silhouette.
  ctx.fillStyle = '#241c44';
  ctx.beginPath();
  ctx.moveTo(0, 356); ctx.lineTo(180, 322); ctx.lineTo(330, 350); ctx.lineTo(0, 372); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(960, 350); ctx.lineTo(800, 318); ctx.lineTo(660, 348); ctx.lineTo(960, 370); ctx.closePath(); ctx.fill();
  ctx.fillRect(118, 268, 16, 62);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(126, 262, 6, 0, Math.PI * 2); ctx.fill();
  // Water band.
  ctx.fillStyle = '#2c2a5e';
  ctx.fillRect(0, 368, VIEW.width, 40);
  ctx.strokeStyle = 'rgba(255,190,120,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const y = 374 + i * 4;
    const off = Math.sin(time * 1.4 + i) * 14;
    ctx.beginPath(); ctx.moveTo(420 + off, y); ctx.lineTo(540 - off, y); ctx.stroke();
  }
  // Pier deck the fighters stand on.
  const deck = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  deck.addColorStop(0, '#4a3350');
  deck.addColorStop(1, '#241631');
  ctx.fillStyle = deck;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.fillStyle = '#6b4a63';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, 5);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 30; x < VIEW.width; x += 74) {
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y + 6); ctx.lineTo(x - 12, VIEW.height); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,205,130,0.20)';
  ctx.fillRect(0, FLOOR_Y + 22, VIEW.width, 3);
  // Lanterns on posts at both ends.
  for (const x of [58, 902]) {
    ctx.fillStyle = '#1d1533';
    ctx.fillRect(x - 3, 300, 6, FLOOR_Y - 300);
    const flicker = 0.85 + Math.sin(time * 7 + x) * 0.15;
    ctx.fillStyle = `rgba(255,190,90,${0.9 * flicker})`;
    rr(ctx, x - 11, 282, 22, 26, 5); ctx.fill();
    ctx.strokeStyle = '#1d1533'; ctx.lineWidth = 2; ctx.stroke();
  }
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function drawFighter(ctx, f, time) {
  const c = CAST[f.cast];
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const ko = f.state === 'ko';
  const bob = f.state === 'idle' ? Math.sin(time * 3.2 + f.cast * 2) * 2.5 : 0;
  const crouch = f.crouching ? 16 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, FLOOR_Y + 10, ko ? 52 : 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  if (ko) {
    // Fallen flat on the deck.
    ctx.rotate(dir * 0.12);
    ctx.fillStyle = c.body;
    rr(ctx, -46, -22, 76, 20, 9); ctx.fill();
    ctx.fillStyle = c.skin;
    ctx.beginPath(); ctx.arc(dir * 44, -14, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.hair;
    ctx.beginPath(); ctx.arc(dir * 46, -20, 11, Math.PI, Math.PI * 2); ctx.fill();
    limb(ctx, -30, -8, -58, -2, 9, c.dark);
    limb(ctx, 8, -6, 30, 2, 8, c.skin);
    ctx.restore();
    return;
  }
  const hipY = -56 + crouch + bob * 0.4;
  const shoulderY = -102 + crouch + bob;
  const walk = f.state === 'walk' ? Math.sin(f.walkPhase) * 12 : 0;
  const air = !f.grounded;
  // Legs.
  if (air) {
    limb(ctx, 0, hipY, dir * 16, hipY + 30, 10, c.dark);
    limb(ctx, 0, hipY, -dir * 10, hipY + 34, 10, c.dark);
  } else if (f.state === 'attack' && f.move === 'kick') {
    const ext = f.stateT < 0.15 ? f.stateT / 0.15 : 1;
    limb(ctx, 0, hipY, dir * (30 + ext * 52), hipY + 26, 10, c.dark);
    limb(ctx, 0, hipY, -dir * 12, -2, 10, c.dark);
  } else {
    limb(ctx, 0, hipY, dir * 12 + walk, -2, 10, c.dark);
    limb(ctx, 0, hipY, -dir * 12 - walk, -2, 10, c.dark);
  }
  // Torso jacket.
  ctx.fillStyle = f.flash > 0.4 ? '#ffffff' : c.body;
  rr(ctx, -17, shoulderY, 34, hipY - shoulderY + 8, 9); ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.fillRect(-17, hipY - 8, 34, 6);
  // Arms by state.
  const shX = dir * 8;
  if (f.state === 'attack' && f.move === 'jab') {
    const ext = f.stateT < 0.07 ? f.stateT / 0.07 : 1;
    limb(ctx, shX, shoulderY + 8, dir * (24 + ext * 40), shoulderY + 16, 9, c.skin);
    limb(ctx, -shX, shoulderY + 8, -dir * 14, shoulderY + 30, 9, c.skin);
  } else if (f.state === 'attack' && (f.move === 'bolt' || f.move === 'surge')) {
    limb(ctx, shX, shoulderY + 8, dir * 34, shoulderY + 10, 9, c.skin);
    limb(ctx, -shX, shoulderY + 8, dir * 28, shoulderY + 22, 9, c.skin);
    const charge = Math.min(1, f.stateT / 0.2);
    ctx.fillStyle = f.move === 'surge' ? '#ffe066' : '#9be7ff';
    ctx.globalAlpha = 0.35 + charge * 0.65;
    ctx.beginPath(); ctx.arc(dir * 42, shoulderY + 16, 6 + charge * 9, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else if (f.blocking) {
    limb(ctx, shX, shoulderY + 8, dir * 22, shoulderY + 26, 9, c.skin);
    limb(ctx, -shX, shoulderY + 8, dir * 20, shoulderY + 40, 9, c.skin);
    ctx.strokeStyle = 'rgba(155,231,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(dir * 26, shoulderY + 30, 26, -1.1, 1.1); ctx.stroke();
  } else if (f.state === 'hit') {
    limb(ctx, shX, shoulderY + 8, -dir * 24, shoulderY + 2, 9, c.skin);
    limb(ctx, -shX, shoulderY + 8, -dir * 18, shoulderY + 26, 9, c.skin);
  } else {
    const sway = Math.sin(time * 3.2 + f.cast * 2) * 3;
    limb(ctx, shX, shoulderY + 8, dir * 22, shoulderY + 26 + sway, 9, c.skin);
    limb(ctx, -shX, shoulderY + 8, dir * 10, shoulderY + 32 - sway, 9, c.skin);
  }
  // Head + signature hair/headband.
  const headY = shoulderY - 16;
  ctx.fillStyle = f.flash > 0.4 ? '#ffffff' : c.skin;
  ctx.beginPath(); ctx.arc(dir * 3, headY, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath(); ctx.arc(dir * 1, headY - 4, 14, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.fillRect(dir * 3 - 14, headY - 8, 28, 5);
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-dir * 10, headY - 6);
  ctx.quadraticCurveTo(-dir * 26, headY + 2 + Math.sin(time * 4) * 3, -dir * 30, headY + 12);
  ctx.stroke();
  // Eye.
  ctx.fillStyle = '#1b1b2a';
  ctx.beginPath(); ctx.arc(dir * 10, headY + 1, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHealthBar(ctx, f, side) {
  const w = 352;
  const x = side === 0 ? 34 : VIEW.width - 34 - w;
  const y = 26;
  const c = CAST[f.cast];
  ctx.save();
  ctx.translate(x, y);
  if (side === 1) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  // Slanted frame.
  ctx.fillStyle = 'rgba(10,10,24,0.72)';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w - 16, 26); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
  const hp = Math.max(0, f.health / FIGHTER.maxHealth);
  const ghost = Math.max(hp, Math.min(1, f.ghost / FIGHTER.maxHealth));
  ctx.fillStyle = '#ff5d5d';
  ctx.fillRect(4, 4, (w - 24) * ghost, 18);
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#37e08b');
  grad.addColorStop(1, '#b7f26d');
  ctx.fillStyle = f.health <= 25 ? '#ffb84d' : grad;
  ctx.fillRect(4, 4, (w - 24) * hp, 18);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(4, 4, w - 24, 18);
  ctx.restore();
  // Name + round pips (unflipped text).
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.textAlign = side === 0 ? 'left' : 'right';
  ctx.fillText(`${c.name} · ${c.title}`, side === 0 ? 38 : VIEW.width - 38, 70);
  for (let r = 0; r < ROUNDS_TO_WIN; r += 1) {
    const px = side === 0 ? 44 + r * 22 : VIEW.width - 44 - r * 22;
    ctx.beginPath(); ctx.arc(px, 86, 7, 0, Math.PI * 2);
    ctx.fillStyle = r < f.wins ? '#ffe066' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.stroke();
  }
  // Meter.
  const mw = 220;
  const mx = side === 0 ? 38 : VIEW.width - 38 - mw;
  ctx.fillStyle = 'rgba(10,10,24,0.7)';
  rr(ctx, mx, 98, mw, 11, 5); ctx.fill();
  ctx.fillStyle = f.meter >= MOVES.surge.meterCost ? '#ffe066' : '#5ec8ff';
  rr(ctx, mx + 2, 100, (mw - 4) * (f.meter / FIGHTER.maxMeter), 7, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = side === 0 ? 'left' : 'right';
  ctx.fillText(f.meter >= MOVES.surge.meterCost ? 'SURGE READY' : 'METER', side === 0 ? mx : mx + mw, 122);
}

function drawHud(ctx, world) {
  drawHealthBar(ctx, world.fighters[0], 0);
  drawHealthBar(ctx, world.fighters[1], 1);
  // Timer + round.
  ctx.fillStyle = 'rgba(10,10,24,0.72)';
  rr(ctx, VIEW.width / 2 - 44, 18, 88, 54, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = world.timer <= 10 && world.phase === 'fight' ? '#ff7b7b' : '#ffffff';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(world.timer)), VIEW.width / 2, 56);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`ROUND ${world.round}`, VIEW.width / 2, 88);
  // Move toast: names the move and its range band.
  if (world.lastMove) {
    const m = MOVES[world.lastMove.move];
    const who = CAST[world.fighters[world.lastMove.who].cast];
    const label = `${who.name} — ${m.name} · ${m.band} RANGE`;
    ctx.font = '700 15px system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 28;
    ctx.fillStyle = 'rgba(10,10,24,0.78)';
    rr(ctx, VIEW.width / 2 - tw / 2, 108, tw, 30, 15); ctx.fill();
    ctx.strokeStyle = who.accent; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, VIEW.width / 2, 128);
  }
  // Combo counters.
  for (let i = 0; i < 2; i += 1) {
    const f = world.fighters[i];
    if (f.combo >= 2) {
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.fillStyle = '#ffe066';
      ctx.textAlign = i === 0 ? 'left' : 'right';
      ctx.fillText(`${f.combo} HIT COMBO!`, i === 0 ? 40 : VIEW.width - 40, 170);
    }
  }
}

function drawBanner(ctx, world) {
  ctx.textAlign = 'center';
  if (world.phase === 'intro') {
    ctx.fillStyle = 'rgba(8,8,20,0.35)';
    ctx.fillRect(0, 200, VIEW.width, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText(`ROUND ${world.round}`, VIEW.width / 2, 252);
    ctx.fillStyle = '#ffe066';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(world.phaseT > 0.65 ? 'FIGHT!' : 'GET READY…', VIEW.width / 2, 296);
  } else if (world.phase === 'ko' || world.phase === 'matchover') {
    const winner = CAST[world.fighters[world.roundWinner].cast];
    ctx.fillStyle = 'rgba(8,8,20,0.45)';
    ctx.fillRect(0, 176, VIEW.width, 168);
    ctx.fillStyle = '#ff5d5d';
    ctx.font = '900 76px system-ui, sans-serif';
    ctx.fillText(world.phase === 'matchover' ? 'WINNER' : 'K.O.!', VIEW.width / 2, 256);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText(world.phase === 'matchover' ? `${winner.name} TAKES THE MATCH` : `${winner.name} WINS THE ROUND`, VIEW.width / 2, 300);
    if (world.phase === 'matchover') {
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('Press ENTER or click REMATCH to fight again', VIEW.width / 2, 330);
    }
  }
}

export function drawWorld(ctx, world, screen, mode) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate(Math.sin(world.time * 90) * world.shake, Math.cos(world.time * 77) * world.shake * 0.6);
  }
  drawArena(ctx, world.time);
  // Projectiles under fighters' glow pass.
  for (const p of world.projectiles) {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.surge ? 34 : 22);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, p.surge ? '#ffe066' : '#7ee6ff');
    grad.addColorStop(1, 'rgba(126,230,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.surge ? 34 : 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.surge ? '#ffe066' : '#7ee6ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - Math.sign(p.vx) * 34, p.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  drawFighter(ctx, world.fighters[0], world.time);
  drawFighter(ctx, world.fighters[1], world.time);
  for (const s of world.sparks) {
    ctx.globalAlpha = 1 - s.t / s.life;
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const fl of world.floaters) {
    ctx.globalAlpha = 1 - fl.t / 0.85;
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHud(ctx, world);
  if (screen === SCREEN_FIGHT) drawBanner(ctx, world);
  // Control strip.
  ctx.fillStyle = 'rgba(8,8,20,0.66)';
  ctx.fillRect(0, VIEW.height - 30, VIEW.width, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(mode === 'ai'
    ? 'P1: A/D move · W jump · S block · F Jab · G Sweep · H Bolt · Shift+bolt Surge   |   Mouse: click buttons · ESC menu'
    : 'P1: A/D · W jump · S block · F/G/H attacks      P2: ←/→ · ↑ jump · ↓ block · , . / attacks      ESC menu', VIEW.width / 2, VIEW.height - 11);
}

export function menuButtons(mode) {
  return [
    { id: 'versus', label: '2P VERSUS — same keyboard', x: 300, y: 318, w: 360, h: 46 },
    { id: 'ai', label: 'VS AI — solo practice', x: 300, y: 374, w: 360, h: 46 },
    { id: 'help', label: 'HOW TO PLAY — moves & ranges', x: 300, y: 430, w: 360, h: 46 },
  ];
}

export function drawMenu(ctx, world, hoverId) {
  drawWorld(ctx, world, SCREEN_MENU, 'versus');
  ctx.fillStyle = 'rgba(8,8,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe066';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('TIDEBREAK DUEL', VIEW.width / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('KAIRO the Tide Runner  vs  VESPER the Dusk Duelist — best of three rounds on the sunset pier', VIEW.width / 2, 184);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Jab up close · Sweep at mid range · Wave Bolt from far · fill the meter for a Tide Surge', VIEW.width / 2, 214);
  for (const b of menuButtons()) {
    ctx.fillStyle = hoverId === b.id ? '#ffe066' : 'rgba(255,255,255,0.92)';
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.fillStyle = '#1b1b2a';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 29);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Click a mode, or press 1 for Versus · 2 for VS AI · 3 for help', VIEW.width / 2, 506);
}

export function drawHelp(ctx, world) {
  drawWorld(ctx, world, SCREEN_MENU, 'versus');
  ctx.fillStyle = 'rgba(8,8,24,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe066';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', VIEW.width / 2, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 17px system-ui, sans-serif';
  const lines = [
    'Win two rounds. Drain the green health bar before the 60-second timer ends.',
    '',
    'MOVES BY RANGE',
    'Reef Jab — CLOSE range, fast, 6 damage',
    'Pier Sweep — MID range, slower, 11 damage, big pushback',
    'Wave Bolt — FAR range projectile, 8 damage (opposing bolts cancel)',
    'Tide Surge — FAR range, 17 damage, costs half a full meter',
    'Block (hold) — chip damage only · Jump · Dash (double-tap toward foe)',
    '',
    'PLAYER 1:  A / D move · W jump · S block · F jab · G sweep · H bolt · hold Shift + H surge',
    'PLAYER 2:  ← / → move · ↑ jump · ↓ block · , jab · . sweep · / bolt · hold Shift + / surge',
    'Mouse: click menu buttons and the REMATCH button. ESC returns to the menu.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 140 + i * 26));
  ctx.fillStyle = '#ffe066';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('Press ESC or click anywhere to go back', VIEW.width / 2, 500);
}

export function rematchButton() {
  return { id: 'rematch', label: 'REMATCH', x: 400, y: 356, w: 160, h: 42 };
}

export function drawRematch(ctx, hover) {
  const b = rematchButton();
  ctx.fillStyle = hover ? '#ffe066' : 'rgba(255,255,255,0.94)';
  rr(ctx, b.x, b.y, b.w, b.h, 11); ctx.fill();
  ctx.fillStyle = '#1b1b2a';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + 27);
}
