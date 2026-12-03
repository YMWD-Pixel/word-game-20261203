// Boot and the one loop: input is read every frame, the round timer advances in
// real time, and the renderer repaints when the state changes (or four times a
// second, so the timer bar moves). The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the word order. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createGame, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** How often the timer bar repaints while nothing else changes, in ms. */
const TIMER_REDRAW_MS = 250;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const app = document.getElementById('app');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const renderer = createRenderer(app, {});
  stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let dirty = true;
  let lastDraw = 0;
  let last = performance.now();
  let screen = SCREEN_TITLE;

  const renderer = createRenderer(app, {
    onStart: () => {
      if (game.state.screen === SCREEN_TITLE || game.state.screen === SCREEN_OVER) {
        game.startGame();
        screen = SCREEN_PLAY;
        announce('Playing. Restore the vowels, in order!');
        dirty = true;
      }
    },
    onVowel: (letter) => {
      if (game.state.screen !== SCREEN_PLAY) return;
      const result = game.submitVowel(letter);
      if (result === 'solved' || result === 'wrong') dirty = true;
      else if (result === 'correct') dirty = true;
      if (game.state.screen === SCREEN_OVER) {
        screen = SCREEN_OVER;
        if (game.state.score > best) {
          best = game.state.score;
          saveBest(best);
        }
        announce(`Game over. Score ${game.state.score}. Best ${best}.`);
      }
    },
    onHint: () => {
      if (game.state.screen !== SCREEN_PLAY) return;
      if (game.useHint() !== '') dirty = true;
      if (game.state.screen === SCREEN_OVER) {
        screen = SCREEN_OVER;
        if (game.state.score > best) {
          best = game.state.score;
          saveBest(best);
        }
      }
    },
    onPause: () => {
      if (game.state.screen === SCREEN_PLAY) {
        game.state.screen = SCREEN_PAUSED;
        screen = SCREEN_PAUSED;
        announce('Paused.');
        dirty = true;
      } else if (game.state.screen === SCREEN_PAUSED) {
        game.state.screen = SCREEN_PLAY;
        screen = SCREEN_PLAY;
        announce('Playing.');
        dirty = true;
      }
    },
    onRestart: () => {
      game.startGame();
      screen = SCREEN_PLAY;
      announce('Playing. Restore the vowels, in order!');
      dirty = true;
    },
  });
  const input = createInput({
    onVowel: (letter) => {
      if (game.state.screen !== SCREEN_PLAY) return;
      const result = game.submitVowel(letter);
      if (result !== 'ignored') dirty = true;
      if (game.state.screen === SCREEN_OVER) {
        screen = SCREEN_OVER;
        if (game.state.score > best) {
          best = game.state.score;
          saveBest(best);
        }
        announce(`Game over. Score ${game.state.score}. Best ${best}.`);
      }
    },
    onHint: () => {
      if (game.state.screen !== SCREEN_PLAY) return;
      if (game.useHint() !== '') dirty = true;
    },
  });

  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      game.startGame();
      screen = SCREEN_PLAY;
      announce('Playing. Restore the vowels, in order!');
      dirty = true;
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      game.state.screen = SCREEN_PAUSED;
      screen = SCREEN_PAUSED;
      announce('Paused.');
      dirty = true;
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      game.state.screen = SCREEN_PLAY;
      screen = SCREEN_PLAY;
      announce('Playing.');
      dirty = true;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY && game.state.screen === SCREEN_PLAY) {
      const result = game.tick(dt);
      if (result === 'timeout') dirty = true;
      if (game.state.screen === SCREEN_OVER) {
        screen = SCREEN_OVER;
        if (game.state.score > best) {
          best = game.state.score;
          saveBest(best);
        }
        announce(`Game over. Score ${game.state.score}. Best ${best}.`);
      }
    }
    if (dirty || now - lastDraw >= TIMER_REDRAW_MS) {
      renderer.draw(game, best);
      dirty = false;
      lastDraw = now;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      game.state.screen = SCREEN_PAUSED;
      screen = SCREEN_PAUSED;
      announce('Paused.');
      dirty = true;
    }
  });

  announce('Vowel Heist. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
