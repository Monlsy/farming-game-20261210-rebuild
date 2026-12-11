// Willow Creek Farm — the live game: loop, screens and wiring.
// The world holds the rules, the renderer holds the pixels; this file
// holds the session: what screen is up, where the farmer stands, which
// tool is in hand, and what a key press or a click means right now.
import { CROPS, CROP_ORDER, SHOP, EGG_SELL, TOOL_NAMES } from './config.js';
import { newWorld, useTool, buySeeds, buyShop, sellAll, feedChickens, sleep, dismissSummary, plotAt, cropMature, canPlantCrop, seasonName, dayInSeason } from './world.js';
import { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { createInput, moveVector, tileAtPixel } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sounds = new SoundBank();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') ?? 20261210);

let world;
let state;

function freshState(w, screen) {
  return {
    world: w,
    screen,
    player: { x: 420, y: 620 },
    moving: false,
    swingT: 0,
    tool: 'hoe',
    toolIndex: 0,
    selectedCrop: 'wheat',
    hoverTile: null,
  };
}

if (shotName) {
  // Screenshot mode: stage a real scene and paint it once, synchronously.
  const staged = stageShot(shotName);
  world = staged.world;
  state = freshState(world, staged.screen);
  state.player = staged.player;
  state.tool = staged.tool;
  state.selectedCrop = staged.selectedCrop;
  resizeCanvas();
  draw(ctx, world, state, 1.2);
} else {
  world = newWorld(seedParam);
  state = freshState(world, SCREEN_TITLE);
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  requestAnimationFrame(loop);
}

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = 1280 * dpr;
  canvas.height = 800 * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const input = createInput(canvas);
input.onKey = onKey;
let lastTime = 0;

function say(msg) {
  world.message = msg;
  world.messageAt = performance.now();
  if (statusEl) statusEl.textContent = msg;
}

function playEvent(event) {
  if (event === 'dig') sounds.dig();
  else if (event === 'plant') sounds.plant();
  else if (event === 'water') sounds.water();
  else if (event === 'harvest') sounds.harvest();
  else if (event === 'cluck') sounds.cluck();
  else if (event === 'error' || event === 'tired' || event === 'noseed' || event === 'season') sounds.error();
}

const EVENT_TEXT = {
  dig: 'Tilled the soil.',
  plant: 'Seed planted.',
  water: 'Watered the crop.',
  harvest: 'Harvested! Sell it at the shop.',
  error: 'That will not work here.',
  tired: 'Too tired — sleep to restore energy.',
  noseed: 'Out of that seed — buy more at the shop [B].',
  season: 'That crop is out of season now.',
  nochicken: 'No chickens yet — buy one at the shop.',
  fed: 'All chickens are fed already.',
  nofood: 'Out of feed — buy some at the shop.',
  cluck: 'Chicken fed — an egg tomorrow!',
};

function actOnTile(col, row) {
  const event = useTool(world, state.tool, col, row, state.selectedCrop);
  state.swingT = 0.25;
  playEvent(event);
  if (event === 'harvest') {
    const plot = plotAt(world, col, row);
    void plot;
  }
  if (EVENT_TEXT[event]) say(EVENT_TEXT[event]);
  if (event === 'harvest') sounds.coin();
}

function cycleSeed() {
  const idx = CROP_ORDER.indexOf(state.selectedCrop);
  state.selectedCrop = CROP_ORDER[(idx + 1) % CROP_ORDER.length];
  say(`${CROPS[state.selectedCrop].name} seeds selected.`);
}

function doSleep() {
  if (world.over) return;
  sounds.sleep();
  sleep(world);
  if (world.over) {
    state.screen = SCREEN_OVER;
    say(world.won ? 'Harvest Festival! You hit the goal!' : 'The 28 days are over.');
    return;
  }
  if (world.weather === 'rainy') say(`Day ${world.day} — rain waters your crops today.`);
  else say(`Day ${world.day} — ${seasonName(world.day)} ${dayInSeason(world.day)}/7. The farm wakes up.`);
  if (world.seasonSummary && !world.seasonSummary.final) sounds.rooster();
}

function restart() {
  world = newWorld(seedParam);
  state = freshState(world, SCREEN_PLAY);
  say('A fresh farm, a fresh season. Good luck!');
}

function onKey(code) {
  sounds.ensure();
  if (code === 'KeyM') {
    sounds.setMuted(!sounds.muted);
    say(sounds.muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (state.screen === SCREEN_TITLE) {
    if (code === 'Enter' || code === 'Space') {
      state.screen = SCREEN_PLAY;
      sounds.startMusic();
      say('Welcome to Willow Creek! Hoe a plot, plant a seed, water it.');
    }
    return;
  }
  if (state.screen === SCREEN_OVER) {
    if (code === 'KeyR') restart();
    return;
  }
  if (world.seasonSummary) {
    if (code === 'Enter' || code === 'Escape' || code === 'Space') dismissSummary(world);
    return;
  }
  if (code === 'Escape') {
    if (state.screen === 'shop' || state.screen === 'help') state.screen = SCREEN_PLAY;
    return;
  }
  if (state.screen === 'shop') {
    if (code === 'KeyB') state.screen = SCREEN_PLAY;
    return;
  }
  if (state.screen === 'help') {
    if (code === 'KeyH') state.screen = SCREEN_PLAY;
    return;
  }
  if (code === 'Space') {
    const tile = nearestTile();
    if (tile) actOnTile(tile.col, tile.row);
    return;
  }
  if (code === 'KeyB') { state.screen = 'shop'; return; }
  if (code === 'KeyH') { state.screen = 'help'; return; }
  if (code === 'KeyN') { doSleep(); return; }
  if (code === 'KeyQ') { cycleSeed(); return; }
  if (code === 'KeyF') {
    const event = feedChickens(world);
    playEvent(event);
    if (EVENT_TEXT[event]) say(EVENT_TEXT[event]);
    return;
  }
  const toolKeys = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];
  const toolIndex = toolKeys.indexOf(code);
  if (toolIndex >= 0) {
    state.toolIndex = toolIndex;
    state.tool = ['hoe', 'seeds', 'can', 'harvest'][toolIndex];
    say(`${TOOL_NAMES[state.tool]} in hand.`);
  }
}

/** The plot the farmer stands nearest to, for the Space key. */
function nearestTile() {
  const col = Math.round((state.player.x - 96 - 32) / 64);
  const row = Math.round((state.player.y - 150 - 32) / 64);
  if (col < 0 || col >= 10 || row < 0 || row >= 12) return null;
  return { col, row };
}

function handleClick(pos) {
  sounds.ensure();
  if (state.screen === SCREEN_TITLE) {
    state.screen = SCREEN_PLAY;
    sounds.startMusic();
    return;
  }
  if (state.screen === SCREEN_OVER) return;
  if (world.seasonSummary) { dismissSummary(world); return; }
  // HUD buttons.
  if (pos.y < 64) {
    if (pos.x > 1078 && pos.x < 1162) { state.screen = state.screen === 'shop' ? SCREEN_PLAY : 'shop'; return; }
    if (pos.x > 1173 && pos.x < 1257) { doSleep(); return; }
  }
  if (state.screen === 'shop') { handleShopClick(pos); return; }
  if (state.screen === 'help') { state.screen = SCREEN_PLAY; return; }
  // Toolbar: tools and seeds.
  if (pos.y > 800 - 108 && pos.y < 800 - 16 && pos.x > 16 && pos.x < 1264) {
    const tools = ['hoe', 'seeds', 'can', 'harvest'];
    for (let i = 0; i < 4; i += 1) {
      if (pos.x >= 40 + i * 92 && pos.x <= 120 + i * 92) {
        state.tool = tools[i];
        state.toolIndex = i;
        say(`${TOOL_NAMES[state.tool]} in hand.`);
        return;
      }
    }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (pos.x >= 470 + i * 48 && pos.x <= 512 + i * 48) {
        state.selectedCrop = CROP_ORDER[i];
        say(`${CROPS[state.selectedCrop].name} seeds selected.`);
        return;
      }
    }
    return;
  }
  // A plot click works the tile with the current tool.
  const tile = tileAtPixel(pos.x, pos.y);
  if (tile) actOnTile(tile.col, tile.row);
}

function handleShopClick(pos) {
  // Seed rows: y 204.., one row of 32px per crop, step 36.
  let y = 204;
  for (const id of CROP_ORDER) {
    if (pos.y >= y && pos.y < y + 32 && pos.x >= 320 && pos.x <= 960) {
      if (buySeeds(world, id, 1)) { sounds.coin(); say(`Bought 1 ${CROPS[id].name} seed.`); }
      else { sounds.error(); say('Not enough gold for that seed.'); }
      return;
    }
    y += 36;
  }
  // Farm goods rows start at 452, one row of 36px, step 40.
  y = 452;
  for (const [id, item] of Object.entries(SHOP)) {
    if (pos.y >= y && pos.y < y + 36 && pos.x >= 320 && pos.x <= 960) {
      if (buyShop(world, id)) { sounds.coin(); say(`Bought ${item.name}!`); }
      else { sounds.error(); say('Cannot buy that right now.'); }
      return;
    }
    y += 40;
  }
  // Sell-all button.
  if (pos.y >= 664 && pos.y <= 702 && pos.x >= 420 && pos.x <= 860) {
    const gain = sellAll(world);
    if (gain > 0) { sounds.coin(); say(`Sold everything for ${gain}g!`); }
    else { sounds.error(); say('Nothing to sell yet.'); }
  }
}

function clampPlayer() {
  state.player.x = Math.max(40, Math.min(1240, state.player.x));
  state.player.y = Math.max(150, Math.min(680, state.player.y));
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
  lastTime = now;
  const time = now / 1000;
  if (state.screen !== SCREEN_TITLE && !world.over) {
    const { dx, dy } = moveVector(input);
    state.moving = dx !== 0 || dy !== 0;
    if (state.moving) {
      state.player.x += dx * 230 * dt;
      state.player.y += dy * 230 * dt;
      clampPlayer();
    }
    if (state.swingT > 0) state.swingT -= dt;
    if (input.click) {
      const click = input.click;
      input.click = null;
      handleClick(click);
    }
    state.hoverTile = input.hoverTile;
    if (world.message && now - world.messageAt > 5000) world.message = '';
  }
  draw(ctx, world, state, time);
  requestAnimationFrame(loop);
}
