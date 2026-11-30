class Endboss extends MovableObject {
    height = 350;
    width = 250;
    y = 100;
    IMAGE_GUARD = 'img/4_enemie_boss_chicken/3_attack/G18.png';
    speed = 2;
    activated = false;
    stepsUntilChange = 60;
    guardFrame = 0;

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

    /** Lädt die Bossbilder und legt den Laufbereich fest. */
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

    /** Startet Bewegung und Bildwechsel des Bosses. */
    animate() {
        this.movementInterval = setGameInterval(() => this.updateMovement(), 1000 / 60);
        this.animationInterval = setGameInterval(() => this.updateAnimation(), 200);
    }

    /** Aktiviert den Boss, sobald er ins Bild kommt, und bewegt ihn. */
    updateMovement() {
        if (!this.world || this.world.character.isDead()) return;
        if (this.x + this.world.camera_x < this.world.canvas.width) this.activated = true;
        if (!this.activated || this.isHurt() || this.isDead()) return;
        this.stepsUntilChange--;
        if (this.stepsUntilChange <= 0) this.changePace();
        this.patrol();
    }

    /** Zeigt die Warte-, Lauf- oder Schutzpose des Eierwächters. */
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

    /** Der Boss blockt Treffer, solange die angehobenen Flügel sichtbar sind. */
    isGuarding() {
        return this.img === this.imageCache[this.IMAGE_GUARD];
    }

    /** Wählt ein neues Tempo, eine Richtung und die Dauer bis zum Wechsel. */
    changePace() {
        if (this.energy <= 40) {
            this.changeStompPhasePace();
            return;
        }
        this.speed = 1.5 + Math.random() * 2;
        this.otherDirection = Math.random() < 0.5;
        this.stepsUntilChange = 50 + Math.floor(Math.random() * 60);
    }

    /** Läuft in der Sprungphase schneller und öfter auf Pepe zu. */
    changeStompPhasePace() {
        const pepeCenter = this.world.character.x + this.world.character.width / 2;
        const bossCenter = this.x + this.width / 2;
        this.speed = 2.8 + Math.random() * 1.6;
        this.otherDirection = Math.random() < 0.75 ? pepeCenter > bossCenter : pepeCenter <= bossCenter;
        this.stepsUntilChange = 30 + Math.floor(Math.random() * 40);
    }

    /** Dreht an den Grenzen des Laufbereichs um. */
    patrol() {
        if (this.otherDirection) {
            this.x = Math.min(this.x + this.speed, this.rightEdge);
            if (this.x === this.rightEdge) this.otherDirection = false;
        } else {
            this.x = Math.max(this.x - this.speed, this.leftEdge);
            if (this.x === this.leftEdge) this.otherDirection = true;
        }
    }

    /** Schwächt den Boss und hebt nach einem überlebten Treffer die Flügel. */
    hit() {
        // Der Endboss hat 100 Energie. Eine Chili zieht 20 ab.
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

    /** Verkleinert den Boss und hält seine Füße am Boden. */
    shrink() {
        this.width -= 25;
        this.height -= 35;
        // Der Boss schrumpft zur Mitte hin und bleibt am Boden.
        this.x += 12.5;
        this.y += 35;
    }
}
