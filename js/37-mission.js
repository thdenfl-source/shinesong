'use strict';
// ══════════════════════════════════════════════════════
// 37-mission.js — 흰수리 전탐석(전술 임무 조작석 · MISSION CONSOLE)
//   (나눈 조각: 37a-dvr.js 녹화기 · 37b-msnview.js 조작기 · 영상 · 지도 칸 · Vendor 창 — 이 파일 바로 뒤에 차례로 읽힌다)
//
// 흰수리(aw189 갈래)면 창 위 탭 'Vendor' 로 이 화면을 어느 창(분할 창 · Simple 위 막대)에나 띄운다(07-sim.js applyPanels → msnPanelSync).
// 기체는 흰수리 그대로 난다(비행계획 · 자동비행 · 교관 창) — 전탐석은 그 위에서 세 장비를 다룬다.
//   ① EO/IR 터릿(FLIR) — 3D 지형 위에 터릿 시선(방위 · 고각)과 화각으로 그린 영상 + MFD 오버레이
//      센서 EOW(광각 연속 줌) · EON(협각 단계 줌 · DL/LL) · IR(열영상 WHT/BLK) · 전자 줌 1 · 1.5 · 2 · 4X
//      조종 MAN(수동 rate) · AID(지면 고정 보조) · AUTO(지리 좌표 고정) · AVT(자동영상추적) · SLEW(표적 · POI 지향) · FWD · STOW
//      LRF(1회 · 2초 누름 연속) · LASER(ARMED 일 때) · GEO FOCUS · FOCUS · SENS · OFFSET · FILTER · SCENE · IR CAL · POL
//   ② SAR 해상 수색 레이더 — PPI(2.5초에 한 바퀴) · 거리 2~40NM · 이득 · 해면 반사 억제(STC) · 우천 억제(FTC) · HUP/NUP
//      표적(선박 · 함정 · 요구조자 · 항공기)을 누르면 지정 → 침로 · 속력(추적) → EO/IR · 서치라이트를 그리로
//   ③ 탐조등 HSL-1600 · HCU(FLM 5.22) — 수동 · AUTO(EO/IR 연동 SLASS) · 레이더 표적 연동 · VIS/IR · 빔폭 · INIT/STOW
// 조작기(HCU) — 교범 그림(면판 17개 · 상부 버튼 14개)대로 화면에 그렸고, 조이스틱 버튼에도 배정할 수 있다(12-joystick.js).
// 기준: KUH-1CG 비행교범(FLM 5.17) · 계통설명교범(SDS 23-71-00) — EO/IR HCU · MFD 오버레이 요약
// 3D 전탐석 콘솔 모형은 사진을 받은 뒤 얹는다(지금은 MFD 테두리 · 콘솔 판 모양).
// ══════════════════════════════════════════════════════
const MSN_ON = typeof acIs === 'function' && (acIs('aw189') || acIs('cn235'));   // 흰수리 · CN-235 면 Vendor 창(전탐석 · CN-235 는 전술 임무 콘솔)이 있다
const EO_ON = typeof acIs === 'function' && acIs('aw189');   // 흰수리 갈래 — EO/IR 영상은 조종석 SYSTEM 창에도 나온다
const MSN_RE = 6371000 * 4 / 3;                     // 대기 굴절을 넣은 지구 반지름(m) — 시선 · 레이더 수평선
const _mD = Math.PI / 180;
const _mClamp = (v, a, b) => Math.max(a, Math.min(b, v));
function _mGndFt(lat, lon) { let f = null; try { f = terrainFtAt(lat, lon); } catch (e) { f = null; } return Number.isFinite(f) ? f : 0; }
// 지도 시점을 옮긴다 — 그대로면 손대지 않는다(jumpTo 는 같은 자리여도 지도를 다시 그려, 기체가 멈춰 있어도 초당 10번 넘게 그렸다)
//   live — 시점 말고도 그림이 바뀌는 지도(EO/IR — 탐조등 빛 · 움직이는 선박 · 요구조자): live 값(탐조등 · 환경)이 바뀌면 곧바로,
//          그대로여도 초당 4번은 다시 그린다(종전 초당 20번)
function _mJump(map, o, live, dyn = true) {
  const key = JSON.stringify(o, (k, v) => typeof v === 'number' ? +v.toFixed(6) : v) + (live === undefined ? '' : '|' + live), now = performance.now();
  if (typeof gl3dSlowSkip === 'function' && gl3dSlowSkip(map, now)) return;   // 3D 화면이 많이 떠 있으면 보조 화면은 초당 4번(64-gl3d.js)
  if (map._mJumpKey === key) {
    if (live !== undefined && dyn && now - (map._mRepT || 0) > 250) { map._mRepT = now; try { map.jumpTo(o); } catch (e) { _swallow(e); } }   // (다시 그리기만으로는 탐조등 빛 · 지형이 덜 따라와 시점을 다시 건다)
    return;
  }
  map._mJumpKey = key; map._mRepT = now;
  map.jumpTo(o);
}
// 시점이 그대로여도 그림이 움직이는가 — 탐조등이 켜졌거나 · 선박 · 요구조자 · 교통이 있거나 · 비행 중
function _eoDyn() {
  try { return !!(hsl.lit || msnVsl.length || (typeof S !== 'undefined' && S.running) || (typeof sar !== 'undefined' && sar.on) || (typeof traffic !== 'undefined' && traffic.length)); } catch (e) { return true; }
}
// EO/IR 지도 그림에 들어가는 것 — 탐조등 · 환경(시간대 · 시정 · NVG)
function _eoLiveKey() {
  let e = ''; try { if (typeof env !== 'undefined') e = [env.tod, env.vis, env.nvg, env.rain].join(','); } catch (er) { _swallow(er); }
  return [hsl.lit ? 1 : 0, hsl.ir ? 1 : 0, Math.round(hsl.az), Math.round(hsl.el), Math.round(hsl.focus * 10), e].join(',');
}
function _mWater(lat, lon) { try { const m = _tcElev(lat, lon); return m == null || m <= 1; } catch (e) { return true; } }
function _mAltM() { return Math.max(0, Number(S.alt) || 0) * 0.3048; }

// ══ ① EO/IR 터릿 ══
const EO_SENSORS = ['EOW', 'EON', 'IR'];
const EO_FOV = { EOW: [30, 1.6], EON: [1.2, 0.6, 0.3], IR: [25, 8, 2.4, 0.8] };   // EOW: 연속 줌(넓게 ~ 좁게) · EON · IR: 단계(가로 화각 °)
const EO_EZ = [1, 1.5, 2, 4];
const EO_GATES = ['SMALL', 'MEDIUM', 'LARGE', 'X-LARGE'], EO_GATE_K = { SMALL: 0.06, MEDIUM: 0.1, LARGE: 0.16, 'X-LARGE': 0.25 };   // 화면 너비 몫
const EO_ALGS = ['CENT', 'COR-M', 'COR-A', 'SCENE'];
const EO_FILTS = ['CLR', 'LP', 'XLP', 'ND'];
const EO_SCENES = ['NORM', 'HAZE', 'LOW CON', 'HIGH CON'];
const EO_RATE = 40;                                  // 조이스틱 끝까지 — 넓은 화각에서 °/s
const EO_DRIVE = 60;                                 // 자동 구동(FWD · STOW · SLEW · 고정) °/s
const LRF_MAX_M = 20000;
const eo = {
  pwr: true, mode: 'FWD', sensor: 'EOW', ll: false, fovW: 30, step: { EON: 0, IR: 0 }, ez: 1, pol: 'WHT',
  gate: 'LARGE', irGate: 'LARGE', alg: 'CENT', trk: 'IDLE', trkT: 0, lock: null, az: 0, el: -5, fwd: { az: 0, el: -5 },
  aid: false, zmulti: true, imgAuto: true, filt: 'LP', sens: 50, off: 50, scene: 'NORM', focus: 50, geo: true, geoTrim: 0,
  lrf: { st: 'OFF', rng: null, t: 0, cont: false, pt: null, contT: 0 }, laserArm: false, laserFire: false, cal: 0,
  poi: -1, slewTgt: null, menu: false, menuI: 0, pip: 'OFF', ctrl: 'OPR', tx: false, units: 'NM', joy: { x: 0, y: 0 }, hold: {}, holdT: {},
};
function eoFovBase() { return eo.sensor === 'EOW' ? eo.fovW : EO_FOV[eo.sensor][eo.step[eo.sensor]]; }
function eoFov() { return eoFovBase() / eo.ez; }                                    // 가로 화각(°)

