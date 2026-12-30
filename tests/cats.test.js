import test from 'node:test';
import assert from 'node:assert/strict';
import { Cats } from '../js/cats.js';
import { PICTURES } from '../js/cat-data.js';
import { viewFor } from '../js/screen.js';
import { seeded } from './helpers.js';

const SIZES = [[390, 844], [375, 660], [844, 390], [1440, 900]];
const countdown = (v) => ({ top: v.countdownTop, bottom: v.countdownBottom });
const message = (v) => ({ top: 0, bottom: v.messageTop + v.lineHeight * 4 });

test('all three cats are stored in the code, so no picture files are needed', () => {
  assert.equal(PICTURES.length, 3);
  for (const picture of PICTURES) assert.match(picture, /^data:image\/png;base64,[A-Za-z0-9+/=]{5000,}$/);
});
const inBand = (box, view, band) =>
  box.x < view.stageLeft + view.stage && box.x + box.w > view.stageLeft && box.y < band.bottom && box.y + box.h > band.top;
const touches = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function watch(view, band, reduced, each, seconds = 600) {
  const cats = new Cats();
  cats.layout(view, band, reduced);
  const rng = seeded(7);
  for (let t = 0; t < seconds; t += 0.05) {
    cats.update(0.05, rng);
    each(cats);
  }
}

for (const [name, band] of [['countdown', countdown], ['message', message]]) {
  test(`cats stay on screen and clear of the ${name}`, () => {
    for (const [w, h] of SIZES) {
      const view = viewFor(w, h);
      let count = 0;
      watch(view, band(view), false, (cats) => {
        for (const { box } of cats.visible) {
          count++;
          assert.ok(box.x >= 0 && box.x + box.w <= w && box.y >= 0 && box.y + box.h <= view.flowerBase, `${w}x${h}`);
          assert.ok(!inBand(box, view, band(view)), `${w}x${h} covers ${name}`);
        }
      }, 120);
      assert.ok(count > 0, `${w}x${h} never shows a cat`);
    }
  });
}
test('cats turn up in many places and sizes without overlapping', () => {
  const view = viewFor(390, 844);
  const boxes = new Set();
  watch(view, countdown(view), false, (cats) => {
    cats.visible.forEach((cat) => boxes.add(cat.box));
    const [one, two] = cats.visible;
    if (two) assert.ok(!touches(one.box, two.box));
  });
  const widths = [...boxes].map((b) => b.w);
  const lefts = [...boxes].map((b) => b.x);
  const tops = [...boxes].map((b) => b.y);
  assert.ok(Math.max(...widths) > Math.min(...widths) * 1.6, 'sizes vary');
  assert.ok(Math.max(...lefts) - Math.min(...lefts) > view.width * 0.4, 'left to right');
  assert.ok(Math.max(...tops) - Math.min(...tops) > view.height * 0.4, 'top to bottom');
});
for (const [reduced, max] of [[false, 2], [true, 1]]) {
  test(`at most ${max} cats at half opacity, never doubled, and all three show up`, () => {
    const view = viewFor(390, 844);
    const seen = new Set();
    let most = 0;
    watch(view, countdown(view), reduced, (cats) => {
      most = Math.max(most, cats.visible.length);
      for (const cat of cats.visible) {
        seen.add(cat.kind);
        assert.ok(cats.alpha(cat) >= 0 && cats.alpha(cat) <= 0.5);
      }
      assert.equal(new Set(cats.visible.map((c) => c.kind)).size, cats.visible.length);
    });
    assert.equal(most, max);
    assert.equal(seen.size, 3);
  });
}
test('most cats appear high up and some still peek from behind the flower', () => {
  for (const [w, h] of SIZES) {
    const view = viewFor(w, h);
    const boxes = new Set();
    watch(view, countdown(view), false, (cats) => cats.visible.forEach((cat) => boxes.add(cat.box)));
    const all = [...boxes];
    const high = all.filter((b) => b.y + b.h <= view.flowerTop + 1).length / all.length;
    const behind = all.filter((b) => b.y + b.h > view.flowerTop + view.stage * 0.2).length / all.length;
    assert.ok(high >= 0.65, `${w}x${h} high ${high}`);
    assert.ok(behind >= 0.05, `${w}x${h} behind ${behind}`);
  }
});
test('a cat fades in from nothing and out to nothing', () => {
  const cats = new Cats();
  assert.equal(cats.alpha({ age: 0, life: 8 }), 0);
  assert.equal(cats.alpha({ age: 8, life: 8 }), 0);
  assert.equal(cats.alpha({ age: 4, life: 8 }), 0.5);
});
