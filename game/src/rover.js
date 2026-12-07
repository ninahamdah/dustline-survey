// The rover MULE-9: a point on the surface with a heading and a target. It drives in
// straight lines at a fixed speed and stops exactly on its target, so the distance it
// travels on a leg — and the power that leg books — is exact, never approximate.
import { ROVER, dist } from './config.js';

export function createRover(x, y) {
  const rover = { x, y, heading: 0, target: null, moving: false };

  function driveTo(x, y) {
    rover.target = { x, y };
    rover.moving = true;
  }

  /**
   * Move toward the target for dt sim seconds. Returns the distance travelled this step,
   * and 'arrived' on the step the rover lands exactly on its target.
   */
  function update(dt) {
    if (!rover.moving || rover.target === null) return { moved: 0, arrived: false };
    const dx = rover.target.x - rover.x;
    const dy = rover.target.y - rover.y;
    const left = Math.hypot(dx, dy);
    const step = ROVER.speed * dt;
    if (left <= step) {
      rover.x = rover.target.x;
      rover.y = rover.target.y;
      rover.moving = false;
      rover.target = null;
      return { moved: left, arrived: true };
    }
    rover.heading = Math.atan2(dy, dx);
    rover.x += (dx / left) * step;
    rover.y += (dy / left) * step;
    return { moved: step, arrived: false };
  }

  function reset(x, y) {
    rover.x = x;
    rover.y = y;
    rover.heading = 0;
    rover.target = null;
    rover.moving = false;
  }

  return { rover, driveTo, update, reset, dist };
}