// 시선(방위 az: 기수 기준 · 고각 el: 수평 기준)이 땅 · 바다에 닿는 자리 — 굴절 지구 · 지형
const _losC = { k: '', t: 0, v: null };
function eoLosPoint(az = eo.az, el = eo.el) {
  if (!(el < -0.05)) return null;
  const key = `${az.toFixed(3)},${el.toFixed(3)},${S.lat.toFixed(6)},${S.lon.toFixed(6)},${Math.round(S.alt)},${S.hdg.toFixed(2)}`, now = performance.now();
  if (_losC.k === key && now - _losC.t < 200) return _losC.v;
  const v = _eoLos(az, el); _losC.k = key; _losC.t = now; _losC.v = v;
  return v;
}
function _eoLos(az, el) {
  const brg = normA(S.hdg + az), h0 = _mAltM(), t = Math.tan(-el * _mD);
  const above = d => { const [la, lo] = destPoint(S.lat, S.lon, brg, d / 1852); return { la, lo, dh: h0 - d * t - (_mGndFt(la, lo) * 0.3048 - d * d / (2 * MSN_RE)) }; };
  let a = 0, d = 15;
  for (let i = 0; i < 160 && d < 80000; i++) {
    const p = above(d);
    if (p.dh <= 0) {
      let lo = a, hi = d, q = p;
      for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2, r = above(m); if (r.dh <= 0) { hi = m; q = r; } else lo = m; }
      const g = _mGndFt(q.la, q.lo) * 0.3048, hd = hi;
      return { lat: q.la, lon: q.lo, hM: g, rng: Math.hypot(hd, h0 - g), gnd: hd };
    }
    a = d; d *= 1.07;
  }
  return null;
}
// 기체에서 그 자리(높이 hM)를 보는 터릿 각
function eoAngTo(lat, lon, hM) {
  const d = distance(S.lat, S.lon, lat, lon) * 1852, brg = bearing(S.lat, S.lon, lat, lon);
  const dh = (hM || 0) - d * d / (2 * MSN_RE) - _mAltM();
  return { az: normAS(brg - S.hdg), el: Math.atan2(dh, Math.max(1, d)) / _mD, rng: Math.hypot(d, dh), brg };
}
function _eoDrive(az, el, dt, rate = EO_DRIVE) {
  const da = normAS(az - eo.az), de = el - eo.el, m = rate * dt;
  eo.az = normAS(eo.az + _mClamp(da, -m, m)); eo.el = _mClamp(eo.el + _mClamp(de, -m, m), -90, 20);
  return Math.abs(da) < 0.05 && Math.abs(de) < 0.05;
}
// 고정 대상(lock) — { kind: 'geo', lat, lon, hM } 또는 { kind: 'obj', id }
function eoLockPos(L = eo.lock) {
  if (!L) return null;
  if (L.kind === 'geo') return L;
  const c = msnContacts().find(x => x.id === L.id);
  return c ? { lat: c.lat, lon: c.lon, hM: c.hM, obj: c } : null;
}
function _eoGeoHere() { const p = eoLosPoint(); return p ? { kind: 'geo', lat: p.lat, lon: p.lon, hM: p.hM } : null; }
// 지금 LOS 가 가리키는 자리(고정 대상이 있으면 그 자리)
function eoAimPoint() { return eoLockPos() || eoLosPoint(); }

// 게이트 안의 물체(시선에서 게이트 반폭 안 · 가장 가까운 것)
function eoObjInGate() {
  const half = EO_GATE_K[eo.gate] * eoFov() / 2;
  let best = null, bd = half;
  for (const c of msnContacts()) {
    const a = eoAngTo(c.lat, c.lon, c.hM);
    if (a.rng > 30000) continue;
    const off = Math.hypot(normAS(a.az - eo.az) * Math.cos(eo.el * _mD), a.el - eo.el);
    if (off < bd) { bd = off; best = c; }
  }
  return best;
}

