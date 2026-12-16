import { audio } from './audio.js';
import { getLang, t } from './i18n.js';
import { startRound } from './round.js';
import { motion, wait } from './shell.js';
import { symbolEl } from './reel-art.js';

export function machine({ id, strings, spin, reel, pays, initial, paytable, falls = false }) {
  const game = startRound(id, strings, 'round.spin', root => {
    paytable(root.querySelector('.paytable'));
  });
  document.body.classList.add('slot-machine');
  const lang = getLang();
  audio.register({
    ratchet({ noise, tone }) {
      noise({ duration: .045, gain: .1, filterType: 'lowpass', freq: 1100 });
      tone({ type: 'triangle', freq: 310, endFreq: 110, gain: .08, duration: .075 });
    },
  });
  game.stage.innerHTML = `<div class="marquee" aria-hidden="true"></div><div class="cabinet">
    <div class="reels"></div></div><div class="legend"></div>`;
  const reels = game.stage.querySelector('.reels');
  const legend = game.stage.lastElementChild;
  legend.textContent = t('slot.legend');
  if (pays) {
    // Extra space on tall cabinets carries the payouts for a full row.
    const strip = document.createElement('div');
    strip.className = 'glass-pays';
    const label = document.createElement('b');
    label.textContent = t('slot.five');
    strip.append(label);
    for (const [symbol, awards] of Object.entries(pays)) {
      const entry = document.createElement('span');
      entry.append(symbolEl(id, symbol, lang), `${awards[2]}×`);
      strip.append(entry);
    }
    game.stage.querySelector('.marquee').after(strip);
  }
  game.say(t('slot.ready'));

  function tile(symbol, hit = false) {
    const cell = document.createElement('div');
    cell.className = hit ? 'tile match' : 'tile';
    cell.append(symbolEl(id, symbol, lang));
    return cell;
  }

  function render({ grid, hits }, previous) {
    reels.replaceChildren();
    grid.forEach((col, x) => {
      const strip = document.createElement('div');
      strip.className = 'strip';
      const old = col.map((_, y) => y).filter(y => !previous?.hits.includes(x * col.length + y));
      const added = col.length - old.length;
      col.forEach((s, y) => {
        const cell = tile(s, hits.includes(x * col.length + y));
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

  // Wind from the visible trio to the drawn trio on the real cyclic strip.
  // Each animated column has its own braking time, independent of the prize.
  const locate = col => reel.findIndex((_, i) =>
    col.every((s, y) => s === reel[(i + y) % reel.length]));
  let resting = initial;
  async function roll(frame) {
    audio.play('cardFlip');
    if (motion(500) < 500) {
      await wait(120);
      render(frame);
    } else if (falls) {
      render(frame);
      await Promise.all([...reels.children].map(async (strip, x) => {
        const drop = strip.animate([
          { transform: 'translateY(-104%)' }, { transform: 'translateY(2%)', offset: .88 },
          { transform: 'translateY(0)' },
        ], { duration: 470, delay: x * 75, easing: 'ease-in-out', fill: 'backwards' });
        await drop.finished;
        audio.play('ratchet');
      }));
    } else {
      reels.classList.add('rolling');
      await Promise.all([...reels.children].map(async (strip, x) => {
        const to = locate(frame.grid[x]);
        const distance = reel.length + (locate(resting[x]) - to + reel.length) % reel.length;
        const run = Array.from({ length: distance + 3 }, (_, y) => tile(reel[(to + y) % reel.length]));
        strip.replaceChildren(...run);
        const turn = strip.animate([
          { transform: `translateY(-${distance * 100 / 3}%)`, easing: 'cubic-bezier(.25,.42,.42,1)' },
          { transform: 'translateY(2%)', offset: .93 }, { transform: 'translateY(0)' },
        ], { duration: 910 + x * 168 });
        await turn.finished;
        audio.play('ratchet');
        strip.replaceChildren(...run.slice(0, 3));
      }));
      reels.classList.remove('rolling');
      render(frame);
    }
    resting = frame.grid;
  }

  game.play(async bet => {
    const { frames, multiple } = spin();
    await game.settle(bet * multiple, async () => {
      for (let i = 0; i < frames.length; i++) {
        const frame = frames[i];
        game.say(i ? t('slot.extra', { n: i }) : t('round.spinning'));
        legend.textContent = t('slot.legend');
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
