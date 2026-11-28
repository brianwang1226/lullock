// Boot and the one loop: input is read every frame, the puzzle advances in
// fixed 1/60 s steps, the dim and the quiet ease toward their targets, and
// the renderer paints what is there. The session moves through four
// screens: title, play, breathing cue, and sleep well.
// No score, no timer, no fail state — only the wheel, the dimming night,
// and the breath at the end.
//
// ?seed=N fixes the starfield and the target tiles. ?shot=start|mid|breath
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_BREATH, EVENT_DONE, EVENT_SETTLE, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE, createPuzzle } from './puzzle.js';
import { dimTargets, easeToward } from './dim.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const puzzle = createPuzzle(createRandom(seed));
const renderer = createRenderer(canvas, createRandom(seed ^ 0x9e3779b9));
const audio = createAudio();

/** Live brightness and volume, eased toward the targets so nothing jumps. */
let brightness = 1;
let volume = 0.5;

function runShot(name) {
  const scene = stageShot(name, puzzle);
  const targets = dimTargets(puzzle.state.settled);
  brightness = targets.brightness;
  let painted = 0;
  function paint() {
    renderer.draw(puzzle.state, scene.screen, brightness, 1 / 60);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let last = performance.now();
  let accumulator = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    puzzle.start();
    screen = SCREEN_PLAY;
    audio.start();
    announce('Playing. Turn the wheel slowly; settle the glowing tile under the moon gate.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      puzzle.reset();
      screen = SCREEN_TITLE;
      audio.stopBreath();
      announce('Lullock. Press Space or click to start.');
      return;
    }
    if (actions & ACTION_CONFIRM) {
      audio.start();
      if (screen === SCREEN_TITLE) startSession();
      else if (screen === SCREEN_DONE) startSession();
    }
  }

  function step() {
    const events = puzzle.step(STEP, input.direction(), input.dragAngle());
    if (events & EVENT_SETTLE) {
      audio.chime();
      announce(`Star ${puzzle.state.settled} of 6 gathered. The night deepens.`);
    }
    if (events & EVENT_BREATH) {
      announce('All six stars gathered. Breathe in… and out…');
    }
    if (events & EVENT_DONE) {
      audio.stopBreath();
      announce('Sleep well.');
    }
    const targets = dimTargets(puzzle.state.settled);
    brightness = easeToward(brightness, targets.brightness, STEP, 0.5);
    volume = easeToward(volume, targets.volume, STEP, 0.5);
    audio.setQuiet(volume);
    if (puzzle.state.screen === SCREEN_BREATH) {
      audio.setBreath(puzzle.state.breathingIn, puzzle.state.breathPhase);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      const targets = dimTargets(0);
      brightness = easeToward(brightness, targets.brightness, STEP, 0.5);
    } else if (screen === SCREEN_PLAY || puzzle.state.screen === SCREEN_BREATH) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
      screen = puzzle.state.screen === SCREEN_BREATH ? SCREEN_BREATH : screen;
      if (puzzle.state.screen === SCREEN_DONE) screen = SCREEN_DONE;
    } else {
      accumulator = 0;
    }
    renderer.draw(puzzle.state, screen, brightness, 1 / 60);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) announce('Paused while you are away. The wheel waits.');
  });

  announce('Lullock. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
