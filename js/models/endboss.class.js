// The final opponent, with a chili phase and a faster stomp phase.
class Endboss extends MovableObject {
    height = 350;
    width = 250;
    y = 100;
    IMAGE_GUARD = 'img/4_enemie_boss_chicken/3_attack/G18.png'; // Path to the raised-wing sprite used while blocking hits.
    speed = 2;
    activated = false;
    stepsUntilChange = 60; // Movement updates remaining before the next change of speed and direction.
    guardFrame = 0; // Position in the 14-step animation cycle. Steps 8 through 13 show the guard.

    IMAGES_WALKING = [
        'img/4_enemie_boss_chicken/1_walk/G1.png',
        'img/4_enemie_boss_chicken/1_walk/G2.png',
        'img/4_enemie_boss_chicken/1_walk/G3.png',
        'img/4_enemie_boss_chicken/1_walk/G4.png',
    ];

    IMAGES_ALERT = [
        'img/4_enemie_boss_chicken/2_alert/G5.png',
        'img/4_enemie_boss_chicken/2_alert/G6.png',
        'img/4_enemie_boss_chicken/2_alert/G7.png',
        'img/4_enemie_boss_chicken/2_alert/G8.png',
        'img/4_enemie_boss_chicken/2_alert/G9.png',
        'img/4_enemie_boss_chicken/2_alert/G10.png',
        'img/4_enemie_boss_chicken/2_alert/G11.png',
        'img/4_enemie_boss_chicken/2_alert/G12.png',
    ];

    // Loads the boss sprites and sets a patrol area extending 500 pixels to the left.
    constructor(x) {
        super();
        this.loadImage(this.IMAGES_ALERT[0]);
        this.loadImages(this.IMAGES_WALKING);
        this.loadImages(this.IMAGES_ALERT);
        this.loadImages([this.IMAGE_GUARD]);

        this.x = x;
        this.leftEdge = x - 500;
        this.rightEdge = x;
        this.animate();
    };

    // Starts separate timers for movement and sprite changes. The sprite updates every 200 ms.
    animate() {
        this.movementInterval = setGameInterval(() => this.updateMovement(), 1000 / 60);
        this.animationInterval = setGameInterval(() => this.updateAnimation(), 200);
    }

    // Activates the boss when he enters the visible play area and updates his movement.
    updateMovement() {
        if (!this.world || this.world.character.isDead()) return;
        if (this.x + this.world.camera_x < this.world.canvas.width) this.activated = true;
        if (!this.activated || this.isHurt() || this.isDead()) return;
        this.stepsUntilChange--;
        if (this.stepsUntilChange <= 0) this.changePace();
        this.patrol();
    }

    // Plays the alert or walking animation, or shows the raised-wing guard sprite.
    updateAnimation() {
        if (this.isDead() || this.isHurt()) return;
        if (!this.activated) {
            this.playAnimation(this.IMAGES_ALERT);
            return;
        }
        this.guardFrame = (this.guardFrame + 1) % 14;
        if (this.guardFrame >= 8) {
            this.img = this.imageCache[this.IMAGE_GUARD];
        } else {
            this.playAnimation(this.IMAGES_WALKING);
        }
    }

    // Checks the displayed sprite so the protection matches the visible pose.
    isGuarding() {
        return this.img === this.imageCache[this.IMAGE_GUARD];
    }

    // Chooses a new speed, direction, and duration based on the boss's remaining energy.
    changePace() {
        if (this.energy <= 40) {
            this.changeStompPhasePace();
            return;
        }
        this.speed = 1.5 + Math.random() * 2;
        this.otherDirection = Math.random() < 0.5;
        this.stepsUntilChange = 50 + Math.floor(Math.random() * 60);
    }

    // In the stomp phase, increases speed and uses both sprite centers to steer toward Pepe 75% of the time.
    changeStompPhasePace() {
        const pepeCenter = this.world.character.x + this.world.character.width / 2;
        const bossCenter = this.x + this.width / 2;
        this.speed = 2.8 + Math.random() * 1.6;
        this.otherDirection = Math.random() < 0.75 ? pepeCenter > bossCenter : pepeCenter <= bossCenter;
        this.stepsUntilChange = 30 + Math.floor(Math.random() * 40);
    }

    // Moves the boss within the patrol area and reverses direction at either edge.
    patrol() {
        if (this.otherDirection) {
            this.x = Math.min(this.x + this.speed, this.rightEdge);
            if (this.x === this.rightEdge) this.otherDirection = false;
        } else {
            this.x = Math.max(this.x - this.speed, this.leftEdge);
            if (this.x === this.leftEdge) this.otherDirection = true;
        }
    }

    // Applies 20 damage, shrinks the boss, and raises his wings immediately if he survives.
    hit() {
        // At 40 energy, the next movement update after the guard starts the faster phase.
        super.hit(20);
        this.shrink();
        if (this.energy === 40) this.stepsUntilChange = 0;
        if (this.isDead()) {
            clearInterval(this.movementInterval);
            clearInterval(this.animationInterval);
        } else {
            this.guardFrame = 0;
            this.img = this.imageCache[this.IMAGE_GUARD];
        }
    }

    // Shrinks the sprite around its horizontal center and keeps its feet at ground level.
    shrink() {
        this.width -= 25;
        this.height -= 35;
        this.x += 12.5;
        this.y += 35;
    }
}
