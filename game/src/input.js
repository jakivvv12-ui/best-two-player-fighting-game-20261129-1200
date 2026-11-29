// Tidebreak Duel — keyboard state for two players on one keyboard, plus mouse position
// in view coordinates for the menu and rematch buttons.
import { VIEW } from './config.js';

const P1_KEYS = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', bolt: 'KeyH' };
const P2_KEYS = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', bolt: 'Slash' };

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: -1, y: -1, clicked: false };
    this.lastTap = [{ key: '', t: -9 }, { key: '', t: -9 }];
    this.dashQueued = [false, false];
    this.now = 0;
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(e.code);
        this.noteTap(e.code);
      }
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    const toView = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * VIEW.width, y: ((e.clientY - r.top) / r.height) * VIEW.height };
    };
    canvas.addEventListener('mousemove', (e) => { const p = toView(e); this.mouse.x = p.x; this.mouse.y = p.y; });
    canvas.addEventListener('mousedown', (e) => { const p = toView(e); this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.clicked = true; });
  }

  noteTap(code) {
    const maps = [P1_KEYS, P2_KEYS];
    for (let i = 0; i < 2; i += 1) {
      if (code === maps[i].left || code === maps[i].right) {
        if (this.lastTap[i].key === code && this.now - this.lastTap[i].t < 0.28) this.dashQueued[i] = true;
        this.lastTap[i] = { key: code, t: this.now };
      }
    }
  }

  tick(dt) { this.now += dt; }

  player(index) {
    const keys = index === 0 ? P1_KEYS : P2_KEYS;
    const shift = this.down.has('ShiftLeft') || this.down.has('ShiftRight');
    const boltPressed = this.pressed.has(keys.bolt);
    const out = {
      left: this.down.has(keys.left),
      right: this.down.has(keys.right),
      jump: this.pressed.has(keys.jump),
      block: this.down.has(keys.block),
      jab: this.pressed.has(keys.jab),
      kick: this.pressed.has(keys.kick),
      bolt: boltPressed && !shift,
      surge: boltPressed && shift,
      dash: this.dashQueued[index],
    };
    this.dashQueued[index] = false;
    return out;
  }

  wasPressed(code) { return this.pressed.has(code); }

  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
}

export function hitButton(mouse, b) {
  return mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
}
