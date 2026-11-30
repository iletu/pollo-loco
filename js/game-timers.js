// All timers belong to the current round.
const gameIntervals = [];
const gameTimeouts = new Set();
let pausedAt = null; // Wall-clock time when the current pause began, or null while playing.
let pausedTime = 0; // Total time spent paused in the current round, in milliseconds.

// Returns the current game time excluding pauses.
function gameTime() {
  return (pausedAt === null ? Date.now() : pausedAt) - pausedTime;
}

// Registers a repeating action that skips updates while the game is paused.
function setGameInterval(callback, delay) {
  const timer = setInterval(() => {
    if (pausedAt === null) {
      callback();
    }
  }, delay);
  gameIntervals.push(timer);
  return timer;
}

// Schedules a one-time action after the specified game time.
function setGameTimeout(callback, delay) {
  const dueAt = gameTime() + delay;
  // Wait before checking the remaining game time again.
  function schedule(wait) {
    const timer = setTimeout(() => {
      gameTimeouts.delete(timer);
      const remaining = dueAt - gameTime();
      if (pausedAt !== null || remaining > 0) schedule(Math.max(50, remaining));
      else callback();
    }, wait);
    gameTimeouts.add(timer);
  }
  schedule(delay);
}

// Clears the timers and resets the pause clock.
function clearGameTimers() {
  for (const timer of gameIntervals) {
    clearInterval(timer);
  }
  for (const timer of gameTimeouts) {
    clearTimeout(timer);
  }
  gameIntervals.length = 0;
  gameTimeouts.clear();
  pausedAt = null;
  pausedTime = 0;
}
