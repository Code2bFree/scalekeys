import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page = readFileSync(new URL('../scalekeys.html', import.meta.url), 'utf8');
const code = page.slice(page.indexOf('// midiout:begin'), page.indexOf('// midiout:end'));
const {cleanChannel, midiMessage, allNotesOffMessage, createMidiSender, readMidiChoice, writeMidiChoice} =
  new Function(code + '; return {cleanChannel, midiMessage, allNotesOffMessage, createMidiSender, readMidiChoice, writeMidiChoice};')();
// The page's own note mapping, so the test pins "the key you see is the note that goes out".
const mapping = page.slice(page.indexOf('// mapping:begin'), page.indexOf('// mapping:end'));
const {noteForIndex} = new Function(mapping + '; return {noteForIndex};')();

test('note numbers: Z in C major at octave 2 is C2 = 36, Equal is the 45th key', () => {
  assert.equal(noteForIndex(0, 'scale', 0, 'major', 2), 36);
  assert.equal(noteForIndex(7, 'scale', 0, 'major', 2), 48);
  assert.equal(noteForIndex(0, 'free', 0, 'major', 2), 36);
  assert.equal(noteForIndex(44, 'free', 0, 'major', 2), 80);
  assert.equal(noteForIndex(2, 'scale', 9, 'minor', 3), 48 + 9 + 3);
});
test('note-on and note-off bytes: status, note, velocity', () => {
  assert.deepEqual(midiMessage('on', 60, 1), [0x90, 60, 100]);
  assert.deepEqual(midiMessage('off', 60, 1), [0x80, 60, 0]);
  assert.deepEqual(midiMessage('on', 60, 16, 64), [0x9F, 60, 64]);
  assert.deepEqual(midiMessage('off', 127, 3), [0x82, 127, 0]);
  assert.equal(midiMessage('on', 60, 1, 0)[2], 1, 'a note-on never has velocity 0 (that means off)');
  assert.equal(midiMessage('on', 60, 1, 300)[2], 127);
});
test('the channel picker is 1 to 16 and falls back to 1', () => {
  assert.deepEqual([1, 16, '5'].map(cleanChannel), [1, 16, 5]);
  assert.deepEqual([0, 17, 'x', null, 2.5, undefined].map(cleanChannel), [1, 1, 1, 1, 1, 1]);
  assert.deepEqual(allNotesOffMessage(1), [0xB0, 123, 0]);
  assert.deepEqual(allNotesOffMessage(10), [0xB9, 123, 0]);
});
function fake() {
  const out = {sent: [], send(b) { this.sent.push([...b]); }};
  return {out, sender: createMidiSender(() => out.active === false ? null : out)};
}
test('press and release send on then off to the output', () => {
  const {out, sender} = fake();
  sender.send('on', 60, 1); sender.send('off', 60, 1);
  assert.deepEqual(out.sent, [[0x90, 60, 100], [0x80, 60, 0]]);
});
test('with no output nothing is sent and nothing is remembered', () => {
  const sender = createMidiSender(() => null);
  sender.send('on', 60, 1); sender.panic(1);
  assert.equal(sender.sounding().size, 0);
});
test('a release after the channel changed still goes to the channel the note started on', () => {
  const {out, sender} = fake();
  sender.send('on', 60, 2); sender.send('off', 60, 7);
  assert.deepEqual(out.sent[1], [0x81, 60, 0]);
});
test('panic ends every sounding note, then all-notes-off on its channel and the current one', () => {
  const {out, sender} = fake();
  sender.send('on', 60, 2); sender.send('on', 64, 2);
  out.sent.length = 0;
  sender.panic(5);
  assert.deepEqual(out.sent.slice(0, 2), [[0x81, 60, 0], [0x81, 64, 0]]);
  assert.deepEqual(out.sent.slice(2).sort(), [[0xB1, 123, 0], [0xB4, 123, 0]]);
  assert.equal(sender.sounding().size, 0);
});
test('an output that throws never breaks playing', () => {
  const sender = createMidiSender(() => ({send() { throw new Error('unplugged'); }}));
  sender.send('on', 60, 1); sender.send('off', 60, 1); sender.panic(1);
});
test('the remembered choice survives, and broken storage never throws', () => {
  const mem = {}; const ok = {getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }};
  assert.deepEqual(readMidiChoice(ok), {output: '', channel: 1});
  writeMidiChoice(ok, {output: 'abc', channel: 4});
  assert.deepEqual(readMidiChoice(ok), {output: 'abc', channel: 4});
  const broken = {getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }};
  assert.deepEqual(readMidiChoice(broken), {output: '', channel: 1});
  assert.deepEqual(readMidiChoice(null), {output: '', channel: 1});
  writeMidiChoice(broken, {output: 'x', channel: 1}); writeMidiChoice(null, {output: 'x', channel: 1});
});
