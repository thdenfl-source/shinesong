// 🛫 첫 비행 5분(75-firstflt.js) — 기종마다 시동부터 이륙(지면 위 500 ft)까지 한 걸음씩
//   흰수리: 이륙만(SIM → 호버 3초 → 40 kt → 500 ft · 기록) · 냉시동(BATT → APU → 엔진 1 · 2 → FLY — 상태를 보고 저절로 넘어간다)
//   팬더 · Bell 206 · CN-235: 냉시동 상태(전원 · 엔진 꺼짐)와 첫 걸음 · '대신 해 주기'
//   비행 걸음은 고도 · 속도를 바꿔 끼워(radarAltFt · S.spd) 넘어가는지만 본다 — 실제 조종은 SIM 검사들이 본다
import { reopenApp } from '../lib/env.mjs';

export const name = '첫 비행 5분';

const card = page => page.evaluate(() => {
  const c = document.getElementById('ff-card');
  return c ? { title: (c.querySelector('.acui-tour-h b') || {}).textContent || '', text: c.textContent.replace(/\s+/g, ' '), acts: [...c.querySelectorAll('[data-act]')].map(b => b.dataset.act + (b.dataset.arg || '')) } : null;
});
const stepIs = (page, re) => page.waitForFunction(src => { const b = document.querySelector('#ff-card .acui-tour-h b'); return !!b && new RegExp(src).test(b.textContent); }, re.source, { timeout: 30000 }).then(() => true, () => false);

