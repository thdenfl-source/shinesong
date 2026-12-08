// 함께 나는 사람들(40-crew.js) — 가상 부조종사(콜아웃 · 편차 · 체크리스트) · 협동 구조 자산(경비함 · 고속단정) ·
//   ✈ 협동 비행 입구(이제 👥 TEAM WORK 🌐 같은 하늘 — 70-team.js)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib/env.mjs';
export const name = '부조종사 · 협동 자산 · 협동 비행';

export async function run(page, t) {
  // ── 가상 부조종사 ──
  const P = await page.evaluate(() => {
    const o = {}, said = [], sp = window.speak, og = window.sndOnGround, ra = window.radarAltFt, keep = { ...S, wps: S.wps };
    window.speak = x => { said.push(x); return true; };
    let gnd = true; window.sndOnGround = () => gnd; let raV = 0; window.radarAltFt = () => raV;
    pm.on = true; pm.air = null; pm.once = {}; pm.dev = {}; pm.devT = {}; S.running = true;
    S.vs = 0; S.spd = 0; S.bnk = 0; pmStep(0.5);
    gnd = false; raV = 30; S.vs = 500; S.spd = 35; pmStep(0.5);
    S.spd = _pmVy() + 2; raV = 600; pmStep(0.5);
    o.to = said.slice();
    said.length = 0; S.bnk = 40; pmStep(0.5); o.bank = said.slice();
    pm.dev.bank.t -= 6000; pmStep(0.5); o.again = said.slice(); o.note = fdr.ev.some(e => /반응 없음/.test(e.txt));
    S.bnk = 0; pmStep(0.5); o.cleared = !pm.dev.bank;
    said.length = 0; raV = 400; S.vs = -1500; pmStep(0.5); o.sink = said.includes('Sink rate'); S.vs = 0;
    // 체크리스트 — 읽고 답한다(콘솔로 확인되는 항목이 다르면 한 번 막는다)
    const L = pmChecklists(); o.nCl = L.length;
    const sk = window._cSayKo; const ko = []; window._cSayKo = x => { ko.push(x); return true; };
    pmClStart(0); o.first = ko[0]; let n = 0; while (pm.cl && n < 300) { pmClAnswer(); n++; }
    o.done = !pm.cl && pm.lastCl && pm.lastCl.done && pm.lastCl.name === L[0].name; o.koEnd = ko.some(x => /체크리스트 완료/.test(x));
    window._cSayKo = sk;
    toggleCrewPm(); o.panel = /가상 부조종사/.test(document.getElementById('pm-wrap').textContent); toggleCrewPm();
    pm.on = false; window.speak = sp; window.sndOnGround = og; window.radarAltFt = ra; Object.assign(S, keep);
    return o;
  });
  t.ok(P.to.join(',') === 'Positive climb,Airspeed alive,V Y', `PM 이륙 콜아웃 — ${P.to.join(' · ')}`);
  t.ok(P.bank.join() === 'Bank angle' && /Bank angle, Bank angle/.test(P.again.join()) && P.note && P.cleared && P.sink,
    'PM 편차 경고 — Bank angle · 5초 뒤 다시 부르고 강평에 반응 없음 · 고치면 풀림 · Sink rate');
  t.ok(P.nCl >= 5 && P.first && P.done && P.koEnd, `PM 체크리스트 — ${P.nCl}개 가운데 첫 것을 읽고(“${P.first}”) 답하면 끝까지 · 완료를 알린다`);
  t.ok(P.panel, '🧰 도구 → 👨‍✈️ 부조종사(PM) 창');

  // ── 협동 구조 자산 ──
  const A = await page.evaluate(() => {
    const o = {}, sp = window.speak, said = []; window.speak = x => { said.push(x); return true; };
    assetClear(); sarPlaceAt(...destPoint(S.lat, S.lon, 90, 0.5)); sar.state = 'wait';
    const r = assetDispatch('rib', { anywhere: true, brg: 0, nm: 1, rescue: true }); o.made = !!r;
    o.contact = msnContacts().some(c => c.id === r.id && c.ais && c.ais.name === 'RESCUE 1');
    for (let i = 0; i < 60 && r.st === 'enroute'; i++) assetStep(5);
    o.onscene = r.st; o.calls = said.filter(x => /mile|on scene/.test(x)).length;
    for (let i = 0; i < 14; i++) assetStep(5);
    o.rescued = sar.state === 'aboard' && r.st === 'done';
    // 경비함 인계 — 헬기가 구조한 뒤 0.3NM · 20kt 안
    const sh = assetDispatch('ship', { anywhere: true, brg: 180, nm: 2 });
    const lat0 = S.lat, lon0 = S.lon, spd0 = S.spd;
    o.far = assetHandover() === false;
    S.lat = sh.lat; S.lon = sh.lon; S.spd = 10; o.hand = assetHandover() === true && sh.handed;
    S.lat = lat0; S.lon = lon0; S.spd = spd0;
    o.map = !!_assetLayer && _assetLayer.getLayers().length === 2;
    toggleAssets(); o.panel = /협동 구조 자산/.test(document.getElementById('asset-wrap').textContent); toggleAssets();
    assetClear(); if (sar.on) sarToggleOn(); window.speak = sp;
    return o;
  });
  t.ok(A.made && A.contact, '고속단정 출동 — 레이더 · AIS(RESCUE 1)에 표적으로');
  t.ok(A.onscene === 'onscene' && A.calls >= 2 && A.rescued, `요구조자 쪽으로 가며 무전(${A.calls}번) · 현장 도착 · '단정이 구조' 60초 뒤 구조`);
  t.ok(A.far && A.hand && A.map && A.panel, `경비함 — 멀면 인계 거절 · 0.3NM · 20kt 안에서 인계 · 2D 지도 표시 · 창 (${A.far} ${A.hand} ${A.map} ${A.panel})`);

  // ── ✈ 협동 비행 → 👥 TEAM WORK 🌐 같은 하늘(단순화 4) — 따로 된 편대 방 · 연결 · 박자 · 관제 분기는 없고 예전 입구는 같은 하늘 칸을 연다 ──
  //   (다른 기기의 기체가 교통 · ATC · 지도(콜사인 · 수색 항로)에 보이는 것은 'TEAM WORK · 같은 하늘' · 'ATC 관제석' 묶음이 본다)
  const src = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  const crewJs = src('40-crew.js'), atcJs = src('41-atc.js');
  const G = {
    crewTimers: (crewJs.match(/setInterval\(/g) || []).length,                       // PM · 협동 자산 둘만(편대 1초 박자는 없다)
    crewLink: /rtcLinkOpen|mqLink|BroadcastChannel|wingRoom/.test(crewJs),           // 편대 연결 · 방 다시 들기(2초 뒤 박자)
    atcWing: /\bwing\b|_wingPub|atcOnWing|atcWingBeat|_atcCtlSweep/.test(atcJs),
  };
  Object.assign(G, await page.evaluate(() => ({
    rt: ['wing', 'wingJoin', 'wingSend', 'toggleWing', 'WING_QUICK', 'atcOnWing', 'atcWingBeat'].filter(n => { try { return typeof window.eval(n) !== 'undefined'; } catch (e) { return false; } }),
    wrap: !!document.getElementById('wing-wrap'), ls: localStorage.getItem('wingRoom'),
  })));
  t.ok(G.crewTimers === 2 && !G.crewLink && !G.atcWing && !G.rt.length && !G.wrap && G.ls === null,
    `예전 협동 비행 — 편대 연결 · 박자 · 방 저장 · 관제 분기가 없다 (${JSON.stringify(G)})`);
  await page.evaluate(() => { window._teamLinkFactory = () => ({ ready: false, pub() {}, sub() {}, unsub() {}, close() {} }); toggleTools(); });
  const T = await page.evaluate(() => {
    document.querySelector('#tools-menu [data-tool="teamSkyOpen"]').click();   // 🧰 도구 → ✈ 협동 비행
    const w = document.getElementById('team-wrap'), f = w && w.querySelector('.set-row.tm-focus');
    const o = { open: !!w && w.style.display === 'flex', sky: !!(f && f.querySelector('[data-tmv="rsky"]:checked')), tool: (TOOLS.find(x => x[1] === 'teamSkyOpen') || [''])[0],
      find: FIND_ITEMS.some(x => x[1] === 'teamSkyOpen' && /협동 비행/.test(x[0])), help: HELP_ITEMS.some(x => /협동 비행/.test(x[0]) && /같은 하늘/.test(x[1])),
      off: OFFN_NEED_NET.some(x => /TEAM WORK/.test(x[0]) && /같은 하늘/.test(x[0])) };
    toggleTeam(false); delete window._teamLinkFactory;
    return o;
  });
  t.ok(T.open && T.sky && /협동 비행/.test(T.tool) && T.find && T.help && T.off,
    `🧰 도구 '${T.tool}' → 👥 TEAM WORK 창의 🌐 같은 하늘(켠 채로 · 표시) · 기능 찾기 · 도움말 · 오프라인 안내도 TEAM 으로 (${JSON.stringify(T)})`);
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.eq(errs.length, 0, `페이지 오류 없음${errs.length ? ' — ' + errs[0] : ''}`);
}
