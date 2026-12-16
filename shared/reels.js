import { audio } from './audio.js';
import { getLang, t } from './i18n.js';
import { startRound } from './round.js';
import { motion, wait } from './shell.js';
import { SYMBOL_NAMES, loadSymbols } from '../games/classic-slot/symbols.js';

export function machine({ id, strings, spin, initial, paytable, falls = false }) {
  const game = startRound(id, strings, 'round.spin', root => {
    root.querySelector('.paytable').innerHTML = paytable();
  });
  loadSymbols();
  game.stage.innerHTML = `<div class="marquee"></div><div class="cabinet">
    <div class="reels"></div></div><div class="legend"></div>`;
  const title = game.stage.firstElementChild;
  const reels = game.stage.querySelector('.reels');
  const legend = game.stage.lastElementChild;
  legend.textContent = t('slot.legend');
  title.textContent = t(`game.${id}`);
  game.say(t('slot.ready'));

  function render({ grid, hits }, previous) {
    const names = SYMBOL_NAMES[getLang()];
    reels.replaceChildren();
    grid.forEach((col, x) => {
      const strip = document.createElement('div');
      strip.className = 'strip';
      const old = col.map((_, y) => y).filter(y => !previous?.hits.includes(x * col.length + y));
      const added = col.length - old.length;
      col.forEach((s, y) => {
        const cell = document.createElement('div');
        cell.className = `tile${hits.includes(x * col.length + y) ? ' match' : ''}`;
        const image = document.createElement('img');
        image.src = `../classic-slot/art/${s}.webp`;
        image.alt = names[s];
        cell.append(image);
        strip.append(cell);
        if (previous && motion(400) === 400) {
          // Retained symbols fall from their real old positions. New ones enter above.
          const from = y < added ? y - added : old[y - added];
          if (from !== y) cell.animate([
            { transform: `translateY(${100 * (from - y)}%)` }, { transform: 'translateY(0)' },
          ], { duration: 360, easing: 'cubic-bezier(.42,0,.75,1.25)' });
        }
      });
      reels.append(strip);
    });
  }
  render({ grid: initial, hits: [] });

  async function roll(frame) {
    reels.classList.add('rolling');
    audio.play('cardFlip');
    await wait(480);
    render(frame);
    reels.classList.remove('rolling');
    for (const col of reels.children) {
      if (motion(300) === 300) {
        col.animate([{ transform: 'translateY(-90%)' }, { transform: 'translateY(0)' }],
          { duration: 190, easing: 'ease-out', fill: 'backwards', delay: 65 * [...reels.children].indexOf(col) });
      }
    }
    await wait(460);
    audio.play('cardDeal');
  }

  game.play(async bet => {
    const { frames, multiple } = spin();
    await game.settle(bet * multiple, async () => {
      game.say(t('round.spinning'));
      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i];
        title.textContent = i === 0 ? t(`game.${id}`) : t('slot.extra', { n: i });
        if (falls && i) {
          render(frame, frames[i - 1]);
          await wait(380);
          audio.play('cardDeal');
        } else await roll(frame);
        legend.textContent = !falls && !i && frame.bonus ? t('slot.bonus')
          : frame.multiple ? `${frame.multiple}×` : t('slot.legend');
        if (i + 1 < frames.length) {
          await wait(680);
          if (falls) {
            reels.classList.add('clearing');
            await wait(190);
            reels.classList.remove('clearing');
          }
        }
      }
      if (multiple) legend.textContent = `${t('slot.total')} · ${multiple}×`;
    });
  });
}
