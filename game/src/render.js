// Main Canvas 2D renderer for Cloverstone Garden.
// Paints the seasonal terraced meadow, 12 raised cedar garden beds with soil
// moisture/fertility cues, Rain Well, Market Crate, multi-stage plants, and
// the gardener actively holding and pouring the copper watering can.

import { GRID_COLS, GRID_ROWS, SEASON_META } from './config.js';
import { getCrop } from './crops.js';
import { drawBedCrop, drawBedWeed } from './plants.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function computeLayout(width, height) {
  const safeTop = 104;
  const safeBottom = 148;
  const safeSide = 216;
  const availW = Math.max(460, width - safeSide * 2);
  const availH = Math.max(280, height - safeTop - safeBottom);

  const gapX = 18;
  const gapY = 20;
  const bedW = Math.min(144, Math.floor((availW - gapX * (GRID_COLS - 1)) / GRID_COLS));
  const bedH = Math.min(118, Math.floor((availH - gapY * (GRID_ROWS - 1)) / GRID_ROWS));
  const gridW = bedW * GRID_COLS + gapX * (GRID_COLS - 1);
  const gridH = bedH * GRID_ROWS + gapY * (GRID_ROWS - 1);

  const startX = Math.round((width - gridW) / 2);
  const startY = Math.round(safeTop + (availH - gridH) / 2);

  return {
    width,
    height,
    bedW,
    bedH,
    gapX,
    gapY,
    gridW,
    gridH,
    startX,
    startY,
    well: {
      x: startX - 96,
      y: startY + gridH * 0.5 - 38,
      w: 72,
      h: 84,
    },
    crate: {
      x: startX + gridW + 24,
      y: startY + gridH * 0.5 - 38,
      w: 76,
      h: 82,
    },
  };
}

export function bedBounds(layout, col, row) {
  return {
    x: layout.startX + col * (layout.bedW + layout.gapX),
    y: layout.startY + row * (layout.bedH + layout.gapY),
    w: layout.bedW,
    h: layout.bedH,
  };
}

export function screenToTarget(px, py, width, height) {
  const layout = computeLayout(width, height);
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      const b = bedBounds(layout, col, row);
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h + 10) {
        return { kind: 'bed', id: row * GRID_COLS + col };
      }
    }
  }
  const { well, crate } = layout;
  if (px >= well.x - 10 && px <= well.x + well.w + 10 && py >= well.y - 10 && py <= well.y + well.h + 16) {
    return { kind: 'well' };
  }
  if (px >= crate.x - 10 && px <= crate.x + crate.w + 10 && py >= crate.y - 10 && py <= crate.y + crate.h + 16) {
    return { kind: 'crate' };
  }
  return null;
}

