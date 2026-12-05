'use strict';
// ══════════════════════════════════════════════════════
// 37c-msn-light.js — 37-mission.js 둘째 조각(2026-12 큰 파일 나누기 22): ③ 탐조등 HSL-1600 · 메뉴 · 화면(표시기 · 전원 · VCCP)
//   37-mission.js 바로 뒤에 읽는다(클래식 스크립트 — 전역을 함께 쓴다 · 앞 조각이 읽히는 동안 이 조각의 이름을 부르지 않는다)
// ══════════════════════════════════════════════════════
// ══ ③ 탐조등 HSL-1600 · 수동제어장치(HCU) — FLM 5.22 · SDS 33-41-06 ══
//   중앙동체 왼쪽 바깥 · 1,600W(5,000 lx) · 가시광(VIS) · 적외선(IR) 한 램프 · 빔폭 4°(Spot) ~ 13°(Flood)
//   구동: 고각 −20° ~ −90°(아래) · 방위 −150°(왼쪽) ~ +30°(오른쪽) · 전원 SEARCH LT PWR(28V DC · 65A · 승객실 항전장비실)
//   LAMP ON → 5초 안에 켜진다 · 끄면 냉각팬 7분(그동안 전원을 끊지 않는다) · INIT/STOW(STOW 25초 · 램프 끄고 연동 풀고 −90°)
//   MAN/AUTO — AUTO 는 EO/IR 터릿 연동(SLASS) · 경고: 10ft(3.04m) 안의 물체를 비추면 100~300℃ — 사람 · 가연물 금지
//   주의: NVG 를 쓴 조종사의 허락 없이 가시광으로 켜지 않는다 · 조종석 컬렉티브 SRCH LT(35-kuhgrip.js kgLt)와는 다른 등이다
const HSL_LDG_K = 2, HSL_LDG_REACH = 10;   // 외장형 탐조등 — 착륙등의 2배 밝기 · 10배 거리
const HSL = { azMin: -150, azMax: 30, elMin: -90, elMax: -20, azRate: 25, elRate: 20, fMin: 4, fMax: 13, ignS: 5, stowS: 25, initS: 8, coolS: 420, reach: 1500, hazM: 3.04 };
const hsl = { pwr: true, lamp: false, lit: false, ign: 0, ir: false, az: 0, el: -90, focus: 8, stowed: true, mv: null, cool: 0, fault: false, haz: false, _hazT: 0 };
const srch = { mode: 'MAN', lim: false };            // MAN · EO(EO/IR 연동 — AUTO) · RDR(레이더 지정 표적)
function hslLampSet(on) {
  if (on) {
    if (!hsl.pwr) { _mToast('SEARCH LT PWR 꺼짐'); return false; }
    if (hsl.stowed || hsl.mv) { _mToast(hsl.mv ? `탐조등 ${hsl.mv.to} 중 — 기다리십시오` : '탐조등 STOW — INIT 으로 먼저 푸십시오'); return false; }
    if (!hsl.ir && typeof env !== 'undefined' && env.nvg) _mToast('⚠ 주의 — NVG 를 쓴 조종사의 허락 없이 가시광(VIS)으로 켜지 마십시오');
    if (!hsl.lamp) { hsl.lamp = true; hsl.ign = HSL.ignS; _mNote(`탐조등 LAMP ON(${hsl.ir ? 'IR' : 'VIS'})`); }
  } else if (hsl.lamp) { hsl.lamp = false; hsl.lit = false; hsl.ign = 0; hsl.cool = HSL.coolS; _mNote('탐조등 LAMP OFF — 냉각팬 7분'); }
  return true;
}
function hslPwrSet(on) {
  if (!on && hsl.pwr && (hsl.lamp || hsl.cool > 0)) { hsl.fault = true; _mToast('⚠ 냉각팬이 도는 중 전원을 끊었습니다 — 램프 소등 뒤 7분 기다려야 합니다(FAULT)'); }
  hsl.pwr = !!on;
  if (!hsl.pwr) { hsl.lamp = false; hsl.lit = false; hsl.ign = 0; hsl.cool = 0; srch.mode = 'MAN'; }
}
function hslStow() { hsl.autoLamp = false; hslLampSet(false); srch.mode = 'MAN'; if (!hsl.pwr) return; hsl.mv = { to: 'STOW', t: HSL.stowS, az0: hsl.az, el0: hsl.el, T: HSL.stowS }; _mNote('탐조등 STOW(25초)'); }
function hslInit() { if (!hsl.pwr) { _mToast('SEARCH LT PWR 꺼짐'); return; } hsl.mv = { to: 'INIT', t: HSL.initS, az0: hsl.az, el0: hsl.el, T: HSL.initS }; hsl.fault = false; _mNote('탐조등 INIT'); }
// ── 조종석 컬렉티브 SRCH LT · SRCH CTR(35-kuhgrip.js) · 배정한 조이스틱 단추 — 같은 외장형 탐조등을 다룬다 ──
//   SRCH LT: 꺼져 있으면 — 접혀(STOW) 있으면 INIT(8초) 뒤 저절로 켠다 · 켜져 있으면 끈다(냉각팬 7분)
//   SRCH CTR ◀▶▲▼: 수동(MAN)으로 돌린다(EO/IR · 레이더 연동은 풀린다) — 방위 −150~+30° · 고각 −90~−20°
function hslLink() { return EO_ON; }
function hslGripLamp() {
  if (hsl.lamp || hsl.autoLamp) { hsl.autoLamp = false; hslLampSet(false); return false; }
  if (!hsl.pwr) hslPwrSet(true);
  if (hsl.stowed || (hsl.mv && hsl.mv.to === 'STOW')) { hsl.autoLamp = true; hslInit(); _mToast('탐조등 INIT — 8초 뒤 켜집니다'); return true; }
  if (hsl.mv) { hsl.autoLamp = true; return true; }
  return hslLampSet(true);
}
function hslGripMove(dir, dt) { srchMan(dir, dt); }
function hslGripState() { return { on: !!(hsl.lamp || hsl.autoLamp), lit: hsl.lit, az: hsl.az, el: -hsl.el, mode: srch.mode }; }
function srchMode(m) { srch.mode = m; _mNote(`탐조등 ${m === 'EO' ? 'AUTO — EO/IR 연동(SLASS)' : m === 'RDR' ? '레이더 표적 연동' : 'MAN'}`); }
function hslStep(dt) {
  if (hsl.mv) {   // INIT(0° · −45°) · STOW(0° · −90°) — 걸린 시간만큼 고르게 옮긴다
    const M = hsl.mv; M.t -= dt; const f = Math.max(0, Math.min(1, 1 - M.t / M.T)), el1 = M.to === 'STOW' ? -90 : -45;
    hsl.az = M.az0 + (0 - M.az0) * f; hsl.el = M.el0 + (el1 - M.el0) * f;
    if (M.t <= 0) { hsl.az = 0; hsl.el = el1; hsl.stowed = M.to === 'STOW'; hsl.mv = null; if (M.to === 'INIT' && hsl.autoLamp) { hsl.autoLamp = false; hslLampSet(true); } }
  }
  if (hsl.lamp && hsl.ign > 0) { hsl.ign -= dt; if (hsl.ign <= 0) { hsl.ign = 0; hsl.lit = true; } }
  if (!hsl.lamp && hsl.cool > 0) hsl.cool = Math.max(0, hsl.cool - dt);
  // 10ft 열 위험 — 켜진 빛이 3.04m 안에 닿는가(지면 · 해면까지 비스듬한 거리)
  let agl = 1000; try { agl = radarAltFt(); } catch (e) { agl = 1000; }
  const slant = (agl * 0.3048) / Math.max(0.05, Math.sin(-hsl.el * _mD));
  const haz = hsl.lit && slant <= HSL.hazM;
  if (haz && !hsl.haz && performance.now() - hsl._hazT > 5000) { hsl._hazT = performance.now(); _mToast('⚠ WARNING — 탐조등이 10ft(3.04m) 안을 비춥니다: 100~300℃ — 사람 · 가연물 금지'); _mNote('탐조등 10ft 열 위험'); }
  hsl.haz = haz;
}
// 3D 빛 무리(35-kuhgrip.js kgBeams → 29-env.js envBeams) — IR 은 NVG 로만 보인다 · 좁힐수록 밝고 멀리
function hslBeam() {
  if (!hsl.lit) return null;
  if (hsl.ir && !(typeof env !== 'undefined' && env.nvg)) return null;
  const nar = Math.sqrt(8 / hsl.focus);
  // 착륙등(35-kuhgrip.js KG_LDG)보다 2배 밝고 10배 멀리 — 빛은 왼쪽 승무원 도어 밑 램프(앞 6.45m · 왼쪽 1.05m)에서 나간다
  const L = typeof KG_LDG !== 'undefined' ? KG_LDG : { k: 1.4, reach: 2400 };
  return { az: hsl.az, down: -hsl.el, k: (hsl.ir ? 0.6 : 1.0) * nar * L.k * HSL_LDG_K * (typeof kgLt !== 'undefined' ? kgLt.br : 1), reach: L.reach * HSL_LDG_REACH * Math.min(1.25, nar), wide: Math.tan(hsl.focus / 2 * _mD) * 2,
           src: { f: 6.45, r: -1.05 }, hsl: true };
}
function srchStep(dt) {
  if (srch.mode === 'MAN' || !hsl.pwr || hsl.stowed || hsl.mv) { srch.lim = false; return; }
  let p = null;
  if (srch.mode === 'EO') p = eo.pwr && eo.mode !== 'STOW' ? eoAimPoint() : null;
  else if (srch.mode === 'RDR' && rdr.tgt) { const c = msnContacts().find(x => x.id === rdr.tgt); if (c) p = c; }
  if (!p) return;
  const a = eoAngTo(p.lat, p.lon, p.hM);
  const az = _mClamp(a.az, HSL.azMin, HSL.azMax), el = _mClamp(a.el, HSL.elMin, HSL.elMax);
  srch.lim = Math.abs(az - a.az) > 0.5 || Math.abs(el - a.el) > 0.5;
  hsl.az += _mClamp(az - hsl.az, -HSL.azRate * dt, HSL.azRate * dt); hsl.el += _mClamp(el - hsl.el, -HSL.elRate * dt, HSL.elRate * dt);
}
function srchMan(dir, dt = 0.2) {
  if (!hsl.pwr || hsl.stowed || hsl.mv) return;
  srch.mode = 'MAN';
  if (dir === 'L') hsl.az = Math.max(HSL.azMin, hsl.az - HSL.azRate * dt);
  if (dir === 'R') hsl.az = Math.min(HSL.azMax, hsl.az + HSL.azRate * dt);
  if (dir === 'U') hsl.el = Math.min(HSL.elMax, hsl.el + HSL.elRate * dt);
  if (dir === 'D') hsl.el = Math.max(HSL.elMin, hsl.el - HSL.elRate * dt);
}

