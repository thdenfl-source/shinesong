// NAV 무장 → 결합 — 목표 항로점으로 가는 코스선에서 좌우 50° 안으로 다가가고 RNP 안이면 저절로 결합(js/01-state.js navCaptureOk)
//   기준은 코스선 그 자체의 방향이다. 레그를 코스 밖에서 활성화하면 CRS(S.crs)는 '그때 자리 → 목표 항로점' 방위로 굳어
//   레그 코스와 수십 도 어긋나는데, 예전에는 그 CRS 로 재어 레그에 10° 로 다가가도 결합하지 않았다.
export const name = 'NAV 무장 → 결합(코스 50° · RNP)';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {};
    const dLon = nm => nm * 1852 / (111320 * Math.cos(37.3 * Math.PI / 180));
    const rnp0 = rnp, ns0 = navSrc;
    S.wps = [{ ident: 'AAA', lat: 37.0, lon: 127.0 }, { ident: 'BBB', lat: 37.5, lon: 127.0 }];   // 레그 코스 000°
    S.awp = 0; S.fwp = -1; obsOn = false; navSrc = 'FMS'; holdExit(); rnp = 1.0;
    if (navApOn) toggleNavAp(); navArmed = false;
    S.alt = 3000; S.spd = 120;
    S.lat = 37.45; S.lon = 127.0 + dLon(8); S.hdg = 315;
    selectWP(1);                                            // 코스 8NM 오른쪽에서 레그 활성 — CRS 는 그 자리 → BBB 방위
    o.crsOff = Math.round(Math.abs(normAS(S.crs - activeCourseLine().crs)));
    const at = (xtkNm, hdg) => { S.lat = 37.46; S.lon = 127.0 + dLon(xtkNm); S.hdg = hdg; updateNav(); return navCaptureOk(); };
    o.in10 = at(0.5, 350);           // 레그에서 10° · RNP 안 → 결합
    o.in45 = at(0.5, 315);           // 45°
    o.out60 = at(0.5, 300);          // 60° → 아니다
    o.outRnp = at(1.3, 350);         // RNP(1.0) 밖 → 아니다
    o.away = at(0.5, 170);           // 코스 반대 방향 → 아니다
    // 무장 → 다가가면 저절로 결합
    at(1.3, 350); navCplPush(); o.armed = navArmed && !navApOn;
    navArmStep(); o.stillArmed = navArmed && !navApOn;
    at(0.6, 350); navArmStep(); o.engaged = navApOn && !navArmed;
    if (navApOn) toggleNavAp(); navArmed = false;
    // B/C(LOC) — 반대 방향으로 다가갈 때 결합
    const R = navRadios.NAV1, r0 = { ...R }, obs0 = vorObsCrs, nl0 = [navLat, navLon];
    Object.assign(R, { lat: 37.5, lon: 127.0, loc: true }); navSrc = 'NAV1'; vorObsCrs = 0;
    navLat = 37.5; navLon = 127.0; navBcOn = true;
    S.lat = 37.6; S.lon = 127.0 + dLon(0.3);
    S.hdg = 185; o.bcIn = navCaptureOk();
    S.hdg = 5; o.bcOut = navCaptureOk();
    navBcOn = false; [navLat, navLon] = nl0; Object.assign(R, r0); vorObsCrs = obs0; navSrc = ns0; rnp = rnp0; updateNav();
    return o;
  });
  t.ok(r.crsOff > 50, `레그를 코스 밖에서 활성화하면 CRS 가 레그 코스와 ${r.crsOff}° 어긋난다(예전 실패 조건)`);
  t.ok(r.in10 && r.in45, `레그 코스에서 10° · 45° · RNP 안이면 결합 조건(${r.in10} · ${r.in45})`);
  t.ok(!r.out60 && !r.outRnp && !r.away, `60° · RNP 밖 · 반대 방향은 결합하지 않는다(${r.out60} · ${r.outRnp} · ${r.away})`);
  t.ok(r.armed && r.stillArmed && r.engaged, `RNP 밖에서 누르면 무장 → 안으로 들면 저절로 결합(${r.armed} · ${r.stillArmed} · ${r.engaged})`);
  t.ok(r.bcIn && !r.bcOut, `B/C(LOC) — 반대 방향(185°)으로 다가가면 결합 · 전방 방향(005°)은 아니다(${r.bcIn} · ${r.bcOut})`);
}
