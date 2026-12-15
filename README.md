# Tambayan Casino

Casino games with free play chips, for phones. No ads, accounts, purchases or links to other
sites, and it works offline. Plain JavaScript with no build step or dependencies. English and
Tagalog.

| Game | Long-run return |
|---|---|
| **Perya 7s**: 3-reel slot machine | 94.8% |
| **Color Game**: three dice, six colors | 92.1% |
| **Blackjack**: 6 decks, dealer stands on 17, pays 3 to 2 | 99.5% with best play |

More games are planned.

## Run it

```bash
python -m http.server 8000
```

Open `http://localhost:8000`. To try it on a phone on the same Wi-Fi, open the computer's address
instead, such as `http://192.168.1.20:8000`. Offline play and adding a proper home-screen app need
the published `https` site.

## Test it

```bash
node --test tests/*.test.mjs     # rules, wallet, translations, no outside links
node tools/check-odds.mjs        # work out every game's return from its real rules
```

## Add a game

1. Add it to `shared/games.js`, with its name and one-line description in `shared/strings.js`.
2. Run `node tools/new-game-page.mjs` to create its page.
3. In `games/<id>/`, write `engine.js` (rules only: no screen, no wallet), `strings.js` (`en` and
   `tl`, including `help`), `style.css` and `app.js`. `games/color-game/` is a good example.
4. In `app.js`, start with `startGame()` from `shared/shell.js`. For each round: `game.allow(bet)`,
   `wallet.bet()`, work out the result, `wallet.settle()`, and only then animate it.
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
