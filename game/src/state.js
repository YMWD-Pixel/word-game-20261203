// The game itself, with no DOM in it: the state machine for one game of Vowel
// Heist. The Vowel Thief stole every vowel from a word; the player types the
// missing vowels back in order, using the clue. Three hearts, ten rounds, words
// get longer and rarer, and a fast solve pays a time bonus.
import {
  HEARTS,
  HINT_COST,
  POINTS_PER_VOWEL,
  ROUNDS_PER_GAME,
  ROUND_SECONDS,
  STREAK_BONUS,
  tierForRound,
} from './config.js';
import { pickWord, vowelSlots } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** How long the full word stays on screen after a timeout before the next round. */
const REVEAL_SECONDS = 2.5;

export function createGame(random) {
  const state = {
    screen: SCREEN_TITLE,
    round: 1,
    score: 0,
    streak: 0,
    bestStreak: 0,
    hearts: HEARTS,
    solved: 0,
    wordsSolved: [],
    word: null,
    clue: '',
    slots: [],
    /** filled[i] is the letter typed into slots[i], or '' while it is empty. */
    filled: [],
    timeLeft: ROUND_SECONDS,
    revealLeft: 0,
    message: { text: 'The Thief stole every vowel. Take them back!', tone: 'info' },
    lastGain: 0,
    hintsUsed: 0,
    overReason: '',
    usedWords: new Set(),
  };

  function dealRound() {
    const entry = pickWord(tierForRound(state.round), state.usedWords, random);
    state.usedWords.add(entry.w);
    state.word = entry.w;
    state.clue = entry.clue;
    state.slots = vowelSlots(entry.w);
    state.filled = state.slots.map(() => '');
    state.timeLeft = ROUND_SECONDS;
    state.revealLeft = 0;
    state.lastGain = 0;
  }

  function endGame(reason) {
    state.screen = SCREEN_OVER;
    state.overReason = reason;
    state.message = {
      text: reason === 'done'
        ? 'You beat the Thief — every word restored!'
        : 'Out of hearts — the Thief keeps the vowels… this time.',
      tone: reason === 'done' ? 'good' : 'bad',
    };
  }

  function advanceRound() {
    if (state.round >= ROUNDS_PER_GAME) {
      endGame('done');
      return;
    }
    state.round += 1;
    dealRound();
  }

  function loseHeart(reason) {
    state.hearts -= 1;
    state.streak = 0;
    if (state.hearts <= 0) {
      endGame('hearts');
      return true;
    }
    return false;
  }

  return {
    state,

    startGame() {
      state.screen = SCREEN_PLAY;
      state.round = 1;
      state.score = 0;
      state.streak = 0;
      state.bestStreak = 0;
      state.hearts = HEARTS;
      state.solved = 0;
      state.wordsSolved = [];
      state.hintsUsed = 0;
      state.overReason = '';
      state.usedWords = new Set();
      state.message = { text: 'Type the missing vowels, in order!', tone: 'info' };
      dealRound();
    },

    /** The next vowel slot still empty, or -1 when the word is complete. */
    nextSlot() {
      return state.filled.findIndex((letter) => letter === '');
    },

    /** One typed vowel. Returns 'correct', 'solved', 'wrong' or 'ignored'. */
    submitVowel(letter) {
      if (state.screen !== SCREEN_PLAY || state.revealLeft > 0) return 'ignored';
      const slot = this.nextSlot();
      if (slot === -1) return 'ignored';
      const wanted = state.word[state.slots[slot]];
      if (letter === wanted) {
        state.filled[slot] = letter;
        if (this.nextSlot() === -1) {
          // Word complete: points for every vowel, plus a time bonus and a
          // bonus for the running streak.
          state.streak += 1;
          state.bestStreak = Math.max(state.bestStreak, state.streak);
          const timeBonus = Math.ceil(state.timeLeft);
          const gain = POINTS_PER_VOWEL * state.slots.length + timeBonus
            + STREAK_BONUS * (state.streak - 1);
          state.lastGain = gain;
          state.score += gain;
          state.solved += 1;
          state.wordsSolved.push(state.word);
          state.message = {
            text: `${state.word} restored! +${gain} points${state.streak > 1 ? ` — streak x${state.streak}!` : ''}`,
            tone: 'good',
          };
          advanceRound();
          return 'solved';
        }
        state.message = { text: `Correct! ${letter} belongs there.`, tone: 'good' };
        return 'correct';
      }
      state.message = { text: `${letter} is not the next vowel — the Thief laughs.`, tone: 'bad' };
      loseHeart('wrong');
      return 'wrong';
    },

    /** Reveal the next vowel for up to HINT_COST points (never below zero). Returns the letter or ''. */
    useHint() {
      if (state.screen !== SCREEN_PLAY || state.revealLeft > 0) return '';
      const slot = this.nextSlot();
      if (slot === -1) return '';
      const letter = state.word[state.slots[slot]];
      state.filled[slot] = letter;
      const cost = Math.min(HINT_COST, state.score);
      state.score -= cost;
      state.hintsUsed += 1;
      state.message = { text: `Hint: the next vowel is ${letter} (−${cost} points).`, tone: 'info' };
      if (this.nextSlot() === -1) {
        state.streak += 1;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        const gain = POINTS_PER_VOWEL * state.slots.length + Math.ceil(state.timeLeft)
          + STREAK_BONUS * (state.streak - 1);
        state.lastGain = gain;
        state.score += gain;
        state.solved += 1;
        state.wordsSolved.push(state.word);
        state.message = { text: `${state.word} restored with a hint! +${gain} points.`, tone: 'good' };
        advanceRound();
      }
      return letter;
    },

    /** Advance the clock by dt seconds. Returns 'timeout' when a round runs out. */
    tick(dt) {
      if (state.screen !== SCREEN_PLAY) return '';
      if (state.revealLeft > 0) {
        state.revealLeft -= dt;
        if (state.revealLeft <= 0) {
          state.revealLeft = 0;
          advanceRound();
        }
        return '';
      }
      state.timeLeft -= dt;
      if (state.timeLeft > 0) return '';
      state.timeLeft = 0;
      state.message = { text: `Time up! The word was ${state.word}.`, tone: 'bad' };
      state.revealLeft = REVEAL_SECONDS;
      // Fill the word in so the player sees what it was.
      state.filled = state.slots.map((index) => state.word[index]);
      if (loseHeart('timeout')) return 'timeout';
      return 'timeout';
    },

    /** Letters for the display: consonants as they are, vowel slots blank or filled. */
    skeleton() {
      if (!state.word) return [];
      const filledByIndex = new Map(state.slots.map((index, i) => [index, state.filled[i]]));
      return [...state.word].map((ch, i) => {
        if (!filledByIndex.has(i)) return { ch, slot: false, filled: false };
        const letter = filledByIndex.get(i);
        return { ch: letter === '' ? '' : letter, slot: true, filled: letter !== '' };
      });
    },
  };
}
