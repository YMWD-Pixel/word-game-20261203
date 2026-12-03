// Keyboard and button input. Vowel keys (A E I O U) are one-shot guesses; H
// asks for a hint; Space/Enter starts or restarts; P or Escape pauses. Held
// keys never repeat a guess, so a key held down cannot burn two hearts.
import { VOWELS } from './words.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(callbacks) {
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (code === 'KeyH' && !event.repeat) {
      callbacks.onHint();
      event.preventDefault();
      return;
    }
    const letter = code.startsWith('Key') ? code.slice(3) : '';
    if (VOWELS.includes(letter) && !event.repeat) {
      callbacks.onVowel(letter);
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (PAUSE.has(code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    }
  });
  // A key released while the tab is hidden never sends keyup: nothing here is
  // held, so there is nothing to let go of.

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
