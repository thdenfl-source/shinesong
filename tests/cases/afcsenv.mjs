// 상위모드 걸기 조건(흰수리 운용 절차 — 01-state.js afcsEngageWhy · 00-params.js TUNE.afcs)
//   IAS 40kt 이상 · HDG 45kt 이상 · ALT 0kt ~ VNE · ALT 축은 Vy 아래 컬렉티브 · Vy 이상 피치(14-simmode.js afcsAltPitch)
//   못 걸면 아무것도 바꾸지 않고 까닭을 알린다 · NAV 가 풀릴 때 45kt 아래면 HDG 없이 날개 수평
export const name = '상위모드 걸기 조건';

export async function run(page, t) {
  const R = await page.evaluate(() => {
    const o = {};
    const toasts = [];
    const keepToast = uiToast;
    uiToast = (m, ...a) => { toasts.push(String(m)); return keepToast(m, ...a); };
    try {
      const { iasMin, hdgMin } = TUNE.afcs;
      o.min = [iasMin, hdgMin];
      afcsReleaseAll();
      // ── 절차 훈련(SIM 밖) ──
      // IAS — 39kt 에서는 걸리지 않고 알림 · 40kt 에서 걸린다
      S.spd = iasMin - 1; iasNsOn = false; toasts.length = 0;
      fcpSync('ias'); o.ias39 = iasNsOn; o.ias39why = toasts.some(m => /IAS — 40kt 이상/.test(m));
      S.spd = iasMin; fcpSync('ias'); o.ias40 = iasNsOn;
      // 걸린 IAS 의 기준은 40kt 아래로 내리지 않는다
      selSpd = iasMin; S.spd = iasMin; applyDelta('spd', -5); o.iasFloor = selSpd;
      fcpSync('ias');   // 푼다
      // 꺼진 채 40kt 아래에서 노브를 돌리면 기준만 고른다(알림)
      S.spd = 20; fcpPre.ias = false; toasts.length = 0;
      applyDelta('spd', 10); o.knobPre = { on: iasNsOn, spd: S.spd, sel: selSpd, pre: fcpPre.ias, hint: toasts.some(m => /IAS 는 40kt 이상에서 겁니다/.test(m)) };
      fcpPre.ias = false;
      // 4-WAY 전후 트림 — 40kt 아래로 내려가면 IAS 가 풀린다(손 조종) · 다시 올라가면 잡는다
      S.spd = iasMin; iasNsOn = true; _spdDirect = true; try { applyDelta('spd', -1); } finally { _spdDirect = false; } o.trimDn = { on: iasNsOn, spd: S.spd };
      _spdDirect = true; try { applyDelta('spd', 1); } finally { _spdDirect = false; } o.trimUp = iasNsOn;
      // HDG — 44kt 에서는 걸리지 않는다 · 45kt 에서 걸린다
      afcsReleaseAll(); S.spd = hdgMin - 1; toasts.length = 0;
      fcpSync('hdg'); o.hdg44 = hdgSelOn; o.hdg44why = toasts.some(m => /HDG — 45kt 이상/.test(m));
      S.spd = hdgMin; fcpSync('hdg'); o.hdg45 = hdgSelOn;
      fcpSync('hdg');   // 푼다
      // NAV 가 풀릴 때 — 45kt 아래면 HDG 없이 날개 수평 · 그 위면 HDG 유지
      S.spd = 30; navApOn = true; hdgSelOn = false; bankTarget = 10; toggleNavAp();
      o.navOffSlow = { nav: navApOn, hdg: hdgSelOn, bank: bankTarget };
      S.spd = 80; navApOn = true; hdgSelOn = false; toggleNavAp();
      o.navOffFast = { nav: navApOn, hdg: hdgSelOn };
      // NAV 중 HDG 누름 — 45kt 아래면 NAV 그대로
      S.spd = 30; navApOn = true; hdgSelOn = false; fcpSync('hdg'); o.navHdgSlow = { nav: navApOn, hdg: hdgSelOn };
      navApOn = false;
      // ALT — 0kt 에서도 걸린다 · VNE 를 넘으면 걸리지 않는다
      afcsReleaseAll(); S.spd = 0; toggleAltHold(); o.alt0 = altHoldOn; toggleAltHold();
      S.spd = simVne() + 5; toasts.length = 0; toggleAltHold(); o.altVne = altHoldOn; o.altVneWhy = toasts.some(m => /ALT — VNE/.test(m));
      if (altHoldOn) toggleAltHold();
      // ALT 축 — IAS 없이 Vy 아래 컬렉티브 · Vy 이상 피치(절차 훈련에서도 같은 규칙 — FMA)
      const vy = simVyKt();
      S.spd = vy - 10; iasNsOn = false; toggleAltHold(); o.axSlow = afcsAltPitch();
      S.spd = vy + 5; o.axFast = afcsAltPitch();
      toggleAltHold();
    } finally { uiToast = keepToast; afcsReleaseAll(); S.spd = 80; iasNsOn = true; }
    return o;
  });
  t.ok(R.min[0] === 40 && R.min[1] === 45, `기준값 IAS ${R.min[0]}kt · HDG ${R.min[1]}kt`);
  t.ok(!R.ias39 && R.ias39why, 'IAS — 39kt 에서는 걸리지 않고 까닭을 알린다');
  t.ok(R.ias40, 'IAS — 40kt 에서 걸린다');
  t.ok(R.iasFloor === 40, `걸린 IAS 의 기준은 40kt 아래로 내리지 않는다(${R.iasFloor})`);
  t.ok(!R.knobPre.on && R.knobPre.spd === 20 && R.knobPre.sel === 30 && R.knobPre.pre && R.knobPre.hint,
    `40kt 아래에서 노브 — 걸지 않고 기준만 고른다 · 알림(${JSON.stringify(R.knobPre)})`);
  t.ok(!R.trimDn.on && R.trimDn.spd === 39 && R.trimUp, `4-WAY 전후 트림 — 40kt 아래로 가면 IAS 풀림 · 올라오면 다시 잡음(${JSON.stringify(R.trimDn)})`);
  t.ok(!R.hdg44 && R.hdg44why, 'HDG — 44kt 에서는 걸리지 않고 까닭을 알린다');
  t.ok(R.hdg45, 'HDG — 45kt 에서 걸린다');
  t.ok(!R.navOffSlow.nav && !R.navOffSlow.hdg && R.navOffSlow.bank === 0, `NAV 풀림(30kt) — HDG 없이 날개 수평(${JSON.stringify(R.navOffSlow)})`);
  t.ok(!R.navOffFast.nav && R.navOffFast.hdg, 'NAV 풀림(80kt) — 지금 헤딩 유지(HDG)');
  t.ok(R.navHdgSlow.nav && !R.navHdgSlow.hdg, 'NAV 중 HDG 누름(30kt) — HDG 를 걸 수 없어 NAV 그대로');
  t.ok(R.alt0, 'ALT — 0kt 에서도 걸린다');
  t.ok(!R.altVne && R.altVneWhy, 'ALT — VNE 를 넘으면 걸리지 않고 까닭을 알린다');
  t.ok(R.axSlow === false && R.axFast === true, `ALT 축 — Vy 아래 컬렉티브(${R.axSlow}) · Vy 이상 피치(${R.axFast})`);
}
