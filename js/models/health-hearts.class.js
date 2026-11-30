class HealthHearts extends DrawableObject {
  BACKGROUND_COLOR = "#492819";
  BORDER_COLOR = "#b47742";
  x = 10;
  y = 0;
  scale = 0.9;
  width = 224 * this.scale;
  percentage = 100;

  /** Lädt Herzsymbol und Porträt der Lebensanzeige. */
  constructor(portrait) {
    super();
    this.loadImage("img/7_statusbars/3_icons/icon_health_red.png");
    this.loadImages([portrait]);
    this.portrait = this.imageCache[portrait];
  }

  /** Aktualisiert den Füllstand der Lebensanzeige in Prozent. */
  setPercentage(percentage) {
    this.percentage = percentage;
  }

  /** Zeichnet Herzleiste und Porträt in derselben Skalierung. */
  draw(ctx) {
    const y = this.y + 26;
    const panelX = this.x + 32;
    // Porträt und Herzen gemeinsam um ihre Zeilenmitte verkleinern.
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

  /** Zeichnet den Hintergrund der Herzleiste. */
  drawPanel(ctx, panelX, y) {
    ctx.beginPath();
    ctx.roundRect(panelX, y - 2, 192, 28, 11);
    ctx.fillStyle = this.BACKGROUND_COLOR;
    ctx.fill();
    ctx.strokeStyle = this.BORDER_COLOR;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  /** Zeigt alle fünf Herzen mit ihrem jeweiligen Füllstand. */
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

  /** Zeichnet eine Herzschicht mit der gewünschten Deckkraft. */
  drawHeartLayer(ctx, x, y, fill, opacity) {
    ctx.globalAlpha = opacity;
    this.drawHeart(ctx, x, y, fill);
  }

  /** Zeichnet das Porträt und seine runde Umrandung. */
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

  /** Zeichnet den gefüllten Ausschnitt eines Herzens. */
  drawHeart(ctx, x, y, fill) {
    // Bei einem Teilherz wird nur der gefüllte Bildausschnitt gezeichnet.
    ctx.drawImage(this.img, 0, 0, this.img.naturalWidth * fill, this.img.naturalHeight, x, y - 4, 32 * fill, 32);
  }
}
