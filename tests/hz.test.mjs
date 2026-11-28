import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page = readFileSync(new URL('../scalekeys.html', import.meta.url), 'utf8');
const code = 'const frequency = n => 440 * 2 ** ((n - 69) / 12);' + page.slice(page.indexOf('// hz:begin'), page.indexOf('// hz:end'));
const {hzLabel} = new Function(code + '; return {hzLabel};')();

test('A4 is exactly 440', () => assert.equal(hzLabel(69), '440'));
test('below 1000 the label is simple and round', () => {
  assert.equal(hzLabel(65), '350'); // F4 349.2
  assert.equal(hzLabel(60), '260'); // C4 261.6
  assert.equal(hzLabel(64), '330'); // E4 329.6
  assert.equal(hzLabel(24), '33');  // C1 32.7
  assert.equal(hzLabel(83), '990'); // B5 987.8
});
test('from 1000 it is k with at most one decimal', () => {
  assert.equal(hzLabel(84), '1k');   // C6 1046.5
  assert.equal(hzLabel(86), '1.2k'); // D6 1174.7
  assert.equal(hzLabel(97), '2.2k'); // C#7 2217
  assert.equal(hzLabel(96), '2.1k'); // C7 2093
  assert.equal(hzLabel(108), '4.2k');// C8 4186
});
