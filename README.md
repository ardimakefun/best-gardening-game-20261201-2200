# Cloverstone Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ardimakefun/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ardimakefun/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original offline desktop gardening game built with HTML5 Canvas 2D, modular ES modules, and Web Audio synthesis. Tend 12 terraced loam beds across Vernal Bloom, Suncrest, and Amberfall — weighing fast 2-day greens against 6-day heirloom blooms, rotating botanical families, carrying soil moisture and fertility across days, and timing harvests for Market Day.

## Features

- **10 Original Botanical Crops** across 3 seasons (Spring, Summer, Autumn) with 4 distinct visual growth stages, regrowing perennials, and pollinator synergies.
- **Persistent Soil & Moisture Simulation**: Daily evaporation, weather forecasts (Sunny, Steady Rain, Pollen Breeze, Heatwave, Early Frost), Leaf-Mold Compost mulch, and crop rotation family bonuses (`★` and `★★` quality).
- **10-Day Season Calendar & Market Rhythm**: Plan plantings around upcoming rain, frost warnings, Market Day (`+35%` crate value), and Season Festival goals.
- **Keyboard & Mouse Controls**: Move with `WASD` / `Arrows` or hover/click directly on beds, Rain Well, and Shipping Crate; `1`–`5` switch tools, `6`–`9` pick seeds, `Space` / `Enter` acts, `R` refills your watering can, `B` ships your harvest crate, `M` opens the Seed Shed & Upgrades, `N` ends the day.
- **100% Offline & Zero Dependencies**: Runs directly from static files under `game/` with procedural botanical art and Web Audio sound effects.

## Run it

```sh
node serve.ts
```

Then open `http://localhost:8080` in desktop Chrome.

To build the make.fun submission output locally (Node.js 22.18+):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
