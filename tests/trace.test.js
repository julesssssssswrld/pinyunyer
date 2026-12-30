import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseTags, Trace, lineFade } from '../js/trace.js';

const source = "const a = 1;\n  bee.state = 'cling'; trace.hit('cling', true); //> cling\n  x += 1; trace.hit('move'); //> move\n";

test('a tag shows its own line without the trace call', () => {
  assert.deepEqual(parseTags('a.js', source).get('cling'), { file: 'a.js', line: 2, text: "bee.state = 'cling';" });
});
test('at most 5 lines, newest last, one per 150 ms, events first', () => {
  const trace = new Trace();
  trace.add(parseTags('a.js', source));
  trace.hit('move');
  trace.hit('cling', true);
  trace.hit('nope');
  trace.tick(1000);
  trace.tick(1050);
  assert.equal(trace.lines().length, 1);
  assert.match(trace.lines()[0], /a\.js:2 .*cling/);
  trace.tick(1200);
  assert.match(trace.lines().at(-1), /a\.js:3\s+x \+= 1;/);
  for (let t = 2000; t < 4000; t += 200) { trace.hit('move'); trace.tick(t); }
  assert.equal(trace.lines().length, 5);
});
test('every traced call sits on a marked line', () => {
  const files = readdirSync('js').filter((f) => f !== 'trace.js');
  let count = 0;
  for (const file of files) {
    for (const line of readFileSync(`js/${file}`, 'utf8').split('\n')) {
      for (const [, tag] of line.matchAll(/trace\.hit\('([\w-]+)'/g)) {
        assert.ok(line.trimEnd().endsWith(`//> ${tag}`), `${file}: ${tag}`);
        count++;
      }
    }
  }
  assert.ok(count >= 8, `only ${count} traced lines`);
});
test('every marked line has code to show', () => {
  for (const file of readdirSync('js').filter((f) => f !== 'trace.js')) {
    for (const [tag, info] of parseTags(file, readFileSync(`js/${file}`, 'utf8'))) {
      assert.ok(info.text.length > 8, `${file}:${info.line} ${tag}`);
    }
  }
});
test('the same moment is not queued twice', () => {
  const trace = new Trace();
  trace.add(parseTags('a.js', source));
  for (let i = 0; i < 4; i++) trace.hit('cling', true);
  for (let t = 1000; t < 2000; t += 200) trace.tick(t);
  assert.equal(trace.lines().length, 1);
});
test('code lines vanish gradually towards the top', () => {
  const fades = [0, 1, 2, 3, 4].map((i) => lineFade(i, 5));
  assert.ok(fades[0] < 0.15, `top ${fades[0]}`);
  assert.equal(fades[4], 1);
  for (let i = 1; i < 5; i++) assert.ok(fades[i] - fades[i - 1] >= 0.1);
});
