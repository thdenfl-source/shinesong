// 흰수리 교범 보완 Part A(1~8) — 사용자가 올린 FLM 3장 · 7.15 · 5.27 · SDS 31-50-04 요약과 맞춰 본다
//   ① ADC · AHRS(노브 N · 1 · 2 · BACKUP — 그 쪽 PFD 의 센서 · 적색 X · BOTH ON · ADC on BU · IAS 주의 · AFCS ALT/IAS 풀림 · 130 KIAS · 30°)
//   ② 비교 경고(표 11 — ALT 60 ft · 8,000 ft 위 100 ft 까지 · IAS 40 kt 이상 6 kt · HDG 5 · PIT 5 · ROL 6 — 황색 · 견줄 수 없으면 흰색)
//   ③ MFD 3개 · CDU 2개 · 회로차단기 Out → In · MC 1·2(CAS 대부분 숨김 · 상위모드 없음 · PFD 적색 X)
//   ④ 압축기 실속(컬렉티브 감소 · PCD IDLE → FLY · 재발 → PCD OFF) · 비정상 엔진 소음  ⑤ 메인로터 진동 RTB 수준 · PIP L3 · 조종계통
//   ⑥ 윈드실드 75 KIAS · 피치 −5° · 낙뢰(일시 고장 · AWL 점검 19곳)  ⑦ 냉방(4 · 8 °C · 2.0 · 2.5 bar · TQ +0.5%)  ⑧ CAS 94 표
//   값은 모두 만든 숫자(합성) — 실제 비행 기록은 쓰지 않는다
export const name = '흰수리 교범 보완 Part A';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {}, _ut = uiToast;
    const so = simModeOn; if (simModeOn) toggleSimMode(false);   // 지상 · 공중은 전파고도로
    const OV = ['adcSel', 'ahrsSel', 'pcd1', 'pcd2', 'ecsMode'], ov0 = {};
    OV.forEach(k => { ov0[k] = ovhdState[k]; });
    const ovBack = () => OV.forEach(k => { if (ovhdState[k] !== ov0[k]) ovhdSet(k, ov0[k]); });
    const keep = { spd: S.spd, alt: S.alt, pit: S.pit, bnk: S.bnk, hdg: S.hdg, run: S.running, seat: mfdSys.seat, rev: _pfdRevSide };
    const fn0 = { ra: window.radarAltFt, tq: window.tqShown, el: window.elecState, eq: window.kuhEquipOn, oat: window.oatNowC };
    let ra = 500, tq = 60; window.radarAltFt = () => ra; window.tqShown = () => tq;
    const step = (s, d = 0.2) => { for (let i = 0; i < Math.round(s / d); i++) kuhSys5Step(d); };
    try {
      uiToast = () => {};
      o.kuh = !!KUH_HUMS;
      kuhSys5Clear(); S.running = true;
      // ── 한계 DB — 교범 값 ──
      o.lim = ['misAlt', 'misAltHi', 'misIasMin', 'misIas', 'misHdg', 'misPit', 'misRol', 'vBackup', 'bankBackup', 'vWshield', 'wsPitch', 'acEvapOff', 'acEvapOn', 'acRefOff', 'acRefOn', 'acTq', 'acFf'].map(k => kuhLimV(k));
      o.misAlt = [kuhAdMisAlt(5000), kuhAdMisAlt(30000)];
      // ── ① ② ADC · AHRS ──
      ovhdSet('adcSel', 'N'); ovhdSet('ahrsSel', 'N');
      S.spd = 90; S.alt = 3000; S.pit = 2; S.bnk = 0; S.hdg = 100;
      kuhAdSet('adc', 1, 'DEV');
      _pfdRevSide = 'L'; const vL = instView(); _pfdRevSide = 'R'; const vR = instView(); _pfdRevSide = keep.rev;
      o.devView = [Math.round(vL.spd - S.spd), Math.round(vL.alt - S.alt), Math.round(vR.spd - S.spd)];
      const C1 = kuhAdCmp(); o.devCmp = [C1.ias, C1.alt, C1.hdg];
      o.instFailAny = instFailAny();
      S.spd = 30; o.devSlow = kuhAdCmp().ias;   // 40 kt 아래면 IAS 를 견주지 않는다
      S.spd = 90;
      kuhAdSet('adc', 1, 'FAIL');
      const C2 = kuhAdCmp(); o.failCmp = [C2.ias, C2.alt];
      o.failSide = [kuhAdSide('L').adcX, kuhAdSide('R').adcX];
      o.watch1 = kuhFix.log[0] && kuhFix.log[0].done;
      ovhdSet('adcSel', '2'); step(0.2);
      o.sel2 = [kuhAdSide('L').adc, kuhAdSide('L').adcX, kuhAdCmp().ias, kuhFix.log[0] && kuhFix.log[0].done !== null];
      ovhdSet('adcSel', 'N');
      kuhAdSet('adc', 2, 'FAIL');
      o.lost = [kuhAdcLost(), kuhCasMsgs().some(m => m.t === 'IAS'), !!afcsAxes().adLost, /ADC/.test(afcsEngageWhy('alt'))];
      ovhdSet('adcSel', 'BACKUP');
      const lc = appHookPipe('kuhLimChecks', [], true, 140);
      o.bu = [kuhAdcLost(), kuhAdSide('L').adcX, kuhCasMsgs().some(m => m.t === 'IAS'), lc.some(x => x[0] === 'BKUP' && x[4] && x[4].id === 'vBackup')];
      ovhdSet('adcSel', 'N'); kuhAdSet('adc', 1, ''); kuhAdSet('adc', 2, '');
      kuhAdSet('ahrs', 2, 'DEV'); const C3 = kuhAdCmp(); o.ahrsDev = [C3.hdg, C3.pit, C3.rol];
      _pfdRevSide = 'R'; const hR = instView(); _pfdRevSide = keep.rev; o.ahrsView = [Math.round(hR.pit - S.pit), Math.round(hR.bnk - S.bnk)];
      ovhdSet('ahrsSel', '1'); o.ahrsSel1 = [kuhAdCmp().hdg, kuhAdSide('R').ahrs];
      ovhdSet('ahrsSel', 'N'); kuhAdSet('ahrs', 2, '');
      // ── ③ MFD · CDU · MC ──
      mfdSys.seat = 'PLT';
      kuhDuFault('mfd3');
      o.mfd3 = [[1, 2, 3, 4].filter(n => kuhDu.mfd[n]).join(''), mfdPfdDead(), mfdSysDead(), appHookPipe('ckScrDead', '', { k: 'sysL', side: 'L' }), appHookPipe('ckScrDead', '', { k: 'pfd', side: 'R' })];
      kuhDuCb(true); o.cbOut = [mfdPfdDead(), cduDead()];
      kuhDu.cbOk = false; kuhDuCb(false); o.cbBad = [1, 3, 4].every(n => kuhDu.mfd[n]);
      kuhDu.cbOk = true; kuhDuCb(true); kuhDuCb(false); o.cbGood = [Object.values(kuhDu.mfd).some(Boolean), mfdSysDead()];
      kuhDuFault('cdu2'); o.cdu2 = cduDead(); kuhDuCb(true); kuhDuCb(false); o.cdu2Back = cduDead();
      kuhDuFault('mc');
      const raw = appHookPipe('casRaw', [{ t: '1 GEN', c: '#ffb000' }, { t: '1 ENGINE FIRE', c: '#ff3030' }, { t: 'IAS', c: '#ffb000' }]);
      o.mc = [raw.map(m => m.t).join('|'), !!afcsAxes().upLost, /MC/.test(afcsEngageWhy('hdg')), kuhAdCmp().hdg, kuhAdSide('L').ahrsX];
      const L = pfdLayout(800, 700, 0); let err = '';
      try { kuhPfdOver(L, 800, 700); } catch (e) { err = String(e); }
      o.mcDraw = err;
      const lc2 = appHookPipe('kuhLimChecks', [], true, 120); o.mcLim = lc2.some(x => x[0] === 'BKUP') && !lc2.find(x => x[0] === 'BKUP')[4];
      kuhDuFault('mc');
      // ── ④ 압축기 실속 · 소음 ──
      ra = 500; tq = 60;
      const base = engParams().e1.tgt;
      kuhStall(1, 'MILD'); const P1 = engParams(); step(0.2);
      o.stallTgt = P1.e1.tgt - base;
      tq = 45; engParams(); step(0.2); o.mild = kuhCs[1].on;
      tq = 60; kuhStall(1, 'PERSIST'); engParams(); step(0.2); tq = 45; engParams(); step(0.2); o.persistKeep = kuhCs[1].on;
      ovhdSet('pcd1', 'IDLE'); step(0.2); o.persistIdle = [kuhCs[1].on, kuhCs[1].idle, kuhFix.log.find(w => w.key === 'cs1').done !== null];
      ovhdSet('pcd1', 'FLY'); step(0.2); o.persistFly = kuhCs[1].on;
      kuhStall(2, 'RECUR'); ovhdSet('pcd2', 'IDLE'); step(0.2); ovhdSet('pcd2', 'FLY'); step(0.2);
      o.recur = [kuhCs[2].on, kuhCs[2].again];
      ovhdSet('pcd2', 'OFF'); step(0.2); o.recurOff = [kuhCs[2].on, kuhFix.log.find(w => w.key === 'cs2').done !== null];
      ovhdSet('pcd2', 'FLY');
      kuhNoiseSet(1, true); o.noise = kuhSys5Count(); kuhNoiseSet(1, false);
      // ── ⑤ 진동 ──
      const amp0 = iceVibAmp();
      kuhVibSet('mr', 3);
      o.vib = [Math.round((iceVibAmp() - amp0) * 100), appHookPipe('pipVib', ['0.10', '0.10'], 'RTB NORMAL')[0], appHookPipe('pipVib', ['0.10'], 'SHAFT SURVEY')[0]];
      o.pipExc = appHookPipe('pipExc', [], engParams(), false).some(x => /LEVEL 3/.test(x[0]) && x[1]);
      kuhVibSet('mr', 1); o.vib1 = appHookPipe('pipVib', ['0.10'], 'RTB HOVER')[0];
      kuhVibSet('mr', 0); kuhVibSet('ctl', 'FEED'); o.ctl = iceVibAmp() > amp0; kuhVibSet('ctl', '');
      // ── ⑥ 윈드실드 · 낙뢰 ──
      kuhWsSet('L', true); S.pit = -8;
      const lw = appHookPipe('kuhLimChecks', [], true, 90);
      o.ws = [lw.find(x => x[0] === 'WSV')?.[4]?.id, lw.find(x => x[0] === 'WSP')?.[4]?.id];
      S.pit = 2; kuhWsSet('L', false);
      kuhLightning('fadec1');
      o.ltg = [kuhCasFlt.has('1 FADEC'), kuhLtg.insp, kuhLtg.tmp.length];
      step(30, 1); o.ltgEnd = [kuhCasFlt.has('1 FADEC'), kuhLtg.tmp.length];
      kuhLightning('adc1'); o.ltgAdc = kuhAd.adc[1]; step(30, 1); o.ltgAdcEnd = kuhAd.adc[1];
      // ── ⑦ 냉방 ──
      window.elecState = () => ({ ac: true }); window.kuhEquipOn = () => true; window.oatNowC = () => 30;
      ovhdSet('ecsMode', 'A/C HI'); kuhAc.evap = 20; step(0.4);
      o.ac = [kuhAc.comp, appHookPipe('tqShown', 50)];
      kuhAc.evap = 3.9; step(0.2); o.acEvap = [kuhAc.comp, kuhAc.prot];
      kuhAc.evap = 7; step(0.2); o.acEvap7 = kuhAc.comp;
      kuhAc.evap = 8.1; step(0.2); o.acEvap8 = kuhAc.comp;
      kuhAcFault('LEAK'); kuhAc.ref = 2.05; step(2, 0.5);
      o.leak = [kuhAc.comp, kuhAc.lamp, kuhAc.prot, appHookPipe('tqShown', 50)];
      ovhdSet('ecsMode', 'VENT'); step(0.2); o.leakFix = kuhFix.log.find(w => w.key === 'ac').done !== null;
      kuhAcFault(''); ovhdSet('ecsMode', 'OFF'); step(0.2); o.acOff = kuhAc.comp;
      // ── ⑦ 창 · ⑧ CAS 94 ──
      kuhSys5Open('cas');
      const w = document.getElementById('kuhsys5-wrap');
      o.win = [w.style.display === 'flex', w.querySelectorAll('tbody tr, table tr').length];
      o.casN = KUH_CAS.length;
      o.tabs = ['ad', 'du', 'eng', 'vib', 'ws', 'ac', 'cas'].map(k => { w.querySelector(`[data-k8="tab:${k}"]`).click(); return w.querySelectorAll('[data-k8]').length > 8; }).every(Boolean);
      w.querySelector('[data-k8="x"]').click(); o.closed = w.style.display !== 'flex';
      o.scn = SCN_EMG.some(x => x[1] === 'kuhSys5Open');
    } finally {
      uiToast = _ut; kuhSys5Clear(); ovBack();
      window.radarAltFt = fn0.ra; window.tqShown = fn0.tq; window.elecState = fn0.el; window.kuhEquipOn = fn0.eq; window.oatNowC = fn0.oat;
      S.spd = keep.spd; S.alt = keep.alt; S.pit = keep.pit; S.bnk = keep.bnk; S.hdg = keep.hdg; S.running = keep.run; mfdSys.seat = keep.seat; _pfdRevSide = keep.rev;
      if (so) toggleSimMode(true);
    }
    return o;
  });
  t.ok(r.kuh, '흰수리(aw189) 갈래');
  t.eq(r.lim.join(','), '60,100,40,6,5,5,6,130,30,75,-5,4,8,2,2.5,0.5,5', '한계 DB — 표 11 · 7.5 · 3.12.8 · 5.27 값');
  t.eq(r.misAlt.join(','), '60,100', '비교 고도 문턱 — 8,000 ft 이하 60 ft · 높은 고도 100 ft');
  // ① ②
  t.ok(r.devView[0] > 6 && r.devView[1] >= 60 && r.devView[2] === 0, `ADC1 어긋남 — 부조종사석(L · ADC1) PFD 만 IAS +${r.devView[0]} · ALT +${r.devView[1]} · 기장석은 그대로`);
  t.eq(r.devCmp.join(','), 'Y,Y,', 'ADC 어긋남 — IAS · ALT 황색 상자(HDG 는 없음)');
  t.ok(r.instFailAny, '어긋남도 계기 고장(instFailAny)으로 센다');
  t.eq(r.devSlow, '', '40 kt 아래 — IAS 는 견주지 않는다');
  t.eq(r.failCmp.join(','), 'W,W', 'ADC1 고장 — 견줄 수 없음 → 흰색 상자');
  t.eq(r.failSide.join(','), 'true,false', 'ADC1 고장 — 부조종사석 PFD 만 적색 X');
  t.eq(r.watch1, null, '조치 확인 — 아직 기다림');
  t.eq(r.sel2.join(','), '2,false,,true', 'ADC 노브 2 — 두 PFD 가 ADC2(BOTH ON ADC2) · 적색 X 없음 · 상자 없음 · 조치 확인');
  t.eq(r.lost.join(','), 'true,true,true,true', 'ADC 1 · 2 고장(BACKUP 아님) — IAS 주의 · AFCS 대기 자료 없음 · ALT 거절');
  t.eq(r.bu.join(','), 'false,false,false,true', 'ADC BACKUP — 적색 X · IAS 주의 없어짐 · 130 KIAS 넘으면 한계 칸');
  t.eq(r.ahrsDev.join(','), 'Y,Y,Y', 'AHRS2 어긋남 — HDG · PIT · ROL 황색 상자');
  t.ok(r.ahrsView[0] > 5 && r.ahrsView[1] > 6, `AHRS2 어긋남 — 기장석(R) 자세 +${r.ahrsView.join(' · ')}°`);
  t.eq(r.ahrsSel1.join(','), ',1', 'AHRS 노브 1 — 두 PFD 가 AHRS1 · 비교 상자 없음');
  // ③
  t.ok(r.mfd3[0] === '134' && !r.mfd3[1] && r.mfd3[2] && r.mfd3[3] === 'MFD3 FAIL' && r.mfd3[4] === '', `MFD 3개(기장석) — 내 PFD(MFD2)만 남음 (${r.mfd3.join(' · ')})`);
  t.eq(r.cbOut.join(','), 'true,true', '회로차단기 Out — MFD · CDU 모두 꺼짐');
  t.ok(r.cbBad, '회로차단기 In — 회복 안 되게 고르면 그대로');
  t.eq(r.cbGood.join(','), 'false,false', '회로차단기 Out → In — 살아남');
  t.eq([r.cdu2, r.cdu2Back].join(','), 'true,false', 'CDU 2개 고장 → 회로차단기로 회복');
  t.eq(r.mc.slice(0, 4).join(','), '1 ENGINE FIRE,true,true,W', 'MC 1·2 — CAS 는 화재만 · AFCS 상위모드 없음 · AHRS 견줄 수 없음');
  t.ok(r.mc[4], 'MC 1·2 — 자세 · HSI 기수 적색 X');
  t.eq(r.mcDraw, '', 'MC 1·2 — PFD 적색 X 그리기 오류 없음');
  t.ok(r.mcLim, 'MC 1·2 — 130 KIAS · 30° 한계 칸(120 KIAS 는 안쪽)');
  // ④
  t.ok(r.stallTgt >= 60, `압축기 실속 — TGT +${r.stallTgt}°C`);
  t.eq(r.mild, '', '가벼운 실속 — 컬렉티브 감소로 사라짐');
  t.eq(r.persistKeep, 'PERSIST', '지속 실속 — 컬렉티브 감소로는 남음');
  t.eq(r.persistIdle.join(','), 'PERSIST,true,true', '지속 실속 — PCD IDLE · 조치 확인');
  t.eq(r.persistFly, '', '사라진 뒤 PCD FLY — 풀림');
  t.eq(r.recur.join(','), 'RECUR,true', '재발 실속 — IDLE → FLY 로 돌리면 다시');
  t.eq(r.recurOff.join(','), ',true', '재발 — PCD OFF(EMER ENG SHUTDOWN) · 조치 확인');
  t.eq(r.noise, 1, '비정상 엔진 소음 — 고장 하나로 센다');
  // ⑤
  t.ok(r.vib[0] >= 20 && r.vib[1] === '0.45' && r.vib[2] === '0.10', `메인로터 진동 L3 — 흔들림 +${r.vib[0]} · RTB 1/R ${r.vib[1]} ips(SHAFT 는 그대로)`);
  t.ok(r.pipExc, 'PIP EXCEEDANCE — 수준 3');
  t.eq(r.vib1, '0.25', 'L1 — RTB 0.25 ips(0.2~0.3)');
  t.ok(r.ctl, '조종계통 되먹임 — 떨림');
  // ⑥
  t.eq(r.ws.join(','), 'vWshield,wsPitch', '윈드실드 파손 — 90 KIAS · 피치 −8° 한계 칸');
  t.eq(r.ltg.join(','), 'true,true,1', '낙뢰(FADEC) — 1 FADEC 주의 · 착륙 뒤 점검 필요');
  t.eq(r.ltgEnd.join(','), 'false,0', '낙뢰 일시 고장 — 지나면 풀림');
  t.eq([r.ltgAdc, r.ltgAdcEnd].join(','), 'FAIL,', '낙뢰(ADC1) — 신호 없음 → 풀림');
  // ⑦
  t.eq(r.ac.join(','), 'true,50.5', '냉방 A/C HI — 압축기 작동 · 표시 토크 +0.5%');
  t.eq(r.acEvap.join(','), 'false,EVAP', '증발기 4°C 아래 — 압축기 정지');
  t.eq([r.acEvap7, r.acEvap8].join(','), 'false,true', '증발기 7°C 는 아직 · 8°C 넘으면 다시');
  t.eq(r.leak.join(','), 'false,true,REF,50', '냉매 2.0 bar 이하 — 압축기 정지 · 주의등 · 토크 그대로');
  t.ok(r.leakFix, '주의등 — ECS VENT 로 조치 확인');
  t.eq(r.acOff, false, 'ECS OFF — 압축기 멈춤');
  // ⑧
  t.ok(r.win[0] && r.win[1] >= r.casN + 1, `🛠 계통 5 창 CAS 탭 — ${r.win[1]}줄(CAS ${r.casN} + 머리)`);
  t.ok(r.tabs, '탭 일곱 모두 그린다');
  t.ok(r.closed, '✕ 로 닫힌다');
  t.ok(r.scn, '🎬 시나리오 🚨 비상절차 줄');
}
