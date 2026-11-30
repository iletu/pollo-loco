class DrawableObject {
  x = 50;
  y = 275;

  height = 150;
  width = 100;

  img;
  imageCache = {};
  currentImage = 0;

  // loadImage (img/test.png);
  /** Lädt das erste Bild eines Objekts. */
  loadImage(path) {
    this.img = new Image(); // this.img = document.getElementById('img') <img id="image" src>
    this.img.src = path;
  }

  /** Zeichnet das aktuelle Bild in der Objektgröße. */
  draw(ctx) {
    ctx.drawImage(this.img, this.x, this.y, this.width, this.height);
  }

  /** Zeichnet bei aktivierter Testanzeige den Objektrahmen. */
  drawFrame(ctx) {
  }

  /** Lädt eine Bildfolge in den Bildspeicher. */
  loadImages(arr) {
    arr.forEach((path) => {
      let img = new Image();
      img.src = path;
      this.imageCache[path] = img;
    });
  }
}
