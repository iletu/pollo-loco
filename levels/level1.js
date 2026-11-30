/** Erstellt das erste Level aus Gegnern, Wolken und Landschaft. */
function createLevel1() {
    const levelEndX = 5080;
    return new Level(createLevelEnemies(levelEndX), [new Cloud()], createBackground(), levelEndX);
}

/** Reiht die vier Hintergrundebenen pro Abschnitt aneinander. */
function createBackground() {
    const path = 'img/5_background/layers';
    const backgroundObjects = [];
    for (let i = -2; i <= 7; i++) {
        const x = i * 720;
        const imageNumber = i % 2 === 0 ? 1 : 2;

        const layers = ["air.png", `3_third_layer/${imageNumber}.png`,
            `2_second_layer/${imageNumber}.png`, `1_first_layer/${imageNumber}.png`];
        backgroundObjects.push(...layers.map((layer) => new BackgroundObject(`${path}/${layer}`, x)));
    }

    return backgroundObjects;
}

/** Erstellt die Gegner des ersten Levels. */
function createLevelEnemies(levelEndX) {
    return [
        new Chicken(), new Chicken(), new Chicken(),
        ...[1530, 2390, 3380, 4480].map((x) => new Chicken(x)),
        new SmallChicken(1150, 120, 1.5),
        new SmallChicken(1900, 100, 2.1),
        new SmallChicken(2550, 150, 1.7),
        new SmallChicken(3120, 85, 2.3),
        new SmallChicken(4050, 130, 1.8),
        new SmallChicken(4680, 95, 2.2),
        new Endboss(levelEndX + 350)
    ];
}

/** Erstellt die goldenen Eier an ihren festen Positionen. */
function createGoldenEggs() {
    const positions = [
        [250, 270], [285, 205], [320, 270], [700, 205], [850, 270],
        [1580, 245], [1615, 175], [1650, 245], [2050, 270], [2430, 190],
        [2670, 245], [2740, 195], [3160, 250], [3450, 270], [3890, 210],
        [4200, 225], [4235, 165], [4270, 225], [4620, 245], [5080, 270],
    ];
    return positions.map(([x, y]) => new GoldenEgg(x, y));
}

/** Erstellt die Chilis an ihren festen Positionen. */
function createChilis() {
    const positions = [
        [220, 335], [480, 265], [625, 200], [1100, 335], [1350, 245],
        [1930, 220], [2290, 335], [2790, 335], [3230, 265], [3880, 190],
        [4400, 220], [4780, 335],
    ];
    return positions.map(([x, y]) => new Chili(x, y));
}
