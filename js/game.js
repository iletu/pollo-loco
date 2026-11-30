let canvas;
let world;
let keyboard = new Keyboard();
const gameSounds = [];
const muteStorageKey = "polloLocoMuted";
let isMuted = loadMuteSetting();
let musicFading = false;
let pausedSounds = [];

// Reads the saved mute setting.
function loadMuteSetting() {
  try {
    return localStorage.getItem(muteStorageKey) === "true";
  } catch {
    return false;
  }
}

// Stores the mute setting in the browser.
function saveMuteSetting() {
  try {
    localStorage.setItem(muteStorageKey, String(isMuted));
  } catch {
    // If storage is blocked, the setting applies to this page only.
  }
}

// Creates an audio clip using the current mute setting.
function createGameSound(path) {
  const sound = new Audio(path);
  sound.muted = isMuted;
  gameSounds.push(sound);
  return sound;
}

const backgroundMusic = createGameSound("audio/bg-music.mp3");
backgroundMusic.volume = 0.05;
backgroundMusic.loop = true;

// Toggles sound for every game audio clip.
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

// Starts the music when a round is active and sound is enabled.
function startBackgroundMusic() {
  if (!world || pausedAt !== null || world.character.isDead() || world.bossEggCollectedAt !== null) {
    return;
  }
  // The browser may require user input before playing music.
  if (!isMuted && backgroundMusic.paused) {
    backgroundMusic.play().catch(() => {});
  }
}

// Fades out the background music when the round ends.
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

// Connects the canvas to the touch controls.
function init() {
  canvas = document.getElementById("canvas");
  setupTouchControls();
  document.getElementById("mute-button").setAttribute("aria-pressed", String(isMuted));
}

// Starts a new round with a fresh set of controls.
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

// Ends the current round and clears its timers.
function stopGame() {
  if (!world) return;
  world.stopped = true;
  cancelAnimationFrame(world.animationFrame);
  clearGameTimers();
  resetGameSounds();
  world = null;
}

// Stops all audio and prepares the music for the next round.
function resetGameSounds() {
  pausedSounds = [];
  for (const sound of gameSounds) {
    sound.pause();
    sound.currentTime = 0;
  }
  // Keep the background music for the next round.
  gameSounds.length = 0;
  gameSounds.push(backgroundMusic);
  musicFading = false;
  backgroundMusic.volume = 0.05;
}

// Switches between the home screen and the game view.
function setGameScreen(isPlaying) {
  canvas.closest(".game-view").hidden = !isPlaying;
  document.getElementById("round-end-button").hidden = true;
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

// Registers handlers for touch input, device rotation, and loss of focus.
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

// Pauses an active round when the device rotates to portrait.
function pauseInPortrait(event) {
  if (!event.matches || !world || pausedAt !== null) return;
  if (world.character.isDead() || world.bossEggCollectedAt !== null) return;
  toggleGamePause({ detail: 0 });
}

// Activates a control for the finger that pressed it.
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

// Releases the control held by the corresponding finger.
function releaseTouchButton(event) {
  const button = event.currentTarget;
  if (button.dataset.activePointer !== String(event.pointerId)) return;
  delete button.dataset.activePointer;
  keyboard[button.dataset.key] = false;
}

// Toggles fullscreen for the game frame.
async function toggleCanvasWidth() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await canvas.closest(".game-frame").requestFullscreen();
    }
  } catch {
    // The browser can deny fullscreen requests.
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

// Updates the Play button label to reflect the state of the round.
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

// Starts, pauses, or resumes the round.
function toggleGamePause(event) {
  if (!world || world.character.isDead() || world.bossEggCollectedAt !== null) {
    restartGame(event);
    return;
  }
  if (event.detail > 0) event.currentTarget.blur();
  if (pausedAt === null) pauseGame();
  else resumeGame();
}

// Pauses the clock, animation, and currently playing sounds.
function pauseGame() {
  pausedAt = Date.now();
  Object.assign(keyboard, new Keyboard());
  cancelAnimationFrame(world.animationFrame);
  pausedSounds = gameSounds.filter((sound) => !sound.paused);
  for (const sound of pausedSounds) sound.pause();
  updatePlayButton(world);
}

// Resumes the clock, audio, and animation.
function resumeGame() {
  pausedTime += Date.now() - pausedAt;
  pausedAt = null;
  for (const sound of pausedSounds) sound.play().catch(() => {});
  pausedSounds = [];
  startBackgroundMusic();
  world.draw();
}

// Ends the round and returns to the home screen.
function showHome() {
  stopGame();
  setGameScreen(false);
  const playButton = document.getElementById("restart-button");
  playButton.setAttribute("aria-label", "Spiel starten");
  playButton.focus();
}

// Closes the instructions when the user clicks outside the dialog.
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

// Maps browser key codes to game controls.
const gameKeys = {
  ArrowRight: "RIGHT", ArrowLeft: "LEFT", ArrowUp: "UP",
  Space: "SPACE", KeyD: "D",
};
window.addEventListener("keydown", pressGameKey);
window.addEventListener("keyup", releaseGameKey);

// Handles a key press and resets Pepe's inactivity timer.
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

// Releases the game control that matches the key.
function releaseGameKey(event) {
  const key = gameKeys[event.code];
  if (key) keyboard[key] = false;
}
