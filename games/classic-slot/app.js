/** RUBY SEVENS — screen */
import { audio } from '../../shared/audio.js';
import { createBetStepper } from '../../shared/bets.js';
import { createBigWin, throwCoins } from '../../shared/fx.js';
import { chips, getLang, t } from '../../shared/i18n.js';
import { motion, startGame } from '../../shared/shell.js';
import { wallet } from '../../shared/wallet.js';
import { PAYS, REEL, TWO_KALAMANSI, randomStops, spin, symbolAt } from './engine.js';
import { STRINGS } from './strings.js';
import { SYMBOL_NAMES, loadSymbols, symbolHtml } from './symbols.js';

const ID = 'classic-slot';
const BIG = 15; // pays this many times the bet or more: the bigger celebration
const TURNS = [1, 2, 2]; // full turns of each reel per spin, on top of the distance to the stop
const TIMES = [900, 1400, 1900];
const SETTLE = 170; // the last part of each stop: the reel rocks back into place
const PAST = 0.16; // how far it runs past the stop first, in symbols

const game = startGame({
  id: ID,
  strings: STRINGS,
  onHelp(root) {
    root.querySelector('[data-pays]').innerHTML = payTable();
  },
});
wallet.refundOpen(ID);
document.body.classList.add('slot-machine');

audio.register({
  reelStop({ tone, noise }) {
    noise({ duration: 0.05, gain: 0.16, filterType: 'lowpass', freq: 900, q: 0.8 });
    tone({ type: 'triangle', freq: 220, endFreq: 150, duration: 0.09, gain: 0.16 });
  },
  reelStart({ noise }) {
    noise({ duration: 0.3, gain: 0.07, filterType: 'bandpass', freq: 500, endFreq: 1500, q: 1.2 });
  },
});

const nameOf = (stop) => SYMBOL_NAMES[getLang()][symbolAt(stop)];

/** The pays, for the cabinet and the help */
function payTable() {
  const row = (name, count, pays) => `
    <div class="pay-row ${count === 2 ? 'is-wide' : ''}" data-pay="${name}-${count}">
      <span>${count === 2 ? `<small>${t('slot.two')}</small>` : ''}${symbolHtml(name).repeat(count)}</span><b>${pays}×</b></div>`;
  return Object.entries(PAYS).map(([name, pays]) => row(name, 3, pays)).join('') + row('kalamansi', 2, TWO_KALAMANSI);
}

/* ---------- Cabinet ---------- */
game.stage.innerHTML = `
  <div class="marquee" aria-hidden="true"></div>
  <div class="board"><div class="pay-table">${payTable()}</div></div>
  <div class="cabinet" role="img">
    ${'<div class="reel"><div class="strip"><div class="cell"></div><div class="cell"></div><div class="cell"></div><div class="cell"></div></div></div>'.repeat(3)}
    <i class="win-line"></i>
    <i class="frame"></i><i class="lights is-a"></i><i class="lights is-b"></i>
  </div>`;
const cabinet = game.stage.querySelector('.cabinet');
const strips = [...game.stage.querySelectorAll('.strip')];
const reels = [...game.stage.querySelectorAll('.reel')];
const board = game.stage.querySelector('.board');
const showBigWin = createBigWin(game.stage);

let cell = 80;
let stops = randomStops(); // only decoration until the first spin
let spinning = false;
let hurry = null; // set while the reels turn; calling it stops them now
let endShow = () => {}; // clears the last win's coins and numbers

function fit() {
  if (spinning) return; // resized mid-spin: refit when the reels stop
  const w = game.stage.clientWidth;
  const h = game.stage.clientHeight - game.stage.querySelector('.marquee').offsetHeight - 24;
  const size = (room) => Math.floor(Math.min((w - 12) / 3.5, room / 2.92, 170));
  game.stage.classList.add('is-tall');
  const withBoard = size(h - board.offsetHeight - 10);
  const alone = size(h);
  // The board only earns its place if the reels stay big
  const tall = withBoard >= 74 && withBoard >= alone * 0.81;
  game.stage.classList.toggle('is-tall', tall);
  cell = Math.max(40, tall ? withBoard : alone);
  cabinet.style.setProperty('--cell', `${cell}px`);
  strips.forEach((_, i) => place(i, stops[i]));
}

/**
 * Draw reel `i` at position `pos`, measured in symbols along its real strip. A whole
 * number is a stop, centred on the line. Four cells are enough to fill the window.
 */
function place(i, pos) {
  const first = Math.floor(pos) - 1;
  [...strips[i].children].forEach((el, k) => {
    const name = symbolAt(first + k);
    if (el.dataset.sym !== name) {
      el.dataset.sym = name;
      el.innerHTML = symbolHtml(name);
    }
  });
  strips[i].style.transform = `translate3d(0, ${(first + 1 - pos) * cell}px, 0)`;
}

