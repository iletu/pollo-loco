class Cloud extends MovableObject {
    y = 20;
    height = 250;
    width = 400;

    // Loads a cloud sprite for the background.
    constructor() {
        super().loadImage('img/5_background/layers/4_clouds/1.png')

        this.x = Math.random() * 500;
        this.animate();
    }


    // Moves the cloud to the left.
    animate() {
        this.moveLeft();
    }


}


