// Willow Creek Farm — the world: farm state and every rule that changes it.
// The renderer only reads this; input only calls these verbs. Nothing here
// touches the DOM, the canvas or the clock: the same state can be stepped
// forward by the screenshot stager and by the live game alike.
import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_GOLD, START_GOLD,
  START_ENERGY, FARM_COLS, FARM_ROWS, SHOP, EGG_SELL, MAX_CHICKENS,
  DAY_START_MIN, DAY_END_MIN, ACTION_MINUTES, TOOL_COST, SEASONS,
} from './config.js';
import { mulberry32 } from './random.js';

export const TILE_EMPTY = 0;
export const TILE_TILLED = 1;

export function seasonOf(day) { return Math.floor((day - 1) / DAYS_PER_SEASON) % 4; }
export function dayInSeason(day) { return ((day - 1) % DAYS_PER_SEASON) + 1; }
export function seasonName(day) { return SEASONS[seasonOf(day)]; }

export function newWorld(seed = 20261210) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let r = 0; r < FARM_ROWS; r += 1) {
    for (let c = 0; c < FARM_COLS; c += 1) {
      plots.push({ col: c, row: r, tilled: false, crop: null, growth: 0, watered: false });
    }
  }
  const world = {
    seed,
    day: 1,
    minutes: DAY_START_MIN,
    gold: START_GOLD,
    energy: START_ENERGY,
    earned: 0, // gold earned across the whole run (the goal tracker)
    plots,
    extraRows: false,
    seeds: { wheat: 3, carrot: 2, strawberry: 0, tomato: 0, corn: 0, pumpkin: 0 },
    harvest: { wheat: 0, carrot: 0, strawberry: 0, tomato: 0, corn: 0, pumpkin: 0 },
    eggs: 0,
    feed: 1,
    chickens: 0,
    chickensFed: 0,
    upgrades: { sprinkler: false, steelCan: false, extraField: false },
    weather: 'sunny',
    weatherByDay: {},
    message: '',
    messageAt: 0,
    stats: { planted: 0, harvested: 0, sold: 0, slept: 0 },
    over: false,
    won: false,
    seasonSummary: null,
  };
  world.weatherByDay[1] = rollWeather(rng);
  world.weather = world.weatherByDay[1];
  return world;
}

function rollWeather(rng) {
  const v = rng();
  if (v < 0.25) return 'rainy';
  if (v < 0.4) return 'cloudy';
  return 'sunny';
}

/** Weather for a future day, drawn from the world's seed — stable across runs. */
export function weatherFor(world, day) {
  if (!world.weatherByDay[day]) {
    const rng = mulberry32(world.seed + day * 7919);
    // Burn the rolls of the days before so each day keeps its own draw.
    for (let d = 1; d < day; d += 1) rollWeather(rng);
    world.weatherByDay[day] = rollWeather(rng);
  }
  return world.weatherByDay[day];
}

export function plotAt(world, col, row) {
  const rows = FARM_ROWS + (world.extraRows ? 2 : 0);
  if (col < 0 || col >= FARM_COLS || row < 0 || row >= rows) return null;
  return world.plots[row * FARM_COLS + col] ?? null;
}

export function cropMature(plot) {
  if (!plot.crop) return false;
  return plot.growth >= CROPS[plot.crop].grow;
}

export function cropStage(plot) {
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  const frac = plot.growth / crop.grow;
  if (frac >= 1) return 3;
  if (frac >= 0.66) return 2;
  if (frac >= 0.33) return 1;
  return 0;
}

export function canPlantCrop(world, cropId) {
  return CROPS[cropId].seasons.includes(seasonOf(world.day));
}

function spendEnergy(world, cost) {
  if (world.energy < cost) return false;
  world.energy -= cost;
  return true;
}

function advanceClock(world) {
  world.minutes += ACTION_MINUTES;
  if (world.minutes >= DAY_END_MIN) world.minutes = DAY_END_MIN;
}

/** Use the current tool on a plot. Returns a short event name for sound/UI. */
export function useTool(world, tool, col, row, selectedCrop) {
  if (world.over) return 'none';
  const plot = plotAt(world, col, row);
  if (!plot) return 'none';
  if (tool === 'hoe') {
    if (plot.tilled || plot.crop) return 'error';
    if (!spendEnergy(world, TOOL_COST.hoe)) return 'tired';
    plot.tilled = true;
    advanceClock(world);
    return 'dig';
  }
  if (tool === 'seeds') {
    if (!plot.tilled || plot.crop) return 'error';
    if (!canPlantCrop(world, selectedCrop)) return 'season';
    if ((world.seeds[selectedCrop] ?? 0) <= 0) return 'noseed';
    if (!spendEnergy(world, TOOL_COST.seeds)) return 'tired';
    world.seeds[selectedCrop] -= 1;
    plot.crop = selectedCrop;
    plot.growth = 0;
    plot.watered = false;
    world.stats.planted += 1;
    advanceClock(world);
    return 'plant';
  }
  if (tool === 'can') {
    if (!plot.tilled || !plot.crop || plot.watered) return 'error';
    if (!spendEnergy(world, TOOL_COST.can)) return 'tired';
    const targets = [plot];
    if (world.upgrades.steelCan) {
      for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const n = plotAt(world, col + dc, row + dr);
        if (n && n.tilled && n.crop && !n.watered) targets.push(n);
      }
    }
    for (const t of targets) t.watered = true;
    advanceClock(world);
    return 'water';
  }
  if (tool === 'harvest') {
    if (!plot.crop || !cropMature(plot)) return 'error';
    if (!spendEnergy(world, TOOL_COST.harvest)) return 'tired';
    const crop = CROPS[plot.crop];
    world.harvest[plot.crop] = (world.harvest[plot.crop] ?? 0) + crop.yield;
    world.stats.harvested += crop.yield;
    plot.crop = null;
    plot.growth = 0;
    plot.watered = false;
    advanceClock(world);
    return 'harvest';
  }
  return 'none';
}

