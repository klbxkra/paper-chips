/** PERYA 7s — screen */
import { audio } from '../../shared/audio.js';
import { createBetStepper } from '../../shared/bets.js';
import { chips, getLang, t } from '../../shared/i18n.js';
import { motion, startGame } from '../../shared/shell.js';
import { wallet } from '../../shared/wallet.js';
import { PAYS, REEL, TWO_KALAMANSI, randomStops, spin, symbolAt } from './engine.js';
import { STRINGS } from './strings.js';
import { SYMBOL_NAMES, symbolSvg } from './symbols.js';

const ID = 'classic-slot';
const BIG = 15; // pays this many times the bet or more: the bigger celebration
const TURNS = [1, 2, 2]; // full turns of each reel per spin, on top of the distance to the stop
const TIMES = [900, 1400, 1900];

const game = startGame({
  id: ID,
  strings: STRINGS,
  onHelp(root) {
    root.querySelector('[data-pays]').innerHTML = payTable();
  },
});
wallet.refundOpen(ID);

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
      <span>${count === 2 ? `<small>${t('slot.two')}</small>` : ''}${symbolSvg(name).repeat(count)}</span><b>${pays}×</b></div>`;
  return Object.entries(PAYS).map(([name, pays]) => row(name, 3, pays)).join('') + row('kalamansi', 2, TWO_KALAMANSI);
}

/* ---------- Cabinet ---------- */
game.stage.innerHTML = `
  <div class="board"><div class="pay-table">${payTable()}</div></div>
  <div class="cabinet" role="img">
    <i class="line-mark is-left"></i>
    <div class="reel"><div class="strip"></div></div>
    <div class="reel"><div class="strip"></div></div>
    <div class="reel"><div class="strip"></div></div>
    <i class="line-mark is-right"></i>
  </div>`;
const cabinet = game.stage.querySelector('.cabinet');
const strips = [...game.stage.querySelectorAll('.strip')];
const board = game.stage.querySelector('.board');

let cell = 80;
let stops = randomStops(); // only decoration until the first spin
let spinning = false;
let hurry = null; // set while the reels turn; calling it stops them now

function fit() {
  if (spinning) return; // resized mid-spin: refit when the reels stop
  const w = game.stage.clientWidth;
  const h = game.stage.clientHeight;
  const size = (room) => Math.floor(Math.min(w / 3.5, room / 2.85, 170));
  game.stage.classList.add('is-tall');
  const withBoard = size(h - board.offsetHeight - 10);
  const alone = size(h);
  // The board only earns its place if the reels stay big
  const tall = withBoard >= 74 && withBoard >= alone * 0.65;
  game.stage.classList.toggle('is-tall', tall);
  cell = Math.max(40, tall ? withBoard : alone);
  cabinet.style.setProperty('--cell', `${cell}px`);
}

const cellHtml = (stop) => `<div class="cell">${symbolSvg(symbolAt(stop))}</div>`;

function showStops(hits = [false, false, false]) {
  strips.forEach((strip, i) => {
    strip.style.transition = 'none';
    strip.style.transform = 'none';
    strip.innerHTML = [-1, 0, 1].map((d) => cellHtml(stops[i] + d)).join('');
    strip.children[1].classList.toggle('is-hit', hits[i]);
  });
  cabinet.setAttribute('aria-label', stops.map(nameOf).join(', '));
}

/**
 * Roll one reel through its real strip to stop `to`. Symbols travel downwards, so the
 * strip is built with the new stop at the top and the old one at the bottom.
 */
function rollReel(i, to, ms) {
  const steps = ((stops[i] - to + REEL.length) % REEL.length) + TURNS[i] * REEL.length;
  const strip = strips[i];
  strip.innerHTML = Array.from({ length: steps + 3 }, (_, k) => cellHtml(to + k - 1)).join('');
  strip.style.transition = 'none';
  strip.style.transform = `translateY(${-steps * cell}px)`;
  strip.getBoundingClientRect(); // commit the start position
  strip.style.transition = `transform ${ms}ms cubic-bezier(0.16, 0.6, 0.3, 1)`;
  strip.style.transform = 'translateY(0)';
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

  board.querySelector('.is-hit')?.classList.remove('is-hit');
  stepper.setDisabled(true);
  game.say(t('slot.good'));
  audio.play('reelStart');
  const times = TIMES.map(motion);
  result.stops.forEach((to, i) => rollReel(i, to, times[i]));
  await new Promise((resolve) => {
    const timers = times.map((ms, i) => setTimeout(() => {
      audio.play('reelStop');
      if (i === 2) resolve();
    }, ms));
    hurry = () => {
      timers.forEach(clearTimeout);
      audio.play('reelStop');
      resolve();
    };
  });
  hurry = null;
  spinning = false;

  stops = result.stops;
  fit();
  showStops(result.hits);
  game.bar.release();
  if (result.payout > 0) {
    const big = result.multiple >= BIG;
    const count = result.hits.filter(Boolean).length;
    board.querySelector(`[data-pay="${result.symbol}-${count}"]`)?.classList.add('is-hit');
    game.say(`${big ? `${t('win.big')} ` : ''}${t('slot.pay', { n: chips(result.payout) })}`, big ? 'big' : 'win');
    audio.play(big ? 'bigWin' : 'win');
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
fit();
stepper.fit();
showStops();
game.say(t('slot.ready'));
