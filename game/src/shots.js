// Deterministic screenshot scene stager for ?shot=spring|summerMarket|summary|autumn.
// Covers Spring active watering, Summer Market & Upgrades, Autumn Early Frost Day Summary
// (with thirsty beds & wilted risk visible), and Amberfall multi-stage showcase.

import { FIXED_STEP } from './config.js';

function settlePopups(world, seconds = 1.6) {
  const frames = Math.round(seconds / FIXED_STEP);
  for (let i = 0; i < frames; i += 1) world.step(FIXED_STEP);
}

function simulateToSpringDay4(world) {
  world.reset(42);

  // Day 1: Clear weeds, sow Honeycrown Tulip (6d) & Skybell Pea (4d) & Radishes
  world.selectTool('trowel');
  world.actOnBed(2);
  world.actOnBed(7);

  world.selectSeed('honey_tulip');
  world.actOnBed(5);
  world.selectSeed('sky_pea');
  world.actOnBed(3);
  world.selectSeed('sun_radish');
  world.actOnBed(9);
  world.selectSeed('dewcress');
  world.actOnBed(6);

  world.selectTool('compost');
  world.actOnBed(5);
  world.actOnBed(1);

  world.selectTool('can');
  for (const b of [0, 1, 3, 4, 5, 6, 9]) world.actOnBed(b);
  world.endDay();

  // Day 2: Harvest ripe Dewcress (Bed 0), buy seeds, plant staggered beds
  world.selectTool('basket');
  world.actOnBed(0);
  world.buySeed('sun_radish', 3);
  world.buySeed('dewcress', 4);
  world.buySeed('sky_pea', 2);
  world.selectSeed('sun_radish');
  world.actOnBed(0);
  world.selectSeed('dewcress');
  world.actOnBed(8);
  world.selectSeed('sky_pea');
  world.actOnBed(6);

  world.selectTool('can');
  for (const b of [0, 1, 3, 4, 5, 6, 8, 9]) world.actOnBed(b);
  world.refillCan();
  world.endDay();

  // Day 3 (Rainy day): Ship early harvest, harvest Bed 1, buy seeds & plant fresh stages
  world.shipHarvest();
  world.selectTool('basket');
  world.actOnBed(1);
  world.selectSeed('sun_radish');
  world.actOnBed(1);
  world.selectSeed('sky_pea');
  world.actOnBed(10);
  world.selectSeed('dewcress');
  world.actOnBed(7);
  world.endDay();

  // Day 4 morning: Harvest Bed 4 into basket (keeping Bed 8 ripe!), plant fresh seed mounds on Beds 2 & 11
  world.selectTool('basket');
  world.actOnBed(4);
  world.selectSeed('sky_pea');
  world.actOnBed(4);
  world.selectSeed('sun_radish');
  world.actOnBed(2);
  world.selectSeed('dewcress');
  world.actOnBed(11);
}

function advanceThroughSpringToSummer(world) {
  simulateToSpringDay4(world);
  while (world.state.season === 'spring') {
    for (let b = 0; b < 12; b += 1) {
      const bed = world.state.beds[b];
      if (bed.crop?.mature) {
        world.selectTool('basket');
        world.actOnBed(b);
      }
      if (bed.crop?.wilted || bed.weed) {
        world.selectTool('trowel');
        world.actOnBed(b);
      }
    }
    world.shipHarvest();
    world.selectTool('can');
    world.refillCan();
    for (let b = 0; b < 12; b += 1) {
      if (world.state.beds[b].crop && !world.state.beds[b].crop.mature) {
        world.actOnBed(b);
      }
    }
    world.endDay();
  }
}

function advanceFromSummerToAutumn(world, keepBed8SummerCrop = false) {
  while (world.state.season !== 'autumn') {
    if (world.state.season === 'summer' && world.state.day === 1) {
      world.buySeed('ember_pepper', 5);
      world.buySeed('gold_melon', 2);
      world.buySeed('cloud_mint', 4);
      world.buyCanUpgrade();
    }
    for (let b = 0; b < 12; b += 1) {
      const bed = world.state.beds[b];
      if (keepBed8SummerCrop && b === 8 && world.state.day >= 9) {
        if (bed.crop?.mature) {
          world.selectTool('basket');
          world.actOnBed(8);
        }
        if (bed.weed) {
          world.selectTool('trowel');
          world.actOnBed(8);
        }
        if (!bed.crop) {
          if ((world.state.seeds.ember_pepper ?? 0) === 0) world.buySeed('ember_pepper', 1);
          world.selectSeed('ember_pepper');
          world.actOnBed(8);
        }
        continue;
      }
      if (bed.crop?.mature) {
        world.selectTool('basket');
        world.actOnBed(b);
      }
      if (bed.crop?.wilted || bed.weed) {
        world.selectTool('trowel');
        world.actOnBed(b);
      }
      if (!bed.crop && !bed.weed && world.state.season === 'summer') {
        if ((world.state.seeds.ember_pepper ?? 0) > 0) {
          world.selectSeed('ember_pepper');
          world.actOnBed(b);
        } else if ((world.state.seeds.cloud_mint ?? 0) > 0) {
          world.selectSeed('cloud_mint');
          world.actOnBed(b);
        }
      }
    }
    world.shipHarvest();
    world.selectTool('can');
    world.refillCan();
    for (let b = 0; b < 12; b += 1) {
      if (world.state.beds[b].crop && !world.state.beds[b].crop.mature) {
        world.actOnBed(b);
      }
    }
    world.endDay();
  }
}

