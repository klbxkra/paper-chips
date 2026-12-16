/**
 * PAPER CHIPS — Choosing a bet
 *
 * createChipRail: a row of five chips. Games either add the tapped chip to the bet
 * (onTap) or keep one selected for placing on the table (select: true).
 * createBetStepper: − amount +, for games with a single bet button.
 * Bigger chips appear as the balance grows.
 */
import { audio } from './audio.js';
import { chips, t } from './i18n.js';
import { storage } from './storage.js';
import { MIN_BET, wallet } from './wallet.js';

const RAILS = [
  [0, [10, 50, 100, 500, 1000]],
  [50000, [100, 500, 1000, 5000, 10000]],
  [500000, [1000, 5000, 10000, 50000, 100000]],
  [5000000, [10000, 50000, 100000, 500000, 1000000]],
];
const LEVELS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];

export const railFor = (balance) => RAILS.filter(([from]) => balance >= from).pop()[1];

/** 500, 1K, 10K, 1M */
export function shortChips(n) {
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1000) return `${+(n / 1000).toFixed(1)}K`;
  return String(n);
}

/** Colour class by first digit and size, so a chip looks the same wherever it appears. */
export const chipClass = (n) => `chip-${[10, 50, 100, 500, 1000, 5000, 10000].filter((v) => n >= v).pop() || 10}`;

const VALUES = [10000, 5000, 1000, 500, 100, 50, 10];
const TALLEST = 5;

/** A bet as a small stack of real chips, biggest at the bottom. `label` puts the total on top. */
export function stackEl(n, { label = true } = {}) {
  const el = document.createElement('span');
  el.className = 'stack';
  let rest = n;
  const pile = [];
  for (const v of VALUES) {
    while (rest >= v && pile.length < TALLEST) {
      pile.push(v);
      rest -= v;
    }
  }
  el.style.setProperty('--n', String(pile.length));
  pile.forEach((v, i) => {
    const chip = document.createElement('i');
    chip.className = `chip chip-${v}`;
    chip.style.setProperty('--i', String(i));
    if (i === pile.length - 1) {
      chip.classList.add('is-new');
      if (label) chip.textContent = n < 10000 ? chips(n) : shortChips(n);
      chip.classList.toggle('is-long', chip.textContent.length > 4);
    }
    el.append(chip);
  });
  return el;
}

export function createChipRail({ select = false, onTap = () => {} } = {}) {
  const el = document.createElement('div');
  el.className = 'chip-rail';
  let value = 100;
  let shown = '';
  let disabled = false;

  const render = () => {
    const rail = railFor(wallet.balance);
    if (!rail.includes(value)) value = rail[1];
    if (shown !== rail.join()) {
      shown = rail.join();
      el.innerHTML = '';
      for (const n of rail) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `chip ${chipClass(n)}`;
        b.dataset.value = String(n);
        b.textContent = shortChips(n);
        b.setAttribute('aria-label', t('bet.chip', { n: chips(n) }));
        el.append(b);
      }
    }
    for (const b of el.children) {
      b.disabled = disabled;
      if (select) b.setAttribute('aria-pressed', String(Number(b.dataset.value) === value));
    }
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    value = Number(b.dataset.value);
    if (select) audio.play('chip');
    render();
    onTap(value);
  });
  render();
  return {
    el,
    get value() {
      return value;
    },
    setDisabled(v) {
      disabled = v;
      render();
    },
    render,
  };
}

export function createBetStepper(id) {
  const el = document.createElement('div');
  el.className = 'stepper';
  el.innerHTML = `
    <button type="button" class="btn step" aria-label="${t('bet.less')}">−</button>
    <div class="step-value"><span>${t('bet')}</span><strong aria-live="polite"></strong></div>
    <button type="button" class="btn step" aria-label="${t('bet.more')}">+</button>`;
  const [less, more] = el.querySelectorAll('button');
  const amount = el.querySelector('strong');
  let bet = LEVELS.includes(storage.get(`bet:${id}`)) ? storage.get(`bet:${id}`) : 100;
  let levels = LEVELS;
  let disabled = false;

  const showStake = n => {
    amount.textContent = chips(n);
    amount.classList.toggle('long-bet', n >= 10000);
  };
  const render = () => {
    showStake(bet);
    const i = levels.indexOf(bet);
    less.disabled = disabled || i === 0;
    more.disabled = disabled || i === levels.length - 1 || levels[i + 1] > Math.max(wallet.balance, MIN_BET);
  };
  const move = (d) => {
    bet = levels[levels.indexOf(bet) + d];
    storage.set(`bet:${id}`, bet);
    audio.play('chip');
    render();
  };
  less.addEventListener('click', () => move(-1));
  more.addEventListener('click', () => move(1));
  render();
  return {
    el,
    get value() {
      return bet;
    },
    showStake,
    // Banker commission must come out to a whole number of chips.
    setUnit(unit) {
      levels = LEVELS.filter(n => n % unit === 0);
      if (!levels.includes(bet)) bet = levels.filter(n => n <= bet).pop() || levels[0];
      render();
    },
    /** After a loss: lower the bet to the largest step the balance still covers. */
    fit() {
      if (bet > wallet.balance && wallet.balance >= MIN_BET) bet = levels.filter((n) => n <= wallet.balance).pop() || levels[0];
      render();
    },
    setDisabled(v) {
      disabled = v;
      render();
    },
  };
}
