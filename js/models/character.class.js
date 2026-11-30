class Character extends MovableObject {
  height = 280;
  width = 150;
  maxEnergy = 75; // Fünf Herzen mit je 15 Energiepunkten.
  energy = this.maxEnergy;
  offset = { top: 105, right: 44, bottom: 15, left: 22 };
  hurtDuration = 1000; // Eine Sekunde Schutz nach einem Treffer.
  // y = 155;
  y = 50;
  speed = 8;
  jumpSpeed = 30; // Sprunghöhe zum Überspringen der Kakteen.
  jumpState = "idle";
  jumpFrame = 0;
  eggCollectExtra = 4;

  lastAction = gameTime(); // Merkt sich die Zeit der letzten Aktion.
  lastRestAnimation = 0; // Zeitpunkt des letzten Idle- oder Sleep-Bildwechsels.

  IMAGES_WALKING = [
    "img/2_character_pepe/2_walk/W-21.png",
    "img/2_character_pepe/2_walk/W-22.png",
    "img/2_character_pepe/2_walk/W-23.png",
    "img/2_character_pepe/2_walk/W-24.png",
    "img/2_character_pepe/2_walk/W-25.png",
    "img/2_character_pepe/2_walk/W-26.png",
  ];

  // J-31 bis J-33 am Boden, J-34 bis J-36 in der Luft, J-37 bis J-39 bei der Landung.
  IMAGES_JUMPING = [
    "img/2_character_pepe/3_jump/J-31.png",
    "img/2_character_pepe/3_jump/J-32.png",
    "img/2_character_pepe/3_jump/J-33.png",
    "img/2_character_pepe/3_jump/J-34.png",
    "img/2_character_pepe/3_jump/J-35.png",
    "img/2_character_pepe/3_jump/J-36.png",
    "img/2_character_pepe/3_jump/J-37.png",
    "img/2_character_pepe/3_jump/J-38.png",
    "img/2_character_pepe/3_jump/J-39.png",
  ];

  IMAGES_HURT = [
    "img/2_character_pepe/4_hurt/H-41.png",
    "img/2_character_pepe/4_hurt/H-42.png",
    "img/2_character_pepe/4_hurt/H-43.png",
  ];

  IMAGES_IDLE = [
    "img/2_character_pepe/1_idle/idle/I-1.png",
    "img/2_character_pepe/1_idle/idle/I-2.png",
    "img/2_character_pepe/1_idle/idle/I-3.png",
    "img/2_character_pepe/1_idle/idle/I-4.png",
    "img/2_character_pepe/1_idle/idle/I-5.png",
    "img/2_character_pepe/1_idle/idle/I-6.png",
    "img/2_character_pepe/1_idle/idle/I-7.png",
    "img/2_character_pepe/1_idle/idle/I-8.png",
    "img/2_character_pepe/1_idle/idle/I-9.png",
  ];
  IMAGES_SLEEP = [
    "img/2_character_pepe/1_idle/long_idle/I-11.png",
    "img/2_character_pepe/1_idle/long_idle/I-12.png",
    "img/2_character_pepe/1_idle/long_idle/I-13.png",
    "img/2_character_pepe/1_idle/long_idle/I-14.png",
    "img/2_character_pepe/1_idle/long_idle/I-15.png",
    "img/2_character_pepe/1_idle/long_idle/I-16.png",
    "img/2_character_pepe/1_idle/long_idle/I-17.png",
    "img/2_character_pepe/1_idle/long_idle/I-18.png",
    "img/2_character_pepe/1_idle/long_idle/I-19.png",
    "img/2_character_pepe/1_idle/long_idle/I-20.png",
  ];
  world;
  sounds = {
    running: createGameSound("audio/sounds/character/characterRun.mp3"),
    jumping: createGameSound("audio/sounds/character/characterJump.wav"),
    hurt: createGameSound("audio/sounds/character/characterDamage.mp3"),
    snoring: createGameSound("audio/sounds/character/characterSnoring.mp3"),
  };
  activeLoop = null;

  /** Lädt Pepes Grafiken und startet Physik und Animation. */
  constructor() {
    super();
    this.configureSounds();
    this.loadImage("img/2_character_pepe/2_walk/W-21.png");
    for (const images of [this.IMAGES_WALKING, this.IMAGES_JUMPING,
      this.IMAGES_HURT, this.IMAGES_IDLE, this.IMAGES_SLEEP]) {
      this.loadImages(images);
    }
    this.applyGravity();
    this.animate();
  }

  /** Stellt die Lautstärke und Wiederholung von Pepes Geräuschen ein. */
  configureSounds() {
    this.sounds.running.loop = true;
    this.sounds.running.volume = 0.09;
    this.sounds.jumping.volume = 0.13;
    this.sounds.hurt.volume = 0.10;
    this.sounds.snoring.loop = true;
    this.sounds.snoring.volume = 0.10;
  }

  /** Plant getrennte Schritte für Bewegung und Animation. */
  animate() {
    setGameInterval(() => this.updateMovement(), 1000 / 60);
    setGameInterval(() => this.updateAnimation(), 50);
  }

  /** Verarbeitet die Steuerung und verschiebt die Kamera. */
  updateMovement() {
    if (this.isDead() || this.world.bossEggCollectedAt !== null) return;
    const keyboard = this.world.keyboard;
    this.moveHorizontally(keyboard);
    if ((keyboard.SPACE || keyboard.UP) && !this.isAboveGround() &&
        this.speedY === 0 && this.jumpState === "idle") {
      this.jump();
    }
    this.updateCamera();
  }

  /** Bewegt Pepe innerhalb der Levelgrenzen. */
  moveHorizontally(keyboard) {
    const endX = this.world.getPlayerEndX();
    if (keyboard.RIGHT && this.x < endX) {
      this.x = Math.min(this.x + this.speed, endX);
      this.otherDirection = false;
    }
    if (keyboard.LEFT && this.x > 0) {
      this.x = Math.max(this.x - this.speed, 0);
      this.otherDirection = true;
    }
  }

  /** Wählt das aktuelle Bild für Treffer, Sprung oder Bodenbewegung. */
  updateAnimation() {
    if (this.isDead() || this.world.bossEggCollectedAt !== null) return;
    const hurtFrame = Math.floor((gameTime() - this.lastHit) / 50);
    if (hurtFrame < this.IMAGES_HURT.length) {
      this.img = this.imageCache[this.IMAGES_HURT[hurtFrame]];
    } else if (this.isAboveGround()) {
      this.setLoopSound(null);
      this.animateJump();
    } else {
      this.animateOnGround();
    }
  }

  /** Wählt das Bild passend zur vertikalen Sprunggeschwindigkeit. */
  animateJump() {
    // speedY ist beim Aufstieg positiv und beim Fallen negativ.
    const halfJumpSpeed = this.jumpSpeed / 2;
    if (this.speedY > halfJumpSpeed) {
      this.img = this.imageCache[this.IMAGES_JUMPING[3]]; // J-34: Aufstieg
    } else if (this.speedY <= -halfJumpSpeed) {
      this.img = this.imageCache[this.IMAGES_JUMPING[5]]; // J-36: Abstieg
    } else {
      this.img = this.imageCache[this.IMAGES_JUMPING[4]]; // J-35: oben
    }
  }

  /** Spielt Landung, Laufen oder Ruhen auf dem Boden ab. */
  animateOnGround() {
    if (this.speedY > 0 || this.animateLanding()) return;
    this.jumpState = "idle";
    const keyboard = this.world.keyboard;
    if (keyboard.RIGHT || keyboard.LEFT) {
      this.setLoopSound(this.sounds.running);
      this.playAnimation(this.IMAGES_WALKING);
      this.lastAction = gameTime();
    } else {
      this.animateRest();
    }
  }

  /** Zeigt nach Bodenkontakt die Landebilder J-37 bis J-39. */
  animateLanding() {
    if (this.jumpState === "jumping") {
      this.jumpState = "landing";
      this.jumpFrame = 6;
    }
    if (this.jumpState !== "landing" || this.jumpFrame >= this.IMAGES_JUMPING.length) return false;
    this.img = this.imageCache[this.IMAGES_JUMPING[this.jumpFrame]];
    this.jumpFrame++;
    this.lastAction = gameTime();
    return true;
  }

  /** Spielt im Stillstand Idle und nach 15 Sekunden die Schlafanimation. */
  animateRest() {
    const timePassed = gameTime() - this.lastAction;
    const sleeping = timePassed >= 15000;
    this.setLoopSound(sleeping ? this.sounds.snoring : null);
    if (sleeping) {
      this.playRestFrame(this.IMAGES_SLEEP, 250);
    } else {
      this.playRestFrame(this.IMAGES_IDLE, 150);
    }
  }

  /** Wechselt das Ruhebild nach Ablauf der Bilddauer. */
  playRestFrame(images, frameTime) {
    const isSameAnimation = images.some((path) => this.img === this.imageCache[path]);
    if (isSameAnimation && gameTime() - this.lastRestAnimation < frameTime) return;
    this.playAnimation(images);
    this.lastRestAnimation = gameTime();
  }

  /** Hält die Kamera innerhalb der Levelgrenzen. */
  updateCamera() {
    const { canvas, level } = this.world;
    const followX = canvas.width * 0.35 - this.width / 2;
    const cameraEndX = Math.min(0, canvas.width - level.backgroundEndX);
    const pan = this.getCameraPan(followX, cameraEndX);
    this.world.camera_x = Math.max(cameraEndX, Math.min(0, followX - this.x - pan));
  }

  /** Schwenkt auf den letzten 600 Pixeln bis zum Feldrand. */
  getCameraPan(followX, cameraEndX) {
    const panDistance = 600;
    const levelEnd = this.world.level.level_end_x;
    const panStart = levelEnd - panDistance;
    const progress = Math.max(0, (this.x - panStart) / panDistance);
    const distance = Math.max(0, followX - levelEnd - cameraEndX);
    return distance * progress;
  }

  /** Berechnet den Sammelbereich passend zur Blickrichtung. */
  getCollectArea(mirrored = false, extraFront = 0) {
    const left = mirrored ? this.offset.right : this.offset.left;
    const right = mirrored ? this.offset.left : this.offset.right;
    const bodyCenterX = this.x + (left + this.width - right) / 2;
    const collectWidth = 78;
    const collectTop = this.offset.top + 14;
    return {
      x: bodyCenterX - collectWidth / 2 - (mirrored ? extraFront : 0),
      y: this.y + collectTop,
      width: collectWidth + extraFront,
      height: this.height - collectTop - this.offset.bottom,
    };
  }

  /** Prüft, ob der Mittelpunkt eines Gegenstands im Sammelbereich liegt. */
  canCollect(item, extraFront = 0) {
    const area = this.getCollectArea(this.otherDirection, extraFront);
    const itemCenterX = item.x + item.width / 2;
    const itemCenterY = item.y + item.height / 2;

    // Die Mitte des Gegenstands muss im Sammelbereich liegen.
    return itemCenterX >= area.x && itemCenterX <= area.x + area.width &&
      itemCenterY >= area.y && itemCenterY <= area.y + area.height;
  }

  /** Berechnet Pepes Trefferbereich in der aktuellen Blickrichtung. */
  getHitbox(mirrored = false) {
    const left = mirrored ? this.offset.right : this.offset.left;
    return {
      x: this.x + left,
      y: this.y + this.offset.top,
      width: this.width - this.offset.left - this.offset.right,
      height: this.height - this.offset.top - this.offset.bottom,
    };
  }

  /** Berechnet den Bereich von Pepes Schuhen für Treffer von oben. */
  getFootHitbox() {
    // Der schmale Bereich umfasst die Schuhe in Pepes fallender Sprungpose.
    const footWidth = this.width * 0.27;
    let left = this.width * 0.49;
    if (this.otherDirection) {
      left = this.width - left - footWidth;
    }
    return {
      x: this.x + left,
      y: this.y + this.height - this.offset.bottom - 10,
      width: footWidth,
      height: 10,
    };
  }

  /** Startet den Absprung und setzt Pepes Animationszustand. */
  jump() {
    this.setLoopSound(null);
    this.playSound(this.sounds.jumping);
    this.jumpState = "jumping";
    this.currentImage = 0;
    // Der nächste Physikschritt bewegt Pepe direkt nach oben.
    this.speedY = this.jumpSpeed;
    this.animateJump();
  }

  /** Zieht Lebenspunkte ab und spielt das Treffergeräusch. */
  hit(damage) {
    super.hit(damage);
    this.setLoopSound(null);
    this.playSound(this.sounds.hurt);
  }

  /** Spielt einen Audioclip des Spiels ab. */
  playSound(sound) {
    sound.currentTime = 0;
    // Der Browser kann Ton vor der ersten Eingabe blockieren.
    sound.play().catch(() => {});
  }

  /** Wechselt zwischen Pepes Lauf- und Schlafgeräuschen. */
  setLoopSound(sound) {
    // Die Schleife nur beim Wechsel der Animation starten oder stoppen.
    if (this.activeLoop === sound) {
      return;
    }
    if (this.activeLoop) {
      this.activeLoop.pause();
    }
    this.activeLoop = sound;
    if (sound) {
      this.playSound(sound);
    }
  }
}
