// Tidebreak Duel — screenshot scenes behind ?shot=clash|hit|special|ko. Each scene
// stages a mid-match state, then steps the real fight rules so attacks, projectiles,
// hit sparks and the KO all come from the simulation itself.
import { STEP } from './config.js';
import { SCREEN_FIGHT } from './render.js';

const IDLE = { left: false, right: false, jump: false, block: false, jab: false, kick: false, bolt: false, surge: false, dash: false };
const withMove = (move) => ({ ...IDLE, [move]: true });

function run(world, seconds, inputsAt) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, inputsAt(i * STEP, world));
}

function toFight(world) {
  run(world, 1.25, () => [IDLE, IDLE]);
}

export function stageShot(name, world) {
  world.resetMatch();
  toFight(world);
  const [a, b] = world.fighters;

  if (name === 'hit') {
    a.x = 408; b.x = 492;
    a.health = 84; a.ghost = 84; b.health = 63; b.ghost = 74;
    a.meter = 46; b.meter = 30; a.combo = 1; a.comboT = 1;
    world.timer = 41;
    run(world, 0.16, (t) => [t < STEP ? withMove('jab') : IDLE, IDLE]);
    return { screen: SCREEN_FIGHT, mode: 'versus' };
  }

  if (name === 'special') {
    a.x = 286; b.x = 652;
    a.health = 90; a.ghost = 90; b.health = 48; b.ghost = 55;
    a.meter = 82; b.meter = 36; a.wins = 1;
    world.round = 2; world.timer = 33;
    run(world, 0.62, (t) => [t < STEP ? withMove('surge') : IDLE, IDLE]);
    return { screen: SCREEN_FIGHT, mode: 'versus' };
  }

  if (name === 'ko') {
    a.x = 416; b.x = 520;
    a.health = 57; a.ghost = 57; b.health = 9; b.ghost = 9;
    a.meter = 58; b.meter = 22; a.wins = 1;
    world.round = 2; world.timer = 18;
    run(world, 1.15, (t) => [t < STEP ? withMove('kick') : IDLE, IDLE]);
    return { screen: SCREEN_FIGHT, mode: 'versus' };
  }

  // clash (default cover): a mid-range sweep against a far bolt, both bars drained.
  a.x = 372; b.x = 566;
  a.health = 72; a.ghost = 79; b.health = 58; b.ghost = 66;
  a.meter = 64; b.meter = 41; a.wins = 1;
  world.round = 2; world.timer = 37;
  run(world, 0.42, (t) => [
    t < STEP ? withMove('kick') : IDLE,
    t > 0.06 && t < 0.06 + STEP ? withMove('bolt') : IDLE,
  ]);
  return { screen: SCREEN_FIGHT, mode: 'versus' };
}
