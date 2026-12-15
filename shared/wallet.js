/**
 * TAMBAYAN CASINO — Play chips
 *
 * One balance shared by every game. Chips are free and have no value: there is no way
 * to buy them, sell them or send them.
 *
 * A round is `bet()` (chips leave the balance) then `settle()` (the payout, stake
 * included, comes back). Games settle the wallet as soon as the result is known and
 * animate afterwards, so closing the app mid-animation never loses anything.
 */
import { storage } from './storage.js';

export const START_CHIPS = 10000;
export const MIN_BET = 10;
/** Free chips are offered once the balance drops below this. */
export const REFILL_BELOW = 100;
const MAX_CHIPS = 1e12;

const whole = (v) => (Number.isFinite(v) && v > 0 ? Math.min(MAX_CHIPS, Math.floor(v)) : 0);

function normalize(raw) {
  if (!raw || typeof raw !== 'object' || !Number.isFinite(raw.balance)) {
    return { balance: START_CHIPS, given: START_CHIPS, refills: 0, open: {}, games: {} };
  }
  const open = {};
  for (const [id, v] of Object.entries(raw.open || {})) if (whole(v)) open[id] = whole(v);
  const games = {};
  for (const [id, g] of Object.entries(raw.games || {})) {
    games[id] = {
      rounds: whole(g?.rounds), wagered: whole(g?.wagered), returned: whole(g?.returned), biggest: whole(g?.biggest),
    };
  }
  return { balance: whole(raw.balance), given: whole(raw.given), refills: whole(raw.refills), open, games };
}

function announce() {
  if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new CustomEvent('tambayan:wallet'));
}

export function createWallet(store = storage) {
  const load = () => normalize(store.get('wallet'));
  const save = (w) => {
    store.set('wallet', w);
    announce();
  };
  const gameOf = (w, id) => (w.games[id] ||= { rounds: 0, wagered: 0, returned: 0, biggest: 0 });
  const openTotal = (w) => Object.values(w.open).reduce((a, b) => a + b, 0);

  return {
    get balance() {
      return load().balance;
    },

    /** Everything, for the Stats page. */
    snapshot() {
      return load();
    },

    /** Chips this game has on the table right now. */
    openBet(id) {
      return load().open[id] || 0;
    },

    /** Take a bet out of the balance. Can be called again in one round (double, split). */
    bet(id, amount) {
      const w = load();
      if (!Number.isInteger(amount) || amount <= 0) throw new Error(`Bad bet: ${amount}`);
      if (amount > w.balance) throw new Error('Not enough chips');
      w.balance -= amount;
      w.open[id] = (w.open[id] || 0) + amount;
      save(w);
    },

    /** Finish the round: `payout` is everything that comes back, stake included. */
    settle(id, payout) {
      const w = load();
      if (!Number.isInteger(payout) || payout < 0) throw new Error(`Bad payout: ${payout}`);
      const stake = w.open[id] || 0;
      if (!stake) throw new Error('No bet to settle');
      delete w.open[id];
      w.balance = Math.min(MAX_CHIPS, w.balance + payout);
      const g = gameOf(w, id);
      g.rounds += 1;
      g.wagered += stake;
      g.returned += payout;
      g.biggest = Math.max(g.biggest, payout);
      save(w);
    },

    /** Give back a bet whose round can't be finished (its saved hand is missing). */
    refundOpen(id) {
      const w = load();
      if (!w.open[id]) return;
      w.balance += w.open[id];
      delete w.open[id];
      save(w);
    },

    canRefill() {
      const w = load();
      return w.balance < REFILL_BELOW && openTotal(w) === 0;
    },

    /** Free chips, as often as needed. */
    refill() {
      if (!this.canRefill()) return false;
      const w = load();
      w.balance += START_CHIPS;
      w.given += START_CHIPS;
      w.refills += 1;
      save(w);
      return true;
    },

    /** What the same play would have lost for real, at 1 chip = ₱1. Never below zero. */
    moneyKept() {
      const w = load();
      return Math.max(0, w.given - w.balance - openTotal(w));
    },

    reset() {
      save(normalize(null));
    },
  };
}

export const wallet = createWallet();