// ══ 메뉴(MENU) — ZOOM 으로 고르고 SENS 로 바꾼다 ══
const MSN_MENU = [
  { n: 'LASER ARM', v: () => eo.laserArm ? 'ARMED' : 'SAFE', set: () => { eo.laserArm = !eo.laserArm; if (!eo.laserArm) eo.laserFire = false; } },
  { n: 'SRCH LT SLAVE', v: () => srch.mode, set: d => { const L = ['MAN', 'EO', 'RDR']; srchMode(L[(L.indexOf(srch.mode) + d + 3) % 3]); } },
  { n: 'PIP', v: () => eo.pip, set: () => { eo.pip = eo.pip === 'OFF' ? 'RDR' : 'OFF'; } },
  { n: 'AVT MODE', v: () => eo.alg, set: d => { eo.alg = EO_ALGS[(EO_ALGS.indexOf(eo.alg) + d + EO_ALGS.length) % EO_ALGS.length]; } },
  { n: 'RANGE UNITS', v: () => eo.units, set: () => { eo.units = eo.units === 'NM' ? 'KM' : 'NM'; } },
  { n: 'CTRL AUTH', v: () => eo.ctrl, set: () => { eo.ctrl = eo.ctrl === 'OPR' ? 'PLT' : 'OPR'; } },
];

