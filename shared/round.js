/** Single-stake games. The screen owns the moves, this owns the bet and settlement. */
import { audio } from './audio.js';
import { createBetStepper } from './bets.js';
import { throwCoins } from './fx.js';
import { chips, t } from './i18n.js';
import { startGame } from './shell.js';
import { storage } from './storage.js';
import { wallet } from './wallet.js';

export function startRound(id, strings, action, onHelp) {
  const game = startGame({ id, strings, onHelp });
  game.controls.classList.add('single-bet');
  const stepper = createBetStepper(id);
  const row = document.createElement('div');
  row.className = 'controls-row';
  const button = document.createElement('button');
  button.className = 'btn btn-main btn-play';
  button.textContent = t(action);
  row.append(button);
  game.controls.append(stepper.el, row);

  let stake = 0;
  let busy = false;
  let stop = () => {};
  const key = `hand:${id}`;
  const update = () => {
    stepper.setDisabled(busy || !!stake);
    for (const b of row.children) b.disabled = busy;
    if (!stake) stepper.fit();
    else stepper.showStake(stake);
  };
  window.addEventListener('tambayan:wallet', () => { if (!busy) update(); });
  // A restored history page can hold a hand that another visit already settled.
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  update();

  function finish(payout, label = '') {
    game.bar.release();
    const won = payout > stake;
    const message = payout === 0 ? t('round.loss') : payout === stake ? t('round.push')
      : t('round.back', { n: chips(payout) });
    game.say([label, message].filter(Boolean).join(' · '), won ? 'win' : '');
    if (won) {
      audio.play('win');
      stop = throwCoins(game.stage, 15);
    }
    stake = 0;
    button.textContent = t(action);
  }

  return {
    ...game, button, row, setUnit: stepper.setUnit,
    get locked() { return busy || !!stake; },
    get busy() { return busy; },
    get bet() { return stake || stepper.value; },
    save(state) { storage.set(key, { stake, state }); },
    restore(valid) {
      const saved = storage.get(key);
      if (saved?.stake > 0 && saved.stake % 10 === 0 && saved.stake === wallet.openBet(id) && valid(saved.state)) {
        stake = saved.stake;
        update();
        return saved.state;
      }
      wallet.refundOpen(id);
      storage.remove(key);
      return null;
    },
    // Charge on the first move only. Later moves resume the same open stake.
    play(move, check = () => true) {
      if (!wallet.openBet(id)) storage.remove(key);
      else if (!stake) wallet.refundOpen(id);
      async function run(option) {
        if (busy || (!stake && !check())) return;
        if (wallet.openBet(id) !== stake) {
          location.reload();
          return;
        }
        busy = true;
        update();
        try {
          if (!stake) {
            if (!(await game.allow(stepper.value))) return;
            stop();
            stake = stepper.value;
            wallet.bet(id, stake);
          }
          await move(stake, option);
        } finally {
          busy = false;
          update();
        }
      }
      const primary = () => run();
      button.addEventListener('click', primary);
      game.onKey({ Space: primary, enter: primary });
      return run;
    },
    // Commit first, then show the draw. Leaving during the reveal costs nothing.
    async settle(payout, reveal, label) {
      game.bar.hold(wallet.balance);
      wallet.settle(id, payout);
      storage.remove(key);
      try { await reveal(); }
      finally { finish(payout, label); }
    },
  };
}