function drawMeadowBackdrop(ctx, layout, state, meta, today) {
  const { width, height } = layout;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, meta.skyTop);
  sky.addColorStop(0.24, meta.skyBottom);
  sky.addColorStop(0.28, meta.grassA);
  sky.addColorStop(1, meta.grassB);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Rolling distant orchard hills & trees behind garden wall
  const horizonY = layout.startY - 34;
  ctx.fillStyle = state.season === 'autumn' ? '#b89a56' : '#8bbf75';
  ctx.beginPath();
  ctx.moveTo(0, horizonY - 14);
  for (let x = 0; x <= width + 80; x += 120) {
    ctx.quadraticCurveTo(x + 60, horizonY - 46 - ((x * 7) % 18), x + 120, horizonY - 14);
  }
  ctx.lineTo(width, horizonY);
  ctx.lineTo(0, horizonY);
  ctx.closePath();
  ctx.fill();

  const canopyColor = state.season === 'autumn' ? '#cf7636' : state.season === 'summer' ? '#4d8e41' : '#65ad56';
  const blossomColor = state.season === 'spring' ? '#f8c3d4' : state.season === 'autumn' ? '#e69f42' : '#7ac45d';
  for (const tx of [75, 195, width - 210, width - 85]) {
    ctx.fillStyle = '#735032';
    ctx.fillRect(tx - 4, horizonY - 36, 8, 22);
    ctx.fillStyle = canopyColor;
    ctx.beginPath();
    ctx.arc(tx, horizonY - 44, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = blossomColor;
    ctx.beginPath();
    ctx.arc(tx - 8, horizonY - 49, 11, 0, Math.PI * 2);
    ctx.arc(tx + 9, horizonY - 45, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sunlit stone garden wall along horizon
  ctx.fillStyle = '#c8bea7';
  ctx.fillRect(0, horizonY - 16, width, 16);
  ctx.fillStyle = '#9c9078';
  ctx.fillRect(0, horizonY, width, 5);
  for (let x = 8; x < width; x += 56) {
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(x, horizonY - 14, 48, 10);
  }

  // Cobblestone terrace courtyard behind beds
  const pad = 28;
  const cx = layout.startX - pad - 82;
  const cy = layout.startY - pad;
  const cw = layout.gridW + pad * 2 + 164;
  const ch = layout.gridH + pad * 2 + 12;
  roundRect(ctx, cx, cy, cw, ch, 24);
  ctx.fillStyle = meta.pathFill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = meta.pathEdge;
  ctx.stroke();

  // Warm flagstone paving pattern & sunlit terrace borders
  ctx.strokeStyle = 'rgba(130, 112, 82, 0.16)';
  ctx.lineWidth = 1.5;
  for (let py = cy + 36; py < cy + ch - 20; py += 44) {
    ctx.beginPath();
    ctx.moveTo(cx + 18, py);
    ctx.lineTo(cx + cw - 18, py);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 250, 236, 0.24)';
  for (let i = 0; i < 18; i += 1) {
    const sx = layout.startX - 72 + ((i * 93) % (layout.gridW + 144));
    const sy = layout.startY - 14 + ((i * 59) % (layout.gridH + 18));
    roundRect(ctx, sx, sy, 28, 15, 5);
    ctx.fill();
  }

  // Corner terracotta flower pots framing the garden terrace
  const potBloom = state.season === 'spring' ? '#f598b6' : state.season === 'summer' ? '#f7c844' : '#df6c32';
  for (const [px, py] of [
    [cx + 22, cy + 20],
    [cx + cw - 22, cy + 20],
    [cx + 22, cy + ch - 22],
    [cx + cw - 22, cy + ch - 22],
  ]) {
    ctx.fillStyle = 'rgba(30, 24, 14, 0.22)';
    ctx.beginPath();
    ctx.ellipse(px, py + 9, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b9643c';
    roundRect(ctx, px - 9, py - 4, 18, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#539e46';
    ctx.beginPath();
    ctx.arc(px, py - 7, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = potBloom;
    ctx.beginPath();
    ctx.arc(px - 4, py - 9, 3.6, 0, Math.PI * 2);
    ctx.arc(px + 4, py - 7, 3.6, 0, Math.PI * 2);
    ctx.arc(px, py - 12, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft angled golden morning sunbeams across terrace
  if (today.weatherId !== 'rain') {
    ctx.save();
    const beamGrad = ctx.createLinearGradient(layout.startX, 0, layout.startX + 420, layout.height);
    beamGrad.addColorStop(0, 'rgba(255, 248, 204, 0.14)');
    beamGrad.addColorStop(1, 'rgba(255, 248, 204, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(layout.startX - 40, 0);
    ctx.lineTo(layout.startX + 260, 0);
    ctx.lineTo(layout.startX + 540, layout.height);
    ctx.lineTo(layout.startX + 180, layout.height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Seasonal blossom / grass tufts framing outer meadow
  const flowerHue = state.season === 'spring' ? '#f7b2c4' : state.season === 'summer' ? '#f8d25a' : '#df7b42';
  for (let i = 0; i < 18; i += 1) {
    const fx = ((i * 97 + 40) % (width - 80)) + 40;
    const fy = i % 2 === 0 ? layout.startY - 22 : layout.startY + layout.gridH + 34 + (i % 3) * 16;
    if (fy > height - 155) continue;
    ctx.fillStyle = 'rgba(42, 74, 34, 0.32)';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 4, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e8c3f';
    ctx.fillRect(fx - 1, fy - 4, 2, 7);
    ctx.fillStyle = flowerHue;
    ctx.beginPath();
    ctx.arc(fx, fy - 6, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Weather tinting
  if (today.weatherId === 'rain') {
    ctx.fillStyle = 'rgba(54, 86, 118, 0.14)';
    ctx.fillRect(0, 0, width, height);
  } else if (today.weatherId === 'heatwave') {
    ctx.fillStyle = 'rgba(255, 196, 86, 0.09)';
    ctx.fillRect(0, 0, width, height);
  }
}

function drawRainWell(ctx, layout, state, isHover) {
  const { x, y, w, h } = layout.well;
  ctx.save();
  if (isHover) {
    ctx.shadowColor = '#7be0ff';
    ctx.shadowBlur = 14;
  }

  // Stone base cylinder
  ctx.fillStyle = '#8b877e';
  roundRect(ctx, x + 6, y + 26, w - 12, h - 26, 12);
  ctx.fill();
  ctx.fillStyle = '#a8a296';
  roundRect(ctx, x + 2, y + 20, w - 4, 18, 9);
  ctx.fill();

  // Water pool surface
  ctx.fillStyle = '#3a9cd1';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + 29, w * 0.36, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fe7ff';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.46, y + 28, w * 0.16, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Timber roof posts & shingle gable
  ctx.fillStyle = '#6f4e32';
  ctx.fillRect(x + 10, y + 4, 5, 24);
  ctx.fillRect(x + w - 15, y + 4, 5, 24);
  ctx.fillStyle = '#8d5b3a';
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 8);
  ctx.lineTo(x + w * 0.5, y - 12);
  ctx.lineTo(x + w + 2, y + 8);
  ctx.closePath();
  ctx.fill();

  // Clean label pill beneath well
  ctx.shadowBlur = 0;
  ctx.fillStyle = isHover ? '#1e4d68' : 'rgba(38, 32, 24, 0.78)';
  roundRect(ctx, x - 2, y + h + 6, w + 4, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#eaf8ff';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Refill [R]', x + w * 0.5, y + h + 21);
  ctx.restore();
}

function drawShippingCrate(ctx, layout, state, isHover) {
  const { x, y, w, h } = layout.crate;
  const stacks = Object.values(state.harvest);
  const totalCount = stacks.reduce((sum, s) => sum + s.count, 0);

  ctx.save();
  if (isHover) {
    ctx.shadowColor = '#ffd257';
    ctx.shadowBlur = 14;
  }

  // Timber shipping box with striped market awning
  ctx.fillStyle = '#6f4725';
  ctx.fillRect(x + 4, y - 6, 4, 28);
  ctx.fillRect(x + w - 8, y - 6, 4, 28);
  for (let s = 0; s < 5; s += 1) {
    ctx.fillStyle = s % 2 === 0 ? '#d86634' : '#fbf1d7';
    ctx.fillRect(x - 2 + s * ((w + 4) / 5), y - 14, (w + 4) / 5 + 0.5, 11);
  }
  ctx.fillStyle = '#915e35';
  roundRect(ctx, x, y + 20, w, h - 20, 8);
  ctx.fill();
  ctx.fillStyle = '#b47a47';
  roundRect(ctx, x + 4, y + 24, w - 8, 12, 4);
  ctx.fill();
  roundRect(ctx, x + 4, y + 42, w - 8, 12, 4);
  ctx.fill();
  roundRect(ctx, x + 4, y + 60, w - 8, 12, 4);
  ctx.fill();

  // Harvested crops peeking out of the crate
  let idx = 0;
  for (const s of stacks.slice(0, 4)) {
    const crop = getCrop(s.cropId);
    if (!crop) continue;
    const cx = x + 16 + idx * 14;
    const cy = y + 18 - (idx % 2) * 3;
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5bb558';
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy - 7, 4, 2.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    idx += 1;
  }

  // Market Bell on post if upgraded
  if (state.upgrades.marketBell) {
    ctx.fillStyle = '#5f432b';
    ctx.fillRect(x + w - 12, y - 6, 4, 28);
    ctx.fillStyle = '#f2bd3d';
    ctx.beginPath();
    ctx.arc(x + w - 10, y - 5, 6.5, Math.PI, 0);
    ctx.lineTo(x + w - 3, y + 3);
    ctx.lineTo(x + w - 17, y + 3);
    ctx.closePath();
    ctx.fill();
  }

  ctx.shadowBlur = 0;
  ctx.fillStyle = totalCount > 0 ? '#7a4510' : 'rgba(38, 32, 24, 0.78)';
  roundRect(ctx, x - 4, y + h + 6, w + 8, 22, 8);
  ctx.fill();
  ctx.fillStyle = totalCount > 0 ? '#ffefb5' : '#eee5d5';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(totalCount > 0 ? `Ship (${totalCount}) [B]` : 'Market Crate', x + w * 0.5, y + h + 21);
  ctx.restore();
}

function drawGardenBed(ctx, bed, bounds, state, isCursor, isHover) {
  const { x, y, w, h } = bounds;
  ctx.save();

  // Raised bed shadow & cedar timber front face
  ctx.fillStyle = 'rgba(30, 24, 14, 0.22)';
  roundRect(ctx, x + 2, y + 9, w, h, 14);
  ctx.fill();

  ctx.fillStyle = '#734b2a';
  roundRect(ctx, x, y + 6, w, h, 13);
  ctx.fill();

  // Cedar top rim
  ctx.fillStyle = '#9c683d';
  roundRect(ctx, x, y, w, h - 4, 13);
  ctx.fill();

  // Optional Moss Drip Stones trim
  if (state.upgrades.dripStones) {
    ctx.fillStyle = '#78916b';
    for (let sx = x + 12; sx < x + w - 10; sx += 22) {
      ctx.beginPath();
      ctx.arc(sx, y + 4, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soil inset based on moisture (0: dry dusty, 1: damp, 2: moist dark, 3: glistening wet)
  const pad = 8;
  const soilX = x + pad;
  const soilY = y + pad;
  const soilW = w - pad * 2;
  const soilH = h - pad * 2 - 6;

  const soilColors = ['#a6815b', '#7b5538', '#563925', '#3e2718'];
  ctx.fillStyle = soilColors[bed.moisture] ?? soilColors[0];
  roundRect(ctx, soilX, soilY, soilW, soilH, 8);
  ctx.fill();

  // Tilled ridges or dry crack cue
  if (bed.tilled) {
    ctx.fillStyle = bed.moisture >= 2 ? 'rgba(20, 12, 6, 0.25)' : 'rgba(255, 232, 198, 0.14)';
    for (let ry = soilY + 12; ry < soilY + soilH - 8; ry += 14) {
      roundRect(ctx, soilX + 7, ry, soilW - 14, 4, 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(130, 145, 76, 0.25)';
    roundRect(ctx, soilX, soilY, soilW, soilH, 8);
    ctx.fill();
  }

  // Mulch straw flecks when composted
  if (bed.mulched) {
    ctx.fillStyle = '#dcb96a';
    for (let i = 0; i < 6; i += 1) {
      const mx = soilX + 12 + ((i * 23 + bed.id * 11) % (soilW - 24));
      const my = soilY + 10 + ((i * 19 + bed.id * 7) % (soilH - 20));
      ctx.fillRect(mx, my, 6, 2);
    }
  }

  // Pulse highlight & water ripple on recent water/plant/harvest
  if (bed.pulse > 0) {
    const alpha = Math.min(0.55, bed.pulse);
    ctx.strokeStyle = bed.pulseKind === 'water'
      ? `rgba(116, 218, 255, ${alpha * 1.6})`
      : `rgba(255, 229, 122, ${alpha * 1.6})`;
    ctx.lineWidth = 3;
    roundRect(ctx, soilX + 2, soilY + 2, soilW - 4, soilH - 4, 7);
    ctx.stroke();

    if (bed.pulseKind === 'water') {
      const ripple = 1 - bed.pulse / 0.55;
      ctx.strokeStyle = `rgba(166, 238, 255, ${(1 - ripple) * 0.75})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, y + h * 0.58, 12 + ripple * 28, 5 + ripple * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Active cursor / hover brackets
  if (isCursor || isHover) {
    ctx.strokeStyle = isHover ? '#fff7be' : 'rgba(255, 248, 210, 0.85)';
    ctx.lineWidth = isHover ? 3 : 2.2;
    roundRect(ctx, x - 2, y - 2, w + 4, h + 2, 14);
    ctx.stroke();
  }

  // Draw weed or multi-stage botanical crop centered in bed
  const cx = x + w * 0.5;
  const cy = y + h * 0.54;
  if (bed.weed) {
    drawBedWeed(ctx, cx, cy, state.time);
  } else if (bed.crop) {
    drawBedCrop(ctx, bed, cx, cy, state.time);
  }

  // Tiny crisp status indicators along front cedar lip: moisture droplets + growth pips
  const lipY = y + h - 9;
  for (let d = 0; d < 3; d += 1) {
    ctx.fillStyle = d < bed.moisture ? '#72d9ff' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(x + 14 + d * 9, lipY, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  if (bed.crop && bed.crop.wilted) {
    ctx.fillStyle = '#5a2d21';
    roundRect(ctx, x + w - 50, y - 5, 46, 15, 7);
    ctx.fill();
    ctx.fillStyle = '#ffd6ba';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WILTED', x + w - 27, y + 6);
  } else if (bed.crop && !bed.crop.wilted) {
    const crop = getCrop(bed.crop.id);
    if (crop) {
      const pipCount = Math.min(6, crop.growDays);
      for (let p = 0; p < pipCount; p += 1) {
        const filled = p < bed.crop.progress;
        ctx.fillStyle = bed.crop.mature ? '#ffe066' : filled ? '#9be564' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(x + w - 14 - (pipCount - 1 - p) * 7.5, lipY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (bed.crop.mature) {
        ctx.fillStyle = '#3f2c12';
        roundRect(ctx, x + w - 42, y - 5, 38, 15, 7);
        ctx.fill();
        ctx.fillStyle = '#ffec8b';
        ctx.font = '700 9.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RIPE', x + w - 23, y + 6);
      }
    }
  }

  ctx.restore();
}

function drawWateringCan(ctx, tiltAngle, pouring, time) {
  // Gleaming copper watering can held visibly in gardener's hands
  ctx.save();
  ctx.rotate(tiltAngle);

  // Back curved handle
  ctx.strokeStyle = '#6c2f11';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(-9, -4, 10, Math.PI * 0.55, Math.PI * 1.7);
  ctx.stroke();

  // Long copper spout + brass rose sprinkler head
  ctx.strokeStyle = '#6c2f11';
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(7, 2);
  ctx.lineTo(24, -9);
  ctx.stroke();

  ctx.strokeStyle = '#e5873e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(7, 2);
  ctx.lineTo(24, -9);
  ctx.stroke();

  ctx.fillStyle = '#f6c854';
  ctx.strokeStyle = '#6c2f11';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(26, -10, 3.8, 6, 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Copper tank body with warm outline
  const bodyGrad = ctx.createLinearGradient(-10, -9, 11, 9);
  bodyGrad.addColorStop(0, '#f39c52');
  bodyGrad.addColorStop(0.55, '#cf6a2d');
  bodyGrad.addColorStop(1, '#8c3d16');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, -10, -8, 21, 17, 5);
  ctx.fill();
  ctx.strokeStyle = '#5e270b';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Top rim highlight
  ctx.fillStyle = '#fbd08b';
  ctx.fillRect(-7, -8, 14, 3.2);

  // Shimmering water stream pouring out of the rose nozzle!
  if (pouring) {
    ctx.strokeStyle = 'rgba(130, 228, 255, 0.92)';
    ctx.lineWidth = 2.4;
    for (let s = 0; s < 3; s += 1) {
      const wave = Math.sin(time * 24 + s * 2) * 1.6;
      ctx.beginPath();
      ctx.moveTo(28, -9 + s * 2.2);
      ctx.quadraticCurveTo(35, 3 + s * 3, 39 + s * 2.5 + wave, 22 + s * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#bdf2ff';
    for (let d = 0; d < 6; d += 1) {
      const dropY = (time * 42 + d * 6.5) % 26;
      ctx.beginPath();
      ctx.arc(30 + d * 2.4, -4 + dropY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawGardener(ctx, layout, state) {
  const g = state.gardener;
  // Stand beside the bed edge so the gardener & watering can never disappear behind tall plants
  const px = layout.startX + g.x * (layout.bedW + layout.gapX) + (g.facing > 0 ? 4 : layout.bedW - 4);
  const py = layout.startY + g.y * (layout.bedH + layout.gapY) + layout.bedH * 0.62;
  const bob = Math.abs(Math.sin(g.walkPhase)) * 3;
  const isPouring = g.actionKind === 'water' || (state.tool === 'can' && g.actionTimer > 0);

  ctx.save();
  ctx.translate(px, py - bob);
  ctx.scale(1.24, 1.24);

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 28, 14, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 22, 17, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(g.facing, 1);

  // Boots
  ctx.fillStyle = '#4e3522';
  roundRect(ctx, -9, 13, 7, 9, 3);
  ctx.fill();
  roundRect(ctx, 2, 13, 7, 9, 3);
  ctx.fill();

  // Cozy gardener tunic & sage botanical apron
  ctx.fillStyle = '#f0e7cf';
  ctx.strokeStyle = '#4c3824';
  ctx.lineWidth = 1.4;
  roundRect(ctx, -11, -12, 22, 27, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4f8b55';
  roundRect(ctx, -8, -4, 16, 19, 4);
  ctx.fill();

  // Head & rosy cheeks
  ctx.fillStyle = '#f5cfb0';
  ctx.beginPath();
  ctx.arc(0, -21, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#382a20';
  ctx.beginPath();
  ctx.arc(4, -22, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232, 128, 118, 0.45)';
  ctx.beginPath();
  ctx.arc(5, -18, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Wide woven straw sunhat with seasonal ribbon
  const ribbon = SEASON_META[state.season].accent;
  ctx.fillStyle = '#e7c97c';
  ctx.beginPath();
  ctx.ellipse(0, -28, 18, 5.5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d9b561';
  roundRect(ctx, -10, -37, 20, 10, 5);
  ctx.fill();
  ctx.fillStyle = ribbon;
  ctx.fillRect(-10, -30, 20, 3);

  // Extended arm & active tool IN HAND!
  ctx.strokeStyle = '#f5cfb0';
  ctx.lineWidth = 4.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -5);
  ctx.lineTo(16, 0);
  ctx.stroke();

  ctx.save();
  ctx.translate(23, 0);
  if (state.tool === 'can' || isPouring) {
    const tilt = isPouring ? 0.55 : 0.14;
    drawWateringCan(ctx, tilt, isPouring, state.time);
  } else if (state.tool === 'trowel') {
    ctx.rotate(-0.4);
    ctx.fillStyle = '#8b5a34';
    ctx.fillRect(-5, 0, 8, 4);
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath();
    ctx.moveTo(3, 2);
    ctx.lineTo(15, -3);
    ctx.lineTo(15, 6);
    ctx.closePath();
    ctx.fill();
  } else if (state.tool === 'basket') {
    ctx.fillStyle = '#b9874c';
    roundRect(ctx, -6, -3, 18, 12, 4);
    ctx.fill();
    ctx.strokeStyle = '#8c612d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(3, -3, 7, Math.PI, 0);
    ctx.stroke();
  } else if (state.tool === 'compost') {
    ctx.fillStyle = '#6c5439';
    roundRect(ctx, -4, -5, 14, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#9dd165';
    ctx.beginPath();
    ctx.arc(3, 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.tool === 'seed') {
    const crop = getCrop(state.selectedSeed);
    ctx.fillStyle = '#fdf4db';
    roundRect(ctx, -4, -7, 13, 16, 2);
    ctx.fill();
    ctx.fillStyle = crop?.accent ?? '#58b368';
    ctx.beginPath();
    ctx.arc(2.5, 1, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawParticlesAndPopups(ctx, layout, state) {
  // Particles (water splashes, soil, compost, coins)
  for (const p of state.particles) {
    const px = layout.startX + p.x * (layout.bedW + layout.gapX) + layout.bedW * 0.5;
    const py = layout.startY + p.y * (layout.bedH + layout.gapY) + layout.bedH * 0.5;
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'water') ctx.fillStyle = '#84e3ff';
    else if (p.kind === 'coin') ctx.fillStyle = '#ffd84d';
    else if (p.kind === 'compost') ctx.fillStyle = '#9dd65f';
    else if (p.kind === 'harvest') ctx.fillStyle = '#ffe582';
    else ctx.fillStyle = '#87603c';
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ambient butterflies & bees
  for (const a of state.ambient) {
    const ax = a.x * layout.width;
    const ay = a.y * (layout.height - 170) + 70 + Math.sin(a.phase) * 10;
    const wing = 2.5 + Math.abs(Math.sin(a.phase * 4)) * 3.5;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.fillStyle = a.kind === 'bee' ? '#f6cf46' : a.hue;
    ctx.beginPath();
    ctx.ellipse(-3, 0, 3.5, wing, -0.3, 0, Math.PI * 2);
    ctx.ellipse(3, 0, 3.5, wing, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rain weather streaks
  const today = state.calendar[state.day - 1];
  if (today?.weatherId === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(182, 228, 255, 0.45)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 42; i += 1) {
      const rx = ((i * 89 + state.time * 160) % (layout.width + 60)) - 30;
      const ry = ((i * 137 + state.time * 420) % (layout.height + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Floating feedback popups
  for (const pop of state.popups) {
    const px = layout.startX + pop.x * (layout.bedW + layout.gapX) + layout.bedW * 0.5;
    const py = layout.startY + pop.y * (layout.bedH + layout.gapY) + 12;
    const alpha = Math.max(0, 1 - pop.age / pop.life);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(26, 22, 16, 0.88)';
    ctx.strokeText(pop.text, px, py);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, px, py);
    ctx.restore();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    return { w, h, dpr };
  }

  function draw(state) {
    const { w, h, dpr } = resize();
    ctx.save();
    ctx.scale(dpr, dpr);

    const layout = computeLayout(w, h);
    const meta = SEASON_META[state.season];
    const today = state.calendar[state.day - 1] ?? state.calendar[0];

    drawMeadowBackdrop(ctx, layout, state, meta, today);
    drawRainWell(ctx, layout, state, state.hoverHotspot === 'well');
    drawShippingCrate(ctx, layout, state, state.hoverHotspot === 'crate');

    // Draw Bee Skep if unlocked
    if (state.upgrades.beehive) {
      const bx = layout.well.x + 12;
      const by = layout.startY - 4;
      ctx.fillStyle = '#e0b04f';
      ctx.beginPath();
      ctx.arc(bx + 18, by + 16, 15, Math.PI, 0);
      ctx.lineTo(bx + 33, by + 26);
      ctx.lineTo(bx + 3, by + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d3e1c';
      ctx.beginPath();
      ctx.arc(bx + 18, by + 22, 4, Math.PI, 0);
      ctx.fill();
    }

    for (let i = 0; i < state.beds.length; i += 1) {
      const bed = state.beds[i];
      const bounds = bedBounds(layout, bed.col, bed.row);
      drawGardenBed(ctx, bed, bounds, state, state.cursorBed === i, state.hoverBed === i);
    }

    drawGardener(ctx, layout, state);
    drawParticlesAndPopups(ctx, layout, state);

    if (state.nightFade > 0) {
      ctx.fillStyle = `rgba(18, 24, 48, ${Math.min(0.68, state.nightFade * 0.68)})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  return { draw };
}
