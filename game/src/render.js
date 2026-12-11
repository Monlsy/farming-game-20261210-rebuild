// Willow Creek Farm — every pixel the player sees, drawn on one canvas.
// Warm palette, flat shapes with soft shade: fields that look tended,
// crops that read at a glance, a farmhouse, a coop, a pond and the farmer.
import { CROPS, CROP_ORDER, FARM_COLS, FARM_ROWS, TILE, FARM_X, FARM_Y, SEASONS, SEASON_COLORS, TOOL_NAMES, SHOP, EGG_SELL, GOAL_GOLD } from './config.js';
import { seasonOf, dayInSeason, seasonName, cropStage, cropMature, plotAt, goalProgress, clockLabel } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const W = 1280;
const H = 800;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = true) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700' : '400'} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function skyColor(world) {
  const t = world.minutes;
  if (t < 7 * 60) return '#f7c98a';
  if (t < 18 * 60) return '#a8dcf0';
  if (t < 20 * 60) return '#f2a56b';
  return '#5a6b9e';
}

function drawSky(ctx, world, time) {
  ctx.fillStyle = skyColor(world);
  ctx.fillRect(0, 0, W, H);
  // Sun or moon riding the day arc.
  const frac = (world.minutes - 360) / (22 * 60 - 360);
  const sx = 90 + frac * (W - 180);
  const sy = 120 - Math.sin(frac * Math.PI) * 70;
  if (world.minutes < 19 * 60) {
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,74,0.25)';
    ctx.beginPath(); ctx.arc(sx, sy, 48, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9d2b0';
    ctx.beginPath(); ctx.arc(sx - 8, sy - 4, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * 12 + i * 430) % (W + 260)) - 130;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 36, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,150,200,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 40; i += 1) {
      const rx = (i * 173 + time * 420) % W;
      const ry = (i * 97 + time * 700) % H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
    }
    ctx.stroke();
  }
}

function drawGround(ctx, world) {
  const season = seasonOf(world.day);
  const grass = ['#8fce5a', '#6fbf4a', '#c99a4a', '#b8cfe0'][season];
  ctx.fillStyle = grass;
  ctx.fillRect(0, 130, W, H - 130);
  // Mown stripes on the lawn.
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 8; i += 1) ctx.fillRect(0, 150 + i * 84, W, 42);
  // Dirt path from the house to the field.
  ctx.fillStyle = '#d9b380';
  ctx.beginPath();
  ctx.moveTo(760, 300); ctx.lineTo(760, 640); ctx.lineTo(830, 640); ctx.lineTo(830, 300);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 9; i += 1) ctx.fillRect(772, 320 + i * 36, 46, 5);
}

