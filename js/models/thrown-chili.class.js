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

  /** Erstellt eine fliegende Chili mit Richtung und Starttempo. */
  constructor(x, y, otherDirection, canvasHeight) {
    // Die größeren Drehbilder haben Platz um die Chili herum.
    super(x - 8, y - 9.5);
    this.loadImages(this.IMAGES_ROTATION);
    this.playAnimation(this.IMAGES_ROTATION);
    this.otherDirection = otherDirection;
    this.speedY = 15;
    // Beim Wurf nach links wird x kleiner.
    const step = otherDirection ? -13 : 13;
    this.gravityInterval = this.applyGravity();
    this.startFlight(step, canvasHeight);
  }

  /** Bewegt und dreht die Chili, bis sie den unteren Rand erreicht. */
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

  /** Stoppt Bewegung und Schwerkraft der geworfenen Chili. */
  stop() {
    clearInterval(this.gravityInterval);
    clearInterval(this.movementInterval);
  }

  /** Erlaubt der Chili, unter die Bodenhöhe zu fallen. */
  isAboveGround() {
    // Die geworfene Chili fällt auch unterhalb des Bodens weiter.
    return true;
  }
}
