// 묶음 5 — 구조 · 사용성(2026-12 추천 30가지 중)
//   20 기종 전용 꾸밈은 그 기종일 때만 붙는다(appStyleAdd) · 22 큰 파일 나누기(10b-notam · 37c-msn-light · 04b-map-ui) · 파일 크기 상한(tests/check-size.mjs)
//   25 오프라인 — 받아 둔 지도 지역 밖이면 알린다 · 26 첫 안내를 5초 묻기 대신 일(시작 안내가 닫히는 순간)로 · 27 설정 QR — 빠지는 것은 전체 백업 단추로
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from '../lib/env.mjs';
export const name = '구조 · 사용성 묶음';

export async function run(page, t) {
  await page.waitForFunction(() => typeof offlineAreaCheck === 'function' && typeof appStyleTags === 'function' && typeof sqrShow === 'function' && typeof loadNotamRelay === 'function', null, { timeout: 30000 });

  // ── 20 ── 흰수리로 열면 팬더 · CN-235 · KA-32 꾸밈 규칙이 없다
  const C = await page.evaluate(() => {
    const css = (document.getElementById('app-style') || {}).textContent || '';
    return { tags: appStyleTags(), kacon: css.includes('#kacon {'), cnfcp: css.includes('#cn-fcp {'), panrad: css.includes('#panrad {'), len: css.length };
  });
  t.ok(C.tags.length === 0 && !C.kacon && !C.cnfcp && !C.panrad, `20 흰수리 — 기종 전용 꾸밈(팬더 · CN-235 · KA-32)이 붙지 않는다(꾸밈 ${(C.len / 1024).toFixed(0)}KB)`);

  // ── 22 ── 나눈 조각 · 읽는 순서 · 오프라인 목록 · 크기 상한
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const kb = f => fs.statSync(path.join(ROOT, 'js', f)).size / 1024;
  const pairs = [['10-tools.js', '10b-notam.js'], ['37-mission.js', '37c-msn-light.js'], ['04-map.js', '04b-map-ui.js']];
  const order = (a, b) => html.indexOf(`js/${a}`) > 0 && html.indexOf(`js/${a}`) < html.indexOf(`js/${b}`);
  t.ok(pairs.every(([a, b]) => order(a, b) && sw.includes(`'./js/${b}'`) && kb(a) < 60 && kb(b) < 60),
    `22 큰 파일 나누기 — ${pairs.map(([a, b]) => `${a.replace('.js', '')} ${kb(a).toFixed(0)}+${kb(b).toFixed(0)}KB`).join(' · ')} · 읽는 순서 · 오프라인 목록`);
  const F = await page.evaluate(() => ['loadNotamRelay', 'loadNotamFile', 'runGeoSearch', 'hslStep', 'dispSet', 'vccpRender', 'toggleFcp3d', 'toggleRain', 'tileIdleCheck', 'toggleInhib', 'rdrLandRow'].filter(k => typeof window[k] !== 'function'));
  t.ok(F.length === 0, '22 나눈 뒤에도 함수가 모두 있다' + (F.length ? ' — 없음: ' + F.join(', ') : ''));
  let sizeOut = '', sizeOk = true;
  try { sizeOut = execFileSync(process.execPath, [path.join(ROOT, 'tests', 'check-size.mjs')], { encoding: 'utf8' }); } catch (e) { sizeOk = false; sizeOut = String(e.stderr || e.message); }
  t.ok(sizeOk, `22 파일 크기 상한 — ${sizeOut.trim().split('\n')[0]}`);

  // ── 25 ── 오프라인 · 받아 둔 지역 밖
  const O = await page.evaluate(async () => {
    const keep = localStorage.getItem('tileAreas'), lat0 = S.lat, lon0 = S.lon;
    const toasts = [], t0 = window.uiToast; window.uiToast = (m, ...r) => { toasts.push(String(m)); return t0(m, ...r); };
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
    const o = {};
    try {
      localStorage.setItem('tileAreas', JSON.stringify([{ name: '검사 지역', lat: S.lat, lon: S.lon, nm: 10, at: Date.now() }, { name: '안 받은 곳', lat: S.lat + 1, lon: S.lon, nm: 30 }]));
      _offArea.out = false;
      const a = offlineAreaCheck(); o.in = { got: a.got, inside: a.inside && a.inside.name, toasts: toasts.length };
      S.lat = lat0 + 1;                       // 60NM 북쪽 — 받지 않은 곳(at 없음)은 세지 않는다
      const b = offlineAreaCheck(); o.out = { inside: b.inside, toasts: toasts.length, msg: toasts[toasts.length - 1] || '', flag: _offArea.out };
      offlineAreaCheck(); o.once = toasts.length;       // 같은 밖에서는 한 번만
      S.lat = lat0; offlineAreaCheck(); S.lat = lat0 + 1; offlineAreaCheck(); o.again = toasts.length;   // 들어갔다 나가면 또
      localStorage.setItem('tileAreas', '[]'); _offArea.out = false; S.lat = lat0;
      offlineAreaCheck(); o.none = toasts[toasts.length - 1] || '';
    } finally {
      delete navigator.onLine; window.uiToast = t0; S.lat = lat0; S.lon = lon0; _offArea.out = false;
      if (keep === null) localStorage.removeItem('tileAreas'); else localStorage.setItem('tileAreas', keep);
    }
    o.online = offlineAreaCheck() === null;
    return o;
  });
  t.ok(O.in.got === 1 && O.in.inside === '검사 지역' && O.in.toasts === 0, '25 인터넷이 끊겨도 받아 둔 지역 안이면 조용하다(받지 않은 지역은 세지 않는다)');
  t.ok(O.out.inside === null && O.out.flag && /받아 둔 지도 지역 밖/.test(O.out.msg) && O.once === O.out.toasts && O.again === O.out.toasts + 1,
    '25 지역 밖으로 나가면 한 번 알린다 · 다시 들어갔다 나가면 또');
  t.ok(/받아 둔 지도가 없어/.test(O.none) && O.online, '25 받아 둔 지도가 없으면 그렇게 알린다 · 인터넷이 있으면 묻지 않는다');

  // ── 26 ── 첫 안내 — 시작 안내가 닫히는 순간
  await page.waitForFunction(() => !!(_offnWatch.obs || _offnWatch.done), null, { timeout: 20000 }).catch(() => {});   // 읽기를 마치고 1.5초 뒤부터 지켜본다
  const N = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const h = document.getElementById('help-overlay');
    const o = { watching: !!(_offnWatch.obs || _offnWatch.done) };
    if (!h) return o;
    // 67-offline 은 파일 안에 묶여(scope-wrap) 안에서 부르는 offlineNoteSeen 은 window 로 바꿔 끼울 수 없다 — 그것이 읽는 저장 키(OFFN_KEY)를 세어 '물었다'를 본다
    let n = 0; const a0 = window.lsGet; window.lsGet = (k, ...r) => { if (k === OFFN_KEY) n++; return a0(k, ...r); };
    const keepD = h.style.display, keepObs = _offnWatch.obs, keepDone = _offnWatch.done;
    try {
      _offnWatch.done = false;
      if (!_offnWatch.obs) { _offnWatch.obs = new MutationObserver(() => { if (getComputedStyle(h).display === 'none') _offnTry(); }); _offnWatch.obs.observe(h, { attributes: true, attributeFilter: ['style', 'class'] }); }
      h.style.display = 'flex'; await w(50); const n0 = n;
      h.style.display = 'none'; await w(80); o.onClose = n - n0;
    } finally {
      window.lsGet = a0; h.style.display = keepD;
      if (_offnWatch.obs && _offnWatch.obs !== keepObs) _offnWatch.obs.disconnect();
      _offnWatch.obs = keepObs; _offnWatch.done = keepDone;
    }
    return o;
  });
  const offSrc = fs.readFileSync(path.join(ROOT, 'js', '67-offline.js'), 'utf8');
  t.ok(N.watching && N.onClose >= 1 && !/setInterval\([^)]*offlineNoteAuto/.test(offSrc), `26 첫 안내 — 시작 안내가 닫히는 순간 묻는다(5초마다 묻지 않는다${N.watching ? '' : ' — 지켜보지 않는다'})`);

  // ── 27 ── 설정 QR — 전체 백업 단추
  const Q = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    let n = 0; const e0 = window.settingsExport; window.settingsExport = () => { n++; return {}; };
    const o = {};
    try {
      await sqrShow(); await w(100);
      const wrap = document.getElementById('sqr-wrap'), b = wrap && wrap.querySelector('[data-sqr="backup"]');
      o.btn = !!b; o.txt = b ? b.textContent : '';
      if (b) b.click(); await w(50); o.called = n;
      const x = wrap && wrap.querySelector('[data-sqr="x"]'); if (x) x.click();
      o.closed = wrap && wrap.style.display === 'none';
    } finally { window.settingsExport = e0; }
    return o;
  });
  t.ok(Q.btn && /전체 백업/.test(Q.txt) && Q.called === 1 && Q.closed, '27 설정 QR — 빠지는 것(시나리오 · 저장 비행 · 큰 설정)은 💾 전체 백업 파일로 한 번에');

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
