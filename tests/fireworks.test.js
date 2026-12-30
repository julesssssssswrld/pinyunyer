import test from 'node:test';
import assert from 'node:assert/strict';
import { Fireworks } from '../js/fireworks.js';
import { seeded } from './helpers.js';

const launch = [{ x: 30, y: 35 }];

test('rockets start at a launch point and burst above it', () => {
  const fw = new Fireworks();
  const rng = seeded(2);
  let events = fw.update(0.05, launch, rng);
  assert.equal(events[0].type, 'launch');
  assert.ok(Math.abs(fw.rockets[0].y - 35) < 3);
  for (let i = 0; i < 100 && !events.some((e) => e.type === 'burst'); i++) events = fw.update(0.05, launch, rng);
  const burst = events.find((e) => e.type === 'burst');
  assert.ok(burst && burst.y < 30);
});
test('particles stay capped and die out', () => {
  const fw = new Fireworks();
  const rng = seeded(4);
  for (let i = 0; i < 2000; i++) {
    fw.update(0.05, launch, rng);
    assert.ok(fw.count <= 450);
  }
  for (let i = 0; i < 200; i++) fw.update(0.05, [], rng);
  assert.equal(fw.count, 0);
  assert.equal(fw.rockets.length, 0);
});
test('a long gap does not queue a flood', () => {
  const fw = new Fireworks();
  assert.ok(fw.update(60, launch, seeded()).length <= 1);
  assert.ok(fw.rockets.length <= 1);
});
