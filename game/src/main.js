// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, game over and ledger.
//
// ?seed=N fixes the world. ?shot=start|survey|storm|ledger (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_DRILL, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_LEDGER, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let target = null;

  const input = createInput(canvas, (px, py) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return { x: (px - ox) / scale, y: (py - oy) / scale };
  });

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    target = null;
    screen = SCREEN_PLAY;
    announce('Playing. Drive to a drill site.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    announce(`Expedition over. Credits ${world.state.credits}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (click !== null) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_LEDGER) {
        startGame();
        return;
      }
      const site = world.siteAt(click.x, click.y);
      if (site !== null) target = { x: site.x, y: site.y };
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_LEDGER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    const dir = input.direction();
    let intent = null;
    if (dir !== 0) {
      const r = world.state.rover;
      target = { x: Math.min(FIELD.width - 24, Math.max(24, r.x + dir * 200)), y: r.y };
    }
    if (target !== null) intent = { target };
    const events = world.step(STEP, intent);
    if (events & EVENT_OVER) endGame();
    if (world.state.drilled.size >= 6 && world.state.storm.phase === 'passed' && screen === SCREEN_PLAY) {
      screen = SCREEN_LEDGER;
      announce('Ledger closed. All six sites drilled.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      world.step(STEP, null);
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
  }

  // Leaving the tab pauses a running game rather than letting the storm arrive unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Dustline Survey. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
