// The dust storm: a forecast, an arrival, a shelter, and a passing. It costs TIME, not
// power — the rover shelters while it blows, so the storm never touches the power ledger.
// Phases: 'forecast' (counting down), 'active' (shelter), 'passed'.
import { SHELTER_CLOCK, STORM_ETA } from './config.js';

export const PHASE_FORECAST = 'forecast';
export const PHASE_ACTIVE = 'active';
export const PHASE_PASSED = 'passed';

export function createStorm() {
  const storm = { phase: PHASE_FORECAST, activeUntil: 0, arrivedAt: 0 };

  /** Seconds until the storm arrives, while it is still a forecast; 0 once it is here. */
  function eta(clock) {
    return Math.max(0, Math.round(STORM_ETA - clock));
  }

  /** Advance the storm from the expedition clock. Returns true on a phase change. */
  function update(clock) {
    if (storm.phase === PHASE_FORECAST && clock >= STORM_ETA) {
      storm.phase = PHASE_ACTIVE;
      storm.arrivedAt = clock;
      storm.activeUntil = clock + SHELTER_CLOCK;
      return true;
    }
    if (storm.phase === PHASE_ACTIVE && clock >= storm.activeUntil) {
      storm.phase = PHASE_PASSED;
      return true;
    }
    return false;
  }

  function reset() {
    storm.phase = PHASE_FORECAST;
    storm.activeUntil = 0;
    storm.arrivedAt = 0;
  }

  return { storm, eta, update, reset };
}