export function stageShot(name, world, ui) {
  if (name === 'spring') {
    simulateToSpringDay4(world);
    world.selectTool('can');
    world.moveGardenerToBed(1);
    settlePopups(world, 1.6);
    world.actOnBed(1);
    for (let i = 0; i < 8; i += 1) world.step(FIXED_STEP);
    ui.sync();
    return;
  }

  if (name === 'summerMarket') {
    advanceThroughSpringToSummer(world);

    // Clear leftover Spring seeds so the Summer seed-strip & modal stay crisp and seasonal
    for (const id of ['dewcress', 'sun_radish', 'honey_tulip']) {
      world.state.seeds[id] = 0;
    }

    // Clear wilted Spring crops, buy Brass Rose Can + Cedar Bee Skep, plus Summer seeds!
    world.selectTool('trowel');
    for (let b = 0; b < 12; b += 1) {
      if (world.state.beds[b].crop?.wilted || world.state.beds[b].weed) {
        world.actOnBed(b);
      }
    }
    world.buyCanUpgrade(); // Brass Rose Can (tier 1; Cloudspout Can remains purchasable!)
    world.buyUpgrade('beehive'); // Owned upgrade; Drip Stones & Market Bell remain purchasable!
    world.buySeed('ember_pepper', 4);
    world.buySeed('gold_melon', 3);
    world.buySeed('cloud_mint', 4);
    world.buyCompost(2);

    // Stagger Summer plantings across Days 1..6 and land on sunny Summer Day 7!
    world.selectTool('compost');
    world.actOnBed(0);
    world.actOnBed(4);

    world.selectSeed('gold_melon');
    world.actOnBed(0);
    world.actOnBed(4);
    world.selectSeed('ember_pepper');
    world.actOnBed(1);
    world.actOnBed(5);
    world.selectSeed('cloud_mint');
    world.actOnBed(8);
    world.actOnBed(9);

    for (let d = 1; d < 7; d += 1) {
      if (d === 3) {
        world.selectSeed('cloud_mint');
        world.actOnBed(2);
        world.selectSeed('ember_pepper');
        world.actOnBed(10);
      }
      if (d === 4) {
        world.selectSeed('gold_melon');
        world.actOnBed(11);
      }
      if (d === 5) {
        world.selectSeed('cloud_mint');
        world.actOnBed(8);
      }
      for (let b = 0; b < 12; b += 1) {
        if (b === 0 || b === 1 || b === 4) continue; // Keep lush Goldcrest Melons & Ember Peppers visible in beds!
        if (world.state.beds[b].crop?.mature) {
          world.selectTool('basket');
          world.actOnBed(b);
        }
      }
      world.selectTool('can');
      world.refillCan();
      for (let b = 0; b < 12; b += 1) {
        if (world.state.beds[b].crop && !world.state.beds[b].crop.mature) {
          world.actOnBed(b);
        }
      }
      world.endDay();
    }

    // Sunny Summer Day 7: Harvest Bed #8 if ripe & sow fresh Cloudmint sprout, then pour water cleanly on Bed #8
    if (world.state.beds[8].crop?.mature) {
      world.selectTool('basket');
      world.actOnBed(8);
    }
    if (!world.state.beds[8].crop) {
      world.selectSeed('cloud_mint');
      world.actOnBed(8);
    }
    world.buySeed('ember_pepper', 2);
    world.buySeed('gold_melon', 1);
    world.buySeed('cloud_mint', 2);
    world.selectTool('can');
    world.moveGardenerToBed(8);
    settlePopups(world, 1.6);
    world.actOnBed(8);
    for (let i = 0; i < 8; i += 1) world.step(FIXED_STEP);
    ui.sync();
    ui.openModal('market', 'side');
    return;
  }

  if (name === 'summary') {
    advanceThroughSpringToSummer(world);
    advanceFromSummerToAutumn(world, true);

    for (const id of ['sun_radish', 'sky_pea', 'honey_tulip', 'cloud_mint', 'ember_pepper', 'gold_melon']) {
      world.state.seeds[id] = 0;
    }

    // Keep Bed #8's wilted Ember Lantern untouched as a visible wilted risk state,
    // clear other wilted beds, and stagger Autumn crops across Days 1..6!
    world.buySeed('amber_squash', 5);
    world.buySeed('moon_berry', 3);
    world.buySeed('frost_beet', 5);
    world.buySeed('dewcress', 4);

    world.selectTool('trowel');
    for (let b = 0; b < 12; b += 1) {
      if (b === 8) continue; // Keep Bed #8 wilted from seasonal transition!
      if (world.state.beds[b].crop?.wilted || world.state.beds[b].weed) {
        world.actOnBed(b);
      }
    }

    world.selectSeed('amber_squash');
    world.actOnBed(0);
    world.selectSeed('moon_berry');
    world.actOnBed(1);
    world.actOnBed(5);

    // Advance until Autumn Day 7 (Early Frost), keeping Bed #9 dry with an unripe Amber Squash!
    for (let guard = 0; guard < 10; guard += 1) {
      const today = world.todayEntry();
      if (world.state.day === 4) {
        world.selectSeed('amber_squash'); // 5-day crop on Bed #4: growing (3/5d -> 4/5d) overnight!
        world.actOnBed(4);
      }
      if (world.state.day === 5) {
        world.selectSeed('frost_beet'); // 3-day crop on Bed #2: becomes newly ripe overnight on Day 7!
        world.actOnBed(2);
        world.selectSeed('amber_squash'); // 5-day crop on Bed #9: kept dry so it pauses thirsty!
        world.actOnBed(9);
        world.selectSeed('dewcress');
        world.actOnBed(10);
      }
      const isFrostDay = today.weatherId === 'frost';
      if (isFrostDay) {
        world.state.beds[9].moisture = 0;
        // Harvest 1 ripe Moonveil Berry (regrows!) so Harvest Basket also shows produce
        if (world.state.beds[1].crop?.mature) {
          world.selectTool('basket');
          world.actOnBed(1);
        }
      }
      world.selectTool('can');
      world.refillCan();
      for (let b = 0; b < 12; b += 1) {
        if (b === 9 && world.state.day >= 5) continue;
        if (world.state.beds[b].crop && !world.state.beds[b].crop.mature && !world.state.beds[b].crop.wilted) {
          world.actOnBed(b);
        }
      }
      world.endDay();
      if (isFrostDay && world.state.lastSummary.cropsThirsty > 0) {
        break;
      }
    }

    world.selectTool('can');
    world.moveGardenerToBed(4);
    settlePopups(world, 1.6);
    world.actOnBed(4);
    for (let i = 0; i < 8; i += 1) world.step(FIXED_STEP);
    ui.sync();
    ui.openModal('summary', 'side');
    return;
  }

  if (name === 'autumn') {
    advanceThroughSpringToSummer(world);
    advanceFromSummerToAutumn(world, false);

    // Clear any leftover Spring/Summer seed counts cleanly and focus on pure Autumn crops + upgrades!
    for (const id of ['sun_radish', 'sky_pea', 'honey_tulip', 'cloud_mint', 'ember_pepper', 'gold_melon']) {
      world.state.seeds[id] = 0;
    }

    world.buyUpgrade('beehive');
    world.buyUpgrade('dripStones');
    world.buyUpgrade('marketBell');
    world.buySeed('amber_squash', 4);
    world.buySeed('moon_berry', 4);
    world.buySeed('frost_beet', 5);
    world.buySeed('dewcress', 4);
    world.buyCompost(3);

    world.selectTool('trowel');
    for (let b = 0; b < 12; b += 1) {
      if (world.state.beds[b].crop?.wilted || world.state.beds[b].weed) {
        world.actOnBed(b);
      }
    }
    world.selectTool('compost');
    world.actOnBed(0);
    world.actOnBed(4);
    world.actOnBed(5);

    world.selectSeed('amber_squash');
    world.actOnBed(0);
    world.actOnBed(4);
    world.selectSeed('moon_berry');
    world.actOnBed(1);
    world.actOnBed(5);

    for (let d = 1; d < 6; d += 1) {
      if (d === 3) {
        world.selectSeed('frost_beet');
        world.actOnBed(2);
        world.actOnBed(6);
        world.actOnBed(8);
      }
      if (d === 4) {
        world.selectSeed('dewcress');
        world.actOnBed(3);
        world.actOnBed(7);
      }
      if (d === 5) {
        world.selectSeed('frost_beet');
        world.actOnBed(9);
        world.selectSeed('dewcress');
        world.actOnBed(10);
      }
      world.selectTool('can');
      world.refillCan();
      for (let b = 0; b < 12; b += 1) {
        if (world.state.beds[b].crop && !world.state.beds[b].crop.mature) {
          world.actOnBed(b);
        }
      }
      world.endDay();
    }

    world.selectTool('basket');
    world.actOnBed(3);
    world.actOnBed(6);
    world.actOnBed(1);
    world.selectSeed('amber_squash');
    world.actOnBed(11);
    world.selectTool('can');
    world.moveGardenerToBed(10);
    settlePopups(world, 1.6);

    world.actOnBed(10);
    for (let i = 0; i < 8; i += 1) world.step(FIXED_STEP);
    ui.sync();
    return;
  }

  simulateToSpringDay4(world);
  ui.sync();
}
