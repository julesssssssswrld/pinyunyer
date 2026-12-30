import test from 'node:test';
import assert from 'node:assert/strict';
import { Insects } from '../js/insects.js';
import { seeded, fakeScreen } from './helpers.js';

const bells = [{ x: 24, y: 30, open: true }, { x: 30, y: 26, open: true }, { x: 36, y: 31, open: true }, { x: 42, y: 28, open: false }];
const perches = [{ x: 10, y: 34 }, { x: 33, y: 42 }];
const flower = { bells: () => bells, perches: () => perches };

function run(insects, seconds, rng, each, source = flower) {
  for (let t = 0; t < seconds; t += 0.05) {
    insects.update(0.05, source, rng);
    each?.(t);
  }
}
function setup(seed = 3) {
  const rng = seeded(seed);
  const insects = new Insects();
  insects.reset(fakeScreen(), false, rng);
  return { insects, rng };
}

test('bees cling only to open bells for 1 to 3 s and gather pollen over 2 to 4 visits', () => {
  const { insects, rng } = setup();
  const clings = new Map();
  let finished = 0;
  run(insects, 120, rng, () => {
    for (const bee of insects.bees) {
      const before = clings.get(bee) ?? { state: '', time: 0, pollen: 0 };
      if (bee.state === 'cling') {
        assert.ok(bee.target.open);
        before.time += 0.05;
      } else if (before.state === 'cling' && bee.state !== 'flee') {
        assert.ok(before.time >= 0.95 && before.time <= 3.1, `clung ${before.time}`);
        assert.equal(bee.pollen, bee.visits);
        before.time = 0;
        if (bee.state === 'leave') {
          assert.ok(bee.visits >= 2 && bee.visits <= 4);
          finished++;
        }
      }
      before.state = bee.state;
      clings.set(bee, before);
    }
  });
  assert.ok(finished >= 2, `finished ${finished}`);
});
test('butterflies perch on leaves and never target a bell', () => {
  const { insects, rng } = setup();
  let perched = 0;
  run(insects, 90, rng, () => {
    for (const b of insects.butterflies) {
      assert.ok(!bells.includes(b.target));
      if (b.state === 'perch') {
        assert.ok(perches.includes(b.target));
        perched++;
      }
    }
  });
  assert.ok(perched > 0);
});
test('with no open bells no bee clings', () => {
  const { insects, rng } = setup();
  run(insects, 30, rng, () => {
    for (const bee of insects.bees) assert.notEqual(bee.state, 'cling');
  }, { bells: () => [], perches: () => [] });
});
test('scatter sends every insect away and they come back', () => {
  const { insects, rng } = setup();
  run(insects, 20, rng);
  insects.scatter();
  const all = () => [...insects.bees, ...insects.butterflies];
  assert.ok(all().every((i) => i.state === 'flee' || i.state === 'away'));
  run(insects, 4, rng);
  assert.ok(all().every((i) => i.state === 'away'));
  let returned = false;
  run(insects, 20, rng, () => { returned ||= insects.bees.some((b) => b.state === 'cling'); });
  assert.ok(returned);
});
test('reduce motion means fewer insects', () => {
  const insects = new Insects();
  insects.reset(fakeScreen(), true, seeded());
  assert.equal(insects.bees.length, 1);
  assert.equal(insects.butterflies.length, 1);
});
