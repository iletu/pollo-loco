let canvas;
let world;
let keyboard = new Keyboard();
const gameSounds = [];
const muteStorageKey = "polloLocoMuted";
let isMuted = loadMuteSetting();
let musicFading = false;
let pausedSounds = [];

/** Liest die gespeicherte Stummschaltung. */
function loadMuteSetting() {
  try {
    return localStorage.getItem(muteStorageKey) === "true";
  } catch {
    return false;
  }
}

/** Speichert die Stummschaltung im Browser. */
function saveMuteSetting() {
  try {
    localStorage.setItem(muteStorageKey, String(isMuted));
  } catch {
    // Bei gesperrtem Speicher gilt die Einstellung für diese Seite.
  }
}

/** Erstellt einen Audioclip mit dem aktuellen Tonstatus. */
function createGameSound(path) {
  const sound = new Audio(path);
  sound.muted = isMuted;
  gameSounds.push(sound);
  return sound;
}

const backgroundMusic = createGameSound("audio/bg-music.mp3");
backgroundMusic.volume = 0.05;
backgroundMusic.loop = true;

/** Schaltet alle Spielgeräusche stumm oder hörbar. */
function toggleMute(event) {
  isMuted = !isMuted;
  saveMuteSetting();
  gameSounds.forEach((sound) => {
    sound.muted = isMuted;
  });
  const button = document.getElementById("mute-button");
  button.setAttribute("aria-pressed", String(isMuted));
  if (event.detail > 0) {
    button.blur();
  }
  startBackgroundMusic();
}

/** Startet die Musik, wenn die Runde läuft und Ton erlaubt ist. */
function startBackgroundMusic() {
  if (!world || pausedAt !== null || world.character.isDead() || world.bossEggCollectedAt !== null) {
    return;
  }
  // Der Browser erlaubt Musik erst nach einer Eingabe.
  if (!isMuted && backgroundMusic.paused) {
    backgroundMusic.play().catch(() => {});
  }
}

/** Blendet die Hintergrundmusik beim Rundenende aus. */
function fadeBackgroundMusic() {
  if (musicFading) {
    return;
  }
  musicFading = true;
  const fadeTimer = setGameInterval(() => {
    backgroundMusic.volume = Math.max(0, backgroundMusic.volume - 0.0025);
    if (backgroundMusic.volume === 0) {
      backgroundMusic.pause();
      backgroundMusic.currentTime = 0;
      clearInterval(fadeTimer);
    }
  }, 50);
}

window.addEventListener("pointerdown", (event) => {
  if (event.target.id !== "mute-button") {
    startBackgroundMusic();
  }
});

/** Verbindet die Spielfläche mit der Touchsteuerung. */
function init() {
  canvas = document.getElementById("canvas");
  setupTouchControls();
  document.getElementById("mute-button").setAttribute("aria-pressed", String(isMuted));
}

/** Startet eine frische Runde mit zurückgesetzter Steuerung. */
function restartGame(event) {
  stopGame();
  setGameScreen(true);
  keyboard = new Keyboard();
  world = new World(canvas, keyboard);
  if (event.detail > 0) {
    event.currentTarget.blur();
  }
  startBackgroundMusic();
}

/** Beendet die laufende Runde und räumt ihre Timer auf. */
function stopGame() {
  if (!world) return;
  world.stopped = true;
  cancelAnimationFrame(world.animationFrame);
  clearGameTimers();
  resetGameSounds();
  world = null;
}

/** Stoppt alle Töne und bereitet die Musik für die nächste Runde vor. */
function resetGameSounds() {
  pausedSounds = [];
  for (const sound of gameSounds) {
    sound.pause();
    sound.currentTime = 0;
  }
  // Nur die Hintergrundmusik wird für die neue Runde wiederverwendet.
  gameSounds.length = 0;
  gameSounds.push(backgroundMusic);
  musicFading = false;
  backgroundMusic.volume = 0.05;
}

/** Wechselt zwischen Startseite und Spielfläche. */
function setGameScreen(isPlaying) {
  canvas.closest(".game-view").hidden = !isPlaying;
  document.getElementById("try-again-button").hidden = true;
  document.getElementById("touch-controls").hidden = !isPlaying;
  document.getElementById("home-screen").hidden = isPlaying;
  document.getElementById("home-button").hidden = !isPlaying;
  const wideButton = document.getElementById("wide-button");
  wideButton.hidden = !isPlaying;
  if (!isPlaying) {
    if (document.fullscreenElement === canvas.closest(".game-frame")) {
      toggleCanvasWidth();
    }
  }
}

/** Verbindet Touchbuttons, Drehhinweis und Eingabeverlust. */
function setupTouchControls() {
  const controls = document.getElementById("touch-controls");
  controls.addEventListener("contextmenu", (event) => event.preventDefault());
  for (const button of controls.querySelectorAll("button")) {
    button.addEventListener("pointerdown", pressTouchButton);
    button.addEventListener("lostpointercapture", releaseTouchButton);
  }
  window.addEventListener("blur", () => Object.assign(keyboard, new Keyboard()));
  const mobilePortrait = window.matchMedia(
    "(hover: none) and (orientation: portrait)",
  );
  mobilePortrait.addEventListener("change", pauseInPortrait);
}

