import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page = readFileSync(new URL('../scalekeys.html', import.meta.url), 'utf8');
const code = page.slice(page.indexOf('// settings:begin'), page.indexOf('// settings:end'));
const load = () => new Function(code + '; return {SETTING_KEYS, DEFAULTS, cleanSettings, readLocal, writeLocal, startSettings};')();
const tick = () => new Promise(r => setImmediate(r));

test('the eight settings are kept', () => {
  assert.deepEqual(load().SETTING_KEYS, ['mode', 'root', 'scale', 'sound', 'volume', 'octave', 'tempo', 'click']);
});
test('bad values fall back to defaults and unknown fields are dropped', () => {
  const {cleanSettings, DEFAULTS} = load();
  assert.deepEqual(cleanSettings({}), DEFAULTS);
  assert.deepEqual(cleanSettings(null), DEFAULTS);
  const bad = cleanSettings({root: 99, sound: 'x', volume: -5, octave: 9, tempo: 'fast', click: 'yes', mode: 'free', extra: 1});
  assert.deepEqual(bad, {...DEFAULTS, mode: 'free'});
  const good = {mode: 'free', root: 7, scale: 'minor', sound: 'pad', volume: 30, octave: 3, tempo: 90, click: false};
  assert.deepEqual(cleanSettings(good), good);
});
test('settings saved by the old Sharps/Flats switch still load', () => {
  const {cleanSettings, DEFAULTS} = load();
  assert.deepEqual(cleanSettings({...DEFAULTS, sound: 'pad', spelling: 'flat'}), {...DEFAULTS, sound: 'pad'});
});
test('a broken localStorage never throws', () => {
  const {readLocal, writeLocal, DEFAULTS} = load();
  const broken = {getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }};
  assert.deepEqual(readLocal(broken), DEFAULTS);
  assert.deepEqual(readLocal(null), DEFAULTS);
  writeLocal(broken, DEFAULTS); writeLocal(null, DEFAULTS);
  const mem = {}; const ok = {getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }};
  writeLocal(ok, {...DEFAULTS, sound: 'pad'});
  assert.equal(readLocal(ok).sound, 'pad');
});
test('the stored record wins on load', async () => {
  const {startSettings, DEFAULTS} = load();
  const mem = {scalekeys: JSON.stringify({sound: 'piano'})};
  const storage = {getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }};
  const applied = [];
  startSettings({storage, apply: s => applied.push(s), remote: Promise.resolve({read: async () => ({sound: 'pad', root: 7}), write: async () => {}})});
  assert.equal(applied[0].sound, 'piano');
  await tick(); await tick();
  assert.equal(applied.length, 2);
  assert.deepEqual(applied[1], {...DEFAULTS, sound: 'pad', root: 7});
  assert.equal(JSON.parse(mem.scalekeys).sound, 'pad');
});
test('a change made before the record arrives is not overwritten', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const {startSettings, DEFAULTS} = load();
  let release; const gate = new Promise(r => { release = r; });
  const written = [], applied = [];
  const s = startSettings({storage: null, apply: x => applied.push(x), wait: 400,
    remote: Promise.resolve({read: async () => { await gate; return {sound: 'pad'}; }, write: async d => { written.push(d); }})});
  s.save({...DEFAULTS, sound: 'epiano'});
  release(); await tick(); await tick();
  assert.equal(applied.length, 1);
  t.mock.timers.tick(400); await tick(); await tick();
  assert.equal(written.length, 1);
  assert.equal(written[0].sound, 'epiano');
});
test('saves are batched, local is immediate', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const {startSettings, DEFAULTS} = load();
  let localWrites = 0; const written = [];
  const storage = {getItem: () => null, setItem: () => { localWrites++; }};
  const s = startSettings({storage, apply() {}, wait: 400,
    remote: Promise.resolve({read: async () => undefined, write: async d => { written.push(d); }})});
  await tick();
  s.save({...DEFAULTS, volume: 10}); s.save({...DEFAULTS, volume: 20}); s.save({...DEFAULTS, volume: 30});
  assert.equal(localWrites, 3); assert.equal(written.length, 0);
  t.mock.timers.tick(400); await tick(); await tick();
  assert.equal(written.length, 1); assert.equal(written[0].volume, 30);
});
test('no database still works', async () => {
  const {startSettings, DEFAULTS} = load();
  const makers = [() => null, () => Promise.resolve(null), () => Promise.reject(new Error('x')),
    () => Promise.resolve({read: async () => { throw new Error('r'); }, write: async () => { throw new Error('w'); }})];
  for (const make of makers) {
    const remote = make();
    const applied = [];
    const s = startSettings({storage: null, apply: x => applied.push(x), wait: 0, remote});
    s.save(DEFAULTS); await tick(); await tick(); await new Promise(r => setTimeout(r, 5));
    assert.equal(applied[0].mode, DEFAULTS.mode);
  }
});
