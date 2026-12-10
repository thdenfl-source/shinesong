'use strict';
// ══════════════════════════════════════════════════════
// 36e-kuhflm.js — 흰수리(KUH-1CG) 비행교범 도표 셈(사용자가 올린 교범 도표 정리 자료 — FLM 4.6 · 6.5 · 1.2 · 5.24)
//   ① W/B CALC — 종(STA in) · 횡(BL in) 무게중심 · 한계 도표 · PERF 총중량에 넣기(CDU PERF 'W/B' 탭)
//   ② EAFT(E-AUX 외부 보조연료탱크) — 장착은 CDU Fuel Configuration 의 E-AUX(18-system.js fuelCfg.eaux) 하나:
//        하드웨어 806 lb · 연료(최대 1,158 lb · 팔 252.0 in) · VNE 130 KIAS(14c-simrotor.js simVneLim) · 착빙 조건 비행 금지 알림
//   ③ 7-18 속도 수정 — 교범 관례 'CAS = IAS + 수정'. SIM 의 속도(CAS)에서 수정을 빼 PFD 속도계에 보인다(03b drawSpeedTape)
//        상승(<1,700 · >1,700fpm) · 강하 · 급강하 · 자동회전(레버를 내려 토크가 거의 없을 때) — 승강률로 이어 붙인다
//   ④ ATF/ETF 토크 계수 — 엔진 노후로 가용 토크가 줄어든 비(TR). PERF MTA · SIM 가용 토크(01-state.js mtaNow)에 곱한다
//   ⑤ 블레이드 실속 시작 속도 — 경사 · 총중량 · 밀도고도로 줄어든다(PERF Cruise · MFD) · SIM 은 경사 10° 넘어 후퇴익 실속에 이어진다
//   숫자는 올린 자료의 근사식 그대로(교범 그림 한 예제에 맞춘 것 — ATF 곡선 · 실속식 · 기본중량 팔은 '예시'). 실제 운용은 교범 · 그 기체 W&B 로
// ══════════════════════════════════════════════════════
const KUH_WB = {
  minGw: 12240, maxInt: 19200, maxExt: 19700,
  fwd: [[12240, 189.0], [14881, 177.2]], aft: [[12240, 189.0], [13263, 195.3]],   // 종 한계(무게 → STA in) — 끝 밖은 끝 값
  latL: -3.15, latCau: 3.15, latR: 3.54,                                          // 횡 한계(BL in) — 오른쪽 +3.15 넘으면 주의(호이스트 경계)
  arm: { pilot: [76.9, 20.3], copilot: [76.9, -19.5], crewHoist: [160.0, 41.3],
         r2: [144.8, -18.0], r3: [197.4, 0], r4: [242.4, 0], r5: [271.5, 0], cD: [144.8, 0], cE: [197.4, 0], cF: [255.0, 0], hoist: [183.9, 45.0],
         fFwd: [133.6, 0], fMain: [180.1, 0], fAft: [220.4, 0], fF5: [241.2, 0], eaft: [252.0, 0] },
  // 칸(키 · 이름 · 한 번 누름) — 기본중량 · 팔은 그 기체 W&B 표 값으로 고쳐 쓴다
  rows: [['basic', 'BASIC', 10], ['basicArm', 'B.ARM', 0.1], ['pilot', 'PILOT', 10], ['copilot', 'COPLT', 10], ['crewHoist', 'CREW', 10],
         ['r2', 'ROW 2', 50], ['r3', 'ROW 3', 50], ['r4', 'ROW 4', 50], ['r5', 'ROW 5', 50],
         ['cD', 'CRG D', 50], ['cE', 'CRG E', 50], ['cF', 'CRG F', 50], ['hoist', 'HST LD', 50]],   // CRG — 화물 칸 D · E · F · HST — 호이스트
};
const KUH_WB_DEF = { basic: 12068, basicArm: 186.5, basicLat: 0, pilot: 200, copilot: 200, crewHoist: 0, r2: 0, r3: 200, r4: 200, r5: 0, cD: 0, cE: 0, cF: 0, hoist: 0, ext: false };
const kuhWb = Object.assign({}, KUH_WB_DEF);
const kuhFlm = { atf: 1.0, ias: true };   // ATF/ETF 토크 계수 · 7-18 속도 수정(PFD)
try { const v = lsJson('kuhWb', null); if (v && typeof v === 'object') Object.assign(kuhWb, v); } catch (e) { _swallow(e); }
try { const v = lsJson('kuhFlm', null); if (v && typeof v === 'object') Object.assign(kuhFlm, v); } catch (e) { _swallow(e); }

