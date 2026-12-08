// FCP SIMPLE — 실기 AFCS 조작 패널 모양 FCP(07-sim.js) + UPLIM 오른쪽 사용자 기능 영역. 옛 FCP 줄은 모두 없앴다(SIMPLE/FULL 구분 없음).
export const name = 'FCP SIMPLE';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const bar = document.querySelector('#pfd-wrap .ctrl-bar');
    const vis = el => !!el && getComputedStyle(el).display !== 'none' && el.offsetParent !== null;
    const turn = (k, side) => { const el = document.querySelector(`#fcp-simple [data-k="${k}"] .fks-${side}`); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); };
    const o = {};
    // 옛 FCP 줄 · SIMPLE/FULL 탭은 없다 — FCP 는 이 패널 하나
    o.fullRows = !bar.querySelector('.ctrl-sub-row') && !document.getElementById('fcps-tog') && vis(document.getElementById('fcp-simple'))
      && !document.getElementById('spd-up') && !document.getElementById('sw-display') && !document.getElementById('obs-btn') && !document.getElementById('wdir-up');
    o.lbls = [...document.querySelectorAll('#fcp-simple .fks-main .fks-lbl')].map(e => e.textContent.trim()).filter(x => x && x !== ' ').join(',');
    // UPLIM 오른쪽 — 구분선 + 사용자 기능(바람 노브 · RNP · SIM SPD · 인터셉트 · 트림 · FORCE TRIM · G/A · GSPD · 페달)
    const x = document.querySelector('#fcp-simple .fks-x');
    o.xDiv = !!document.querySelector('#fcp-simple .fks-div2');
    o.x = ['[data-k="wdir"]', '[data-k="wspd"]', '#rnp-1', '#simspd-8', '#coll-up', '#trim-pad', '#force-trim-btn', '#ga-btn', '#gspd-btn', '#ped-l']
      .filter(sel => !x.querySelector(sel));
    o.noIcpt = !document.getElementById('icpt-btn');
    const r1 = x.querySelector('.fks-xr1'), r2 = x.querySelector('.fks-xr2');
    o.rows = { up: ['#force-trim-btn', '#ga-btn', '#gspd-btn', '#rnp-1', '#simspd-1'].every(q => r1.querySelector(q)),
               dn: ['#coll-up', '#trim-pad', '#ped-l'].every(q => r2.querySelector(q)) };
    const wd0 = windDir; turn('wdir', 'up'); o.wdir = (windDir - wd0 + 360) % 360; windDir = wd0;
    const ws0 = windSpd; turn('wspd', 'up'); o.wspd = windSpd - ws0; windSpd = ws0;
    // 노브 — 돌리면 지금 FCP 와 같은 값이 움직인다
    const hdg0 = selHdg; turn('hdg', 'up'); o.hdg = (selHdg - hdg0 + 360) % 360;
    const alt0 = altaSelGet(); turn('alta', 'up'); o.alt = altaSel - alt0;   // ALT.A 노브는 목표 고도만 고른다
    fcpPre.crht = true; selCrht = 500; const crht0 = selCrht; turn('crht', 'dn'); o.crht = selCrht - crht0; fcpPre.crht = false;   // (고르는 중 — 기준만 옮긴다)
    const hht0 = selHht; turn('hht', 'up'); o.hht = selHht - hht0;
    window._qnhHpa = 1013; turn('baro', 'up'); o.baro = window._qnhHpa;
    document.querySelector('#fcp-simple [data-k="baro"] .fks-push').click(); o.std = window._qnhHpa;
    // IN 으로 볼 때 — STD 는 29.92, 돌리면 0.01 inHg 씩
    pfdBaroUnit = 'IN'; fcpsSync(); o.stdIn = document.getElementById('fks-baro').textContent;
    const seen = [], orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (tx, ...a) { seen.push(String(tx)); return orig.call(this, tx, ...a); };
    try { drawPFD(); } finally { CanvasRenderingContext2D.prototype.fillText = orig; }
    o.pfdIn = seen.find(x => / IN$/.test(x)) || '';
    turn('baro', 'up'); fcpsSync(); o.inStep = document.getElementById('fks-baro').textContent;
    pfdBaroUnit = 'HPA'; window._qnhHpa = 1013.25;
    // 누름 · 버튼
    altHoldOn = false; document.getElementById('fks-alt').click(); o.altBtn = altHoldOn;
    fcpsSync(); o.altLit = document.getElementById('fks-alt').classList.contains('on');
    const nav0 = navApOn; document.getElementById('fks-navd').click(); o.navd = navApOn !== nav0 || navArmed; if (navApOn !== nav0) toggleNavAp(); navArmed = false;   // 조건 밖이면 무장
    o.uplimOff = !document.querySelector('#fcp-simple [data-k="uplim"]').classList.contains('fks-none') && !!document.querySelector('#fcp-simple [data-k="dh"] .fks-push[data-act="altLimSrc"]');
    window._qnhHpa = 1013;
    // CRS · HDG 숫자는 자북(PFD 칸과 같다) — 안의 값(vorObsCrs · selHdg)은 진방위
    { const ns = navSrc, vc = vorObsCrs, sh = selHdg; navSrc = 'NAV1'; vorObsCrs = toTrue(90); selHdg = toTrue(270); fcpsSync();
      o.crsMag = document.getElementById('fks-crs').textContent; o.hdgMag = document.getElementById('fks-hdg').textContent; o.var = Math.round(toMag(0));
      navSrc = ns; vorObsCrs = vc; selHdg = sh; fcpsSync(); }
    return o;
  });
  t.ok(r.crsMag === '090°' && r.hdgMag === '270°', `CRS · HDG 숫자는 자북 — CRS ${r.crsMag} · HDG ${r.hdgMag} (편차 ${r.var}°)`);
  t.ok(r.fullRows, '옛 FCP 줄 · SIMPLE/FULL 탭 · OBS/NAV · WDIR/WSPD ▲▼ · STOP WATCH 는 없다 — FCP 는 이 패널 하나');
  t.ok(r.xDiv && r.x.length === 0, `UPLIM 오른쪽 구분선 + 바람 노브 · RNP · SIM SPD · 트림 · FORCE TRIM · G/A · GSPD · 페달 (빠짐: ${r.x.join(',') || '없음'})`);
  t.ok(r.noIcpt && r.rows.up && r.rows.dn, '인터셉트 버튼은 없다 · 윗줄 RNP · SIM SPD · FORCE TRIM · G/A · GSPD / 아랫줄 COLLECTIVE TRIM · 4-WAY TRIM · 페달');
  t.ok(r.wdir === 5 && r.wspd === 1, `WIND DIR 노브 +5° · WIND SPD 노브 +1kt (${r.wdir} · ${r.wspd})`);
  t.eq(r.lbls, 'IAS,HDG,VS,ALT.A,ALT,CR.HT,NAVD CPL,T-DOWN,T.D.HOV,H.HT,BARO,UPLIM,CRS,DH', '사진의 배치(위 · 아래 · 오른쪽 BARO/UPLIM · CRS/DH)');
  t.ok(r.hdg === 1 && r.alt === 100 && r.crht === -10 && r.hht === 10, `노브를 돌리면 HDG +1 · ALT.A +100 · CR.HT −10 · H.HT +10 (${r.hdg} · ${r.alt} · ${r.crht} · ${r.hht})`);
  t.ok(r.baro === 1014 && r.std === 1013.25, `BARO — 돌리면 1 hPa, 누르면 STD 1013.25 hPa (${r.baro} → ${r.std})`);
  t.ok(r.stdIn === '29.92' && r.pfdIn === '29.92 IN' && r.inStep === '29.93', `IN 으로 보면 STD 29.92 · PFD 29.92 IN · 돌리면 0.01 (${r.stdIn} · ${r.pfdIn} · ${r.inStep})`);
  t.ok(r.altBtn && r.altLit, 'ALT 버튼 — ALT 유지가 걸리고 녹색으로 켜진다');
  t.ok(r.navd, 'NAVD CPL — NAV 결합(조건 밖이면 무장)');
  t.ok(r.uplimOff, 'UPLIM · DH — 고도 경고 노브(누르면 RA ⇄ BARO)');

  // ── 직접 만든 FCP 패널(아두이노 · USB 시리얼 — 13b-fcpser.js) ──
  // 장치를 꽂을 수 없으므로 아두이노가 보내는 줄을 fcpSerLine · fcpSerFeed 에 바로 넣는다
  const h = await page.evaluate(() => {
    const o = {};
    const hdg0 = selHdg; o.hdgOk = fcpSerLine('ENC,HDG,+3'); o.hdg = (selHdg - hdg0 + 360) % 360;
    const alt0 = altaSelGet(); fcpSerLine('ENC,ALTA,+2'); fcpSerLine('ENC,ALT.A,+1'); o.alt = altaSel - alt0;   // 이름은 점을 가리지 않는다
    const hht0 = selHht; fcpSerLine('ENC,E6,+2'); o.hht = selHht - hht0;              // 처음 아두이노 코드의 E6 = H.HT
    window._qnhHpa = 1013; fcpSerLine('ENC,BARO,-3'); o.baro = window._qnhHpa;
    // 줄 중간에서 끊겨 와도 · 한 번에 여러 줄이 와도
    const hdg1 = selHdg; o.n = [fcpSerFeed('EN'), fcpSerFeed('C,HDG,+1\nENC,H'), fcpSerFeed('DG,+1\n')]; o.feed = (selHdg - hdg1 + 360) % 360;
    // 노브 누름 · 버튼 — 누를 때만(뗄 때는 그대로)
    fcpSerLine('PUSH,BARO,1'); o.std = window._qnhHpa; fcpSerLine('PUSH,BARO,0'); o.std2 = window._qnhHpa;
    altHoldOn = false; fcpSerLine('BTN,ALT,1'); o.alt1 = altHoldOn; fcpSerLine('BTN,ALT,0'); o.alt2 = altHoldOn;
    fcpsSync(); o.altLit = document.getElementById('fks-alt').classList.contains('on');
    if (altHoldOn) toggleAltHold();
    o.blank = fcpSerLine('BTN,B1,1');                                                  // 빈 버튼 — 할 일 없음
    o.junk = [fcpSerLine('ENC,XYZ,+1'), fcpSerLine('hello'), fcpSerLine('')];
    FCPSER.ready = false; o.ready = fcpSerLine('READREADY') && FCPSER.ready;          // 보내다 다시 시작하면 앞 조각이 붙는다
    window._qnhHpa = 1013.25;
    // 조종장치 화면 — 연결 줄 · 열려 있으면 받은 신호가 그 자리에서 바뀐다
    selectPanel('right', 'cdu', true); switchMode('CONTROLS');
    const el = document.getElementById('mainContentArea'), st = fcpSerStatus();
    const pick = el.querySelector('[data-act="fcpSerPick"]');
    o.row = !!pick && pick.innerText.includes('FCP 패널') && (st.supported ? !pick.innerText.includes('못 씀') : pick.innerText.includes('못 씀'));
    FCPSER.port = {}; FCPSER.dev = 'Arduino (2341:0042)'; switchMode('CONTROLS');
    o.drop = !!el.querySelector('[data-act="fcpSerDrop"]');
    fcpSerFeed('ENC,HDG,+1\n'); o.live = document.getElementById('fcpser-st').textContent;
    fcpSerLine('ENC,HDG,-1');
    FCPSER.port = null; FCPSER.dev = ''; switchMode('HOME');
    return o;
  });
  t.ok(h.hdgOk && h.hdg === 3 && h.alt === 300 && h.hht === 20 && h.baro === 1010,
    `패널 노브 n 칸 = 화면 노브 n 번 — HDG +3 · ALT.A +300 · H.HT +20 · BARO 1010 (${h.hdg} · ${h.alt} · ${h.hht} · ${h.baro})`);
  t.ok(h.feed === 2 && h.n.join(',') === '0,1,1', `줄이 끊겨 와도 한 줄씩 처리한다 (HDG +${h.feed} · ${h.n})`);
  t.ok(h.std === 1013.25 && h.std2 === 1013.25, 'BARO 노브 누름 = STD · 뗄 때는 그대로');
  t.ok(h.alt1 && h.alt2 && h.altLit, 'ALT 버튼 — 누르면 ALT 유지 · 뗄 때 다시 풀리지 않는다 · 화면 ALT 도 켜진다');
  t.ok(!h.blank && h.junk.every(x => !x) && h.ready, '빈 버튼 · 모르는 이름 · 깨진 줄은 무시 · READY 를 알아본다');
  t.ok(h.row && h.drop && /받은 신호 \d+ · 마지막 ENC,HDG,\+1/.test(h.live), `조종장치 화면에 FCP 패널 연결 · 해제 — 받은 신호가 바로 보인다 (${h.live})`);
}
