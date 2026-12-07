// Drawing only: the world's state and the current screen in, pixels out. The 1280x800
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Text safety is built in: every chip is sized by measuring its text, every label
// is anchored inside the 24 px safe margin, and no disc ever leaves the play area.
import { BASE, FIELD, FONT, MARGIN, PALETTE, SITES, clockText } from './config.js';
import { PHASE_ACTIVE, PHASE_FORECAST, PHASE_PASSED } from './storm.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_LEDGER = 'ledger';

const HUD_H = 64;
const LOG = { x: 816, y: 648, w: 440, h: 128 };

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const creditsLabel = cachedLabel('CREDITS ');
  const powerLabel = cachedLabel('POWER ');
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    return fonts.get(size);
  }

  function text(value, x, y, size, color, align, weight) {
    context.font = weight === 'plain' ? `${size}px ${FONT}` : font(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function textWidth(value, size, weight) {
    context.font = weight === 'plain' ? `${size}px ${FONT}` : font(size);
    return context.measureText(value).width;
  }

  function drawSky(state) {
    const sky = context.createLinearGradient(0, HUD_H, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = sky;
    context.fillRect(0, HUD_H, FIELD.width, FIELD.groundY - HUD_H);
    // Varrun's pale sun, high and clear of every label.
    context.fillStyle = '#e8d9b0';
    context.beginPath();
    context.arc(1120, 168, 34, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(232, 217, 176, 0.18)';
    context.beginPath();
    context.arc(1120, 168, 52, 0, Math.PI * 2);
    context.fill();
    // Stars, twinkling slowly with the sim clock.
    for (const star of state.stars) {
      const a = 0.45 + 0.4 * Math.sin(state.elapsed * 0.7 + star.tw);
      context.fillStyle = `rgba(238, 241, 245, ${a.toFixed(3)})`;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    // Distant ridges behind the survey plain.
    context.fillStyle = '#2c2530';
    context.beginPath();
    context.moveTo(0, 470);
    context.lineTo(180, 420);
    context.lineTo(360, 462);
    context.lineTo(560, 418);
    context.lineTo(760, 466);
    context.lineTo(980, 424);
    context.lineTo(1280, 468);
    context.lineTo(1280, FIELD.groundY);
    context.lineTo(0, FIELD.groundY);
    context.closePath();
    context.fill();
  }

  function drawGround() {
    // The survey plain: a rolling profile through the base and every site.
    context.fillStyle = PALETTE.ground;
    context.beginPath();
    context.moveTo(0, FIELD.height);
    context.lineTo(0, 700);
    context.lineTo(BASE.x, BASE.y);
    for (const site of SITES) context.lineTo(site.x, site.y);
    context.lineTo(1000, 600);
    context.lineTo(FIELD.width, 680);
    context.lineTo(FIELD.width, FIELD.height);
    context.closePath();
    context.fill();
    // Dune shading below the profile, clear of every disc and label.
    context.fillStyle = PALETTE.groundDark;
    context.beginPath();
    context.moveTo(0, FIELD.height);
    context.lineTo(0, 742);
    context.lineTo(420, 700);
    context.lineTo(900, 736);
    context.lineTo(FIELD.width, 706);
    context.lineTo(FIELD.width, FIELD.height);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.dune;
    context.beginPath();
    context.ellipse(1050, 640, 90, 16, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(60, 600, 70, 12, 0, 0, Math.PI * 2);
    context.fill();
  }

  function drawRoute(state) {
    // The booked route: drilled legs solid amber, the rest dashed and muted.
    context.lineWidth = 3;
    const points = [{ x: BASE.x, y: BASE.y }, ...SITES];
    for (let i = 0; i < points.length - 1; i += 1) {
      const done = i < state.drilled.size;
      context.strokeStyle = done ? 'rgba(242, 201, 76, 0.85)' : 'rgba(154, 163, 178, 0.4)';
      context.setLineDash(done ? [] : [8, 8]);
      context.beginPath();
      context.moveTo(points[i].x, points[i].y);
      context.lineTo(points[i + 1].x, points[i + 1].y);
      context.stroke();
    }
    context.setLineDash([]);
  }

  function drawSites(state) {
    for (const site of SITES) {
      const drilled = state.drilled.has(site.id);
      // The disc: number inside it, name above it — both fully inside the play area.
      context.fillStyle = drilled ? site.color : '#20242e';
      context.beginPath();
      context.arc(site.x, site.y, 16, 0, Math.PI * 2);
      context.fill();
      context.lineWidth = 3;
      context.strokeStyle = site.color;
      context.stroke();
      if (drilled) {
        context.strokeStyle = '#0d0f16';
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(site.x - 6, site.y);
        context.lineTo(site.x - 1, site.y + 5);
        context.lineTo(site.x + 7, site.y - 5);
        context.stroke();
      } else {
        text(String(site.id), site.x, site.y + 6, 17, PALETTE.text, 'center');
      }
      // Short name on a dark chip: the full names are 62 px apart at S2/S3/S4, so
      // bare text collides; the chip also reads over the rover when it is parked here.
      const chipW = textWidth(site.short, 13, 'plain') + 12;
      const chipX = site.x - chipW / 2;
      const chipY = site.y - 46;
      context.fillStyle = 'rgba(23, 28, 40, 0.85)';
      context.beginPath();
      context.roundRect(chipX, chipY, chipW, 20, 5);
      context.fill();
      text(site.short, site.x, chipY + 14, 13, PALETTE.text, 'center', 'plain');
      if (drilled) text(`+${site.yield} CR`, site.x, site.y + 34, 13, PALETTE.credit, 'center', 'plain');
    }
  }

  function drawBase() {
    // HAB-1: a dome and an antenna, label below it, clear of the log panel.
    context.fillStyle = '#7a828f';
    context.beginPath();
    context.arc(BASE.x, BASE.y, 20, Math.PI, 0);
    context.fill();
    context.fillRect(BASE.x - 20, BASE.y - 2, 40, 4);
    context.strokeStyle = '#7a828f';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(BASE.x, BASE.y - 20);
    context.lineTo(BASE.x, BASE.y - 38);
    context.stroke();
    context.fillStyle = PALETTE.danger;
    context.beginPath();
    context.arc(BASE.x, BASE.y - 40, 3, 0, Math.PI * 2);
    context.fill();
    text(BASE.name, BASE.x, BASE.y + 34, 14, PALETTE.muted, 'center', 'plain');
  }

  function drawRover(state) {
    const r = state.rover;
    // Body rides above the ground point, so the site disc under it stays readable.
    const bx = r.x;
    const by = r.y - 34;
    context.fillStyle = PALETTE.roverDark;
    context.beginPath();
    context.arc(bx - 12, r.y - 8, 6, 0, Math.PI * 2);
    context.arc(bx + 12, r.y - 8, 6, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.rover;
    context.fillRect(bx - 18, by, 36, 18);
    context.fillStyle = '#3a3f4d';
    context.fillRect(bx + 4, by + 3, 12, 9);
    // Mast and drill arm.
    context.strokeStyle = PALETTE.rover;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(bx - 8, by);
    context.lineTo(bx - 8, by - 14);
    context.stroke();
    context.fillStyle = PALETTE.power;
    context.beginPath();
    context.arc(bx - 8, by - 16, 3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#8a6d2f';
    context.beginPath();
    context.moveTo(bx + 14, by + 12);
    context.lineTo(bx + 20, r.y);
    context.stroke();
    text('MULE-9', bx, by - 22, 12, PALETTE.text, 'center', 'plain');
  }

  function drawStorm(state) {
    if (state.storm.phase !== PHASE_ACTIVE) return;
    // Dust in the air: a warm wash plus drifting motes; the HUD stays crisp above it.
    context.fillStyle = 'rgba(201, 138, 75, 0.22)';
    context.fillRect(0, HUD_H, FIELD.width, FIELD.height - HUD_H);
    for (const mote of state.motes) {
      const x = ((mote.x + state.elapsed * mote.sp) % FIELD.width + FIELD.width) % FIELD.width;
      context.fillStyle = 'rgba(232, 200, 150, 0.5)';
      context.beginPath();
      context.arc(x, mote.y, mote.r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function stormChip(state) {
    if (state.storm.phase === PHASE_ACTIVE) return { label: 'DUST STORM ACTIVE', color: PALETTE.danger };
    if (state.storm.phase === PHASE_PASSED) return { label: 'STORM PASSED', color: PALETTE.power };
    const eta = Math.max(0, 273 - Math.floor(state.clock + 1e-6));
    return { label: `DUST STORM ETA ${eta} s`, color: PALETTE.storm };
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, HUD_H);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, HUD_H - 2, FIELD.width, 2);
    // Left: title and SOL clock.
    text('DUSTLINE SURVEY · VARRUN', MARGIN, 26, 21, PALETTE.text, 'left');
    text(`SOL 230  ${clockText(state.clock)}`, MARGIN, 50, 15, PALETTE.muted, 'left', 'plain');
    // Centre: credits.
    text(creditsLabel(state.credits), FIELD.width / 2, 42, 28, PALETTE.credit, 'center');
    // Right: power, then the storm chip — the chip is sized by its own text, so it
    // can never run past the safe margin.
    const chip = stormChip(state);
    const chipW = textWidth(chip.label, 15) + 28;
    const chipX = FIELD.width - MARGIN - chipW;
    text(powerLabel(state.power.toFixed(1)), chipX - 16, 42, 28, PALETTE.power, 'right');
    context.fillStyle = chip.color;
    context.beginPath();
    context.roundRect(chipX, 17, chipW, 30, 6);
    context.fill();
    text(chip.label, chipX + chipW / 2, 37, 15, '#0d0f16', 'center');
  }

  function drawLog(log) {
    context.fillStyle = 'rgba(23, 28, 40, 0.92)';
    context.fillRect(LOG.x, LOG.y, LOG.w, LOG.h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(LOG.x, LOG.y, LOG.w, LOG.h);
    text('DISCOVERY LOG', LOG.x + 14, LOG.y + 22, 14, PALETTE.muted, 'left');
    const lines = log.last(4);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i].text, LOG.x + 14, LOG.y + 48 + i * 20, 13, PALETTE.logLine, 'left', 'plain');
    }
  }

  function drawPanel(title, lines, prompt, width, height, top) {
    const x = (FIELD.width - width) / 2;
    const y = top === undefined ? (FIELD.height - height) / 2 : top;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 64, 44, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 118 + i * 30, 19, PALETTE.muted, 'center', 'plain');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 20, PALETTE.credit, 'center');
  }

  function drawLedger(world) {
    const led = world.ledger();
    const lines = [];
    for (const site of SITES) {
      const done = world.state.drilled.has(site.id);
      lines.push(`S${site.id}  ${site.name}  —  ${done ? `+${site.yield} CR` : 'NOT DRILLED'}`);
    }
    lines.push('');
    lines.push(`DRIVE  ${led.drive.toFixed(1)} PWR    DRILL  ${led.drill.toFixed(1)} PWR`);
    lines.push(`TOTAL DRAIN  ${led.total.toFixed(1)} PWR`);
    lines.push(`POWER  100.0 − ${led.total.toFixed(1)} = ${led.power.toFixed(1)}`);
    lines.push(`CREDITS  ${led.credits}    SITES  ${led.sites}/6`);
    lines.push('DUST STORM — SHELTERED 41 s, 0.0 PWR LOST');
    drawPanel('EXPEDITION LEDGER — SOL 230', lines, 'PRESS SPACE TO PLAY AGAIN', 760, 600);
  }

  /** Paint one frame: the field, the HUD, the log, and the screen's panel. */
  function draw(world, screen) {
    const state = world.state;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawGround();
    drawRoute(state);
    drawBase();
    drawRover(state);
    // Sites last, so a disc and its checkmark stay readable over the rover's wheels.
    drawSites(state);
    drawStorm(state);
    drawHud(state);
    if (screen === SCREEN_TITLE) {
      // High on the screen, so the site discs and the rover stay visible below it.
      drawPanel('DUSTLINE SURVEY', [
        'Rover MULE-9 · Planet Varrun · SOL 230',
        'Drive the rover to all six drill sites.',
        'Move with ← → or A D, or click a site. Drill with Space.',
        'The dust storm costs time, not power — shelter when it hits.',
      ], 'PRESS SPACE OR CLICK TO START', 640, 280, 120);
    } else if (screen === SCREEN_LEDGER) {
      drawLedger(world);
    } else {
      drawLog(world.log);
      if (screen === SCREEN_PAUSED) {
        drawPanel('Paused', ['The rover waits for you.'], 'PRESS P TO RESUME', 480, 220);
      } else if (screen === SCREEN_OVER) {
        drawPanel('Expedition over', [`Credits ${state.credits} · Power ${state.power.toFixed(1)}`], 'PRESS SPACE TO PLAY AGAIN', 480, 240);
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