function showStops(hits = [false, false, false]) {
  strips.forEach((strip, i) => {
    place(i, stops[i]);
    strip.children[1].classList.toggle('is-hit', hits[i]);
  });
  cabinet.classList.toggle('is-win', hits.some(Boolean));
  cabinet.setAttribute('aria-label', stops.map(nameOf).join(', '));
}

/** Turn all reels to `to`. Symbols travel downwards, so positions count down. */
function rollReels(to, times) {
  const from = [...stops];
  const steps = to.map((stop, i) => ((from[i] - stop + REEL.length) % REEL.length) + TURNS[i] * REEL.length);
  const stopped = [false, false, false];
  let id = 0;
  return new Promise((resolve) => {
    const finish = (i) => {
      if (stopped[i]) return;
      stopped[i] = true;
      reels[i].classList.remove('is-fast');
      place(i, to[i]);
    };
    const start = performance.now();
    const frame = (now) => {
      const t = Math.max(0, now - start);
      times.forEach((ms, i) => {
        if (stopped[i]) return;
        const run = Math.max(1, ms - SETTLE);
        if (t >= ms) finish(i);
        else if (t < run) {
          const p = t / run;
          place(i, from[i] - (steps[i] + PAST) * (1 - (1 - p) ** 1.8));
          reels[i].classList.toggle('is-fast', p < 0.8);
        } else {
          if (!reels[i].dataset.thud) {
            reels[i].dataset.thud = '1';
            audio.play('reelStop');
          }
          const back = 1 - (t - run) / SETTLE;
          place(i, from[i] - steps[i] - PAST * back * back);
        }
      });
      if (stopped.every(Boolean)) resolve();
      else id = requestAnimationFrame(frame);
    };
    hurry = () => {
      cancelAnimationFrame(id);
      stopped.forEach((_, i) => finish(i));
      audio.play('reelStop');
      resolve();
    };
    // A page in the background gets no frames: never leave a spin hanging
    const late = setTimeout(() => hurry?.(), Math.max(...times) + 600);
    reels.forEach((el) => delete el.dataset.thud);
    id = requestAnimationFrame(frame);
    hurry.late = late;
  }).finally(() => {
    clearTimeout(hurry?.late);
    hurry = null;
  });
}

/** Coins for every win; a full-screen count for the big ones. Another spin ends it at once. */
function celebrate(result, big) {
  endShow = big ? showBigWin(result.payout) : throwCoins(cabinet, 12 + Math.min(result.multiple, 10), 250);
}

/* ---------- Controls ---------- */
const stepper = createBetStepper(ID);
const spinBtn = document.createElement('button');
spinBtn.type = 'button';
spinBtn.className = 'btn btn-main btn-play';
spinBtn.textContent = t('slot.spin');
game.controls.append(stepper.el, spinBtn);

async function play() {
  if (hurry) hurry();
  if (spinning) return;
  spinning = true;
  const bet = stepper.value;
  if (!(await game.allow(bet))) {
    spinning = false;
    stepper.fit();
    return;
  }
  // The result and the payout are final here; everything after this is show
  wallet.bet(ID, bet);
  game.bar.hold(wallet.balance);
  const result = spin(bet);
  wallet.settle(ID, result.payout);

  endShow();
  board.querySelector('.is-hit')?.classList.remove('is-hit');
  cabinet.classList.remove('is-win');
  cabinet.classList.add('is-spinning');
  strips.forEach((strip) => strip.children[1].classList.remove('is-hit'));
  stepper.setDisabled(true);
  game.say(t('slot.good'));
  audio.play('reelStart');
  await rollReels(result.stops, TIMES.map(motion));
  spinning = false;
  cabinet.classList.remove('is-spinning');

  stops = result.stops;
  fit();
  showStops(result.hits);
  game.bar.release();
  if (result.payout > 0) {
    const big = result.multiple >= BIG;
    const count = result.hits.filter(Boolean).length;
    board.querySelector(`[data-pay="${result.symbol}-${count}"]`)?.classList.add('is-hit');
    game.say(t('slot.pay', { n: chips(result.payout) }), big ? 'big' : 'win');
    audio.play(big ? 'bigWin' : 'win');
    celebrate(result, big);
  } else {
    game.say(t('slot.none'));
  }
  stepper.setDisabled(false);
  stepper.fit();
}

spinBtn.addEventListener('click', play);
game.onKey({ Space: play, enter: play });
window.addEventListener('tambayan:wallet', () => {
  if (!spinning) stepper.fit();
});
game.stage.addEventListener('stagesize', fit);
loadSymbols();
fit();
stepper.fit();
showStops();
game.say(t('slot.ready'));
