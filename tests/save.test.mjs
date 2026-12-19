import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const page = readFileSync(new URL('../scalekeys.html', import.meta.url), 'utf8');
const code = page.slice(page.indexOf('// zip:begin'), page.indexOf('// zip:end'));
const {crc32, zipOfOneFile, saveTake} = new Function(code + '; return {crc32, zipOfOneFile, saveTake};')();
const bytes = new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,224,1,2,3,250,251,252]);
const date = new Date(2026, 10, 27, 10, 16, 54);

test('crc32 matches the standard check value', () => assert.equal(crc32(new TextEncoder().encode('123456789')), 0xCBF43926));
test('zip holds the exact .mid and unzips cleanly', () => {
  writeFileSync('t.zip', zipOfOneFile('scalekeys-2026-11-27-101654.mid', bytes, date));
  execFileSync('unzip', ['-tq', 't.zip']);
  const out = execFileSync('unzip', ['-p', 't.zip']);
  assert.deepEqual([...out], [...bytes]);
  assert.match(execFileSync('unzip', ['-Z1', 't.zip']).toString(), /scalekeys-2026-11-27-101654\.mid/);
});
test('a .mid that downloads accepts is saved as .mid', async () => {
  const calls = []; const d = {save: async r => { calls.push(r.filename); }};
  assert.equal(await saveTake(d, bytes, 'a.mid', date), 'a.mid'); assert.deepEqual(calls, ['a.mid']);
});
test('rejected_extension falls back to a .zip', async () => {
  const calls = [];
  const d = {save: async r => { calls.push(r.filename); if (r.filename.endsWith('.mid')) throw {code: 'rejected_extension'}; }};
  assert.equal(await saveTake(d, bytes, 'a.mid', date), 'a.zip'); assert.deepEqual(calls, ['a.mid', 'a.zip']);
});
test('declined is not hidden', async () => {
  await assert.rejects(saveTake({save: async () => { throw {code: 'declined'}; }}, bytes, 'a.mid', date), {code: 'declined'});
});
test('outside claude.ai the browser downloads the .mid itself', async () => {
  const block = page.slice(page.indexOf('// download:begin'), page.indexOf('// download:end'));
  const links = [];
  const doc = {createElement: () => ({click() { links.push(this); }})};
  const url = {createObjectURL: blob => 'blob:' + blob.size, revokeObjectURL: () => {}};
  const save = new Function('document', 'URL', 'saveTake', 'setTimeout', block + '; return saveMidi;')(doc, url, saveTake, () => {});
  assert.equal(await save(bytes, 'a.mid'), 'a.mid');
  assert.deepEqual(links.map(a => [a.href, a.download]), [['blob:' + bytes.length, 'a.mid']]);
});
