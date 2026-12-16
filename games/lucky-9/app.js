import { audio } from '../../shared/audio.js';
import { t } from '../../shared/i18n.js';
import { nineTable } from '../../shared/nine-table.js';
import { startRound } from '../../shared/round.js';
import { deal, mayDraw, resolve, valid } from './engine.js';
import { STRINGS } from './strings.js';

const game = startRound('lucky-9', STRINGS, 'round.deal');
const table = nineTable(game, 'round.you');
const stand = document.createElement('button');
stand.className = 'btn';
stand.textContent = t('nine.stand');
stand.hidden = true;
game.row.prepend(stand);
const ribbon = document.createElement('div');
ribbon.className = 'ribbon';
ribbon.textContent = t('nine.house');
game.stage.prepend(ribbon);

let hand = game.restore(valid);
function prompt() {
  table.show(hand.player);
  stand.hidden = false;
  game.button.textContent = t('round.draw');
  game.say(t('nine.pick'));
}
if (hand) prompt();
else game.say(t('nine.ready'));

const play = game.play(async (bet, draw = true) => {
  const taking = !!hand && draw;
  if (!hand) {
    hand = deal();
    if (mayDraw(hand)) {
      game.save(hand);
      audio.play('cardDeal');
      prompt();
      return;
    }
  }
  stand.hidden = true;
  const result = resolve(hand, taking);
  hand = null;
  game.say(t('round.wait'));
  const key = { player: 'round.you', banker: 'round.bank', tie: 'round.tie' }[result.result];
  await game.settle(result.multiple * bet, () => table.reveal(result), t(key));
});
stand.addEventListener('click', () => { if (hand) play(false); });
