import { audio } from '../../shared/audio.js';
import { t } from '../../shared/i18n.js';
import { nineTable } from '../../shared/nine-table.js';
import { startRound } from '../../shared/round.js';
import { storage } from '../../shared/storage.js';
import { deal, payout } from './engine.js';
import { STRINGS } from './strings.js';

const game = startRound('baccarat', STRINGS, 'round.deal');
const table = nineTable(game, 'bac.player');
const sides = { player: 'bac.player', tie: 'round.tie', banker: 'round.bank' };
const road = document.createElement('div');
road.className = 'road';
const saved = storage.get('bet:baccarat-road');
const recent = Array.isArray(saved) ? saved.filter(s => Object.hasOwn(sides, s)).slice(-36) : [];
function showRoad() {
  road.innerHTML = recent.map(s => `<b class="${s}" aria-label="${t(sides[s])}">${t(sides[s])[0]}</b>`).join('');
  while (road.children.length < 36) road.append(document.createElement('i'));
}
showRoad();
const choices = document.createElement('div');
choices.className = 'sides';
game.stage.append(road, choices);
let side;
for (const [s, key] of Object.entries(sides)) {
  const b = document.createElement('button');
  b.className = `btn ${s}`;
  b.innerHTML = `${t(key)}<small>${({ player: '1 ∶ 1', banker: '0.95 ∶ 1', tie: '8 ∶ 1' })[s]}</small>`;
  b.addEventListener('click', () => {
    if (game.locked) return;
    side = side === s ? null : s;
    game.setUnit(side === 'banker' ? 20 : 10);
    audio.play('chip');
    for (const el of choices.children) el.setAttribute('aria-pressed', String(el === b && !!side));
    game.say(side === 'banker' ? t('bac.units') : side ? t(key) : t('round.pick'));
  });
  choices.append(b);
}
game.say(t('round.pick'));
game.play(async bet => {
  const hand = deal();
  recent.push(hand.result);
  if (recent.length > 36) recent.shift();
  storage.set('bet:baccarat-road', recent);
  game.say(t('round.wait'));
  await game.settle(payout(side, hand.result, bet), async () => {
    await table.reveal(hand);
    showRoad();
  }, t(sides[hand.result]));
}, () => {
  if (!side) game.say(t('round.none'));
  else if (side === 'banker' && game.bet % 20) game.say(t('bac.units'));
  else return true;
  return false;
});
