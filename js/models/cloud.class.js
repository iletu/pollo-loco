class Cloud extends MovableObject {
    y = 20;
    height = 250;
    width = 400;

    /** Lädt eine Wolke für den Hintergrund. */
    constructor() {
        super().loadImage('img/5_background/layers/4_clouds/1.png')

        this.x = Math.random() * 500;
        this.animate();
    }


    /** Lässt die Wolke nach links ziehen. */
    animate() {
        this.moveLeft();
    }


}


