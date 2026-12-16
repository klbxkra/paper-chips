import { audio } from './audio.js';
import { cardEl } from './cards.js';
import { t } from './i18n.js';
import { score } from './nine.js';
import { wait } from './shell.js';

export function nineTable(game, playerKey) {
  const table = document.createElement('div');
  table.className = 'nine-table';
  game.stage.append(table);
  function show(player = [null, null], banker = [null, null], result) {
    table.replaceChildren();
    for (const [side, cards, key] of [['banker', banker, 'round.bank'], ['player', player, playerKey]]) {
      const seat = document.createElement('div');
      seat.className = `nine-seat ${side}${result === side ? ' leader' : ''}`;
      const label = document.createElement('div');
      label.textContent = t(key);
      const total = document.createElement('strong');
      total.textContent = cards.includes(null) ? '–' : score(cards);
      label.append(total);
      seat.append(label, ...cards.map(cardEl));
      table.append(seat);
    }
  }
  show();
  return {
    show,
    async reveal({ player, banker, result }) {
      audio.play('cardDeal');
      show(player.slice(0, 2));
      await wait(340);
      show(player, banker.slice(0, 2));
      audio.play('cardFlip');
      await wait(360);
      if (banker.length === 3) audio.play('cardDeal');
      show(player, banker, result);
    },
  };
}
