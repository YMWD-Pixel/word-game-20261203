// Every tuning number and colour in one place.
export const ROUNDS_PER_GAME = 10;
export const HEARTS = 3;
export const ROUND_SECONDS = 20;
export const POINTS_PER_VOWEL = 10;
export const HINT_COST = 15;
export const STREAK_BONUS = 5;

/** Which tier a round draws its word from: 1-3 easy, 4-7 middle, 8-10 hard. */
export function tierForRound(round) {
  if (round <= 3) return 0;
  if (round <= 7) return 1;
  return 2;
}

export const PALETTE = {
  page: '#14101f',
  panel: '#221b33',
  panelEdge: '#3d2f5c',
  ink: '#f5efe0',
  muted: '#b3a8cc',
  gold: '#f2c94c',
  thief: '#e5534b',
  good: '#4ade80',
  bad: '#f87171',
  tile: '#2e2447',
  tileEdge: '#574a7d',
  vowel: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'vowel-heist.best';
