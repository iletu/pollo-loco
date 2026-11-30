class Character extends MovableObject {
  height = 280;
  width = 150;
  maxEnergy = 75;
  energy = this.maxEnergy;
  offset = { top: 105, right: 44, bottom: 15, left: 22 }; // Pixels trimmed from each edge of the body collision rectangle.
  hurtDuration = 1000;
  y = 50;
  speed = 8;
  jumpSpeed = 30;
  jumpState = "idle"; // Current jump phase: idle, jumping, or landing.
  jumpFrame = 0; // Index of the next landing sprite.
  eggCollectExtra = 4; // Additional collection range in front of Pepe, in pixels.

  lastAction = gameTime(); // Game time of the last action, used to start the sleep animation.
  lastRestAnimation = 0; // Game time when the most recent idle or sleep frame was shown.

  IMAGES_WALKING = [
    "img/2_character_pepe/2_walk/W-21.png",
    "img/2_character_pepe/2_walk/W-22.png",
    "img/2_character_pepe/2_walk/W-23.png",
    "img/2_character_pepe/2_walk/W-24.png",
    "img/2_character_pepe/2_walk/W-25.png",
    "img/2_character_pepe/2_walk/W-26.png",
  ];

  // J-31 to J-33 show takeoff, J-34 to J-36 show flight, and J-37 to J-39 show landing.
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

  // Loads Pepe's sprites and starts physics and animation.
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

  // Sets the volume and looping options for Pepe's sounds.
  configureSounds() {
    this.sounds.running.loop = true;
    this.sounds.running.volume = 0.09;
    this.sounds.jumping.volume = 0.13;
    this.sounds.hurt.volume = 0.10;
    this.sounds.snoring.loop = true;
    this.sounds.snoring.volume = 0.10;
  }

  // Schedules separate updates for movement and animation.
  animate() {
    setGameInterval(() => this.updateMovement(), 1000 / 60);
    setGameInterval(() => this.updateAnimation(), 50);
  }

  // Processes the controls and updates the camera.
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

  // Moves Pepe horizontally within the level boundaries.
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

  // Chooses the sprite for a hit, a jump, or a ground animation.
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

  // Chooses a jump sprite based on vertical speed.
  animateJump() {
    // Vertical speed is positive when rising and negative when falling.
    const halfJumpSpeed = this.jumpSpeed / 2;
    if (this.speedY > halfJumpSpeed) {
      this.img = this.imageCache[this.IMAGES_JUMPING[3]]; // J-34: rising
    } else if (this.speedY <= -halfJumpSpeed) {
      this.img = this.imageCache[this.IMAGES_JUMPING[5]]; // J-36: falling
    } else {
      this.img = this.imageCache[this.IMAGES_JUMPING[4]]; // J-35: near the top of the jump
    }
  }

  // Plays Pepe's landing, walking, or resting animation on the ground.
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

  // Shows landing sprites J-37 through J-39 after Pepe touches the ground.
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

  // Plays idle while Pepe stands still and switches to sleep after 15 seconds.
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

  // Advances a rest animation when its frame duration has elapsed.
  playRestFrame(images, frameTime) {
    const isSameAnimation = images.some((path) => this.img === this.imageCache[path]);
    if (isSameAnimation && gameTime() - this.lastRestAnimation < frameTime) return;
    this.playAnimation(images);
    this.lastRestAnimation = gameTime();
  }

  // Keeps the camera within the level boundaries.
  updateCamera() {
    const { canvas, level } = this.world;
    const followX = canvas.width * 0.35 - this.width / 2;
    const cameraEndX = Math.min(0, canvas.width - level.backgroundEndX);
    const pan = this.getCameraPan(followX, cameraEndX);
    this.world.camera_x = Math.max(cameraEndX, Math.min(0, followX - this.x - pan));
  }

  // Pans the camera to the right edge over the last 600 pixels.
  getCameraPan(followX, cameraEndX) {
    const panDistance = 600;
    const levelEnd = this.world.level.level_end_x;
    const panStart = levelEnd - panDistance;
    const progress = Math.max(0, (this.x - panStart) / panDistance);
    const distance = Math.max(0, followX - levelEnd - cameraEndX);
    return distance * progress;
  }

  // Calculates the collection area for Pepe's facing direction.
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

  // Checks whether an item's center is inside Pepe's collection area.
  canCollect(item, extraFront = 0) {
    const area = this.getCollectArea(this.otherDirection, extraFront);
    const itemCenterX = item.x + item.width / 2;
    const itemCenterY = item.y + item.height / 2;

    // The center of the item must be inside the collection area.
    return itemCenterX >= area.x && itemCenterX <= area.x + area.width &&
      itemCenterY >= area.y && itemCenterY <= area.y + area.height;
  }

  // Calculates Pepe's collision rectangle for his facing direction.
  getHitbox(mirrored = false) {
    const left = mirrored ? this.offset.right : this.offset.left;
    return {
      x: this.x + left,
      y: this.y + this.offset.top,
      width: this.width - this.offset.left - this.offset.right,
      height: this.height - this.offset.top - this.offset.bottom,
    };
  }

  // Calculates the area around Pepe's shoes for stomping enemies.
  getFootHitbox() {
    // The narrow area covers Pepe's shoes in the falling pose.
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

  // Starts the jump and updates Pepe's animation state.
  jump() {
    this.setLoopSound(null);
    this.playSound(this.sounds.jumping);
    this.jumpState = "jumping";
    this.currentImage = 0;
    // The next physics update moves Pepe upward.
    this.speedY = this.jumpSpeed;
    this.animateJump();
  }

  // Reduces Pepe's health and plays the hit sound.
  hit(damage) {
    super.hit(damage);
    this.setLoopSound(null);
    this.playSound(this.sounds.hurt);
  }

  // Plays a game audio clip.
  playSound(sound) {
    sound.currentTime = 0;
    // The browser can block audio before the first user interaction.
    sound.play().catch(() => {});
  }

  // Switches between Pepe's looping walking and sleeping sounds.
  setLoopSound(sound) {
    // Switch the audio loop only when the animation changes.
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