export async function run(page, t) {
  await page.waitForFunction(() => typeof ffOpen === 'function' && typeof AC_TYPE === 'string', null, { timeout: 30000 });
  await page.evaluate(() => { localStorage.removeItem('firstFlt'); });

  // ── 1 도구 메뉴 · 기능 찾기 · 도움말에서 연다 — 처음 카드(냉시동부터 · 이륙만 · 교범 안내) ──
  const M = await page.evaluate(() => ({ tools: TOOLS.some(x => x[1] === 'ffOpen'), find: FIND_ITEMS.some(x => x[1] === 'ffOpen'), act: typeof APP_ACT.ffOpen === 'function' }));
  t.ok(M.tools && M.find && M.act, '🛫 첫 비행 5분 — 도구 메뉴 · 기능 찾기에 있고 단추로 열린다');
  await page.evaluate(() => tourStart());   // ❓ 도움말 창의 🧭 처음 안내 탭
  await page.evaluate(() => APP_ACT.ffOpen());
  const C0 = await card(page);
  const tourGone = await page.evaluate(() => document.getElementById('help-overlay').style.display === 'none');
  t.ok(!!C0 && /첫 비행 5분/.test(C0.title) && C0.acts.includes('ffStart[true]') && C0.acts.includes('ffStart[false]') && /교범/.test(C0.text) && tourGone,
    `처음 카드 — 냉시동부터 · 이륙만 · '실제 절차는 교범' 안내 · 처음 안내(❓ 창)는 닫힘`);

  // ── 2 이륙만 — SIM → 호버(3초 머무름) → 40 kt → 500 ft → 기록 ──
  await page.click('#ff-card [data-act="ffStart"][data-arg="[false]"]');
  t.ok(await stepIs(page, /SIM 모드/), '첫 걸음 — SIM 모드');
  await page.click('#ff-card [data-act="ffFix"]');
  const hv = await stepIs(page, /호버/);
  const H0 = await page.evaluate(() => ({ sim: simModeOn, n: ff.steps.length, dots: document.querySelectorAll('#ff-card .ff-dots i.ok').length }));
  t.ok(hv && H0.sim && H0.dots === 1, `'대신 해 주기' — SIM 을 켜고 저절로 다음(호버) · 진행 점 ${H0.dots}/${H0.n}`);
  await page.evaluate(() => { toggleSimMode(false); window.__ffAlt = radarAltFt; radarAltFt = () => 10; window.__ffT = performance.now(); });
  const fw = await stepIs(page, /전진 이륙/);
  const held = await page.evaluate(() => (performance.now() - window.__ffT) / 1000);
  t.ok(fw && held >= 2.5, `호버 5~15 ft 에서 3초 머무르면 다음(${held.toFixed(1)}초)`);
  await page.evaluate(() => { S.spd = 50; });
  t.ok(await stepIs(page, /500 ft/), '40 kt 넘으면 상승 걸음');
  await page.evaluate(() => { radarAltFt = () => 600; });
  await page.waitForFunction(() => !!ff.end, null, { timeout: 10000 }).catch(() => {});
  const E1 = await page.evaluate(() => ({ end: ff.end, rec: JSON.parse(localStorage.getItem('firstFlt') || '{}'), txt: (document.getElementById('ff-card') || {}).textContent || '' }));
  t.ok(E1.end && E1.end.isBest && E1.rec['aw189:fly'] === E1.end.sec && /첫 비행 끝/.test(E1.txt) && /최고 기록/.test(E1.txt), `끝 — 걸린 시간 ${E1.end && E1.end.sec}초 · 🏅 기종 최고 기록으로 남김`);
  await page.evaluate(() => { radarAltFt = window.__ffAlt; S.spd = 0; ffStop(); });

  // ── 3 냉시동부터(흰수리) — 전원 · 엔진을 끄고 BATT → APU → 엔진 1 · 2 → FLY ──
  await page.evaluate(() => { ffOpen(); ffStart(true); });
  const K0 = await page.evaluate(() => ({ sim: simModeOn, batt: ovhdGet('batt'), pcd: [ovhdGet('pcd1'), ovhdGet('pcd2')], ph: [fadec.e[1].ph, fadec.e[2].ph], steps: ff.steps.map(s => s.t) }));
  t.ok(K0.sim && K0.batt === 'OFF' && K0.pcd.join() === 'OFF,OFF' && K0.ph.join() === 'OFF,OFF' && K0.steps.length === 9 && /BATT/.test(K0.steps[1]) && /FLY/.test(K0.steps[5]),
    `냉시동 — SIM 켜고 BATT · 엔진 레버 OFF · 엔진 멈춤 · 걸음 ${K0.steps.length}(${K0.steps.slice(1, 6).join(' → ')})`);
  t.ok(await stepIs(page, /BATT/), 'SIM 은 이미 켜져 있어 곧바로 BATT 걸음');
  await page.evaluate(() => ovhdSet('batt', 'ON'));   // 사람이 스위치를 올린 것처럼
  t.ok(await stepIs(page, /APU/), '스위치를 올리면 저절로 ✓ — APU 걸음');
  const showTab = await page.evaluate(() => { ffShow(); return panelSides().map(k => panelGet(k)); });
  t.ok(showTab.includes('ovhd'), `👀 어디? — UPPER(상부 콘솔) 창을 띄운다(${showTab.join(' · ')})`);
  await page.click('#ff-card [data-act="ffFix"]');
  await page.evaluate(() => { _apuOnT = performance.now() - APU_START_MS; });   // 17초 기다림을 건너뛴다
  t.ok(await stepIs(page, /1번 엔진/), 'APU ON — 1번 엔진 걸음');
  for (const n of [1, 2]) {
    await page.click('#ff-card [data-act="ffFix"]');
    await page.waitForFunction(n => ['CRANK', 'IGN'].includes(fadec.e[n].ph), n, { timeout: 10000 }).catch(() => {});
    const ph = await page.evaluate(n => ({ lv: ovhdGet('pcd' + n), ph: fadec.e[n].ph }), n);
    await page.evaluate(n => { fadec.e[n].ng = Math.max(fadec.e[n].ng, FADEC.ngSep - 0.2); }, n);   // 25초 시동을 건너뛴다
    const nx = await stepIs(page, n === 1 ? /2번 엔진/ : /FLY/);
    t.ok(nx && ph.lv === 'IDLE' && ['CRANK', 'IGN'].includes(ph.ph), `${n}번 엔진 — 레버 IDLE · FADEC ${ph.ph} → RUN 이면 다음`);
  }
  await page.click('#ff-card [data-act="ffFix"]');
  const fly = await stepIs(page, /호버/);
  const F1 = await page.evaluate(() => ({ pcd: [ovhdGet('pcd1'), ovhdGet('pcd2')], nr: engParams().nr, ph: [fadec.e[1].ph, fadec.e[2].ph] }));
  t.ok(fly && F1.pcd.join() === 'FLY,FLY' && F1.nr >= 97 && F1.ph.join() === 'RUN,RUN', `FLY — NR ${Math.round(F1.nr)}% 에 서면 호버 걸음`);
  for (let k = 0; k < 3; k++) await page.click('#ff-card [data-act="ffSkip"]');
  const E2 = await page.evaluate(() => ({ end: ff.end, rec: JSON.parse(localStorage.getItem('firstFlt') || '{}'), txt: (document.getElementById('ff-card') || {}).textContent || '' }));
  t.ok(E2.end && E2.end.skip === 3 && !E2.end.isBest && !('aw189:cold' in E2.rec) && /건너뛴 걸음 3/.test(E2.txt), '건너뛰면 끝나도 기록에 남기지 않는다(건너뛴 걸음 3)');
  await page.click('#ff-card [data-act="ffStop"]');
  t.ok(await page.evaluate(() => !document.getElementById('ff-card') && !ff.on), '닫기 — 카드가 사라진다');

  // ── 4 다른 기종 — 냉시동 상태와 첫 걸음 ──
  const AC = [
    ['as565', /BAT 1 · 2/, () => ({ off: pano.start[1] === 'OFF' && pano.start[2] === 'OFF' && !panBatOn() }), () => pano.el.bat1 === 'ON' && pano.el.bat2 === 'ON'],
    ['b206', /STARTER/, () => ({ off: !b206c.run && b206c.th === 'OFF' && ovhdGet('pcd1') === 'OFF' }), () => b206c.start > 0],
    ['cn235', /컨디션 레버 START/, () => ({ off: cn.eng.every(e => !e.run) && cn.cond.join() === 'OFF,OFF' }), () => cn.cond.join() === 'START,START'],
  ];
  for (const [ac, re, off, fixed] of AC) {
    page = await reopenApp(page, { ac });
    await page.waitForFunction(() => typeof ffStart === 'function' && typeof appReady === 'function', null, { timeout: 30000 });
    await page.evaluate(() => { ffOpen(); ffStart(true); });
    const R = await page.evaluate(new Function(`return Object.assign((${off.toString()})(), { steps: ff.steps.map(s => s.t), ac: AC_TYPE });`));
    const first = await stepIs(page, re);
    await page.click('#ff-card [data-act="ffFix"]');
    const ok = await page.waitForFunction(new Function(`return (${fixed.toString()})();`), null, { timeout: 10000 }).then(() => true, () => false);
    t.ok(R.ac === ac && R.off && first && ok, `${ac} 냉시동 — 엔진 멈춤 · 첫 걸음 '${R.steps[1]}' · 대신 해 주기(${R.steps.length}걸음)`);
    await page.evaluate(() => ffStop());
  }

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl|context lost/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
