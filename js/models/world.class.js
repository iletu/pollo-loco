class World {
  character = new Character();
  level = createLevel1();
  animationFrame;
  stopped = false;
  renderer;
  canvas;
  keyboard;
  camera_x = 0; // Horizontal camera offset in pixels, zero or negative.
  touchingCactus = false;
  touchingChickens = new Set();
  previousPlayerBottom; // Previous Y coordinate of Pepe's feet, used to detect stomps.
  statusBar = new HealthHearts("img/7_statusbars/3_icons/pepe-portrait.png");
  endboss = null;
  bossBar = new HealthHearts("img/7_statusbars/3_icons/boss-portrait.png");
  thrownChilis = [];
  lastThrow = 0;
  bossHintPhase = "";
  bossHintStartedAt = 0;
  bossEgg = null;
  bossEggAppearedAt = 0; // Game time when the boss egg became visible.
  bossEggCollectedAt = null; // Game time when Pepe collected the boss egg, or null before collection.
  celebrationDuration = 1450;
  defeatFlashDuration = 360;
  defeatFlock = null;
  cacti = [
    new Cactus(900),
    new Cactus(1750),
    new Cactus(2850),
    new Cactus(3650),
  ];
  eggSound = createGameSound("audio/sounds/collectibles/collectSound.wav");
  bossEggSound = createGameSound("audio/sounds/collectibles/bossEggAppear.wav");
  victorySound = createGameSound("audio/sounds/game/victory.wav");
  chiliSound = createGameSound("audio/sounds/collectibles/bottleCollectSound.wav");
  chiliThrowSound = createGameSound("audio/sounds/throwable/chiliThrow.wav");
  bossApproachSound = createGameSound("audio/sounds/endboss/endbossApproach-game.wav");
  bossHitSound = createGameSound("audio/sounds/chicken/chickenDead2.mp3");
  chickenHitSound = createGameSound("audio/sounds/chicken/chickenDead.mp3");
  chickenCluckSound = createGameSound("audio/sounds/chicken/chickenCluck.m4a");
  lastChickenCluck = 0;
  bossApproachPlayed = false;
  nextEggSoundAt = 0;
  goldenEggs = createGoldenEggs();
  chilis = createChilis();
  eggCounter = new CollectibleCounter(
    "img/8_golden_egg/golden_egg_1.png",
    this.goldenEggs.length,
  );
  chiliCounter = new CollectibleCounter(
    "img/6_chili/chili.png",
    this.chilis.length,
  );

  // Initializes the rendering, objects, and game loop for a round.
  constructor(canvas, keyboard) {
    this.canvas = canvas;
    this.renderer = new WorldRenderer(this);
    this.keyboard = keyboard;
    this.setSoundVolumes();
    this.positionStatusBars();
    this.setWorld();
    this.draw();
    this.run();
  }

  // Sets the volume of the round's sound effects.
  setSoundVolumes() {
    this.eggSound.volume = 0.35;
    this.bossEggSound.volume = 0.30;
    this.victorySound.volume = 0.35;
    this.chiliSound.volume = 0.35;
    this.chiliThrowSound.volume = 0.25;
    this.bossApproachSound.volume = 0.55;
    this.bossHitSound.volume = 0.65;
    this.chickenHitSound.volume = 0.55;
    this.chickenCluckSound.volume = 0.20;
  }

  // Positions the boss health bar and the collectible counters.
  positionStatusBars() {
    this.bossBar.x = this.canvas.width - this.bossBar.width - 10;
    this.eggCounter.x = this.statusBar.x + this.statusBar.width + 12;
    this.chiliCounter.x = this.eggCounter.x + this.eggCounter.width + 11;
  }

  // Connects Pepe and the boss to their game world.
  setWorld() {
    this.character.world = this;
    for (const enemy of this.level.enemies) {
      if (enemy instanceof Endboss) {
        this.endboss = enemy;
        break;
      }
    }
    if (this.endboss) {
      this.endboss.world = this;
    }
  }

  // Schedules collision, throwing, and audio checks.
  run() {
    setGameInterval(() => {
      this.checkCollisions();
    }, 50);

    setGameInterval(() => {
      this.checkThrowObjects();
      this.checkChickenSounds();
    }, 200);
  }

  // Occasionally plays a cluck when a chicken is near Pepe.
  checkChickenSounds() {
    if (this.character.isDead() || gameTime() - this.lastChickenCluck < 2400) return;
    const nearbyChicken = this.level.enemies.some((enemy) =>
      enemy instanceof Chicken && !enemy.isDead() &&
      Math.abs(enemy.x - this.character.x) < 240
    );
    if (nearbyChicken) {
      this.lastChickenCluck = gameTime();
      this.character.playSound(this.chickenCluckSound);
    }
  }

  // Checks whether the throw control is held.
  checkThrowObjects() {
    if (this.keyboard.D) {
      this.throwChili();
    }
  }

  // Throws a chili and deducts it from the supply.
  throwChili() {
    if (!this.canThrowChili()) return;
    const pepe = this.character;
    const chili = new ThrownChili(
      pepe.x + pepe.width / 2, pepe.y + 100, pepe.otherDirection, this.canvas.height,
    );
    this.thrownChilis.push(chili);
    this.chiliCounter.amount--;
    this.lastThrow = gameTime();
    pepe.playSound(this.chiliThrowSound);
  }

  // Checks the chili supply, throwing cooldown, and boss phase.
  canThrowChili() {
    const boss = this.endboss;
    const bossNeedsStomp = boss && boss.activated && !boss.isDead() && boss.energy <= 40;
    return this.chiliCounter.amount !== 0 && !this.character.isDead() &&
      this.bossEggCollectedAt === null && gameTime() - this.lastThrow >= 200 &&
      !bossNeedsStomp;
  }

  // Checks Pepe's contact with hazards and enemies.
  checkCollisions() {
    const pepe = this.character;
    if (pepe.isDead() || this.bossEggCollectedAt !== null) return;
    const hitbox = pepe.getHitbox(pepe.otherDirection);
    this.checkCactusContact(hitbox);
    if (pepe.isDead()) return;
    if (!this.checkFootContact()) this.checkEnemyContact(hitbox);
  }

  // Compares the current and previous positions of Pepe's feet.
  checkFootContact() {
    const feet = this.character.getFootHitbox();
    const bottom = feet.y + feet.height;
    const previousBottom = this.previousPlayerBottom ?? bottom;
    this.previousPlayerBottom = bottom;
    return this.checkStomp(feet, previousBottom, bottom);
  }

  // Processes side contact with enemies and hit cooldowns.
  checkEnemyContact(hitbox) {
    const chickensInContact = new Set();
    for (const enemy of this.level.enemies) {
      if (enemy.isDead() || !enemy.isColliding(hitbox)) continue;
      const isChicken = enemy instanceof Chicken;
      const newChickenContact = isChicken && !this.touchingChickens.has(enemy);
      if (isChicken) chickensInContact.add(enemy);
      if (!this.character.isDead() && (newChickenContact || !this.character.isHurt())) {
        this.character.hit(5);
        this.updateHealthBar();
      }
    }
    this.touchingChickens = chickensInContact;
  }

  // Processes contact with cacti.
  checkCactusContact(hitbox) {
    const touchesCactus = this.cacti.some((cactus) => cactus.touches(hitbox));
    // Initial contact with a cactus can cause damage during a hit cooldown.
    if (touchesCactus && (!this.touchingCactus || !this.character.isHurt())) {
      this.character.hit(5);
      this.updateHealthBar();
    }
    this.touchingCactus = touchesCactus;
  }

  // Converts Pepe's remaining health to a percentage.
  updateHealthBar() {
    const percentage = this.character.energy / this.character.maxEnergy * 100;
    this.statusBar.setPercentage(percentage);
  }

  // Processes a stomp and makes Pepe bounce on contact.
  checkStomp(hitbox, previousBottom, bottom) {
    if (bottom <= previousBottom) return false;
    const enemy = this.level.enemies.find((candidate) =>
      this.canStomp(candidate, hitbox, previousBottom, bottom));
    if (!enemy) return false;
    this.character.speedY = enemy instanceof Endboss ? this.character.jumpSpeed : 12;
    this.hitEnemy(enemy);
    return true;
  }

  // Checks whether Pepe's feet cross the top of an enemy while falling.
  canStomp(enemy, hitbox, previousBottom, bottom) {
    if (!(enemy instanceof Chicken || enemy instanceof Endboss) || enemy.isDead()) return false;
    const top = enemy instanceof Endboss ? enemy.y + enemy.height * 0.18 : enemy.y;
    return previousBottom <= top && bottom >= top &&
      hitbox.x < enemy.x + enemy.width && hitbox.x + hitbox.width > enemy.x;
  }

  // Removes chilis after an impact or when they fall out of view.
  checkChiliHits() {
    this.thrownChilis = this.thrownChilis.filter((chili) => {
      if (chili.y < this.canvas.height && !this.hitWithChili(chili)) return true;
      chili.stop();
      return false;
    });
  }

  // Checks the first enemy touched by the chili. The chili is spent even if the boss blocks it.
  hitWithChili(chili) {
    const enemy = this.level.enemies.find((candidate) =>
      !candidate.isDead() && chili.isColliding(candidate));
    if (!enemy) return false;
    if (!(enemy instanceof Endboss && enemy.energy <= 40)) this.hitEnemy(enemy);
    return true;
  }

  // Applies an unblocked hit, plays the enemy sound, and drops the boss egg on defeat.
  hitEnemy(enemy) {
    if (enemy instanceof Endboss && enemy.isGuarding()) return;
    enemy.hit();
    if (enemy instanceof Endboss) {
      this.character.playSound(this.bossHitSound);
      if (enemy.isDead()) this.spawnBossEgg(enemy);
    } else if (enemy instanceof Chicken) {
      this.character.playSound(this.chickenHitSound);
    }
  }

  // Creates the golden boss egg after the boss is defeated.
  spawnBossEgg(boss) {
    const eggWidth = 100;
    const eggHeight = 120;
    const eggX = boss.x + (boss.width - eggWidth) / 2;
    const eggY = boss.y + boss.height - eggHeight - 20;
    this.bossEgg = new GoldenEgg(eggX, eggY);
    this.bossEgg.width = eggWidth;
    this.bossEgg.height = eggHeight;
    this.bossEggAppearedAt = gameTime();
    this.character.playSound(this.bossEggSound);
  }

  // Returns the rightmost position Pepe can reach.
  getPlayerEndX() {
    return this.level.backgroundEndX - this.character.width;
  }

  // Starts the victory animation when Pepe collects the boss egg.
  collectBossEgg() {
    // Keep the egg visible briefly after the final hit.
    if (gameTime() - this.bossEggAppearedAt < 700) return;
    if (this.bossEgg && this.character.isColliding(this.bossEgg)) {
      this.bossEgg.stopAnimation();
      this.bossEgg = null;
      this.bossEggCollectedAt = gameTime();
      this.character.lastAction = this.bossEggCollectedAt;
      this.character.setLoopSound(null);
      this.bossEggSound.pause();
      this.character.playSound(this.victorySound);
    }
  }

  // Removes collected eggs and updates the egg counter.
  collectGoldenEggs() {
    this.goldenEggs = this.goldenEggs.filter((egg) => {
      if (this.character.canCollect(egg, this.character.eggCollectExtra)) {
        egg.stopAnimation();
        this.playEggSound();
        return false;
      }
      return true;
    });
    this.eggCounter.amount = this.eggCounter.total - this.goldenEggs.length;
  }

  // Spaces out the egg collection sounds.
  playEggSound() {
    const now = gameTime();
    const delay = Math.max(0, this.nextEggSoundAt - now);
    this.nextEggSoundAt = now + delay + 120;
    if (delay === 0) {
      this.character.playSound(this.eggSound);
    } else {
      setGameTimeout(() => this.character.playSound(this.eggSound), delay);
    }
  }

  // Removes collected chilis and increases the chili supply.
  collectChilis() {
    this.chilis = this.chilis.filter((chili) => {
      if (this.character.canCollect(chili)) {
        this.chiliCounter.amount++;
        this.character.playSound(this.chiliSound);
        return false;
      }
      return true;
    });
  }

  // Updates the game, draws it, and schedules the next frame.
  draw() {
    if (this.stopped || pausedAt !== null) return;
    this.updateFrame();
    this.renderer.draw();
    this.animationFrame = requestAnimationFrame(() => this.draw());
  }

  // Updates the game state, collectibles, and chili impacts.
  updateFrame() {
    updatePlayButton(this);
    if (this.character.isDead() || this.bossEggCollectedAt !== null) {
      fadeBackgroundMusic();
    }
    if (!this.character.isDead()) {
      this.collectGoldenEggs();
      this.collectChilis();
      this.collectBossEgg();
    }
    this.checkChiliHits();
  }
}
