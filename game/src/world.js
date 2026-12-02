// Pure gardening simulation state and deterministic rules.
// Handles tools, soil moisture & fertility carry-over, crop rotation,
// pollinators, daily growth ticks, weather forecasts, market shipping, and upgrades.

import { buildSeasonCalendar } from './calendar.js';
import {
  BED_COUNT,
  CAN_TIERS,
  COMPOST_PRICE,
  GRID_COLS,
  GRID_ROWS,
  SEASON_LENGTH,
  SEASON_META,
  SEASONS,
  STARTING_GOLD,
  UPGRADE_DEFS,
} from './config.js';
import { CROP_LIST, cropsForSeason, getCrop, isCropInSeason } from './crops.js';
import { createRandom } from './random.js';

function createInitialBed(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    id: index,
    col,
    row,
    tilled: true,
    weed: false,
    moisture: 1,
    fertility: 2,
    mulched: false,
    lastFamily: null,
    crop: null,
    pulse: 0,
    pulseKind: null,
  };
}

export function getNeighborIndices(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  const neighbors = [];
  for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const nc = col + dc;
    const nr = row + dr;
    if (nc >= 0 && nc < GRID_COLS && nr >= 0 && nr < GRID_ROWS) {
      neighbors.push(nr * GRID_COLS + nc);
    }
  }
  return neighbors;
}

