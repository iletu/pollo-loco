class WorldRenderer {
  // Stores the game world and its drawing context.
  constructor(world) {
    this.world = world;
    this.ctx = world.canvas.getContext("2d");
  }

  // Draws the scene, status bars, and round-end controls.
  draw() {
    this.ctx.clearRect(0, 0, this.world.canvas.width, this.world.canvas.height);
    this.drawScene();
    this.drawStatus();
    this.drawRoundEnd();
  }

  // Draws the scene with the current camera offset.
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

  // Draws cacti and collectible objects.
  drawLevelItems() {
    this.addObjectsToMap(this.world.cacti);
    this.addObjectsToMap(this.world.goldenEggs);
    this.addObjectsToMap(this.world.chilis);
    if (this.world.bossEgg) this.addToMap(this.world.bossEgg);
  }

  // Draws the visible enemies.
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

  // Draws status bars and boss hints at fixed screen positions.
  drawStatus() {
    this.addToMap(this.world.statusBar);
    this.addToMap(this.world.eggCounter);
    this.addToMap(this.world.chiliCounter);
    this.drawBossBar();
    this.drawBossHint();
  }

  // Shows the appropriate restart button after the round ends.
  drawRoundEnd() {
    const button = document.getElementById("round-end-button");
    if (!button.hidden) return;
    if (this.world.character.isDead() &&
        this.getRetreatX() + this.world.camera_x + this.world.character.width <= 0) {
      button.textContent = "Try Again!";
    } else if (!this.world.character.isDead() &&
        this.world.bossEggCollectedAt !== null && !this.isCelebrating()) {
      button.textContent = "You Win!";
    } else {
      return;
    }
    button.setAttribute("aria-label", button.textContent + " Spiel neu starten");
    button.hidden = false;
  }

  // Draws the boss health bar and plays the first-encounter sound.
  drawBossBar() {
    // Show the health bar as soon as the boss enters the screen.
    if (this.world.endboss && this.world.endboss.x + this.world.camera_x < this.world.canvas.width) {
      // Play the encounter sound only the first time the boss appears.
      if (!this.world.bossApproachPlayed && !this.world.endboss.isDead()) {
        this.world.bossApproachPlayed = true;
        this.world.character.playSound(this.world.bossApproachSound);
      }
      this.world.bossBar.setPercentage(this.world.endboss.energy);
      this.addToMap(this.world.bossBar);
    }
  }

  // Shows the relevant hint for up to 4.5 seconds in each boss phase.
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

  // Draws the hint panel and its two lines of text.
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

  // Draws a brown panel with rounded corners.
  drawPanel(x, y, width, height, radius, borderColor) {
    this.ctx.beginPath();
    this.ctx.roundRect(x, y, width, height, radius);
    this.ctx.fillStyle = this.world.statusBar.BACKGROUND_COLOR;
    this.ctx.fill();
    this.ctx.strokeStyle = borderColor;
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
  }

  // Chooses which Pepe animation to draw for the current game state.
  drawCharacter() {
    if (this.world.character.isDead()) this.drawDefeatedCharacter();
    else if (this.isCelebrating()) this.drawCelebration();
    else if (this.world.bossEggCollectedAt !== null) this.drawVictoryExit();
    else this.addToMap(this.world.character);
  }

  // Draws Pepe floating after he collects the boss egg.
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

  // Flashes Pepe's hit sprite before he runs away.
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

  // Moves the flock of chickens during the defeat scene.
  drawDefeatFlock() {
    if (this.world.defeatFlock === null) this.createDefeatFlock();
    const runningTime = Math.max(0, gameTime() - this.world.character.lastHit - this.world.defeatFlashDuration);
    this.world.defeatFlock.forEach((chicken, index) =>
      this.drawDefeatChicken(chicken, index, runningTime));
  }

  // Draws the current walking sprite for one member of the flock.
  drawDefeatChicken(chicken, index, runningTime) {
    const rightScreenEdge = this.world.canvas.width - this.world.camera_x;
    chicken.x = rightScreenEdge + index * 35 - runningTime * 0.46;
    const frame = Math.floor(runningTime / 90) % chicken.IMAGES_WALKING.length;
    chicken.img = chicken.imageCache[chicken.IMAGES_WALKING[frame]];
    if (chicken.x + chicken.width + this.world.camera_x > 0) this.addToMap(chicken);
  }

  // Creates the flock and adds the boss if he has joined the chase.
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

  // Hands control of an enemy's movement and animation to the defeat scene.
  addToDefeatFlock(enemy) {
    clearInterval(enemy.movementInterval);
    clearInterval(enemy.animationInterval);
    this.world.defeatFlock.push(enemy);
  }

  // Calculates Pepe's position as he runs away.
  getRetreatX() {
    const runningTime = Math.max(0, gameTime() - this.world.character.lastHit - this.world.defeatFlashDuration);
    return this.world.character.x - runningTime * 0.48;
  }

  // Draws Pepe's retreat until he reaches the left screen edge.
  drawRetreat(runningTime) {
    const pepe = this.world.character;
    const x = this.getRetreatX();
    if (x + this.world.camera_x + pepe.width <= 0) {
      pepe.setLoopSound(null);
      return;
    }

    this.drawRunningPepe(x, runningTime, true);
  }

  // Draws Pepe running offscreen after winning.
  drawVictoryExit() {
    const pepe = this.world.character;
    // Show the victory message shortly before Pepe starts running.
    const runningTime = gameTime() - this.world.bossEggCollectedAt - this.world.celebrationDuration - 300;
    const x = pepe.x + Math.max(0, runningTime) * 0.48;
    if (x + this.world.camera_x >= this.world.canvas.width) {
      pepe.setLoopSound(null);
      return;
    }
    this.drawRunningPepe(x, runningTime);
  }

  // Draws Pepe's running sprite at the given position.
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

  // Checks whether the victory celebration is still in progress.
  isCelebrating() {
    return this.world.bossEggCollectedAt !== null &&
      gameTime() - this.world.bossEggCollectedAt < this.world.celebrationDuration;
  }

  // Draws every object in the list.
  addObjectsToMap(objects) {
    objects.forEach((o) => {
      this.addToMap(o);
    });
  }

  // Draws the background using a whole-pixel camera offset.
  drawBackground() {
    this.ctx.save();
    // Use whole pixels to align the background tile edges.
    this.ctx.translate(Math.round(this.world.camera_x), 0);
    this.addObjectsToMap(this.world.level.backgroundObjects);
    this.ctx.restore();
  }

  // Draws an object in its facing direction.
  addToMap(mo) {
    if (mo.otherDirection) {
      this.flipImage(mo);
    }

    mo.draw(this.ctx);

    if (mo.otherDirection) {
      this.flipImageBack(mo);
    }
  }

  // Mirrors the canvas context and the object's horizontal position.
  flipImage(mo) {
    this.ctx.save();
    this.ctx.translate(mo.width, 0);
    this.ctx.scale(-1, 1);
    mo.x = mo.x * -1;
  }

  // Restores the canvas context and the object's position after mirroring.
  flipImageBack(mo) {
    mo.x = mo.x * -1;
    this.ctx.restore();
  }
}
