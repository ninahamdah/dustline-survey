// The expedition's discovery log: one line per event, each stamped with the SOL clock.
// The log is the game's memory — the frames and the closing ledger are checked against it.

export function createLog() {
  const entries = [];

  function add(clock, text) {
    entries.push({ clock, text });
  }

  /** The last `count` entries, oldest first, for the log panel. */
  function last(count) {
    return entries.slice(-count);
  }

  return { entries, add, last };
}
