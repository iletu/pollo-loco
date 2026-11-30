class SmallChicken extends Chicken {
    width = 45;
    height = 45;
    y = 380;
    // Creates a chick with its own speed and patrol range.
    constructor(x, patrolDistance, speed) {
        super(x, 'chicken_small', 120);
        this.leftEdge = x - patrolDistance;
        this.rightEdge = x + patrolDistance;
        this.baseSpeed = speed * 1.6;
        this.speed = this.baseSpeed;
        this.stepsUntilChange = 20 + Math.floor(Math.random() * 40);
    }

    // Starts the chick's movement timer.
    startMoving() {
        return setGameInterval(() => this.updateMovement(), 1000 / 60);
    }

    // Occasionally changes the chick's pace and moves it.
    updateMovement() {
        this.stepsUntilChange--;
        if (this.stepsUntilChange <= 0) {
            this.speed = this.baseSpeed * (0.8 + Math.random() * 0.6);
            this.otherDirection = Math.random() < 0.5;
            this.stepsUntilChange = 25 + Math.floor(Math.random() * 45);
        }
        this.patrol();
    }

    // Reverses direction at either patrol boundary.
    patrol() {
        if (this.otherDirection) {
            this.x = Math.min(this.x + this.speed, this.rightEdge);
            if (this.x === this.rightEdge) this.otherDirection = false;
        } else {
            this.x = Math.max(this.x - this.speed, this.leftEdge);
            if (this.x === this.leftEdge) this.otherDirection = true;
        }
    }
}
