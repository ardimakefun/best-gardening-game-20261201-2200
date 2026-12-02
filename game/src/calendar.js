// Deterministic seasonal calendar generator with weather forecasts and market days.
// Every day 1..10 of Spring, Summer, or Autumn has a clear forecast so players can
// time thirsty crops before rain or save harvests for Market Day (+35% payout).

import { SEASON_LENGTH, SEASON_META, SEASONS, WEATHERS } from './config.js';
import { hashInt } from './random.js';

export function buildSeasonCalendar(seed, year, seasonIndex) {
  const season = SEASONS[seasonIndex % SEASONS.length];
  const meta = SEASON_META[season];
  const days = [];

  for (let day = 1; day <= SEASON_LENGTH; day += 1) {
    const roll = (hashInt(seed, year * 17 + seasonIndex, day * 31) % 100) / 100;
    let weatherId = 'sunny';
    let marketBonus = false;
    let festival = false;

    if (season === 'spring') {
      if (day === 3 || day === 7) weatherId = 'rain';
      else if (day === 5) weatherId = 'breeze';
      else if (day === 9) marketBonus = true;
      else if (roll < 0.28) weatherId = 'rain';
      else if (roll < 0.5) weatherId = 'breeze';
    } else if (season === 'summer') {
      if (day === 4 || day === 8) weatherId = 'heatwave';
      else if (day === 6) weatherId = 'rain';
      else if (day === 5) weatherId = 'breeze';
      else if (day === 9) marketBonus = true;
      else if (roll < 0.32) weatherId = 'heatwave';
      else if (roll < 0.48) weatherId = 'rain';
    } else {
      if (day === 3) weatherId = 'rain';
      else if (day === 5) weatherId = 'breeze';
      else if (day === 8) weatherId = 'frost';
      else if (day === 9) marketBonus = true;
      else if (roll < 0.25) weatherId = 'rain';
      else if (roll < 0.45 && day >= 7) weatherId = 'frost';
    }

    if (day === SEASON_LENGTH) festival = true;
    const weather = WEATHERS[weatherId];
    let tag = '';
    if (festival) tag = 'Festival';
    else if (marketBonus) tag = 'Market +35%';
    else if (weatherId === 'rain') tag = 'Rain';
    else if (weatherId === 'breeze') tag = 'Pollen';
    else if (weatherId === 'heatwave') tag = 'Heat';
    else if (weatherId === 'frost') tag = 'Frost';

    days.push({
      day,
      season,
      seasonName: meta.shortName,
      weatherId,
      weather,
      marketBonus,
      festival,
      tag,
    });
  }

  return days;
}
