import { audio } from '../../shared/audio.js';
import { cardEl } from '../../shared/cards.js';
import { chips, t } from '../../shared/i18n.js';
import { startRound } from '../../shared/round.js';
import { wait } from '../../shared/shell.js';
import { deal, draw, valid, rank, HANDS, PAY } from './engine.js';
import { STRINGS } from './strings.js';

const game = startRound('video-poker', STRINGS, 'round.deal');
const name = i => t(`vp.${HANDS[i]}`);
game.stage.innerHTML = `<div class="prizes">${PAY.map((pay, i) =>
  i ? `<div data-rank="${i}"><span>${name(i)}</span><b>${pay}×</b><strong></strong></div>` : '').reverse().join('')}</div>
  <div class="poker-cards"></div>`;
const row = game.stage.lastElementChild;
// Like a cabinet pay glass, show the prize for the stake on the meter.
function showPayouts() {
  for (const item of game.stage.firstElementChild.children) {
    item.querySelector('strong').textContent = chips(PAY[Number(item.dataset.rank)] * game.bet);
  }
}
game.controls.querySelector('.stepper').addEventListener('click', showPayouts);
window.addEventListener('tambayan:wallet', () => queueMicrotask(showPayouts));
let hand = game.restore(valid);
function render(cards, held = []) {
  const index = cards.includes(null) ? 0 : rank(cards);
  for (const el of game.stage.firstElementChild.children) {
    el.classList.toggle('current', Number(el.dataset.rank) === index);
  }
  row.replaceChildren();
  cards.forEach((c, i) => {
    const b = document.createElement('button');
    b.disabled = !hand;
    b.setAttribute('aria-pressed', String(!!held[i]));
    b.append(cardEl(c));
    const tag = document.createElement('span');
    tag.textContent = held[i] ? t('vp.held') : t('vp.hold');
    tag.hidden = !hand;
    b.append(tag);
    b.addEventListener('click', () => {
      if (!hand || game.busy) return;
      hand.held[i] = !hand.held[i];
      audio.play('chip');
      game.save(hand);
      showDeal();
      row.children[i].focus({ preventScroll: true });
    });
    row.append(b);
  });
}

function showDeal() {
  render(hand.cards.slice(0, 5), hand.held);
  game.button.textContent = t('round.draw');
  game.say(t('vp.choose'));
}
showPayouts();
if (hand) showDeal();
else {
  render(Array(5).fill(null));
  game.say(t('vp.ready'));
}
game.play(async bet => {
  if (!hand) {
    hand = deal();
    game.save(hand);
    audio.play('cardDeal');
    showDeal();
    return;
  }
  const result = draw(hand);
  const hidden = result.cards.map((c, i) => hand.held[i] ? c : null);
  hand = null;
  game.say(t('round.wait'));
  await game.settle(result.multiple * bet, async () => {
    render(hidden);
    await wait(340);
    audio.play('cardFlip');
    render(result.cards);
  }, result.index ? name(result.index) : '');
  // The next bet can drop to a lower level after a loss.
  requestAnimationFrame(showPayouts);
});
