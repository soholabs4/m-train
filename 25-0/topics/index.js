// Topic registry and question generation.
import { makeRng } from '../../shared/rng.js';
import area from './area.js';
import triangles from './triangles.js';
import counting from './counting.js';
import probability from './probability.js';
import rates from './rates.js';
import stats from './stats.js';
import sequences from './sequences.js';
import arithmetic from './arithmetic.js';
import percents from './percents.js';
import fractions from './fractions.js';
import equations from './equations.js';
import factors from './factors.js';
import units from './units.js';

// Order = order on screens (most common on the AMC 8 first).
export const TOPICS = [area, triangles, counting, probability, rates, stats, sequences, arithmetic, percents, fractions, equations, factors, units];
export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map(t => [t.id, t]));

export function formsFor(topic, level) {
  return topic.forms.filter(f => f.levels.includes(level));
}

// Builds one question. Same (topic, level, seed) → same question, every time.
export function generate(topicId, level, seed) {
  const topic = TOPIC_BY_ID[topicId];
  if (!topic) throw new Error(`unknown topic ${topicId}`);
  const L = Math.max(1, Math.min(5, level));
  const rng = makeRng(seed);
  const form = rng.pick(formsFor(topic, L));
  const q = form.make(L, rng);
  return {
    topic: topic.id,
    topicTitle: topic.title,
    level: L,
    seed,
    form: form.id,
    prompt: q.prompt,
    figure: q.figure || '',
    answer: q.answer,
    unit: q.unit || '',
    method: q.method,
    verify: q.verify,
    key: `${topic.id}|${L}|${form.id}|${q.prompt}`,
  };
}
