// Tidebreak Duel — browser entry: canvas sizing, the fixed-step loop, screens
// (menu / help / fight), mouse buttons, and the ?shot= screenshot scenes.
import { STEP, VIEW } from './config.js';
import { World } from './world.js';
import { Input, hitButton } from './input.js';
import { Ai } from './ai.js';
import { playEvent } from './audio.js';
import { SCREEN_FIGHT, SCREEN_HELP, SCREEN_MENU, drawHelp, drawMenu, drawRematch, drawWorld, menuButtons, rematchButton } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const world = new World();
const input = new Input(canvas);
const ai = new Ai();

let screen = SCREEN_MENU;
let mode = 'versus';
let accumulator = 0;
let lastStamp = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function startMatch(nextMode) {
  mode = nextMode;
  world.resetMatch();
  screen = SCREEN_FIGHT;
  status.textContent = mode === 'ai' ? 'Versus AI match started. Round 1.' : 'Two-player versus match started. Round 1.';
}

function frameInputs() {
  const p1 = input.player(0);
  const p2 = mode === 'ai' ? ai.input(world, STEP) : input.player(1);
  return [p1, p2];
}

function update(dt) {
  input.tick(dt);
  if (screen === SCREEN_MENU) {
    world.time += dt;
    const hover = menuButtons().find((b) => hitButton(input.mouse, b));
    if (input.mouse.clicked && hover) {
      if (hover.id === 'help') screen = SCREEN_HELP;
      else startMatch(hover.id === 'ai' ? 'ai' : 'versus');
    }
    if (input.wasPressed('Digit1')) startMatch('versus');
    if (input.wasPressed('Digit2')) startMatch('ai');
    if (input.wasPressed('Digit3')) screen = SCREEN_HELP;
    if (input.wasPressed('Enter') || input.wasPressed('Space')) startMatch('versus');
  } else if (screen === SCREEN_HELP) {
    world.time += dt;
    if (input.wasPressed('Escape') || input.mouse.clicked) screen = SCREEN_MENU;
  } else {
    if (input.wasPressed('Escape')) screen = SCREEN_MENU;
    if (world.phase === 'matchover' && (input.wasPressed('Enter') || (input.mouse.clicked && hitButton(input.mouse, rematchButton())))) {
      startMatch(mode);
    }
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 12) {
      const events = world.step(STEP, frameInputs());
      for (const ev of events) {
        playEvent(ev);
        if (ev.type === 'ko') status.textContent = `Knockout. ${world.fighters[ev.who].cast === 0 ? 'Kairo' : 'Vesper'} wins the round.`;
        if (ev.type === 'timeup') status.textContent = 'Time up. The healthier fighter wins the round.';
      }
      accumulator -= STEP;
      guard += 1;
    }
    if (guard >= 12) accumulator = 0;
  }
  input.endFrame();
}

function draw() {
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  if (screen === SCREEN_MENU) {
    const hover = menuButtons().find((b) => hitButton(input.mouse, b));
    drawMenu(ctx, world, hover ? hover.id : null);
  } else if (screen === SCREEN_HELP) {
    drawHelp(ctx, world);
  } else {
    drawWorld(ctx, world, SCREEN_FIGHT, mode);
    if (world.phase === 'matchover') drawRematch(ctx, hitButton(input.mouse, rematchButton()));
  }
}

const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  mode = staged.mode;
  draw();
} else {
  const loop = (stamp) => {
    const dt = Math.min(0.05, lastStamp ? (stamp - lastStamp) / 1000 : STEP);
    lastStamp = stamp;
    update(dt);
    draw();
    window.requestAnimationFrame(loop);
  };
  window.requestAnimationFrame(loop);
}
