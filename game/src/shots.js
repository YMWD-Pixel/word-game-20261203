// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh game with a fixed seed, steered by a simple
// autopilot that types the true vowels (and, in the end scene, plays every
// round through), so each frame is what a real game looks like and the same
// seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY } from './state.js';

/** Type every missing vowel of the current word, in order, and stop: the next
 * word is a new call's job, since its vowels sit in different slots. */
function solveWord(game) {
  const { state } = game;
  const word = state.word;
  while (state.screen === SCREEN_PLAY && state.word === word) {
    const slot = game.nextSlot();
    if (slot === -1) return;
    game.submitVowel(state.word[state.slots[slot]]);
  }
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start)
 * and return nothing: the renderer draws whatever state the game is in.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') return; // title screen, fresh game
  game.startGame();
  if (name === 'play') {
    solveWord(game); // round 1 solved: score and streak on the board
    if (game.state.screen === SCREEN_PLAY) {
      // Round 2 in progress: one vowel restored, the rest still missing.
      const { state } = game;
      game.submitVowel(state.word[state.slots[0]]);
    }
    return;
  }
  // End: play all ten rounds through to the "CASE CLOSED!" screen.
  let guard = 0;
  while (game.state.screen === SCREEN_PLAY && guard < 40) {
    solveWord(game);
    guard += 1;
  }
  if (game.state.screen !== SCREEN_OVER) {
    // Should not happen; fall back to the play scene rather than a blank shot.
    game.startGame();
  }
}
