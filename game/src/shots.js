// The screenshot scenes behind ?shot=start|survey|storm|ledger. Each one plays the real
// rules forward from a fresh world, steered by a scripted autopilot that drives the survey
// route site by site — the same code the player runs — so a frame is what a real game
// looks like at that beat, and the same seed always gives the same frame.
// Beats: start (title, rover at base), survey (S1+S2 drilled), storm (S4 drilled, the
// dust storm active), ledger (all six drilled, storm passed, ledger panel).
import { SITES, STEP } from './config.js';
import { SCREEN_LEDGER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Max sim seconds a scene may run before it gives up (a safety net, never reached). */
const LIMIT_SECONDS = 1200;

/**
 * Drive the route until `until` is true, one fixed step at a time. The autopilot picks
 * the next undrilled site as its target; the world books drive power per leg and starts
 * each drill on arrival, exactly as live play does.
 */
function runUntil(world, until) {
  let target = null;
  for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
    if (until(world)) return true;
    const next = SITES.find((site) => !world.state.drilled.has(site.id));
    if (next === undefined) target = null;
    else if (target === null || target.id !== next.id) target = next;
    const intent = target === null ? null : { target: { x: target.x, y: target.y } };
    world.step(STEP, intent);
    if (world.state.over) return false;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any other name is the start scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'survey' && name !== 'storm' && name !== 'ledger') {
    for (let i = 0; i < 2 / STEP; i += 1) world.step(STEP, null);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'survey') {
    runUntil(world, (w) => w.state.drilled.size >= 2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'storm') {
    runUntil(world, (w) => w.state.storm.phase === 'active' && w.state.drilled.size >= 4);
    return { screen: SCREEN_PLAY };
  }
  runUntil(world, (w) => w.state.drilled.size >= 6 && w.state.storm.phase === 'passed');
  return { screen: SCREEN_LEDGER };
}
