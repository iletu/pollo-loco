class World {
  character = new Character();
  level = createLevel1();
  animationFrame;
  stopped = false;
  renderer;

  canvas;
  keyboard;
  camera_x = 0;
  touchingCactus = false;
  touchingChickens = new Set();
  previousPlayerBottom;
  statusBar = new HealthHearts("img/7_statusbars/3_icons/pepe-portrait.png");
  endboss = null;
  bossBar = new HealthHearts("img/7_statusbars/3_icons/boss-portrait.png");
  thrownChilis = [];
  lastThrow = 0;
  bossHintPhase = "";
  bossHintStartedAt = 0;
  bossEgg = null;
  bossEggAppearedAt = 0;
  bossEggCollectedAt = null;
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

  /** Initialisiert Zeichnung, Objekte und Spielablauf der Runde. */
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

  /** Legt die Lautstärke der Spielgeräusche fest. */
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

  /** Positioniert Bossanzeige und Sammelzähler. */
  positionStatusBars() {
    this.bossBar.x = this.canvas.width - this.bossBar.width - 10;
    // Beide Zähler folgen direkt auf Pepes Herzleiste.
    this.eggCounter.x = this.statusBar.x + this.statusBar.width + 12;
    this.chiliCounter.x = this.eggCounter.x + this.eggCounter.width + 11;
  }

  /** Verbindet Pepe und den Boss mit ihrer Spielwelt. */
  setWorld() {
    this.character.world = this;
    for (const enemy of this.level.enemies) {
      if (enemy instanceof Endboss) {
        this.endboss = enemy;
        // Boss gefunden: Die Suche ist fertig.
        break;
      }
    }
    if (this.endboss) {
      this.endboss.world = this;
    }
  }

  /** Startet die regelmäßigen Kollisions-, Wurf- und Geräuschprüfungen. */
  run() {
    // Kürzere Abstände helfen, kurze Berührungen zu erkennen.
    setGameInterval(() => {
      this.checkCollisions();
    }, 50);

    setGameInterval(() => {
      this.checkThrowObjects();
      this.checkChickenSounds();
    }, 200);
  }

  /** Spielt gelegentlich ein Gackern von Hühnern in Pepes Nähe. */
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

  /** Prüft die Wurfaktion der Steuerung. */
  checkThrowObjects() {
    if (this.keyboard.D) {
      this.throwChili();
    }
  }

  /** Wirft eine Chili und zieht sie vom Vorrat ab. */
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

  /** Prüft Vorrat, Wurfpause und die Sprungphase des Bosses. */
  canThrowChili() {
    const boss = this.endboss;
    const bossNeedsStomp = boss && boss.activated && !boss.isDead() && boss.energy <= 40;
    return this.chiliCounter.amount !== 0 && !this.character.isDead() &&
      this.bossEggCollectedAt === null && gameTime() - this.lastThrow >= 200 &&
      !bossNeedsStomp;
  }

  /** Prüft Pepes Kontakt mit Hindernissen und Gegnern. */
  checkCollisions() {
    const pepe = this.character;
    if (pepe.isDead() || this.bossEggCollectedAt !== null) return;
    const hitbox = pepe.getHitbox(pepe.otherDirection);
    this.checkCactusContact(hitbox);
    if (pepe.isDead()) return;
    if (!this.checkFootContact()) this.checkEnemyContact(hitbox);
  }

  /** Vergleicht Pepes aktuelle und letzte Fußposition. */
  checkFootContact() {
    const feet = this.character.getFootHitbox();
    const bottom = feet.y + feet.height;
    const previousBottom = this.previousPlayerBottom ?? bottom;
    this.previousPlayerBottom = bottom;
    return this.checkStomp(feet, previousBottom, bottom);
  }

  /** Verarbeitet seitliche Gegnerkontakte und Trefferpausen. */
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

  /** Verarbeitet den Kontakt mit Kakteen. */
  checkCactusContact(hitbox) {
    const touchesCactus = this.cacti.some((cactus) => cactus.touches(hitbox));
    // Der erste Kontakt sticht auch während des Schutzes nach einem Treffer.
    if (touchesCactus && (!this.touchingCactus || !this.character.isHurt())) {
      this.character.hit(5);
      this.updateHealthBar();
    }
    this.touchingCactus = touchesCactus;
  }

  /** Rechnet Pepes Lebenspunkte in einen Prozentwert um. */
  updateHealthBar() {
    const percentage = this.character.energy / this.character.maxEnergy * 100;
    this.statusBar.setPercentage(percentage);
  }

  /** Wendet einen Treffer an, wenn Pepe auf einen Gegner springt. */
  checkStomp(hitbox, previousBottom, bottom) {
    if (bottom <= previousBottom) return false;
    const enemy = this.level.enemies.find((candidate) =>
      this.canStomp(candidate, hitbox, previousBottom, bottom));
    if (!enemy) return false;
    this.character.speedY = enemy instanceof Endboss ? this.character.jumpSpeed : 12;
    this.hitEnemy(enemy);
    return true;
  }

  /** Prüft, ob Pepes Füße beim Fallen die Oberkante des Gegners treffen. */
  canStomp(enemy, hitbox, previousBottom, bottom) {
    if (!(enemy instanceof Chicken || enemy instanceof Endboss) || enemy.isDead()) return false;
    const top = enemy instanceof Endboss ? enemy.y + enemy.height * 0.18 : enemy.y;
    return previousBottom <= top && bottom >= top &&
      hitbox.x < enemy.x + enemy.width && hitbox.x + hitbox.width > enemy.x;
  }

  /** Entfernt Chilis nach einem Treffer oder wenn sie aus dem Bild fallen. */
  checkChiliHits() {
    this.thrownChilis = this.thrownChilis.filter((chili) => {
      if (chili.y < this.canvas.height && !this.hitWithChili(chili)) return true;
      chili.stop();
      return false;
    });
  }

  /** Prüft den ersten Gegner, den diese Chili berührt. */
  hitWithChili(chili) {
    const enemy = this.level.enemies.find((candidate) =>
      !candidate.isDead() && chili.isColliding(candidate));
    if (!enemy) return false;
    if (!(enemy instanceof Endboss && enemy.energy <= 40)) this.hitEnemy(enemy);
    return true;
  }

  /** Wendet einen Treffer an und spielt den passenden Gegnersound. */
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

  /** Erstellt nach dem Bosskampf das goldene Boss-Ei. */
  spawnBossEgg(boss) {
    const eggWidth = 100;
    const eggHeight = 120;
    // Das Ei erscheint mittig über der Stelle des Bosses.
    const eggX = boss.x + (boss.width - eggWidth) / 2;
    // Etwas höher zeichnen, damit das Ei auf Höhe von Pepes Füßen sitzt.
    const eggY = boss.y + boss.height - eggHeight - 20;
    this.bossEgg = new GoldenEgg(eggX, eggY);
    this.bossEgg.width = eggWidth;
    this.bossEgg.height = eggHeight;
    this.bossEggAppearedAt = gameTime();
    this.character.playSound(this.bossEggSound);
  }

  /** Liefert Pepes rechte Bewegungsgrenze. */
  getPlayerEndX() {
    // Pepe darf auch während des Kampfes bis ans Ende der Bossarena laufen.
    return this.level.backgroundEndX - this.character.width;
  }

  /** Startet die Siegesanimation beim Einsammeln des Boss-Eis. */
  collectBossEgg() {
    // Das Ei bleibt nach dem letzten Treffer kurz sichtbar.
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

  /** Entfernt eingesammelte Eier und aktualisiert den Zähler. */
  collectGoldenEggs() {
    // Bei filter() bleibt ein Ei nur mit true in der Liste.
    this.goldenEggs = this.goldenEggs.filter((egg) => {
      if (this.character.canCollect(egg, this.character.eggCollectExtra)) {
        egg.stopAnimation();
        this.playEggSound();
        return false;
      }
      return true;
    });
    // Gesammelte Eier sind alle Eier minus die übrigen im Level.
    this.eggCounter.amount = this.eggCounter.total - this.goldenEggs.length;
  }

  /** Spielt Sammelgeräusche mit Abstand zueinander ab. */
  playEggSound() {
    // Bei mehreren Eiern liegen die Töne kurz auseinander.
    const now = gameTime();
    const delay = Math.max(0, this.nextEggSoundAt - now);
    this.nextEggSoundAt = now + delay + 120;
    if (delay === 0) {
      this.character.playSound(this.eggSound);
    } else {
      setGameTimeout(() => this.character.playSound(this.eggSound), delay);
    }
  }

  /** Entfernt eingesammelte Chilis und erhöht den Vorrat. */
  collectChilis() {
    this.chilis = this.chilis.filter((chili) => {
      if (this.character.canCollect(chili)) {
        this.chiliCounter.amount++;
        this.character.playSound(this.chiliSound);
        // Die eingesammelte Chili verschwindet aus dem Level.
        return false;
      }
      return true;
    });
  }

  /** Aktualisiert die Runde und plant das nächste Bild. */
  draw() {
    if (this.stopped || pausedAt !== null) return;
    this.updateFrame();
    this.renderer.draw();
    this.animationFrame = requestAnimationFrame(() => this.draw());
  }

  /** Aktualisiert Spielstand, Sammelobjekte und Chili-Treffer. */
  updateFrame() {
    updatePlayButton(this);
    if (this.character.isDead() || this.bossEggCollectedAt !== null) {
      fadeBackgroundMusic();
    }
    // Pro Bild prüfen, damit Pepe auch beim Springen einsammelt.
    if (!this.character.isDead()) {
      this.collectGoldenEggs();
      this.collectChilis();
      this.collectBossEgg();
    }
    // Fliegende Chilis bei jedem Bild auf Treffer prüfen.
    this.checkChiliHits();
  }
}
