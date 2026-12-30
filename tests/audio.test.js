import test from 'node:test';
import assert from 'node:assert/strict';
import { Sound, TUNE } from '../js/audio.js';

test('tune is Auld Lang Syne in whole 4 beat bars', () => {
  assert.deepEqual(TUNE.slice(0, 2), [[60, 1], [65, 1.5]]);
  assert.equal(TUNE.reduce((sum, [, beats]) => sum + beats, 0) % 4, 0);
});
test('nothing happens before the first tap', () => {
  const sound = new Sound(() => { throw new Error('must not create audio'); });
  sound.tick(true);
  sound.launch();
  sound.burst();
  assert.equal(sound.on, false);
});
test('a browser without audio stays silent without errors', () => {
  const sound = new Sound(() => { throw new Error('no audio'); });
  sound.unlock();
  sound.toggle();
  sound.tick(true);
  assert.equal(sound.on, false);
});
