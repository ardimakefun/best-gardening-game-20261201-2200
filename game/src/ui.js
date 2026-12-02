// DOM HUD controller for Cloverstone Garden.
// Synchronizes the Season Calendar strip, In-Hand tool & Water tank, Bed Inspector,
// Harvest Inventory crate, Seed Packet hotbar, and End-of-Day / Market modals.

import {
  CAN_TIERS,
  COMPOST_PRICE,
  SEASON_LENGTH,
  SEASON_META,
  TOOLS,
  UPGRADE_DEFS,
} from './config.js';
import { CROP_LIST, cropsForSeason, getCrop, isCropInSeason } from './crops.js';

function toolSvg(toolId) {
  switch (toolId) {
    case 'can':
      return `<svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
        <path d="M9 14c-4 0-5 7-1 9" fill="none" stroke="#8f451d" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M23 19l9-8" stroke="#d97b38" stroke-width="3.2" stroke-linecap="round"/>
        <ellipse cx="32.5" cy="10" rx="2.3" ry="3.6" transform="rotate(38 32.5 10)" fill="#f2c14e"/>
        <rect x="8" y="13" width="16" height="14" rx="4" fill="#d36e30" stroke="#7c3612" stroke-width="1.6"/>
        <rect x="11" y="13" width="10" height="3" rx="1.5" fill="#f7c479"/>
      </svg>`;
    case 'trowel':
      return `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
        <path d="M8 28l7-7" stroke="#8a5630" stroke-width="4" stroke-linecap="round"/>
        <path d="M14 22l13-14 3 3-9 13z" fill="#cdd9de" stroke="#5b6d75" stroke-width="1.5"/>
      </svg>`;
    case 'basket':
      return `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
        <path d="M10 16c0-6 16-6 16 0" fill="none" stroke="#845728" stroke-width="2.6"/>
        <path d="M6 16h24l-3 12H9z" fill="#c79252" stroke="#784e21" stroke-width="1.6"/>
        <circle cx="14" cy="15" r="3.2" fill="#e65947"/>
        <circle cx="21" cy="15" r="3.4" fill="#63be58"/>
      </svg>`;
    case 'compost':
      return `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
        <rect x="9" y="10" width="18" height="19" rx="4" fill="#73583a" stroke="#47331e" stroke-width="1.6"/>
        <path d="M14 20c2-5 7-5 9-2-3 4-6 5-9 2z" fill="#9cd361"/>
      </svg>`;
    case 'seed':
      return `<svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
        <rect x="10" y="7" width="16" height="22" rx="3" fill="#fff4d2" stroke="#8c673b" stroke-width="1.6"/>
        <circle cx="18" cy="17" r="5" fill="#59b86b"/>
      </svg>`;
    default:
      return '';
  }
}

function weatherSvg(weatherId, marketBonus, festival) {
  if (festival) {
    return `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
      <polygon points="10,2 12.5,7 18,7.8 14,11.6 15,17 10,14.3 5,17 6,11.6 2,7.8 7.5,7" fill="#d9672b" stroke="#85350c" stroke-width="1"/>
    </svg>`;
  }
  if (marketBonus) {
    return `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" fill="#f3c038" stroke="#9b6a08" stroke-width="1.5"/>
      <text x="10" y="13.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#6b4400">g</text>
    </svg>`;
  }
  switch (weatherId) {
    case 'rain':
      return `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <path d="M5 11a3.5 3.5 0 0 1 .4-6.9 4.5 4.5 0 0 1 8.6.8A3 3 0 0 1 15 11z" fill="#7da7c7"/>
        <path d="M7 13l-1.5 4M11 13l-1.5 4M15 13l-1.5 4" stroke="#2c89c9" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`;
    case 'breeze':
      return `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <circle cx="10" cy="7" r="3" fill="#f08bb0"/>
        <circle cx="7" cy="10.5" r="3" fill="#f5a7c2"/>
        <circle cx="13" cy="10.5" r="3" fill="#f5a7c2"/>
        <circle cx="10" cy="10" r="2.2" fill="#ffe169"/>
      </svg>`;
    case 'heatwave':
      return `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <circle cx="10" cy="10" r="5" fill="#ea6a24"/>
        <path d="M10 1v3M10 16v3M1 10h3M16 10h3M3.6 3.6l2.2 2.2M14.2 14.2l2.2 2.2M16.4 3.6l-2.2 2.2M5.8 14.2l-2.2 2.2" stroke="#ea6a24" stroke-width="1.6" stroke-linecap="round"/>
      </svg>`;
    case 'frost':
      return `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <path d="M10 2v16M3 6l14 8M17 6L3 14" stroke="#3f8ec4" stroke-width="1.7" stroke-linecap="round"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <circle cx="10" cy="10" r="4.5" fill="#ebaa23"/>
        <path d="M10 2v2.2M10 15.8V18M2 10h2.2M15.8 10H18M4.3 4.3l1.6 1.6M14.1 14.1l1.6 1.6M15.7 4.3l-1.6 1.6M5.9 14.1l-1.6 1.6" stroke="#d99212" stroke-width="1.5" stroke-linecap="round"/>
      </svg>`;
  }
}

