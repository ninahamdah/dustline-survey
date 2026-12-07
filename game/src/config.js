// Every tuning number, place and colour in one place. The playfield is a fixed 1280x800
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. All money and power figures in the game close exactly by construction:
// the six legs cost 7.5 + 7.5 + 3.1 + 3.1 + 6.6 + 6.6 = 34.4 power, six drills cost
// 6 x 6.25 = 37.5, so 100.0 - 34.4 - 37.5 = 28.1 power at the ledger.

export const FIELD = { width: 1280, height: 800, hudH: 64, groundY: 540 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Safe margin: no text or disc may cross it, so nothing is ever clipped at an edge. */
export const MARGIN = 24;

export const ROVER = {
  speed: 40, // px per sim second across the surface
  radius: 15,
};

/** Power booked per pixel driven. Leg lengths are exact by the coordinates below. */
export const DRIVE_RATE = 0.05;
/** Power booked when a drill starts. */
export const DRILL_COST = 6.25;
/** Sim seconds a drill runs; the expedition clock runs faster during it (time-lapse).
 * 62 is tuned so the storm (ETA 273) arrives during the survey after the 4th drill. */
export const DRILL_SIM = 8;
export const DRILL_CLOCK = 62;
/** Expedition seconds spent surveying a site after its drill finishes. */
export const SURVEY_CLOCK = 6;
/** Expedition seconds the rover shelters while the dust storm is active. */
export const SHELTER_CLOCK = 41;
/** Expedition seconds from launch until the dust storm arrives. */
export const STORM_ETA = 273;
/** Expedition clock at launch, as a SOL time of day (seconds after 06:00). */
export const CLOCK_START = 12 * 60;

export const BASE = { x: 140, y: 660, name: 'HAB-1 BASE' };

// The survey route, in order. Leg lengths (straight lines, px) and drive costs:
// BASE->S1 150 -> 7.5, S1->S2 150 -> 7.5, S2->S3 62 -> 3.1, S3->S4 62 -> 3.1,
// S4->S5 132 -> 6.6, S5->S6 132 -> 6.6. Yields: 140+120=260, +90+70=420, +280+320=1020.
export const SITES = [
  { id: 1, name: 'FERRIC DUNES', short: 'FERRIC', x: 230, y: 540, yield: 140, mineral: 'ferric ore', color: '#e07b39' },
  { id: 2, name: 'BASALT RIDGE', short: 'BASALT', x: 380, y: 540, yield: 120, mineral: 'basalt core', color: '#9aa3b2' },
  { id: 3, name: 'GLASS FLATS', short: 'GLASS', x: 442, y: 540, yield: 90, mineral: 'silica glass', color: '#7fd4c1' },
  { id: 4, name: 'CRATER RIM', short: 'CRATER', x: 504, y: 540, yield: 70, mineral: 'impact breccia', color: '#c9a86a' },
  { id: 5, name: 'EMBER VENT', short: 'EMBER', x: 636, y: 540, yield: 280, mineral: 'ember crystal', color: '#f2c94c' },
  { id: 6, name: 'DEEP HOLLOW', short: 'HOLLOW', x: 768, y: 540, yield: 320, mineral: 'deep ice', color: '#4fc3f7' },
];

export const PALETTE = {
  backdrop: '#0d0f16',
  skyTop: '#1a2233',
  skyBottom: '#3a2b22',
  ground: '#4a3423',
  groundDark: '#33241a',
  dune: '#5d4128',
  rover: '#d8b25c',
  roverDark: '#8a6d2f',
  panel: '#171c28',
  panelEdge: '#2e3648',
  text: '#eef1f5',
  muted: '#9aa3b2',
  credit: '#f2c94c',
  power: '#4fc3f7',
  danger: '#e5534b',
  storm: '#c98a4b',
  logLine: '#c7ccd6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Round a power figure to one decimal, so displayed numbers are exact decimals. */
export function round1(value) {
  return Math.round(value * 10) / 10;
}

/** Distance between two points, in px. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/** Format expedition clock seconds as HH:MM:SS of SOL 230 (starting 06:12:00). */
export function clockText(clock) {
  // The epsilon absorbs float accumulation (120 steps of 1/60 land at 1.9999999, not 2).
  const total = CLOCK_START + Math.floor(clock + 1e-6);
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}
