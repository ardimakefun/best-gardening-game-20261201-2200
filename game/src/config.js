// Core game constants, tool definitions, seasonal palettes, and upgrade tiers.

export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const BED_COUNT = GRID_COLS * GRID_ROWS;
export const SEASON_LENGTH = 10;

export const SEASONS = ['spring', 'summer', 'autumn'];

export const SEASON_META = {
  spring: {
    id: 'spring',
    name: 'Vernal Bloom',
    shortName: 'Spring',
    skyTop: '#cbe9f6',
    skyBottom: '#eef6df',
    grassA: '#7bb661',
    grassB: '#6ba353',
    pathFill: '#d8ccb2',
    pathEdge: '#b8a888',
    accent: '#4a9b57',
    goalGold: 220,
    tagline: 'Gentle rains and quick shoots reward early succession planting.',
  },
  summer: {
    id: 'summer',
    name: 'Suncrest',
    shortName: 'Summer',
    skyTop: '#9cd6f5',
    skyBottom: '#f7ecc4',
    grassA: '#70ab4b',
    grassB: '#5e963d',
    pathFill: '#dfd0ad',
    pathEdge: '#beaa80',
    accent: '#d9822b',
    goalGold: 480,
    tagline: 'Blazing midday sun dries unmulched beds fast; melons and peppers thrive.',
  },
  autumn: {
    id: 'autumn',
    name: 'Amberfall',
    shortName: 'Autumn',
    skyTop: '#d7cde3',
    skyBottom: '#f5dfc2',
    grassA: '#9ea14a',
    grassB: '#898b3c',
    pathFill: '#d2bf9f',
    pathEdge: '#ad9470',
    accent: '#c2572e',
    goalGold: 820,
    tagline: 'Cool mist lingers in rich loam; watch the late frost before harvest.',
  },
};

export const TOOLS = [
  { id: 'trowel', key: '1', name: 'Trowel', hint: 'Till soil, pull weeds, or clear wilted stems' },
  { id: 'can', key: '2', name: 'Watering Can', hint: 'Water beds (+1 moisture) · Refill at Rain Well [R]' },
  { id: 'basket', key: '3', name: 'Harvest Basket', hint: 'Gather ripe crops into your Harvest Crate' },
  { id: 'compost', key: '4', name: 'Leaf Compost', hint: 'Enrich bed fertility (+quality) & lock moisture' },
  { id: 'seed', key: '5', name: 'Seed Packet', hint: 'Sow the chosen seed packet into tilled beds' },
];

export const CAN_TIERS = [
  { tier: 0, name: 'Copper Watering Can', capacity: 12, moistureAdd: 1, splashNeighbors: false, cost: 0 },
  { tier: 1, name: 'Brass Rose Can', capacity: 18, moistureAdd: 2, splashNeighbors: false, cost: 85 },
  { tier: 2, name: 'Cloudspout Can', capacity: 24, moistureAdd: 2, splashNeighbors: true, cost: 180 },
];

export const UPGRADE_DEFS = {
  dripStones: { id: 'dripStones', name: 'Moss Drip Stones', cost: 110, desc: 'Beds retain moisture overnight twice as often.' },
  beehive: { id: 'beehive', name: 'Cedar Bee Skep', cost: 135, desc: 'Friendly pollinators boost quality across the whole garden.' },
  marketBell: { id: 'marketBell', name: 'Copper Market Bell', cost: 160, desc: '+20% coins on every crate shipped.' },
};

export const WEATHERS = {
  sunny: { id: 'sunny', name: 'Sunny', icon: 'sun', evap: 1, rainAdd: 0, tip: 'Standard warmth (-1 moisture overnight).' },
  rain: { id: 'rain', name: 'Steady Rain', icon: 'rain', evap: 0, rainAdd: 2, tip: 'Soaks all beds (+2 moisture) & refills Rain Well.' },
  breeze: { id: 'breeze', name: 'Pollen Breeze', icon: 'breeze', evap: 1, rainAdd: 0, tip: 'Pollinators boost ripening crops to ★ quality.' },
  heatwave: { id: 'heatwave', name: 'Heatwave', icon: 'heat', evap: 2, rainAdd: 0, tip: 'Drains 2 moisture unless mulched with compost.' },
  frost: { id: 'frost', name: 'Early Frost', icon: 'frost', evap: 1, rainAdd: 0, tip: 'Tender warm-season crops chill unless watered.' },
};

export const STARTING_GOLD = 75;
export const COMPOST_PRICE = 14;
export const SAVE_KEY = 'cloverstone-garden-save-v1';
export const FIXED_STEP = 1 / 60;