// ══ 화면 ══
let msnOpen = false, _msnEl = null, _eoMap = null, _msnTickT = 0;
function _mToast(t) { try { uiToast(t, '', 2200); } catch (e) { _swallow(e); } }
function _mNote(t) { try { if (typeof fdrNote === 'function') fdrNote('전탐석 — ' + t); } catch (e) { _swallow(e); } }
function _msnCss() {
  if (document.getElementById('msn-css')) return;
  const st = document.createElement('style'); st.id = 'msn-css';
  st.textContent = `
#msn-root{position:fixed;inset:0;z-index:4000;display:none;flex-direction:column;background:#1b2026;color:#cfd8df;font-family:"Helvetica Neue",Arial,sans-serif;user-select:none;-webkit-user-select:none}
#msn-root.on{display:flex}
@keyframes msnBlink{50%{opacity:.35}}
#msn-root.in-panel{position:absolute;z-index:auto;container-type:size}
#msn-root.in-panel [data-mact="close"],#msn-root.in-panel [data-mact="fly"]{display:none}
.msn-top{display:flex;align-items:center;gap:8px;padding:5px 10px;background:#0b0e11;border-bottom:1px solid #2a3540;font-size:12px;flex-wrap:wrap}
.msn-top b{color:#ffd23a;letter-spacing:.5px}
.msn-top .msn-ac{color:#8fd;font-family:monospace;font-size:12px}
.msn-top button,.msn-btn{background:#1c2733;border:1px solid #3a4b5c;color:#cfe;border-radius:4px;padding:4px 9px;font-size:11px;font-weight:bold;cursor:pointer}
.msn-top button.on,.msn-btn.on{background:#0d4a2a;border-color:#2ecc71;color:#bfffd5}
.msn-sp{flex:1}
.msn-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 560px;gap:10px;padding:8px;background:linear-gradient(#262c33,#1b2026)}
/* 전탐석 표시기 — 4분할(MULTI) · 2분할(SPLIT) · 한 화면 */
.msn-disp{position:relative;display:flex;flex-direction:column;min-height:0;background:#1d2a2c;border:3px solid #0e1415;border-radius:16px;box-shadow:inset 0 1px 0 #3d4d50,0 4px 10px #000b;padding:14px 14px 8px}
.msn-scr{flex:1;min-height:0;position:relative;display:grid;gap:2px;background:#9aa;border:10px solid #101617;border-radius:6px;box-shadow:inset 0 0 0 1px #000}
.msn-scr.dark{filter:brightness(0)}
.msn-nopwr{position:absolute;left:24px;right:24px;top:24px;bottom:58px;display:none;align-items:center;justify-content:center;text-align:center;font:bold 14px "Segoe UI",Arial,sans-serif;color:#7f8f99;pointer-events:none;z-index:4;line-height:1.7}
.msn-nopwr.on{display:flex;flex-direction:column}.msn-nopwr b{color:#ffb000}
.msn-cell{position:relative;background:#000;overflow:hidden;min-width:0;min-height:0}
.msn-cell canvas,.msn-cell .nv-map{position:absolute;inset:0;width:100%;height:100%}
.msn-cell .eo-vid{position:absolute;inset:0}
.msn-cell .eo-spr,.msn-cell .eo-map{position:absolute;inset:0;width:100%;height:100%}
.msn-cell .eo-hud,.msn-cell .nv-ov{pointer-events:none}
.nv-zb{position:absolute;right:6px;bottom:6px;display:flex;flex-direction:column;gap:4px;z-index:4}
.nv-zb b{width:26px;height:24px;border-radius:4px;background:rgba(10,20,25,.8);border:1px solid #567;color:#cfe;font:bold 14px Arial;display:flex;align-items:center;justify-content:center;cursor:pointer}
.msn-chl{position:absolute;left:8px;top:6px;font:bold 15px "Segoe UI",Arial,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 2px #000;pointer-events:none;z-index:3}
.msn-dkeys{display:flex;align-items:flex-end;justify-content:center;gap:9px;padding-top:7px;flex-wrap:wrap}
.msn-dk{display:flex;flex-direction:column;align-items:center;gap:3px;font:bold 10px Arial;color:#cde}
.msn-dk b{min-width:34px;height:26px;border-radius:4px;background:linear-gradient(#2b3436,#151b1c);border:1px solid #000;box-shadow:inset 0 1px 0 #4a5759;color:#eef;font:bold 13px Arial;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0 4px}
.msn-dk b.on{color:#7fffb0;box-shadow:inset 0 0 6px #2ecc71}
.msn-dk i{font-style:normal;display:flex;gap:2px}
.msn-dk i u{width:16px;height:16px;border-radius:50%;background:#0b0f10;border:1px solid #556;text-decoration:none;font:bold 9px Arial;color:#9ab;display:flex;align-items:center;justify-content:center;cursor:pointer}
.msn-dk i u.on{background:#1c6;color:#000}
/* 오른쪽 — EO/IR 조작기 · 탐색등 조작기 · 레이더 조작기 */
.msn-right{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:auto}
.msn-ctl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:stretch}
.msn-colA{display:flex;flex-direction:column;gap:6px;align-items:center}
.msn-colB{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;min-width:0}
.msn-slcz{zoom:1.24}
.msn-slcz .slc{gap:14px;padding-top:18px;padding-bottom:52px}
.msn-slcz .slc-st{margin-top:10px}
.msn-clnz{zoom:.82}
.msn-dvrz{zoom:.86}
/* 녹화기(DVR) — EO/IR · 레이더 · 호이스트 · 지도 화면 녹화· 재생 · USB(FLM 5.19) */
.dvr{width:350px;background:linear-gradient(#1f2226,#141619);border:2px solid #07080a;border-radius:6px;padding:12px 14px 10px;box-shadow:0 3px 8px #000b,inset 0 1px 0 #3a3f45;
  display:grid;grid-template-columns:1fr 150px;grid-template-areas:"l pad" "t t" "ch ch" "slot slot";gap:8px 10px;font:bold 10px Arial;color:#9aa3ab}
.dvr b{background:linear-gradient(#5b6168,#3c4146);border:1px solid #111;border-radius:4px;color:#c8ced3;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:inset 0 1px 0 #7a8187}
.dvr b.dn{background:#2a2e32;color:#ffd23a}
.dvr-l{grid-area:l;display:flex;flex-direction:column;gap:8px;justify-content:center}
.dvr-r{display:flex;align-items:center;gap:10px}.dvr-r b{width:76px;height:20px;font-size:9px}
.dvr-led{width:14px;height:14px;border-radius:50%;background:#9fb4c4;opacity:.35;box-shadow:inset 0 1px 2px #000}
.dvr-led.on{opacity:1;background:#5f6;box-shadow:0 0 8px #5f6}.dvr-led.rec{opacity:1;background:#f44;box-shadow:0 0 8px #f44}
.dvr-led.red{opacity:1;background:#f44;box-shadow:0 0 8px #f44}.dvr-led.blue{opacity:1;background:#3af;box-shadow:0 0 8px #3af}
.dvr-st{font:bold 10px Arial;color:#7fffb0;letter-spacing:.5px}
.msn-cell canvas.dvr-pb{z-index:3}
.dvr-osd{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:6;min-width:300px;max-width:90%;background:rgba(6,12,20,.92);border:2px solid #3af;border-radius:6px;padding:10px 14px;color:#dfe8ef;font:13px Arial}
.dvr-osd h4{margin:0 0 6px;color:#4aa8ff;font-size:14px}.dvr-osd p{margin:2px 0;padding:2px 6px;border-radius:3px}.dvr-osd p.sel,.dvr-osd span.sel{background:#3af;color:#001}
.dvr-osd small{display:block;margin-top:6px;color:#8aa}.dvr-dt{font:bold 18px monospace;margin:4px 0}.dvr-dt span{padding:0 2px;border-radius:2px}
.dvr-cal{display:grid;grid-template-columns:repeat(7,26px);gap:2px;margin:6px 0;font:11px Arial;text-align:center}.dvr-cal i{font-style:normal;padding:2px 0;color:#9ab}
.dvr-cal i.rec{background:#1f6f3f;color:#fff;border-radius:3px}.dvr-cal i.cur{outline:1px solid #3af}
.dvr-pad{grid-area:pad;display:grid;grid-template-columns:30px 1fr 30px;grid-template-rows:24px 40px 24px;gap:3px}
.dvr-pad .u{grid-column:1/4;grid-row:1}.dvr-pad .d{grid-column:1/4;grid-row:3}.dvr-pad .l{grid-column:1;grid-row:2}.dvr-pad .r{grid-column:3;grid-row:2}.dvr-pad .e{grid-column:2;grid-row:2;font-size:10px}
.dvr-t{grid-area:t;display:grid;grid-template-columns:repeat(3,44px) 1fr 54px 54px;gap:10px;height:28px}
.dvr-ch{grid-area:ch;display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.dvr-ch div{display:flex;flex-direction:column;align-items:center;gap:4px}.dvr-ch .dvr-led{width:9px;height:9px}.dvr-ch b{width:56px;height:20px;font-size:9px}
.dvr-slot{grid-area:slot;height:30px;border:1px solid #000;border-radius:3px;background:#0c0d0f;display:flex;align-items:center;justify-content:space-between;padding:0 10px;color:#e8e8e8;font:bold 14px Arial}
.dvr-slot i{width:60px;height:22px;background:#1b1d20;border:1px solid #000}
.msn-eohcu{zoom:.74;display:flex;flex-direction:column;align-items:center;gap:6px}
.msn-panel{background:#11161b;border:1px solid #2f3b46;border-radius:6px;padding:6px 8px;font-size:11px}
.msn-panel h4{margin:0 0 5px;font-size:11px;color:#9fb3c4;letter-spacing:1px}
.msn-keys{display:flex;flex-wrap:wrap;gap:4px}
.msn-keys .msn-btn{flex:1 1 auto;padding:3px 6px;font-size:10px}
.msn-tdata{font-family:monospace;font-size:11px;color:#9f9;min-height:28px;white-space:pre}
.hcu-top,.hcu-face{background:linear-gradient(#3a4047,#2b3036);border:2px solid #15191d;border-radius:14px;box-shadow:0 3px 6px #000a,inset 0 1px 0 #5a636c;padding:8px 10px}
.hcu-top{display:grid;grid-template-columns:repeat(7,44px);gap:6px}
.hcu-key{height:34px;border-radius:5px;background:linear-gradient(#20252a,#121518);border:1px solid #000;box-shadow:inset 0 1px 0 #444,0 1px 0 #555;color:#e8e8e8;
  font:bold 8.5px/1.05 Arial,sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;cursor:pointer}
.hcu-key.dn{background:#0b0d0f;box-shadow:inset 0 2px 3px #000;color:#ffd23a}
.hcu-face{display:grid;grid-template-columns:repeat(8,46px);grid-template-rows:auto auto auto;gap:4px 6px;position:relative}
.hcu-tg{display:flex;flex-direction:column;align-items:center;gap:2px;font:bold 8px/1 Arial,sans-serif;color:#eee;text-align:center}
.hcu-tg .lb{min-height:16px;display:flex;align-items:flex-end;justify-content:center}
.hcu-tg .sw{width:22px;height:40px;border-radius:11px;background:#111;border:1px solid #000;box-shadow:inset 0 0 0 2px #2a2f35;position:relative;cursor:pointer}
.hcu-tg .sw i{position:absolute;left:5px;width:12px;height:12px;border-radius:50%;background:radial-gradient(#ddd,#888);top:14px;transition:top .06s}
.hcu-tg .sw.up i{top:3px}.hcu-tg .sw.dn i{top:25px}
.hcu-tg .sw b{position:absolute;left:0;right:0;height:50%}
.hcu-tg .sw b.u{top:0}.hcu-tg .sw b.d{bottom:0}
.hcu-row2{grid-column:1/span 8;display:grid;grid-template-columns:60px 1fr 120px;gap:8px;align-items:center}
.hcu-avt{width:34px;height:34px;border-radius:50%;background:radial-gradient(#4a4f55,#1b1e21);border:2px solid #000;box-shadow:0 0 0 2px #666;cursor:pointer;margin:0 auto}
.hcu-avt.dn{background:radial-gradient(#222,#000)}
.hcu-focus{width:16px;height:64px;border-radius:6px;background:repeating-linear-gradient(#1a1a1a 0 3px,#3a3a3a 3px 5px);border:1px solid #000;margin:4px auto 0;cursor:ns-resize;touch-action:none}
.hcu-stick{width:92px;height:92px;border-radius:50%;background:radial-gradient(#2c3238,#14171a);border:2px solid #000;box-shadow:inset 0 0 0 6px #23282d;margin:0 auto;position:relative;touch-action:none;cursor:grab}
.hcu-stick i{position:absolute;left:31px;top:31px;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#bbb,#555 60%,#222);box-shadow:0 2px 4px #000}
.hcu-lamps{display:flex;flex-direction:column;gap:6px;align-items:center;font:bold 8px Arial;color:#eee}
.hcu-lamp{width:14px;height:14px;border-radius:50%;background:#2a2a2a;border:2px solid #111;box-shadow:inset 0 1px 2px #000}
.hcu-lamp.g{background:#3f3;box-shadow:0 0 8px #3f3}.hcu-lamp.a{background:#fb0;box-shadow:0 0 8px #fb0}.hcu-lamp.r{background:#f33;box-shadow:0 0 8px #f33}
.hcu-cap{font:bold 9px Arial;color:#9aa;text-align:center;margin-top:3px;letter-spacing:1px}
/* 탐색등 조작기(HSL-1600 HCU) */
.slc{width:178px;background:linear-gradient(#2c3034,#1c1f22);border:2px solid #0c0e10;border-radius:34px 34px 46px 46px/30px 30px 120px 120px;padding:12px 10px 18px;box-shadow:0 3px 8px #000b,inset 0 1px 0 #4a5056;
  display:flex;flex-direction:column;align-items:center;gap:7px;font:bold 9px Arial;color:#d8dde2;position:relative}
.slc-top{display:grid;grid-template-columns:22px 1fr 22px;gap:4px;align-items:center;width:100%}
.slc-rk{display:flex;flex-direction:column;align-items:center;gap:1px;font:bold 7px/1 Arial;color:#cfd4d8;cursor:pointer;text-align:center}
.slc-rk u{text-decoration:none;font-size:9px;color:#9aa}
.slc-lm{display:grid;grid-template-columns:repeat(4,1fr);gap:2px;background:#0a0c0d;border:2px solid #000;border-radius:4px;padding:2px}
.slc-lm span{font:bold 8.5px Arial;color:#69707a;background:#191c1f;border-radius:2px;text-align:center;padding:4px 0}
.slc-lm span.on{color:#fff;background:#3a4a2a;text-shadow:0 0 5px #9f9}
.slc-lm span.on.f{background:#5a2020;text-shadow:0 0 5px #f88}
.slc-lm.dim span.on{opacity:.55}
.slc-sw{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;width:100%}
.slc-sw div{display:flex;flex-direction:column;align-items:center;gap:2px;font:bold 8px Arial}
.slc-sw .k{width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#4b535b,#14171a);border:2px solid #000;position:relative;cursor:pointer}
.slc-sw .k i{position:absolute;left:8px;width:6px;height:6px;border-radius:50%;background:#aab;top:8px;transition:top .08s}
.slc-sw .k.up i{top:2px}.slc-sw .k.dn i{top:14px}
.slc-mid{display:grid;grid-template-columns:1fr 1fr 40px;gap:4px;width:100%;align-items:center}
.slc-pb{display:flex;flex-direction:column;align-items:center;gap:2px;font:bold 7px Arial}
.slc-pb b{width:14px;height:14px;border-radius:50%;background:radial-gradient(#eee,#9aa);border:2px solid #222;cursor:pointer}
.slc-pb b.dn{background:radial-gradient(#9aa,#566)}
.slc-fc{width:10px;height:44px;border-radius:5px;background:repeating-linear-gradient(#1a1a1a 0 3px,#3a3a3a 3px 5px);border:1px solid #000;margin:0 auto;cursor:ns-resize;touch-action:none}
.slc-st{width:86px;height:86px;border-radius:50%;background:radial-gradient(#23272b,#0f1113);border:2px solid #000;position:relative;touch-action:none;cursor:grab;margin-top:2px}
.slc-st i{position:absolute;left:25px;top:25px;width:32px;height:32px;border-radius:50%;background:repeating-radial-gradient(circle,#d8dcdf 0 3px,#b8bcbf 3px 5px);box-shadow:0 2px 4px #000}
.slc-st em{position:absolute;color:#8a9298;font-style:normal;font-size:10px}
.slc-xs{font:bold 11px Arial;color:#aab;margin-top:2px}
/* 레이더 조작기(EuroNav CLN) */
.cln{display:flex;align-items:center;justify-content:center;gap:10px;background:linear-gradient(#30363b,#1d2124);border:2px solid #0c0e10;border-radius:8px;padding:10px 14px;box-shadow:0 3px 8px #000b,inset 0 1px 0 #4b5257}
.cln-k{display:grid;grid-template-columns:44px 44px;gap:8px}
.cln-k b{height:38px;border-radius:5px;background:linear-gradient(#22272b,#111416);border:2px solid #000;box-shadow:inset 0 0 0 2px #3a4046;color:#eee;font:bold 11px Arial;display:flex;align-items:center;justify-content:center;cursor:pointer}
.cln-k b.on{color:#7fffb0}
.cln-knob{width:118px;height:118px;position:relative}
.cln-knob .ring{position:absolute;inset:14px;border-radius:50%;background:repeating-conic-gradient(#3b4248 0 6deg,#23282c 6deg 12deg);border:2px solid #000;box-shadow:0 2px 5px #000}
.cln-knob .cap{position:absolute;inset:26px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#4c545b,#1a1e21);border:2px solid #000;cursor:pointer}
.cln-knob em{position:absolute;width:16px;height:16px;font:bold 11px/16px Arial;text-align:center;color:#9fb;cursor:pointer;font-style:normal}
.cln-rot{display:flex;flex-direction:column;gap:6px}
.cln-rot b{width:26px;height:22px;border-radius:4px;background:#1c2226;border:1px solid #000;color:#cde;font:bold 12px Arial;display:flex;align-items:center;justify-content:center;cursor:pointer}
.vccp-l{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(#2b3135,#1a1e21);border-radius:6px}
.vccp-z{zoom:.86}
.vccp-cap{font:bold 9px Arial;color:#9aa;letter-spacing:1px;margin-top:2px}
.vccp-cmd{position:absolute;right:8px;top:4px;font:bold 9px Arial;color:#7fffb0}
.vccp-cmd.lock{color:#ffb000}
.msn-cap2{font:bold 9px Arial;color:#9aa;text-align:center;letter-spacing:1px;margin-top:3px}
#msn-open-btn{position:fixed;left:8px;bottom:60px;z-index:3900;display:none;background:#0d2a40;border:1px solid #3a8fd0;color:#cfe8ff;border-radius:6px;padding:7px 11px;font:bold 12px Arial;cursor:pointer;box-shadow:0 2px 6px #000a}
html.ac-aw189 #msn-open-btn{display:block}
#msn-open-btn.in-ctl{position:static;left:auto;bottom:auto;z-index:auto;box-shadow:none;padding:4px 6px;font:bold 11px Arial;border-radius:4px;background:#0d2a40;border:1px solid #3a8fd0;color:#cfe8ff}
@media (max-width:1100px){.msn-body{grid-template-columns:1fr;overflow:auto}.msn-disp{min-height:70vh}.msn-right{overflow:visible}}
/* Vendor 창(창 안의 전탐석) — 좁으면 표시기를 위 · 조작기를 아래에(조작기는 창 너비에 맞춰 줄인다 --msn-z) */
@container (max-width:1100px){.msn-body{grid-template-columns:1fr;grid-template-rows:auto auto;overflow:auto}.msn-disp{height:62cqh;min-height:260px}.msn-right{overflow:visible;zoom:var(--msn-z,1)}}
/* 화면 확대(_mzInit) — 몸통(.msn-body)만 키우고 위 막대는 그대로 위에 · 넘친 곳은 잘라 낸다 */
#msn-root{overflow:hidden}
#msn-root .msn-top{position:relative;z-index:3}
.msn-zm{display:inline-flex;align-items:center;gap:2px}
.msn-top .msn-zm button{min-width:30px;padding:4px 7px;font-size:13px;line-height:1}
.msn-top .msn-zm button[data-mact="z0"]{min-width:48px;font-size:11px;font-family:monospace}
#msn-root.mz-on .msn-zm button[data-mact="z0"]{background:#0d4a2a;border-color:#2ecc71;color:#bfffd5}
#msn-root.mz-pan .msn-body{cursor:grabbing}
`;
  document.head.appendChild(st);
}
const HCU_TOP = [['menu', 'MENU'], ['laser', 'LASER'], ['geo', 'GEO<br>FOCUS'], ['map', 'MAP'], ['ez', '2X'], ['irgate', 'IR<br>GATE'], ['stow', 'STOW'],
                 ['aux', 'AUX'], ['lrf', 'LRF'], ['tx', 'TX'], ['ctrl', 'CTRL<br>AUTH'], ['pol', 'POL'], ['ircal', 'IR<br>CAL'], ['scene', 'SCENE']];
