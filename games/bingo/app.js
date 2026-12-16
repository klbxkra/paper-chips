import { audio } from '../../shared/audio.js';
import { t } from '../../shared/i18n.js';
import { startRound } from '../../shared/round.js';
import { wait } from '../../shared/shell.js';
import { daub, line, PRIZE, start, ticket, valid, winner } from './engine.js';
import { STRINGS } from './strings.js';

const game = startRound('bingo', STRINGS, 'bingo.start');
const letters = 'BINGO';
game.stage.innerHTML = `<div class="calls"></div>
  <div class="ticket">${[...letters].map(c => `<b>${c}</b>`).join('')}</div>
  <label><input type="checkbox" checked> ${t('bingo.auto')}</label>`;
const [calls, grid, label] = game.stage.children;
const auto = label.firstElementChild;
let state = game.restore(s => valid(s) && typeof s.auto === 'boolean');
let preview = state?.tickets[0] || ticket();
let playing = false;

function show(s) {
  const balls = s?.balls.slice(0, s.called) || [];
  const marks = new Set(s?.marked || [0]);
  const winning = line(preview, marks);
  calls.innerHTML = balls.length ? balls.slice(-5).map(n =>
    `<b class="ball-${Math.floor((n - 1) / 15)}"><span>${letters[Math.floor((n - 1) / 15)]}${n}</span></b>`).join('') : t('bingo.ready');
  preview.forEach((n, i) => {
    const b = grid.children[i + 5];
    b.textContent = n || '★';
    b.disabled = !state || playing || auto.checked || marks.has(n) || !balls.includes(n);
    b.className = winning?.includes(i) ? 'line' : marks.has(n) ? 'marked' : balls.includes(n) ? 'available' : '';
  });
}
for (let i = 0; i < 25; i++) {
  const b = document.createElement('button');
  b.onclick = () => {
    if (playing || !state) return;
    state = daub(state, preview[i]);
    audio.play('chip');
    game.save(state);
    show(state);
    if (line(preview, new Set(state.marked))) play();
  };
  grid.append(b);
}
function prompt() {
  game.button.textContent = t(auto.checked ? 'bingo.resume' : 'bingo.next');
  game.say(t(auto.checked ? 'bingo.paused' : 'bingo.mark'));
}
auto.onchange = () => {
  if (state) {
    state.auto = auto.checked;
    game.save(state);
    prompt();
    show(state);
  }
};
if (state) {
  auto.checked = state.auto;
  prompt();
} else game.say(t('bingo.hint'));
show(state);

const play = game.play(async bet => {
  if (!state) {
    state = { ...start(), auto: auto.checked };
    preview = state.tickets[0];
  }
  playing = true;
  auto.disabled = true;
  if (state.auto) state = daub(state);
  while (winner(state) === undefined) {
    state.called++;
    if (state.auto) state = daub(state);
    game.save(state);
    audio.play('cardDeal');
    if (!state.auto) {
      // Leave time to mark this ball, even if an opponent just finished.
      playing = false;
      auto.disabled = false;
      show(state);
      prompt();
      return;
    }
    game.say(t('bingo.count', { n: state.called }));
    show(state);
    await wait(475);
  }
  const won = winner(state) === 0;
  const final = state;
  state = null;
  await game.settle(won ? Math.round(bet * PRIZE) : 0, async () => {
    show(final);
    await wait(300);
  }, t(won ? 'bingo.win' : 'bingo.other'));
  playing = false;
  auto.disabled = false;
});
