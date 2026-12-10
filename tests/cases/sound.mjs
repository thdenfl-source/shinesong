// 로터 소리 — 3D 창의 SOUND 버튼. 땅에서는 이륙 전, 바퀴가 떨어지면 이륙 후 소리가 나고
// 뜨고 내려앉을 때 겹쳐 바뀐다(16-sound.js).
//
// 검사 브라우저는 파일(file://)을 fetch 로 받지 못해 소리 자체는 내지 못한다 — 소리 파일은
// 여기(Node)에서 직접 읽어 보고, 섞는 셈은 가짜 소리 장치로 본다.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib/env.mjs';

export const name = '로터 소리';

// 16비트 모노 WAV 를 읽는다(머리말 · 표본)
function readWav(file) {
  const b = fs.readFileSync(file);
  const riff = b.toString('ascii', 0, 4), wave = b.toString('ascii', 8, 12);
  let off = 12, fmt = null, data = null;
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4), len = b.readUInt32LE(off + 4);
    if (id === 'fmt ') fmt = { ch: b.readUInt16LE(off + 10), sr: b.readUInt32LE(off + 12), bits: b.readUInt16LE(off + 22) };
    if (id === 'data') data = b.subarray(off + 8, off + 8 + len);
    off += 8 + len + (len & 1);
  }
  const n = data ? data.length / 2 : 0, x = new Float64Array(n);
  for (let i = 0; i < n; i++) x[i] = data.readInt16LE(i * 2) / 32768;
  return { riff, wave, fmt, x };
}
const rmsDb = a => 20 * Math.log10(Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length));

