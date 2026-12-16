/** BLACKJACK — screen */
import { audio } from '../../shared/audio.js';
import { createChipRail, stackEl } from '../../shared/bets.js';
import { cardEl, turnCard } from '../../shared/cards.js';
import { createBigWin, throwCoins } from '../../shared/fx.js';
import { chips, t } from '../../shared/i18n.js';
import { startGame, wait } from '../../shared/shell.js';
import { storage } from '../../shared/storage.js';
import { wallet } from '../../shared/wallet.js';
import { act, deal, extraBet, isValidState, legalActions, payoutOf, results, stakeOf, total } from './engine.js';
import { STRINGS } from './strings.js';

const ID = 'blackjack';
const SAVED = `hand:${ID}`;
const game = startGame({ id: ID, strings: STRINGS });

let bet = 0; // the bet for the next hand
let hand = null; // engine state
let busy = false;

/* ---------- Layout ---------- */
game.stage.innerHTML = `
  <div class="seat dealer"><div class="seat-top"><span>${t('bj.dealer')}</span><span class="sum"></span></div><div class="cards is-empty"></div></div>
  <svg class="words" viewBox="0 0 400 56" aria-hidden="true">
    <defs><path id="arc-a" d="M4 6Q200 44 396 6"/><path id="arc-b" d="M24 32Q200 66 376 32"/></defs>
    <path class="rule" d="M10 -13 Q200 19 390 -13 M10 39 Q200 77 390 39"/>
    <text font-size="21"><textPath href="#arc-a" startOffset="50%">${t('bj.feltPays')}</textPath></text>
    <text class="small" font-size="14"><textPath href="#arc-b" startOffset="50%">${t('bj.feltDealer')}</textPath></text>
  </svg>
  <div class="hands"></div>`;
const showBigWin = createBigWin(game.stage);
let endShow = () => {}; // clears the last win's coins

// The lettering only shows when the cards stay a good size; on a low table the names
// and totals move beside the cards so the cards can be bigger
game.stage.addEventListener('stagesize', fitWords);
function fitWords() {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const h = game.stage.clientHeight;
  game.stage.classList.toggle('has-words', (h - 10.6 * rem) / 2.9 >= 68);
  game.stage.classList.toggle('is-low', (h - 7.4 * rem) / 2.9 < 66);
}
fitWords();
const dealerSeat = game.stage.querySelector('.dealer');
const handsEl = game.stage.querySelector('.hands');

function addSeat() {
  const el = document.createElement('div');
  el.className = 'seat';
  el.innerHTML = `
    <div class="cards is-empty"></div>
    <div class="seat-top"><span class="who">${t('bj.you')}</span><span class="sum"></span><span class="seat-bet"></span><span class="tag" hidden></span></div>`;
  handsEl.append(el);
  return el;
}

const betting = document.createElement('div');
betting.className = 'controls';
const rail = createChipRail({ onTap: addChip });
const betRow = document.createElement('div');
betRow.className = 'controls-row';
betRow.innerHTML = `
  <button type="button" class="btn btn-clear">${t('bet.clear')}</button>
  <button type="button" class="btn btn-main btn-play">${t('bj.deal')}</button>`;
betting.append(rail.el, betRow);
const [clearBtn, dealBtn] = betRow.children;

const moves = document.createElement('div');
moves.className = 'moves';
moves.hidden = true;
moves.innerHTML = ['hit', 'stand', 'double', 'split']
  .map((a) => `<button type="button" class="btn ${a === 'hit' || a === 'stand' ? 'btn-main' : ''}" data-move="${a}">${t(`bj.${a}`)}</button>`)
  .join('');
game.controls.append(betting, moves);

/* ---------- Drawing the table ---------- */
/** Bring a row of card elements in line with `cards` (null = face down). True if something changed. */
function syncCards(row, cards) {
  let changed = false;
  if (cards.length) row.querySelector('.stack')?.remove(); // the bet moves beside the total
  for (const el of [...row.querySelectorAll('.card')].slice(cards.length)) el.remove();
  cards.forEach((id, i) => {
    const el = row.children[i];
    const key = id === null ? 'back' : String(id);
    if (!el) {
      const fresh = cardEl(id);
      fresh.classList.add('is-new');
      row.append(fresh);
      changed = true;
    } else if (el.dataset.card !== key) {
      turnCard(el, id);
      el.classList.add('is-turned');
      changed = true;
    }
  });
  row.classList.toggle('is-empty', cards.length === 0);
  return changed;
}

