class MovableObject extends DrawableObject {
  speed = 0.08;

  otherDirection = false;

  speedY = 0; // Vertical speed in pixels per update. Positive values move the object up.
  acceleration = 2.5;
  energy = 100;
  lastHit = 0; // Game time of the last damaging hit.
  hurtDuration = 1000;

  groundY = 155; // Ground-level Y coordinate of the object's sprite.

  // Updates vertical position and speed using gravity.
  applyGravity() {
    return setGameInterval(() => {
      if (this.isAboveGround() || this.speedY > 0) {
        this.y -= this.speedY;
        this.speedY -= this.acceleration;

        // The character stops at ground level.
        if (this.y >= this.groundY && !this.isAboveGround()) {
          this.y = this.groundY;
          this.speedY = 0;
        }
      }
    }, 1000 / 25);
  }

  // Checks whether the object is above its ground level.
  isAboveGround() {
    return this.y < this.groundY;
  }

  // Checks whether the two collision rectangles overlap.
  isColliding(mo) {
    return (
      this.x + this.width > mo.x &&
      this.y + this.height > mo.y &&
      this.x < mo.x + mo.width &&
      this.y < mo.y + mo.height
    );
  }

  // Applies damage and records when the hit occurred.
  hit(damage = 5) {
    this.energy -= damage;
    if (this.energy < 0) {
      this.energy = 0;
    }
    // The hit cooldown begins at this timestamp.
    this.lastHit = gameTime();
  }

  // Checks whether the cooldown after a hit is still active.
  isHurt() {
    return gameTime() - this.lastHit < this.hurtDuration;
  }

  // Checks whether the object has run out of health.
  isDead() {
    return this.energy == 0;
  }

  // Moves the object to the left at regular intervals.
  moveLeft() {
    return setGameInterval(() => {
      this.x -= this.speed;
    }, 1000 / 60);
  }

  // Advances to the next sprite in the supplied animation.
  playAnimation(images) {
    // Walk animation
    let i = this.currentImage % images.length;
    let path = images[i];
    this.img = this.imageCache[path];
    this.currentImage++;
  }
}
