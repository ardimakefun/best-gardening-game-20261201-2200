// Procedural botanical renderer for all 10 original crops across 4 visual stages:
// Stage 0 (Seeded mound + marker), Stage 1 (Sprout), Stage 2 (Leafy/Budding),
// Stage 3 (Mature harvestable crop with lush silhouette, leaf veins & golden shimmer).

import { getCrop } from './crops.js';

function drawMarkerStick(ctx, x, y, accent) {
  ctx.save();
  ctx.translate(x + 25, y + 6);
  ctx.rotate(0.14);
  ctx.fillStyle = '#d9bd8a';
  ctx.fillRect(-2.2, -19, 4.4, 21);
  ctx.fillStyle = accent;
  ctx.strokeStyle = 'rgba(40, 26, 12, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, -20, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLeaf(ctx, cx, cy, rx, ry, rot, fill, vein) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  if (vein) {
    ctx.strokeStyle = vein;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, ry * 0.72);
    ctx.lineTo(0, -ry * 0.72);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSeedStage(ctx, x, y, crop, sway) {
  ctx.fillStyle = 'rgba(34, 20, 10, 0.48)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 26, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = crop.secondary;
  for (const [ox, oy] of [[-8, 7], [0, 10], [8, 7]]) {
    ctx.beginPath();
    ctx.ellipse(x + ox, y + oy, 3.4, 2.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawMarkerStick(ctx, x, y, crop.accent);
  ctx.fillStyle = '#97db63';
  ctx.beginPath();
  ctx.ellipse(x + sway * 1.2, y + 2, 2.6, 5, sway * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

function drawSproutStage(ctx, x, y, crop, sway) {
  ctx.save();
  ctx.translate(x, y + 9);
  ctx.fillStyle = 'rgba(22, 16, 8, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4c9640';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 2, -11, sway * 3, -20);
  ctx.stroke();

  drawLeaf(ctx, sway * 2.8 - 9, -20, 9.5, 5, -0.45, '#7cd459', '#57a83c');
  drawLeaf(ctx, sway * 2.8 + 9, -20, 9.5, 5, 0.45, '#8ce068', '#57a83c');

  ctx.fillStyle = crop.accent;
  ctx.beginPath();
  ctx.arc(sway * 3, -22, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLeafyMidStage(ctx, x, y, crop, sway) {
  ctx.save();
  ctx.translate(x, y + 10);

  ctx.fillStyle = 'rgba(20, 14, 8, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (crop.family === 'vine') {
    ctx.fillStyle = '#966b41';
    ctx.fillRect(-3.5, -50, 7, 52);
    ctx.fillStyle = '#b48758';
    ctx.fillRect(-14, -40, 28, 4);
    ctx.strokeStyle = '#479444';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.bezierCurveTo(14 + sway, -14, -15 + sway, -28, 7 + sway * 2, -44);
    ctx.stroke();
    for (const [lx, ly, rot] of [[-11, -14, -0.5], [12, -22, 0.45], [-10, -33, -0.4], [10, -41, 0.5]]) {
      drawLeaf(ctx, lx + sway, ly, 9, 5, rot, '#6bc558', '#448f38');
    }
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.arc(8 + sway * 1.4, -45, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.family === 'bloom') {
    ctx.strokeStyle = '#428a3f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway * 2, -18, sway * 3, -36);
    ctx.stroke();
    drawLeaf(ctx, -11 + sway, -16, 6, 14, -0.75, '#55ad4f', '#3d8239');
    drawLeaf(ctx, 11 + sway, -18, 6, 14, 0.75, '#66bf5e', '#3d8239');
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.ellipse(sway * 3, -39, 6, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const colors = ['#489645', '#5db454', '#72cb64', '#55aa4c', '#7fd66f'];
    for (let i = -2; i <= 2; i += 1) {
      drawLeaf(
        ctx,
        i * 8 + sway * 1.4,
        -15 - (2 - Math.abs(i)) * 4,
        9,
        15,
        i * 0.3,
        colors[i + 2],
        'rgba(32, 74, 28, 0.35)',
      );
    }
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.arc(sway * 1.6, -16, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMatureCrop(ctx, x, y, crop, sway, time) {
  ctx.save();
  ctx.translate(x, y + 11);

  const pulse = 0.25 + 0.1 * Math.sin(time * 3.8 + x * 0.05);
  const aura = ctx.createRadialGradient(0, -20, 4, 0, -20, 42);
  aura.addColorStop(0, `rgba(255, 232, 130, ${pulse})`);
  aura.addColorStop(1, 'rgba(255, 232, 130, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -20, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(20, 14, 8, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 28, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (crop.id) {
    case 'dewcress': {
      for (let i = 0; i < 8; i += 1) {
        const ang = -Math.PI + (i / 7) * Math.PI;
        drawLeaf(
          ctx,
          Math.cos(ang) * 18 + sway,
          -14 + Math.sin(ang) * 8,
          13,
          9,
          ang * 0.38,
          i % 2 === 0 ? '#45a155' : '#6acc70',
          '#378244',
        );
      }
      drawLeaf(ctx, sway, -18, 12, 8.5, 0, '#96e48b', '#56a84c');
      ctx.fillStyle = '#ebfcff';
      for (const [dx, dy] of [[-11, -17], [8, -21], [-1, -13], [14, -12]]) {
        ctx.beginPath();
        ctx.arc(dx + sway, dy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'sun_radish': {
      // Twin plump coral radishes with rich serrated foliage
      for (const [rx, ry, sc] of [[-10, -8, 0.78], [7, -10, 1]]) {
        ctx.save();
        ctx.translate(rx, ry);
        ctx.scale(sc, sc);
        for (let i = -2; i <= 2; i += 1) {
          drawLeaf(ctx, i * 6 + sway * 1.4, -19 - (2 - Math.abs(i)) * 3, 5.5, 13, i * 0.3, i % 2 === 0 ? '#499d49' : '#6ec55c', '#367836');
        }
        ctx.fillStyle = '#e34e3e';
        ctx.beginPath();
        ctx.arc(0, -1, 13.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fdecc4';
        ctx.beginPath();
        ctx.arc(0, 5, 7, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.ellipse(-4.5, -5, 3.2, 5, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'sky_pea': {
      // Cedar A-frame trellis, lush tendrils, azure blossoms & hanging pods
      ctx.fillStyle = '#865b36';
      ctx.fillRect(-16, -54, 6, 56);
      ctx.fillRect(10, -54, 6, 56);
      ctx.fillStyle = '#b48758';
      ctx.fillRect(-20, -46, 40, 5);
      ctx.fillRect(-18, -26, 36, 4);
      ctx.strokeStyle = '#479747';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.bezierCurveTo(18 + sway, -15, -18 + sway, -32, 12 + sway * 1.5, -52);
      ctx.stroke();
      for (const [lx, ly] of [[-14, -16], [14, -22], [-14, -36], [14, -42], [0, -31]]) {
        drawLeaf(ctx, lx + sway, ly, 8.5, 5, 0.3, '#72cd5f', '#428d39');
      }
      ctx.fillStyle = '#8ce568';
      for (const [px, py] of [[-12, -26], [11, -15], [13, -34], [-2, -16]]) {
        ctx.beginPath();
        ctx.ellipse(px + sway, py, 4, 9.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [fx, fy] of [[-8, -46], [12, -47], [-1, -30]]) {
        ctx.fillStyle = '#5bb9f2';
        ctx.beginPath();
        ctx.arc(fx + sway, fy, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff4b4';
        ctx.beginPath();
        ctx.arc(fx + sway, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'honey_tulip': {
      // Twin golden-crimson tulips swaying gracefully
      for (const [tx, ty, sc, off] of [[-12, -2, 0.78, -0.1], [7, 0, 1, 0.08]]) {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(sc, sc);
        ctx.strokeStyle = '#40883d';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(sway * 2 + off * 14, -22, sway * 3, -43);
        ctx.stroke();
        drawLeaf(ctx, -10 + sway, -19, 5.5, 14, -0.75, '#59b254', '#3b7e37');
        drawLeaf(ctx, 10 + sway, -21, 5.5, 14, 0.75, '#6ac464', '#3b7e37');

        ctx.save();
        ctx.translate(sway * 3, -45);
        ctx.fillStyle = '#d3462a';
        ctx.beginPath();
        ctx.ellipse(-6, 0, 7.5, 12.5, -0.26, 0, Math.PI * 2);
        ctx.ellipse(6, 0, 7.5, 12.5, 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f9bc34';
        ctx.beginPath();
        ctx.ellipse(0, 1, 8, 12.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.restore();
      }
      break;
    }
    case 'cloud_mint': {
      for (let i = -2; i <= 2; i += 1) {
        drawLeaf(ctx, i * 7.5 + sway, -16 - (2 - Math.abs(i)) * 3, 8.5, 11, i * 0.28, i % 2 === 0 ? '#3aa595' : '#6cd8c6', '#2e7e71');
      }
      ctx.fillStyle = '#ccb3f3';
      for (const [lx, ly] of [[-8, -29], [0, -35], [8, -28]]) {
        ctx.beginPath();
        ctx.ellipse(lx + sway * 1.4, ly, 4, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'ember_pepper': {
      ctx.fillStyle = '#387e40';
      ctx.beginPath();
      ctx.arc(sway, -24, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#57ac55';
      ctx.beginPath();
      ctx.arc(-8 + sway, -29, 12, 0, Math.PI * 2);
      ctx.arc(9 + sway, -27, 12, 0, Math.PI * 2);
      ctx.fill();
      for (const [px, py, col] of [[-11, -16, '#e84324'], [1, -13, '#f79526'], [12, -19, '#de3622'], [-2, -26, '#f26a26']]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(px + sway, py, 5.5, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,235,170,0.45)';
        ctx.beginPath();
        ctx.arc(px - 1.5 + sway, py - 2.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'gold_melon': {
      ctx.fillStyle = '#dfc172';
      ctx.beginPath();
      ctx.ellipse(0, -4, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [lx, ly] of [[-21, -16], [21, -14], [-16, -27], [16, -26]]) {
        drawLeaf(ctx, lx + sway, ly, 10, 6.5, 0.3, '#52a349', '#387a31');
      }
      ctx.fillStyle = '#f2b729';
      ctx.beginPath();
      ctx.ellipse(0, -17, 18.5, 15.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cf8c17';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -17, 9, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 250, 210, 0.5)';
      ctx.beginPath();
      ctx.ellipse(-6, -23, 5.5, 3.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'frost_beet': {
      for (const [bx, by, sc] of [[-11, -7, 0.78], [7, -9, 1]]) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(sc, sc);
        for (let i = -2; i <= 2; i += 1) {
          drawLeaf(ctx, i * 5.5 + sway * 1.4, -20 - (2 - Math.abs(i)) * 3, 5.5, 12, i * 0.26, i % 2 === 0 ? '#4e8f4b' : '#893664', '#386034');
        }
        ctx.fillStyle = '#7e245c';
        ctx.beginPath();
        ctx.arc(0, -1, 13.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cc5894';
        ctx.beginPath();
        ctx.ellipse(-4.5, -5, 4.5, 5.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'moon_berry': {
      ctx.fillStyle = '#4b6868';
      ctx.beginPath();
      ctx.arc(sway, -24, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6d8d90';
      ctx.beginPath();
      ctx.arc(-8 + sway, -27, 12, 0, Math.PI * 2);
      ctx.arc(8 + sway, -25, 12, 0, Math.PI * 2);
      ctx.fill();
      for (const [bx, by] of [[-11, -21], [-3, -31], [7, -19], [11, -29], [1, -14], [-8, -31]]) {
        ctx.fillStyle = '#5e49b8';
        ctx.beginPath();
        ctx.arc(bx + sway, by, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dcd9ff';
        ctx.beginPath();
        ctx.arc(bx - 1.2 + sway, by - 1.2, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'amber_squash': {
      for (const [lx, ly] of [[-20, -15], [20, -14], [-14, -26]]) {
        drawLeaf(ctx, lx + sway, ly, 10.5, 6.5, -0.3, '#6c8d3f', '#4c6829');
      }
      ctx.fillStyle = '#d86424';
      ctx.beginPath();
      ctx.ellipse(0, -16, 18.5, 14.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4cf8d';
      ctx.beginPath();
      ctx.ellipse(0, -16, 7.5, 14.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#665134';
      ctx.fillRect(-3, -35, 6, 8);
      break;
    }
    default:
      break;
  }

  const tw = (Math.sin(time * 4.5 + x) + 1) * 0.5;
  ctx.fillStyle = `rgba(255, 248, 190, ${0.5 + tw * 0.5})`;
  ctx.beginPath();
  ctx.arc(16 + sway, -38, 2.4 + tw * 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWiltedStage(ctx, x, y, sway) {
  ctx.save();
  ctx.translate(x, y + 10);
  ctx.fillStyle = 'rgba(26, 18, 12, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4e3927';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(8, -22, 19 + sway, -9);
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-8, -18, -17 + sway, -7);
  ctx.stroke();

  // Drooping dry pale-straw withered leaves for clear silhouette contrast
  drawLeaf(ctx, 18 + sway, -7, 9, 4.5, 0.72, '#c8b282', '#8c7448');
  drawLeaf(ctx, -16 + sway, -5, 9, 4.5, -0.72, '#b89f6d', '#826a40');
  drawLeaf(ctx, 6 + sway * 0.5, -15, 7, 3.8, 0.55, '#a88c5c', '#745c36');
  ctx.restore();
}

export function drawBedWeed(ctx, x, y, time) {
  const sway = Math.sin(time * 2.2 + x * 0.1) * 1.5;
  ctx.save();
  ctx.translate(x, y + 9);
  ctx.strokeStyle = '#4c7a34';
  ctx.lineWidth = 3;
  for (const [dx, h] of [[-14, -18], [0, -24], [14, -16]]) {
    ctx.beginPath();
    ctx.moveTo(dx * 0.4, 0);
    ctx.quadraticCurveTo(dx * 0.7, h * 0.5, dx + sway, h);
    ctx.stroke();
  }
  ctx.fillStyle = '#e7c547';
  ctx.beginPath();
  ctx.arc(sway, -25, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBedCrop(ctx, bed, x, y, time) {
  if (!bed.crop) return;
  const crop = getCrop(bed.crop.id);
  if (!crop) return;
  const sway = Math.sin(time * 2.4 + bed.id * 1.3) * 1.6;

  if (bed.crop.wilted) {
    drawWiltedStage(ctx, x, y, sway);
    return;
  }
  if (bed.crop.mature) {
    drawMatureCrop(ctx, x, y, crop, sway, time);
    return;
  }

  const ratio = bed.crop.progress / crop.growDays;
  if (bed.crop.progress === 0) {
    drawSeedStage(ctx, x, y, crop, sway);
  } else if (ratio < 0.5) {
    drawSproutStage(ctx, x, y, crop, sway);
  } else {
    drawLeafyMidStage(ctx, x, y, crop, sway);
  }
}