// E-AUX(EAFT)를 달았나 — 흰수리만(다른 기종은 이 탱크가 없다)
function kuhEaftOn() { return !!KUH_HUMS && !!fuelCfg.eaux; }

// ── ① W/B ──
function kuhCgLim(gw) { return { fwd: tblLerp(KUH_WB.fwd, gw), aft: tblLerp(KUH_WB.aft, gw) }; }
// 지금 연료(탱크마다 — 18-system.js fuel)로 총중량 · 종횡 무게중심 · ZFW · 한계
function kuhWbCalc(o = kuhWb) {
  const A = KUH_WB.arm, eaft = kuhEaftOn(), F = fuel;
  const it = [[o.basic, o.basicArm, o.basicLat || 0]];
  ['pilot', 'copilot', 'crewHoist', 'r2', 'r3', 'r4', 'r5', 'cD', 'cE', 'cF', 'hoist'].forEach(k => it.push([+o[k] || 0, A[k][0], A[k][1]]));
  if (eaft) it.push([TUNE.kuhFlm.eaft.hw, A.eaft[0], A.eaft[1]]);
  const sum = L => L.reduce((s, [w, x, y]) => ({ w: s.w + w, x: s.x + w * x, y: s.y + w * y }), { w: 0, x: 0, y: 0 });
  const z = sum(it);
  const fu = [[F.fwd, A.fFwd[0], 0], [F.ft1 + F.ft2, A.fMain[0], 0], [F.aft, A.fAft[0], 0], [F.f5, A.fF5[0], 0]];
  if (eaft) fu.push([F.auxL + F.auxR, A.eaft[0], 0]);
  const t = sum(it.concat(fu)), gw = t.w, lim = kuhCgLim(gw);
  const long = t.x / Math.max(1, gw), lat = t.y / Math.max(1, gw);
  const maxGw = (o.ext || o.hoist > 0) ? KUH_WB.maxExt : KUH_WB.maxInt;
  const wtOk = gw >= KUH_WB.minGw && gw <= maxGw, longOk = long >= lim.fwd - 1e-6 && long <= lim.aft + 1e-6;
  const latSt = lat < KUH_WB.latL || lat > KUH_WB.latR ? 'EXCEED' : lat > KUH_WB.latCau ? 'CAUTION' : 'SAFE';
  return { gw, long, lat, zfw: z.w, zfwLong: z.x / Math.max(1, z.w), zfwLat: z.y / Math.max(1, z.w), fuel: gw - z.w,
           fwd: lim.fwd, aft: lim.aft, maxGw, wtOk, longOk, latSt, ok: wtOk && longOk && latSt !== 'EXCEED', eaft };
}
function _kuhFlmSave() { lsSetJson('kuhWb', kuhWb); lsSetJson('kuhFlm', kuhFlm); }
function _kuhFlmRedraw() { try { cduRerender(); } catch (e) { _swallow(e); } try { sysDraw(); } catch (e) { _swallow(e); } }
function kuhWbSet(k, d) {
  if (!(k in KUH_WB_DEF) || k === 'ext') return;
  const lim = k === 'basic' ? [9000, 15000] : k === 'basicArm' ? [175, 200] : k === 'hoist' ? [0, 600] : [0, 2000];
  kuhWb[k] = clamp(Math.round(((+kuhWb[k] || 0) + Number(d || 0)) * 10) / 10, lim[0], lim[1]);
  _kuhFlmSave(); _kuhFlmRedraw();
}
function kuhWbExt() { kuhWb.ext = !kuhWb.ext; _kuhFlmSave(); _kuhFlmRedraw(); }
function kuhWbReset() { Object.assign(kuhWb, KUH_WB_DEF); _kuhFlmSave(); _kuhFlmRedraw(); }
// W/B 총중량을 PERF 무게(이륙중량)로 — 그 뒤 탄 연료만큼 줄어든다(18-system.js kuhFuelBurnLb 가 새 기준을 잡는다)
function kuhWbApply() {
  CDU_PERF.perfData.weight = String(Math.round(kuhWbCalc().gw));
  _kuhFlmRedraw();
}
// 종 한계 도표(SVG) — 가로 STA 174~198 in · 세로 12,000~20,000 lb · ZFW → 지금(연료 몫) 선
function _kuhCgSvg(R) {
  const W = 360, H = 150, X = v => 30 + (v - 174) / 24 * (W - 38), Y = v => H - 16 - (v - 12000) / 8000 * (H - 26);
  const env = [[189.0, 12240], [177.2, 14881], [177.2, 19200], [195.3, 19200], [195.3, 13263]].map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ');
  const c = R.ok ? (R.latSt === 'CAUTION' ? '#ffb000' : '#3ad13a') : '#ff3030';
  let s = `<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:auto;background:#05090c;border:1px solid #1d252c;border-radius:3px">`;
  [176, 180, 184, 188, 192, 196].forEach(v => { s += `<line x1="${X(v)}" y1="${Y(12000)}" x2="${X(v)}" y2="${Y(20000)}" stroke="#14202a"/><text x="${X(v)}" y="${H - 5}" fill="#678" font-size="8" text-anchor="middle">${v}</text>`; });
  [13000, 15000, 17000, 19000].forEach(v => { s += `<line x1="${X(174)}" y1="${Y(v)}" x2="${X(198)}" y2="${Y(v)}" stroke="#14202a"/><text x="${X(174) - 2}" y="${Y(v) + 3}" fill="#678" font-size="8" text-anchor="end">${v / 1000}k</text>`; });
  s += `<polygon points="${env}" fill="rgba(47,224,224,0.08)" stroke="#2fe0e0" stroke-width="1.5"/>`;
  s += `<line x1="${X(177.2)}" y1="${Y(19700)}" x2="${X(195.3)}" y2="${Y(19700)}" stroke="#2fe0e0" stroke-dasharray="4,3"/><text x="${X(177.2) + 2}" y="${Y(19700) - 2}" fill="#2fe0e0" font-size="8">EXT 19,700</text>`;
  s += `<line x1="${X(R.zfwLong)}" y1="${Y(R.zfw)}" x2="${X(R.long)}" y2="${Y(R.gw)}" stroke="#9ab" stroke-dasharray="2,2"/>`;
  s += `<circle cx="${X(R.zfwLong)}" cy="${Y(R.zfw)}" r="3" fill="none" stroke="#9ab"/><circle id="kuhwb-pt" cx="${X(clamp(R.long, 174, 198))}" cy="${Y(clamp(R.gw, 12000, 20000))}" r="4.5" fill="${c}"/>`;
  return s + `<text x="${W - 4}" y="11" fill="#9ab" font-size="9" text-anchor="end">LONG CG (STA in) · ○ ZFW · ● GW</text></svg>`;
}
// 횡 무게중심 막대 — −4 ~ +4 in · 녹(−3.15 ~ +3.15) · 황(~ +3.54) · 적(밖)
function _kuhLatSvg(R) {
  const W = 360, X = v => 10 + (v + 4) / 8 * (W - 20), c = R.latSt === 'EXCEED' ? '#ff3030' : R.latSt === 'CAUTION' ? '#ffb000' : '#3ad13a';
  return `<svg viewBox="0 0 ${W} 34" style="display:block;width:100%;height:auto;margin-top:3px"><rect x="${X(-4)}" y="10" width="${X(4) - X(-4)}" height="10" fill="rgba(255,48,48,0.35)"/>` +
    `<rect x="${X(KUH_WB.latL)}" y="10" width="${X(KUH_WB.latCau) - X(KUH_WB.latL)}" height="10" fill="rgba(58,209,58,0.35)"/><rect x="${X(KUH_WB.latCau)}" y="10" width="${X(KUH_WB.latR) - X(KUH_WB.latCau)}" height="10" fill="rgba(255,176,0,0.45)"/>` +
    [-3.15, 0, 3.15, 3.54].map((v, i) => `<text x="${X(v) + (i === 2 ? -6 : i === 3 ? 6 : 0)}" y="31" fill="#678" font-size="8" text-anchor="middle">${v > 0 ? '+' : ''}${v}</text>`).join('') +
    `<polygon points="${X(clamp(R.lat, -4, 4)) - 5},1 ${X(clamp(R.lat, -4, 4)) + 5},1 ${X(clamp(R.lat, -4, 4))},10" fill="${c}"/><text x="4" y="8" fill="#9ab" font-size="8">LAT CG (BL in · + 오른쪽)</text></svg>`;
}
// CDU PERF 'W/B' 탭(09h-cdu-home-perf.js renderPerfScreen)
function kuhWbTab() {
  const R = kuhWbCalc(), P = CDU_PERF.perfGwNow(), n = v => Math.round(v).toLocaleString();
  const bs = 'flex:0 0 16px;height:17px;line-height:16px;text-align:center;background:#1a2530;border:1px solid #3a4a56;border-radius:3px;color:#fff;cursor:pointer;font-size:11px;user-select:none';
  const step = ([k, lbl, d]) => `<div style="display:flex;align-items:center;gap:2px;font-size:9px;padding:1px 0;white-space:nowrap"><span style="flex:1;min-width:0;color:#9ab;overflow:hidden">${lbl}</span>` +
    `<div data-act="kuhWbSet" data-arg='["${k}",${-d}]' style="${bs}">−</div>` +
    `<b style="flex:0 0 33px;text-align:center;color:#fff;font-size:10px">${k === 'basicArm' ? (+kuhWb[k]).toFixed(1) : n(kuhWb[k])}</b>` +
    `<div data-act="kuhWbSet" data-arg='["${k}",${d}]' style="${bs}">+</div></div>`;
  const third = Math.ceil(KUH_WB.rows.length / 3), col = a => `<div style="flex:1;min-width:0">${a.map(step).join('')}</div>`;
  const gc = R.wtOk ? '#fff' : '#ff3030', lc = R.longOk ? '#3ad13a' : '#ff3030', tc = R.latSt === 'EXCEED' ? '#ff3030' : R.latSt === 'CAUTION' ? '#ffb000' : '#3ad13a';
  return `<div style="flex-shrink:0"><div style="display:flex;gap:5px">${[0, 1, 2].map(i => col(KUH_WB.rows.slice(i * third, (i + 1) * third))).join('')}</div>` +
    `<div style="font-size:9px;color:#9ab;margin:3px 0 1px;white-space:nowrap;overflow:hidden">FUEL ${n(R.fuel)} lb(연료 화면 탱크 그대로${R.eaft ? ' · EAFT 포함' : ''})${R.eaft ? ` · EAFT HW ${TUNE.kuhFlm.eaft.hw}` : ''}</div>` +
    `<div style="display:flex;justify-content:space-between;gap:4px;font-size:10px;padding:2px 0;white-space:nowrap"><span>GWT <b id="kuhwb-gw" style="color:${gc}">${n(R.gw)}</b>/${n(R.maxGw)}</span>` +
    `<span>LONG <b style="color:${lc}">${R.long.toFixed(1)}</b> (${R.fwd.toFixed(1)}~${R.aft.toFixed(1)})</span><span>LAT <b style="color:${tc}">${R.lat >= 0 ? '+' : ''}${R.lat.toFixed(2)}</b> ${R.latSt}</span></div>` +
    _kuhCgSvg(R) + _kuhLatSvg(R) +
    `<div style="display:flex;gap:5px;margin-top:4px"><div class="item-btn ${kuhWb.ext ? 'on' : ''}" data-act="kuhWbExt" style="flex:1;height:26px;font-size:9px">EXT LOAD 19,700<div class="status-line"></div></div>` +
    `<div class="item-btn" data-act="kuhWbApply" style="flex:1.4;height:26px;font-size:9px">PERF GW ← ${n(R.gw)}<br><span style="color:#9ab">(지금 ${n(P)})</span></div>` +
    `<div class="item-btn" data-act="kuhWbReset" style="flex:0.7;height:26px;font-size:9px">RESET</div></div></div>`;
}

