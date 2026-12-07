// Keyboard and pointer input. Held keys give a steering direction; one-shot presses
// (start, drill, pause) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. A click on a site routes the
// rover to it; a click anywhere else starts the game from a panel.

export const ACTION_CONFIRM = 1;
export const ACTION_DRILL = 2;
export const ACTION_PAUSE = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const DRILL = new Set(['KeyX']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target, toField) {
  let left = false;
  let right = false;
  let actions = 0;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (DRILL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DRILL;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', (event) => {
    actions |= ACTION_CONFIRM;
    const rect = target.getBoundingClientRect();
    click = toField(event.clientX - rect.left, event.clientY - rect.top);
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click in field coordinates, taken once. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
