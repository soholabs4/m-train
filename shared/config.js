// Game rules and tuning. Change numbers here; nothing else needs to change.
export const CONFIG = {
  SEASON_GAMES: 25,
  SEASON_BANDS: [[1, 10, -1], [11, 20, 0], [21, 25, +1]], // games, level offset
  SPRINT_SECONDS: 90,
  DRILL_QUESTIONS: 10,
  START_LEVEL: 2,
  PAR_SECONDS: { 1: 12, 2: 18, 3: 25, 4: 35, 5: 45 },
  LEVEL_UP: { window: 5, need: 4 },     // right and under par
  LEVEL_DOWN: { window: 4, misses: 2 },
  TOPIC_MIN: 1, TOPIC_MAX: 4,           // per season
  WEAK_WEIGHT: 2,
  RECENT: 20,                           // answers used for "recent accuracy"
  BASE_WEIGHT: {
    area: 1.5, triangles: 1.5, counting: 1.2, probability: 1.0,
    rates: 1.0, stats: 0.8, sequences: 1.0, arithmetic: 1.0,
    percents: 0.8, fractions: 0.8, equations: 0.8, factors: 1.0, units: 0.8,
  },
  CORRECT_ADVANCE_MS: 650,
  COMPACT_AT: 5000,
  LONG_PRESS_MS: 700,
  RESTORE_LINK_MAX: 2000,
};

// Auto-backup to your Google Sheet (see README → "Auto-backup setup").
// Leave URL empty to turn auto-backup off; Send Progress still works.
export const BACKUP = {
  URL: 'https://script.google.com/macros/s/AKfycby9oPTCDaq39eGilL1HwPqsC3tIA7Je7DuRrOGV3SVqn5TptnMUbOOkLlqO71ekwPikdA/exec',
  TOKEN: 'e1vtLG7xxcnSuOE4WTNE',
};
