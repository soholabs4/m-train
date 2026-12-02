// 25-0 game rules with no DOM: season building, topic weighting, par, badges.
import { CONFIG } from '../shared/config.js';

export const clampLevel = l => Math.max(1, Math.min(5, l));

export function parSeconds(topic, level) {
  return CONFIG.PAR_SECONDS[clampLevel(level)] + (topic.parOffset || 0);
}

// base weight (how common on the AMC 8) × weakness boost (design §2.1)
export function topicWeight(topicId, recentAcc) {
  const base = CONFIG.BASE_WEIGHT[topicId] ?? 1;
  const acc = recentAcc == null ? 0.5 : recentAcc;
  return base * (1 + CONFIG.WEAK_WEIGHT * (1 - acc));
}

export function weightedPick(items, weights, rand = Math.random) {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rand() * total;
  for (let i = 0; i < items.length; i++) { x -= weights[i]; if (x < 0) return items[i]; }
  return items[items.length - 1];
}

function shuffle(a, rand) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

// Spreads topics out so the same topic rarely comes twice in a row.
function spread(list, rand) {
  let best = shuffle(list, rand);
  const adj = l => l.reduce((n, x, i) => n + (i && l[i - 1] === x ? 1 : 0), 0);
  for (let tries = 0; tries < 60 && adj(best) > 0; tries++) {
    const c = shuffle(list, rand);
    if (adj(c) < adj(best)) best = c;
  }
  return best;
}

// topics: [{id}], levelOf(id) → his level, accOf(id) → recent accuracy or null.
// Returns 25 slots: { tp, lv }.
export function buildSeason({ topics, levelOf, accOf, hard = false, rand = Math.random, games = CONFIG.SEASON_GAMES }) {
  const ids = topics.map(t => t.id);
  if (!ids.length) return [];
  const count = Object.fromEntries(ids.map(id => [id, 0]));
  const min = ids.length * CONFIG.TOPIC_MIN <= games ? CONFIG.TOPIC_MIN : 0;
  for (const id of ids) count[id] = min;
  let left = games - min * ids.length;
  while (left > 0) {
    const open = ids.filter(id => count[id] < CONFIG.TOPIC_MAX);
    const pool = open.length ? open : ids;
    const id = weightedPick(pool, pool.map(i => topicWeight(i, accOf(i))), rand);
    count[id]++;
    left--;
  }
  const order = spread(ids.flatMap(id => Array(count[id]).fill(id)), rand);
  return order.map((tp, i) => {
    const n = i + 1;
    const band = CONFIG.SEASON_BANDS.find(([a, b]) => n >= a && n <= b) || [0, 0, 0];
    return { tp, lv: clampLevel(levelOf(tp) + band[2] + (hard ? 1 : 0)) };
  });
}

export function pickSprintTopic(topics, accOf, rand = Math.random) {
  return weightedPick(topics, topics.map(t => topicWeight(t.id, accOf(t.id))), rand);
}

export function seasonBadges({ w, l, secs, parSecs }) {
  const out = [];
  if (w === CONFIG.SEASON_GAMES && l === 0) out.push('PERFECT_SEASON');
  if (w >= 20) out.push('CONTENDER');
  if (w + l === CONFIG.SEASON_GAMES && secs <= parSecs) out.push('ON_THE_CLOCK');
  return out;
}

export const BADGE_LABELS = {
  PERFECT_SEASON: 'Perfect Season',
  CONTENDER: 'Contender',
  ON_THE_CLOCK: 'On the Clock',
  CLEAN_SWEEP: 'Clean Sweep',
};
