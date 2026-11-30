class MovableObject extends DrawableObject {
  speed = 0.08;

  otherDirection = false;

  speedY = 0;
  acceleration = 2.5;
  energy = 100;
  lastHit = 0;
  hurtDuration = 1000;

  groundY = 155;

  /** Aktualisiert Höhe und vertikale Geschwindigkeit durch Schwerkraft. */
  applyGravity() {
    return setGameInterval(() => {
      if (this.isAboveGround() || this.speedY > 0) {
        this.y -= this.speedY;
        this.speedY -= this.acceleration;

        // Die Spielfigur hält am Boden an.
        if (this.y >= this.groundY && !this.isAboveGround()) {
          this.y = this.groundY;
          this.speedY = 0;
        }
      }
    }, 1000 / 25);
  }

  /** Prüft, ob das Objekt über dem Boden ist. */
  isAboveGround() {
    return this.y < this.groundY;
  }

  // Prüft, ob sich die beiden Rechtecke überlappen.
  /** Prüft, ob sich zwei Rechtecke überschneiden. */
  isColliding(mo) {
    return (
      this.x + this.width > mo.x &&
      this.y + this.height > mo.y &&
      this.x < mo.x + mo.width &&
      this.y < mo.y + mo.height
    );
  }

  /** Zieht Schaden ab und speichert den Trefferzeitpunkt. */
  hit(damage = 5) {
    this.energy -= damage;
    if (this.energy < 0) {
      this.energy = 0;
    }
    // Die Trefferpause beginnt mit diesem Treffer.
    this.lastHit = gameTime();
  }

  /** Prüft, ob die Trefferpause noch läuft. */
  isHurt() {
    return gameTime() - this.lastHit < this.hurtDuration;
  }

  /** Prüft, ob die Lebenspunkte aufgebraucht sind. */
  isDead() {
    return this.energy == 0;
  }

  /** Bewegt das Objekt regelmäßig nach links. */
  moveLeft() {
    return setGameInterval(() => {
      this.x -= this.speed;
    }, 1000 / 60);
  }

  /** Wechselt zum nächsten Bild der übergebenen Bildfolge. */
  playAnimation(images) {
    // Walk animation
    let i = this.currentImage % images.length;
    let path = images[i];
    this.img = this.imageCache[path];
    this.currentImage++;
  }
}
