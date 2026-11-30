// 디자인 C(js/54-design-c.js) — ④ 계기 유리 반사 · ⑦ 첫 화면 카드 · ⑧ 설정 분류 탭 · ⑩ 교관 대시보드 카드
export const name = '디자인 C — 계기 · 첫 화면 · 설정 · 교관';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    // ④ 같은 계기를 유리 켬 · 끔으로 그려 견준다 — 위쪽은 밝고(반사) 테두리 안쪽은 어둡다(그늘)
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const g = cv.getContext('2d');
    const draw = on => { dzGlassOn = on; g.clearRect(0, 0, 200, 200); b206RoundGauge(g, 100, 100, 80, { lo: 0, hi: 100, maj: 20, min: 10, val: 50 }); return g.getImageData(0, 0, 200, 200).data; };
    const lum = (d, x, y) => { const i = (y * 200 + x) * 4; return d[i] + d[i + 1] + d[i + 2]; };
    const a = draw(false), b = draw(true);
    o.hl = lum(b, 70, 55) - lum(a, 70, 55); o.sh = lum(a, 100, 172) - lum(b, 100, 172); o.wrapped = !!b206RoundGauge._dzg;
    dzGlassOn = true;
    // ⑦ 첫 화면 — 고르는 단계 상자가 넓고 카드 격자
    const box = document.getElementById('gate-box'), had = box.classList.contains('choose'); box.classList.add('choose');
    o.gateGrid = getComputedStyle(document.getElementById('gate-mode')).display; o.gateIcon = getComputedStyle(document.getElementById('gate-mode-cockpit'), '::before').content;
    if (!had) box.classList.remove('choose');
    // ⑧ 설정 — 분류 탭 다섯 · 고른 탭의 줄만 · 더한 설정
    toggleSettings(); await w(100);
    const sw = document.getElementById('set-wrap');
    o.tabs = sw.querySelectorAll('.dz-set-tabs [data-cat]').length;
    const vis = () => [...sw.querySelectorAll('.set-row')].filter(r => r.style.display !== 'none').map(r => r.querySelector('span').textContent);
    dzSetTab('unit'); o.unit = vis().join('|');
    dzSetTab('view'); o.view = vis().join('|');
    sw.querySelector('[data-cat="sound"]').click(); await w(50); o.sound = vis().some(t => /소리 크기/.test(t)) && vis().some(t => /관제 음성/.test(t));
    // 화면 탭의 야간 모드 단추 — 누르면 바뀌고 창도 다시 그린다
    dzSetTab('view'); const n0 = nightMode; sw.querySelector('[data-act="toggleNightMode"]').click(); await w(100);
    o.night = nightMode !== n0 && /켬|끔/.test(sw.querySelector('[data-act="toggleNightMode"]').textContent) && sw.querySelectorAll('.dz-set-tabs').length === 1;
    if (nightMode !== n0) toggleNightMode();
    toggleSettings(); dzSetTab('sound');
    // ⑩ 교관 대시보드 — 카드 여덟 · 숫자
    const R = document.createElement('div'); R.id = 'ios-root'; R.innerHTML = '<div data-iosv="link"></div>'; document.body.appendChild(R);
    S.alt = 1234; S.spd = 87; S.hdg = 45; dzIosCards();
    o.cards = [...R.querySelectorAll('.ios-card')].map(c => c.querySelector('em').textContent + ':' + c.querySelector('b').textContent).join(',');
    R.remove();
    return o;
  });
  t.ok(r.wrapped && r.hl > 15 && r.sh > 5, `둥근 계기에 유리 반사(위 +${r.hl}) · 테두리 안쪽 그늘(아래 −${r.sh})`);
  t.ok(r.gateGrid === 'grid' && /🚁/.test(r.gateIcon), `첫 화면 — 화면 모드를 그림 붙은 카드 격자로(${r.gateGrid} · ${r.gateIcon})`);
  t.ok(r.tabs === 5 && /^단위$/.test(r.unit) && /야간/.test(r.view) && /3D 화질/.test(r.view) && /처음 안내/.test(r.view) && /창 배치/.test(r.view) && !/단위/.test(r.view) && r.sound,
    `설정 — 탭 다섯 · 고른 탭만(단위: ${r.unit} / 화면: ${r.view})`);
  t.ok(r.night, '설정 화면 탭의 야간 모드 — 누르면 바뀌고 창이 다시 그려진다(탭은 하나)');
  t.ok(/고도:1234/.test(r.cards) && /속도:87/.test(r.cards) && /방위:045/.test(r.cards) && r.cards.split(',').length === 8, `교관 대시보드 카드 여덟(${r.cards})`);
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