export function buySeeds(world, cropId, count = 1) {
  const crop = CROPS[cropId];
  const cost = crop.seed * count;
  if (world.gold < cost) return false;
  world.gold -= cost;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + count;
  return true;
}

export function buyShop(world, itemId) {
  const item = SHOP[itemId];
  if (!item || world.gold < item.price) return false;
  if (itemId === 'chicken') {
    if (world.chickens >= MAX_CHICKENS) return false;
    world.gold -= item.price;
    world.chickens += 1;
    return true;
  }
  if (itemId === 'feed') {
    world.gold -= item.price;
    world.feed += 1;
    return true;
  }
  if (itemId === 'sprinkler' || itemId === 'steelCan') {
    if (world.upgrades[itemId]) return false;
    world.gold -= item.price;
    world.upgrades[itemId] = true;
    return true;
  }
  if (itemId === 'extraField') {
    if (world.upgrades.extraField) return false;
    world.gold -= item.price;
    world.upgrades.extraField = true;
    world.extraRows = true;
    const startRow = FARM_ROWS;
    for (let r = startRow; r < FARM_ROWS + 2; r += 1) {
      for (let c = 0; c < FARM_COLS; c += 1) {
        world.plots.push({ col: c, row: r, tilled: false, crop: null, growth: 0, watered: false });
      }
    }
    return true;
  }
  return false;
}

/** Sell everything in the harvest basket plus eggs. Returns gold gained. */
export function sellAll(world) {
  let gain = 0;
  for (const id of CROP_ORDER) {
    const n = world.harvest[id] ?? 0;
    if (n > 0) {
      gain += n * CROPS[id].sell;
      world.stats.sold += n;
      world.harvest[id] = 0;
    }
  }
  if (world.eggs > 0) {
    gain += world.eggs * EGG_SELL;
    world.stats.sold += world.eggs;
    world.eggs = 0;
  }
  world.gold += gain;
  world.earned += gain;
  return gain;
}

export function feedChickens(world) {
  if (world.chickens === 0) return 'nochicken';
  if (world.chickensFed >= world.chickens) return 'fed';
  if (world.feed <= 0) return 'nofood';
  if (!spendEnergy(world, 2)) return 'tired';
  world.feed -= 1;
  world.chickensFed += 1;
  advanceClock(world);
  return 'cluck';
}

/** End the day: water from rain/sprinkler, grow watered crops, collect eggs. */
export function sleep(world) {
  if (world.over) return;
  // Rain and the sprinkler water every crop before the night's growth.
  const rainTonight = world.weather === 'rainy';
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    if (rainTonight || world.upgrades.sprinkler) plot.watered = true;
  }
  let grown = 0;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    if (plot.watered) {
      plot.growth += 1;
      grown += 1;
    }
    plot.watered = false;
  }
  // Chickens fed today lay an egg each this morning.
  if (world.chickensFed > 0) {
    world.eggs += world.chickensFed;
    world.chickensFed = 0;
  }
  const seasonEnded = dayInSeason(world.day) === DAYS_PER_SEASON;
  const prevSeason = seasonName(world.day);
  world.day += 1;
  world.minutes = DAY_START_MIN;
  world.energy = START_ENERGY;
  world.stats.slept += 1;
  if (world.day > TOTAL_DAYS) {
    world.over = true;
    world.won = world.earned + world.gold - START_GOLD >= GOAL_GOLD || world.earned >= GOAL_GOLD;
    world.seasonSummary = { season: prevSeason, grown, final: true };
    return;
  }
  world.weather = weatherFor(world, world.day);
  if (world.weather === 'rainy') {
    for (const plot of world.plots) {
      if (plot.crop) plot.watered = true;
    }
  }
  if (seasonEnded) {
    world.seasonSummary = { season: prevSeason, grown, final: false };
  }
}

export function dismissSummary(world) { world.seasonSummary = null; }

export function goalProgress(world) {
  return Math.min(1, world.earned / GOAL_GOLD);
}

export function clockLabel(world) {
  const h = Math.floor(world.minutes / 60);
  const m = world.minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function inventoryCount(world, kind, id) {
  if (kind === 'seeds') return world.seeds[id] ?? 0;
  if (kind === 'harvest') return world.harvest[id] ?? 0;
  return 0;
}
