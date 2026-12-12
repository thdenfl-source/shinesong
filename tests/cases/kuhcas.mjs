// 흰수리 CAS 목록(36b-kuhcas.js — 교범 '주의경고정보(CAS)') — 경고 10 · 주의 68 · 조언 16(SDS 94) · 교관 고장 넣기 ·
// 음성 우선순위(Aural 15) · MWP 기장석 꼴 · 전기 계기 한계(Electrical 3/3) · TRU · BATT · FUEL LOW · F/L PRES 조건
export const name = 'CAS 목록(흰수리 교범)';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const o = {};
    const msgs = () => pfdMsgs().map(m => m.t);
    const col = n => (pfdMsgs().find(m => m.t === n) || {}).c;
    // ── 목록 — 교범 Visual 목록의 수 · 이름이 겹치지 않음 ──
    const cnt = l => KUH_CAS.filter(x => x[1] === l).length;
    o.cnt = [cnt('W'), cnt('C'), cnt('A')].join('/');
    o.uniq = new Set(KUH_CAS.map(x => x[0])).size === KUH_CAS.length;
    o.lv = ['MGB FIRE', 'MGB TEMP', 'FIRE EXTG R'].map(n => casLevel(n, '')).join('');
    // ── 교관 고장 — 넣으면 등급색으로 뜨고 · 빼면 사라진다 ──
    kuhCasFltSet('MGB TEMP', true); kuhCasFltSet('MGB FIRE', true); kuhCasFltSet('FIRE EXTG R', true);
    o.inj = [col('MGB TEMP'), col('MGB FIRE'), col('FIRE EXTG R')].join(',');
    kuhCasFltClear(); o.cleared = !msgs().some(m => /MGB TEMP|MGB FIRE|FIRE EXTG R/.test(m)) && kuhCasFlt.size === 0;
    // 계통에도 걸리는 고장 — BATT TEMP(75°C) · 1 GEN(전기 고장) · 1 HYD PUMP(2,200 아래) · APU FAIL
    kuhCasFltSet('BATT TEMP', true); o.battT = elecState().bat.t > 71 && msgs().includes('BATT TEMP'); kuhCasFltSet('BATT TEMP', false);
    o.battTOff = !msgs().includes('BATT TEMP');
    kuhCasFltSet('1 GEN', true); o.gen = elecFault.gen1 === 'UV'; kuhCasFltSet('1 GEN', false); o.genOff = elecFault.gen1 === null;
    const rot = _sysRotor();
    kuhCasFltSet('2 HYD PUMP', true); o.hyd = !rot || hydPsi()[2] < 2200; kuhCasFltSet('2 HYD PUMP', false); o.hydOff = !rot || hydPsi()[2] >= 2200;
    ovhdSet('apuContr', 'ON'); _apuOnT = performance.now() - APU_START_MS - 1; const a0 = apuRunning();
    kuhCasFltSet('APU FAIL', true); o.apu = a0 && !apuRunning() && msgs().includes('APU FAIL'); kuhCasFltSet('APU FAIL', false);
    ovhdSet('apuContr', 'OFF'); _apuOnT = null;
    // ── 저절로 뜨는 조건 — TRU 스위치 OFF · BATT LOW 22V · FUEL LOW 156/163 · F/L PRES 5psi · E-PUMP ON ──
    ovhdSet('tru1', 'OFF'); o.tru = msgs().includes('1 TRU'); ovhdSet('tru1', 'ON'); o.truOn = !msgs().includes('1 TRU') || !elecState().ac;
    const f1 = fuel.ft1, f2 = fuel.ft2; fuel.ft1 = 160 + 61; fuel.ft2 = 160 + 48;   // 지시(가용) 160 — 실제는 불가용(FT1 61 · FT2 48)을 더한 값
    o.fuel = !msgs().includes('1 FUEL LOW') && msgs().includes('2 FUEL LOW');
    fuel.ft1 = 150 + 61; o.fuel1 = msgs().includes('1 FUEL LOW'); fuel.ft1 = f1; fuel.ft2 = f2;
    o.flp = FUEL_PRES_LOW === 5;
    ovhdSet('emergPump', 'ON'); o.epump = msgs().includes('E-PUMP ON') === hydEmerPump(); ovhdSet('emergPump', 'AUTO');
    // ── 전기 계기 한계(교범 표의 부등호) ──
    const L = (k, ...xs) => xs.map(x => elecLimLvl(k, x)).join('');
    o.lim = [L('genA', 350, 351, 520, 521), L('genV', 99, 100, 107, 108, 118, 119, 125, 126), L('truA', 350, 351, 750, 751), L('truV', 19, 20, 22, 29, 30, 32, 33),
             L('batA', -101, -100, -80, 80, 100, 101), L('batV', 21, 21.5, 22, 22.1, 33, 34, 36, 37), L('batT', -41, -40, -32, 71, 72, 76, 77)].join(' ');
    // ── 음성 우선순위(Aural 목록) — LOW ROTOR RPM(8) · BLADE(13) · 1 ENGINE FIRE(2) 이 함께면 ENGINE 1 FIRE 먼저 ──
    const keep = window.pfdMsgs; let raw = [];
    window.pfdMsgs = () => raw.slice();
    try {
      casAct.clear(); speakLog.length = 0; casVoiceOn = true;
      raw = [{ t: 'LOW ROTOR RPM', c: '#ff3030' }, { t: 'BLADE', c: '#ffb000' }, { t: '1 ENGINE FIRE', c: '#ff3030' }]; casUpdate();
      casVoiceStep(10000); o.v1 = speakLog.slice();
      casAct.clear(); speakLog.length = 0; raw = [{ t: 'R-FUEL', c: '#ffb000' }, { t: 'MGB TEMP', c: '#ffb000' }]; casUpdate();
      casVoiceStep(20000); o.v2 = speakLog.slice();
      casAct.clear(); speakLog.length = 0; raw = [{ t: 'R-FUEL', c: '#ffb000' }]; casUpdate(); casVoiceStep(25000); o.v3 = speakLog.slice();
      // MWP — 기장석 꼴 REV │ CAUT ◂▸ WARN · 소등 때 글자 없음 · NIGHT 면 녹색 줄
      casAct.clear(); raw = [{ t: 'AFCS FAIL', c: '#ff3030' }]; casUpdate();
      const shot = () => { const seen = [], f = CanvasRenderingContext2D.prototype.fillText, st = CanvasRenderingContext2D.prototype.stroke, strokes = [];
        CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { seen.push(String(x)); return f.call(this, x, ...a); };
        CanvasRenderingContext2D.prototype.stroke = function (...a) { strokes.push(String(this.strokeStyle)); return st.apply(this, a); };
        try { drawPFD(); } finally { CanvasRenderingContext2D.prototype.fillText = f; CanvasRenderingContext2D.prototype.stroke = st; } return { seen, strokes }; };
      const d0 = shot(); const R = _mwpR;
      o.mwp = !!R && R.REV.x < R.CAUT.x && R.CAUT.x < R.WARN.x && d0.seen.includes('WARN') && !d0.seen.includes('CAUT');
      o.dayLine = d0.strokes.includes('#c8ccd0');
      ovhdSet('display', 'NIGHT'); const d1 = shot(); o.nightLine = d1.strokes.includes('#38e038'); ovhdSet('display', 'DAY');
    } finally { window.pfdMsgs = keep; casAct.clear(); speakLog.length = 0; }
    // ── 교관 창 — 🎬 시나리오 🚨 비상절차 줄 · 고장 단추 ──
    o.emg = SCN_EMG.some(x => x[1] === 'toggleKuhCasPanel');
    toggleKuhCasPanel(); await new Promise(res => setTimeout(res, 50));
    const w = document.getElementById('kcas-wrap');
    o.win = !!w && w.style.display === 'flex' && w.querySelectorAll('[data-kc^="t:"]').length === KUH_CAS.filter(x => x[3] === 'flt').length;
    w.querySelector('[data-kc="t:CHIP DETECT MGB M"]').click(); await new Promise(res => setTimeout(res, 50));
    o.click = kuhCasFlt.has('CHIP DETECT MGB M') && msgs().includes('CHIP DETECT MGB M');
    kuhCasFltClear(); toggleKuhCasPanel();
    return o;
  });
  t.eq(r.cnt, '10/68/16', '교범 Visual 목록 — 경고 10 · 주의 68 · 조언 16(SDS 94)');
  t.ok(r.uniq, '목록 이름이 겹치지 않는다');
  t.eq(r.lv, '123', '등급 — MGB FIRE 경고 · MGB TEMP 주의 · FIRE EXTG R 조언');
  t.eq(r.inj, '#ffb000,#ff3030,#22e022', '교관 고장을 넣으면 등급색으로 PFD CAS 에 뜬다(MGB TEMP 황 · MGB FIRE 적 · FIRE EXTG R 녹)');
  t.ok(r.cleared, '모두 빼기 — 넣은 고장 메시지가 사라진다');
  t.ok(r.battT && r.battTOff, 'BATT TEMP — 배터리 75°C(71°C 초과)면 주의 · 빼면 사라짐');
  t.ok(r.gen && r.genOff, '1 GEN 고장 — 전기 고장(GCU 저전압)으로 넣고 뺀다');
  t.ok(r.hyd && r.hydOff, '2 HYD PUMP — 그 유압이 2,200psi 아래');
  t.ok(r.apu, 'APU FAIL — APU 자동 정지 · 주의');
  t.ok(r.tru && r.truOn, '1 TRU — TRU 스위치 OFF 도 주의(교범: S/W OFF · 고장 · EMB 보호)');
  t.ok(r.fuel && r.fuel1, 'FUEL LOW — 좌 156 lb · 우 163 lb 미만(지시 160 lb 면 2 만 — 불가용 뺀 값)');
  t.ok(r.flp, 'F/L PRES — 연료 라인 압력 5 psi 미만');
  t.ok(r.epump, 'E-PUMP ON — 비상 유압 펌프가 돌면 조언');
  t.eq(r.lim, 'GYYR RYYGGYYR GYYR RYGGYYR RYGGYR RYYGGYYR RYGGYYR', '전기 계기 한계 — GEN · TRU · 배터리 전류 · 전압 · 온도(교범 표의 부등호)');
  t.ok(r.v1[0] === 'ENGINE 1 FIRE, ENGINE 1 FIRE', `음성 우선순위 — ENGINE 1 FIRE(2) 가 ROTOR LOW(8) · BLADE(13) 보다 먼저 (${r.v1.join(' / ')})`);
  t.ok(r.v3[0] === 'BINGO, BINGO', `R-FUEL — 음성 "BINGO, BINGO" (${r.v3.join(' / ')})`);
  t.ok(r.v2[0] === 'CAUTION, CAUTION', `음성 우선순위 — CAUTION(14) 이 BINGO(15) 보다 먼저 (${r.v2.join(' / ')})`);
  t.ok(r.mwp, 'MWP — 기장석 꼴 REV │ CAUT ◂▸ WARN · 꺼진 램프(CAUT)는 글자 없는 빈 칸');
  t.ok(r.dayLine && r.nightLine, 'MWP 가르는 줄 — DAY 흰색 · NIGHT/NVG 녹색');
  t.ok(r.emg && r.win && r.click, '🎬 🚨 비상절차 ⚠ CAS 고장 창 — 고장 단추를 누르면 그 메시지가 뜬다');
}
