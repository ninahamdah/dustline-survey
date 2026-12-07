// Drilling: one site at a time. A drill books its power cost up front, runs for a fixed
// sim time (the expedition clock runs faster during it — time-lapse), then pays the site's
// yield in credits and writes the discovery into the log.
import { DRILL_CLOCK, DRILL_COST, DRILL_SIM, round1 } from './config.js';

export function createDrill() {
  const drill = { site: null, elapsed: 0, done: false };

  function start(site) {
    drill.site = site;
    drill.elapsed = 0;
    drill.done = false;
  }

  /** Advance the drill by dt sim seconds. Returns 'done' on the step it finishes. */
  function update(dt) {
    if (drill.site === null) return null;
    drill.elapsed += dt;
    if (drill.elapsed >= DRILL_SIM) {
      const site = drill.site;
      drill.site = null;
      drill.done = true;
      return { site, done: true };
    }
    return null;
  }

  function reset() {
    drill.site = null;
    drill.elapsed = 0;
    drill.done = false;
  }

  return { drill, start, update, reset, DRILL_COST, DRILL_CLOCK, DRILL_SIM, round1 };
}
