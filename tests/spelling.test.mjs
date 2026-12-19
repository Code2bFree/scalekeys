import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page = readFileSync(new URL('../scalekeys.html', import.meta.url), 'utf8');
const code = page.slice(page.indexOf('// spelling:begin'), page.indexOf('// spelling:end'));
const load = () => new Function(code + '; return {NOTE_NAMES, noteName};')();

test('every black key carries both names and every white key one', () => {
  assert.deepEqual(load().NOTE_NAMES, ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B']);
});
test('a note name carries its octave once (60 is C4, 63 is D♯/E♭4)', () => {
  const {noteName} = load();
  assert.equal(noteName(60), 'C4');
  assert.equal(noteName(63), 'D♯/E♭4');
  assert.equal(noteName(70), 'A♯/B♭4');
  assert.equal(noteName(1), 'C♯/D♭-1');
  assert.equal(noteName(127), 'G9');
});
