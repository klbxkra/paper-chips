import { shuffledDecks } from '../../shared/cards.js';
import { natural, point, score, winner } from '../../shared/nine.js';

export function bankerDraws(total, third) {
  if (third === undefined) return total <= 5;
  if (total <= 2) return true;
  if (total === 3) return third !== 8;
  if (total === 4) return third >= 2 && third <= 7;
  if (total === 5) return third >= 4 && third <= 7;
  return total === 6 && (third === 6 || third === 7);
}

export function deal(cards = shuffledDecks(8)) {
  const player = [cards[0], cards[2]];
  const banker = [cards[1], cards[3]];
  if (!natural(player, banker)) {
    if (score(player) <= 5) player.push(cards[4]);
    const third = player.length === 3 ? point(player[2]) : undefined;
    if (bankerDraws(score(banker), third)) banker.push(cards[player.length + 2]);
  }
  return { player, banker, result: winner(score(player), score(banker)) };
}

export function payout(side, result, bet) {
  if (side === result) return side === 'banker' ? bet * 39 / 20 : side === 'player' ? 2 * bet : 9 * bet;
  return result === 'tie' ? bet : 0;
}
