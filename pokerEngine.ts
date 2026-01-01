
import { Card, Rank, Suit, HandStrength, SimulationResult } from './pokerTypes';

const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
const SUITS: Suit[] = ['s', 'h', 'd', 'c'];

export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit });
    }
  }
  return deck;
};

const rankToValue = (rank: Rank): number => RANKS.indexOf(rank) + 2;

export const evaluateHand = (cards: Card[]): { score: number, strength: HandStrength, name: string } => {
  const values = cards.map(c => rankToValue(c.rank)).sort((a, b) => b - a);
  const suits = cards.map(c => c.suit);
  
  const counts: Record<number, number> = {};
  values.forEach(v => counts[v] = (counts[v] || 0) + 1);
  
  const sortedCounts = Object.entries(counts)
    .map(([val, count]) => ({ val: parseInt(val), count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  const isFlush = new Set(suits).size === 1;
  let isStraight = false;
  const uniqueValues = Array.from(new Set(values)).sort((a, b) => b - a);
  
  if (uniqueValues.length >= 5) {
    for (let i = 0; i <= uniqueValues.length - 5; i++) {
      if (uniqueValues[i] - uniqueValues[i + 4] === 4) {
        isStraight = true;
        break;
      }
    }
    // Low straight A-2-3-4-5
    if (!isStraight && uniqueValues.includes(14) && uniqueValues.includes(2) && uniqueValues.includes(3) && uniqueValues.includes(4) && uniqueValues.includes(5)) {
        isStraight = true;
    }
  }

  // Basic hand strength logic
  if (isFlush && isStraight) return { score: 800 + values[0], strength: HandStrength.StraightFlush, name: '同花順' };
  if (sortedCounts[0].count === 4) return { score: 700 + sortedCounts[0].val, strength: HandStrength.FourOfAKind, name: '四條' };
  if (sortedCounts[0].count === 3 && sortedCounts[1]?.count >= 2) return { score: 600 + sortedCounts[0].val, strength: HandStrength.FullHouse, name: '葫蘆' };
  if (isFlush) return { score: 500 + values[0], strength: HandStrength.Flush, name: '同花' };
  if (isStraight) return { score: 400 + values[0], strength: HandStrength.Straight, name: '順子' };
  if (sortedCounts[0].count === 3) return { score: 300 + sortedCounts[0].val, strength: HandStrength.ThreeOfAKind, name: '三條' };
  if (sortedCounts[0].count === 2 && sortedCounts[1]?.count === 2) return { score: 200 + sortedCounts[0].val, strength: HandStrength.TwoPair, name: '兩對' };
  if (sortedCounts[0].count === 2) return { score: 100 + sortedCounts[0].val, strength: HandStrength.OnePair, name: '一對' };
  
  return { score: values[0], strength: HandStrength.HighCard, name: '高牌' };
};

export const runMonteCarlo = (userCards: Card[], numOpponents: number = 1, trials: number = 1000): SimulationResult => {
  let wins = 0;
  let draws = 0;
  const fullDeck = createDeck();
  
  // Remove user cards from deck
  const remainingDeck = fullDeck.filter(dc => 
    !userCards.some(uc => uc.rank === dc.rank && uc.suit === dc.suit)
  );

  for (let i = 0; i < trials; i++) {
    // Shuffle remaining deck
    const shuffled = [...remainingDeck].sort(() => Math.random() - 0.5);
    
    // Deal community cards (assuming pre-flop simulation)
    const board = shuffled.slice(0, 5);
    const afterBoard = shuffled.slice(5);
    
    const userBest = evaluateHand([...userCards, ...board]);
    
    let isWin = true;
    let isDraw = false;

    for (let j = 0; j < numOpponents; j++) {
      const oppCards = afterBoard.slice(j * 2, j * 2 + 2);
      const oppBest = evaluateHand([...oppCards, ...board]);
      
      if (oppBest.score > userBest.score) {
        isWin = false;
        break;
      } else if (oppBest.score === userBest.score) {
        isDraw = true;
      }
    }

    if (isWin) {
      if (isDraw) draws++;
      else wins++;
    }
  }

  const currentHand = evaluateHand(userCards);

  return {
    winRate: (wins / trials) * 100,
    drawRate: (draws / trials) * 100,
    totalTrials: trials,
    handName: currentHand.name
  };
};