// ── ② EAFT — 착빙 조건이면 한 번 알린다(풀리면 다시) ──
let _kuhEaftIceWarned = false;
function _kuhEaftIceTick() {
  const ice = kuhEaftOn() && !_simOnGnd && envIce.cond;
  if (ice && !_kuhEaftIceWarned) uiToast('EAFT ICING FLIGHT PROHIBITED — E-AUX 장착 시 착빙 조건 비행 금지(교범 운용 제한)', 'warn', 6000);
  _kuhEaftIceWarned = ice;
}
if (KUH_HUMS) frameOn('kuhEaftIce', _kuhEaftIceTick, 0.5);

// ── ③ 7-18 속도 수정(CAS − IAS, kt) — 그 계기 속도에서 ──
const KUH_IAS_CORR = {
  lo:   [[50, 3.5], [60, 2.0], [70, 1.4], [80, 1.0], [100, 0.5], [120, 0.2]],
  hi:   [[50, 15], [60, 9.5], [70, 6.0], [80, 3.5], [90, 2.0], [100, 1.2], [120, 0.5]],
  dn:   [[50, -3.8], [60, -2.8], [70, -2.0], [80, -1.4], [100, -0.6], [120, -0.3], [140, -0.5], [150, -0.8], [160, -1.2]],   // 강하 → 급강하(140kt 위)
  auto: [[55, -27], [60, -19], [70, -10.5], [80, -6.0], [90, -4.0], [100, -3.0], [120, -2.8]],
};
function kuhIasCorr(I, vs, tq) {
  if (!(I > 20)) return 0;
  const T = KUH_IAS_CORR, fade = clamp((I - 20) / 30, 0, 1);   // 50kt 아래는 도표 밖 — 20kt 까지 0 으로 줄인다
  let c;
  if (vs >= 0) { const k = clamp(vs / 1000, 0, 1), h = clamp((vs - 1700) / 500, 0, 1); c = k * ((1 - h) * tblLerp(T.lo, I) + h * tblLerp(T.hi, I)); }
  else { const d = clamp(-vs / 1000, 0, 1), a = clamp((15 - tq) / 10, 0, 1) * clamp((-vs - 1000) / 800, 0, 1); c = (1 - a) * d * tblLerp(T.dn, I) + a * tblLerp(T.auto, I); }
  return c * fade;
}
// SIM 속도(CAS) → 속도계가 읽는 값(IAS = CAS − 수정) — 흰수리 · SIM · 켜 두었을 때만
function kuhIasShown(V) {
  if (!KUH_HUMS || !kuhFlm.ias || !simModeOn) return V;
  let I = V;
  for (let i = 0; i < 3; i++) I = V - kuhIasCorr(I, S.vs, S.tq);
  return Math.max(0, I);
}

