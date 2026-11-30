class WorldRenderer {
  /** Speichert die Spielwelt und ihren Zeichenkontext. */
  constructor(world) {
    this.world = world;
    this.ctx = world.canvas.getContext("2d");
  }

  /** Zeichnet Spielfläche, Statusanzeigen und Spielende. */
  draw() {
    this.ctx.clearRect(0, 0, this.world.canvas.width, this.world.canvas.height);
    this.drawScene();
    this.drawStatus();
    this.drawRoundEnd();
  }

  /** Zeichnet die Objekte mit dem aktuellen Kameraversatz. */
  drawScene() {
    this.drawBackground();
    this.ctx.save();
    this.ctx.translate(this.world.camera_x, 0);
    this.drawLevelItems();
    this.drawCharacter();
    if (this.world.character.isDead()) this.drawDefeatFlock();
    this.drawEnemies();
    this.addObjectsToMap(this.world.level.clouds);
    this.addObjectsToMap(this.world.thrownChilis);
    this.ctx.restore();
  }

  /** Zeichnet Kakteen und einsammelbare Gegenstände. */
  drawLevelItems() {
    this.addObjectsToMap(this.world.cacti);
    this.addObjectsToMap(this.world.goldenEggs);
    this.addObjectsToMap(this.world.chilis);
    if (this.world.bossEgg) this.addToMap(this.world.bossEgg);
  }

  /** Zeichnet sichtbare Gegner. */
  drawEnemies() {
    for (const enemy of this.world.level.enemies) {
      if (enemy instanceof Endboss && this.world.character.isDead()) {
        continue;
      }
      if (enemy instanceof Chicken) {
        if (enemy.isVisible()) {
          this.addToMap(enemy);
        }
      } else if (!enemy.isDead()) {
        this.addToMap(enemy);
      }
    }
  }

  /** Zeichnet Statusleisten und Bosshinweise an festen Bildschirmpositionen. */
  drawStatus() {
    this.addToMap(this.world.statusBar);
    this.addToMap(this.world.eggCounter);
    this.addToMap(this.world.chiliCounter);
    this.drawBossBar();
    this.drawBossHint();
  }

  /** Zeigt die passende Meldung, sobald die Runde beendet ist. */
  drawRoundEnd() {
    if (this.world.character.isDead() &&
        this.getRetreatX() + this.world.camera_x + this.world.character.width <= 0) {
      document.getElementById("try-again-button").hidden = false;
    } else if (!this.world.character.isDead() &&
        this.world.bossEggCollectedAt !== null && !this.isCelebrating()) {
      this.drawEndMessage("You Win!", this.getVictoryMessageOpacity());
    }
  }

  /** Zeigt die Lebensleiste und spielt beim ersten Auftauchen den Bossruf. */
  drawBossBar() {
    // Die Leiste ist sichtbar, sobald der Boss ins Bild kommt.
    if (this.world.endboss && this.world.endboss.x + this.world.camera_x < this.world.canvas.width) {
      // Der Begrüßungston erklingt nur beim ersten Auftauchen.
      if (!this.world.bossApproachPlayed && !this.world.endboss.isDead()) {
        this.world.bossApproachPlayed = true;
        this.world.character.playSound(this.world.bossApproachSound);
      }
      this.world.bossBar.setPercentage(this.world.endboss.energy);
      this.addToMap(this.world.bossBar);
    }
  }

  /** Zeigt pro Bossphase bis zu 4,5 Sekunden den passenden Hinweis. */
  drawBossHint() {
    const world = this.world;
    const boss = world.endboss;
    if (!boss || !boss.activated || boss.isDead() || world.character.isDead()) return;
    const phase = boss.energy <= 40 ? "jump" : "chili";
    if (world.bossHintPhase !== phase) {
      world.bossHintPhase = phase;
      world.bossHintStartedAt = gameTime();
    }
    if (gameTime() - world.bossHintStartedAt < 4500) this.drawHintPanel(phase);
  }

  /** Zeichnet das Schild und die beiden Hinweiszeilen. */
  drawHintPanel(phase) {
    const centerX = this.world.canvas.width / 2;
    this.ctx.save();
    this.drawPanel(centerX - 180, 80, 360, 68, 12, "#d9ad51");
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    this.ctx.fillStyle = "#ffd573";
    this.ctx.font = "bold 24px sans-serif";
    this.ctx.fillText(phase === "jump" ? "Jetzt springen!" : "Mach ihn klein!", centerX, 103);
    this.ctx.fillStyle = "#fff0ce";
    this.ctx.font = "bold 18px sans-serif";
    this.ctx.fillText(phase === "jump" ? "Spring dem Boss auf den Kopf." : "Triff den Boss mit Chilis.", centerX, 129);
    this.ctx.restore();
  }

  /** Zeichnet ein braunes Schild mit abgerundeten Ecken. */
  drawPanel(x, y, width, height, radius, borderColor) {
    this.ctx.beginPath();
    this.ctx.roundRect(x, y, width, height, radius);
    this.ctx.fillStyle = this.world.statusBar.BACKGROUND_COLOR;
    this.ctx.fill();
    this.ctx.strokeStyle = borderColor;
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
  }

  /** Wählt Pepes Pose passend zum Spielstand. */
  drawCharacter() {
    if (this.world.character.isDead()) this.drawDefeatedCharacter();
    else if (this.isCelebrating()) this.drawCelebration();
    else if (this.world.bossEggCollectedAt !== null) this.drawVictoryExit();
    else this.addToMap(this.world.character);
  }

  /** Zeichnet Pepes Schwebeeffekt nach dem Einsammeln des Boss-Eis. */
  drawCelebration() {
    const elapsed = gameTime() - this.world.bossEggCollectedAt;
    const rise = Math.min(elapsed / 350, 1);
    const descent = Math.min((this.world.celebrationDuration - elapsed) / 400, 1);
    const lift = 78 * Math.min(rise, descent);
    const pepe = this.world.character;
    const pose = pepe.imageCache[pepe.IMAGES_JUMPING[5]];

    this.ctx.save();
    this.ctx.shadowColor = "#ffd700";
    this.ctx.shadowBlur = elapsed >= 350 ? 30 * descent : 0;
    this.ctx.drawImage(pose, pepe.x, pepe.y - lift, pepe.width, pepe.height);
    this.ctx.restore();
  }

  /** Lässt die Trefferpose kurz blinken und startet dann die Flucht. */
  drawDefeatedCharacter() {
    const pepe = this.world.character;
    const elapsed = gameTime() - pepe.lastHit;
    const duration = this.world.defeatFlashDuration;
    if (elapsed >= duration) return this.drawRetreat(elapsed - duration);
    const frameDuration = duration / pepe.IMAGES_HURT.length;
    if (elapsed % frameDuration >= frameDuration / 2) return;
    const frame = Math.floor(elapsed / frameDuration);
    const image = pepe.imageCache[pepe.IMAGES_HURT[frame]];
    if (pepe.otherDirection) this.flipImage(pepe);
    this.ctx.drawImage(image, pepe.x, pepe.y, pepe.width, pepe.height);
    if (pepe.otherDirection) this.flipImageBack(pepe);
  }

  /** Bewegt die Hühnerschar während der Flucht. */
  drawDefeatFlock() {
    if (this.world.defeatFlock === null) this.createDefeatFlock();
    const runningTime = Math.max(0, gameTime() - this.world.character.lastHit - this.world.defeatFlashDuration);
    this.world.defeatFlock.forEach((chicken, index) =>
      this.drawDefeatChicken(chicken, index, runningTime));
  }

  /** Zeichnet das aktuelle Laufbild eines Huhns der Schar. */
  drawDefeatChicken(chicken, index, runningTime) {
    const rightScreenEdge = this.world.canvas.width - this.world.camera_x;
    chicken.x = rightScreenEdge + index * 35 - runningTime * 0.46;
    const frame = Math.floor(runningTime / 90) % chicken.IMAGES_WALKING.length;
    chicken.img = chicken.imageCache[chicken.IMAGES_WALKING[frame]];
    if (chicken.x + chicken.width + this.world.camera_x > 0) this.addToMap(chicken);
  }

  /** Erstellt die Hühnerschar und ergänzt gegebenenfalls den Boss. */
  createDefeatFlock() {
    this.world.defeatFlock = [];
    for (let i = 0; i < 8; i++) {
      const chicken = i % 2 === 0 ? new Chicken(0) : new SmallChicken(0, 100, 2);
      this.addToDefeatFlock(chicken);
    }
    const boss = this.world.endboss;
    if (boss && boss.activated && !boss.isDead()) {
      boss.otherDirection = false;
      this.addToDefeatFlock(boss);
    }
  }

  /** Übergibt Bewegung und Animation des Gegners an die Fluchtszene. */
  addToDefeatFlock(enemy) {
    clearInterval(enemy.movementInterval);
    clearInterval(enemy.animationInterval);
    this.world.defeatFlock.push(enemy);
  }

  /** Berechnet Pepes Position während der Flucht. */
  getRetreatX() {
    const runningTime = Math.max(0, gameTime() - this.world.character.lastHit - this.world.defeatFlashDuration);
    return this.world.character.x - runningTime * 0.48;
  }

  /** Zeichnet Pepes Flucht bis zum linken Bildschirmrand. */
  drawRetreat(runningTime) {
    const pepe = this.world.character;
    const x = this.getRetreatX();
    if (x + this.world.camera_x + pepe.width <= 0) {
      pepe.setLoopSound(null);
      return;
    }

    this.drawRunningPepe(x, runningTime, true);
  }

  /** Zeichnet Pepes Abgang nach dem Sieg. */
  drawVictoryExit() {
    const pepe = this.world.character;
    // Der Schriftzug steht schon kurz da, bevor Pepe losläuft.
    const runningTime = gameTime() - this.world.bossEggCollectedAt - this.world.celebrationDuration - 300;
    const x = pepe.x + Math.max(0, runningTime) * 0.48;
    if (x + this.world.camera_x >= this.world.canvas.width) {
      pepe.setLoopSound(null);
      return;
    }
    this.drawRunningPepe(x, runningTime);
  }

  /** Zeichnet Pepes Laufbild an der vorgegebenen Position. */
  drawRunningPepe(x, runningTime, facingLeft = false) {
    const pepe = this.world.character;
    pepe.setLoopSound(runningTime >= 0 ? pepe.sounds.running : null);
    const frame = Math.floor(Math.max(0, runningTime) / 65) % pepe.IMAGES_WALKING.length;
    const image = pepe.imageCache[pepe.IMAGES_WALKING[frame]];
    this.ctx.save();
    if (facingLeft) {
      this.ctx.translate(x + pepe.width, 0);
      this.ctx.scale(-1, 1);
      x = 0;
    }
    this.ctx.drawImage(image, x, pepe.y, pepe.width, pepe.height);
    this.ctx.restore();
  }

  /** Zentriert die Endmeldung auf einem braunen Schild. */
  drawEndMessage(label, opacity) {
    this.ctx.save();
    this.ctx.globalAlpha = opacity;
    const { width, height } = this.world.canvas;
    this.ctx.font = '66px "El Rio Lobo", serif';
    this.ctx.textAlign = "center";
    this.ctx.textBaseline = "middle";
    const panelWidth = this.ctx.measureText(label).width + 24;
    this.drawPanel((width - panelWidth) / 2, height / 2 - 24, panelWidth, 48, 14,
      this.world.statusBar.BORDER_COLOR);
    this.drawEndLabel(label, width / 2, height / 2);
    this.ctx.restore();
  }

  /** Blendet die Siegesmeldung direkt nach dem Jubel ein. */
  getVictoryMessageOpacity() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 1;
    const elapsed = gameTime() - this.world.bossEggCollectedAt - this.world.celebrationDuration;
    const progress = Math.max(0, Math.min(1, elapsed / 350));
    return 1 - (1 - progress) ** 2;
  }

  /** Zeichnet die beschriftete Kontur der Endmeldung. */
  drawEndLabel(label, x, y) {
    this.ctx.lineWidth = 8;
    this.ctx.strokeStyle = this.world.statusBar.BACKGROUND_COLOR;
    this.ctx.fillStyle = "#ffd573";
    this.ctx.strokeText(label, x, y);
    this.ctx.fillText(label, x, y);
  }

  /** Prüft, ob die Siegesanimation noch läuft. */
  isCelebrating() {
    return this.world.bossEggCollectedAt !== null &&
      gameTime() - this.world.bossEggCollectedAt < this.world.celebrationDuration;
  }

  /** Zeichnet alle Objekte der Liste. */
  addObjectsToMap(objects) {
    objects.forEach((o) => {
      this.addToMap(o);
    });
  }

  /** Zeichnet den Hintergrund mit ganzzahligem Kameraversatz. */
  drawBackground() {
    this.ctx.save();
    // Ganze Pixel halten die Kanten der Hintergrundbilder bündig.
    this.ctx.translate(Math.round(this.world.camera_x), 0);
    this.addObjectsToMap(this.world.level.backgroundObjects);
    this.ctx.restore();
  }

  /** Zeichnet ein Objekt in seiner Blickrichtung. */
  addToMap(mo) {
    if (mo.otherDirection) {
      this.flipImage(mo);
    }

    mo.draw(this.ctx);
    mo.drawFrame(this.ctx);

    if (mo.otherDirection) {
      this.flipImageBack(mo);
    }
  }

  /** Spiegelt Zeichenkontext und Objektposition. */
  flipImage(mo) {
    this.ctx.save();
    this.ctx.translate(mo.width, 0);
    this.ctx.scale(-1, 1);
    mo.x = mo.x * -1;
  }

  /** Stellt Position und Zeichenkontext nach dem Spiegeln wieder her. */
  flipImageBack(mo) {
    mo.x = mo.x * -1;
    this.ctx.restore();
  }
}
