import test from 'node:test';
import assert from 'node:assert/strict';
import { bloomState, Flower } from '../js/flower.js';
import { viewFor } from '../js/screen.js';

test('nothing has grown at the start', () => {
  const s = bloomState(0);
  assert.equal(s.stem, 0);
  assert.equal(s.leaf, 0);
  assert.ok(s.bells.every((b) => b === 0));
});
test('after 8 seconds six bells are open and the tip has two buds', () => {
  const s = bloomState(8);
  assert.equal(s.stem, 1);
  assert.equal(s.leaf, 1);
  assert.deepEqual(s.bells, [4, 4, 4, 4, 4, 4, 2, 2]);
});
test('growth never goes backwards and bells open from the base', () => {
  let previous = bloomState(0);
  const openedAt = [];
  for (let t = 0.1; t <= 9; t += 0.1) {
    const now = bloomState(t);
    now.bells.forEach((stage, i) => {
      assert.ok(stage >= previous.bells[i]);
      if (stage === 4 && openedAt[i] === undefined) openedAt[i] = t;
    });
    previous = now;
  }
  for (let i = 1; i < 6; i++) assert.ok(openedAt[i] > openedAt[i - 1]);
});
test('bells and leaf perches sit between the message and the footer', () => {
  for (const [w, h] of [[390, 844], [375, 660], [844, 390], [1440, 900]]) {
    const view = viewFor(w, h);
    const flower = new Flower();
    flower.layout(view);
    flower.update(10, null);
    assert.equal(flower.bells().filter((b) => b.open).length, 6);
    assert.ok(flower.perches().length > 0);
    for (const p of [...flower.bells(), ...flower.perches()]) {
      const x = p.x * view.unit;
      const y = p.y * view.unit * 1.9;
      assert.ok(x >= view.stageLeft && x <= view.stageLeft + view.stage, `${w}x${h} x=${x}`);
      assert.ok(y > view.flowerTop - 10 && y < view.flowerBase, `${w}x${h} y=${y}`);
    }
  }
});
