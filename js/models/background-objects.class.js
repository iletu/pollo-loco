class BackgroundObject extends MovableObject {

    width = 720;
    height = 480;

    // Loads a background layer and positions it in the level.
    constructor(imagePath, x) {
        super().loadImage(imagePath);
        this.x = x;
        this.y = 480 - this.height;
    }
}