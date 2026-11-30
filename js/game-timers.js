// Alle Timer gehören zur aktuellen Spielrunde.
const gameIntervals = [];
const gameTimeouts = new Set();
let pausedAt = null;
let pausedTime = 0;

/** Liefert die aktuelle Spielzeit ohne Pausen. */
function gameTime() {
  return (pausedAt === null ? Date.now() : pausedAt) - pausedTime;
}

/** Registriert eine wiederholte Aktion, die in Spielpausen aussetzt. */
function setGameInterval(callback, delay) {
  const timer = setInterval(() => {
    if (pausedAt === null) {
      callback();
    }
  }, delay);
  gameIntervals.push(timer);
  return timer;
}

/** Plant eine einmalige Aktion nach der festgelegten Spielzeit. */
function setGameTimeout(callback, delay) {
  const dueAt = gameTime() + delay;
  /** Prüft die verbleibende Spielzeit bis zum geplanten Aufruf. */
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

/** Entfernt Timer und setzt die Pausenzeit zurück. */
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
