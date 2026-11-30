class DrawableObject {
  x = 50;
  y = 275;

  height = 150;
  width = 100;

  img;
  imageCache = {};
  currentImage = 0;

  // Loads the first sprite for an object.
  loadImage(path) {
    this.img = new Image();
    this.img.src = path;
  }

  // Draws the current sprite at the object's size.
  draw(ctx) {
    ctx.drawImage(this.img, this.x, this.y, this.width, this.height);
  }

  // Loads a list of sprites into the image cache.
  loadImages(arr) {
    arr.forEach((path) => {
      let img = new Image();
      img.src = path;
      this.imageCache[path] = img;
    });
  }
}
