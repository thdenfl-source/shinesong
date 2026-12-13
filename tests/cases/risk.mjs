// 묶음 2 — 코드 위험(늦게 읽기 · 화면을 여닫을 때 타이머/그래픽 문맥이 쌓이지 않는가 · NPX 상태 공유 · 화면 돌리기)
//   5 기종 전용 파일이 모두 읽혔다(acReady · acLoadInfo) · 6 화면을 여닫아도 타이머 · 그림 박자가 늘지 않는다
//   9 전탐석(EO/IR · NAVI · 호이스트 카메라) 3D 지도를 닫으면 그래픽 문맥(WebGL)을 돌려준다 — 여닫아도 쌓이지 않는다
//   10 휴대폰을 돌리면(세로 → 가로) 새로 연 것과 같은 크기 · orientationchange 뒤 한 번 더 맞춘다
//   8 NPX138 — 흰수리 · S-92 가 같은 무전기 상태(localStorage 'npx138')를 쓴다(한쪽에서 바꾸면 다른 기종에서도)
import { openApp } from '../lib/env.mjs';
export const name = '코드 위험';

export async function run(page, t) {
  await page.waitForFunction(() => typeof schedStats === 'function' && typeof gl3dMaps === 'function', null, { timeout: 30000 });

  // ── 5 늦게 읽기 ──
  const A = await page.evaluate(() => ({ ready: acReady(), left: acLoadInfo().filter(s => !s.st).map(s => s.src) }));
  t.ok(A.ready && A.left.length === 0, `기종 전용 파일 — 모두 처리됐다(acReady ${A.ready} · 남은 것 ${A.left.join(',') || '없음'})`);

  // ── 6 · 9 화면 여닫기 — 타이머 · 그림 박자 · 3D 그래픽 문맥 ──
  const cycle = () => page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    SIMPLE_SCREENS.map(s => s[0]).filter(k => k !== 'msn' && k !== 'map').forEach(k => { try { simpleModeStart(k); } catch (e) { _swallow(e); } });
    simpleExit();
    cockpitStart(); await w(600); cockpitExit(); await w(300);
    // 전탐석 — 전원을 넣고 네 칸(NAVI 지도 · 호이스트 카메라 · 레이더 · EO/IR)
    simpleModeStart('msn'); ovhdSet('mpp2', 'IN'); dvr.pwr = false; dvrPress('power'); dvr.boot = 0; disp.pwr = true; dispSet({ lay: 'quad' });
    let maps = [];
    for (let i = 0; i < 40 && maps.length < 2; i++) { await w(200); maps = gl3dMaps().filter(m => m.id !== 'main'); }
    const ids = maps.map(m => m.id).sort().join(','), gls = maps.map(m => { const c = m.map.getCanvas(); return c.getContext('webgl2') || c.getContext('webgl'); }).filter(Boolean);
    simpleExit();
    for (let i = 0; i < 50 && gl3dMaps().some(m => m.id !== 'main'); i++) await w(200);   // EO/IR 는 5초 쉬면 거둔다(EO_IDLE_MS)
    return { ids, gl: gls.length, lost: gls.filter(g => g.isContextLost()).length, left: gl3dMaps().filter(m => m.id !== 'main').map(m => m.id).join(','),
      sched: schedStats().tasks, frame: frameStats().list.length };
  });
  const c1 = await cycle(), c2 = await cycle(), c3 = await cycle();
  t.ok(c3.sched <= c1.sched && c3.frame <= c1.frame, `화면을 세 번 여닫아도 타이머 · 그림 박자가 늘지 않는다(타이머 ${c1.sched} → ${c3.sched} · 박자 ${c1.frame} → ${c3.frame})`);
  const glOk = c => c.gl >= 2 && c.lost === c.gl && c.left === '';
  if (c1.gl === 0) t.ok(true, `(이 브라우저는 3D 지도를 만들지 못한다 — 건너뜀 · ${c1.ids})`);
  else t.ok(glOk(c1) && glOk(c2) && glOk(c3),
    `전탐석 3D 지도(${c1.ids}) — 닫으면 그래픽 문맥을 돌려준다(세 번 모두 ${[c1, c2, c3].map(c => c.lost + '/' + c.gl).join(' · ')} · 남은 지도 ${c3.left || '없음'})`);

  // ── 10 화면 돌리기 ──
  // 창 크기를 바꾸면 상자 크기(getBoundingClientRect)는 바로 바뀌지만 resize 신호(→ resizePFD 가 캔버스 크기를 고친다)는 다음 그림 박자에 온다.
  //   부하로 박자가 늦으면 '새 상자 + 옛 캔버스'를 두 번 읽고 자리 잡았다고 본 일이 있었다(tests/flaky.md) — 두 박자 그린 뒤에 잰다
  const fit = () => page.evaluate(async () => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const v = document.getElementById('simple-view'), vr = v.getBoundingClientRect();
    const ks = [...v.querySelectorAll('canvas, svg, .ov-stage, .s9-host')].filter(e => e.getBoundingClientRect().width > 50).slice(0, 4);
    return [Math.round(vr.width), Math.round(vr.height)].concat(ks.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), e.tagName === 'CANVAS' ? e.width + 'x' + e.height : ''].join(' '); })).join(' | ');
  });
  // 크기가 자리 잡을 때까지(0.25초 간격으로 두 번 같으면) — 고정 대기는 부하가 걸리면 모자란다(tests/flaky.md)
  const settle = async (not) => { let p = null; for (let i = 0; i < 24; i++) { await page.waitForTimeout(250); const q = await fit(); if (q === p && q !== not) return q; p = q; } return p; };
  const bad = [];
  for (const k of ['pfd', 'cdu', 'ovhd', 'lcon']) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(k => simpleModeStart(k), k);
    const p = await settle();
    await page.setViewportSize({ width: 844, height: 390 });
    const a = await settle(p);
    await page.evaluate(k => { simpleExit(); simpleModeStart(k); }, k);
    const b = await settle();
    if (a !== b) bad.push(`${k}: ${a} ≠ ${b}`);
    await page.evaluate(() => simpleExit());
  }
  t.ok(bad.length === 0, `휴대폰을 돌리면(390×844 → 844×390) 새로 연 것과 같은 크기 — PFD · CDU · UPPER · LOWER` + (bad.length ? ' — ' + bad.join(' / ') : ''));
  const R = await page.evaluate(async () => {
    const n0 = rotRefitN; let rs = 0; const on = () => rs++;
    window.addEventListener('resize', on);
    window.dispatchEvent(new Event('orientationchange')); window.dispatchEvent(new Event('orientationchange'));
    await new Promise(r => setTimeout(r, 600));
    window.removeEventListener('resize', on);
    return { n: rotRefitN - n0, rs };
  });
  t.ok(R.n === 1 && R.rs >= 1, `돌린 뒤(orientationchange 두 번) — 자리 잡고 한 번 더 맞춘다(${R.n}번 · resize ${R.rs})`);
  await page.setViewportSize({ width: 1400, height: 900 });

  // ── 8 NPX138 — 흰수리 · S-92 같은 상태 ──
  const N1 = await page.evaluate(() => {
    if (!npx.on) npxMn(1);
    npx.edit = 'NORM'; npx.scanSw = 'NORM'; npx.ch = 1; npxChanSw(1); npxChanSw(1);
    consoleSaveFlush();   // 콘솔 저장은 모아서 한다(00-sched.js) — 다른 탭이 읽기 전에 지금
    const v = JSON.parse(localStorage.getItem('npx138') || '{}');
    return { ch: npx.ch, saved: v.ch, ac: AC_TYPE };
  });
  t.ok(N1.ch === 3 && N1.saved === 3, `흰수리 NPX — CHAN 두 번 → CH ${N1.ch}(저장 ${N1.saved})`);
  // S-92 는 같은 브라우저 문맥(같은 localStorage)의 새 탭으로 연다 — 3D 지도를 여러 번 만들고 거둔 이 페이지를
  //   다시 불러오면 바쁜 CI 에서 60초가 넘게 멈췄다(tests/flaky.md). 기종을 바꾸면 앱도 페이지를 새로 여는 것과 같다
  const p2 = await openApp(null, { context: page.context(), ac: 's92' });
  try {
    await p2.waitForFunction(() => typeof s92ConAct === 'function' && typeof npx === 'object' && npx, null, { timeout: 30000 });
    // 탭 사이 저장(localStorage)은 바쁜 CI 에서 새 탭이 켜진 뒤에 닿기도 한다 — 앱이 storage 신호로 이어 받으니 닿을 때까지 기다린다(tests/flaky.md)
    await p2.waitForFunction(() => npx.ch === 3, null, { timeout: 8000 }).catch(() => {});
    const N2 = await p2.evaluate(() => {
      const o = { ac: AC_TYPE, ch: npx.ch, lcd: (npxLines().l || []).join('/') };
      s92ConAct('npxChan', 1); o.ch2 = npx.ch; consoleSaveFlush(); o.saved = JSON.parse(localStorage.getItem('npx138') || '{}').ch;
      npx.ch = 1; _npxSave(); consoleSaveFlush();   // 처음대로
      return o;
    });
    t.ok(N2.ac === 's92' && N2.ch === 3 && /\b03\b|CH ?3\b/.test(N2.lcd), `S-92 NPX — 흰수리에서 고른 CH 3 그대로(${N2.lcd})`);
    t.ok(N2.ch2 === 4 && N2.saved === 4, `S-92 에서 CHAN → CH ${N2.ch2} · 같은 저장(${N2.saved}) — 흰수리로 돌아가도 이어진다`);
    const e2 = (p2.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
    t.ok(e2.length === 0, 'S-92 탭 오류 없음' + (e2.length ? ' — ' + e2.slice(0, 2).join(' / ') : ''));
  } finally { await p2.close().catch(() => {}); }

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