// ── HCU 조작 — 키(data-hcu) 하나의 누름 · 뗌 ──
const HCU_HOLD = ['zoom:up', 'zoom:dn', 'sens:up', 'sens:dn', 'off:up', 'off:dn', 'focus:up', 'focus:dn'];
function hcuPress(k, down) {
  const now = performance.now();
  if (down) { eo.holdT[k] = now; if (HCU_HOLD.includes(k)) eo.hold[k] = true; }
  else { delete eo.hold[k]; }
  const held = down ? 0 : (now - (eo.holdT[k] || now)) / 1000;
  if (!down) delete eo.holdT[k];
  try { _hcuAct(k, down, held); } catch (e) { _swallow(e); }
  msnRenderHcu();
}
function _hcuAct(k, down, held) {
  if (k === 'pwr') { if (down) { eo.pwr = !eo.pwr; if (!eo.pwr) { eo.lrf.st = 'OFF'; eo.lrf.cont = false; eo.laserFire = false; eo.trk = 'IDLE'; eo.lock = null; } else { eo.mode = 'FWD'; } _mNote(`EO/IR 전원 ${eo.pwr ? 'ON' : 'OFF'}`); } return; }
  if (!eo.pwr) return;
  // 메뉴가 열려 있으면 ZOOM 은 커서 · SENS 는 값 바꾸기(교범 Table 2 ①⑪)
  if (eo.menu && down && (k === 'zoom:up' || k === 'zoom:dn')) { delete eo.hold[k]; eo.menuI = (eo.menuI + (k === 'zoom:up' ? -1 : 1) + MSN_MENU.length) % MSN_MENU.length; return; }
  if (eo.menu && down && (k === 'sens:up' || k === 'sens:dn')) { delete eo.hold[k]; MSN_MENU[eo.menuI].set(k === 'sens:up' ? 1 : -1); return; }
  switch (k) {
    case 'vic:up': if (down) { const i = EO_SENSORS.indexOf(eo.sensor); eo.sensor = EO_SENSORS[(i + 1) % 3]; eo.ez = 1; } break;
    case 'vic:dn': if (down && eo.sensor === 'EON') eo.ll = !eo.ll; else if (down) eo.sensor = eo.sensor === 'IR' ? 'EOW' : 'IR'; break;   // SVIC — EON 이면 주광 · 저광 전환
    case 'avtg:up': if (down) eo.gate = EO_GATES[(EO_GATES.indexOf(eo.gate) + 1) % EO_GATES.length]; break;
    case 'avtg:dn': if (down) eo.alg = EO_ALGS[(EO_ALGS.indexOf(eo.alg) + 1) % EO_ALGS.length]; break;
    case 'steer:up': if (down) { eo.lock = _eoGeoHere(); eo.mode = eo.lock ? 'AUTO' : 'MAN'; eo.trk = 'IDLE'; } break;                // AUTO — 지금 보는 땅 · 바다 자리를 지리 좌표로 고정
    case 'steer:dn': if (down) { eo.mode = 'MAN'; eo.trk = 'IDLE'; eo.lock = null; eo.aid = false; eo.slewTgt = null; } break;      // MANUAL — 다른 모드를 모두 멈춘다
    case 'aid:up': if (down) { eo.aid = !eo.aid; if (eo.aid && eo.mode === 'MAN') eo.lock = _eoGeoHere(); } break;
    case 'aid:dn': if (down) eo.zmulti = !eo.zmulti; break;
    case 'slew:up': if (down) eoSlewPoi(); break;
    case 'slew:dn':
      if (down) { eo.mode = 'FWD'; eo.trk = 'IDLE'; eo.lock = null; eo.slewTgt = null; }
      else if (held >= 2) { eo.fwd = { az: eo.az, el: eo.el }; _mToast(`EO/IR — 새 전방 위치 ${eo.az.toFixed(1)}° · ${eo.el.toFixed(1)}°`); }
      break;
    case 'img:up': if (down) eo.imgAuto = !eo.imgAuto; break;
    case 'img:dn': if (down && eo.sensor !== 'IR') eo.filt = EO_FILTS[(EO_FILTS.indexOf(eo.filt) + 1) % EO_FILTS.length]; break;
    case 'pip:up': if (down) eo.pip = eo.pip === 'OFF' ? 'RDR' : 'OFF'; break;
    case 'pip:dn': if (down) eo.pip = eo.pip === 'OFF' ? 'RDR' : 'OFF'; break;
    case 'avt':
      if (down) {
        if (eo.mode !== 'AVT') { eo.mode = 'AVT'; eo.trk = 'ACQ'; eo.lock = _eoGeoHere(); eo.slewTgt = null; }
        else if (eo.trk === 'ACQ' || eo.trk === 'COAST') eoAvtLock();
        else if (eo.trk === 'LOCKED') { eo.trk = 'ACQ'; eo.lock = _eoGeoHere(); }
      } else if (held >= 1.5 && eo.mode === 'AVT') { eo.mode = 'MAN'; eo.trk = 'IDLE'; eo.lock = null; }
      break;
    case 'menu': if (down) { eo.menu = !eo.menu; } break;
    case 'laser': if (eo.laserArm) { eo.laserFire = down; if (down) _mNote('레이저 조사(LASER) — 발사'); } else if (down) _mToast('LASER — ARMED 가 아닙니다(MENU → LASER ARM)'); break;
    case 'geo': if (down) { eo.geo = !eo.geo; eo.geoTrim = 0; } break;
    case 'map': if (down) eoNextPoi(); break;
    case 'ez': if (down) eo.ez = EO_EZ[(EO_EZ.indexOf(eo.ez) + 1) % EO_EZ.length]; break;
    case 'irgate': if (down) eo.irGate = EO_GATES[(EO_GATES.indexOf(eo.irGate) + 1) % EO_GATES.length]; break;
    case 'stow': if (down) { eo.mode = 'STOW'; eo.trk = 'IDLE'; eo.lock = null; eo.slewTgt = null; eo.lrf.cont = false; } break;
    case 'scene': if (down) eo.scene = EO_SCENES[(EO_SCENES.indexOf(eo.scene) + 1) % EO_SCENES.length]; break;
    case 'ircal': if (down && eo.sensor === 'IR') eo.cal = 1.5; break;
    case 'pol': if (down) eo.pol = eo.pol === 'WHT' ? 'BLK' : 'WHT'; break;
    case 'ctrl': if (down) eo.ctrl = eo.ctrl === 'OPR' ? 'PLT' : 'OPR'; break;
    case 'tx': if (down) eo.tx = !eo.tx; break;
    case 'lrf':
      if (down) { if (eo.lrf.cont) { eo.lrf.cont = false; eo.lrf.st = eo.lrf.rng ? 'VALID' : 'READY'; } else eoLrfFire(); }
      else if (held >= 2) { eo.lrf.cont = true; eo.lrf.contT = 0; _mNote('LRF 연속 측정'); }
      break;
    case 'aux': if (down) srchMode(srch.mode === 'EO' ? 'MAN' : 'EO'); break;                                       // AUX — 서치라이트를 EO/IR 시선에 연동 · 풀기
  }
}
// AVT 잠금 — 게이트 안에 물체가 있으면 그것을 쫓고, 없으면(또는 SCENE) 그 자리를 붙든다
function eoAvtLock() {
  const o = eo.alg === 'SCENE' ? null : eoObjInGate();
  if (o) { eo.lock = { kind: 'obj', id: o.id }; eo.trk = 'LOCKED'; _mNote(`AVT 잠금 — ${o.name} (${o.id})`); return true; }
  const g = _eoGeoHere();
  if (g) { eo.lock = g; eo.trk = 'LOCKED'; return true; }
  eo.trk = 'ACQ'; return false;
}
function eoLrfFire() {
  if (!eo.pwr || eo.mode === 'STOW') return;
  eo.lrf.st = 'RANGING'; eo.lrf.t = 0.35;
}
function _eoLrfResult() {
  const p = eoAimPoint();
  const a = p ? eoAngTo(p.lat, p.lon, p.hM) : null;
  if (!a || a.rng > LRF_MAX_M) { eo.lrf.st = 'FAIL'; eo.lrf.rng = null; eo.lrf.pt = null; return; }
  eo.lrf.st = 'VALID'; eo.lrf.rng = a.rng; eo.lrf.pt = { lat: p.lat, lon: p.lon, hM: p.hM };
}
// POI — 레이더 지정 표적 · 표적들 · SAR 기준점 · 함정 · 비행계획 지점(MAP 버튼으로 차례로)
function eoPoiList() {
  const out = [];
  const t = rdr.tgt && msnContacts().find(c => c.id === rdr.tgt);
  if (t) out.push({ id: t.id, name: `RDR ${t.id}`, obj: t.id });
  for (const c of msnContacts()) if (!t || c.id !== t.id) out.push({ id: c.id, name: `${c.id} ${c.name}`, obj: c.id });
  try { (S.wps || []).forEach((w, i) => { if (w && Number.isFinite(w.lat)) out.push({ id: 'WP' + i, name: w.ident || ('WP' + (i + 1)), lat: w.lat, lon: w.lon, hM: _mGndFt(w.lat, w.lon) * 0.3048 }); }); } catch (e) { _swallow(e); }
  return out;
}
function eoNextPoi() { const L = eoPoiList(); if (!L.length) { eo.poi = -1; _mToast('POI 가 없습니다'); return; } eo.poi = (eo.poi + 1) % L.length; _mToast(`POI ${L[eo.poi].name} — SLEW 로 지향`); }
function eoSlewPoi() {
  const L = eoPoiList();
  const p = L[eo.poi] || L[0];
  if (!p) { _mToast('POI 가 없습니다 — 레이더 표적을 지정하거나 MAP 으로 고르십시오'); return; }
  eoSlewTo(p.obj ? { kind: 'obj', id: p.obj } : { kind: 'geo', lat: p.lat, lon: p.lon, hM: p.hM });
}
function eoSlewTo(L) { if (!eo.pwr) return; eo.slewTgt = L; eo.mode = 'SLEW'; eo.trk = 'IDLE'; eo.lock = null; }

function eoStep(dt) {
  if (eo.cal > 0) eo.cal = Math.max(0, eo.cal - dt);
  if (!eo.pwr) return;
  // 누르고 있는 스위치 — ZOOM(EOW 는 연속 · 나머지는 한 단계씩) · SENS · OFFSET · FOCUS
  const H = eo.hold, rep = k => { const t0 = eo.holdT[k]; if (!t0) return false; const n = Math.floor((performance.now() - t0) / 350); if (n !== (eo['_r' + k] === undefined ? -1 : eo['_r' + k])) { eo['_r' + k] = n; return true; } return false; };
  if (H['zoom:up'] || H['zoom:dn']) {
    const zin = !!H['zoom:up'];
    if (eo.sensor === 'EOW') eo.fovW = _mClamp(eo.fovW * Math.pow(zin ? 0.55 : 1.8, dt), EO_FOV.EOW[1], EO_FOV.EOW[0]);
    else if (rep(zin ? 'zoom:up' : 'zoom:dn')) { const n = EO_FOV[eo.sensor].length; eo.step[eo.sensor] = _mClamp(eo.step[eo.sensor] + (zin ? 1 : -1), 0, n - 1); }
  } else { delete eo['_rzoom:up']; delete eo['_rzoom:dn']; }
  if (H['sens:up']) eo.sens = Math.min(100, eo.sens + 30 * dt); if (H['sens:dn']) eo.sens = Math.max(0, eo.sens - 30 * dt);
  if (H['off:up']) eo.off = Math.min(100, eo.off + 30 * dt); if (H['off:dn']) eo.off = Math.max(0, eo.off - 30 * dt);
  const fd = (H['focus:up'] ? 1 : 0) - (H['focus:dn'] ? 1 : 0);
  if (fd) { if (eo.geo) eo.geoTrim = _mClamp(eo.geoTrim + fd * 40 * dt, -99, 99); else eo.focus = _mClamp(eo.focus + fd * 25 * dt, 0, 100); }

  // 조이스틱(화면 HCU + 실제 조종 장치)
  let jx = eo.joy.x, jy = eo.joy.y;
  const pj = _msnJoyAxes(); if (pj) { jx += pj.x; jy += pj.y; }
  jx = _mClamp(jx, -1, 1); jy = _mClamp(jy, -1, 1);
  const moving = Math.hypot(jx, jy) > 0.04;
  const rate = EO_RATE * (eo.zmulti ? _mClamp(eoFov() / 30, 0.015, 1) : 1);
  const sh = v => Math.sign(v) * v * v;
  const nudge = () => { eo.az = normAS(eo.az + sh(jx) * rate * dt / Math.max(0.2, Math.cos(eo.el * _mD))); eo.el = _mClamp(eo.el + sh(jy) * rate * dt, -90, 20); };
  if (moving && (eo.mode === 'FWD' || eo.mode === 'STOW' || eo.mode === 'SLEW')) { eo.mode = 'MAN'; eo.slewTgt = null; eo.lock = eo.aid ? _eoGeoHere() : null; }
  if (moving && eo.mode === 'AVT' && eo.trk === 'LOCKED') { eo.trk = 'ACQ'; eo.lock = null; }

  switch (eo.mode) {
    case 'STOW': _eoDrive(180, 0, dt); break;
    case 'FWD': _eoDrive(eo.fwd.az, eo.fwd.el, dt); break;
    case 'SLEW': {
      const p = eoLockPos(eo.slewTgt);
      if (!p) { eo.mode = 'MAN'; eo.slewTgt = null; break; }
      const a = eoAngTo(p.lat, p.lon, p.hM); _eoDrive(a.az, a.el, dt);
      break;
    }
    case 'AUTO': case 'AVT': {
      // 지리 고정 · 추적 — 조이스틱으로 그 자리를 옮긴다(AUTO AID)
      if (moving) { nudge(); if (eo.mode === 'AUTO' || eo.trk === 'ACQ') eo.lock = _eoGeoHere(); break; }
      const p = eoLockPos();
      if (eo.mode === 'AVT' && eo.trk === 'LOCKED' && eo.lock && eo.lock.kind === 'obj' && !p) { eo.trk = 'COAST'; eo.trkT = 2; eo.lock = _eoGeoHere(); break; }
      if (eo.trk === 'COAST') { eo.trkT -= dt; if (eo.trkT <= 0) { eo.trk = 'ACQ'; } }
      if (p) { const a = eoAngTo(p.lat, p.lon, p.hM); _eoDrive(a.az, a.el, dt, 120); }
      break;
    }
    default: {   // MAN — rate 수동 조종(AID 면 지면에 붙들어 기체가 움직여도 그 자리를 본다)
      if (moving) { nudge(); if (eo.aid) eo.lock = _eoGeoHere(); }
      else if (eo.aid) { const p = eoLockPos(); if (p) { const a = eoAngTo(p.lat, p.lon, p.hM); _eoDrive(a.az, a.el, dt, 120); } else eo.lock = _eoGeoHere(); }
    }
  }
  // LRF
  const L = eo.lrf;
  if (L.st === 'RANGING') { L.t -= dt; if (L.t <= 0) _eoLrfResult(); }
  if (L.cont) { L.contT -= dt; if (L.contT <= 0) { L.contT = 1; _eoLrfResult(); } }
}

