class GoldenEgg extends MovableObject {
  width = 50;
  height = 60;
  glow = 12;
  animationInterval;

  IMAGES = [
    "img/8_golden_egg/golden_egg_1.png",
    "img/8_golden_egg/golden_egg_2.png",
  ];

  // Places a golden egg and starts its sparkle animation.
  constructor(x, y) {
    super();
    this.loadImage("img/8_golden_egg/golden_egg_1.png");
    this.loadImages(this.IMAGES);
    this.x = x;
    this.y = y;
    this.animate();
  }

  // Starts the egg's recurring sprite updates.
  animate() {
    // Switching the highlights makes the egg sparkle.
    this.animationInterval = setGameInterval(() => {
      this.playAnimation(this.IMAGES);
      if (this.glow === 12) {
        this.glow = 25;
      } else {
        this.glow = 12;
      }
    }, 350);
  }

  // Stops an egg's animation after it has been collected.
  stopAnimation() {
    clearInterval(this.animationInterval);
  }

  // Draws the egg with its glow.
  draw(ctx) {
    // The gold glow brightens and dims as the sprite changes.
    ctx.save();
    ctx.shadowColor = "#ffd700";
    ctx.shadowBlur = this.glow;
    ctx.drawImage(this.img, this.x, this.y, this.width, this.height);
    ctx.restore();
  }
}