/** Pausiert eine aktive Runde beim Drehen ins Hochformat. */
function pauseInPortrait(event) {
  if (!event.matches || !world || pausedAt !== null) return;
  if (world.character.isDead() || world.bossEggCollectedAt !== null) return;
  toggleGamePause({ detail: 0 });
}

/** Aktiviert eine Steueraktion für den berührenden Finger. */
function pressTouchButton(event) {
  if (!world || pausedAt !== null || event.button !== 0) return;
  const button = event.currentTarget;
  const key = button.dataset.key;
  event.preventDefault();
  if (button.dataset.activePointer !== undefined || keyboard[key]) return;
  button.dataset.activePointer = String(event.pointerId);
  button.setPointerCapture(event.pointerId);
  world.character.lastAction = gameTime();
  startBackgroundMusic();
  keyboard[key] = true;
  if (key === "D") world.throwChili();
}

/** Beendet die Touchaktion des entsprechenden Fingers. */
function releaseTouchButton(event) {
  const button = event.currentTarget;
  if (button.dataset.activePointer !== String(event.pointerId)) return;
  delete button.dataset.activePointer;
  keyboard[button.dataset.key] = false;
}

/** Wechselt zwischen Vollbild und normaler Spielfläche. */
async function toggleCanvasWidth() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await canvas.closest(".game-frame").requestFullscreen();
    }
  } catch {
    // Der Browser kann Vollbild verweigern.
  }
}

document.addEventListener("fullscreenchange", () => {
  const isFullscreen = document.fullscreenElement === canvas?.closest(".game-frame");
  const button = document.getElementById("wide-button");
  button.setAttribute("aria-pressed", String(isFullscreen));
  button.setAttribute("aria-label", isFullscreen ? "Vollbild verlassen" : "Vollbild öffnen");
  if (isFullscreen) {
    canvas.focus({ preventScroll: true });
  }
});

/** Passt die Beschriftung des Playbuttons an den Spielstand an. */
function updatePlayButton(round) {
  const button = document.getElementById("restart-button");
  let label = "Spiel pausieren";
  if (round.character.isDead() || round.bossEggCollectedAt !== null) {
    label = "Spiel neu starten";
  } else if (pausedAt !== null) {
    label = "Weiterspielen";
  }
  if (button.getAttribute("aria-label") !== label) {
    button.setAttribute("aria-label", label);
  }
}

/** Startet, pausiert oder setzt die Runde fort. */
function toggleGamePause(event) {
  if (!world || world.character.isDead() || world.bossEggCollectedAt !== null) {
    restartGame(event);
    return;
  }
  if (event.detail > 0) event.currentTarget.blur();
  if (pausedAt === null) pauseGame();
  else resumeGame();
}

/** Hält Zeit, Animation und die aktuell laufenden Töne an. */
function pauseGame() {
  pausedAt = Date.now();
  Object.assign(keyboard, new Keyboard());
  cancelAnimationFrame(world.animationFrame);
  pausedSounds = gameSounds.filter((sound) => !sound.paused);
  for (const sound of pausedSounds) sound.pause();
  updatePlayButton(world);
}

/** Setzt Zeit, Audio und Animation der Runde fort. */
function resumeGame() {
  pausedTime += Date.now() - pausedAt;
  pausedAt = null;
  for (const sound of pausedSounds) sound.play().catch(() => {});
  pausedSounds = [];
  startBackgroundMusic();
  world.draw();
}

/** Beendet die Runde und kehrt zur Startseite zurück. */
function showHome() {
  stopGame();
  setGameScreen(false);
  const playButton = document.getElementById("restart-button");
  playButton.setAttribute("aria-label", "Spiel starten");
  playButton.focus();
}

/** Schließt die Anleitung bei einem Klick außerhalb des Dialogs. */
function closeHelpOnBackdrop(event) {
  if (event.target !== event.currentTarget) {
    return;
  }
  const bounds = event.currentTarget.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) {
    event.currentTarget.close();
  }
}

// Ordnet Browser-Tasten der gemeinsamen Spielsteuerung zu.
const gameKeys = {
  ArrowRight: "RIGHT", ArrowLeft: "LEFT", ArrowUp: "UP",
  ArrowDown: "DOWN", Space: "SPACE", KeyD: "D",
};
window.addEventListener("keydown", pressGameKey);
window.addEventListener("keyup", releaseGameKey);

/** Verarbeitet Tastendrücke und setzt Pepes Ruhezeit zurück. */
function pressGameKey(event) {
  if (event.target.tagName === "BUTTON" && ["Space", "Enter"].includes(event.code)) return;
  if (!world || pausedAt !== null) return;
  startBackgroundMusic();
  world.character.lastAction = gameTime();
  const key = gameKeys[event.code];
  if (!key) return;
  if (key === "SPACE") event.preventDefault();
  if (key === "D" && !keyboard.D) world.throwChili();
  keyboard[key] = true;
}

/** Gibt die zugehörige Spieltaste frei. */
function releaseGameKey(event) {
  const key = gameKeys[event.code];
  if (key) keyboard[key] = false;
}
