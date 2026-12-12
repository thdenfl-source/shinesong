// CDU Aircraft Systems — Fuel Configuration · Video Settings(실기 GTC 화면, 18-system.js)
export const name = 'CDU 계통 설정 화면';

export async function run(page, t) {
  const R = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    localStorage.removeItem('fuelCfg'); localStorage.removeItem('videoCfg');
    fuelCfg = { type: 'JET A-1', eaux: true, ret: 0 }; videoCfg = Object.assign({}, VIDEO_DEF); fuelReset();
    selectPanel('mid', 'cdu', true);
    const open = async id => { CDU_ACT.switchMode('ACSYS'); await wait(50); document.querySelector(`#mainContentArea [data-act="acSysOpen"][data-arg='["${id}"]']`).click(); await wait(80); };
    const click = sel => { document.querySelector('#mainContentArea ' + sel).click(); };
    const txt = id => (document.getElementById(id) || {}).textContent;
    const o = {};
    // Fuel Configuration
    await open('asys_fuel');
    o.head = document.querySelector('#mainContentArea .gtc-head').textContent;
    o.type0 = txt('fuelc-type'); click('[data-act="fuelTypeCycle"]'); await wait(30); o.type1 = txt('fuelc-type');
    o.bar0 = document.getElementById('fuelc-eaux').classList.contains('on');
    click('[data-act="fuelEauxToggle"]'); await wait(30);
    const seen = [], proto = CanvasRenderingContext2D.prototype, oT = proto.fillText;
    proto.fillText = function (x, ...a) { seen.push(String(x)); return oT.call(this, x, ...a); };
    sysPage = 'asys_fuel'; try { sysDraw(); } finally { proto.fillText = oT; }
    o.eauxOff = !document.getElementById('fuelc-eaux').classList.contains('on') && fuelAux() === 0 && !seen.includes('EXT AUX1') && fuelTotal() === 2462 &&
      /E-AUX\(EAFT\) 없음/.test(txt('fuelc-eaft'));
    click('[data-act="fuelEauxToggle"]'); await wait(30); o.eauxOn = fuelAux() === 1120;
    // E-AUX Refuel — 압력식(576 · 가용 560) ↔ 중력식(595 · 가용 579) · 안내(50 psi · −10 psi · AUX XFER OFF · VNE 130 / 무동력 110 — FLM 1.2.1 그림 1)
    o.fill0 = [txt('fuelc-fill'), fuelAux(), fuel.auxL];
    o.note = ['압력식', '576', '불가용 16', '가용 560', '1,120', '3,582', '50 psi', '−10 psi', 'AUX2 XFER OFF', 'VNE 130', '무동력 110'].filter(s => !txt('fuelc-eaft').includes(s));
    click('[data-act="fuelEauxFillCycle"]'); await wait(30);
    o.fill1 = [txt('fuelc-fill'), fuelAux(), fuel.auxL, fuelTotal(), fuelCfg.eauxFill, /중력식/.test(txt('fuelc-eaft')) && txt('fuelc-eaft').includes('3,620')];
    click('[data-act="fuelEauxFillCycle"]'); await wait(30); o.fill2 = [txt('fuelc-fill'), fuelAux()];
    // RESET(가득) — 압력식 · 전원 인가인데 AUX XFER 가 OFF 가 아니면 알린다 · OFF 면 조용히
    const toasts = () => [...document.querySelectorAll('.ui-toast')].filter(e => /AUX1 · AUX2 XFER 를 OFF/.test(e.textContent)).length;
    const dc0 = pwrDc; pwrDc = () => true;
    try {
      ovhdSet('aux1Xfer', 'AUTO'); ovhdSet('aux2Xfer', 'AUTO'); const n0 = toasts(); o.warn = [fuelRefuel(), toasts() > n0];
      ovhdSet('aux1Xfer', 'OFF'); ovhdSet('aux2Xfer', 'OFF'); o.quiet = fuelRefuel();
    } finally { pwrDc = dc0; ovhdSet('aux1Xfer', 'AUTO'); ovhdSet('aux2Xfer', 'AUTO'); }
    const end0 = txt('fuelc-end'); fuelCfg.ret = 1000; _fuelCduRefresh(); o.ret = txt('fuelc-ret'); o.endShort = txt('fuelc-end') !== end0;
    o.sim = !!document.querySelector('#mainContentArea [data-act="fuelAdjust"]') && txt('fuelc-t') === '3582 LBS';
    // 칸이 모자라면 위아래로 밀어 아래 RESET 까지 닿는다(스크롤 칸 · 세로 터치 이동 허용)
    { const m = document.getElementById('mainContentArea'), r = m.querySelector('[data-act="fuelRefuel"]');
      m.scrollTop = m.scrollHeight; await wait(30);
      o.scroll = getComputedStyle(m).overflowY === 'auto' && getComputedStyle(m).touchAction === 'pan-y' && r.getBoundingClientRect().bottom <= m.getBoundingClientRect().bottom + 1;
      m.scrollTop = 0; }
    // Video Settings
    await open('asys_video');
    o.vHead = document.querySelector('#mainContentArea .gtc-head').textContent;
    o.vCh = document.querySelector('#mainContentArea [data-act="videoChanOpen"] .gtc-v').textContent;
    click('[data-act="videoChanOpen"]'); await wait(30);
    o.list = [...document.querySelectorAll('#mainContentArea .gtc-opt')].map(e => e.textContent);
    o.pickHead = document.querySelector('#mainContentArea .gtc-head').textContent;
    click('[data-act="videoChanSet"][data-arg=\'["EO/IR"]\']'); await wait(30);
    o.vCh2 = document.querySelector('#mainContentArea [data-act="videoChanOpen"] .gtc-v').textContent;
    click('[data-act="videoAdj"][data-arg=\'["bri",5]\']'); click('[data-act="videoAdj"][data-arg=\'["sat",-5]\']'); await wait(30);
    o.adj = [videoCfg.bri, videoCfg.con, videoCfg.sat].join('/');
    click('[data-act="videoSrcToggle"]'); await wait(30); o.src = videoCfg.src;
    click('[data-act="videoDefault"]'); await wait(30); o.def = JSON.stringify(videoCfg) === JSON.stringify(VIDEO_DEF);
    fuelCfg = { type: 'JET A-1', eaux: true, ret: 0 }; _fuelCfgSave(); fuelReset();
    localStorage.removeItem('fuelCfg'); localStorage.removeItem('videoCfg');
    CDU_ACT.switchMode('HOME');
    return o;
  });
  t.ok(R.head === 'Fuel Configuration' && R.type0 === 'JET A-1' && R.type1 === 'JET A', `Fuel — Fuel Configuration 화면 · Fuel Type 누르면 바뀐다 (${R.type0} → ${R.type1})`);
  t.ok(R.bar0 && R.eauxOff && R.eauxOn, 'Fuel E-AUX Tank — 녹색 막대(장착) · 끄면 AUX 0 · 기내 가용 2462 · Fuel 화면에서 EXT AUX 사라짐 · 다시 켜면 가용 1120');
  t.ok(R.fill0.join() === 'PRESS 1120,1120,576' && R.fill1.join() === 'GRAV 1158,1158,595,3620,GRAV,true' && R.fill2.join() === 'PRESS 1120,1120',
    `E-AUX Refuel — 압력식 1기 576(가용 1,120) ↔ 중력식 595(가용 1,158 · 총 3,620) (${R.fill0.join('/')} → ${R.fill1.slice(0, 4).join('/')})`);
  t.eq(R.note.length, 0, `EAFT 안내 — 체적 · 불가용 · 가용 · 50 psi · −10 psi · AUX XFER OFF · VNE 130 / 무동력 110${R.note.length ? ' (없음: ' + R.note.join(', ') + ')' : ''}`);
  t.ok(R.warn.join() === 'false,true' && R.quiet === true, 'RESET(급유) — 압력식 · 전원 인가 · AUX XFER 가 OFF 가 아니면 알림 · OFF 면 조용히');
  t.ok(R.ret === '1000LB' && R.endShort, `Return Fuel — ${R.ret} 만큼 빼고 END 를 셈한다`);
  t.ok(R.sim && R.scroll, '아래 시뮬 연료(훈련용) 칸은 그대로 · 칸이 모자라면 밀어서 RESET 까지 본다');
  t.ok(R.vHead === 'Video Settings' && R.vCh === 'RADAR', 'Video — Video Settings 화면 · Channel RADAR');
  t.eq(R.list.join(','), 'RADAR,DMM,EO/IR,HOIST', 'Channel 을 누르면 RADAR · DMM · EO/IR · HOIST (EXPD 없음)');
  t.ok(R.pickHead === 'Channel Select' && R.vCh2 === 'EO/IR', `채널을 고르면 그 채널 (${R.vCh2})`);
  t.ok(R.adj === '55/50/45' && R.src === 'Analog' && R.def, `Brightness · Contrast · Saturation −/+ 5% · Source · Default Settings (${R.adj})`);
}
