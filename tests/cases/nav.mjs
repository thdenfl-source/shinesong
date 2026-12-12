// NAV 오토파일럿 — 편류수정(WCA), 코스 추종
export const name = 'NAV 오토파일럿';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const fly = (crs, spd, wSpd, wDir, obs) => {
      S.wps = [{ ident: 'WP', lat: 37.2, lon: 127.6 }];
      S.fwp = -1; S.awp = 0; navSrc = 'FMS'; obsOn = !!obs; S.crs = crs;
      const st = destPoint(37.2, 127.6, normA(crs + 180), 20);
      const off = destPoint(st[0], st[1], normA(crs + 90), 3);   // 코스에서 3NM 벗어나 시작
      S.lat = off[0]; S.lon = off[1]; S.spd = spd; S.hdg = crs; S.bnk = 0;
      windSpd = wSpd; windDir = wDir; navApOn = true; hdgSelOn = false; rollApOn = true;
      gspdOn = false; gspdCoasting = false;
      if (typeof holdExit === 'function') holdExit();
      const dt = 0.5; let x0 = null, xN = null;
      for (let i = 0; i < 1800 / dt; i++) {
        updateNav();
        bankTarget = navApBankTarget();
        S.bnk += Math.max(-3, Math.min(3, bankTarget - S.bnk));
        if (Math.abs(S.bnk) > 0.5) {
          const V = Math.max(10, S.spd) * 0.5144;
          S.hdg = normA(S.hdg + 9.81 * Math.tan(S.bnk * D2R) / V / D2R * dt);
        }
        const wt = normA(windDir + 180) * D2R, wE = effectiveWindSpd(), sc = 1852 / 3600 * dt / 111320;
        S.lat += (S.spd * Math.cos(S.hdg * D2R) + wE * Math.cos(wt)) * sc;
        S.lon += (S.spd * Math.sin(S.hdg * D2R) + wE * Math.sin(wt)) * sc / Math.cos(S.lat * D2R);
        if (i === 0) x0 = Math.abs(courseXtk(activeCourseLine()));
        xN = Math.abs(courseXtk(activeCourseLine()));
      }
      return { x0, xN, hdg: S.hdg };
    };
    return {
      calm:  fly(45, 120, 0, 0, false),
      wind:  fly(90, 120, 30, 180, false),   // 정측풍 30kt
      obs:   fly(317, 80, 0, 0, true),
      wcaExp: Math.asin(30 * Math.sin((180 - 90) * D2R) / 120) / D2R,
    };
  });
  t.ok(r.calm.xN < 0.05, `무풍 FMS 추종 XTK ${r.calm.x0.toFixed(2)} → ${r.calm.xN.toFixed(3)}NM`);
  t.ok(r.obs.xN  < 0.05, `OBS 모드 추종 XTK ${r.obs.x0.toFixed(2)} → ${r.obs.xN.toFixed(3)}NM`);
  t.ok(r.wind.xN < 0.10, `측풍 30kt 추종 XTK ${r.wind.x0.toFixed(2)} → ${r.wind.xN.toFixed(3)}NM`);
  const wca = Math.abs(((r.wind.hdg - 90 + 540) % 360) - 180);
  t.ok(Math.abs(wca - r.wcaExp) < 2,
    `편류수정각 ${wca.toFixed(1)}° (이론 ${r.wcaExp.toFixed(1)}°)`);

  // ── FMS 항로 진입 — 실기처럼 정한 각(45°)을 끝까지 지키고 표준선회로 눕는다(시뮬 루프 그대로) ──
  //   종전엔 웨이포인트 가까이서 코스 옆이면 그 점으로 직행해 다가가는 각이 가팔라졌고, 지난 뒤 다음 코스를 넘어갔다가 S 자로 돌아왔다
  const f = await page.evaluate(() => {
    const C = [35.5, 129.0], P = (b, d) => destPoint(C[0], C[1], b, d);
    const fly = (wps, awp, pos, hdg0, secs) => {
      S.wps = wps; S.fwp = awp - 1; S.awp = awp; navSrc = 'FMS'; obsOn = false; navInterceptDeg = 45;
      S.lat = pos[0]; S.lon = pos[1]; S.hdg = hdg0; S.spd = 120; S.bnk = 0; S.alt = 2000; bankTarget = 0;
      windSpd = 0; hdgSelOn = false; rollApOn = true; gspdOn = false; gspdCoasting = false; holdExit();
      if (!navApOn) toggleNavAp();
      const run = S.running, lt = S.lastT; S.running = true; let ts = 1000; S.lastT = ts;
      const o = { hdg: [], seq: -1, minX: 0, cross: 0, dir: false, gap: 0 }; let sx = 0, turned = false;
      for (let i = 0; i < secs * 20; i++) {
        ts += 50; simStep(ts, true);
        const x = courseXtk(activeCourseLine());
        if (_navDirectTo) o.dir = true;
        if (S.awp === wps.length - 1) {
          if (o.seq < 0) o.seq = i / 20;
          o.minX = Math.min(o.minX, x);
          const s = Math.abs(x) < 0.03 ? sx : Math.sign(x); if (sx && s !== sx) o.cross++; sx = s;   // 코스를 0.03NM 넘게 건너간 횟수
          // 플라이바이 — 다음 구간으로 넘어간 뒤 코스에 닿을 때까지 선회가 멎지 않는다(45° 로 섰다가 다시 돌지 않는다)
          if (Math.abs(x) > 0.05) { if (Math.abs(S.bnk) > 12) turned = true; else if (turned) o.gap++; }
        }
        o.hdg.push(S.hdg);
      }
      S.running = run; S.lastT = lt; if (navApOn) toggleNavAp();
      return o;
    };
    const out = {};
    // ① 웨이포인트(3NM 앞)에서 3NM 옆 — 직행하지 않고 315° 를 지키다 웨이포인트 옆에서 다음 구간으로 · 같은 각으로 이어 잡는다
    { const W0 = P(180, 20), W2 = P(0, 3), W3 = P(0, 15);
      const o = fly([{ ident: 'W0', lat: W0[0], lon: W0[1] }, { ident: 'W2', lat: W2[0], lon: W2[1] }, { ident: 'W3', lat: W3[0], lon: W3[1] }], 1,
        destPoint(C[0], C[1], 90, 3), 0, 170);
      const mid = o.hdg.slice(25 * 20, 115 * 20);   // 45° 로 들어선 뒤 롤아웃 전까지
      out.near = { dir: o.dir, seq: o.seq, minX: o.minX, cross: o.cross, spread: Math.max(...mid.map(h => Math.abs(normAS(h - 315)))) };
    }
    // ② 82° 플라이바이 — 서쪽으로(278°) 날다 모퉁이에서 북쪽으로: 한 번에 이어 돈다 · 넘어가지 않는다
    { const W0 = P(98, 15), W2 = P(0, 12);
      const o = fly([{ ident: 'W0', lat: W0[0], lon: W0[1] }, { ident: 'W1', lat: C[0], lon: C[1] }, { ident: 'W2', lat: W2[0], lon: W2[1] }], 1, P(98, 5), 278, 190);
      out.flyby = { seq: o.seq, minX: o.minX, cross: o.cross, gap: o.gap };
    }
    return out;
  });
  t.ok(!f.near.dir && f.near.spread < 1.5,
    `FMS — 웨이포인트 가까이서도 직행하지 않고 45° 인터셉트를 일정하게 지킨다(315° ± ${f.near.spread.toFixed(1)}°)`);
  t.ok(f.near.seq > 0 && f.near.minX > -0.05 && f.near.cross === 0,
    `FMS — 코스에 붙기 전 웨이포인트 옆을 지나면 다음 구간으로(${f.near.seq}s) · 넘어가지 않고 붙는다(최대 ${(-f.near.minX * 1852).toFixed(0)}m · S 자 없음)`);
  t.ok(f.flyby.seq > 0 && f.flyby.gap === 0 && f.flyby.minX > -0.05 && f.flyby.cross === 0,
    `FMS 플라이바이 82° — 멎지 않고 한 번에 돌아 다음 코스에 눕는다(넘어감 ${(-f.flyby.minX * 1852).toFixed(0)}m)`);
}