const HCU_SW = [['zoom', 'ZOOM', ''], ['vic', 'VIC', ''], ['avtg', 'AVT<br>GATE', 'AVT<br>MODE'], ['steer', 'AUTO', 'MANUAL'], ['aid', 'AID', 'ZMULTI'],
                ['slew', 'SLEW', 'FWD'], ['img', 'MAN/<br>AUTO', 'FILTER'], ['pip', 'IMAGE<br>INT', 'IMAGE<br>MODE']];
// 표시기 칸 — CH1 EO/IR · CH2 레이더 · CH3 호이스트 카메라 · CH4 NAVI 지도(4분할: 왼쪽 위 지도 · 오른쪽 위 호이스트 · 왼쪽 아래 레이더 · 오른쪽 아래 EO/IR)
const DISP_CH = { 1: 'eo', 2: 'rdr', 3: 'hoist', 4: 'map' };
const DISP_PAIRS = [['map', 'eo'], ['rdr', 'eo'], ['hoist', 'eo'], ['map', 'rdr']];
const disp = { lay: 'quad', ch: 1, pair: 0, bri: 100, pwr: true };
// ── 전원 — 표시기 · 녹화기는 하부 콘솔 MPP 패널의 DMM 전원(⑩ MPP · DMM ON)에 물려 있다 ──
//   DMM ON(기체 DC 전원 있음) → 녹화기 POWER 를 누르면(3초 시동) → 표시기 화면 전체가 들어온다. DMM 을 끄면 녹화기 · 화면이 함께 꺼진다
//   S-92 — MPP 패널이 없다: 기체 AC 전기가 있으면 언제나 전원이 들어온다(63-s92.js s92VendorPwr)
function msnDmmPwr() {
  if (typeof s92VendorPwr === 'function') return s92VendorPwr();
  try { if (typeof ovhdGet !== 'function') return true; return ovhdGet('mpp2') === 'IN' && (typeof pwrDc !== 'function' || !!pwrDc()); } catch (e) { return true; }
}
// 전원이 없을 때 켤 곳(안내 글)
function msnPwrHint() { return typeof s92VendorPwr === 'function' ? '기체 AC 전원(발전기 · APU · 지상 전원)' : '하부 콘솔 MPP 패널 — DMM ON'; }
function msnScreenOn() { return disp.pwr && dvr.pwr && dvr.boot <= 0 && msnDmmPwr(); }
// 화면이 꺼져 있으면 까맣게 · 무엇을 켜야 하는지 적어 둔다(표시기 M-PWR · 녹화기 POWER · DMM 전원)
function _msnScrPwr() {
  if (!_msnEl) return;
  const scr = _msnEl.querySelector('.msn-scr'), np = _msnEl.querySelector('[data-m="nopwr"]'); if (!scr) return;
  const on = msnScreenOn();
  scr.classList.toggle('dark', !on);
  scr.style.filter = on && disp.bri !== 100 ? `brightness(${disp.bri / 100})` : '';
  if (np) {
    const L = (a, b) => `<div>${a}</div><div>${b}</div>`;
    const t = on ? '' : !msnDmmPwr() ? L('NO POWER', `<b>${msnPwrHint()}</b>`)
      : !dvr.pwr ? L('NO POWER', '<b>녹화기(가운데) POWER</b> 를 누르십시오')
      : dvr.boot > 0 ? L('녹화기 시동 중', `${Math.ceil(dvr.boot)}초`) : L('표시기 꺼짐', '<b>M-PWR</b>');
    np.classList.toggle('on', !on); if (np.innerHTML !== t) np.innerHTML = t;
  }
}
function dispSet(o) {
  Object.assign(disp, o || {});
  if (!_msnEl) return;
  const scr = _msnEl.querySelector('.msn-scr'); if (!scr) return;
  const cells = { map: '.c-map', hoist: '.c-hoist', rdr: '.c-rdr', eo: '.c-eo' }, el = k => scr.querySelector(cells[k]);
  let show = [];
  if (disp.lay === 'quad') { scr.style.gridTemplate = '1fr 1fr / 1fr 1fr'; show = [['map', 1, 1], ['hoist', 1, 2], ['rdr', 2, 1], ['eo', 2, 2]]; }
  else if (disp.lay === 'split') { scr.style.gridTemplate = '1fr / 1fr 1fr'; const P = DISP_PAIRS[disp.pair % DISP_PAIRS.length]; show = [[P[0], 1, 1], [P[1], 1, 2]]; }
  else { scr.style.gridTemplate = '1fr / 1fr'; show = [[DISP_CH[disp.ch] || 'eo', 1, 1]]; }
  Object.keys(cells).forEach(k => { const e = el(k); if (e) e.style.display = 'none'; });
  show.forEach(([k, r, c]) => { const e = el(k); if (e) { e.style.display = ''; e.style.gridRow = r; e.style.gridColumn = c; } });
  _msnScrPwr();
  try { if (_nvMap) _nvMap.resize(); if (_eoMap) { _eoHostPlace(); _eoMap.resize(); } } catch (e) { _swallow(e); }
  msnRenderPanels();
}
function dispKey(k) {
  if (k === 'multi') dispSet({ lay: 'quad' });
  else if (k === 'split') dispSet(disp.lay === 'split' ? { pair: disp.pair + 1 } : { lay: 'split' });
  else if (k === 'navi') dispSet({ lay: 'one', ch: 4 });
  else if (k === 'video') dispSet({ lay: 'one', ch: disp.ch === 4 ? 1 : disp.ch });
  else if (k === 'ch') { if (disp.lay === 'split') dispSet({ pair: disp.pair + 1 }); else if (disp.lay === 'one') dispSet({ ch: disp.ch % 4 + 1 }); else dispSet({ lay: 'one', ch: 1 }); }
  else if (/^v[1-4]$/.test(k)) dispSet({ lay: 'one', ch: +k[1] });
  else if (k === 'pip') { eo.pip = eo.pip === 'OFF' ? 'RDR' : 'OFF'; }
  else if (k === 'up') dispSet({ bri: Math.min(100, disp.bri + 10) });
  else if (k === 'dn') dispSet({ bri: Math.max(20, disp.bri - 10) });
  else if (k === 'bri') dispSet({ bri: disp.bri >= 100 ? 60 : 100 });
  else if (k === 'pwr') dispSet({ pwr: !disp.pwr });
  else if (k === 'menu') _mToast('표시기 MENU — 기능은 이후에 갖춥니다');
}
// VCCP 면판(DOM) — 전탐석 · 조종석 하부 콘솔 ⑮ 가 같은 것을 쓴다
function _clnHtml() {
  return `<div class="cln">
        <div class="cln-k"><b data-cln="map">MAP</b><b data-cln="esc">ESC</b><b data-cln="com">COM</b><b data-cln="tfc">TFC</b></div>
        <div class="cln-knob" data-m="clnknob"><div class="ring"></div><div class="cap" data-cln="push"></div>
          ${[['n', 51, 0, '▲'], ['ne', 92, 10, '◥'], ['e', 102, 51, '▶'], ['se', 92, 92, '◢'], ['s', 51, 102, '▼'], ['sw', 10, 92, '◣'], ['w', 0, 51, '◀'], ['nw', 10, 10, '◤']].map(([d, x, y, t]) => `<em data-cln="pan:${d}" style="left:${x}px;top:${y}px">${t}</em>`).join('')}</div>
        <div class="cln-rot"><b data-cln="rot:-1" title="왼쪽으로 돌림 — 넓게">⟲</b><b data-cln="rot:1" title="오른쪽으로 돌림 — 좁게">⟳</b></div>
        <div class="cln-k"><b data-cln="clr">CLR</b><b data-cln="fnc">FNC</b><b data-cln="wxr">WXR</b><b data-cln="tws">TWS</b></div>
      </div>`;
}
function _clnLeds(root) {
  if (!root) return;
  root.querySelectorAll('[data-cln]').forEach(b => { const k = b.dataset.cln; if (k === 'wxr') b.classList.toggle('on', rdr.wxr); if (k === 'tws') b.classList.toggle('on', rdr.tws); if (k === 'map') b.classList.toggle('on', rdr.menu === 'MAP'); if (k === 'fnc') b.classList.toggle('on', rdr.menu === 'FNC'); });
}
// ── 조종석 하부 콘솔 ⑮ VCCP(19-lower.js 'html' 자리 #vccpL) — 전탐석 VCCP 와 같은 면판 · 같은 레이더. 권한은 조종실(CKPT · SHARED)
//   화면은 조종석 SYSTEM 창 Video(Channel RADAR) — 전탐석 레이더 화면과 같다(rdrDrawTo)
function vccpBuild() {
  const host = document.getElementById('vccpL');
  if (!host || host.dataset.built) return;
  host.dataset.built = '1'; _msnCss();
  host.innerHTML = `<div class="vccp-l"><div class="vccp-z">${_clnHtml()}</div><div class="vccp-cap">VCCP — SEARCH RADAR (CKPT)</div><div class="vccp-cmd" data-m="vccmd"></div></div>`;
  const downK = new Map();
  host.addEventListener('pointerdown', e => {
    const cl = e.target.closest('[data-cln]'); if (!cl) return;
    e.preventDefault(); e.stopPropagation(); const k = cl.dataset.cln; downK.set(e.pointerId, k); clnPress(k, true, 'CKPT');
    try { cl.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); }
  });
  const up = e => { const k = downK.get(e.pointerId); if (k == null) return; downK.delete(e.pointerId); clnPress(k, false, 'CKPT'); };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  vccpRender();
}
let _vccpKey = '';
function vccpRender() {
  const host = document.getElementById('vccpL'); if (!host || !host.dataset.built) return;
  const key = `${rdr.wxr}${rdr.tws}${rdr.menu}${rdr.cmd}`; if (key === _vccpKey) return; _vccpKey = key;
  _clnLeds(host);
  const c = host.querySelector('[data-m="vccmd"]'); if (c) { c.textContent = `RDR CMD ${RDR_CMD_NM[rdr.cmd]}`; c.classList.toggle('lock', !rdrCkptOk()); }
}
function _msnBuild() {
  if (_msnEl) return _msnEl;
  _msnCss();
  const R = document.createElement('div'); R.id = 'msn-root';
  const sw = ([k, u, d]) => `<div class="hcu-tg"><div class="lb">${u}</div><div class="sw" data-sw="${k}"><i></i><b class="u" data-hcu="${k}:up"></b><b class="d" data-hcu="${k}:dn"></b></div><div class="lb">${d}</div></div>`;
  const dk = (k, lbl, face) => `<div class="msn-dk">${lbl}<b data-dk="${k}">${face}</b></div>`;
  const slsw = (k, u, d) => `<div>${u}<span class="k" data-slc="${k}"><i></i></span>${d}</div>`;
  R.innerHTML = `
  <div class="msn-top"><b>Vendor · 흰수리 전탐석 MISSION CONSOLE</b><span class="msn-ac" data-m="ac"></span><span class="msn-sp"></span>
    <button data-mact="fly">▶ 비행</button><button data-mact="spawn">선박 표적 생성</button><button data-mact="clear">표적 지우기</button><button data-mact="ais" title="AIS 선박 · AIS-SART 를 2D 지도(지도 창)에도 겹친다 — CH4 항법지도에는 늘 보인다">AIS 지도</button>
    <span class="msn-zm" title="화면 확대 — 두 손가락으로 벌리거나 오므리기 · Ctrl+휠(트랙패드 벌리기) · 확대한 채 두 손가락으로 끌어 옮기기(마우스는 빈 바닥을 끌기)"><button data-mact="z-" title="작게(오므리기)">−</button><button data-mact="z0" title="원래 크기로">100%</button><button data-mact="z+" title="크게(벌리기)">＋</button></span>
    <button data-mact="help">❓</button><button data-mact="popout" title="전탐석을 새 창으로 — 다른 모니터에서 전탐요원이 · 조종석은 이 창에">⧉ 새 창</button><button data-mact="close">조종석 보기 ⤴</button></div>
  <div class="msn-body">
    <div class="msn-disp"><div class="msn-nopwr" data-m="nopwr"></div>
      <div class="msn-scr">
        <div class="msn-cell c-map"><div class="nv-map"></div><canvas class="nv-ov"></canvas><span class="msn-chl">CH4 / 10fps</span><div class="nv-zb"><b data-mact="nv+">＋</b><b data-mact="nv-">−</b><b data-mact="nvc">⌖</b></div></div>
        <div class="msn-cell c-hoist"><canvas class="hc-cv"></canvas><span class="msn-chl">CH3 / 28fps</span></div>
        <div class="msn-cell msn-rdr c-rdr"><canvas></canvas><span class="msn-chl">CH2 / 28fps</span></div>
        <div class="msn-cell msn-eo c-eo"><div class="eo-vid"><canvas class="eo-spr"></canvas></div><canvas class="eo-hud"></canvas><span class="msn-chl">CH1 / 30fps</span></div>
      </div>
      <div class="msn-dkeys">${dk('navi', 'NAVI', 'N')}${dk('video', 'VIDEO', 'V')}${dk('pip', 'PIP', '◰')}${dk('split', 'SPLIT', '◫')}${dk('multi', 'MULTI', '⊞')}${dk('ch', 'CH', 'CH')}${dk('menu', 'MENU', 'M')}
        <div class="msn-dk">V-IN<i>${[1, 2, 3, 4].map(n => `<u data-dk="v${n}">${n}</u>`).join('')}</i></div>${dk('up', '&nbsp;', '▲')}${dk('dn', '&nbsp;', '▼')}${dk('bri', '&nbsp;', '☀')}${dk('pwr', 'M-PWR', '⏻')}</div>
    </div>
    <div class="msn-right">
      <div class="msn-ctl"><div class="msn-colA">
        <div class="msn-eohcu">
          <div><div class="hcu-top">${HCU_TOP.map(([k, n]) => `<div class="hcu-key" data-hcu="${k}">${n}</div>`).join('')}</div></div>
          <div><div class="hcu-face">${HCU_SW.map(sw).join('')}
            <div class="hcu-row2">
              <div style="display:flex;flex-direction:column;align-items:center;gap:2px;font:bold 8px Arial;color:#eee">AVT<div class="hcu-avt" data-hcu="avt"></div>FOCUS<div class="hcu-focus" data-m="focus"></div></div>
              <div><div class="hcu-stick" data-m="stick"><i></i></div></div>
              <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;align-items:start">
                <div class="hcu-lamps">ARMED<span class="hcu-lamp" data-lamp="armed"></span>ACTIVE<span class="hcu-lamp" data-lamp="active"></span></div>
                <div class="hcu-lamps">ON<span class="hcu-lamp" data-lamp="on"></span></div>
                <div class="hcu-lamps"><span>POWER</span><div class="hcu-tg"><div class="sw" data-sw="pwr"><i></i><b class="u" data-hcu="pwr"></b><b class="d" data-hcu="pwr"></b></div></div></div>
                ${sw(['sens', 'SENS', ''])}${sw(['off', 'OFFSET', ''])}<div></div>
              </div>
            </div></div><div class="hcu-cap">EO/IR HAND CONTROLLER (HCU)</div></div>
        </div>
      <div class="msn-dvrz"><div class="dvr">
        <div class="dvr-l">${[['power', 'POWER', 'pwr'], ['rec', 'REC', 'rec'], ['playback', 'PLAYBACK', 'play']].map(([k, n, l]) => `<div class="dvr-r"><i class="dvr-led" data-dvl="${l}"></i><b data-dvr="${k}">${n}</b></div>`).join('')}</div>
        <div class="dvr-pad"><b class="u" data-dvr="up">▲</b><b class="l" data-dvr="left">◀</b><b class="e" data-dvr="enter">ENTER</b><b class="r" data-dvr="right">▶</b><b class="d" data-dvr="down">▼</b></div>
        <div class="dvr-t"><b data-dvr="rew">◀◀/◀</b><b data-dvr="play">❙❙▶</b><b data-dvr="ff">▶/▶▶</b><span></span><b data-dvr="menu">MENU</b><b data-dvr="back">↩</b></div>
        <div class="dvr-ch">${[1, 2, 3, 4].map(n => `<div><i class="dvr-led" data-dvl="ch${n}"></i><b data-dvr="ch${n}">CH${n}</b></div>`).join('')}</div>
        <div class="dvr-slot"><span>⟵ OPEN</span><em class="dvr-st" data-m="dvrst"></em><i></i></div>
      </div><div class="msn-cap2">VIDEO RECORDER — EO/IR · RADAR · HOIST · MAP</div></div>
      <div class="msn-clnz">${_clnHtml()}<div class="msn-cap2">SEARCH RADAR CONTROL — VCCP (SEASPRAY 5000E)</div></div>
      </div><div class="msn-colB">
        <div class="msn-slcz"><div class="slc">
          <div class="slc-top"><div class="slc-rk"><u data-slc="hdim:up">▲</u>HCU<br>DIM<u data-slc="hdim:dn">▼</u><span data-slc="test" style="margin-top:3px">TEST ▷</span></div>
            <div class="slc-lm" data-m="slclm">${['FAULT', 'LSR', 'LAMP', 'PWR', 'BLK', 'AUTO', 'IR', 'STW'].map(n => `<span data-sll="${n}">${n}</span>`).join('')}</div>
            <div class="slc-rk"><u data-slc="rdim:up">▲</u>RAD<br>DIM<u data-slc="rdim:dn">▼</u></div></div>
          <div class="slc-sw">${slsw('lsr', 'LSR', 'OFF')}${slsw('ir', 'IR', 'VIS')}${slsw('lamp', 'LAMP', 'OFF')}${slsw('init', 'INIT', 'STOW')}</div>
          <div class="slc-mid"><div class="slc-pb"><b data-slc="offset"></b>OFFSET</div><div class="slc-pb"><b data-slc="manauto"></b>MAN/AUTO</div><div class="slc-pb">FOCUS<div class="slc-fc" data-m="slfocus"></div></div></div>
          <div class="slc-st" data-m="slstick"><em style="left:37px;top:-1px">▲</em><em style="left:37px;bottom:-2px">▼</em><em style="left:1px;top:35px">◀</em><em style="right:1px;top:35px">▶</em><i></i></div>
          <div class="slc-xs">XS1</div>
        </div></div><div class="msn-cap2">SEARCH LIGHT HCU (HSL-1600)</div><button class="msn-btn" data-mact="slpwr" style="width:100%;margin-top:4px">SEARCH LT PWR ON</button><div class="msn-tdata" data-m="sdata"></div></div>
      </div>
      <div class="msn-panel"><h4>SEARCH RADAR — 빠른 단추(메뉴 FNC · MAP 과 같다)</h4><div class="msn-keys">
        <button class="msn-btn" data-mact="rtx">TX</button><button class="msn-btn" data-mact="rmode">MODE</button><button class="msn-btn" data-mact="rcmd">CMD</button>
        <button class="msn-btn" data-mact="rng-">RNG −</button><button class="msn-btn" data-mact="rng+">RNG +</button>
        <button class="msn-btn" data-mact="tilt-">TILT −</button><button class="msn-btn" data-mact="tilt+">TILT +</button>
        <button class="msn-btn" data-mact="gain-">GAIN −</button><button class="msn-btn" data-mact="gain+">GAIN +</button>
        <button class="msn-btn" data-mact="rsec">SCAN</button><button class="msn-btn" data-mact="rfrz">FREEZE</button><button class="msn-btn" data-mact="ronly">R ONLY</button>
        <button class="msn-btn" data-mact="r2eo">EO/IR → 표적</button><button class="msn-btn" data-mact="r2sl">서치라이트 → 표적</button></div>
        <div class="msn-tdata" data-m="tdata"></div></div>
    </div>
  </div>`;
  document.body.appendChild(R);
  _msnEl = R;
  // HCU 누름 · 뗌(EO/IR · 탐색등 · 레이더 조작기)
  const downK = new Map();
  R.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-hcu]');
    if (h) { e.preventDefault(); const k = h.dataset.hcu; downK.set(e.pointerId, ['hcu', k]); hcuPress(k, true); try { h.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); } return; }
    const sl = e.target.closest('[data-slc]');
    if (sl) { e.preventDefault(); const k = sl.dataset.slc; downK.set(e.pointerId, ['slc', k]); slcPress(k, true); try { sl.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); } return; }
    const cl = e.target.closest('[data-cln]');
    if (cl) { e.preventDefault(); const k = cl.dataset.cln; downK.set(e.pointerId, ['cln', k]); clnPress(k, true); try { cl.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); } return; }
    const dv = e.target.closest('[data-dvr]');
    if (dv) { e.preventDefault(); dvrPress(dv.dataset.dvr); return; }
    const d = e.target.closest('[data-dk]');
    if (d) { e.preventDefault(); dispKey(d.dataset.dk); }
  });
  const up = e => { const k = downK.get(e.pointerId); if (!k) return; downK.delete(e.pointerId); if (k[0] === 'hcu') hcuPress(k[1], false); else if (k[0] === 'slc') slcPress(k[1], false); else clnPress(k[1], false); };
  R.addEventListener('pointerup', up); R.addEventListener('pointercancel', up);
  R.addEventListener('click', e => { const b = e.target.closest('[data-mact]'); if (b) msnAct(b.dataset.mact); });
  // 조이스틱(화면) — 끌면 기울기 · 놓으면 가운데
  const stick = (sel, J) => {
    const st = R.querySelector(sel), knob = st.querySelector('i');
    const mv = e => { const r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, m = st.offsetWidth / 2 - 14, sc = (r.width / (st.offsetWidth || 1)) || 1;   // sc — 화면 확대(_mzInit)로 커 보이는 만큼
      let x = (e.clientX - cx) / (m * sc), y = (e.clientY - cy) / (m * sc); const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
      J.x = x; J.y = -y; knob.style.transform = `translate(${x * m * 0.6}px,${y * m * 0.6}px)`; };
    st.addEventListener('pointerdown', e => { if (e.target.closest('[data-slc],[data-hcu]')) return; e.preventDefault(); st.setPointerCapture(e.pointerId); st._on = true; mv(e); });
    st.addEventListener('pointermove', e => { if (st._on) mv(e); });
    const end = () => { st._on = false; J.x = 0; J.y = 0; knob.style.transform = ''; };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  };
  stick('[data-m="stick"]', eo.joy); stick('[data-m="slstick"]', slc.joy);
  // FOCUS 다이얼 — 위아래로 끌기 · 휠
  const dial = (sel, by) => { const fc = R.querySelector(sel); let fy = null;
    fc.addEventListener('pointerdown', e => { fy = e.clientY; fc.setPointerCapture(e.pointerId); });
    fc.addEventListener('pointermove', e => { if (fy === null) return; by((fy - e.clientY) * 0.6); fy = e.clientY; });
    fc.addEventListener('pointerup', () => { fy = null; });
    fc.addEventListener('wheel', e => { e.preventDefault(); by(-e.deltaY * 0.05); }, { passive: false }); };
  dial('[data-m="focus"]', eoFocusBy); dial('[data-m="slfocus"]', d => { hsl.focus = _mClamp(hsl.focus + d * 0.08, HSL.fMin, HSL.fMax); });
  // 레이더 조작기 손잡이 — 휠로 돌린다
  R.querySelector('[data-m="clnknob"]').addEventListener('wheel', e => { e.preventDefault(); clnPress('rot:' + (e.deltaY > 0 ? -1 : 1), true); }, { passive: false });
  // 레이더 화면 — 누른 자리의 표적 지정
  const rc = R.querySelector('.msn-rdr canvas');
  rc.addEventListener('pointerdown', e => {
    if (!rdrCabinOk()) { _rdrGuard('pick'); return; }
    const r = rc.getBoundingClientRect(), G = _rdrGeo(rc.width, rc.height);
    const x = (e.clientX - r.left) * rc.width / r.width - G.ox, y = (e.clientY - r.top) * rc.height / r.height - G.oy;
    rdrPickRB(Math.atan2(x, -y) / _mD, Math.hypot(x, y) / G.R * rdr.rng);
  });
  _mzInit(R);
  dispSet();
  return R;
}
// ══ Vendor 화면 확대 — 두 손가락 벌리기 · 오므리기 · Ctrl+휠(트랙패드 벌리기) · 위 막대 − 100% ＋ ══
//   전탐석은 표시기를 보며 조작하므로 한 번 누르기 · 클릭은 늘 그 자리 장비를 그대로 움직인다(누르기로는 확대하지 않는다)
//   확대한 채 옮기기 — 두 손가락으로 끌기 · 마우스는 빈 바닥(장비가 아닌 곳)을 끌거나 가운데 단추로 끌기
//   몸통(.msn-body)만 옮기고 키운다(transform) — 누른 자리는 화면 좌표로 셈하므로 단추 · 화면 누르기가 그대로 맞는다
const MZ_MAX = 3, MZ_STEP = 1.25;
const mz = { k: 1, tx: 0, ty: 0 };
let _mzSyn = false;                 // 확대가 보내는 가짜 pointercancel(먼저 놓인 손가락이 누르던 장비를 놓게) — 그것은 그냥 지나가게
function _mzBody() { return _msnEl ? _msnEl.querySelector('.msn-body') : null; }
function _mzS(b) { return (b.getBoundingClientRect().width / ((b.offsetWidth || 1) * mz.k)) || 1; }   // 바깥 창이 줄여 보이는 만큼(분할 창)
// 화면 좌표 → 몸통 틀 안 자리(옮김 · 키움 전 틀 기준)
function _mzLocal(b, cx, cy) { const r = b.getBoundingClientRect(), s = _mzS(b); return [(cx - r.left) / s + mz.tx, (cy - r.top) / s + mz.ty]; }
function _mzApply() {
  const b = _mzBody(); if (!b) return;
  const W = b.offsetWidth, H = b.offsetHeight;
  mz.k = Math.max(1, Math.min(MZ_MAX, mz.k || 1));
  if (mz.k < 1.005) { mz.k = 1; mz.tx = 0; mz.ty = 0; }
  else { mz.tx = Math.min(0, Math.max(W - W * mz.k, mz.tx)); mz.ty = Math.min(0, Math.max(H - H * mz.k, mz.ty)); }   // 틀 밖 빈 곳이 보이지 않게
  const t = mz.k > 1 ? `translate(${mz.tx.toFixed(1)}px, ${mz.ty.toFixed(1)}px) scale(${mz.k.toFixed(4)})` : '';
  if (b.style.transform !== t) { b.style.transformOrigin = '0 0'; b.style.transform = t; }
  _msnEl.classList.toggle('mz-on', mz.k > 1);
  const l = _msnEl.querySelector('[data-mact="z0"]'), p = Math.round(mz.k * 100) + '%'; if (l && l.textContent !== p) l.textContent = p;
}
// 화면 자리(cx, cy — 없으면 가운데)를 그대로 둔 채 k 배로
function msnZoomAt(k, cx, cy) {
  const b = _mzBody(); if (!b) return mz.k;
  const p = Number.isFinite(cx) ? _mzLocal(b, cx, cy) : [b.offsetWidth / 2, b.offsetHeight / 2];
  const c = [(p[0] - mz.tx) / mz.k, (p[1] - mz.ty) / mz.k];
  mz.k = Math.max(1, Math.min(MZ_MAX, k)); mz.tx = p[0] - c[0] * mz.k; mz.ty = p[1] - c[1] * mz.k;
  _mzApply(); return mz.k;
}
// 위 막대 단추 — 1 크게 · −1 작게 · 0 원래 크기
function msnZoom(how) { if (!how) { mz.k = 1; _mzApply(); return 1; } return msnZoomAt(mz.k * (how > 0 ? MZ_STEP : 1 / MZ_STEP)); }
function msnZoomGet() { return { k: mz.k, tx: mz.tx, ty: mz.ty }; }
// 마우스로 끌어 옮겨도 되는 빈 바닥인가(장비 · 표시 화면 · 단추가 아닌 곳)
function _mzFloor(t) {
  if (!t || t.nodeType !== 1 || t.closest('button, input, select, textarea, a[href], canvas, .msn-cell, [data-hcu], [data-slc], [data-cln], [data-dvr], [data-dk], [data-mact]')) return false;
  try { const c = getComputedStyle(t).cursor; return c === 'auto' || c === 'default'; } catch (e) { return false; }
}
function _mzInit(R) {
  const b = R.querySelector('.msn-body'); if (!b) return;
  const T = new Map();              // 몸통 위 손가락 — pointerId → { x, y, t(누른 것), live(장비에 닿았나) }
  let pin = null, drag = null, quietT = 0;
  const inBody = t => !!(t && t.closest && t.closest('.msn-body'));
  const stop = e => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  const two = () => { const v = [...T.values()]; return [v[0], v[1]]; };
  const pinStart = () => {
    // 먼저 놓인 손가락이 누르던 장비(HCU 키 · 조이스틱 · 지도 끌기)는 놓는다 — 벌리는 동안 움직이지 않게
    T.forEach((v, id) => {
      if (!v.live) return; v.live = false;
      _mzSyn = true; try { v.t.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true })); } catch (e) { _swallow(e); } _mzSyn = false;
    });
    const [a, c] = two(), p = _mzLocal(b, (a.x + c.x) / 2, (a.y + c.y) / 2);
    pin = { d0: Math.hypot(a.x - c.x, a.y - c.y) || 1, k0: mz.k, c: [(p[0] - mz.tx) / mz.k, (p[1] - mz.ty) / mz.k] };
  };
  const pinMove = () => {
    const [a, c] = two(), p = _mzLocal(b, (a.x + c.x) / 2, (a.y + c.y) / 2);
    mz.k = Math.max(1, Math.min(MZ_MAX, pin.k0 * Math.hypot(a.x - c.x, a.y - c.y) / pin.d0));
    mz.tx = p[0] - pin.c[0] * mz.k; mz.ty = p[1] - pin.c[1] * mz.k; _mzApply();
  };
  R.addEventListener('pointerdown', e => {
    if (_mzSyn || !inBody(e.target)) return;
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      T.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.target, live: T.size === 0 });
      if (T.size >= 2) { stop(e); if (!pin) pinStart(); }    // 둘째 손가락은 장비를 누르지 않는다
      return;
    }
    // 마우스 — 확대한 채 가운데 단추(어디서나) · 왼쪽 단추(빈 바닥)로 끌면 옮긴다
    if (mz.k > 1 && (e.button === 1 || (e.button === 0 && _mzFloor(e.target)))) {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: mz.tx, ty: mz.ty, s: _mzS(b), on: e.button === 1 };
      if (e.button === 1) { stop(e); R.classList.add('mz-pan'); }
    }
  }, true);
  R.addEventListener('pointermove', e => {
    if (_mzSyn) return;
    const v = T.get(e.pointerId);
    if (v) { v.x = e.clientX; v.y = e.clientY; if (pin) pinMove(); if (pin || !v.live) stop(e); return; }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.hypot(dx, dy) > 5) { drag.on = true; R.classList.add('mz-pan'); }
    if (drag.on) { mz.tx = drag.tx + dx / drag.s; mz.ty = drag.ty + dy / drag.s; _mzApply(); stop(e); }
  }, true);
  const end = e => {
    if (_mzSyn) return;
    const v = T.get(e.pointerId);
    if (v) { T.delete(e.pointerId); if (!v.live) { stop(e); quietT = performance.now(); } if (T.size < 2) pin = null; return; }
    if (drag && e.pointerId === drag.id) { if (drag.on) { stop(e); quietT = performance.now(); } drag = null; R.classList.remove('mz-pan'); }
  };
  R.addEventListener('pointerup', end, true); R.addEventListener('pointercancel', end, true);
  // 벌리기 · 끌어 옮기기에 쓴 손가락 뒤의 click 은 버린다(장비 단추가 눌리지 않게)
  R.addEventListener('click', e => { if (performance.now() - quietT < 350 && inBody(e.target)) stop(e); }, true);
  R.addEventListener('auxclick', e => { if (e.button === 1 && inBody(e.target)) e.preventDefault(); }, true);
  // 두 손가락이면 브라우저가 화면을 밀거나 키우지 않게(휴대폰 · 태블릿)
  const tg = e => { if (e.touches && e.touches.length >= 2 && inBody(e.target) && e.cancelable) e.preventDefault(); };
  R.addEventListener('touchstart', tg, { passive: false }); R.addEventListener('touchmove', tg, { passive: false });
  R.addEventListener('gesturestart', e => { if (inBody(e.target)) e.preventDefault(); });   // iPhone · iPad Safari
  // Ctrl(⌘)+휠 · 트랙패드 벌리기 — 가리킨 자리를 중심으로(휠만 돌리면 종전처럼 장비 · 지도 · 칸 밀기)
  R.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey) || !inBody(e.target)) return;
    stop(e);
    msnZoomAt(mz.k * Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 16 : 1))) * 0.004), e.clientX, e.clientY);
  }, { capture: true, passive: false });
  try { new ResizeObserver(() => { if (mz.k > 1) _mzApply(); }).observe(b); } catch (e) { _swallow(e); }
  _mzApply();
}