/**
 * @param {{ dealer: (number|null)[], hands: { cards: number[], bet: number, tag?: string }[], active?: number }} view
 */
function draw({ dealer, hands, active = -1 }) {
  let changed = syncCards(dealerSeat.querySelector('.cards'), dealer);
  const open = dealer.filter((c) => c !== null);
  dealerSeat.querySelector('.sum').textContent = open.length ? total(open).sum : '';

  while (handsEl.children.length > hands.length) handsEl.lastElementChild.remove();
  while (handsEl.children.length < hands.length) addSeat();
  game.stage.classList.toggle('is-split', hands.length > 1);
  hands.forEach((h, i) => {
    const seat = handsEl.children[i];
    changed = syncCards(seat.querySelector('.cards'), h.cards) || changed;
    seat.classList.toggle('is-active', i === active);
    seat.querySelector('.who').hidden = hands.length > 1;
    seat.querySelector('.sum').textContent = h.cards.length ? total(h.cards).sum : '';
    drawBet(seat, h);
    const tag = seat.querySelector('.tag');
    tag.hidden = !h.tag;
    tag.className = `tag ${h.tag ? `is-${h.tag}` : ''}`;
    tag.textContent = h.tag ? t(`bj.r.${h.tag}`) : '';
  });
  if (changed) audio.play('cardDeal');
}

/** Chips in the betting circle before the deal, beside the total once there are cards. */
function drawBet(seat, { bet: n, cards }) {
  const spot = cards.length ? 'side' : 'circle';
  if (seat.dataset.bet === `${spot} ${n}`) return;
  seat.dataset.bet = `${spot} ${n}`;
  seat.querySelectorAll('.stack').forEach((el) => el.remove());
  const label = seat.querySelector('.seat-bet');
  label.textContent = n ? chips(n) : '';
  if (n) (cards.length ? label : seat.querySelector('.cards')).prepend(stackEl(n, { label: !cards.length }));
}

const upCard = () => [hand.dealer[0], null];
const drawPlaying = () => draw({ dealer: upCard(), hands: hand.hands, active: hand.active });

/* ---------- Betting ---------- */
function showControls() {
  const playing = hand?.phase === 'player';
  betting.hidden = playing;
  moves.hidden = !playing;
  rail.setDisabled(busy);
  clearBtn.disabled = busy || bet === 0;
  dealBtn.disabled = busy;
  if (playing) {
    const legal = legalActions(hand);
    for (const b of moves.children) {
      const action = b.dataset.move;
      b.disabled = busy || !legal.includes(action) || extraBet(hand, action) > wallet.balance;
    }
  }
}

/** The empty table with the next bet on it. */
function showBet() {
  endShow();
  hand = null;
  draw({ dealer: [], hands: [{ cards: [], bet }] });
  game.say(bet ? `${t('bet')}: ${chips(bet)}` : t('bj.ready'));
  showControls();
}

async function addChip(n) {
  if (busy) return;
  if (bet + n > wallet.balance) {
    await game.allow(bet + n); // explains, or offers free chips
    return;
  }
  bet += n;
  audio.play('chip');
  showBet();
}

clearBtn.addEventListener('click', () => {
  bet = 0;
  audio.play('chipsBack');
  showBet();
});

/* ---------- Playing ---------- */
/**
 * Save the new state. A finished hand is paid at once, before any animation, so the
 * balance on screen is frozen first by the caller.
 */
function commit(next) {
  hand = next;
  if (hand.phase === 'done') {
    wallet.settle(ID, payoutOf(hand));
    storage.remove(SAVED);
  } else {
    storage.set(SAVED, hand);
  }
}

