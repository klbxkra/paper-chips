# Paper Chips

Casino games with free play chips, for phones. No ads, accounts, purchases or links to other
sites, and it works offline. Plain JavaScript with no build step or dependencies. English and
Tagalog.

| Game | Long-run return |
|---|---|
| **Ruby Sevens** · 3-reel slot machine | 94.8% |
| **Color Game** · three dice, six colors | 92.1% |
| **Blackjack** · 6 decks, dealer stands on 17, pays 3 to 2 | 99.5% with best play |
| **Star Lanterns** · five reels, three rows, five free spins | 94.7% |
| **Orchard Gold** · match six or more anywhere, then tumble | About 95% |
| **Baccarat** · eight decks, 5% Banker commission | 98.9% Banker, 98.8% Player, 85.6% Tie |
| **Roulette** · single zero, one number or group per spin | 97.3% |
| **Video Poker** · full-pay 9/6 Jacks or Better | 99.5% with best play |
| **Lucky 9** · Paper Chips house rules | 99.5% with best play |
| **Bingo** · 75 balls, four computer opponents | 92% with auto-daub |
| **Keno** · pick 1–10, draw 20 of 80 | 92.5% |

### Lucky 9 house rules

Use one fresh deck per hand. Aces count as one, tens and court cards as zero. Only the last
digit counts. An initial 8 or 9 on either side ends the hand. Otherwise the player can draw
one card or stand on 0–5 and must stand on 6–7. The banker draws on 0–5 and stands on 6–7.
Higher wins and pays even money. Ties return the stake except 0–0, which the banker wins.
This is a provisional house variant. The engine and both help texts live in `games/lucky-9/`.

## Run it

```bash
python tools/serve.py
```

Open `http://localhost:8000`. To try it on a phone on the same Wi-Fi, open the computer's address
instead, such as `http://192.168.1.20:8000`. Offline play and adding a proper home-screen app need
the published `https` site.

## Test it

```bash
node --test tests/*.test.mjs     # rules, wallet, translations, no outside links
node tools/check-odds.mjs        # work out every game's return from its real rules
```

The odds tool enumerates all video poker deals and hold choices, weights baccarat and Lucky 9
deals without replacement, and checks the prize tables. Orchard Gold and Blackjack use seeded
simulations with approximate 95% confidence intervals. The checks take longer than a normal
game because they run millions of rounds.

## Add a game

1. Add it to `shared/games.js`, with its name and one-line description in `shared/strings.js`.
2. Run `node tools/new-game-page.mjs` to create its page.
3. In `games/<id>/`, write `engine.js` (rules only: no screen, no wallet), `strings.js` (`en` and
   `tl`, including `help`), `style.css` and `app.js`. `games/color-game/` is a good example.
4. In `app.js`, start with `startGame()` from `shared/shell.js`. For each round: `game.allow(bet)`,
   `wallet.bet()`, work out the result, `wallet.settle()`, and only then animate it.
   For a single stake, `startRound()` in `shared/round.js` wraps these steps and supports saved hands.
5. Add the odds to `tools/check-odds.mjs` and `tests/odds.test.mjs`, rules tests in `tests/`, and a
   picture for the menu in `shared/menu.js` and `shared/pages.css`.
6. Run `node tools/update-sw.mjs`. Do this after **every** change to the site: it refreshes the
   offline list and bumps the version, which is how installed copies find out about updates.

## Rules every game follows

- Draws use `shared/rng.js` (the phone's secure generator) and never depend on the balance, the bet
  or past results.
- Winning sounds and colors only appear when the payout is bigger than the bet.
- The return shown to players is calculated and checked by a test.
- No auto-play, daily rewards or streaks.