// ══ 레이더 · 표적 ══
// 선박 표적(연습용) — 전탐석 위 막대 '표적 생성'(또는 교관이) 둘레 바다에 띄운다
const VSL_TYPES = [
  { t: '어선', len: 22, spd: [0, 8], rcs: 12 }, { t: '소형선', len: 9, spd: [0, 14], rcs: 6 },
  { t: '화물선', len: 120, spd: [9, 15], rcs: 28 }, { t: '고속단정', len: 12, spd: [18, 32], rcs: 7 },
];
const msnVsl = [];
let _vslSeq = 0;
// AIS — 선박 자동식별(VHF) — 화물선은 늘 · 어선 70% · 소형선 40% · 고속단정 10% 만 켜고 있다.
//   AIS 가 없는데 레이더에 잡히는 배는 'NO AIS'(불법 조업 · 밀입국 의심 — 해상 단속 연습)로 따로 보인다.
//   요구조자는 AIS-SART(MMSI 970…)를 켜 둔 것으로 본다(레이더 SART 응답과 같은 자리) · 함정도 AIS 를 켠다
//   지도 겹(CH4 항법지도 · 2D 지도)과 레이더 표적 꼬리표 · 지정 표적 정보(TGT)에 같은 표적으로 나온다 — 받는 거리 AIS_NM
const AIS_P = { 화물선: 1, 어선: 0.7, 소형선: 0.4, 고속단정: 0.1 }, AIS_NM = 30;
const AIS_NAMES = ['HANRA', 'SAMHO', 'DONGBANG', 'GEUMSEONG', 'DAEHAN', 'BADA', 'HAEWOO', 'JEJU', 'SEONGJIN', 'MIRAE'];
const ais = { map: false };
function _aisMake(ty) {
  if (Math.random() >= (AIS_P[ty] ?? 0.5)) return null;
  return { mmsi: '440' + String(Math.floor(100000 + Math.random() * 899999)), name: `${AIS_NAMES[Math.floor(Math.random() * AIS_NAMES.length)]} ${1 + Math.floor(Math.random() * 309)}` };
}
// 2D 지도(leaflet) 겹 — 2초마다 새로 그린다
let _aisLayer = null;
function aisMapSync() {
  try {
    if (typeof L === 'undefined' || typeof leafMap === 'undefined') return;
    if (!ais.map) { if (_aisLayer) { leafMap.removeLayer(_aisLayer); _aisLayer = null; } return; }
    if (!_aisLayer) _aisLayer = L.layerGroup().addTo(leafMap);
    _aisLayer.clearLayers();
    for (const c of aisTargets()) {
      const col = c.ais.sart ? '#ff4040' : '#3dff7a';
      L.circleMarker([c.lat, c.lon], { radius: c.ais.sart ? 7 : 5, color: col, weight: 2, fillOpacity: 0.25 })
        .bindTooltip(`${aisLabel(c)}<br>MMSI ${c.ais.mmsi}${c.spd > 0.5 ? `<br>${fmtA(c.hdg || 0)}° ${c.spd.toFixed(0)}kt` : ''}`, { direction: 'right' }).addTo(_aisLayer);
    }
  } catch (e) { _swallow(e); }
}
setInterval(() => { if (ais.map) aisMapSync(); }, 2000);
// 지금 받는 AIS(거리 안) — 레이더와 같은 id 로
function aisTargets() {
  const out = [];
  for (const c of msnContacts()) {
    if (!c.ais) continue;
    const nm = distance(S.lat, S.lon, c.lat, c.lon); if (nm > AIS_NM) continue;
    out.push(Object.assign({ nm }, c));
  }
  return out;
}
function aisLabel(c) { return c && c.ais ? `${c.ais.sart ? 'AIS-SART' : 'AIS'} ${c.ais.name}` : 'NO AIS'; }
function msnSpawn(n = 6, opts = {}) {
  let made = 0;
  for (let i = 0; i < n * 12 && made < n; i++) {
    const brg = opts.brg != null ? opts.brg : Math.random() * 360, nm = opts.nm != null ? opts.nm : 2 + Math.random() * 10;
    const [la, lo] = destPoint(S.lat, S.lon, brg, nm);
    if (!opts.anywhere && !_mWater(la, lo)) continue;
    const ty = opts.type ? VSL_TYPES.find(v => v.t === opts.type) || VSL_TYPES[0] : VSL_TYPES[Math.floor(Math.random() * VSL_TYPES.length)];
    msnVsl.push({ id: 'V' + (++_vslSeq), name: ty.t, lat: la, lon: lo, hdg: opts.hdg != null ? opts.hdg : Math.random() * 360,
      spd: opts.spd != null ? opts.spd : ty.spd[0] + Math.random() * (ty.spd[1] - ty.spd[0]), len: ty.len, rcs: ty.rcs, turnT: 20 + Math.random() * 60,
      ais: opts.ais !== undefined ? opts.ais : _aisMake(ty.t) });
    made++;
  }
  return made;
}
function msnVslClear() { msnVsl.length = 0; if (rdr.tgt && /^V/.test(rdr.tgt)) rdr.tgt = null; }
function _vslStep(dt) {
  for (const v of msnVsl) {
    v.turnT -= dt;
    if (v.turnT <= 0) { v.turnT = 30 + Math.random() * 90; if (v.spd < 16) v.hdg = normA(v.hdg + (Math.random() - 0.5) * 70); }
    if (v.spd > 0.1) {
      const [la, lo] = destPoint(v.lat, v.lon, v.hdg, v.spd * dt / 3600);
      if (_mWater(la, lo)) { v.lat = la; v.lon = lo; } else { v.hdg = normA(v.hdg + 150); }
    }
  }
}
// 레이더 · EO/IR 가 볼 수 있는 것 — 선박 표적 · 함정 · 요구조자 · 항공기
function msnContacts() {
  const out = [];
  for (const v of msnVsl) out.push({ id: v.id, kind: 'vsl', name: v.name, lat: v.lat, lon: v.lon, hM: 0, len: v.len, hdg: v.hdg, spd: v.spd, rcs: v.rcs, ais: v.ais || null });
  try { if (typeof shipVisible !== 'undefined' && shipVisible && shipLat !== null) out.push({ id: 'SHIP', kind: 'ship', name: '함정', lat: shipLat, lon: shipLon, hM: 0, len: 90, hdg: shipHdg, spd: shipSpd, rcs: 30, ais: { mmsi: '440300150', name: 'KCG 3015' } }); } catch (e) { _swallow(e); }
  try { if (typeof sar !== 'undefined' && sar.on && sar.lat !== null && sar.state !== 'aboard') out.push({ id: 'SURV', kind: 'surv', name: sar.type === 'water' ? '익수자' : '요구조자', lat: sar.lat, lon: sar.lon, hM: sar.type === 'water' ? 0 : _mGndFt(sar.lat, sar.lon) * 0.3048, len: 1.8, hdg: 0, spd: 0, rcs: 1, ais: { mmsi: '970010001', name: 'SART ACTIVE', sart: true } }); } catch (e) { _swallow(e); }
  try { if (typeof crewAssets !== 'undefined') for (const a of crewAssets) out.push({ id: a.id, kind: 'vsl', name: a.name, lat: a.lat, lon: a.lon, hM: 0, len: a.len, hdg: a.hdg, spd: a.v, rcs: a.rcs, ais: { mmsi: a.mmsi, name: a.cs } }); } catch (e) { _swallow(e); }   // 협동 구조 자산(40-crew.js)
  try { if (typeof traffic !== 'undefined') for (const t of traffic) out.push({ id: 'A' + t.id, kind: 'air', name: t.cs || (t.ac === 'b206' ? 'Bell 206' : '흰수리'), lat: t.lat, lon: t.lon, hM: (t.alt || 0) * 0.3048, len: 15, hdg: t.hdg, spd: t.spd, rcs: 8 }); } catch (e) { _swallow(e); }
  return out;
}
// ══ ② 탐색레이더 — Seaspray 5000E(Osprey) · VCCP 조작기 (KUH-1CG FLM 5.20 · SDS 34-47-01) ══
//   X 대역 9.45~10.00GHz · 최대 200NM · 표적 200개 자동 추적 · 전원 DC-ESS BUS 1(RADAR) · 다시 켜면 90초 예열
//   안테나: 회전하지 않는다 — 전방 180°(좌우 90°씩)로 동시에 전파를 내 그 안에 음영 구역이 없다(스캔선 없이 화면 전체가 한꺼번에 새로 그려진다)
//   화면: 처음 180°(반원) · SCN/BLK 로 120 · 60 · 20° 부채꼴만 볼 수도 있다
//   모드: LRS(장거리 해상 · 해면 클러터 억제 · FREEZE) · WX(강수 밀도 색) · PT(소형 표적 자동 추적) · SART(수색구조 트랜스폰더) · ISAR(표적 영상)
//   제어 권한(RDR > CMD): CKPT(조종실) · CABIN(전탐석) · SHARED(함께 · 처음 — 기종 공통 · 글자는 흰수리 INTRLV · 그 밖 SHARE) — CKPT 이면 전탐석 VCCP 는 CMD 말고는 듣지 않는다
//   화면: 위 Hdg · Trk · SRV RDR CMD · RNG · Tilt · Gain / 아래 Alt · RAlt · GS · 위경도 · 커서 거리 · 방위 / RDR TX · STBY · FREEZE · R ONLY · NO ALT · NO HDG · NO POS
const RDR_RNG = [10, 20, 50, 100, 200];
const RDR_MODES = ['PT', 'LRS', 'WX', 'TURB', 'SART', 'STM', 'MTI', 'ISAR'];   // FLM 5.20 표 4 — PT · LRS · WX · TURB · SART · STM(탐색 · 추적) · MTI(움직이는 표적) · ISAR
const RDR_CMD_NM = { CKPT: 'CKPT', CABIN: 'CABIN', SHARED: acExact('aw189') ? 'INTRLV' : 'SHARE' };   // RDR > CMD — 함께 쓰기(안에서 SHARED)는 기종마다 글자가 다르다: 흰수리 INTRLV · 그 밖 SHARE · 화면 글자는 모두 이 이름
const _rdrWx = () => rdr.mode === 'WX' || rdr.mode === 'TURB';
const RDR_CMDS = ['CKPT', 'CABIN', 'SHARED'];
const RDR_SECTORS = [180, 120, 60, 20];
const RDR_REFRESH_S = 0.5;                            // 전 방향 그림이 한 번 다 새로 그려지는 시간(초) — 회전 스캔이 아니라 화면 전체를 고르게 나눠 그린다
const RDR_WARM_S = 90;                                 // 다시 켠 뒤 예열(초)
const RDR_RPM_S = 1;                                   // 칠해진 표적이 살아 있는 시간(초)의 바탕 — 전 방향 동시 갱신이라 짧다
// 해도 바탕(CHART) — 레이더 그림을 해도 위에 겹친다(기종 공통 · 37b-msnview.js _rdrChart) · 켜고 끈 것은 이 기기에 남는다
let _rdrChart0 = true;
try { const v = localStorage.getItem('rdrChart'); if (v !== null) _rdrChart0 = v === '1'; } catch (e) { _swallow(e); }
const rdr = { pwr: true, chart: _rdrChart0, warm: 0, tx: false, mode: 'LRS', cmd: 'SHARED', rng: 20, tilt: 0, gain: 15, sector: 180, frz: false, ronly: false, wxr: false, tws: true,
  az: 0, dir: 1, cur: { az: 0, nm: 10 }, tgt: null, trkNo: {}, nTrk: 0, menu: null, menuI: 0, paint: {}, trk: {}, pcv: null, wx: null,
  sub: null, subI: 0, menuT: 0, agc: false, sts: false, tails: false, grey: false, link: false, flt: 'ALL', lblAll: true, ais: true, info: '', infoT: 0 };
