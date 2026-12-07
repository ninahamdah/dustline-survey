// The game's rules and state, with no drawing and no browser in it: the rover, the six
// drill sites, the dust storm, the expedition clock and the ledger. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens. Every number the game shows comes from this state, so the
// frames, the log and the closing ledger always agree with each other.
import { BASE, DRILL_COST, DRILL_CLOCK, DRILL_SIM, DRIVE_RATE, FIELD, SITES, STEP, SURVEY_CLOCK, round1 } from './config.js';
import { createRover } from './rover.js';
import { createDrill } from './drill.js';
import { createStorm, PHASE_ACTIVE } from './storm.js';
import { createLog } from './log.js';

export const EVENT_DRILL_DONE = 1;
export const EVENT_STORM = 2;
export const EVENT_OVER = 4;

export function createWorld(random) {
  const roverApi = createRover(BASE.x, BASE.y);
  const drillApi = createDrill();
  const stormApi = createStorm();
  const logApi = createLog();

  // Fixed backdrop features, drawn once from the seed: stars above, dust motes below.
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * 300, r: 0.6 + random() * 1.4, tw: random() * Math.PI * 2 });
  }
  const motes = [];
  for (let i = 0; i < 46; i += 1) {
    motes.push({ x: random() * FIELD.width, y: 380 + random() * 380, r: 1 + random() * 2.2, sp: 6 + random() * 14 });
  }

  const state = {
    rover: roverApi.rover,
    storm: stormApi.storm,
    stars,
    motes,
    credits: 0,
    power: 100.0,
    clock: 0,
    elapsed: 0,
    drilled: new Set(),
    legDist: 0,
    legDrive: 0,
    drillPower: 0,
    surveying: 0,
    over: false,
  };

  function reset() {
    roverApi.reset(BASE.x, BASE.y);
    drillApi.reset();
    stormApi.reset();
    state.credits = 0;
    state.power = 100.0;
    state.clock = 0;
    state.elapsed = 0;
    state.drilled = new Set();
    state.legDist = 0;
    state.legDrive = 0;
    state.drillPower = 0;
    state.surveying = 0;
    state.over = false;
    logApi.entries.length = 0;
    logApi.add(0, 'EXPEDITION START — 6 SITES, HAB-1 BASE, VARRUN');
  }

  function siteAt(x, y) {
    for (const site of SITES) {
      if (Math.hypot(site.x - x, site.y - y) <= 26) return site;
    }
    return null;
  }

  /**
   * Book the distance driven on the current leg into the power ledger. The books keep
   * exact floats; only the display and the ledger round to one decimal, so 6.25 never
   * rounds up to 6.3 mid-expedition.
   */
  function bookLeg() {
    if (state.legDist <= 0) return;
    const cost = state.legDist * DRIVE_RATE;
    state.power -= cost;
    state.legDrive += cost;
    state.legDist = 0;
  }

  function startDrill(site) {
    state.power -= DRILL_COST;
    state.drillPower += DRILL_COST;
    drillApi.start(site);
  }

  /**
   * One fixed step. `intent` is { target: {x,y}|null, drill: boolean }.
   * The expedition clock runs DRILL_CLOCK/DRILL_SIM x while drilling (time-lapse); otherwise 1x.
   */
  function step(dt, intent) {
    let events = 0;
    state.elapsed += dt;
    const drilling = drillApi.drill.site !== null;
    const clockRate = drilling ? DRILL_CLOCK / DRILL_SIM : 1;
    state.clock += dt * clockRate;

    if (stormApi.update(state.clock)) {
      events |= EVENT_STORM;
      if (state.storm.phase === 'active') {
        logApi.add(state.clock, 'DUST STORM ARRIVED — SHELTERED, 0.0 PWR LOST');
      } else if (state.storm.phase === 'passed') {
        logApi.add(state.clock, 'DUST STORM PASSED — VISIBILITY CLEAR');
      }
    }

    // A drill in progress finishes on its own clock; nothing else moves meanwhile.
    if (drilling) {
      const done = drillApi.update(dt);
      if (done !== null) {
        const site = done.site;
        state.credits += site.yield;
        state.drilled.add(site.id);
        state.surveying = SURVEY_CLOCK;
        logApi.add(state.clock, `DRILLED S${site.id} ${site.name} — +${site.yield} CR — ${site.mineral.toUpperCase()}`);
        events |= EVENT_DRILL_DONE;
      }
      if (state.power <= 0) {
        state.power = 0;
        state.over = true;
        events |= EVENT_OVER;
      }
      return events;
    }

    // Surveying a finished site: the rover stands still and scans for 6 clock seconds.
    if (state.surveying > 0) {
      state.surveying -= dt * clockRate;
      return events;
    }

    // The storm holds the rover where it is; the autopilot and the player wait it out.
    if (state.storm.phase === PHASE_ACTIVE) return events;

    if (intent && intent.target) {
      const current = state.rover.target;
      const retarget = current === null || current.x !== intent.target.x || current.y !== intent.target.y;
      if (retarget) {
        if (state.rover.moving) bookLeg();
        roverApi.driveTo(intent.target.x, intent.target.y);
      }
      const moved = roverApi.update(dt);
      state.legDist += moved.moved;
      if (moved.arrived) {
        bookLeg();
        const site = siteAt(state.rover.x, state.rover.y);
        if (site !== null && !state.drilled.has(site.id)) startDrill(site);
      }
    } else if (intent && intent.drill) {
      const site = siteAt(state.rover.x, state.rover.y);
      if (site !== null && !state.drilled.has(site.id)) startDrill(site);
    }
    return events;
  }

  /** The closing ledger: every figure the ledger panel shows, from the same state. */
  function ledger() {
    const drive = round1(state.legDrive);
    const drill = round1(state.drillPower);
    return {
      drive,
      drill,
      total: round1(drive + drill),
      start: 100.0,
      power: round1(state.power),
      credits: state.credits,
      sites: state.drilled.size,
    };
  }

  reset();
  return { state, log: logApi, reset, step, siteAt, ledger, STEP };
}
