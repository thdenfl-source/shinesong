// 묶음 C — 24 뇌우(셀 · 번개 · 기상 레이더 · 난기류) · 25 해상 상태(흰 물결 · 착수 한계) — js/29b-storm.js
export const name = '뇌우 · 해상 상태';

export async function run(page, t) {
  await page.waitForFunction(() => typeof tsReset === 'function' && typeof waveGeo === 'function' && typeof envSet === 'function', null, { timeout: 30000 });

  // ── 24 뇌우 ──
  const T = await page.evaluate(() => {
    const o = {}, save = { lat: S.lat, lon: S.lon, rain: env.rain, ws: windSpd, wd: windDir, mode: rdr.mode };
    try {
      envSet({ ts: 0, rain: 0 }); o.none = tsCellsWx().length; o.noteNone = tsNote();
      envSet({ ts: 1 }); o.n1 = tsCellsWx().length;
      envSet({ ts: 2 }); o.n2 = tsCellsWx().length;
      const c = tsCellsWx()[0];
      o.distOk = tsCellsWx().every(k => { const d = distance(S.lat, S.lon, k.lat, k.lon); return d >= 7.9 && d <= 40.1 && k.r >= 2 && k.r <= 5 && k.k >= 0.85; });
      // 기상 레이더 — 비가 없어도 뇌우 셀은 보인다
      rdr.mode = 'WX'; o.wx = _rdrWxCells().length;
      o.note = tsNote();
      // 바람을 따라 흐른다(270° 에서 20kt → 동쪽으로)
      windDir = 270; windSpd = 20; const lon0 = c.lon; for (let i = 0; i < 36; i++) tsStep(10); o.drift = (c.lon - lon0) * 60 * Math.cos(c.lat * Math.PI / 180);
      // 셀 한가운데로 — 난기류 · 한 번 알린다
      S.lat = c.lat; S.lon = c.lon; tsStep(0.25);
      o.turb = tsTurbKt(); o.inCell = !!tsSt.inCell; o.warned = tsSt.warned;
      o.turbR = 0; for (let i = 0; i < 40; i++) { simTurbStep(0.25, false); o.turbR = Math.max(o.turbR, Math.abs(simTurb.r) + Math.abs(simTurb.p)); }   // 흔들림은 사인 합 — 한 순간은 0 근처일 수 있어 10초 동안의 가장 큰 값
      // 셀이 겹쳐도 — 가장 깊이 들어간 셀로 잰다(다른 셀 가장자리에 걸쳐 있어도 한가운데의 세기)
      const c2 = tsSt.cells.find(k => k !== c); const k0 = { lat: c2.lat, lon: c2.lon, r: c2.r };
      [c2.lat, c2.lon] = destPoint(c.lat, c.lon, 90, c2.r * 0.9); tsSt.cells.push(tsSt.cells.splice(tsSt.cells.indexOf(c2), 1)[0]);
      S.lat = c.lat; S.lon = c.lon; tsStep(0.01); o.overlap = tsSt.inCell === c && tsTurbKt() > 24; Object.assign(c2, { lat: k0.lat, lon: k0.lon });
      // 번개 — 가까우면 화면이 번쩍 · 레이더에 3초
      tsSt.strikes = []; const d = tsStrike(c);
      o.strikeD = d; o.flash = !!document.getElementById('ts-flash'); o.recent = tsStrikesRecent(3000).length; o.old = tsStrikesRecent(0).length;
      envSet({ ts: 0 }); tsStep(0.25); o.after = tsCellsWx().length; o.turbAfter = tsTurbKt();
      // 환경 창 — 뇌우 줄 · 설명
      envSet({ ts: 1 }); toggleEnvPanel(); const w = document.getElementById('env-wrap');
      o.panel = { btn: !!w.querySelector('[data-env="ts:2"]'), on: !!w.querySelector('[data-env="ts:1"].on'), note: (w.querySelector('[data-envv="ts"]') || {}).textContent || '' };
      w.style.display = 'none';
    } finally { envSet({ ts: 0, rain: save.rain }); S.lat = save.lat; S.lon = save.lon; windSpd = save.ws; windDir = save.wd; rdr.mode = save.mode; }
    return o;
  });
  t.ok(T.none === 0 && T.n1 === 2 && T.n2 === 5 && T.distOk, `뇌우 셀 — 없음 0 · 고립 2 · 산재 5개 · 8~40NM · 반지름 2~5NM`);
  t.ok(T.wx === 5, `기상 레이더(WX) — 비가 없어도 뇌우 셀이 잡힌다 (${T.wx})`);
  t.ok(/가장 가까운 셀 \d{3}°/.test(T.note) && /뇌우 없음/.test(T.noteNone), `환경 설명 — ${T.note.slice(0, 40)}…`);
  t.ok(T.drift > 1.6 && T.drift < 2.4, `셀이 바람을 따라 흐른다(20kt · 6분 → ${T.drift.toFixed(2)}NM 동쪽)`);
  t.ok(T.overlap, '셀이 겹쳐도 가장 깊이 들어간 셀의 난기류(겹친 셀을 뒤에 두어도)');
  t.ok(T.inCell && T.warned && T.turb >= 20 && T.turbR > 0.5, `셀 안 — 심한 난기류(${T.turb.toFixed(0)}kt 몫 · 자세 흔들림 ${T.turbR.toFixed(2)}) · 한 번 알린다`);
  t.ok(T.flash && T.recent === 1 && T.old === 0 && T.strikeD < 5, `번개 — 화면이 번쩍 · 레이더에 3초 남는다`);
  t.ok(T.after === 0 && T.turbAfter === 0, '뇌우를 끄면 셀 · 난기류가 사라진다');
  t.ok(T.panel.btn && T.panel.on && /셀 2개/.test(T.panel.note), `환경 창 — 뇌우 줄(${T.panel.note.slice(0, 30)}…)`);

  // ── 25 해상 상태 — 흰 물결 · 착수 한계 ──
  const W = await page.evaluate(() => {
    const o = {}, mw = window._mWater, save = { alt: S.alt, sea: env.sea, wd: windDir, run: S.running };
    try {
      window._mWater = () => true; S.alt = 200; windDir = 0;
      const n = s => { envSet({ sea: s }); let k = 0; for (let i = 0; i < 6; i++) k += waveGeo(i * 1000).features.length; return k; };
      o.s0 = n(0); o.s1 = n(1); o.s3 = n(3); o.s6 = n(6);
      // 마루가 바람에 직각 — 북풍(0°)이면 동서로 길다
      envSet({ sea: 5 }); const f = waveGeo(0).features[0], ring = f.geometry.coordinates[0];
      const dx = Math.abs(ring[3][0] - ring[0][0]) * 111320 * Math.cos(S.lat * Math.PI / 180), dy = Math.abs(ring[3][1] - ring[0][1]) * 111320;
      o.dx = dx; o.dy = dy; o.op = f.properties.o;
      // 세계에 붙은 격자 — 조금 움직여도 같은 물결이 같은 자리
      const key = g => g.features.map(k => k.geometry.coordinates[0][0].map(v => v.toFixed(6)).join()).join('|');
      const a = waveGeo(5000); const lon0 = S.lon; S.lon += 0.00001; const b = waveGeo(5000); S.lon = lon0;
      const sa = new Set(key(a).split('|')); o.same = key(b).split('|').filter(k => sa.has(k)).length / Math.max(1, b.features.length);
      // 육지 위 · 높이 올라가면 없다
      window._mWater = () => false; o.land = waveGeo(0).features.length; window._mWater = () => true;
      S.alt = 6000; o.high = waveGeo(0).features.length; S.alt = 200;
      // 착수 — 해상 상태 4 는 성공 · 5 는 플로트가 펴져도 전복
      const g = { sw: simWaterBelow }; window.simWaterBelow = () => true;
      ovhdSet('fltArmSw', 'ARMED');
      envSet({ sea: 4 }); S.running = true; simDitchCheck(-200, 10); o.d4 = simDitchLast.grade;
      envSet({ sea: 5 }); S.running = true; simDitchCheck(-200, 10); o.d5 = simDitchLast.grade; o.stop5 = !S.running;
      ovhdSet('fltArmSw', 'OFF'); window.simWaterBelow = g.sw;
    } finally { window._mWater = mw; S.alt = save.alt; windDir = save.wd; envSet({ sea: save.sea }); S.running = save.run; }
    return o;
  });
  t.ok(W.s0 === 0 && W.s1 === 0 && W.s3 > 20 && W.s6 > W.s3 * 3, `흰 물결 — 해상 상태 0·1 없음 · 3: ${W.s3} · 6: ${W.s6}(6초 동안)`);
  t.ok(W.dx > W.dy * 3 && W.op > 0 && W.op <= 1, `물결 마루가 바람에 직각(북풍 → 동서 ${W.dx.toFixed(0)}m × 남북 ${W.dy.toFixed(1)}m)`);
  t.ok(W.same > 0.9, `세계에 붙은 격자 — 조금 움직여도 같은 물결(${(W.same * 100).toFixed(0)}%)`);
  t.ok(W.land === 0 && W.high === 0, '육지 위 · 6,000ft 위에서는 물결을 그리지 않는다');
  t.ok(/성공/.test(W.d4) && /전복 — 해상 상태 5/.test(W.d5) && W.stop5, `착수 한계 — 해상 상태 4 성공 · 5 ${W.d5}`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
