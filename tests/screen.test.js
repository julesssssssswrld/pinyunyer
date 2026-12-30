import test from 'node:test';
import assert from 'node:assert/strict';
import { asciiGrid, glyphFor, viewFor } from '../js/screen.js';

test('letters are dense enough to read as a picture', () => {
  // device pixels of small and large phones, landscape and desktop
  for (const [w, h] of [[780, 1688], [750, 1320], [640, 1136], [1688, 780], [1440, 900]]) {
    const g = asciiGrid(w, h);
    assert.ok(g.cols >= 100 && g.rows >= 110, `${w}x${h} -> ${g.cols}x${g.rows}`);
    assert.ok(g.cellW >= 4 && g.cols * g.cellW <= w && g.rows * g.cellH <= h);
  }
});
test('brighter parts of the picture use heavier letters', () => {
  assert.equal(glyphFor(0, 0, 0), ' ');
  assert.match(glyphFor(0.1, 0, 0), /[.':;]/);
  assert.match(glyphFor(1, 0, 0), /[@M]/);
});
test('the message area ends above the flower and the flower ends above the footer', () => {
  for (const [w, h] of [[390, 844], [375, 660], [844, 390], [1440, 900]]) {
    const v = viewFor(w, h);
    assert.ok(v.messageTop + v.lineHeight * 4 <= v.flowerTop + 8, `${w}x${h} message`);
    assert.ok(v.flowerBase <= h - 90 && v.flowerTop < v.flowerBase);
    assert.ok(v.stageLeft >= 0 && v.stageLeft + v.stage <= w + 0.01);
  }
});
