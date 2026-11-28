import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page = readFileSync(new URL('../scalekeys.html', import.meta.url), 'utf8');
// The export builds its note bytes with midiMessage, so both blocks load.
const code = page.slice(page.indexOf('// midiout:begin'), page.indexOf('// midiout:end')) + page.slice(page.indexOf('// midi:begin'), page.indexOf('// midi:end'));
const {midiFromEvents, cleanBpm} = new Function(code + '; return {midiFromEvents, cleanBpm};')();

function parse(bytes) {
  const out = {ppq: (bytes[12] << 8) | bytes[13], tempo: null, events: []};
  let i = 22, tick = 0;
  const vlq = () => { let n = 0, b; do { b = bytes[i++]; n = n * 128 + (b & 127); } while (b & 128); return n; };
  while (i < bytes.length) {
    tick += vlq();
    if (bytes[i] === 0xff) {
      const type = bytes[i + 1], len = bytes[i + 2];
      if (type === 0x51) out.tempo = (bytes[i + 3] << 16) | (bytes[i + 4] << 8) | bytes[i + 5];
      i += 3 + len;
    } else { out.events.push({tick, on: bytes[i] === 0x90, note: bytes[i + 1]}); i += 3; }
  }
  return out;
}
const beat = bpm => 60000 / bpm;

test('a take at 90 BPM carries tempo 90 and lands on the beat', () => {
  const origin = 5000, b = beat(90);
  const events = [
    {t: origin, type: 'on', note: 60}, {t: origin + b * .5, type: 'off', note: 60},
    {t: origin + b * 2, type: 'on', note: 64}, {t: origin + b * 2.5, type: 'off', note: 64},
  ];
  const m = parse(midiFromEvents(events, origin + b * 3, {bpm: 90, origin}));
  assert.equal(m.ppq, 480);
  assert.equal(m.tempo, Math.round(60000000 / 90));
  assert.deepEqual(m.events.filter(e => e.on).map(e => e.tick), [0, 960]);
  assert.deepEqual(m.events.filter(e => !e.on).map(e => e.tick), [240, 1200]);
});
test('the same playing at another tempo gives another file; the first take is unchanged', () => {
  const origin = 0, events = [{t: 1000, type: 'on', note: 60}, {t: 1500, type: 'off', note: 60}];
  const a = midiFromEvents(events, 2000, {bpm: 90, origin});
  const again = midiFromEvents(events, 2000, {bpm: 90, origin});
  const b = midiFromEvents(events, 2000, {bpm: 140, origin});
  assert.deepEqual([...a], [...again]);
  assert.equal(parse(b).tempo, Math.round(60000000 / 140));
  assert.notDeepEqual([...a], [...b]);
});
test('default stays 120 BPM, and the first note is time zero without an origin', () => {
  const events = [{t: 7000, type: 'on', note: 60}, {t: 7500, type: 'off', note: 60}];
  const m = parse(midiFromEvents(events, 8000));
  assert.equal(m.tempo, 500000);
  assert.deepEqual(m.events.map(e => e.tick), [0, 480]);
});
test('bad tempo values are clamped or default', () => {
  assert.equal(cleanBpm('abc'), 120); assert.equal(cleanBpm(5), 30); assert.equal(cleanBpm(999), 300); assert.equal(cleanBpm('90'), 90);
});