export function createUI(world, actions) {
  const el = {
    body: document.body,
    status: document.getElementById('status'),
    goldPill: document.getElementById('gold-pill'),
    earnedPill: document.getElementById('earned-pill'),
    perkPill: document.getElementById('perk-pill'),
    goalLine: document.getElementById('goal-line'),
    seasonTitle: document.getElementById('season-title'),
    forecastNote: document.getElementById('forecast-note'),
    calendarStrip: document.getElementById('calendar-strip'),
    canTierTag: document.getElementById('can-tier-tag'),
    inHandIcon: document.getElementById('in-hand-icon'),
    inHandName: document.getElementById('in-hand-name'),
    inHandSub: document.getElementById('in-hand-sub'),
    waterText: document.getElementById('water-text'),
    waterFill: document.getElementById('water-fill'),
    inspectorTitle: document.getElementById('inspector-bed-title'),
    inspectorFamily: document.getElementById('inspector-family'),
    bedInspector: document.getElementById('bed-inspector'),
    harvestTotal: document.getElementById('harvest-total-count'),
    harvestList: document.getElementById('harvest-list'),
    crateValue: document.getElementById('crate-value'),
    toolBelt: document.getElementById('tool-belt'),
    seedStrip: document.getElementById('seed-strip'),
    btnMarket: document.getElementById('btn-market'),
    btnEndDay: document.getElementById('btn-end-day'),
    btnSound: document.getElementById('btn-sound'),
    btnAlmanac: document.getElementById('btn-almanac'),
    btnRefill: document.getElementById('btn-refill'),
    btnShip: document.getElementById('btn-ship'),
    modalBackdrop: document.getElementById('modal-backdrop'),
    modalCard: document.getElementById('modal-card'),
  };

  let activeModal = null; // null | 'title' | 'summary' | 'market'
  let modalPlacement = 'center'; // 'center' | 'side'

  function announce(msg) {
    el.status.textContent = msg;
  }

  function closeModal() {
    activeModal = null;
    modalPlacement = 'center';
    el.modalBackdrop.classList.add('hidden');
    el.modalBackdrop.classList.remove('light-frame');
    el.modalCard.classList.remove('compact-sheet');
  }

  function openModal(kind, placement = 'center') {
    activeModal = kind;
    modalPlacement = placement;
    el.modalBackdrop.classList.remove('hidden');
    el.modalBackdrop.classList.toggle('light-frame', placement === 'side');
    el.modalCard.classList.toggle('compact-sheet', placement === 'side');
    renderModal();
  }

  function renderModal() {
    if (!activeModal) return;
    const s = world.state;

    if (activeModal === 'title') {
      const hasSave = actions.hasSavedRun();
      el.modalCard.innerHTML = `
        <h1 class="modal-title">Cloverstone Garden</h1>
        <p class="modal-sub">
          Tend 12 terraced loam beds across Vernal Bloom, Suncrest, and Amberfall.
          Balance fast 2-day greens with 6-day heirloom harvests, watch the Season Calendar
          for rain and Market Days, and rotate crop families to grow ★ prize produce.
        </p>
        <div class="controls-row">
          <span><span class="kbd">WASD / Arrows</span> Move</span>
          <span><span class="kbd">Click / Space</span> Use Tool</span>
          <span><span class="kbd">1–5</span> Tools</span>
          <span><span class="kbd">R</span> Refill Can</span>
          <span><span class="kbd">M</span> Market</span>
          <span><span class="kbd">N</span> End Day</span>
        </div>
        <div class="modal-footer">
          ${hasSave ? '<button class="btn" id="m-continue">Continue Garden</button>' : ''}
          <button class="btn btn-primary" id="m-start">Start Gardening</button>
        </div>
      `;
      document.getElementById('m-start')?.addEventListener('click', () => {
        actions.startNewGame();
        closeModal();
      });
      document.getElementById('m-continue')?.addEventListener('click', () => {
        actions.continueGame();
        closeModal();
      });
      return;
    }

    if (activeModal === 'summary') {
      const sum = s.lastSummary;
      if (!sum) {
        closeModal();
        return;
      }
      const transHtml = sum.seasonTransition
        ? `<div class="summary-tile" style="grid-column:span 2;background:#fff7d6;border-color:#d1921e;">
             <strong>${sum.seasonTransition.rank} Ribbon Earned! (+${sum.seasonTransition.bonus}g)</strong>
             Welcome to ${sum.seasonTransition.to}! Received 2x starter ${sum.seasonTransition.giftSeed} packets.
           </div>`
        : '';
      el.modalCard.innerHTML = `
        <h2 class="modal-title">Dawn of Day ${sum.newDay} · ${sum.newSeasonName}</h2>
        <p class="modal-sub">
          Day ${sum.endedDay} (${sum.endedSeasonName}) closed cleanly.
          Today's forecast: <strong>${sum.weatherArrived.name}</strong>${sum.marketToday ? ' · <strong>Market Day (+35% Crate Value!)</strong>' : ''}.
          ${sum.rainRefilled ? 'Overnight rain watered every bed and refilled your Rain Well.' : ''}
        </p>
        <div class="summary-grid">
          ${transHtml}
          <div class="summary-tile"><strong>${sum.cropsGrown}</strong>Crops grew overnight</div>
          <div class="summary-tile"><strong>${sum.cropsReady}</strong>Newly ripe to harvest</div>
          <div class="summary-tile"><strong>${sum.moistureCarried} / 12</strong>Beds kept soil moisture</div>
          <div class="summary-tile"><strong>${sum.cropsThirsty}</strong>Beds paused (thirsty)</div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-amber" id="m-open-market">Visit Market [M]</button>
          <button class="btn btn-primary" id="m-wake">Begin Day ${sum.newDay} [Space]</button>
        </div>
      `;
      document.getElementById('m-wake')?.addEventListener('click', () => closeModal());
      document.getElementById('m-open-market')?.addEventListener('click', () => openModal('market', modalPlacement));
      return;
    }

    if (activeModal === 'almanac') {
      const rows = CROP_LIST.map((c) => `
        <div class="market-row">
          <div class="market-info">
            <strong>
              <span class="crop-swatch" style="display:inline-block;background:${c.accent};margin-right:4px;"></span>
              ${c.name} · <span style="color:#63503d;font-weight:600;">${c.family}</span>
            </strong>
            <span style="font-size:11px;color:#63503d;">${c.tip}</span>
          </div>
          <div style="text-align:right;font-size:11px;white-space:nowrap;">
            <strong>${c.growDays}d${c.regrowDays ? `+${c.regrowDays}d` : ''}</strong><br>
            <span>${c.seasons.join(', ')}</span>
          </div>
        </div>
      `).join('');
      el.modalCard.innerHTML = `
        <h2 class="modal-title">Botanical Almanac & Field Guide</h2>
        <p class="modal-sub">
          Water & soil carry between days. Rotate botanical families (leaf → root → vine/bloom/fruit)
          for <strong>+★ quality</strong> (+30% to +65% sell price), hold produce for <strong>Market Day (+35%)</strong>,
          and click-and-drag across beds to water or sow smoothly.
        </p>
        <div class="controls-row">
          <span><span class="kbd">WASD/Arrows</span> Move</span>
          <span><span class="kbd">Click/Drag/Space</span> Act</span>
          <span><span class="kbd">1–5</span> Tools</span>
          <span><span class="kbd">Q/E</span> Cycle Seed</span>
          <span><span class="kbd">R</span> Refill</span>
          <span><span class="kbd">B</span> Ship</span>
          <span><span class="kbd">M</span> Market</span>
          <span><span class="kbd">N</span> End Day</span>
        </div>
        <div class="market-list">${rows}</div>
        <div class="modal-footer">
          <button class="btn btn-primary" id="m-close-almanac">Back to Garden [Esc]</button>
        </div>
      `;
      document.getElementById('m-close-almanac')?.addEventListener('click', () => closeModal());
      return;
    }

    if (activeModal === 'market') {
      const seasonal = cropsForSeason(s.season);
      const other = CROP_LIST.filter((c) => !c.seasons.includes(s.season));
      const nextCan = CAN_TIERS[s.canTier + 1];

      const renderSeedRow = (crop) => {
        const inSeason = isCropInSeason(crop, s.season);
        const owned = s.seeds[crop.id] ?? 0;
        const canBuy1 = s.gold >= crop.seedCost;
        const canBuy5 = s.gold >= crop.seedCost * 5;
        return `
          <div class="market-row" style="padding:4px 8px;${inSeason ? '' : 'opacity:0.65;'}">
            <div class="market-info">
              <strong>
                <span class="crop-swatch" style="display:inline-block;background:${crop.accent};margin-right:4px;"></span>
                ${crop.name}
                <span style="font-weight:600;color:#63503d;">(${crop.growDays}d${crop.regrowDays ? `+${crop.regrowDays}d` : ''} · ${crop.family})</span>
              </strong>
              <span style="font-size:10.5px;color:#63503d;">
                ${inSeason ? 'In Season' : crop.seasons.join(', ')} · Sells ${crop.sellPrice}g · Owned: ${owned}
              </span>
            </div>
            <div class="market-btns">
              <button class="btn btn-small" data-buy-seed="${crop.id}" data-qty="1" ${canBuy1 ? '' : 'disabled'}>+${crop.seedCost}g</button>
              <button class="btn btn-small btn-amber" data-buy-seed="${crop.id}" data-qty="5" ${canBuy5 ? '' : 'disabled'}>5x (${crop.seedCost * 5}g)</button>
            </div>
          </div>
        `;
      };

      const seasonalRows = seasonal.map(renderSeedRow).join('');
      const offSeasonRows = other.map(renderSeedRow).join('');

      const upgradeRows = [
        `<div class="market-row" style="padding:4px 8px;">
          <div class="market-info">
            <strong>Leaf-Mold Compost (Owned: ${s.compost})</strong>
            <span style="font-size:10.5px;color:#63503d;">Rich fertility (+★ quality) & mulch (-1 evap).</span>
          </div>
          <div class="market-btns">
            <button class="btn btn-small btn-primary" data-buy-compost="1" ${s.gold >= COMPOST_PRICE ? '' : 'disabled'}>Buy (${COMPOST_PRICE}g)</button>
          </div>
        </div>`,
        nextCan
          ? `<div class="market-row" style="padding:4px 8px;">
              <div class="market-info">
                <strong>Upgrade: ${nextCan.name}</strong>
                <span style="font-size:10.5px;color:#63503d;">Holds ${nextCan.capacity} water, +${nextCan.moistureAdd} moisture${nextCan.splashNeighbors ? ' + neighbor mist' : ''}.</span>
              </div>
              <div class="market-btns">
                <button class="btn btn-small btn-amber" id="m-buy-can" ${s.gold >= nextCan.cost ? '' : 'disabled'}>${nextCan.cost}g</button>
              </div>
            </div>`
          : '',
        ...Object.values(UPGRADE_DEFS).map((up) => {
          const owned = s.upgrades[up.id];
          return `
            <div class="market-row" style="padding:4px 8px;">
              <div class="market-info">
                <strong>${up.name}</strong>
                <span style="font-size:10.5px;color:#63503d;">${up.desc}</span>
              </div>
              <div class="market-btns">
                ${owned ? '<span class="stat-pill">Owned</span>' : `<button class="btn btn-small btn-amber" data-buy-up="${up.id}" ${s.gold >= up.cost ? '' : 'disabled'}>${up.cost}g</button>`}
              </div>
            </div>
          `;
        }),
      ].join('');

      el.modalCard.innerHTML = `
        <h2 class="modal-title" style="font-size:17px;margin-bottom:3px;">Garden Seed Shed & Upgrades · ${s.gold}g</h2>
        <p class="modal-sub" style="font-size:11.5px;margin-bottom:8px;">
          Days left in ${SEASON_META[s.season].shortName}: <strong>${SEASON_LENGTH - s.day + 1}</strong> · ${seasonal.length} seasonal seeds & upgrades.
        </p>
        <div class="market-list" style="gap:5px;margin-bottom:8px;">${seasonalRows}</div>
        <h3 class="card-title" style="margin:4px 0 6px;font-size:12px;">Soil Amendments & Shed Upgrades</h3>
        <div class="market-list" style="gap:5px;margin-bottom:8px;">${upgradeRows}</div>
        ${modalPlacement === 'side' ? '' : `<h3 class="card-title" style="margin:4px 0 6px;font-size:12px;">Off-Season Seeds</h3><div class="market-list" style="gap:5px;margin-bottom:8px;">${offSeasonRows}</div>`}
        <div class="modal-footer" style="margin-top:6px;">
          <button class="btn btn-small btn-primary" id="m-close-market">Back to Garden [Esc]</button>
        </div>
      `;

      el.modalCard.querySelectorAll('[data-buy-seed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-buy-seed');
          const qty = Number(btn.getAttribute('data-qty'));
          if (world.buySeed(id, qty)) {
            world.selectSeed(id);
            sync();
            renderModal();
          }
        });
      });
      el.modalCard.querySelector('[data-buy-compost]')?.addEventListener('click', () => {
        if (world.buyCompost(1)) {
          sync();
          renderModal();
        }
      });
      document.getElementById('m-buy-can')?.addEventListener('click', () => {
        if (world.buyCanUpgrade()) {
          sync();
          renderModal();
        }
      });
      el.modalCard.querySelectorAll('[data-buy-up]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-buy-up');
          if (world.buyUpgrade(id)) {
            sync();
            renderModal();
          }
        });
      });
      document.getElementById('m-close-market')?.addEventListener('click', () => closeModal());
    }
  }

  function sync() {
    const s = world.state;
    const meta = SEASON_META[s.season];
    const today = world.todayEntry();
    const tomorrow = world.tomorrowEntry();

    el.body.dataset.season = s.season;
    el.goldPill.textContent = `${s.gold}g`;
    el.earnedPill.textContent = `Earned ${s.totalEarned}g`;
    const activePerks = [];
    if (s.ribbons.length > 0) activePerks.push(`${s.ribbons.length}★`);
    if (s.upgrades.beehive) activePerks.push('Bees');
    if (s.upgrades.dripStones) activePerks.push('Drip');
    if (s.upgrades.marketBell) activePerks.push('Bell');
    if (activePerks.length > 0) {
      el.perkPill.style.display = 'inline-flex';
      el.perkPill.textContent = activePerks.join(' · ');
    } else {
      el.perkPill.style.display = 'none';
    }
    el.goalLine.textContent = `${meta.shortName} Y${s.year} · ${s.seasonEarned}/${meta.goalGold}g`;
    el.seasonTitle.textContent = `${meta.name} · Day ${s.day}/${SEASON_LENGTH}`;
    el.forecastNote.textContent = `Today: ${today.weather.name}${today.marketBonus ? ' (+35% Market!)' : ''} · Next: ${tomorrow.weather.name}`;
    el.btnSound.textContent = s.muted ? 'Muted' : 'Sound On';

    // Calendar Strip (all 10 days of current season)
    el.calendarStrip.innerHTML = s.calendar.map((entry) => {
      const cls = ['cal-day'];
      if (entry.day < s.day) cls.push('past');
      if (entry.day === s.day) cls.push('today');
      if (entry.marketBonus) cls.push('market');
      if (entry.festival) cls.push('festival');
      const iconHtml = weatherSvg(entry.weatherId, entry.marketBonus, entry.festival);
      return `
        <div class="${cls.join(' ')}" title="Day ${entry.day}: ${entry.weather.name}${entry.tag ? ` · ${entry.tag}` : ''}">
          <span class="cal-num">D${entry.day}</span>
          <span class="cal-ico">${iconHtml}</span>
          <span class="cal-tag">${entry.tag || 'Clear'}</span>
        </div>
      `;
    }).join('');

    // Left In-Hand Panel
    const canDef = CAN_TIERS[s.canTier];
    const activeTool = TOOLS.find((t) => t.id === s.tool) ?? TOOLS[1];
    el.canTierTag.textContent = canDef.name;
    el.inHandIcon.innerHTML = toolSvg(s.tool);
    if (s.tool === 'seed') {
      const selCrop = getCrop(s.selectedSeed);
      el.inHandName.textContent = selCrop ? `${selCrop.name} Seeds` : 'Seed Packet';
      el.inHandSub.textContent = `Owned: ${s.seeds[s.selectedSeed] ?? 0} · ${selCrop?.growDays ?? 2}d grow`;
    } else if (s.tool === 'can') {
      el.inHandName.textContent = canDef.name;
      el.inHandSub.textContent = s.water > 0 ? 'Pouring ready · Click bed' : 'Empty! Click Well [R]';
    } else {
      el.inHandName.textContent = activeTool.name;
      el.inHandSub.textContent = activeTool.hint.split('·')[0].trim();
    }

    el.waterText.textContent = `${s.water} / ${s.maxWater}`;
    el.waterFill.style.width = `${Math.round((s.water / s.maxWater) * 100)}%`;

    // Bed Inspector (hovered bed or keyboard-focused cursorBed)
    const inspectId = s.hoverBed >= 0 ? s.hoverBed : s.cursorBed;
    const bed = s.beds[inspectId];
    if (bed) {
      el.inspectorTitle.textContent = `Bed #${bed.id + 1}`;
      const soilLabel = bed.mulched ? 'Mulched' : bed.fertility >= 3 ? 'Enriched' : bed.fertility === 2 ? 'Rich Loam' : 'Tired';
      el.inspectorFamily.textContent = soilLabel;
      const drops = [0, 1, 2].map((d) => `<span class="drop-dot ${d < bed.moisture ? 'on' : ''}"></span>`).join('');
      let cropHtml = '<div>Status: <strong>Fallow</strong> (ready to sow)</div>';
      if (bed.weed) {
        cropHtml = '<div>Status: <strong>Wild Weed</strong> (clear [1] for +1 Compost)</div>';
      } else if (!bed.tilled) {
        cropHtml = '<div>Status: <strong>Untilled</strong> (use Trowel [1])</div>';
      } else if (bed.crop) {
        const crop = getCrop(bed.crop.id);
        if (bed.crop.wilted) {
          cropHtml = `<div><strong>${crop?.name ?? 'Crop'}</strong> · Wilted (clear [1])</div>`;
        } else if (bed.crop.mature) {
          cropHtml = `<div><strong style="color:#36782e;">${crop.name} · RIPE!</strong></div><div>Click or [3] to harvest</div>`;
        } else {
          const left = crop.growDays - bed.crop.progress;
          const watered = bed.moisture >= crop.waterNeed;
          cropHtml = `
            <div><strong>${crop.name}</strong> (${bed.crop.progress}/${crop.growDays}d)</div>
            <div>${watered ? `Grows overnight (${left}d left)` : '<strong style="color:#a3491b;">Needs Water!</strong>'}</div>
          `;
        }
      }
      el.bedInspector.innerHTML = `
        <div class="inspector-row"><span>Moisture</span><span class="drop-row">${drops}</span></div>
        ${bed.lastFamily ? `<div class="inspector-row"><span>Prev Family</span><span>${bed.lastFamily}</span></div>` : ''}
        ${cropHtml}
      `;
    }

    // Right Harvest Inventory Panel
    const stacks = Object.values(s.harvest);
    const totalCount = stacks.reduce((sum, st) => sum + st.count, 0);
    const marketMult = today.marketBonus ? 1.35 : 1.0;
    const totalVal = stacks.reduce((sum, st) => sum + Math.round(st.count * st.unitPrice * marketMult), 0);
    el.harvestTotal.textContent = `${totalCount} item${totalCount === 1 ? '' : 's'}`;
    el.crateValue.textContent = `${totalVal}g${today.marketBonus ? ' (+35%)' : ''}`;

    if (stacks.length === 0) {
      el.harvestList.innerHTML = '<div class="harvest-empty">Harvest ripe crops to fill your crate for market.</div>';
    } else {
      el.harvestList.innerHTML = stacks.map((st) => {
        const crop = getCrop(st.cropId);
        const stars = st.stars === 2 ? '★★' : st.stars === 1 ? '★' : '';
        const val = Math.round(st.count * st.unitPrice * marketMult);
        return `
          <div class="harvest-row">
            <span class="harvest-name">
              <span class="crop-swatch" style="background:${crop?.accent ?? '#6c6'}"></span>
              <span>${crop?.name ?? st.cropId} ${stars}</span>
            </span>
            <span><strong>×${st.count}</strong> · ${val}g</span>
          </div>
        `;
      }).join('');
    }

    // Bottom Tool Belt
    el.toolBelt.innerHTML = TOOLS.map((tool) => {
      let sub = '';
      if (tool.id === 'can') sub = `${s.water}/${s.maxWater}`;
      else if (tool.id === 'compost') sub = `×${s.compost}`;
      else if (tool.id === 'basket') sub = totalCount > 0 ? `×${totalCount}` : '';
      return `
        <button class="tool-btn ${s.tool === tool.id ? 'active' : ''}" data-tool="${tool.id}" title="${tool.hint}">
          <span class="key-cap">${tool.key}</span>
          ${toolSvg(tool.id)}
          <span class="tool-label">${tool.name}</span>
          ${sub ? `<span class="tool-sub">${sub}</span>` : ''}
        </button>
      `;
    }).join('');

    el.toolBelt.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        world.selectTool(btn.getAttribute('data-tool'));
        sync();
      });
    });

    // Bottom Seed Inventory Strip (in-season crops + any owned out-of-season packets)
    const visibleSeeds = CROP_LIST
      .filter((c) => isCropInSeason(c, s.season) || (s.seeds[c.id] ?? 0) > 0)
      .sort((a, b) => Number(isCropInSeason(b, s.season)) - Number(isCropInSeason(a, s.season)))
      .slice(0, 5);
    el.seedStrip.innerHTML = visibleSeeds.map((crop, idx) => {
      const count = s.seeds[crop.id] ?? 0;
      const active = s.tool === 'seed' && s.selectedSeed === crop.id;
      const classes = ['seed-packet'];
      if (active) classes.push('active');
      if (count === 0) classes.push('out');
      const shortcut = idx < 4 ? `[${6 + idx}] ` : '';
      return `
        <button class="${classes.join(' ')}" data-seed="${crop.id}" title="${crop.tip}">
          <div class="seed-top">
            <span class="seed-name"><span class="crop-swatch" style="display:inline-block;background:${crop.accent};margin-right:4px;"></span>${crop.name}</span>
            <span class="seed-count">×${count}</span>
          </div>
          <div class="seed-meta">
            <span>${shortcut}${crop.growDays}d${crop.regrowDays ? `+${crop.regrowDays}d` : ''} · ${crop.family}</span>
            <span>${crop.sellPrice}g</span>
          </div>
        </button>
      `;
    }).join('');

    el.seedStrip.querySelectorAll('[data-seed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cropId = btn.getAttribute('data-seed');
        world.selectSeed(cropId);
        sync();
      });
    });
  }

  // Static button bindings
  el.btnMarket.addEventListener('click', () => {
    if (activeModal === 'market') closeModal();
    else openModal('market');
  });
  el.btnEndDay.addEventListener('click', () => {
    actions.endDay();
  });
  el.btnSound.addEventListener('click', () => {
    actions.toggleMute();
  });
  el.btnAlmanac.addEventListener('click', () => {
    if (activeModal === 'almanac') closeModal();
    else openModal('almanac');
  });
  el.btnRefill.addEventListener('click', () => {
    world.refillCan();
    sync();
  });
  el.btnShip.addEventListener('click', () => {
    world.shipHarvest();
    sync();
  });

  el.modalBackdrop.addEventListener('click', (ev) => {
    if (ev.target === el.modalBackdrop && activeModal !== 'title') {
      closeModal();
    }
  });

  return {
    sync,
    openModal,
    closeModal,
    isModalOpen: () => activeModal !== null,
    getActiveModal: () => activeModal,
    announce,
  };
}