async function startHand() {
  if (busy) return;
  if (!bet) {
    if (await game.allow(0)) {
      audio.play('nope');
      game.say(t('bj.need'));
    }
    return;
  }
  busy = true;
  endShow();
  if (!(await game.allow(bet))) {
    busy = false;
    showControls();
    return;
  }
  wallet.bet(ID, bet);
  game.bar.hold(wallet.balance);
  storage.set(`bet:${ID}`, bet);
  commit(deal(bet));
  showControls();
  game.say('');

  const [h] = hand.hands;
  const step = (p, d) => draw({ dealer: d, hands: [{ cards: h.cards.slice(0, p), bet: h.bet }] });
  step(0, []);
  await wait(120);
  step(1, []);
  await wait(300);
  step(1, [hand.dealer[0]]);
  await wait(300);
  step(2, [hand.dealer[0]]);
  await wait(300);
  step(2, upCard());
  await wait(350);
  if (hand.phase === 'done') await finish();
  else yourTurn();
}

function yourTurn(resumed = false) {
  busy = false;
  game.bar.release();
  drawPlaying();
  const n = total(hand.hands[hand.active].cards).sum;
  if (resumed) game.say(t('bj.resumed', { n }));
  else game.say(hand.split ? t('bj.turnTwo', { i: hand.active + 1, n }) : t('bj.turn', { n }));
  showControls();
}

async function move(action) {
  if (busy || !hand || !legalActions(hand).includes(action)) return;
  const extra = extraBet(hand, action);
  if (extra > wallet.balance) return;
  busy = true;
  if (extra) {
    if (!(await game.allow(extra))) {
      busy = false;
      return;
    }
    wallet.bet(ID, extra);
    audio.play('chip');
  }
  game.bar.hold(wallet.balance);
  commit(act(hand, action));
  showControls();
  drawPlaying();
  await wait(420);
  if (hand.phase === 'done') await finish();
  else yourTurn();
}

async function finish() {
  const outcome = results(hand);
  const { dealer } = hand;
  betting.hidden = true; // keep the buttons from jumping while the dealer draws
  moves.hidden = false;
  for (const b of moves.children) b.disabled = true;

  // The dealer turns the second card, then draws one at a time
  if (outcome.some((r) => r.result !== 'bust')) game.say(t('bj.dealerTurn'));
  for (let n = 2; n <= dealer.length; n++) {
    draw({ dealer: dealer.slice(0, n), hands: hand.hands });
    await wait(700);
  }
  draw({ dealer, hands: hand.hands.map((h, i) => ({ ...h, tag: outcome[i].result })) });

  const payout = payoutOf(hand);
  const stake = stakeOf(hand);
  const n = chips(payout);
  const dealerBj = dealer.length === 2 && total(dealer).sum === 21;
  game.bar.release();
  if (payout > stake) {
    const bj = outcome[0].result === 'blackjack';
    game.say(t(bj ? 'bj.m.blackjack' : 'bj.m.win', { n }), bj ? 'big' : 'win');
    audio.play(bj ? 'bigWin' : 'win');
    endShow = bj ? showBigWin(payout) : throwCoins(handsEl, 16);
  } else if (payout === stake) game.say(t('bj.m.push', { n }));
  else if (payout > 0) game.say(t('bj.m.part', { n, m: chips(stake) }));
  else if (outcome.every((r) => r.result === 'bust')) game.say(t('bj.m.bust'));
  else game.say(t(dealerBj ? 'bj.m.dealerBj' : 'bj.m.lose'));

  // Same bet again with one tap, if there are chips for it
  if (bet > wallet.balance) bet = 0;
  busy = false;
  showControls();
}

dealBtn.addEventListener('click', startHand);
moves.addEventListener('click', (e) => {
  const action = e.target.closest('[data-move]')?.dataset.move;
  if (action) move(action);
});
const dealKey = () => {
  if (!moves.hidden) return;
  startHand();
};
game.onKey({
  Space: dealKey,
  enter: dealKey,
  h: () => move('hit'),
  s: () => move('stand'),
  d: () => move('double'),
  p: () => move('split'),
});
window.addEventListener('tambayan:wallet', () => {
  if (!busy) showControls();
});

/* ---------- Start: pick up a saved hand, or show the last bet ---------- */
const lastBet = storage.get(`bet:${ID}`);
bet = Number.isInteger(lastBet) && lastBet > 0 && lastBet <= wallet.balance ? lastBet : 0;
const saved = storage.get(SAVED);
if (isValidState(saved) && wallet.openBet(ID) === stakeOf(saved)) {
  hand = saved;
  yourTurn(true);
} else {
  storage.remove(SAVED);
  wallet.refundOpen(ID);
  showBet();
}