export async function run(page, t) {
  // ── 소리 파일 — 끊김 없이 되풀이되게 다듬은 WAV ──
  for (const [f, want] of [['heli-ground.wav', '이륙 전'], ['heli-flight.wav', '이륙 후'], ['b206-ground.wav', 'Bell 206(단발) 이륙 전'], ['b206-flight.wav', 'Bell 206(단발) 이륙 후']]) {
    const w = readWav(path.join(ROOT, 'sounds', f));
    const sr = w.fmt ? w.fmt.sr : 0, dur = w.x.length / (sr || 1);
    t.ok(w.riff === 'RIFF' && w.wave === 'WAVE' && w.fmt && w.fmt.ch === 1 && w.fmt.bits === 16 && sr === 22050,
      `${want} 소리(${f}) — 16비트 모노 22.05kHz WAV (${dur.toFixed(1)}초)`);
    const head = w.x.subarray(0, sr / 2), tail = w.x.subarray(w.x.length - sr / 2);
    const d = Math.abs(rmsDb(head) - rmsDb(tail));
    t.ok(dur > 5 && d < 1.5 && Math.abs(w.x[0] - w.x[w.x.length - 1]) < 0.05,
      `${want} 소리는 끝과 처음이 이어진다 — 되풀이해도 크기가 튀지 않는다 (끝·처음 ${d.toFixed(1)}dB 차)`);
  }

  // PA(A790) SIREN · TRILL — 사용자가 준 녹음을 되풀이 WAV 로(sounds/pa-loop.py) · 높은 소리라 이음매는 '보통 한 걸음' 안이면 된다
  // APU 작동 — 사용자가 준 UH-60 녹음에서 APU 만 돌던 앞부분(사람 목소리 · 엔진 소리 없음 — sounds/apu-loop.py)
  for (const [f, want, lo, hi] of [['pa-siren.wav', 'PA SIREN', 4, 5], ['pa-trill.wav', 'PA TRILL', 3, 4], ['apu-run.wav', 'APU 작동', 3, 4.5]]) {
    const w = readWav(path.join(ROOT, 'sounds', f));
    const sr = w.fmt ? w.fmt.sr : 0, dur = w.x.length / (sr || 1), n = w.x.length;
    const steps = Array.from({ length: n - 1 }, (_, i) => Math.abs(w.x[i + 1] - w.x[i])).sort((a, b) => a - b);
    const p995 = steps[Math.floor(steps.length * 0.995)], seam = Math.abs(w.x[0] - w.x[n - 1]);
    const d = Math.abs(rmsDb(w.x.subarray(0, sr / 4)) - rmsDb(w.x.subarray(n - sr / 4)));
    t.ok(w.riff === 'RIFF' && w.fmt && w.fmt.ch === 1 && w.fmt.bits === 16 && sr === 22050 && dur > lo && dur < hi && seam <= p995 && d < 3,
      `${want}(${f}) — 16비트 모노 22.05kHz · 한 바퀴 ${dur.toFixed(2)}초 · 이음매 ${seam.toFixed(3)}(보통 ${p995.toFixed(3)} 안) · 끝·처음 ${d.toFixed(1)}dB 차`);
  }

  // ── 버튼 — 3D 창의 FLY 아래 ──
  const btn = await page.evaluate(() => {
    const b = document.getElementById('snd-btn'), f = document.getElementById('fly3d-btn');
    return { inside: !!(b && b.closest('#map3d')), txt: b ? b.textContent : '', on: sndOn,
             // 3D 조작 칸(#ctl3d-body)에 차례로 놓인다 — SOUND 가 FLY 바로 다음(아래)
             below: !!(b && f && b.parentElement === f.parentElement && (f.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)) };
  });
  t.ok(btn.inside && btn.below, '3D 창 FLY 버튼 아래에 SOUND 버튼이 있다');
  t.ok(!btn.on && /SOUND/.test(btn.txt) && /🔇/.test(btn.txt), `처음에는 꺼져 있다 (${btn.txt})`);

  // ── 땅 · 바퀴가 가벼울 때 · 공중 — 섞는 몫의 목표 ──
  const tgt = await page.evaluate(() => {
    if (!simModeOn) toggleSimMode(true);
    if (S.running) toggleSim();
    const o = {};
    _simOnGnd = true; simLow = false; o.gnd = sndMixTarget();
    simLow = true; o.low = sndMixTarget();
    _simOnGnd = false; simLow = false; o.air = sndMixTarget();
    return o;
  });
  t.ok(tgt.gnd === 0 && tgt.air === 1, '땅에서는 이륙 전 소리, 공중에서는 이륙 후 소리다');
  t.ok(tgt.low > 0 && tgt.low < 0.5, `바퀴가 떨어지기 직전(LIGHT ON WHEELS)에는 이륙 후 소리를 조금 미리 섞는다 (${tgt.low})`);

  // ── 겹쳐 바뀐다 — 2.5초에 걸쳐, 같은 힘 곡선 ──
  const fade = await page.evaluate(() => {
    const g = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
    const fake = { ctx: { currentTime: 0 }, master: { gain: g() }, gGnd: { gain: g() }, gAir: { gain: g() }, src: [], buf: {} };
    const was = { snd: _snd, on: sndOn, run: S.running };
    _snd = fake; sndOn = true; S.running = true;
    _simOnGnd = true; simLow = false; sndMix = 0; sndTick(0.016);
    const o = { gnd: [fake.gGnd.gain.value, fake.gAir.gain.value], vol: fake.master.gain.value };
    _simOnGnd = false;                                  // 바퀴가 떨어졌다
    sndTick(1.0); o.t1 = sndMix;
    const [a, b] = [fake.gGnd.gain.value, fake.gAir.gain.value]; o.pow1 = a * a + b * b; o.both1 = a > 0.1 && b > 0.1;
    sndTick(1.5); o.t25 = sndMix; o.air = [fake.gGnd.gain.value, fake.gAir.gain.value];
    _simOnGnd = true;                                    // 내려앉았다
    sndTick(1.25); o.back = sndMix;
    _simOnGnd = false; S.running = false; sndTick(0.016); o.paused = fake.master.gain.value;
    _simOnGnd = true; sndTick(0.016); o.pausedGnd = fake.master.gain.value;
    S.running = true; sndOn = false; sndTick(0.016); o.off = fake.master.gain.value;
    _snd = was.snd; sndOn = was.on; S.running = was.run; sndMix = 0;
    return o;
  });
  t.ok(fade.gnd[0] === 1 && fade.gnd[1] === 0 && fade.vol > 0, '땅에서 날면 이륙 전 소리만 난다');
  t.ok(Math.abs(fade.t1 - 0.4) < 1e-6 && fade.both1 && Math.abs(fade.pow1 - 1) < 1e-6,
    `바퀴가 떨어지면 두 소리가 겹쳐 바뀐다 — 1초에 ${(fade.t1 * 100).toFixed(0)}% (크기는 그대로 · 같은 힘 곡선)`);
  t.ok(fade.t25 === 1 && fade.air[0] < 1e-9 && fade.air[1] === 1, '2.5초면 이륙 후 소리만 난다');
  t.ok(Math.abs(fade.back - 0.5) < 1e-6, `내려앉으면 거꾸로 겹쳐 이륙 전 소리로 돌아간다 (1.25초에 ${(fade.back * 100).toFixed(0)}%)`);
  t.ok(fade.paused === 0 && fade.off === 0, '공중에서 PAUSE 이거나 SOUND 를 끄면 소리가 잦아든다');
  t.ok(fade.pausedGnd > 0, '땅 위에서는 PAUSE 여도 엔진이 돌면(NR) 로터 소리가 난다');

  // ── 크기는 토크를 따른다 — 토크 0% 에서 70%, 100% 이상이면 100% ──
  const vol = await page.evaluate(() => {
    const g = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
    const fake = { ctx: { currentTime: 0 }, master: { gain: g() }, gGnd: { gain: g() }, gAir: { gain: g() }, src: [], buf: {} };
    const was = { snd: _snd, on: sndOn, run: S.running, tq: S.tq };
    _snd = fake; sndOn = true; S.running = true; _simOnGnd = false;
    const at = tq => { S.tq = tq; sndTick(0.016); return fake.master.gain.value / SND_VOL; };
    const o = { t0: at(0), t50: at(50), t100: at(100), t130: at(130), shown: tqShown() };
    _snd = was.snd; sndOn = was.on; S.running = was.run; S.tq = was.tq; sndMix = 0;
    return o;
  });
  t.ok(Math.abs(vol.t0 - 0.7) < 1e-9 && Math.abs(vol.t50 - 0.85) < 1e-9 && Math.abs(vol.t100 - 1) < 1e-9 && Math.abs(vol.t130 - 1) < 1e-9,
    `소리 크기는 토크를 따른다 — 0% → ${(vol.t0 * 100).toFixed(0)}% · 50% → ${(vol.t50 * 100).toFixed(0)}% · 100% → ${(vol.t100 * 100).toFixed(0)}% · 130% → ${(vol.t130 * 100).toFixed(0)}%`);

  // ── 엔진을 모두 끄면 NR 이 내려가며 로터 소리도 잦아든다 · Cockpit Mode 가 시작되면 소리가 켜진다 ──
  const nrv = await page.evaluate(() => {
    const g = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
    const rate = { playbackRate: g() };
    const fake = { ctx: { currentTime: 0 }, master: { gain: g() }, gGnd: { gain: g() }, gAir: { gain: g() }, src: [rate], buf: {} };
    const was = { snd: _snd, on: sndOn, run: S.running, ep: window.engParams };
    _snd = fake; sndOn = true; S.running = true; _simOnGnd = true;
    const ep0 = window.engParams, at = nr => { window.engParams = () => Object.assign(ep0(), { nr }); sndTick(0.016); return [fake.master.gain.value, rate.playbackRate.value]; };
    const o = { n100: at(100), n50: at(50), n3: at(3), n0: at(0) };
    window.engParams = was.ep; _snd = was.snd; sndOn = was.on; S.running = was.run; sndMix = 0;
    o.sysOff = (() => { const s0 = simEngSt[1]; simEngSt[1] = 'OFF'; const r = sysSndState().eng[1].ph; simEngSt[1] = s0; return r; })();
    // Cockpit Mode — 소리가 켜진다
    sndOn = false; try { localStorage.setItem('simSound', '0'); } catch (e) {}
    if (typeof sndAutoOn === 'function') sndAutoOn(); o.auto = sndOn && localStorage.getItem('simSound') === '1' && /🔊/.test(document.getElementById('snd-btn').textContent);
    sndOn = false; updateSoundBtn(); try { localStorage.setItem('simSound', '0'); } catch (e) {}
    o.hook = !/sndAutoOn\(\)/.test(String(cockpitStart)) && SND_RESTORE === false;
    return o;
  });
  t.ok(nrv.n100[0] > 0 && nrv.n50[0] > 0 && nrv.n50[0] < nrv.n100[0] * 0.6 && nrv.n3[0] === 0 && nrv.n0[0] === 0,
    `엔진을 끄면 NR 따라 로터 소리가 잦아든다 — NR 100 ${nrv.n100[0].toFixed(2)} · 50 ${nrv.n50[0].toFixed(2)} · 3% 아래 무음`);
  t.ok(nrv.n100[1] === 1 && nrv.n50[1] < 1, `NR 이 낮으면 소리도 낮고 느려진다 (빠르기 ${nrv.n50[1].toFixed(2)})`);
  t.ok(nrv.sysOff === 'OFF', '연료 레버 · ENG 로 엔진을 꺼도 엔진 소리가 꺼진다');
  t.ok(nrv.auto && nrv.hook, '처음 열면 SOUND 는 꺼짐(Cockpit Mode 를 시작해도 저절로 켜지 않는다) · sndAutoOn 은 남아 있다');
  const xf = await page.evaluate(() => {
    const mem = { apuSpool: 0, eSpool: { 1: 0, 2: 0 }, post: { 1: 0, 2: 0 } };
    const st = (ph, ng, apu) => ({ apu: { spool: apu }, eng: { 1: { ph, ng, starting: ph === 'CRANK' || ph === 'IGN' }, 2: { ph: 'RUN', ng: 80, starting: false } } });
    const o = {};
    for (let i = 0; i < 10; i++) sysSndLevels(st('IGN', 50, 1), mem, 0.1);
    o.start = sysSndLevels(st('IGN', 54, 1), mem, 0.1).eng[1];
    o.run0 = sysSndLevels(st('RUN', 60, 1), mem, 0.1).eng[1];
    for (let i = 0; i < 40; i++) sysSndLevels(st('RUN', 62, 1), mem, 0.1);
    o.run4 = sysSndLevels(st('RUN', 62, 1), mem, 0.1).eng[1];
    for (let i = 0; i < 45; i++) sysSndLevels(st('RUN', 62, 1), mem, 0.1);
    o.run9 = sysSndLevels(st('RUN', 62, 1), mem, 0.1).eng[1];
    o.cold2 = sysSndLevels(st('RUN', 62, 1), mem, 0.1).eng[2];   // 시동 없이 처음부터 돌던 엔진
    o.apuOn = mem.apuSpool; sysSndLevels(st('RUN', 62, 0), mem, 0.3); o.apu03 = mem.apuSpool; sysSndLevels(st('RUN', 62, 0), mem, 0.3); o.apu06 = mem.apuSpool;
    o.nrUp = sndNrGain(20) < sndNrGain(60) && sndNrGain(60) < sndNrGain(100);
    return o;
  });
  t.ok(xf.start > 0.5 && xf.run0 > 0.5 && xf.run4 < xf.run0 * 0.6 && xf.run4 > 0 && xf.run9 === 0 && xf.cold2 === 0 && xf.nrUp,
    `엔진 시동이 끝나면 8초에 걸쳐 시동 소리가 잦아들고 로터 소리가 NR 따라 차오른다 (${xf.start.toFixed(2)} → ${xf.run0.toFixed(2)} → 4초 ${xf.run4.toFixed(2)} → 9초 ${xf.run9})`);
  t.ok(xf.apuOn === 1 && xf.apu03 > 0 && xf.apu06 === 0, `APU 는 OFF 하면 곧바로(0.5초) 꺼진다 (${xf.apu03.toFixed(2)} → ${xf.apu06})`);
  // ── APU 녹음 소리 — 검사 브라우저는 file:// 을 받지 못해 합성 소리로 돈다 → 파일 내용을 넣어 되풀이를 걸어 본다 ──
  const apuB64 = fs.readFileSync(path.join(ROOT, 'sounds', 'apu-run.wav')).toString('base64');
  const ap = await page.evaluate(async b64 => {
    const o = {}, was = sndOn;
    if (!sndOn) toggleSound();
    sysSndTick(0.1);
    await new Promise(r => setTimeout(r, 300));   // 받기(file:// 이라 실패)가 끝나기를
    o.fallback = !!_ss && !!_ss.apuF && !_ss.apuF.ok;
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const buf = await new Promise((ok, no) => _snd.ctx.decodeAudioData(bin.buffer, ok, no));
    _ssApuPlay(_ss.apuF, buf);
    const F = _ss.apuF;
    o.play = F.ok && F.src.loop && F.src.buffer.numberOfChannels === 1 && F.src.buffer.duration > 3;
    const at = ms => { _apuOnT = performance.now() - ms; for (let i = 0; i < 5; i++) sysSndTick(0.1); return [F.lv, F.rt]; };
    ovhdSet('apuContr', 'ON');
    o.s1 = at(1000); o.s8 = at(8000); o.run = at(20000);
    ovhdSet('apuContr', 'OFF'); _apuOnT = null; sysSndTick(0.1); o.off1 = [F.lv, F.rt];
    for (let i = 0; i < 8; i++) sysSndTick(0.1); o.off = [F.lv, F.rt];
    o.fn = apuFileGain(0) === 0 && apuFileRate(1) === 1 && apuFileGain(0.3) < apuFileGain(1) * 0.3;
    if (sndOn !== was) toggleSound();
    return o;
  }, apuB64);
  t.ok(ap.fallback, 'APU 녹음 파일을 받지 못하면(file://) 예전 합성 소리로 돈다');
  t.ok(ap.play && ap.fn, 'APU 녹음(apu-run.wav)을 받으면 모노 되풀이로 건다');
  t.ok(ap.s1[1] < 0.6 && ap.s8[1] > ap.s1[1] && ap.s8[1] < 1 && ap.run[1] === 1 && ap.s1[0] < ap.s8[0] && ap.s8[0] < ap.run[0] && ap.run[0] > 0.5,
    `APU 시동 — 녹음 소리가 느리게(${ap.s1[1].toFixed(2)}배) → 제 속도(1배)로 차오르고 크기도 커진다 (1초 ${ap.s1[0].toFixed(2)} · 8초 ${ap.s8[0].toFixed(2)} · 작동 ${ap.run[0].toFixed(2)})`);
  t.ok(ap.off1[0] < ap.run[0] && ap.off1[1] < 1 && ap.off[0] === 0,
    `APU OFF — 녹음 소리도 음이 내려가며 0.5초 안에 꺼진다 (${ap.off1[0].toFixed(2)} → ${ap.off[0]})`);

  // ── 버튼을 누르면 켜지고, 이 기기에 적어 둔다 ──
  const tog = await page.evaluate(() => {
    const b = document.getElementById('snd-btn');
    b.click();
    const on = { on: sndOn, txt: b.textContent, cls: b.classList.contains('on'), pref: localStorage.getItem('simSound'), ctx: !!_snd };
    b.click();
    const off = { on: sndOn, txt: b.textContent, pref: localStorage.getItem('simSound') };
    return { on, off };
  });
  t.ok(tog.on.on && tog.on.cls && /🔊/.test(tog.on.txt) && tog.on.pref === '1' && tog.on.ctx,
    `누르면 켜진다 — 소리 장치를 열고 이 기기에 적어 둔다 (${tog.on.txt})`);
  t.ok(!tog.off.on && /🔇/.test(tog.off.txt) && tog.off.pref === '0', '다시 누르면 꺼진다');
  // ── 소리 크기 — SOUND 아래 − / + (10% 씩 · 로터 소리에 곱한다 · 이 기기에 적어 둔다) ──
  const sv = await page.evaluate(() => {
    const g = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
    const fake = { ctx: { currentTime: 0 }, master: { gain: g() }, gGnd: { gain: g() }, gAir: { gain: g() }, src: [], buf: {} };
    const was = { snd: _snd, on: sndOn, run: S.running };
    const o = {}, row = document.getElementById('snd-vol'), btn = d => row.querySelector(`[data-arg='[${d}]']`).click();
    o.row = !!row && !!row.closest('#ctl3d') && row.previousElementSibling && row.previousElementSibling.id === 'snd-btn';
    sndVol = 100; _snd = fake; sndOn = true; S.running = true; _simOnGnd = false;
    sndTick(0.016); const full = fake.master.gain.value;
    btn(-10); btn(-10); btn(-10); sndTick(0.016); o.v70 = sndVol; o.ratio = fake.master.gain.value / full;
    o.txt = document.getElementById('snd-vol-v').textContent; o.pref = localStorage.getItem('simSoundVol');
    for (let i = 0; i < 12; i++) btn(-10); o.min = sndVol; sndTick(0.016); o.mute = fake.master.gain.value;
    for (let i = 0; i < 12; i++) btn(10); o.max = sndVol;
    _snd = was.snd; sndOn = was.on; S.running = was.run; sndMix = 0;
    return o;
  });
  t.ok(sv.row && sv.v70 === 70 && Math.abs(sv.ratio - 0.7) < 1e-6 && sv.txt === '70%' && sv.pref === '70',
    `SOUND 아래 소리 크기 − / + — 10% 씩 · 70% 면 로터 소리도 70% (${sv.txt})`);
  t.ok(sv.min === 0 && sv.mute === 0 && sv.max === 100, '소리 크기는 0~100% 안에서');
  t.ok(page.errors.length === 0, `소리를 켜고 끄는 동안 오류가 없다${page.errors.length ? ' — ' + page.errors.join(' / ') : ''}`);
}