export function createWorld(seed = 42) {
  let rng = createRandom(seed);

  const state = {
    seed,
    year: 1,
    seasonIndex: 0,
    season: 'spring',
    day: 1,
    totalDays: 1,
    calendar: [],
    gold: STARTING_GOLD,
    totalEarned: 0,
    seasonEarned: 0,
    harvestedCount: 0,
    compost: 2,
    tool: 'can',
    selectedSeed: 'dewcress',
    canTier: 0,
    water: CAN_TIERS[0].capacity,
    maxWater: CAN_TIERS[0].capacity,
    wellWater: 48,
    upgrades: {
      dripStones: false,
      beehive: false,
      marketBell: false,
    },
    seeds: {},
    harvest: {},
    beds: [],
    cursorBed: 5,
    hoverBed: -1,
    hoverHotspot: null,
    gardener: {
      x: 1.5,
      y: 1.2,
      targetX: 1.5,
      targetY: 1.2,
      facing: 1,
      actionKind: null,
      actionTimer: 0,
      walkPhase: 0,
    },
    particles: [],
    popups: [],
    ambient: [],
    lastSummary: null,
    ribbons: [],
    time: 0,
    nightFade: 0,
    muted: false,
    events: [],
  };

  function pushEvent(type, payload = {}) {
    state.events.push({ type, ...payload });
  }

  function addPopup(x, y, text, color = '#fff7d6') {
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const existing = state.popups[i];
      if (Math.hypot(existing.x - x, existing.y - y) < 0.75) {
        state.popups.splice(i, 1);
      }
    }
    state.popups.push({ x, y, text, color, age: 0, life: 1.15 });
  }

  function spawnParticles(x, y, kind, count = 10) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (rng() - 0.5) * 0.4;
      const speed = kind === 'water' ? 0.55 + rng() * 0.65 : 0.4 + rng() * 0.8;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed * 0.45,
        vy: kind === 'water' ? -0.35 + rng() * 0.25 : -0.6 - rng() * 0.6,
        gravity: kind === 'water' ? 1.8 : 1.3,
        size: kind === 'water' ? 3 + rng() * 2.5 : 2.5 + rng() * 3,
        kind,
        age: 0,
        life: kind === 'water' ? 0.55 + rng() * 0.25 : 0.6 + rng() * 0.3,
      });
    }
  }

  function spawnAmbient() {
    state.ambient = [];
    for (let i = 0; i < 6; i += 1) {
      state.ambient.push({
        x: rng(),
        y: 0.15 + rng() * 0.7,
        vx: (rng() > 0.5 ? 1 : -1) * (0.015 + rng() * 0.025),
        phase: rng() * Math.PI * 2,
        kind: i % 2 === 0 ? 'butterfly' : 'bee',
        hue: i % 3 === 0 ? '#f6d55c' : i % 3 === 1 ? '#f29cb8' : '#8ed6f6',
      });
    }
  }

  function reset(newSeed = seed) {
    seed = newSeed;
    rng = createRandom(seed);
    state.seed = seed;
    state.year = 1;
    state.seasonIndex = 0;
    state.season = 'spring';
    state.day = 1;
    state.totalDays = 1;
    state.calendar = buildSeasonCalendar(seed, 1, 0);
    state.gold = STARTING_GOLD;
    state.totalEarned = 0;
    state.seasonEarned = 0;
    state.harvestedCount = 0;
    state.compost = 2;
    state.tool = 'can';
    state.selectedSeed = 'sun_radish';
    state.canTier = 0;
    state.maxWater = CAN_TIERS[0].capacity;
    state.water = state.maxWater;
    state.wellWater = 48;
    state.upgrades = { dripStones: false, beehive: false, marketBell: false };
    state.seeds = {};
    for (const c of CROP_LIST) state.seeds[c.id] = 0;
    state.seeds.dewcress = 4;
    state.seeds.sun_radish = 3;
    state.seeds.sky_pea = 2;
    state.seeds.honey_tulip = 1;

    state.harvest = {};
    state.beds = Array.from({ length: BED_COUNT }, (_, idx) => createInitialBed(idx));

    // Seed a welcoming starter garden with varied beds so the player immediately sees soil, weeds & growth stages.
    state.beds[0].tilled = true;
    state.beds[0].moisture = 2;
    state.beds[0].crop = { id: 'dewcress', progress: 1, mature: false, wilted: false, qualityBonus: 0, wateredToday: true };

    state.beds[1].tilled = true;
    state.beds[1].moisture = 0;
    state.beds[1].crop = { id: 'sun_radish', progress: 1, mature: false, wilted: false, qualityBonus: 0, wateredToday: false };

    state.beds[4].tilled = true;
    state.beds[4].moisture = 2;
    state.beds[4].fertility = 3;
    state.beds[4].mulched = true;
    state.beds[4].crop = { id: 'sky_pea', progress: 2, mature: false, wilted: false, qualityBonus: 1, wateredToday: true };

    state.beds[2].tilled = false;
    state.beds[2].weed = true;
    state.beds[2].moisture = 0;

    state.beds[7].tilled = false;
    state.beds[7].weed = true;
    state.beds[7].moisture = 0;

    state.beds[6].moisture = 0;
    state.beds[9].moisture = 0;

    state.cursorBed = 1;
    state.hoverBed = -1;
    state.hoverHotspot = null;
    state.gardener = {
      x: 1,
      y: 0,
      targetX: 1,
      targetY: 0,
      facing: 1,
      actionKind: null,
      actionTimer: 0,
      walkPhase: 0,
    };
    state.particles = [];
    state.popups = [];
    state.lastSummary = null;
    state.ribbons = [];
    state.time = 0;
    state.events = [];
    spawnAmbient();
  }

  function todayEntry() {
    return state.calendar[state.day - 1] ?? state.calendar[0];
  }

  function tomorrowEntry() {
    if (state.day < SEASON_LENGTH) return state.calendar[state.day];
    const nextSeasonIdx = (state.seasonIndex + 1) % SEASONS.length;
    const nextYear = nextSeasonIdx === 0 ? state.year + 1 : state.year;
    return buildSeasonCalendar(state.seed, nextYear, nextSeasonIdx)[0];
  }

  function moveGardenerToBed(index) {
    const bed = state.beds[index];
    if (!bed) return;
    if (bed.col < state.gardener.x - 0.1) state.gardener.facing = -1;
    else if (bed.col > state.gardener.x + 0.1) state.gardener.facing = 1;
    state.gardener.targetX = bed.col;
    state.gardener.targetY = bed.row;
    state.cursorBed = index;
  }

  function selectTool(toolId) {
    state.tool = toolId;
    pushEvent('tool', { tool: toolId });
  }

  function selectSeed(cropId) {
    if (!(cropId in state.seeds)) return;
    state.selectedSeed = cropId;
    state.tool = 'seed';
    pushEvent('seed', { cropId });
  }

  function cycleSeed(dir) {
    const seasonal = cropsForSeason(state.season);
    if (seasonal.length === 0) return;
    const idx = seasonal.findIndex((c) => c.id === state.selectedSeed);
    const nextIdx = idx === -1 ? 0 : (idx + dir + seasonal.length) % seasonal.length;
    selectSeed(seasonal[nextIdx].id);
  }

  function moveCursor(dCol, dRow) {
    const col = Math.max(0, Math.min(GRID_COLS - 1, (state.cursorBed % GRID_COLS) + dCol));
    const row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(state.cursorBed / GRID_COLS) + dRow));
    moveGardenerToBed(row * GRID_COLS + col);
  }

  function triggerGardenerAction(kind, col, row) {
    state.gardener.facing = col >= state.gardener.x ? 1 : -1;
    state.gardener.targetX = col;
    state.gardener.targetY = row;
    state.gardener.actionKind = kind;
    state.gardener.actionTimer = 0.55;
  }

  function refillCan() {
    const needed = state.maxWater - state.water;
    if (needed <= 0) {
      addPopup(-0.55, 1.0, 'Can Full', '#bfe9ff');
      return false;
    }
    state.water = state.maxWater;
    state.gardener.targetX = -0.45;
    state.gardener.targetY = 1.05;
    state.gardener.facing = -1;
    state.gardener.actionKind = 'refill';
    state.gardener.actionTimer = 0.5;
    spawnParticles(-0.45, 1.0, 'water', 12);
    addPopup(-0.45, 0.85, `Refilled ${state.maxWater}/${state.maxWater}`, '#7ad4ff');
    pushEvent('refill');
    return true;
  }

  function addToHarvest(cropId, stars, unitPrice) {
    const key = `${cropId}:${stars}`;
    if (!state.harvest[key]) {
      state.harvest[key] = { key, cropId, stars, count: 0, unitPrice };
    }
    state.harvest[key].count += 1;
    state.harvestedCount += 1;
  }

  function cropSellValue(crop, bed) {
    let stars = 0;
    const bonus = (bed.crop?.qualityBonus ?? 0) + (bed.fertility >= 3 ? 1 : 0) + (bed.mulched ? 1 : 0);
    if (bonus >= 3) stars = 2;
    else if (bonus >= 1) stars = 1;
    const starMult = stars === 2 ? 1.65 : stars === 1 ? 1.3 : 1.0;
    const bellMult = state.upgrades.marketBell ? 1.2 : 1.0;
    const unitPrice = Math.round(crop.sellPrice * starMult * bellMult);
    return { stars, unitPrice };
  }

  function harvestBed(bed, allowPopup = true) {
    if (!bed.crop || !bed.crop.mature || bed.crop.wilted) return false;
    const crop = getCrop(bed.crop.id);
    if (!crop) return false;

    const { stars, unitPrice } = cropSellValue(crop, bed);
    addToHarvest(crop.id, stars, unitPrice);

    // Extra Cloudmint soaked-soil harvest bonus
    if (crop.id === 'cloud_mint' && bed.moisture >= 3) {
      addToHarvest(crop.id, stars, unitPrice);
      if (allowPopup) addPopup(bed.col, bed.row - 0.15, '+2 Cloudmint!', '#9cf4df');
    } else if (allowPopup) {
      const starText = stars === 2 ? '★★' : stars === 1 ? '★' : '';
      addPopup(bed.col, bed.row - 0.15, `+1 ${crop.name} ${starText}`.trim(), '#ffe784');
    }

    bed.lastFamily = crop.family;
    bed.fertility = Math.max(1, bed.fertility - 1);
    bed.pulse = 0.45;
    bed.pulseKind = 'harvest';
    spawnParticles(bed.col, bed.row, 'harvest', 12);
    triggerGardenerAction('harvest', bed.col, bed.row);

    if (crop.regrowDays > 0) {
      bed.crop.mature = false;
      bed.crop.progress = Math.max(0, crop.growDays - crop.regrowDays);
      bed.crop.qualityBonus = Math.max(0, bed.crop.qualityBonus - 1);
    } else {
      bed.crop = null;
      bed.mulched = false;
    }

    pushEvent('harvest', { cropId: crop.id, stars });
    return true;
  }

  function waterBed(bed) {
    const tier = CAN_TIERS[state.canTier];
    if (state.water <= 0) {
      addPopup(bed.col, bed.row - 0.1, 'Can Empty! Refill [R]', '#ffd199');
      pushEvent('empty_can');
      return false;
    }
    state.water = Math.max(0, state.water - 1);
    bed.moisture = Math.min(3, bed.moisture + tier.moistureAdd);
    if (bed.crop) bed.crop.wateredToday = true;
    bed.pulse = 0.55;
    bed.pulseKind = 'water';
    spawnParticles(bed.col, bed.row, 'water', 16);
    triggerGardenerAction('water', bed.col, bed.row);

    if (tier.splashNeighbors) {
      for (const nIdx of getNeighborIndices(bed.id)) {
        const nb = state.beds[nIdx];
        if (nb.moisture < 2) {
          nb.moisture += 1;
          if (nb.crop) nb.crop.wateredToday = true;
          spawnParticles(nb.col, nb.row, 'water', 5);
        }
      }
    }

    pushEvent('water', { bedId: bed.id });
    return true;
  }

  function sowBed(bed, cropId) {
    const crop = getCrop(cropId);
    if (!crop) return false;
    if ((state.seeds[cropId] ?? 0) <= 0) {
      addPopup(bed.col, bed.row - 0.1, 'Out of seeds! Open Market [M]', '#ffb4a2');
      return false;
    }
    if (bed.weed) {
      addPopup(bed.col, bed.row - 0.1, 'Clear weeds first [1]', '#ffd699');
      return false;
    }
    if (!bed.tilled) {
      bed.tilled = true;
    }
    if (bed.crop) {
      addPopup(bed.col, bed.row - 0.1, 'Bed occupied', '#ffd699');
      return false;
    }
    if (!isCropInSeason(crop, state.season)) {
      addPopup(bed.col, bed.row - 0.1, `Not ${SEASON_META[state.season].shortName} crop`, '#ffb4a2');
      return false;
    }

    state.seeds[cropId] -= 1;
    let rotationBonus = 0;
    if (bed.lastFamily && bed.lastFamily !== crop.family) {
      rotationBonus = 1;
      addPopup(bed.col, bed.row - 0.2, `Rotated +★`, '#c4f59f');
    } else if (bed.lastFamily && bed.lastFamily === crop.family) {
      bed.fertility = Math.max(1, bed.fertility - 1);
      addPopup(bed.col, bed.row - 0.2, `Planted (Same Family)`, '#ffe3a8');
    } else {
      addPopup(bed.col, bed.row - 0.1, `Sowed ${crop.name}`, '#d9f7be');
    }

    bed.crop = {
      id: crop.id,
      progress: 0,
      mature: false,
      wilted: false,
      qualityBonus: rotationBonus,
      wateredToday: bed.moisture >= crop.waterNeed,
    };
    bed.pulse = 0.4;
    bed.pulseKind = 'plant';
    spawnParticles(bed.col, bed.row, 'soil', 8);
    triggerGardenerAction('plant', bed.col, bed.row);
    pushEvent('plant', { cropId: crop.id, bedId: bed.id });
    return true;
  }

  function useTrowel(bed) {
    if (bed.weed) {
      bed.weed = false;
      bed.tilled = true;
      state.compost += 1;
      bed.pulse = 0.45;
      bed.pulseKind = 'till';
      spawnParticles(bed.col, bed.row, 'soil', 10);
      triggerGardenerAction('till', bed.col, bed.row);
      addPopup(bed.col, bed.row - 0.1, 'Cleared! +1 Compost', '#d9f7be');
      pushEvent('weed');
      return true;
    }
    if (bed.crop && bed.crop.wilted) {
      bed.crop = null;
      bed.tilled = true;
      bed.fertility = Math.min(3, bed.fertility + 1);
      bed.pulse = 0.4;
      bed.pulseKind = 'till';
      spawnParticles(bed.col, bed.row, 'soil', 8);
      triggerGardenerAction('till', bed.col, bed.row);
      addPopup(bed.col, bed.row - 0.1, 'Cleared Wilt (+Fertility)', '#e2f0cb');
      pushEvent('till');
      return true;
    }
    if (bed.crop && bed.crop.mature) {
      return harvestBed(bed);
    }
    if (!bed.tilled) {
      bed.tilled = true;
      bed.pulse = 0.4;
      bed.pulseKind = 'till';
      spawnParticles(bed.col, bed.row, 'soil', 8);
      triggerGardenerAction('till', bed.col, bed.row);
      addPopup(bed.col, bed.row - 0.1, 'Loam Tilled', '#f0dec2');
      pushEvent('till');
      return true;
    }
    addPopup(bed.col, bed.row - 0.1, 'Bed Ready for Seeds', '#f5ebc9');
    return false;
  }

  function applyCompost(bed) {
    if (state.compost <= 0) {
      addPopup(bed.col, bed.row - 0.1, 'No Compost! Buy in Market [M]', '#ffb4a2');
      return false;
    }
    if (bed.weed) {
      addPopup(bed.col, bed.row - 0.1, 'Pull weeds first [1]', '#ffd699');
      return false;
    }
    state.compost -= 1;
    bed.tilled = true;
    bed.fertility = 3;
    bed.mulched = true;
    bed.pulse = 0.5;
    bed.pulseKind = 'compost';
    spawnParticles(bed.col, bed.row, 'compost', 12);
    triggerGardenerAction('compost', bed.col, bed.row);
    addPopup(bed.col, bed.row - 0.1, 'Enriched + Mulched!', '#d5f299');
    pushEvent('compost');
    return true;
  }

  function actOnBed(index = state.cursorBed, secondary = false) {
    const bed = state.beds[index];
    if (!bed) return false;
    moveGardenerToBed(index);

    // Quick secondary action (right-click) or clicking a ripe crop with Basket/Trowel harvests cleanly.
    if (secondary) {
      if (bed.crop && bed.crop.mature && !bed.crop.wilted) return harvestBed(bed);
      return waterBed(bed);
    }

    if (bed.crop && bed.crop.mature && !bed.crop.wilted && (state.tool === 'basket' || state.tool === 'trowel' || (state.tool === 'can' && bed.moisture >= 2))) {
      return harvestBed(bed);
    }

    switch (state.tool) {
      case 'trowel':
        return useTrowel(bed);
      case 'can':
        return waterBed(bed);
      case 'basket':
        if (bed.crop && bed.crop.mature && !bed.crop.wilted) return harvestBed(bed);
        addPopup(bed.col, bed.row - 0.1, bed.crop ? 'Not ripe yet' : 'Nothing to harvest', '#f3e7c9');
        return false;
      case 'compost':
        return applyCompost(bed);
      case 'seed':
        if (bed.weed) return useTrowel(bed);
        return sowBed(bed, state.selectedSeed);
      default:
        return false;
    }
  }

  function shipHarvest() {
    const stacks = Object.values(state.harvest);
    if (stacks.length === 0) {
      addPopup(3.55, 1.0, 'Crate Empty', '#f5dec2');
      return 0;
    }
    const today = todayEntry();
    const marketMult = today.marketBonus ? 1.35 : 1.0;
    let total = 0;
    let totalItems = 0;
    for (const item of stacks) {
      const subtotal = Math.round(item.count * item.unitPrice * marketMult);
      total += subtotal;
      totalItems += item.count;
    }
    state.harvest = {};
    state.gold += total;
    state.totalEarned += total;
    state.seasonEarned += total;
    state.gardener.targetX = 3.45;
    state.gardener.targetY = 1.1;
    state.gardener.facing = 1;
    state.gardener.actionKind = 'harvest';
    state.gardener.actionTimer = 0.45;
    spawnParticles(3.55, 1.0, 'coin', 14);
    addPopup(3.55, 0.78, `+${total}g (${totalItems} sold!)`, '#ffe366');
    pushEvent('ship', { gold: total, items: totalItems });
    return total;
  }

  function buySeed(cropId, qty = 1) {
    const crop = getCrop(cropId);
    if (!crop) return false;
    const cost = crop.seedCost * qty;
    if (state.gold < cost) return false;
    state.gold -= cost;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + qty;
    state.selectedSeed = cropId;
    pushEvent('buy_seed', { cropId, qty, cost });
    return true;
  }

  function buyCompost(qty = 1) {
    const cost = COMPOST_PRICE * qty;
    if (state.gold < cost) return false;
    state.gold -= cost;
    state.compost += qty;
    pushEvent('buy_compost', { qty, cost });
    return true;
  }

  function buyCanUpgrade() {
    const next = CAN_TIERS[state.canTier + 1];
    if (!next || state.gold < next.cost) return false;
    state.gold -= next.cost;
    state.canTier = next.tier;
    state.maxWater = next.capacity;
    state.water = next.capacity;
    pushEvent('upgrade_can', { tier: next.tier });
    return true;
  }

  function buyUpgrade(upgradeId) {
    const def = UPGRADE_DEFS[upgradeId];
    if (!def || state.upgrades[upgradeId] || state.gold < def.cost) return false;
    state.gold -= def.cost;
    state.upgrades[upgradeId] = true;
    pushEvent('upgrade', { upgradeId });
    return true;
  }

  function endDay() {
    const today = todayEntry();
    const tomorrow = tomorrowEntry();

    let cropsGrown = 0;
    let cropsReady = 0;
    let cropsThirsty = 0;
    let cropsWilted = 0;
    let pollinatedCount = 0;

    // 1. Evaluate overnight growth & pollinator blessings
    for (let i = 0; i < state.beds.length; i += 1) {
      const bed = state.beds[i];
      if (!bed.crop || bed.crop.wilted) continue;
      const crop = getCrop(bed.crop.id);
      if (!crop) continue;

      // Pollinator neighbors or Bee Skep / Breeze bonus
      let beeTouch = today.weatherId === 'breeze' || state.upgrades.beehive;
      if (!beeTouch) {
        for (const nIdx of getNeighborIndices(i)) {
          const nb = state.beds[nIdx];
          if (nb.crop && !nb.crop.wilted && nb.crop.progress >= 2) {
            const nCrop = getCrop(nb.crop.id);
            if (nCrop?.pollinator) beeTouch = true;
          }
        }
      }
      if (beeTouch && !bed.crop.mature) {
        bed.crop.qualityBonus = Math.min(2, bed.crop.qualityBonus + 1);
        pollinatedCount += 1;
      }

      if (today.weatherId === 'frost' && !crop.seasons.includes('autumn') && bed.moisture === 0) {
        bed.crop.wilted = true;
        cropsWilted += 1;
        continue;
      }

      if (bed.moisture >= crop.waterNeed) {
        if (!bed.crop.mature) {
          bed.crop.progress += 1;
          cropsGrown += 1;
          if (bed.crop.progress >= crop.growDays) {
            bed.crop.progress = crop.growDays;
            bed.crop.mature = true;
            cropsReady += 1;
          }
        }
      } else if (!bed.crop.mature) {
        cropsThirsty += 1;
      }
    }

    // 2. Soil moisture carry-over & evaporation
    let moistureCarried = 0;
    for (const bed of state.beds) {
      let evap = today.weather.evap;
      if (bed.mulched && evap > 0) evap -= 1;
      if (state.upgrades.dripStones && evap > 0 && (state.totalDays + bed.id) % 2 === 0) {
        evap -= 1;
      }
      bed.moisture = Math.max(0, bed.moisture - evap);

      // Fallow soil gradually rests back toward rich loam
      if (!bed.crop && !bed.weed && bed.fertility < 2) {
        bed.fertility += 1;
      }
      if (!bed.crop && !bed.weed && !bed.tilled && rng() < 0.16) {
        bed.weed = true;
      }
      if (bed.moisture > 0) moistureCarried += 1;
      if (bed.crop) bed.crop.wateredToday = false;
    }

    // 3. Advance calendar day & check season transition
    const endedSeason = state.season;
    const endedSeasonName = SEASON_META[endedSeason].name;
    const endedDay = state.day;
    let seasonTransition = null;

    if (state.day >= SEASON_LENGTH) {
      const goal = SEASON_META[endedSeason].goalGold;
      const earned = state.seasonEarned;
      const rank = earned >= goal * 1.4 ? 'Gold' : earned >= goal ? 'Silver' : 'Bronze';
      const bonus = rank === 'Gold' ? 60 : rank === 'Silver' ? 35 : 15;
      state.gold += bonus;
      state.totalEarned += bonus;
      state.ribbons.push({ year: state.year, season: endedSeason, rank, earned, bonus });

      state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
      if (state.seasonIndex === 0) state.year += 1;
      state.season = SEASONS[state.seasonIndex];
      state.day = 1;
      state.seasonEarned = 0;
      state.calendar = buildSeasonCalendar(state.seed, state.year, state.seasonIndex);

      // Starter seeds gift for the new season so the player always has seasonal choices
      const nextSeasonal = cropsForSeason(state.season);
      if (nextSeasonal[0]) {
        state.seeds[nextSeasonal[0].id] = (state.seeds[nextSeasonal[0].id] ?? 0) + 2;
        state.selectedSeed = nextSeasonal[0].id;
      }

      // Wilt crops incompatible with new season
      for (const bed of state.beds) {
        if (bed.crop) {
          const c = getCrop(bed.crop.id);
          if (c && !c.seasons.includes(state.season)) {
            bed.crop.wilted = true;
            cropsWilted += 1;
          }
        }
      }

      seasonTransition = {
        from: endedSeasonName,
        to: SEASON_META[state.season].name,
        rank,
        earned,
        bonus,
        giftSeed: nextSeasonal[0]?.name ?? '',
      };
    } else {
      state.day += 1;
    }
    state.totalDays += 1;
    state.popups = [];
    state.particles = [];

    // 4. Morning weather arrival (rain waters all beds & refills Rain Well!)
    const arrivedToday = todayEntry();
    let rainRefilled = false;
    if (arrivedToday.weather.rainAdd > 0) {
      rainRefilled = true;
      state.wellWater = 48;
      for (const bed of state.beds) {
        bed.moisture = Math.min(3, bed.moisture + arrivedToday.weather.rainAdd);
        if (bed.crop) bed.crop.wateredToday = true;
      }
    }

    state.lastSummary = {
      endedDay,
      endedSeasonName,
      newDay: state.day,
      newSeasonName: SEASON_META[state.season].name,
      weatherArrived: arrivedToday.weather,
      marketToday: arrivedToday.marketBonus,
      cropsGrown,
      cropsReady,
      cropsThirsty,
      cropsWilted,
      moistureCarried,
      pollinatedCount,
      rainRefilled,
      seasonTransition,
    };

    pushEvent('end_day', state.lastSummary);
    return state.lastSummary;
  }

  function step(dt) {
    state.time += dt;
    if (state.nightFade > 0) state.nightFade = Math.max(0, state.nightFade - dt * 1.9);

    // Smooth gardener stride toward target bed/station
    const g = state.gardener;
    const dx = g.targetX - g.x;
    const dy = g.targetY - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.02) {
      const move = Math.min(dist, dt * 6.5);
      g.x += (dx / dist) * move;
      g.y += (dy / dist) * move;
      g.walkPhase += dt * 12;
    } else {
      g.x = g.targetX;
      g.y = g.targetY;
      g.walkPhase = 0;
    }

    if (g.actionTimer > 0) {
      g.actionTimer = Math.max(0, g.actionTimer - dt);
      if (g.actionTimer === 0) g.actionKind = null;
    }

    for (const bed of state.beds) {
      if (bed.pulse > 0) {
        bed.pulse = Math.max(0, bed.pulse - dt);
        if (bed.pulse === 0) bed.pulseKind = null;
      }
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        state.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt * 0.3;
      }
    }

    // Update floating text popups
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pop = state.popups[i];
      pop.age += dt;
      pop.y -= dt * 0.25;
      if (pop.age >= pop.life) state.popups.splice(i, 1);
    }

    // Gentle ambient pollinators
    for (const a of state.ambient) {
      a.x += a.vx * dt;
      a.phase += dt * 3.5;
      if (a.x < -0.05) a.x = 1.05;
      if (a.x > 1.05) a.x = -0.05;
    }
  }

  function exportSave() {
    return JSON.stringify({
      seed: state.seed,
      year: state.year,
      seasonIndex: state.seasonIndex,
      day: state.day,
      totalDays: state.totalDays,
      gold: state.gold,
      totalEarned: state.totalEarned,
      seasonEarned: state.seasonEarned,
      harvestedCount: state.harvestedCount,
      compost: state.compost,
      canTier: state.canTier,
      water: state.water,
      upgrades: state.upgrades,
      seeds: state.seeds,
      harvest: state.harvest,
      beds: state.beds.map((b) => ({
        tilled: b.tilled,
        weed: b.weed,
        moisture: b.moisture,
        fertility: b.fertility,
        mulched: b.mulched,
        lastFamily: b.lastFamily,
        crop: b.crop ? { ...b.crop } : null,
      })),
      ribbons: state.ribbons,
    });
  }

  function importSave(raw) {
    try {
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.beds) || data.beds.length !== BED_COUNT) return false;
      reset(data.seed ?? 42);
      state.year = data.year ?? 1;
      state.seasonIndex = data.seasonIndex ?? 0;
      state.season = SEASONS[state.seasonIndex % SEASONS.length];
      state.day = data.day ?? 1;
      state.totalDays = data.totalDays ?? 1;
      state.calendar = buildSeasonCalendar(state.seed, state.year, state.seasonIndex);
      state.gold = data.gold ?? STARTING_GOLD;
      state.totalEarned = data.totalEarned ?? 0;
      state.seasonEarned = data.seasonEarned ?? 0;
      state.harvestedCount = data.harvestedCount ?? 0;
      state.compost = data.compost ?? 2;
      state.canTier = data.canTier ?? 0;
      state.maxWater = CAN_TIERS[state.canTier]?.capacity ?? 12;
      state.water = Math.min(state.maxWater, data.water ?? state.maxWater);
      state.upgrades = { ...state.upgrades, ...(data.upgrades ?? {}) };
      state.seeds = { ...state.seeds, ...(data.seeds ?? {}) };
      state.harvest = data.harvest ?? {};
      state.ribbons = Array.isArray(data.ribbons) ? data.ribbons : [];
      data.beds.forEach((saved, idx) => {
        Object.assign(state.beds[idx], saved);
      });
      return true;
    } catch {
      return false;
    }
  }

  reset(seed);

  return {
    state,
    reset,
    step,
    todayEntry,
    tomorrowEntry,
    selectTool,
    selectSeed,
    cycleSeed,
    moveCursor,
    moveGardenerToBed,
    actOnBed,
    refillCan,
    shipHarvest,
    buySeed,
    buyCompost,
    buyCanUpgrade,
    buyUpgrade,
    endDay,
    exportSave,
    importSave,
    takeEvents() {
      const out = state.events.slice();
      state.events.length = 0;
      return out;
    },
  };
}
