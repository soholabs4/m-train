// Every topic × level × many seeds: the generated answer must match an
// independent check, be "clean", and have a prompt and a method (design §3.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, generate, formsFor } from '../25-0/topics/index.js';
import { answerValue, checkAnswer, answerText } from '../shared/answer.js';

const SEEDS = Number(process.env.SEEDS || 400);

for (const topic of TOPICS) {
  test(`${topic.id}: at least 3 question forms at every level`, () => {
    for (let L = 1; L <= 5; L++) {
      assert.ok(formsFor(topic, L).length >= 3, `${topic.id} level ${L} has only ${formsFor(topic, L).length} forms`);
    }
  });

  test(`${topic.id}: answers match an independent check`, () => {
    for (let L = 1; L <= 5; L++) {
      const seenForms = new Set();
      for (let s = 1; s <= SEEDS; s++) {
        const seed = s * 7919 + L;
        const q = generate(topic.id, L, seed);
        seenForms.add(q.form);
        const where = `${topic.id} L${L} seed ${seed} form ${q.form}: ${q.prompt}`;
        const v = answerValue(q.answer);
        const value = v.n / v.d;
        assert.ok(Number.isFinite(value), `${where} → not a number`);
        assert.ok(Number.isInteger(v.n) && Number.isInteger(v.d) && v.d > 0, `${where} → bad rational`);
        if (q.answer.type === 'int') assert.ok(Number.isInteger(q.answer.value), `${where} → int answer ${q.answer.value}`);
        if (q.answer.type === 'dec') assert.ok(Number.isInteger(Math.round(value * 100)) && Math.abs(value * 100 - Math.round(value * 100)) < 1e-9, `${where} → more than 2 decimals`);
        if (q.answer.type === 'frac') assert.ok(v.d <= 1000, `${where} → ugly fraction ${v.n}/${v.d}`);
        assert.ok(Math.abs(value) < 1e7, `${where} → answer too big ${value}`);
        const check = q.verify();
        assert.ok(Math.abs(check - value) < 1e-6 * Math.max(1, Math.abs(value)), `${where} → answer ${value} but check says ${check}`);
        assert.ok(q.prompt && !/undefined|NaN|Infinity|\[object/.test(q.prompt), `${where} → bad prompt`);
        assert.ok(q.method && !/undefined|NaN|Infinity|\[object/.test(q.method), `${where} → bad method: ${q.method}`);
        assert.ok(!/undefined|NaN/.test(q.figure), `${where} → bad figure`);
        // the shown answer must be accepted by the checker
        assert.ok(checkAnswer(q.answer, answerText(q.answer).replace('π', '').replace('−', '-')), `${where} → own answer text "${answerText(q.answer)}" rejected`);
      }
      // every form available at this level should actually come up
      assert.equal(seenForms.size, formsFor(topic, L).length, `${topic.id} L${L}: only saw ${[...seenForms]}`);
    }
  });

  test(`${topic.id}: same seed gives the same question`, () => {
    for (let L = 1; L <= 5; L++) {
      const a = generate(topic.id, L, 12345), b = generate(topic.id, L, 12345);
      assert.equal(a.prompt, b.prompt);
      assert.deepEqual(a.answer, b.answer);
    }
  });
}
