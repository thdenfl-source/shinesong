// ⑰ 새 기능 도움말 카드(❓ 도움말 창의 🆕 새 기능 탭 — js/31-help.js) · ⑱ 설정 QR(js/58-help-qr.js)
export const name = '도움말 카드 · 설정 QR';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    // ⑰ 카드(❓ 창의 새 기능 탭 — 그 카드를 짚는다) · 수색 패턴 창 제목의 ❓ · 새 기능 탭의 카드 수
    const hw = document.getElementById('help-overlay'), on = () => document.querySelector('#help-body .hc-card.on');
    o.card = helpCard('spat') && hw.style.display === 'flex' && /수색 패턴/.test(on().textContent) && on().querySelectorAll('li').length >= 3;
    closeHelp();
    toggleSarPattern(); await w(100);
    const qb = document.querySelector('#spat-wrap .set-bar .hc-btn'); o.btn = !!qb;
    if (qb) qb.click(); await w(50); o.btnOpens = hw.style.display === 'flex' && on() && on().dataset.hc === 'spat' && +getComputedStyle(hw).zIndex > +getComputedStyle(document.getElementById('spat-wrap')).zIndex;
    closeHelp(); toggleSarPattern();
    helpOpen('new'); o.list = document.querySelectorAll('#help-body .hc-card').length; closeHelp();
    // ⑱ 설정 QR — 가벼운 설정만 · 여러 장 · 아무 차례로 받아도 들여온다
    const big = Array.from({ length: 2600 }, () => String.fromCharCode(33 + Math.floor(Math.random() * 90))).join('');
    localStorage.setItem('unitAlt', 'm'); localStorage.setItem('layout:aw189', JSON.stringify({ n: 2, sel: ['pfd', 'map', 'cdu', 'cdu'] })); localStorage.setItem('qrTestBig', big);
    localStorage.setItem('fplTestX', 'x'.repeat(100));
    const pl = sqrPayload(); o.skip = !('fplTestX' in pl) && !('fdrSaved' in pl) && 'unitAlt' in pl && 'qrTestBig' in pl;
    const enc = await sqrEncode(); o.parts = enc.parts.length; o.prefix = enc.parts.every(p => /^SSET\|\d+\|\d+\|\w+\|[01]\|/.test(p));
    localStorage.removeItem('unitAlt'); localStorage.removeItem('layout:aw189'); localStorage.removeItem('qrTestBig');
    o.bad = (await sqrFeed('SS1|xx')).ok === false;
    const order = enc.parts.slice().reverse(); let last = null; for (const p of order) last = await sqrFeed(p);
    o.done = last && last.done; o.back = localStorage.getItem('unitAlt') === 'm' && JSON.parse(localStorage.getItem('layout:aw189')).n === 2 && localStorage.getItem('qrTestBig') === big;
    localStorage.removeItem('qrTestBig'); localStorage.removeItem('fplTestX'); localStorage.removeItem('unitAlt'); localStorage.removeItem('layout:aw189');
    // 설정 창 — 연결 · 자료 탭에 'QR' 줄
    toggleSettings(); await w(100); setRowTab('data'); await w(50);
    const row = document.querySelector('#set-wrap [data-sid="sqr"]'); o.row = !!row && row.style.display !== 'none';
    setRowTab('sound'); o.rowHidden = !!row && document.querySelector('#set-wrap [data-sid="sqr"]').style.display === 'none'; toggleSettings(); setRowTab('sound');
    // QR 그림
    await sqrShow(); for (let i = 0; i < 30 && !document.querySelector('#sqr-wrap .sqr-qr svg'); i++) await w(100);
    o.svg = !!document.querySelector('#sqr-wrap .sqr-qr svg') && /1 \/ \d+/.test(document.querySelector('#sqr-wrap .sqr-pg span').textContent);
    document.getElementById('sqr-wrap').style.display = 'none';
    return o;
  });
  t.ok(r.card && r.btn && r.btnOpens && r.list >= 6, `도움말 카드 — 수색 패턴 창 제목의 ❓(창 위에 뜬다) · 도움말의 '새 기능' ${r.list}개`);
  t.ok(r.skip, '설정 QR — 가벼운 설정만(비행계획 · 저장 비행 등은 뺀다)');
  t.ok(r.parts >= 2 && r.prefix && r.bad, `QR ${r.parts}장(SSET|번호|장 수|…) · 다른 QR 은 받지 않는다`);
  t.ok(r.done && r.back, '거꾸로 차례로 받아도 다 모이면 들여온다(단위 · 기종별 배치 · 큰 값)');
  t.ok(r.row && r.rowHidden, "⚙ 설정 '연결 · 자료' 탭에 '다른 기기로(QR)' 줄 — 다른 탭에서는 숨는다");
  t.ok(r.svg, 'QR 그림 · 장 넘기기');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
