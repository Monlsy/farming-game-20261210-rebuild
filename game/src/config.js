// Willow Creek Farm — configuration: crops, seasons, shop, balance.
// Every number the game runs on lives here, so tuning never touches logic.
export const TILE = 64;
export const FARM_COLS = 10;
export const FARM_ROWS = 6;
export const FARM_X = 96;
export const FARM_Y = 150;

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_GOLD = 1500;
export const START_GOLD = 120;
export const START_ENERGY = 100;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#5fb84a', '#d98a3d', '#9fc3e8'];
export const WEATHERS = ['sunny', 'rainy', 'cloudy'];

// Crop: grow = days to mature, seed = buy price, sell = harvest price,
// seasons it can be planted in, yield = units per harvest.
export const CROPS = {
  wheat:      { name: 'Wheat',      grow: 3, seed: 10, sell: 22, yield: 2, seasons: [0, 1, 2], color: '#e8c33a', sprout: '#8fce5a', mid: '#a8c84a' },
  carrot:     { name: 'Carrot',     grow: 2, seed: 8,  sell: 18, yield: 2, seasons: [0, 1, 2], color: '#e8722a', sprout: '#6fbf4a', mid: '#7cc24e' },
  strawberry: { name: 'Strawberry', grow: 4, seed: 35, sell: 60, yield: 2, seasons: [0],      color: '#e83a5a', sprout: '#6fbf4a', mid: '#4da33d' },
  tomato:     { name: 'Tomato',     grow: 4, seed: 20, sell: 45, yield: 3, seasons: [1, 2],    color: '#d92b2b', sprout: '#6fbf4a', mid: '#4da33d' },
  corn:       { name: 'Corn',       grow: 5, seed: 25, sell: 55, yield: 3, seasons: [1],      color: '#f2d13c', sprout: '#7cc24e', mid: '#5aa843' },
  pumpkin:    { name: 'Pumpkin',    grow: 6, seed: 30, sell: 70, yield: 2, seasons: [2],      color: '#e87a1e', sprout: '#6fbf4a', mid: '#4da33d' },
};
export const CROP_ORDER = ['wheat', 'carrot', 'strawberry', 'tomato', 'corn', 'pumpkin'];

export const TOOLS = ['hoe', 'seeds', 'can', 'harvest'];
export const TOOL_NAMES = { hoe: 'Hoe', seeds: 'Seeds', can: 'Watering Can', harvest: 'Basket' };
export const TOOL_COST = { hoe: 4, seeds: 2, can: 3, harvest: 3 };

export const SHOP = {
  feed: { name: 'Chicken Feed', price: 5, desc: 'One bag feeds one chicken for a day.' },
  chicken: { name: 'Chicken', price: 50, desc: 'Lays an egg each morning if fed. Eggs sell for 12g.' },
  sprinkler: { name: 'Sprinkler', price: 200, desc: 'Waters every tilled plot each morning.' },
  steelCan: { name: 'Steel Watering Can', price: 120, desc: 'Waters a plot and its neighbours in one pour.' },
  extraField: { name: 'Extra Field', price: 150, desc: 'Adds two more rows of plots to your farm.' },
};
export const EGG_SELL = 12;
export const MAX_CHICKENS = 4;

export const DAY_START_MIN = 6 * 60; // 06:00
export const DAY_END_MIN = 22 * 60; // 22:00
export const ACTION_MINUTES = 20; // each farm action advances the clock
