import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCountdown, targetTime } from '../js/time.js';

test('countdown keeps counting hours past 24', () => {
  assert.equal(formatCountdown(104700000), '29 : 05 : 00');
});
test('countdown rounds up and never goes negative', () => {
  assert.equal(formatCountdown(999), '00 : 00 : 01');
  assert.equal(formatCountdown(-5), '00 : 00 : 00');
});
test('target is local midnight, or 10 s ahead with ?test', () => {
  assert.equal(targetTime('', 0), new Date(2027, 0, 1).getTime());
  assert.equal(targetTime('?test', 1000), 11000);
});
