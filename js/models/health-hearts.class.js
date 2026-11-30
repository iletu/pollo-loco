class HealthHearts extends DrawableObject {
  BACKGROUND_COLOR = "#492819";
  BORDER_COLOR = "#b47742";
  x = 10;
  y = 0;
  scale = 0.9;
  width = 224 * this.scale;
  percentage = 100;

  // Loads the heart icon and portrait for the health bar.
  constructor(portrait) {
    super();
    this.loadImage("img/7_statusbars/3_icons/icon_health_red.png");
    this.loadImages([portrait]);
    this.portrait = this.imageCache[portrait];
  }

  // Updates the fill level of the health bar as a percentage.
  setPercentage(percentage) {
    this.percentage = percentage;
  }

  // Draws the hearts and portrait at the same scale.
  draw(ctx) {
    const y = this.y + 26;
    const panelX = this.x + 32;
    // Scale the portrait and hearts around the middle of the row.
    const centerY = y + 12;
    ctx.save();
    ctx.translate(this.x, centerY);
    ctx.scale(this.scale, this.scale);
    ctx.translate(-this.x, -centerY);
    this.drawPanel(ctx, panelX, y);
    this.drawHearts(ctx, panelX, y);
    this.drawPortrait(ctx, centerY);
    ctx.restore();
  }

  // Draws the health bar panel.
  drawPanel(ctx, panelX, y) {
    ctx.beginPath();
    ctx.roundRect(panelX, y - 2, 192, 28, 11);
    ctx.fillStyle = this.BACKGROUND_COLOR;
    ctx.fill();
    ctx.strokeStyle = this.BORDER_COLOR;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Draws all five hearts with their current fill levels.
  drawHearts(ctx, panelX, y) {
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const x = panelX + 27 + i * 32;
      const fill = Math.max(0, Math.min(1, (this.percentage - i * 20) / 20));
      if (fill < 1) this.drawHeartLayer(ctx, x, y, 1, 0.28);
      if (fill > 0) this.drawHeartLayer(ctx, x, y, fill, 1);
    }
    ctx.restore();
  }

  // Draws a heart layer at the given opacity.
  drawHeartLayer(ctx, x, y, fill, opacity) {
    ctx.globalAlpha = opacity;
    this.drawHeart(ctx, x, y, fill);
  }

  // Draws the portrait and its circular border.
  drawPortrait(ctx, centerY) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x + 25, centerY, 26, 0, Math.PI * 2);
    ctx.fillStyle = this.BACKGROUND_COLOR;
    ctx.fill();
    ctx.strokeStyle = this.BORDER_COLOR;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.rect(this.x - 4, centerY - 30, 58, 30);
    ctx.clip();
    ctx.drawImage(this.portrait, this.x - 4, centerY - 29, 58, 60);
    ctx.restore();
  }

  // Draws the filled portion of a heart.
  drawHeart(ctx, x, y, fill) {
    // Only draw the filled portion of a partial heart.
    ctx.drawImage(this.img, 0, 0, this.img.naturalWidth * fill, this.img.naturalHeight, x, y - 4, 32 * fill, 32);
  }
}
