import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONNECT_TIMEOUT, LivePhase, LiveSupervisor, STALL_TIMEOUT } from '../src/lib/reconnect';

function rig() {
  let t = 1_000_000;
  const opened: string[] = [];
  const phases: LivePhase[] = [];
  let resumed = 0;
  const s = new LiveSupervisor({ now: () => t, open: (u) => opened.push(u), resume: () => resumed++, pause: () => {}, urls: () => ['A', 'B'], onPhase: (p) => phases.push(p) });
  const play = { playing: true, buffering: false, dropped: false };
  const drop = { playing: false, buffering: false, dropped: true };
  const buf = { playing: true, buffering: true, dropped: false };
  /** Simulează bătaia de 500 ms a playerului. */
  const run = (ms: number, sig?: typeof play) => { for (let i = 0; i < ms; i += 500) { t += 500; sig ? s.signal(sig) : s.tick(); } };
  return { s, opened, phases, run, play, drop, buf, resumed: () => resumed };
}

test('pornește și ajunge la redare', () => {
  const r = rig();
  r.s.play();
  r.run(1000, r.buf);
  r.run(500, r.play);
  assert.equal(r.s.phase, 'playing');
  assert.deepEqual(r.opened, ['A']);
});

test('căderea fluxului: reia singur, apoi trece pe fluxul de rezervă', () => {
  const r = rig();
  r.s.play();
  r.run(2000, r.play);
  r.run(30_000, r.drop);
  assert.deepEqual(r.opened.slice(0, 4), ['A', 'A', 'B', 'B']);
  r.run(1000, r.play);
});

test('după reconectare revine la redare', () => {
  const r = rig();
  r.s.play();
  r.run(3000, r.play);
  r.run(1500, r.drop);
  assert.equal(r.opened.length, 2);
  r.run(1000, r.play);
  assert.equal(r.s.phase, 'playing');
});

test('blocaj în buffer: reconectează după prag, nu rămâne agățat', () => {
  const r = rig();
  r.s.play();
  r.run(1000, r.play);
  r.run(STALL_TIMEOUT + 3000, r.buf);
  assert.equal(r.opened.length, 2);
});

test('o pauză scurtă în buffer nu declanșează reconectarea', () => {
  const r = rig();
  r.s.play();
  r.run(1000, r.play);
  r.run(4000, r.buf);
  r.run(1000, r.play);
  assert.equal(r.opened.length, 1);
});

test('server care nu răspunde: încearcă din nou după timpul de așteptare', () => {
  const r = rig();
  r.s.play();
  r.run(CONNECT_TIMEOUT + 2000);
  assert.equal(r.opened.length, 2);
});

test('fără internet anunță și pornește imediat ce revine rețeaua', () => {
  const r = rig();
  r.s.play();
  r.run(2000, r.play);
  r.s.setOnline(false);
  r.run(2000, r.drop);
  assert.equal(r.s.phase, 'offline');
  const n = r.opened.length;
  r.s.setOnline(true);
  assert.equal(r.opened.length, n + 1);
});

test('pauza utilizatorului nu este luată drept întrerupere', () => {
  const r = rig();
  r.s.play();
  r.run(2000, r.play);
  r.run(60_000, { playing: false, buffering: false, dropped: false });
  assert.equal(r.s.phase, 'paused');
  assert.equal(r.opened.length, 1);
  r.s.pause();
  r.run(60_000, r.drop);
  assert.equal(r.opened.length, 1);
});

test('reluare: din memorie dacă pauza e scurtă, de la momentul live dacă e lungă', () => {
  const r = rig();
  r.s.play();
  r.run(2000, r.play);
  r.s.pause();
  r.run(5000);
  r.s.play();
  assert.equal(r.resumed(), 1);
  assert.equal(r.opened.length, 1);
  r.run(1000, r.play);
  r.s.pause();
  r.run(60_000);
  r.s.play();
  assert.equal(r.opened.length, 2);
});

test('play din ecranul de blocare după o pauză lungă reia de la live', () => {
  const r = rig();
  r.s.play();
  r.run(2000, r.play);
  r.s.pause();
  r.run(60_000);
  r.run(500, r.play);
  assert.equal(r.opened.length, 2);
});
