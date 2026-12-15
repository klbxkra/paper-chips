/**
 * PAPER CHIPS — Celebrations: flying gold coins and counting numbers
 *
 * Only for show, and only after a win is already in the balance. Nothing here runs when
 * the player asked for less movement.
 */
import { chips, t } from './i18n.js';
import { secureRandom } from './rng.js';
import { motion } from './shell.js';

const FRAMES = 12;
const SIZE = 96; // one picture in coins.webp
const sheet = new Image();
sheet.src = new URL('./art/coins.webp', import.meta.url).href;

const lessMovement = () => motion(1000) < 1000;
const between = (a, b) => a + (b - a) * secureRandom();

/**
 * Throw coins up from the middle of `el`; they spin, arc and fall off the screen.
 * @returns {() => void} clears them at once
 */
export function throwCoins(el, count = 20, spreadMs = 300) {
  if (lessMovement() || !sheet.complete || !sheet.naturalWidth) return () => {};
  const box = el.getBoundingClientRect();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-coins';
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);

  const unit = Math.min(box.width, 420);
  const up = Math.sqrt(2 * 2.4 * h * Math.min(h * 0.5, box.top + box.height / 2)) / 1000; // px per ms
  const coins = Array.from({ length: count }, () => ({
    at: between(0, spreadMs),
    x: box.left + box.width / 2 + between(-0.3, 0.3) * unit,
    y: box.top + box.height / 2,
    vx: between(-0.5, 0.5) * unit / 900,
    vy: -up * between(0.6, 1.05),
    size: unit * between(0.07, 0.13),
    turn: between(0.012, 0.028),
    frame: between(0, FRAMES),
  }));
  const pull = (2.4 * h) / 1e6; // px per ms²
  let start = 0;
  let id = 0;
  const stop = () => {
    cancelAnimationFrame(id);
    canvas.remove();
  };
  const draw = (now) => {
    start ||= now;
    g.clearRect(0, 0, w, h);
    let left = 0;
    for (const c of coins) {
      const t = now - start - c.at;
      if (t < 0) {
        left++;
        continue;
      }
      const y = c.y + c.vy * t + (pull * t * t) / 2;
      if (y > h + c.size) continue;
      left++;
      const f = Math.floor(c.frame + t * c.turn) % FRAMES;
      g.drawImage(sheet, f * SIZE, 0, SIZE, SIZE, c.x + c.vx * t - c.size / 2, y - c.size / 2, c.size, c.size);
    }
    if (left) id = requestAnimationFrame(draw);
    else stop();
  };
  id = requestAnimationFrame(draw);
  return stop;
}

/** Count a number up to its final value. `show(n)` draws it. Returns a function that jumps to the end. */
export function countUp(to, ms, show) {
  if (lessMovement()) {
    show(to);
    return () => {};
  }
  let start = 0;
  let id = 0;
  const step = (now) => {
    start ||= now;
    const p = Math.min(1, (now - start) / ms);
    show(Math.round(to * (1 - (1 - p) ** 3)));
    if (p < 1) id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(id);
    show(to);
  };
}

/**
 * The full-size "Big win" banner over a game's stage.
 * @returns {(n: number) => (() => void)} shows it for `n` chips; the result takes it away at once
 */
export function createBigWin(stage) {
  const el = document.createElement('div');
  el.className = 'big-win';
  el.setAttribute('aria-hidden', 'true');
  el.hidden = true;
  el.innerHTML = '<i class="rays"></i><b></b><strong></strong>';
  stage.append(el);
  const [, title, sum] = el.children;
  return (n) => {
    title.textContent = t('win.big');
    el.hidden = false;
    const stopCoins = throwCoins(stage, 70, 1500);
    const jump = countUp(n, 1800, (now) => { sum.textContent = chips(now); });
    let timer = 0;
    const stop = () => {
      clearTimeout(timer);
      jump();
      stopCoins();
      el.hidden = true;
    };
    timer = setTimeout(stop, 4200);
    return stop;
  };
}