// ── ④ ATF/ETF 토크 계수 → 가용 토크 비(TR) — 35°C 위는 계수 그대로 · 더 차가우면 손실이 덜 나타난다(−5°C 아래는 같다) ──
function kuhTqRatio(oat, f = kuhFlm.atf) {
  f = clamp(f, 0.80, 1.01);
  if (f >= 1) return Math.min(1.01, f);
  if (oat >= 35) return f;
  const t0 = Math.max(-5, oat), loss = 1 - f;
  const tr = t0 >= 10 ? f + loss * 0.45 * Math.pow((35 - t0) / 25, 1.7) : f + loss * (0.45 + 0.15 * (10 - t0) / 15);
  return Math.min(1.01, tr);
}
function kuhTqRatioNow() { return KUH_HUMS ? kuhTqRatio(oatNowC()) : 1; }
function kuhAtfStep(d) { kuhFlm.atf = clamp(Math.round((kuhFlm.atf + Number(d || 0)) * 100) / 100, 0.80, 1.01); _kuhFlmSave(); _kuhFlmRedraw(); }
function kuhIasToggle() { kuhFlm.ias = !kuhFlm.ias; _kuhFlmSave(); _kuhFlmRedraw(); }

// ── ⑤ 블레이드 실속 시작 속도(KIAS) — 152 − (경사/60) × (35 + 무게 + 밀도고도 몫) · 60 ~ VNE ──
function kuhStallIas(bank, gw, da, vne) {
  const b = Math.min(60, Math.abs(bank || 0));
  const red = b / 60 * (35 + (gw - 13000) / 1000 * 3 + Math.max(0, da) / 1000 * 1.5);
  return Math.max(60, Math.min(vne, 152 - red));
}

try {
  cduRegister({ kuhWbSet, kuhWbExt, kuhWbReset, kuhWbApply, kuhAtfStep, kuhIasToggle });
} catch (e) { _swallow(e); }
