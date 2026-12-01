// 팬더 PFD — HSI 12시 선택 헤딩 창 · 속도계 12시 선택 속도 창(하부 콘솔 무전기처럼 주황 일곱 조각 숫자) ·
//   A/S 커플러를 걸 때의 속도가 기준 · 사이클릭 전후 BEEP 트림으로 1kt · HDG 노브 1° · 누르고 있으면 빨라진다
export const name = '팬더 선택 속도 · 헤딩 창';

export async function run(page, t) {
  const u = new URL(page.url()); u.searchParams.set('ac', 'as565');
  await page.goto(u.toString());
  await page.waitForFunction(() => typeof S === 'object' && typeof pantherDraw === 'function' && typeof plcCdv === 'function', null, { timeout: 30000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const o = {};
    const seen = () => { const got = []; const o0 = _pan7; _pan7 = function (g, x, y, h, txt) { got.push(String(txt)); return o0.apply(this, arguments); };
      try { const c = document.createElement('canvas'); c.width = 1200; c.height = 744; pantherDrawTo(c); } finally { _pan7 = o0; } return got; };
    S.running = false; S.alt = 1500; S.spd = 95.4; S.lat = 35.1; S.lon = 129.0;
    if (iasModeOn()) fcpSync('ias');
    selHdg = 123; o.win0 = seen();
    // HDG 노브 — 한 번 1° · 누르고 있으면 빨라진다
    panKnobHold('hdg', 1); _panKnobStop(); o.hdg1 = selHdg;
    panKnobHold('hdg', 1); const h0 = selHdg; await w(900); const h1 = selHdg; await w(900); const h2 = selHdg; _panKnobStop(); await w(300);
    o.hdgHold = [h1 - h0, h2 - h1, selHdg - h2];
    panKnobHold('hdg', -1); _panKnobStop(); o.hdgDn = h2 - selHdg;
    // A/S 커플러 — 노브로 미리 고른 값(60)이 있어도 걸 때의 속도(95)가 기준
    plc.cpl.cycl = true; selSpd = 60; fcpPre.ias = true;
    plcCdv('as'); o.as = iasModeOn(); o.spd0 = selSpd; o.win1 = seen();
    // 사이클릭 BEEP 전후 — 1kt · 누르고 있으면 빨라진다 · 뒤로 하면 줄어든다
    startTrimHold('F'); stopTrimHold(); o.spd1 = selSpd;
    startTrimHold('F'); const s0 = selSpd; await w(900); const s1 = selSpd; await w(900); const s2 = selSpd; stopTrimHold(); await w(300);
    o.spdHold = [s1 - s0, s2 - s1, selSpd - s2];
    startTrimHold('A'); stopTrimHold(); o.spdA = s2 - selSpd;
    o.win2 = seen().includes(String(Math.round(selSpd)).padStart(3, ' '));
    // A/S 를 풀면 창은 ---, BEEP 은 평소 트림(선택 속도를 옮기지 않는다 · 이 경로가 맡지 않는다)
    fcpSync('ias'); o.off = iasModeOn(); o.win3 = seen(); o.beepOff = panBeepSpd('F');
    return o;
  });
  t.ok(r.win0.includes('123') && r.win0.includes('---'), `HSI 12시 창에 선택 헤딩(123) · 속도계 창은 A/S 전 '---' (${r.win0.join(' · ')})`);
  t.eq(r.hdg1, 124, 'HDG 노브 — 한 번 누르면 1°');
  t.ok(r.hdgHold[0] >= 2 && r.hdgHold[1] > r.hdgHold[0] * 2 && r.hdgHold[2] === 0, `HDG 노브 — 누르고 있으면 빨라지고(0.9초씩 ${r.hdgHold[0]}° → ${r.hdgHold[1]}°) 떼면 멎는다`);
  t.eq(r.hdgDn, 1, 'HDG 노브 반대쪽 — 1° 줄인다');
  t.ok(r.as && r.spd0 === 95 && r.win1.includes(' 95'), `A/S 를 걸 때의 속도(95kt)가 기준 — 미리 고른 60kt 는 쓰지 않는다 (${r.spd0} · 창 ${r.win1.join(' · ')})`);
  t.eq(r.spd1, 96, '사이클릭 BEEP 앞 — 한 번 누르면 1kt');
  t.ok(r.spdHold[0] >= 2 && r.spdHold[1] > r.spdHold[0] * 2 && r.spdHold[2] === 0, `BEEP 을 누르고 있으면 빨라지고(${r.spdHold[0]} → ${r.spdHold[1]}kt) 떼면 멎는다`);
  t.ok(r.spdA === 1 && r.win2, `BEEP 뒤 — 1kt 줄이고 속도계 창이 따라간다`);
  t.ok(!r.off && r.win3.includes('---') && r.beepOff === false, 'A/S 를 풀면 창은 --- · BEEP 은 평소 트림으로');
}
