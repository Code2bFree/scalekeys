import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page = readFileSync(new URL('../scalekeys.html', import.meta.url), 'utf8');
const code = page.slice(page.indexOf('// spelling:begin'), page.indexOf('// spelling:end'));
const load = () => new Function(code + '; return {SHARP_NAMES, FLAT_NAMES, pitchName, spellNote, keyName};')();

test('both spellings name all twelve pitches and agree on the white keys', () => {
  const {SHARP_NAMES, FLAT_NAMES} = load();
  assert.equal(SHARP_NAMES.length, 12); assert.equal(FLAT_NAMES.length, 12);
  [0, 2, 4, 5, 7, 9, 11].forEach(i => assert.equal(SHARP_NAMES[i], FLAT_NAMES[i]));
});
test('black keys are spelled with sharps or flats on request', () => {
  const {pitchName} = load();
  assert.deepEqual([1, 3, 6, 8, 10].map(i => pitchName(i, 'sharp')), ['C♯', 'D♯', 'F♯', 'G♯', 'A♯']);
  assert.deepEqual([1, 3, 6, 8, 10].map(i => pitchName(i, 'flat')), ['D♭', 'E♭', 'G♭', 'A♭', 'B♭']);
});
test('an unknown spelling falls back to sharps', () => {
  assert.equal(load().pitchName(3, undefined), 'D♯');
  assert.equal(load().pitchName(3, 'weird'), 'D♯');
});
test('a note name carries its octave in either spelling (60 is C4, 63 is D♯4 or E♭4)', () => {
  const {spellNote} = load();
  assert.equal(spellNote(60, 'sharp'), 'C4');
  assert.equal(spellNote(63, 'sharp'), 'D♯4');
  assert.equal(spellNote(63, 'flat'), 'E♭4');
  assert.equal(spellNote(0, 'flat'), 'C-1');
  assert.equal(spellNote(127, 'flat'), 'G9');
  assert.equal(spellNote(70, 'flat'), 'B♭4');
});
test('the Key menu names every black key both ways and every white key once', () => {
  const {keyName} = load();
  assert.deepEqual(Array.from({length: 12}, (_, i) => keyName(i)),
    ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B']);
});
test('the switch shows only the sharp and flat symbols', () => {
  const faces = [...page.matchAll(/<button[^>]*data-spelling="[^"]*"[^>]*>([^<]*)<\/button>/g)].map(m => m[1]);
  assert.deepEqual(faces, ['♯', '♭']);
});
