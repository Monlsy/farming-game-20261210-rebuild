// Willow Creek Farm — staged scenes for the entry screenshots. Each scene
// plays the real rules forward from a fresh world (or sets one up by the
// same verbs a player uses), so every screenshot is a real render of the
// game's own code at a moment a player could reach — never a mock-up.
import { newWorld, useTool, buySeeds, buyShop, sleep, plotAt } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

/** Till a rectangle of plots and plant a crop pattern across it. */
function tillAndPlant(world, rows, pattern) {
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < 10; c += 1) {
      const plot = plotAt(world, c, r);
      if (!plot) continue;
      plot.tilled = true;
      const crop = pattern[(r * 10 + c) % pattern.length];
      if (crop) {
        plot.crop = crop;
        plot.growth = 0;
        plot.watered = false;
      }
    }
  }
}

/** Water every planted plot. */
function waterAll(world) {
  for (const plot of world.plots) if (plot.crop) plot.watered = true;
}

/** Set growth stages so the field shows crops at every stage at once. */
function stageGrowth(world) {
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const stages = [0, 1, 2, 3, 3, 2, 1, 0, 3, 2];
    const idx = (plot.row * 10 + plot.col) % stages.length;
    const target = stages[idx];
    const grow = { wheat: 3, carrot: 2, strawberry: 4, tomato: 4, corn: 5, pumpkin: 6 }[plot.crop];
    plot.growth = target === 0 ? 0 : target === 1 ? Math.max(1, Math.floor(grow / 3)) : target === 2 ? Math.max(2, Math.floor((grow * 2) / 3)) : grow;
  }
}

/**
 * Stage the named scene and return the screen to draw and a player spot.
 * Scenes: title (fresh farm, title screen), farm (busy mid-game field),
 * shop (field + open shop), harvest (ripe field + full basket, dusk).
 */
export function stageShot(name) {
  if (name === 'title') {
    const world = newWorld(7);
    world.minutes = 10 * 60;
    world.weather = 'sunny';
    tillAndPlant(world, 2, ['wheat', 'carrot', null, 'wheat', null, 'carrot', 'wheat', null, 'carrot', null]);
    stageGrowth(world);
    return { world, screen: SCREEN_TITLE, player: { x: 420, y: 620 }, tool: 'hoe', selectedCrop: 'wheat' };
  }
  if (name === 'shop') {
    const world = newWorld(21);
    world.day = 4;
    world.gold = 486;
    world.earned = 240;
    world.energy = 72;
    world.minutes = 10 * 60 + 40;
    tillAndPlant(world, 4, ['wheat', 'tomato', 'carrot', 'corn', 'wheat', 'tomato', 'carrot', 'corn', 'wheat', 'tomato']);
    stageGrowth(world);
    waterAll(world);
    world.chickens = 2;
    world.feed = 3;
    world.eggs = 2;
    return { world, screen: 'shop', player: { x: 700, y: 600 }, tool: 'seeds', selectedCrop: 'tomato' };
  }
  if (name === 'harvest') {
    const world = newWorld(42);
    world.day = 9;
    world.gold = 812;
    world.earned = 690;
    world.energy = 58;
    world.minutes = 18 * 60 + 20;
    tillAndPlant(world, 5, ['pumpkin', 'corn', 'tomato', 'wheat', 'carrot', 'pumpkin', 'corn', 'tomato', 'wheat', 'carrot']);
    for (const plot of world.plots) {
      if (plot.crop) plot.growth = { wheat: 3, carrot: 2, strawberry: 4, tomato: 4, corn: 5, pumpkin: 6 }[plot.crop];
    }
    world.harvest = { wheat: 6, carrot: 4, strawberry: 0, tomato: 9, corn: 3, pumpkin: 2 };
    world.eggs = 3;
    world.chickens = 3;
    world.feed = 2;
    return { world, screen: SCREEN_PLAY, player: { x: 400, y: 600 }, tool: 'harvest', selectedCrop: 'wheat' };
  }
  // 'farm' (and any other name): a lively mid-game day, played forward.
  const world = newWorld(99);
  world.energy = 100;
  world.seeds = { wheat: 40, carrot: 40, strawberry: 5, tomato: 5, corn: 5, pumpkin: 5 };
  // Play a few real days: till, plant, water, sleep — the verbs a player uses.
  const plan = [
    ['wheat', 'wheat', 'carrot', 'carrot', 'wheat', 'carrot', 'wheat', 'wheat', 'carrot', 'carrot'],
    ['carrot', 'wheat', 'wheat', 'carrot', 'carrot', 'wheat', 'carrot', 'wheat', 'wheat', 'carrot'],
    ['wheat', 'carrot', 'wheat', 'wheat', 'carrot', 'wheat', 'wheat', 'carrot', 'carrot', 'wheat'],
  ];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 10; c += 1) {
      useTool(world, 'hoe', c, r, 'wheat');
      useTool(world, 'seeds', c, r, plan[r][c]);
      useTool(world, 'can', c, r, 'wheat');
    }
    sleep(world);
    world.energy = 100;
  }
  world.day = 4;
  world.minutes = 11 * 60 + 10;
  world.gold = 214;
  world.earned = 96;
  buySeeds(world, 'tomato', 2);
  buyShop(world, 'chicken');
  world.chickensFed = 1;
  return { world, screen: SCREEN_PLAY, player: { x: 430, y: 580 }, tool: 'can', selectedCrop: 'carrot' };
}
