/**
 * Tells wheel gestures apart. The demo turns by whole scenes, so a gesture has
 * to be one however long it lasts: a trackpad goes on sending ever smaller
 * deltas for a second or more after a flick, and that tail is not a new
 * gesture. Only a pause, a real change of direction, or a fresh push on a
 * fading tail starts the next one.
 */

/** What a gesture does to the page: one scene on, one scene back, or nothing yet. */
export type Turn = -1 | 0 | 1;

/** Wheel travel in pixels that counts as a turn; less than this is a slip of the finger. */
export const TURN_AT = 16;
/** Without a wheel event for this long, the gesture is over. */
const PAUSE_MS = 150;
/** After a turn, a larger delta is still the same push for this long. */
const SETTLE_MS = 300;
/** A delta this much larger than the ones just before it is a fresh push, not the tail of the last. */
const PUSH_RATIO = 2;
const PUSH_BY = 12;

export function createWheelGestures() {
  let direction = 0; // the way the gesture goes
  let travel = 0; // how far it has gone that way, in pixels
  let across = 0; // how far it has gone the other way since, in pixels
  let turned = false; // whether this gesture has already turned the page
  let turnedAt = -Infinity;
  let last = -Infinity; // when its last delta came
  const recent: number[] = []; // the sizes of the last few deltas

  return {
    tick(delta: number, time: number): Turn {
      const size = Math.abs(delta);
      const average = recent.length ? recent.reduce((sum, value) => sum + value, 0) / recent.length : 0;
      const settled = turned && time - turnedAt >= SETTLE_MS;
      // a pause, or a fresh push once a turn has settled, starts a gesture;
      // a wobble of a few pixels the other way does not end one
      if (time - last > PAUSE_MS || (settled && size > average * PUSH_RATIO + PUSH_BY)) {
        direction = 0;
        travel = 0;
        turned = false;
      }
      last = time;
      recent.push(size);
      if (recent.length > 3) recent.shift();

      if (Math.sign(delta) === direction) {
        travel += delta;
        across = 0;
      } else if (direction === 0) {
        direction = Math.sign(delta);
        travel = delta;
      } else if (Math.abs(across + delta) >= TURN_AT) {
        // a real change of mind: the gesture now goes the other way
        direction = Math.sign(delta);
        travel = across + delta;
        turned = false;
        across = 0;
      } else {
        across += delta;
      }
      if (turned || Math.abs(travel) < TURN_AT) return 0;
      turned = true;
      turnedAt = time;
      return direction as Turn;
    }
  };
}
