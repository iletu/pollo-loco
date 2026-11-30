class ThrownChili extends Chili {
  width = 58;
  height = 58;

  IMAGES_ROTATION = [
    "img/6_chili/rotation/chili-0.png",
    "img/6_chili/rotation/chili-1.png",
    "img/6_chili/rotation/chili-2.png",
    "img/6_chili/rotation/chili-3.png",
    "img/6_chili/rotation/chili-4.png",
    "img/6_chili/rotation/chili-5.png",
    "img/6_chili/rotation/chili-6.png",
    "img/6_chili/rotation/chili-7.png",
  ];

  // Creates a flying chili with its direction and starting speed.
  constructor(x, y, otherDirection, canvasHeight) {
    // The larger rotation sprites include space around the chili.
    super(x - 8, y - 9.5);
    this.loadImages(this.IMAGES_ROTATION);
    this.playAnimation(this.IMAGES_ROTATION);
    this.otherDirection = otherDirection;
    this.speedY = 15;
    // A leftward throw decreases the horizontal position.
    const step = otherDirection ? -13 : 13;
    this.gravityInterval = this.applyGravity();
    this.startFlight(step, canvasHeight);
  }

  // Moves and spins the chili until it passes the bottom of the canvas.
  startFlight(step, canvasHeight) {
    let movementSteps = 0;

    this.movementInterval = setGameInterval(() => {
      this.x += step;
      movementSteps++;
      if (movementSteps === 4) {
        this.playAnimation(this.IMAGES_ROTATION);
        movementSteps = 0;
      }
      if (this.y >= canvasHeight) this.stop();
    }, 25);
  }

  // Stops movement and gravity for the thrown chili.
  stop() {
    clearInterval(this.gravityInterval);
    clearInterval(this.movementInterval);
  }

  // Allows a thrown chili to fall below the ground.
  isAboveGround() {
    // The thrown chili keeps falling below ground level.
    return true;
  }
}
