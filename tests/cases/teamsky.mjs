// 👥🌐 TEAM WORK · 같은 하늘(70-team.js ⑥) — 방 하나 = 한 팀(항공기 한 대 · 콜사인)
//   두 창이 서로 다른 방(팀)을 만들고 '같은 하늘'로 만난다:
//   방 만들기 콜사인 · 목록(✈ 콜사인 · 🌐) · 서로의 기체가 교통(3D · 지도 콜사인 · 수색 항로 · TCAS · ATC 표적) · 📻 공용 글 ·
//   (예전 ✈ 두 대 협동 비행(40-crew.js)을 이리로 모았다 — 단순화 4)
//   다른 방 기체에 관제 지시 → WILCO · 같은 하늘을 끈 방은 안 보임 · 나가면 사라짐
//   인터넷 중계(MQTT)는 team.mjs 의 가짜 중계(window._teamLinkFactory)로 바꿔 낀다
import { netGuard } from '../lib/env.mjs';
import { fakeLink } from './team.mjs';

export const name = 'TEAM WORK · 같은 하늘';

export async function run(page, t) {
  await page.waitForFunction(() => typeof teamCreate === 'function' && typeof team === 'object' && typeof tmSky === 'object', null, { timeout: 30000 });
  const p1 = page;
  await p1.context().addInitScript(fakeLink);
  await p1.evaluate(fakeLink);
  await p1.context().addInitScript(() => {
    if (!window.opener) return;
    try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrStartApt', '1'); } catch (e) { /* 그만 */ }
  });
  await p1.evaluate(() => { localStorage.removeItem('__fakemqRet'); localStorage.setItem('teamRole', 'pilot'); });
  const [p2] = await Promise.all([p1.waitForEvent('popup'), p1.evaluate(() => { window.open(location.href, '_blank'); })]);
  await netGuard(p2).catch(() => {});
  const errs2 = []; p2.on('pageerror', e => errs2.push(e.message));
  await p2.setViewportSize({ width: 1400, height: 900 });
  await p2.waitForFunction(() => typeof toggleTeam === 'function' && typeof S === 'object' && typeof tmSky === 'object', null, { timeout: 60000 });

  // ── 1 방 만들기 — 방 이름 · 항공기 콜사인 · 🌐 같은 하늘(처음부터 켜짐) ──
  await p1.evaluate(() => { appSet.callsign = 'Shine one'; S.lat = 35.10; S.lon = 129.10; S.alt = 1000; S.hdg = 90; S.spd = 0; S.vs = 0; toggleTeam(true); });
  const F = await p1.evaluate(() => { const w = document.getElementById('team-wrap'), c = w.querySelector('[data-tmv="rsky"]'); return { cs: !!w.querySelector('[data-tmv="rcs"]'), sky: !!c && c.type === 'checkbox' && c.checked, ph: (w.querySelector('[data-tmv="rcs"]') || {}).placeholder || '' }; });
  t.ok(F.cs && F.sky && /Shine one/.test(F.ph), `방 만들기 — 콜사인 칸(비우면 ${F.ph.replace(/^.*비우면 /, '').replace(/\)$/, '')}) · 🌐 같은 하늘 처음부터 켜짐`);
  await p1.fill('#team-wrap [data-tmv="nm"]', '조종 A');
  await p1.click('#team-wrap [data-tm="role:pilot"]');
  await p1.fill('#team-wrap [data-tmv="rname"]', '부산 순찰 1팀');
  await p1.fill('#team-wrap [data-tmv="rcs"]', 'Coastguard 501');
  await p1.click('#team-wrap [data-tm="create"]');
  await p1.waitForFunction(() => !!team.room && tmSky.on, null, { timeout: 15000 });
  const A = await p1.evaluate(() => {
    const ann = window.__tmPubs.filter(p => p.retain && p.t.startsWith('shinesong/teamwork/v1/rooms/') && p.text).pop();
    const o = ann ? JSON.parse(ann.text) : {};
    return { cs: team.room.cs, sky: team.room.sky, my: _tmCs(), atc: atcCs(), rp: _rpCs(), annCs: o.cs, annSky: o.sky };
  });
  t.ok(A.cs === 'Coastguard 501' && A.sky && A.annCs === 'Coastguard 501' && A.annSky === true, `방 = 한 팀 — 콜사인 ${A.cs} · 🌐 · 목록 글에도(${A.annCs} · ${A.annSky})`);
  t.ok(A.my === 'Coastguard 501' && A.atc === 'Coastguard 501' && A.rp === 'Coastguard 501', `그 방 기체(조종사)는 방 콜사인으로 불린다 — 관제 · 교신 연습(⚙ 설정 'Shine one' 대신 ${A.atc})`);

  // ── 2 둘째 창 — 목록에서 ✈ 콜사인 · 🌐 를 보고, 제 방(팀)을 따로 만든다 ──
  await p2.evaluate(() => { appSet.callsign = 'Shine two'; S.lat = 35.12; S.lon = 129.13; S.alt = 1500; S.hdg = 270; S.spd = 0; S.vs = 0; S.wps = [{ lat: 35.12, lon: 129.13 }, { lat: 35.2, lon: 129.25 }]; toggleTeam(true); });
  await p2.waitForFunction(() => teamRooms().some(r => r.cs === 'Coastguard 501'), null, { timeout: 10000 }).catch(() => {});
  const L = await p2.evaluate(() => { const r = [...document.querySelectorAll('#team-wrap .tm-room-row')].find(x => /부산 순찰 1팀/.test(x.textContent)); return r ? r.textContent.replace(/\s+/g, ' ').trim() : ''; });
  t.ok(/Coastguard 501/.test(L) && /🌐/.test(L), `방 목록 — ${L}`);
  await p2.fill('#team-wrap [data-tmv="nm"]', '조종 B');
  await p2.click('#team-wrap [data-tm="role:pilot"]');
  await p2.fill('#team-wrap [data-tmv="rname"]', '목포 순찰 2팀');
  await p2.fill('#team-wrap [data-tmv="rcs"]', 'Coastguard 502');
  // 둘째 창이 그대로 있는 동안 첫째 창에서 '떠남'(기체 빠짐)이 생기지 않는지 센다 — 새 창의 '지난 방 다시 들기'가 제 방을 나갔다 들게 했던 적이 있다
  // 70-team 은 파일 안에 묶여(scope-wrap) 안에서 부르는 _tmSkyDrop 을 window 로 바꿔 끼울 수 없다 — 떠남이 지우는 tmSky.peers 의 지움을 센다
  await p1.evaluate(() => { window.__skyDrops = 0; tmSky.peers = new Proxy(tmSky.peers, { deleteProperty(o, k) { window.__skyDrops++; return delete o[k]; } }); });
  await p2.click('#team-wrap [data-tm="create"]');
  await p2.waitForFunction(() => !!team.room && tmSky.on, null, { timeout: 15000 });
  await p2.waitForFunction(() => team.booted, null, { timeout: 15000 }).catch(() => {});

  // ── 3 같은 하늘 — 서로의 기체가 교통으로(콜사인 · 기종 · 자리) · 다른 방 사람은 방에 들어오지 않는다 ──
  const seen = cs => traffic.some(x => x.mode === 'sky' && x.cs === cs) && Object.values(tmSky.peers).some(P => P.cs === cs);
  await p2.waitForFunction(seen, 'Coastguard 501', { timeout: 10000 }).catch(() => {});
  await p1.waitForFunction(seen, 'Coastguard 502', { timeout: 10000 }).catch(() => {});
  const B2 = await p2.evaluate(() => {
    const x = traffic.find(q => q.mode === 'sky' && q.cs === 'Coastguard 501') || {};
    const tg = atcTargets().find(q => q.cs === 'Coastguard 501') || {};
    try { trafficMapSync(); } catch (e) { /* 지도 없음 */ }
    const mk = [..._tfcMk.values()].map(m => m._h || '').find(h => /Coastguard 501/.test(h)) || '';
    return { x: { ac: x.ac, lat: x.lat, lon: x.lon, alt: x.alt, rn: x.rn, remote: !!x.remote }, tg: { kind: tg.kind, sky: tg.sky }, mk: !!mk, mem: Object.keys(team.mem).length,
      own: traffic.some(q => q.mode === 'sky' && q.cs === 'Coastguard 502'), who: teamAtcWho() };
  });
  const B1 = await p1.evaluate(() => {
    const x = traffic.find(q => q.mode === 'sky' && q.cs === 'Coastguard 502') || null;
    try { trafficMapSync(); } catch (e) { /* 지도 없음 */ }
    const mk = [..._tfcMk.values()].find(m => /Coastguard 502/.test(m._h || ''));
    return { n: Object.keys(tmSky.peers).length, x, mem: Object.keys(team.mem).length, wps: x && x.wps ? x.wps.length : 0, rt: !!(mk && mk._rt && mk._rt.getLatLngs().length === 2) };
  });
  t.ok(B2.x.remote && Math.abs(B2.x.lat - 35.10) < 0.002 && Math.abs(B2.x.lon - 129.10) < 0.002 && B2.x.alt === 1000 && B2.x.ac && B2.x.rn === '부산 순찰 1팀',
    `둘째 팀에서 첫째 팀 기체가 교통으로 보인다(${B2.x.ac} · ${B2.x.lat},${B2.x.lon} · ${B2.x.alt}ft · ${B2.x.rn})`);
  t.ok(B1.n === 1 && B1.x && Math.abs(B1.x.alt - 1500) < 1, `첫째 팀에서도 둘째 팀 기체(Coastguard 502 · ${B1.x && B1.x.alt}ft)`);
  t.ok(B2.mem === 0 && B1.mem === 0 && !B2.own, `서로 다른 방 — 방 사람(참가자)으로 섞이지 않고(${B2.mem} · ${B1.mem}) 제 기체는 교통에 없다`);
  const drops = await p1.evaluate(() => window.__skyDrops);
  t.eq(drops, 0, '상대 팀이 그대로면 떠남 · 들어옴이 오가지 않는다(새 창의 지난 방 다시 들기가 제 방을 건드리지 않는다)');
  t.ok(B2.tg.kind === 'team' && B2.tg.sky && /🌐 다른 팀 1대/.test(B2.who), `ATC 표적에 다른 팀 기체(${B2.tg.kind}) · 머리글 '${B2.who.replace(/<[^>]+>/g, '')}'`);
  t.ok(B2.mk, '지도 교통 표식에 콜사인이 붙는다');
  t.ok(B1.wps === 2 && B1.rt, `상대 팀의 수색 항로(비행계획 ${B1.wps}점)가 2D 지도에 점선으로(예전 ✈ 협동 비행에서)`);
  // 같은 하늘 목록 · 떠 있는 막대
  const V = await p2.evaluate(() => { toggleTeam(true); const s = document.querySelector('#team-wrap [data-tmv="sky"]'); const b = document.querySelector('#team-bar .tm-sky'); return { list: s ? s.textContent.replace(/\s+/g, ' ').trim() : '', bar: b ? b.textContent.trim() : '' }; });
  t.ok(/Coastguard 501/.test(V.list) && /부산 순찰 1팀/.test(V.list) && /NM/.test(V.list) && V.bar === '🌐 1', `🌐 같은 하늘 목록 — ${V.list.slice(0, 80)} · 막대 ${V.bar}`);
  // 같은 하늘은 평문 — 방 열쇠 · 방 안 글은 나가지 않는다
  const P = await p1.evaluate(() => {
    const sky = window.__tmPubs.filter(p => p.t === 'shinesong/teamwork/v1/sky'), all = sky.map(p => p.text).join('\n');
    return { n: sky.length, pos: sky.some(p => /"k":"pos"/.test(p.text) && /Coastguard 501/.test(p.text)), key: all.includes(team.key), roomPlain: window.__tmPubs.some(p => p.t === 'shinesong/teamwork/v1/r/' + team.room.id && /"cs"|"lat"/.test(p.text)) };
  });
  t.ok(P.n > 0 && P.pos && !P.key && !P.roomPlain, `같은 하늘 통로 — 자리 · 콜사인만 평문(${P.n}개) · 방 열쇠 없음 · 방 안 글은 그대로 암호`);

  // ── 4 📻 공용 글 — 빠른 문구 · 적어 보내기(Enter) ──
  await p2.click('#team-wrap [data-tm="skyq:3"]');
  await p1.waitForFunction(() => tmSky.msgs.some(m => m.cs === 'Coastguard 502'), null, { timeout: 8000 }).catch(() => {});
  await p2.fill('#team-wrap [data-tmv="skymsg"]', '구역 A 수색 끝');
  await p2.press('#team-wrap [data-tmv="skymsg"]', 'Enter');
  await p1.waitForFunction(() => tmSky.msgs.some(m => m.text === '구역 A 수색 끝'), null, { timeout: 8000 }).catch(() => {});
  const M = await p1.evaluate(() => ({ m: tmSky.msgs.slice(0, 2).map(m => `${m.cs}(${m.rn}): ${m.text}`), q: TEAM_QUICK[3] }));
  const M2 = await p2.evaluate(() => ({ mine: tmSky.msgs.filter(m => m.cs === '나').length, inp: document.querySelector('#team-wrap [data-tmv="skymsg"]').value }));
  t.ok(M.m.length === 2 && /Coastguard 502\(목포 순찰 2팀\): 구역 A 수색 끝/.test(M.m[0]) && M.m[1].endsWith(M.q) && M2.mine === 2 && M2.inp === '',
    `📻 공용 글 — 다른 팀에 닿는다(${M.m.join(' / ')})`);

  // ── 5 다른 방 기체에 관제 지시 → 그 조종사가 WILCO 로 답한다 ──
  await p2.evaluate(() => atcSend(atcTargets().find(q => q.cs === 'Coastguard 501'), 'Coastguard 501, turn left heading 270'));
  await p1.waitForFunction(() => !!(atc.reply && atc.reply.via === 'sky'), null, { timeout: 8000 }).catch(() => {});
  const H = await p1.evaluate(() => ({ r: atc.reply ? { via: atc.reply.via, text: atc.reply.text } : null, card: (document.getElementById('atc-reply') || {}).textContent || '' }));
  t.ok(H.r && /heading 270/.test(H.r.text) && /heading 270/.test(H.card), `다른 팀 관제 지시가 조종사 화면에(${H.r && H.r.text})`);
  await p1.evaluate(() => atcPilotReply('WILCO'));
  await p2.waitForFunction(() => atc.log.some(l => l.dir === '◀' && l.txt === 'Coastguard 501: WILCO'), null, { timeout: 8000 }).catch(() => {});
  const W = await p2.evaluate(() => (atc.log.find(l => l.dir === '◀') || {}).txt || '');
  t.eq(W, 'Coastguard 501: WILCO', '조종사의 WILCO 가 지시한 쪽(다른 방)으로 돌아온다');

  // ── 6 나가면 다른 팀에서 곧바로 사라지고 · 같은 하늘을 끈 방은 보이지 않는다 ──
  await p2.evaluate(() => teamLeave());
  await p1.waitForFunction(() => !Object.keys(tmSky.peers).length && !traffic.some(x => x.mode === 'sky'), null, { timeout: 8000 }).catch(() => {});
  const G = await p1.evaluate(() => ({ n: Object.keys(tmSky.peers).length, tf: traffic.filter(x => x.mode === 'sky').length }));
  const G2 = await p2.evaluate(() => ({ on: tmSky.on, tf: traffic.filter(x => x.mode === 'sky').length }));
  t.ok(G.n === 0 && G.tf === 0 && !G2.on && G2.tf === 0, `나가기 — 다른 팀 목록 · 교통에서 곧바로 빠지고(${G.n} · ${G.tf}) 내 쪽 같은 하늘도 닫힘`);
  await p2.evaluate(() => toggleTeam(true));
  await p2.fill('#team-wrap [data-tmv="rname"]', '혼자 연습');
  await p2.uncheck('#team-wrap [data-tmv="rsky"]');
  await p2.click('#team-wrap [data-tm="create"]');
  await p2.waitForFunction(() => !!team.room, null, { timeout: 15000 });
  // 그 방의 알림 글이 첫째 창에 닿은 뒤(같은 박자로 자리도 보냈을 것) — 같은 하늘에는 없다
  await p1.evaluate(() => _tmLobbyOpen(true));
  await p1.waitForFunction(() => teamRooms().some(r => r.name === '혼자 연습'), null, { timeout: 10000 }).catch(() => {});
  const n2 = await p2.evaluate(() => window.__tmPubs.length);
  await p2.waitForFunction(n => window.__tmPubs.length > n + 3, n2, { timeout: 10000 }).catch(() => {});   // 둘째 창이 제 방에 몇 번 보낸 뒤
  const O = await p1.evaluate(() => ({ r: teamRooms().find(x => x.name === '혼자 연습') || null, n: Object.keys(tmSky.peers).length }));
  const O2 = await p2.evaluate(() => ({ on: tmSky.on, cs: team.room.cs, my: _tmCs(), bar: !!document.querySelector('#team-bar .tm-sky') }));
  t.ok(O.r && !O.r.sky && O.n === 0 && !O2.on && !O2.bar, `같은 하늘을 끈 방 — 목록에 🌐 없이 · 다른 팀에 보이지 않는다(${O.n})`);
  t.ok(O2.cs === 'Shine two' && O2.my === 'Shine two', `콜사인을 비우면 ⚙ 설정 콜사인(${O2.cs})`);

  // ── 7 정리 ──
  await p2.evaluate(() => teamLeave());
  await p1.evaluate(() => { _tmLobbyOpen(false); teamLeave(); });
  const E = await p1.evaluate(() => ({ room: !!team.room, on: tmSky.on, tf: traffic.filter(x => x.mode === 'sky').length, cs: atcCs() }));
  t.ok(!E.room && !E.on && E.tf === 0 && E.cs === 'Shine one', `방을 나오면 같은 하늘 · 방 콜사인도 끝(${E.cs})`);
  await p2.close();
  await p1.evaluate(() => { toggleTeam(false); delete window._teamLinkFactory; localStorage.removeItem('__fakemqRet'); localStorage.removeItem('teamRole'); localStorage.removeItem('teamName'); appSet.callsign = 'Coastguard zero one'; });
  const errs = [...(p1.errors || []), ...errs2].filter(e => !/Failed to fetch|NetworkError|tile|WebGL|context lost/i.test(e));
  t.eq(errs.length, 0, `페이지 오류 없음${errs.length ? ' — ' + errs[0] : ''}`);
}