function drawPond(ctx, time) {
  ctx.fillStyle = '#7cc4e8';
  ctx.beginPath(); ctx.ellipse(1120, 640, 110, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(1120, 640, 30 + i * 26 + Math.sin(time + i) * 4, 12 + i * 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A duck.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(1100 + Math.sin(time * 0.7) * 12, 632, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath(); ctx.arc(1112 + Math.sin(time * 0.7) * 12, 630, 5, 0, Math.PI * 2); ctx.fill();
}

function drawHouse(ctx) {
  // Farmhouse with a red roof, warm windows and a chimney.
  ctx.fillStyle = '#f7e8c8';
  ctx.fillRect(800, 190, 190, 110);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(785, 195); ctx.lineTo(895, 130); ctx.lineTo(1005, 195); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8e6b4a';
  ctx.fillRect(955, 140, 22, 52);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(825, 220, 34, 34);
  ctx.fillRect(930, 220, 34, 34);
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(880, 235, 34, 65);
  ctx.fillStyle = '#e8b4b8';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath(); ctx.arc(830 + i * 30, 308, 10, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, 'Willow Creek Farm', 895, 168, 15, '#5b3a1e', 'center');
}

function drawCoop(ctx, world, time) {
  ctx.fillStyle = '#a9805a';
  ctx.fillRect(800, 380, 170, 90);
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(790, 384); ctx.lineTo(885, 340); ctx.lineTo(980, 384); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(860, 410, 50, 60);
  text(ctx, 'COOP', 885, 360, 14, '#fff', 'center');
  // Chickens pecking in the yard.
  for (let i = 0; i < world.chickens; i += 1) {
    const cx = 1010 + (i % 2) * 44 + Math.sin(time * 2 + i * 2) * 5;
    const cy = 420 + Math.floor(i / 2) * 44;
    const peck = Math.sin(time * 6 + i * 3) > 0.4;
    ctx.fillStyle = '#fff8f0';
    ctx.beginPath(); ctx.ellipse(cx, cy, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 11, cy - (peck ? 2 : 9), 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e83a5a';
    ctx.beginPath(); ctx.arc(cx + 11, cy - (peck ? 9 : 16), 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a541';
    ctx.beginPath(); ctx.moveTo(cx + 18, cy - (peck ? 2 : 9)); ctx.lineTo(cx + 24, cy - (peck ? 1 : 7)); ctx.lineTo(cx + 18, cy - (peck ? 0 : 5)); ctx.closePath(); ctx.fill();
  }
  if (world.chickens === 0) text(ctx, 'No chickens yet — buy one at the shop!', 1085, 420, 13, '#5b3a1e', 'center');
  if (world.eggs > 0) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < Math.min(world.eggs, 6); i += 1) {
      ctx.beginPath(); ctx.ellipse(1010 + i * 18, 478, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, `${world.eggs} egg${world.eggs > 1 ? 's' : ''} to collect`, 1085, 500, 13, '#5b3a1e', 'center');
  }
}

function drawTrees(ctx, time) {
  const spots = [[60, 210], [60, 560], [1220, 180], [700, 690]];
  for (const [x, y] of spots) {
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(x - 6, y, 12, 34);
    ctx.fillStyle = '#4da33d';
    ctx.beginPath(); ctx.arc(x, y - 8, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5cb84a';
    ctx.beginPath(); ctx.arc(x - 14, y - 20, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 14, y - 20, 20, 0, Math.PI * 2); ctx.fill();
    if (seasonOf(1) === 0) { /* apples in spring light */ }
  }
}

function drawCrop(ctx, plot, x, y, time) {
  const crop = CROPS[plot.crop];
  const stage = cropStage(plot);
  const cx = x + TILE / 2;
  const sway = Math.sin(time * 1.6 + x * 0.05 + y * 0.03) * 2;
  if (stage === 0) {
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, y + 46); ctx.lineTo(cx - 6, y + 32); ctx.moveTo(cx, y + 46); ctx.lineTo(cx + 6, y + 32);
    ctx.stroke();
  } else if (stage === 1) {
    ctx.strokeStyle = crop.mid;
    ctx.lineWidth = 4;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath(); ctx.moveTo(cx + dx, y + 48); ctx.lineTo(cx + dx + sway, y + 26); ctx.stroke();
    }
  } else if (stage === 2) {
    ctx.fillStyle = crop.mid;
    ctx.beginPath(); ctx.ellipse(cx, y + 34, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - 10, y + 40, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 10, y + 40, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    // Mature: each crop draws its own harvest.
    if (plot.crop === 'wheat') {
      ctx.strokeStyle = crop.color; ctx.lineWidth = 3;
      for (const dx of [-14, -5, 5, 14]) {
        ctx.beginPath(); ctx.moveTo(cx + dx, y + 50); ctx.lineTo(cx + dx + sway, y + 18); ctx.stroke();
        ctx.fillStyle = crop.color;
        ctx.beginPath(); ctx.ellipse(cx + dx + sway, y + 16, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (plot.crop === 'corn') {
      ctx.strokeStyle = '#4da33d'; ctx.lineWidth = 5;
      for (const dx of [-10, 10]) {
        ctx.beginPath(); ctx.moveTo(cx + dx, y + 52); ctx.lineTo(cx + dx + sway, y + 10); ctx.stroke();
      }
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.ellipse(cx - 8, y + 28, 7, 12, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 8, y + 28, 7, 12, -0.2, 0, Math.PI * 2); ctx.fill();
    } else if (plot.crop === 'pumpkin') {
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.ellipse(cx, y + 40, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a4a2b';
      ctx.fillRect(cx - 2, y + 22, 5, 8);
    } else if (plot.crop === 'carrot') {
      ctx.fillStyle = crop.mid;
      ctx.beginPath(); ctx.ellipse(cx, y + 26, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.moveTo(cx - 7, y + 32); ctx.lineTo(cx + 7, y + 32); ctx.lineTo(cx, y + 50); ctx.closePath(); ctx.fill();
    } else {
      // Strawberry / tomato: berries on the bush.
      ctx.fillStyle = crop.mid;
      ctx.beginPath(); ctx.ellipse(cx, y + 36, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.color;
      for (const [dx, dy] of [[-10, 4], [8, -2], [0, 10], [12, 8]]) {
        ctx.beginPath(); ctx.arc(cx + dx, y + 32 + dy, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Sparkle on ready crops so they read at a glance.
    ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(time * 4 + x)})`;
    ctx.beginPath(); ctx.arc(cx + 16, y + 12, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFarm(ctx, world, state, time) {
  const rows = FARM_ROWS + (world.extraRows ? 2 : 0);
  // Fence around the field.
  ctx.fillStyle = '#a9805a';
  ctx.fillRect(FARM_X - 14, FARM_Y - 12, FARM_COLS * TILE + 28, 8);
  ctx.fillRect(FARM_X - 14, FARM_Y + rows * TILE + 4, FARM_COLS * TILE + 28, 8);
  for (let c = 0; c <= FARM_COLS; c += 1) {
    ctx.fillRect(FARM_X + c * TILE - 3, FARM_Y - 12, 6, rows * TILE + 24);
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < FARM_COLS; c += 1) {
      const plot = plotAt(world, c, r);
      const x = FARM_X + c * TILE;
      const y = FARM_Y + r * TILE;
      ctx.fillStyle = plot.tilled ? '#8a5a33' : '#7fae4e';
      rr(ctx, x + 2, y + 2, TILE - 4, TILE - 4, 6);
      ctx.fill();
      if (plot.tilled) {
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 2;
        for (let i = 1; i <= 3; i += 1) {
          ctx.beginPath(); ctx.moveTo(x + 6, y + i * 15); ctx.lineTo(x + TILE - 6, y + i * 15); ctx.stroke();
        }
      }
      if (plot.watered) {
        ctx.fillStyle = 'rgba(60,120,200,0.25)';
        rr(ctx, x + 2, y + 2, TILE - 4, TILE - 4, 6);
        ctx.fill();
      }
      if (plot.crop) drawCrop(ctx, plot, x, y, time);
      if (state.hoverTile && state.hoverTile.col === c && state.hoverTile.row === r) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        rr(ctx, x + 2, y + 2, TILE - 4, TILE - 4, 6);
        ctx.stroke();
      }
    }
  }
  text(ctx, 'Your field — hoe it, plant it, water it, harvest it', FARM_X + (FARM_COLS * TILE) / 2, FARM_Y - 26, 14, '#fff', 'center');
}

function drawFarmer(ctx, state, time) {
  const p = state.player;
  const bob = state.moving ? Math.abs(Math.sin(time * 10)) * 3 : 0;
  const x = p.x;
  const y = p.y - bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 26, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(x - 10, y + 8, 8, 18);
  ctx.fillRect(x + 2, y + 8, 8, 18);
  // Body: red checked shirt.
  ctx.fillStyle = '#c0392b';
  rr(ctx, x - 13, y - 12, 26, 22, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x - 13, y - 4, 26, 3);
  ctx.fillRect(x - 2, y - 12, 3, 22);
  // Arms + tool.
  const swing = state.swingT > 0 ? Math.sin((state.swingT / 0.25) * Math.PI) * -18 : 0;
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + 10, y - 6); ctx.lineTo(x + 22, y + 6 + swing); ctx.stroke();
  drawToolInHand(ctx, state.tool, x + 22, y + 6 + swing);
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(x, y - 18, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c33a';
  ctx.beginPath(); ctx.ellipse(x, y - 25, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 9, y - 34, 18, 9);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x - 9, y - 27, 18, 3);
  text(ctx, 'You', x, y - 44, 12, '#fff', 'center');
}

function drawToolInHand(ctx, tool, x, y) {
  if (tool === 'hoe') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10, y - 14); ctx.stroke();
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath(); ctx.moveTo(x + 10, y - 14); ctx.lineTo(x + 20, y - 10); ctx.lineTo(x + 16, y - 4); ctx.closePath(); ctx.fill();
  } else if (tool === 'can') {
    ctx.fillStyle = '#5a8fc0';
    rr(ctx, x - 2, y - 12, 16, 14, 4); ctx.fill();
    ctx.strokeStyle = '#5a8fc0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 14, y - 8); ctx.lineTo(x + 24, y - 2); ctx.stroke();
  } else if (tool === 'seeds') {
    ctx.fillStyle = '#f7e8c8';
    rr(ctx, x - 2, y - 12, 16, 14, 3); ctx.fill();
    ctx.fillStyle = '#8fce5a';
    ctx.beginPath(); ctx.arc(x + 6, y - 12, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#a9805a';
    rr(ctx, x - 2, y - 12, 18, 12, 3); ctx.fill();
    ctx.fillStyle = '#e8c33a';
    ctx.beginPath(); ctx.arc(x + 7, y - 6, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHud(ctx, world, state) {
  ctx.fillStyle = 'rgba(43,32,20,0.92)';
  ctx.fillRect(0, 0, W, 64);
  text(ctx, '🌻 Willow Creek Farm', 20, 32, 22, '#ffd94a');
  // Gold.
  ctx.fillStyle = '#3d2f1e';
  rr(ctx, 330, 12, 130, 40, 10); ctx.fill();
  text(ctx, `🪙 ${world.gold}g`, 395, 33, 18, '#ffd94a', 'center');
  // Day / season / weather / clock.
  ctx.fillStyle = '#3d2f1e';
  rr(ctx, 475, 12, 300, 40, 10); ctx.fill();
  const weatherIcon = world.weather === 'rainy' ? '🌧' : world.weather === 'cloudy' ? '☁️' : '☀️';
  text(ctx, `Day ${world.day}/28 · ${seasonName(world.day)} ${dayInSeason(world.day)}/7 ${weatherIcon} ${clockLabel(world)}`, 625, 33, 16, '#fff', 'center');
  // Energy.
  ctx.fillStyle = '#3d2f1e';
  rr(ctx, 790, 12, 150, 40, 10); ctx.fill();
  ctx.fillStyle = '#2c4a1e';
  rr(ctx, 800, 24, 90, 16, 8); ctx.fill();
  ctx.fillStyle = world.energy < 25 ? '#e83a3a' : '#8fce5a';
  rr(ctx, 800, 24, Math.max(0, 90 * world.energy / 100), 16, 8); ctx.fill();
  text(ctx, `⚡${world.energy}`, 920, 33, 15, '#fff', 'center');
  // Goal progress.
  const prog = goalProgress(world);
  ctx.fillStyle = '#3d2f1e';
  rr(ctx, 955, 12, 110, 40, 10); ctx.fill();
  ctx.fillStyle = '#2c4a1e';
  rr(ctx, 963, 24, 94, 16, 8); ctx.fill();
  ctx.fillStyle = '#ffd94a';
  rr(ctx, 963, 24, 94 * prog, 16, 8); ctx.fill();
  text(ctx, `🎯 ${world.earned}/${GOAL_GOLD}`, 1010, 33, 12, '#fff', 'center');
  // Buttons.
  drawHudButton(ctx, 1120, 32, 'Shop [B]', state.screen === 'shop');
  drawHudButton(ctx, 1215, 32, '💤 [N]', false);
}

function drawHudButton(ctx, x, y, label, active) {
  ctx.fillStyle = active ? '#ffd94a' : '#5a8fc0';
  rr(ctx, x - 42, y - 18, 84, 36, 9); ctx.fill();
  text(ctx, label, x, y + 1, 13, active ? '#3d2f1e' : '#fff', 'center');
}

function drawToolbar(ctx, world, state) {
  ctx.fillStyle = 'rgba(43,32,20,0.92)';
  rr(ctx, 16, H - 108, 1248, 92, 14); ctx.fill();
  const tools = ['hoe', 'seeds', 'can', 'harvest'];
  tools.forEach((tool, i) => {
    const x = 40 + i * 92;
    const y = H - 62;
    ctx.fillStyle = state.tool === tool ? '#ffd94a' : '#5a4632';
    rr(ctx, x, y - 26, 80, 52, 9); ctx.fill();
    drawToolInHand(ctx, tool, x + 22, y + 2);
    text(ctx, TOOL_NAMES[tool], x + 40, y + 16, 12, state.tool === tool ? '#3d2f1e' : '#fff', 'center');
    text(ctx, `${i + 1}`, x + 6, y - 18, 11, '#ffd94a');
  });
  // Seed selector.
  text(ctx, 'Seeds [Q]:', 400, H - 62, 13, '#ffd94a');
  CROP_ORDER.forEach((id, i) => {
    const x = 470 + i * 48;
    const y = H - 62;
    const crop = CROPS[id];
    const owned = world.seeds[id] ?? 0;
    const inSeason = crop.seasons.includes(seasonOf(world.day));
    ctx.fillStyle = state.selectedCrop === id ? '#ffd94a' : '#5a4632';
    rr(ctx, x, y - 24, 42, 48, 8); ctx.fill();
    ctx.fillStyle = inSeason ? crop.color : '#777';
    ctx.beginPath(); ctx.arc(x + 21, y - 8, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${owned}`, x + 21, y + 13, 12, state.selectedCrop === id ? '#3d2f1e' : '#fff', 'center');
  });
  // Inventory summary.
  let hx = 800;
  text(ctx, 'Basket:', hx, H - 82, 14, '#ffd94a');
  const parts = CROP_ORDER.filter((id) => (world.harvest[id] ?? 0) > 0)
    .map((id) => `${CROPS[id].name}×${world.harvest[id]}`);
  if (world.eggs > 0) parts.push(`Eggs×${world.eggs}`);
  text(ctx, parts.length ? parts.join('  ') : 'empty — harvest ripe crops!', hx + 70, H - 82, 14, '#fff');
  text(ctx, `Feed×${world.feed} · Chickens×${world.chickens} · Sell all at the shop [B]`, hx, H - 52, 13, '#cfe8b0');
  // Message line.
  if (world.message) text(ctx, world.message, W / 2, H - 128, 16, '#fff', 'center');
}

function drawShop(ctx, world, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 290, 80, 700, 640, 18); ctx.fill();
  text(ctx, '🛒 General Store — Willow Creek', 640, 118, 26, '#5b3a1e', 'center');
  text(ctx, `Your gold: ${world.gold}g`, 640, 150, 18, '#8a5a33', 'center');
  let y = 178;
  // Seeds.
  text(ctx, 'Seeds — click a row to buy 1', 330, y, 18, '#5b3a1e');
  y += 26;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const inSeason = crop.seasons.includes(seasonOf(world.day));
    ctx.fillStyle = inSeason ? '#fff' : '#e8e0d0';
    rr(ctx, 320, y, 640, 32, 8); ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(340, y + 16, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} — ${crop.grow}d · sells ${crop.sell}g`, 360, y + 17, 15, '#3d2f1e');
    text(ctx, inSeason ? `in season · ${crop.seed}g` : 'out of season', 690, y + 17, 14, inSeason ? '#4da33d' : '#a33');
    text(ctx, `owned ×${world.seeds[id] ?? 0}`, 850, y + 17, 13, '#8a5a33');
    y += 36;
  }
  y += 6;
  text(ctx, 'Farm goods & upgrades', 330, y, 18, '#5b3a1e');
  y += 26;
  for (const [id, item] of Object.entries(SHOP)) {
    const owned = (id === 'sprinkler' || id === 'steelCan' || id === 'extraField') && world.upgrades[id];
    ctx.fillStyle = '#fff';
    rr(ctx, 320, y, 640, 36, 8); ctx.fill();
    text(ctx, `${item.name} — ${item.desc}`, 340, y + 18, 14, '#3d2f1e');
    text(ctx, owned ? 'OWNED' : `${item.price}g`, 900, y + 18, 15, owned ? '#4da33d' : '#8a5a33', 'center');
    y += 40;
  }
  const gain = CROP_ORDER.reduce((s, id) => s + (world.harvest[id] ?? 0) * CROPS[id].sell, 0) + world.eggs * EGG_SELL;
  ctx.fillStyle = gain > 0 ? '#4da33d' : '#8a5a33';
  rr(ctx, 420, 664, 440, 38, 10); ctx.fill();
  text(ctx, gain > 0 ? `💰 Sell all harvest + eggs for ${gain}g  [click]` : 'Nothing to sell yet — harvest something first', 640, 684, 16, '#fff', 'center');
  text(ctx, 'Click an item to buy · Esc / B to close', 640, 712, 13, '#8a5a33', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 340, 120, 600, 540, 18); ctx.fill();
  text(ctx, 'How to play', 640, 160, 26, '#5b3a1e', 'center');
  const lines = [
    ['🌱 Hoe', 'till grass into soil (4⚡)'],
    ['🌾 Seeds', 'plant on tilled soil (2⚡) — mind the season!'],
    ['💧 Water', 'water planted crops (3⚡) — rain does it free'],
    ['🧺 Basket', 'harvest ripe crops, then sell at the shop'],
    ['🐔 Chickens', 'buy at the shop, feed them, collect eggs'],
    ['🌙 Sleep [N]', 'crops grow overnight if watered; a new day begins'],
    ['🎯 Goal', `earn ${GOAL_GOLD}g by the end of Day 28 to win`],
    ['', ''],
    ['Move', 'WASD / arrow keys, or click a plot to work it'],
    ['Tools', 'keys 1–4 · Q cycles seeds · B shop · M sound'],
  ];
  let y = 205;
  for (const [a, b] of lines) {
    text(ctx, a, 380, y, 16, '#5b3a1e');
    text(ctx, b, 560, y, 15, '#3d2f1e');
    y += 36;
  }
  text(ctx, 'Esc / H to close', 640, 620, 14, '#8a5a33', 'center');
}

function drawSummary(ctx, world) {
  const s = world.seasonSummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 390, 240, 500, 300, 18); ctx.fill();
  if (s.final) {
    text(ctx, world.won ? '🏆 Harvest Festival!' : '🌾 Season\'s End', 640, 290, 28, '#5b3a1e', 'center');
    text(ctx, world.won
      ? `You earned ${world.earned}g — the ${GOAL_GOLD}g goal is met!`
      : `You earned ${world.earned}g of the ${GOAL_GOLD}g goal.`, 640, 335, 16, '#3d2f1e', 'center');
    text(ctx, `Planted ${world.stats.planted} · harvested ${world.stats.harvested} · sold ${world.stats.sold}`, 640, 370, 15, '#8a5a33', 'center');
    text(ctx, world.won ? 'Willow Creek thrives thanks to you!' : 'The farm survives — try again for a bigger harvest!', 640, 405, 15, '#3d2f1e', 'center');
    text(ctx, 'Press R to play again', 640, 470, 16, '#4da33d', 'center');
  } else {
    text(ctx, `${s.season} ends`, 640, 290, 28, '#5b3a1e', 'center');
    text(ctx, `${s.grown} crops grew overnight · earned so far: ${world.earned}g / ${GOAL_GOLD}g`, 640, 335, 16, '#3d2f1e', 'center');
    text(ctx, `Next up: ${SEASONS[(seasonOf(world.day))] } — check the shop for new seeds!`, 640, 370, 15, '#8a5a33', 'center');
    text(ctx, 'Press Enter to start the new season', 640, 470, 16, '#4da33d', 'center');
  }
}

function drawTitle(ctx, world, time) {
  drawSky(ctx, world, time);
  drawGround(ctx, world);
  drawFarm(ctx, world, { hoverTile: null }, time);
  drawHouse(ctx);
  drawCoop(ctx, world, time);
  drawTrees(ctx, time);
  ctx.fillStyle = 'rgba(43,32,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 290, 150, 700, 420, 20); ctx.fill();
  text(ctx, '🌻', 640, 215, 54, '#000', 'center');
  text(ctx, 'Willow Creek Farm', 640, 280, 46, '#5b3a1e', 'center');
  text(ctx, 'A little farm, four seasons, one big harvest goal.', 640, 325, 18, '#8a5a33', 'center');
  text(ctx, `Hoe, plant, water, harvest — earn ${GOAL_GOLD}g in 28 days.`, 640, 360, 17, '#3d2f1e', 'center');
  text(ctx, 'Chickens, rain, sprinklers and a shop full of seeds.', 640, 392, 16, '#3d2f1e', 'center');
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(77,163,61,${pulse})`;
  rr(ctx, 490, 430, 300, 56, 12); ctx.fill();
  text(ctx, '▶  Press Enter to start', 640, 459, 20, '#fff', 'center');
  text(ctx, 'WASD move · Space use tool · B shop · H help', 640, 520, 14, '#8a5a33', 'center');
  text(ctx, 'Best played with keyboard + mouse · sound on for the full farm', 640, 545, 13, '#8a5a33', 'center');
}

function drawNightTint(ctx, world) {
  if (world.minutes >= 20 * 60) {
    ctx.fillStyle = 'rgba(20,30,80,0.22)';
    ctx.fillRect(0, 0, W, H);
  } else if (world.minutes < 7 * 60) {
    ctx.fillStyle = 'rgba(255,200,120,0.10)';
    ctx.fillRect(0, 0, W, H);
  }
}

/** Draw the whole game for the given state. `state` carries the live bits
 *  the world does not: player position, selected tool, screen and hover. */
export function draw(ctx, world, state, time) {
  ctx.clearRect(0, 0, W, H);
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, world, time);
    return;
  }
  drawSky(ctx, world, time);
  drawGround(ctx, world);
  drawFarm(ctx, world, state, time);
  drawHouse(ctx);
  drawCoop(ctx, world, time);
  drawPond(ctx, time);
  drawTrees(ctx, time);
  drawFarmer(ctx, state, time);
  drawNightTint(ctx, world);
  drawHud(ctx, world, state);
  drawToolbar(ctx, world, state);
  if (state.screen === 'shop') drawShop(ctx, world, state);
  if (state.screen === 'help') drawHelp(ctx);
  if (world.seasonSummary) drawSummary(ctx, world);
  if (state.screen === SCREEN_OVER) drawSummary(ctx, world);
}
