// Unified keyboard and mouse controller for Cloverstone Garden.
// Supports mouse hover/click/right-click on canvas targets plus full WASD/Arrow
// cursor movement, 1-9 tool/seed hotkeys, Space/Enter action, R refill, B ship, M market, N end day.

import { cropsForSeason } from './crops.js';
import { screenToTarget } from './render.js';

export function createInput(canvas, world, ui, actions) {
  let dragging = false;
  let dragSecondary = false;
  let lastDraggedBed = -1;

  function canvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
      w: rect.width || window.innerWidth,
      h: rect.height || window.innerHeight,
    };
  }

  function updateHover(ev) {
    const pos = canvasCoords(ev);
    const hit = screenToTarget(pos.x, pos.y, pos.w, pos.h);
    if (!hit) {
      world.state.hoverBed = -1;
      world.state.hoverHotspot = null;
      return null;
    }
    if (hit.kind === 'bed') {
      if (world.state.hoverBed !== hit.id) {
        world.state.hoverBed = hit.id;
        world.state.hoverHotspot = null;
        ui.sync();
      }
    } else {
      world.state.hoverBed = -1;
      world.state.hoverHotspot = hit.kind;
    }
    return hit;
  }

  canvas.addEventListener('pointermove', (ev) => {
    const hit = updateHover(ev);
    if (dragging && !ui.isModalOpen() && hit?.kind === 'bed' && hit.id !== lastDraggedBed) {
      lastDraggedBed = hit.id;
      world.actOnBed(hit.id, dragSecondary);
      ui.sync();
    }
  });

  canvas.addEventListener('mouseleave', () => {
    dragging = false;
    lastDraggedBed = -1;
    world.state.hoverBed = -1;
    world.state.hoverHotspot = null;
  });

  window.addEventListener('pointerup', () => {
    dragging = false;
    lastDraggedBed = -1;
  });

  canvas.addEventListener('pointerdown', (ev) => {
    actions.unlockAudio();
    if (ui.isModalOpen()) return;
    const pos = canvasCoords(ev);
    const hit = screenToTarget(pos.x, pos.y, pos.w, pos.h);
    if (!hit) return;

    if (hit.kind === 'well') {
      world.refillCan();
      ui.sync();
    } else if (hit.kind === 'crate') {
      world.shipHarvest();
      ui.sync();
    } else if (hit.kind === 'bed') {
      dragging = true;
      dragSecondary = ev.button === 2;
      lastDraggedBed = hit.id;
      world.actOnBed(hit.id, dragSecondary);
      ui.sync();
    }
  });

  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    actions.unlockAudio();

    if (ev.key === 'Escape' && ui.isModalOpen() && ui.getActiveModal() !== 'title') {
      ui.closeModal();
      return;
    }

    if (ui.isModalOpen()) {
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        if (ui.getActiveModal() === 'title') {
          actions.startNewGame();
          ui.closeModal();
        } else if (ui.getActiveModal() === 'summary') {
          ui.closeModal();
        }
      }
      return;
    }

    switch (ev.key) {
      case 'ArrowLeft':
      case 'a':
      case 'A':
        ev.preventDefault();
        world.moveCursor(-1, 0);
        ui.sync();
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        ev.preventDefault();
        world.moveCursor(1, 0);
        ui.sync();
        break;
      case 'ArrowUp':
      case 'w':
      case 'W':
        ev.preventDefault();
        world.moveCursor(0, -1);
        ui.sync();
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        ev.preventDefault();
        world.moveCursor(0, 1);
        ui.sync();
        break;
      case ' ':
      case 'Enter':
        ev.preventDefault();
        world.actOnBed(world.state.cursorBed, false);
        ui.sync();
        break;
      case '1':
        world.selectTool('trowel');
        ui.sync();
        break;
      case '2':
        world.selectTool('can');
        ui.sync();
        break;
      case '3':
        world.selectTool('basket');
        ui.sync();
        break;
      case '4':
        world.selectTool('compost');
        ui.sync();
        break;
      case '5':
        world.selectTool('seed');
        ui.sync();
        break;
      case '6':
      case '7':
      case '8':
      case '9': {
        const list = cropsForSeason(world.state.season);
        const pick = list[Number(ev.key) - 6];
        if (pick) {
          world.selectSeed(pick.id);
          ui.sync();
        }
        break;
      }
      case 'q':
      case 'Q':
        world.cycleSeed(-1);
        ui.sync();
        break;
      case 'e':
      case 'E':
        world.cycleSeed(1);
        ui.sync();
        break;
      case 'h':
      case 'H':
      case '?':
        ui.openModal('almanac');
        break;
      case 'r':
      case 'R':
        world.refillCan();
        ui.sync();
        break;
      case 'b':
      case 'B':
        world.shipHarvest();
        ui.sync();
        break;
      case 'm':
      case 'M':
        ui.openModal('market');
        break;
      case 'n':
      case 'N':
        actions.endDay();
        break;
      default:
        break;
    }
  });
}