// 전탐석 VCCP 가 다룰 수 있는가 — 제어 권한
function rdrChartSet(on) {
  rdr.chart = !!on;
  try { localStorage.setItem('rdrChart', rdr.chart ? '1' : '0'); } catch (e) { _swallow(e); }
  _mToast(`레이더 해도 ${rdr.chart ? 'ON — 해도 위에 레이더' : 'OFF'}`);
  document.querySelectorAll('.s9-rdrchart').forEach(e => e.setAttribute('fill', rdr.chart ? '#5dff7e' : '#d9dcdf'));   // S-92 조종석 레이더 DU 첫 단추 글자
  return rdr.chart;
}
function rdrCabinOk() { return rdr.cmd !== 'CKPT'; }
function rdrPower(on) { rdr.pwr = !!on; if (rdr.pwr) rdr.warm = RDR_WARM_S; else { rdr.tx = false; rdr.warm = 0; } }
function rdrTx(on) {
  if (on && (!rdr.pwr || rdr.warm > 0)) { _mToast(rdr.pwr ? `RDR 예열 중 — ${Math.ceil(rdr.warm)}초` : 'RDR 전원 꺼짐'); return false; }
  rdr.tx = !!on; _mNote(`레이더 ${rdr.tx ? 'TX' : 'STBY'}`); return true;
}
// 그 표적을 이 레이더가 볼 수 있는 거리(NM) — 수평선(안테나 · 표적 높이) · 반사 면적 · 해상 상태 · 이득 · 모드
function rdrDetNm(c) {
  const hA = Math.max(10, Number(S.alt) || 0), hT = c.kind === 'air' ? Math.max(10, c.hM / 0.3048) : Math.max(3, c.len * 0.5 / 0.3048 * 0.3);
  const horizon = 1.23 * (Math.sqrt(hA) + Math.sqrt(hT));
  const sea = (typeof env !== 'undefined' && env.sea) || 0;
  let rcsNm = c.kind === 'surv' ? Math.max(0.3, 1.6 * (1 - sea / 7)) : c.rcs * (1 - sea * 0.06);
  if (rdr.mode === 'LRS') rcsNm *= c.kind === 'surv' ? 0.7 : 1.6;           // 장거리 — 큰 표적은 멀리 · 아주 작은 것은 클러터 억제에 묻힌다
  else if (rdr.mode === 'PT') rcsNm *= c.rcs <= 10 ? 1.4 : 1;               // 소형 표적 우선
  else if (rdr.mode === 'MTI' && !(c.spd > 1)) return 0;                      // MTI — 멈춰 있는 것은 걸러 낸다
  else if (_rdrWx()) rcsNm *= 0.5;
  rcsNm *= 0.55 + rdr.gain / 30 * 0.6;
  // 기울기 — 표적 높이 쪽에서 멀어질수록 약해진다(해상 표적은 0° 근처 · 위로 들면 약해진다)
  rcsNm *= Math.max(0.3, 1 - Math.abs(rdr.tilt - (c.kind === 'air' ? 2 : -1)) / 35);
  return Math.min(horizon, rcsNm);
}
// 강수 구역(비가 오면 둘레에 몇 개) — WX 모드 · WXR 겹
function _rdrWxCells() {
  const ts = typeof tsCellsWx === 'function' ? tsCellsWx() : [];   // 뇌우 셀(29b-storm.js)
  const rain = (typeof env !== 'undefined' && env.rain) || 0;
  if (!rain) { rdr.wx = null; return ts; }
  if (!rdr.wx || rdr.wx.rain !== rain) {
    const cells = [];
    for (let i = 0; i < 3 + rain * 2; i++) { const [la, lo] = destPoint(S.lat, S.lon, (i * 137) % 360, 6 + (i * 23) % 60); cells.push({ lat: la, lon: lo, r: 3 + (i % 3) * 3, k: Math.min(1, 0.35 + rain * 0.25 + (i % 2) * 0.2) }); }
    rdr.wx = { rain, cells };
  }
  return ts.length ? rdr.wx.cells.concat(ts) : rdr.wx.cells;
}
function rdrStep(dt) {
  if (rdr.pwr && rdr.warm > 0) rdr.warm = Math.max(0, rdr.warm - dt);
  if (rdr.menu && rdr.menuT && performance.now() - rdr.menuT > 10000) { rdr.menu = null; rdr.sub = null; }   // 10초 동안 조작이 없으면 메뉴를 닫는다(FLM 5.20 NOTE)
  if (rdr.agc) { const sea = (typeof env !== 'undefined' && env.sea) || 0; rdr.gain = _mClamp(Math.round(17 - sea * 1.5), 6, 22); }   // AUTO GAIN — 해면 상태에 맞춰
  if (!rdr.tx || !rdr.pwr) return;
  if (rdr.frz) return;                                 // FREEZE — 화면을 붙든다(그림 · 표적을 바꾸지 않는다)
  // 전 방향 동시 — 회전하는 스캔선이 없다: 보는 범위(±sector/2) 안의 표적을 매번 모두 갱신한다
  const half = rdr.sector / 2, lo = -half, hi = half;
  const now = performance.now();
  for (const c of msnContacts()) {
    const brg = bearing(S.lat, S.lon, c.lat, c.lon), nm = distance(S.lat, S.lon, c.lat, c.lon), rel = normAS(brg - S.hdg);
    if (rel < lo || rel > hi) continue;
    if (nm > rdrDetNm(c) || nm > RDR_RNG[RDR_RNG.length - 1]) { if (!rdr.trkNo[c.id]) delete rdr.paint[c.id]; continue; }
    rdr.paint[c.id] = { brg, nm, t: now, kind: c.kind, rcs: c.rcs };
    const T = rdr.trk[c.id] || (rdr.trk[c.id] = { h: [] });
    T.h.push({ lat: c.lat, lon: c.lon, t: now }); if (T.h.length > 4) T.h.shift();
    if (T.h.length >= 2) {
      const a = T.h[0], b = T.h[T.h.length - 1], hrs = (b.t - a.t) / 3600000;
      if (hrs > 0) { T.spd = distance(a.lat, a.lon, b.lat, b.lon) / hrs; T.cse = bearing(a.lat, a.lon, b.lat, b.lon); }
    }
    // PT — 소형 표적은 저절로 추적
    if (((rdr.mode === 'PT' && c.rcs <= 10) || rdr.mode === 'STM') && !rdr.trkNo[c.id]) rdrTrack(c.id, true);   // STM — 잡히는 대로 추적
    if (rdr.trkNo[c.id]) { T.tail = T.tail || []; const L = T.tail[T.tail.length - 1]; if (!L || now - L.t > 4000) { T.tail.push({ lat: c.lat, lon: c.lon, t: now }); if (T.tail.length > 10) T.tail.shift(); } }   // 꼬리(CONTACT TAILS)
  }
  rdr.phase = ((rdr.phase || 0) + 1) % _RDR_STRIDE;
  _rdrPaintBeam(lo, hi - lo, dt, _RDR_STRIDE, rdr.phase);   // 화면 전체를 고르게 나눠(줄을 건너뛰며) 그린다 — 0.5초에 한 번 다 새로
}
// ── 지형 반사 한 줄(해안선 · 그림자 · 수평선) ── 해도와 같은 DEM(_tcElev — 1m 넘으면 육지)으로 그 방위의 칸마다 세기(0~1)를 낸다.
//   안테나 높이에서 칸까지 올려본 각(지구 곡률 · 대기 굴절 4/3)이 그때까지 가장 큰 각보다 높아야 보인다 —
//   산 뒤 낮은 땅 · 수평선 너머는 그림자(0). 바다에서 처음 만나는 육지(해안선)는 정면으로 받아 가장 밝다(1) · 그 뒤 보이는 땅은 0.6.
const RDR_RE_M = 6371000 * 4 / 3;
function rdrLandRow(brg, rng, bins) {
  const out = new Array(bins + 1).fill(0), ant = _mAltM() + 2;
  let maxA = -Infinity, prevWater = true;
  for (let b = 1; b <= bins; b++) {
    const nm = rng * b / bins, dm = nm * 1852, [la, lo] = destPoint(S.lat, S.lon, brg, nm);
    let el = null; try { el = _tcElev(la, lo); } catch (e) { el = null; }
    const land = el != null && el > 1, h = land ? el : 0;
    const ang = (h - ant - dm * dm / (2 * RDR_RE_M)) / dm;   // 올려본 각(rad 근사)
    if (land && ang >= maxA) out[b] = prevWater ? 1 : 0.6;
    if (ang > maxA) maxA = ang;
    prevWater = !land;
  }
  return out;
}
// ── 해면 클러터 세기(0~1) ── 해상 상태(0~6)가 높을수록 멀리까지 · 바람이 불어오는 쪽(풍상)이 더 넓고 세다 · 가까울수록 세다.
//   MTI 는 걸러 낸다 · LRS 는 클러터 억제로 줄인다 · 안테나를 들면(tilt) 준다 · 고도가 높으면 바다를 더 내려다봐 조금 넓다
function rdrSeaClut(nm, brg) {
  if (rdr.mode === 'MTI') return 0;
  const sea = (typeof env !== 'undefined' && env.sea) || 0;
  const wd = (typeof windDir !== 'undefined' ? windDir : 0), ws = (typeof windSpd !== 'undefined' ? windSpd : 0);
  const up = Math.cos(normAS(brg - wd) * _mD) * Math.min(1, ws / 15);   // +1 풍상 · −1 풍하
  const altK = 1 + Math.min(0.5, _mAltM() / 600);
  const ext = (sea === 0 ? 0.15 : 0.3 + sea * 0.55) * (1 + 0.45 * up) * altK * (rdr.mode === 'LRS' ? 0.35 : 1) * Math.max(0.2, 1 - rdr.tilt / 30);
  if (!(nm < ext)) return 0;
  const x = 1 - nm / ext;
  return Math.min(1, x * x * (0.35 + sea * 0.11) * (1 + 0.3 * up) * 1.6);
}
// 잔상 캔버스 — 기수 기준(가운데가 안테나). 한 줄씩: 육지(TWS) · 해면 반사 · 강수 · 잡음 · 표적
const _RDR_STRIDE = 10;   // 한 걸음에 줄 1/10 씩(0.05초 × 10 = RDR_REFRESH_S)
function _rdrPaintBeam(a0, sweep, dt, stride = 1, phase = 0) {
  const N = 360;
  if (!rdr.pcv) { rdr.pcv = document.createElement('canvas'); rdr.pcv.width = rdr.pcv.height = N; }
  const g = rdr.pcv.getContext('2d'), c = N / 2, R = N / 2 - 2;
  // 잔상이 사라진다 — 검게 덮지 않고 투명하게 지운다(아래 해도가 비쳐 보이게) · STS(Scan-To-Scan) — 잔상을 오래
  g.save(); g.globalCompositeOperation = 'destination-out';
  g.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-dt / (rdr.sts ? 7 : 2.4))).toFixed(3)})`; g.fillRect(0, 0, N, N); g.restore();
  const gk = rdr.gain / 30;
  const cells = (_rdrWx() || rdr.wxr) ? _rdrWxCells() : [];
  const steps = Math.max(1, Math.ceil(sweep / 1.0));   // 1° 마다 한 줄(바깥쪽에 줄무늬가 생기지 않게)
  for (let s = phase; s <= steps; s += stride) {
    const rel = a0 + sweep * s / steps, brg = normA(rel + S.hdg);
    const sx = Math.sin(rel * _mD), sy = -Math.cos(rel * _mD);
    const bins = 56;
    const land = (!_rdrWx() && rdr.mode !== 'MTI') ? rdrLandRow(brg, rdr.rng, bins) : null;   // 해안선 · 그림자 · 수평선
    for (let b = 1; b <= bins; b++) {
      const nm = rdr.rng * b / bins, r = R * b / bins;
      let v = 0, col = '80,255,120';
      const [la, lo] = destPoint(S.lat, S.lon, brg, nm);
      if (land && land[b]) v = Math.max(v, land[b] * (0.55 + 0.45 * gk));                                               // 육지 반사(해안선이 가장 밝다)
      const sc = rdrSeaClut(nm, brg);
      if (sc > 0 && Math.random() < sc * (0.4 + gk)) v = Math.max(v, 0.2 + 0.55 * Math.random() * Math.min(1, sc + 0.3));   // 해면 반사(풍상 · 해상 상태)
      for (const w of cells) { const d = distance(la, lo, w.lat, w.lon); if (d < w.r) { const k = w.k * (1 - d / w.r); const wk = rdr.mode === 'TURB' ? (k > 0.45 ? '255,60,255' : '40,120,60') : k > 0.6 ? '255,60,60' : k > 0.35 ? '255,200,0' : '40,200,60'; if (k > v || _rdrWx()) { v = Math.max(v, 0.35 + k * 0.6); col = wk; } } }
      if (Math.random() < gk * gk * 0.02) v = Math.max(v, 0.2);                                                         // 잡음
      if (rdr.grey && col === '80,255,120') col = '205,215,205';   // GREY-GREEN — 회색 화면
      if (v > 0) { g.fillStyle = `rgba(${col},${v.toFixed(2)})`; g.fillRect(c + sx * r - 1.9, c + sy * r - 1.9, 3.8, 3.8); }
    }
  }
  // 표적 — 반사 면적만큼 크게
  const now = performance.now();
  for (const [, p] of Object.entries(rdr.paint)) {
    if (now - p.t > 120 || p.nm > rdr.rng) continue;
    const rel = normAS(p.brg - S.hdg), r = R * p.nm / rdr.rng;
    const sz = p.kind === 'surv' ? 2.5 : Math.min(8, 2.2 + p.rcs / 6) * Math.max(0.5, 20 / rdr.rng);
    g.fillStyle = p.kind === 'air' ? 'rgba(160,255,255,0.95)' : rdr.grey ? 'rgba(235,235,235,1)' : 'rgba(190,255,190,1)';
    g.beginPath(); g.arc(c + Math.sin(rel * _mD) * r, c - Math.cos(rel * _mD) * r, Math.max(1.8, sz), 0, 2 * Math.PI); g.fill();
  }
  // 낙뢰 자리(뇌우 · 29b-storm.js) — WX · TURB 에서 노란 × 로 3초
  if (cells.length && typeof tsStrikesRecent === 'function') {
    g.strokeStyle = 'rgba(255,240,60,0.95)'; g.lineWidth = 1.6;
    for (const k of tsStrikesRecent(3000)) {
      const nm = distance(S.lat, S.lon, k.lat, k.lon); if (nm > rdr.rng) continue;
      const rel = normAS(bearing(S.lat, S.lon, k.lat, k.lon) - S.hdg), r = R * nm / rdr.rng, x = c + Math.sin(rel * _mD) * r, y = c - Math.cos(rel * _mD) * r;
      g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();
    }
  }
}
function rdrClearPicture() { if (rdr.pcv) rdr.pcv.getContext('2d').clearRect(0, 0, rdr.pcv.width, rdr.pcv.height); }
function rdrRngStep(d) { const i = RDR_RNG.indexOf(rdr.rng); rdr.rng = RDR_RNG[_mClamp((i < 0 ? 1 : i) + d, 0, RDR_RNG.length - 1)]; rdr.cur.nm = Math.min(rdr.cur.nm, rdr.rng); rdrClearPicture(); if (rdr.link) rdrLinkMap(); }
// LINK R — 전탐석 지도(NAVI) 거리를 레이더 거리에 맞춘다
function rdrLinkMap() { try { nv.nm = NV_RNG.reduce((b, v) => Math.abs(v - rdr.rng / 2) < Math.abs(b - rdr.rng / 2) ? v : b, NV_RNG[0]); } catch (e) { _swallow(e); } }
// 추적(TRK) — 번호를 붙인다(최대 200)
function rdrTrack(id, on) {
  if (on) { if (!rdr.trkNo[id]) { if (Object.keys(rdr.trkNo).length >= 200) return false; rdr.trkNo[id] = ++rdr.nTrk; } rdr.tgt = id; _mNote(`레이더 추적 TRK${String(rdr.trkNo[id]).padStart(2, '0')} — ${id}`); }
  else { delete rdr.trkNo[id]; if (rdr.tgt === id) rdr.tgt = null; }
  return true;
}
// 기수 기준 방위 · 거리 자리에 가까운 표적
function rdrNearRB(rel, nm) {
  const [la, lo] = destPoint(S.lat, S.lon, normA(rel + S.hdg), nm);
  let best = null, bd = rdr.rng * 0.06;
  const now = performance.now();
  for (const [id, p] of Object.entries(rdr.paint)) {
    if (now - p.t > RDR_RPM_S * 1000 * 1.5 && !rdr.trkNo[id]) continue;
    const [pa, po] = destPoint(S.lat, S.lon, p.brg, p.nm);
    const d = distance(la, lo, pa, po); if (d < bd) { bd = d; best = id; }
  }
  return best;
}
// 화면에서 누른 자리(기수 기준 방위 · 거리)의 표적을 지정하고 추적한다
function rdrPickRB(rel, nm) {
  rdr.cur = { az: _mClamp(normAS(rel), -120, 120), nm: _mClamp(nm, 0, rdr.rng) };
  const id = rdrNearRB(rel, nm);
  if (id) rdrTrack(id, true); else rdr.tgt = null;
  return id;
}
// 커서 자리의 표적 추적 · 풀기(VCCP 누름)
function rdrCursorTrk() {
  const id = rdrNearRB(rdr.cur.az, rdr.cur.nm);
  if (!id) { _mToast('커서 자리에 표적이 없습니다'); return null; }
  if (rdr.trkNo[id] && rdr.tgt === id) rdrTrack(id, false); else rdrTrack(id, true);
  return id;
}
function rdrSlaveEo() { if (!rdr.tgt) { _mToast('먼저 레이더 표적을 지정(추적)하십시오'); return false; } eoSlewTo({ kind: 'obj', id: rdr.tgt }); return true; }
// SART — 수색구조 트랜스폰더(요구조자) 응답: 바깥쪽으로 점 12개(0.64NM 간격)
function rdrSartReply() {
  if (rdr.mode !== 'SART' || !rdr.tx || typeof sar === 'undefined' || !sar.on || sar.lat === null || sar.state === 'aboard') return null;
  const nm = distance(S.lat, S.lon, sar.lat, sar.lon); if (nm > 10) return null;
  return { brg: bearing(S.lat, S.lon, sar.lat, sar.lon), nm };
}
// ══ 메뉴 — FLM 5.20 · SDS 34-47-01 표 2(메인 페이지 메뉴) · 표 4(레이더 화면 메뉴) ══
//   FNC 를 누르면 레이더 화면 왼쪽에 세로 메뉴가 뜨고, ▷ 가 붙은 항목을 누르면(VCCP 손잡이 누름) 바로 오른쪽에 하위 메뉴가 뜬다
//   손잡이 돌림 — 고르기 · 누름 — 실행 / 하위 메뉴 열기 · ESC · CLR — 하위 메뉴 닫기 → 메뉴 닫기 · FNC — 메뉴 켜고 끄기
//   10초 동안 아무 조작이 없으면 저절로 닫힌다(교범 NOTE) · MAP 키는 지도 겹 메뉴(종전 그대로)
const _rdrTog = (n, k, after) => ({ n, v: () => rdr[k] ? 'ON' : 'OFF', set: () => { rdr[k] = !rdr[k]; if (after) after(); } });
const _rdrInfo = t => { rdr.info = t; rdr.infoT = performance.now(); _mNote('레이더 ' + t); };
// 추적 목록(번호 차례) · 커서 둘레의 표적
function _rdrTrkList() { return Object.entries(rdr.trkNo).sort((a, b) => a[1] - b[1]).map(([id]) => id); }
function _rdrFltOk(p) { return rdr.flt === 'ALL' || (rdr.flt === 'AIR' ? p.kind === 'air' : p.kind !== 'air'); }
function _rdrInArea() {
  const out = [], rad = Math.max(0.5, rdr.rng * 0.15), [cl, cn] = destPoint(S.lat, S.lon, normA(rdr.cur.az + S.hdg), rdr.cur.nm);
  for (const [id, p] of Object.entries(rdr.paint)) { const [la, lo] = destPoint(S.lat, S.lon, p.brg, p.nm); if (distance(cl, cn, la, lo) <= rad && _rdrFltOk(p)) out.push(id); }
  return out;
}
function _rdrSelTrk(id) { if (!id) { _mToast('추적 중인 표적이 없습니다'); return; } rdr.tgt = id; const p = rdr.paint[id]; if (p) rdr.cur = { az: _mClamp(normAS(p.brg - S.hdg), -rdr.sector / 2, rdr.sector / 2), nm: Math.min(rdr.rng, p.nm) }; }
const RDR_MAIN = [
  { n: 'RDR RNG +', v: () => `${rdr.rng}NM`, set: () => rdrRngStep(1) },
  { n: 'RDR RNG -', v: () => `${rdr.rng}NM`, set: () => rdrRngStep(-1) },
  { n: 'MODE', v: () => rdr.mode, sub: RDR_MODES.map(m => ({ n: m, v: () => rdr.mode === m ? '●' : '', set: () => { rdr.mode = m; rdrClearPicture(); } })) },
  { n: 'CMD', any: true, v: () => RDR_CMD_NM[rdr.cmd], sub: RDR_CMDS.map(c => ({ n: RDR_CMD_NM[c], any: true, v: () => rdr.cmd === c ? '●' : '', set: () => { rdr.cmd = c; _mNote(`RDR > CMD ${RDR_CMD_NM[c]}`); } })) },
  { n: 'R SET', v: () => '', sub: [
    { n: 'TILT +', v: () => `${rdr.tilt > 0 ? '+' : ''}${rdr.tilt}°`, set: () => { rdr.tilt = _mClamp(rdr.tilt + 1, -30, 30); } },
    { n: 'TILT -', v: () => `${rdr.tilt > 0 ? '+' : ''}${rdr.tilt}°`, set: () => { rdr.tilt = _mClamp(rdr.tilt - 1, -30, 30); } },
    { n: 'GAIN +', v: () => rdr.agc ? 'AUTO' : String(rdr.gain), set: () => { rdr.agc = false; rdr.gain = _mClamp(rdr.gain + 1, 0, 30); } },
    { n: 'GAIN -', v: () => rdr.agc ? 'AUTO' : String(rdr.gain), set: () => { rdr.agc = false; rdr.gain = _mClamp(rdr.gain - 1, 0, 30); } },
    _rdrTog('AUTO GAIN', 'agc'), _rdrTog('STS', 'sts'), _rdrTog('CONTACT TAILS', 'tails'), _rdrTog('GREY-GREEN', 'grey', rdrClearPicture),
    _rdrTog('LINK R', 'link', () => { if (rdr.link) rdrLinkMap(); }),
    _rdrTog('AIS', 'ais'),                                                  // AIS 겹(초록 삼각형 · 이름) — 레이더 송신과 따로(AIS 수신기)
  ] },
  { n: 'TRACK', v: () => `${Object.keys(rdr.trkNo).length}`, sub: [
    { n: 'MK TRK', v: () => '', set: () => rdrCursorTrk() },
    { n: 'IN AREA', v: () => '', set: () => { const L = _rdrInArea(); L.forEach(id => rdrTrack(id, true)); _rdrInfo(`IN AREA — ${L.length}개 추적`); } },
    { n: 'EX AREA', v: () => '', set: () => { const L = _rdrInArea().filter(id => rdr.trkNo[id]); L.forEach(id => rdrTrack(id, false)); _rdrInfo(`EX AREA — ${L.length}개 풀기`); } },
    { n: 'DEL ALL', v: () => '', set: () => { rdr.trkNo = {}; rdr.tgt = null; _rdrInfo('DEL ALL — 추적 모두 지움'); } },
    { n: 'FILTER', v: () => rdr.flt, set: () => { rdr.flt = { ALL: 'SURF', SURF: 'AIR', AIR: 'ALL' }[rdr.flt]; } },
  ] },
  { n: 'SCN/BLK', v: () => `${rdr.sector}°`, sub: [
    { n: 'WIDE 180°', v: () => rdr.sector === 180 ? '●' : '', set: () => { rdr.sector = 180; rdrClearPicture(); } },   // 전방 180°(처음)
    { n: 'BLN 20°', v: () => rdr.sector === 20 ? '●' : '', set: () => { rdr.sector = 20; rdrClearPicture(); } },
    { n: 'BLN 60°', v: () => rdr.sector === 60 ? '●' : '', set: () => { rdr.sector = 60; rdrClearPicture(); } },
    { n: 'MAP OVERLAY', v: () => rdr.ronly ? 'OFF' : 'ON', set: () => { rdr.ronly = !rdr.ronly; } },
    { n: 'SEARCH', v: () => rdr.sector === 180 ? '●' : '', set: () => { rdr.sector = 180; rdrClearPicture(); } },   // 넓게 찾기 — 전방 180°
    { n: 'SCAN 120°', v: () => rdr.sector === 120 ? '●' : '', set: () => { rdr.sector = 120; rdrClearPicture(); } },
  ] },
  { n: 'SEARCH', v: () => '', sub: [
    ...[1, 2, 3, 4, 5, 6].map(n => ({ n: `USER ${n}`, v: () => { const id = _rdrTrkList()[n - 1]; return id ? `TRK${String(rdr.trkNo[id]).padStart(2, '0')}` : '—'; }, set: () => _rdrSelTrk(_rdrTrkList()[n - 1]) })),
    _rdrTog('ALL', 'lblAll'),
    { n: 'BY DISTANCE', v: () => '', set: () => { const L = _rdrTrkList().filter(id => rdr.paint[id]).sort((a, b) => rdr.paint[a].nm - rdr.paint[b].nm); _rdrSelTrk(L[0]); } },
    { n: 'STEER CAM', v: () => '', set: () => rdrSlaveEo() },
  ] },
  { n: 'MAINT', v: () => '', sub: [
    { n: 'FAULTS LOG', v: () => '', set: () => { let f = []; try { if (typeof instFail !== 'undefined') { if (instFail.alt !== null) f.push('NO ALT'); if (instFail.hdg) f.push('NO HDG'); } } catch (e) { _swallow(e); } _rdrInfo(`FAULTS LOG — ${f.length ? f.join(' · ') : 'NO FAULTS'}`); } },
    { n: 'SYS BIT RESULT', v: () => '', set: () => _rdrInfo(rdr.pwr ? 'BIT T3 PASS · T4 PASS · T5 PASS · T6 PASS' : 'BIT — RDR OFF') },
    { n: 'RDR NAV', v: () => '', set: () => { let h = 'AHRS'; try { if (typeof instFail !== 'undefined' && instFail.hdg) h = 'NO HDG'; } catch (e) { _swallow(e); } _rdrInfo(`RDR NAV — POS GPS · HDG ${h} · ALT ${Math.round(S.alt)}FT`); } },
  ] },
  { n: 'RDR TX', v: () => rdr.tx ? '✓' : 'STBY', set: () => rdrTx(!rdr.tx) },
  { n: 'R ONLY', v: () => rdr.ronly ? '✓' : '', set: () => { rdr.ronly = !rdr.ronly; } },
  { n: 'FREEZE', v: () => rdr.frz ? '✓' : '', set: () => { rdr.frz = !rdr.frz; } },
];
const RDR_MENU = {
  FNC: RDR_MAIN,
  MAP: [
    { n: 'WXR LAYER', v: () => rdr.wxr ? 'ON' : 'OFF', set: () => { rdr.wxr = !rdr.wxr; } },
    { n: 'TWS TERRAIN', v: () => rdr.tws ? 'ON' : 'OFF', set: () => { rdr.tws = !rdr.tws; } },
    { n: 'R ONLY', v: () => rdr.ronly ? 'ON' : 'OFF', set: () => { rdr.ronly = !rdr.ronly; } },
    { n: 'RANGE', v: () => `${rdr.rng} NM`, set: d => rdrRngStep(d || 1), def: () => { rdr.rng = 20; rdrClearPicture(); } },
    { n: 'CHART', v: () => rdr.chart ? 'ON' : 'OFF', set: () => { rdrChartSet(!rdr.chart); } },
  ],
};
// ── 이어지는 부분은 37c-msn-light.js ──
