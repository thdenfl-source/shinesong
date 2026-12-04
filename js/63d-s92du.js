'use strict';
// ══════════════════════════════════════════════════════
// S-92A DU(Display Unit) — 베젤 · 라인 셀렉트 키 · 화면(PFD · NAV · EICAS · HLTH · UTIL · VIDEO)
//   베젤(15b-ckpit.js S92_BEZ 230×285 — 화면 172×226 이 29,29 에): 위 OFF 노브 · 화면 단추 여섯(PFD NAV EICAS HLTH UTIL VIDEO) ·
//   양옆 라인 셀렉트 키 여섯씩(L1~L6 · R1~R6) · 아래 일곱(B1~B7) · BRT/LUM/CONT ±.
//   키는 흰수리 PFD 소프트키(07b-fcp.js SK_MENUS)처럼 화면(PFD · NAV · EICAS …)과 메뉴에 따라 일이 바뀐다 —
//   키 이름은 화면 가장자리 키 옆에 보인다(켜진 것은 반전 · 하위 메뉴는 테두리 · 못 쓰는 것은 회색).
//   DU 다섯(왼쪽부터 du1 ~ du5) — 저마다 따로 움직인다(화면 · 메뉴 · 거리 · 서브포맷 · 겹 · 밝기):
//     du1 부조종사 PFD · du2 MFD · du3 가운데(해경 옵션 — 레이더 전용 · 가로 · 라인 셀렉트 키 없음 · 아래 레이더 조작 단추 다섯) ·
//     du4 MFD · du5 기장 PFD(PFD 창).
//   SYSTEM 창은 s92du.win 의 DU 를 베젤째 보인다(조종석 DU 를 누르면 그 DU 로 · s92DuPop).
//   S-92 에서는 흰수리 FCP(#pfd-wrap .ctrl-bar)를 감춘다(00-style-b.js) — 그 일은 PFD 의 REF ▸ · CTL ▸ 메뉴와 페디스털 AFCS 패널로.
//   (data-ac="s92" — S-92 일 때만 읽는다 · 00-acload.js)
// ══════════════════════════════════════════════════════
const S92D_PAGES = ['PFD', 'NAV', 'EICAS', 'HLTH', 'UTIL', 'VIDEO'];
const S92D_KEY = 's92du';
const S92D_IDLE_MS = 45000;
// DU 하나의 상태 — 화면 · 메뉴 · 밝기와 그 화면의 설정(NAV 거리 · 모양 · 겹 · PFD 서브포맷 · CAS 쪽 · UTIL 고른 것)을 저마다 가진다
const _s92dDu = pg => ({ pg, menu: 'TOP', stack: [], t: 0, brt: 1, lum: 1, cont: 1, off: false,
  nav: { rng: 10, fmt: 'FULL', dc: false, ovly: 'TER', cursor: false, terInhb: false, lowAlt: false, audInhb: false, gsCncl: false, tfc: true },
  pfdFmt: 'FULL', povl: { wxr: false, tcas: false, egpws: false }, cwm: false, obe: false, casPg: 0, util: 'asys_fuel', uf: 'AGW', cf: 'ACFT', vid: 'HOIST' });
// 전원 넣을 때(Cold Power-up) 화면 — 왼쪽부터 PFD · NAV · RADAR(가운데 · 해경 옵션) · EICAS · PFD
//   앱을 열 때마다 이 화면으로 켜진다(밝기 · 거리 같은 설정만 기억)
const S92D_IDS = ['du1', 'du2', 'du3', 'du4', 'du5'];
const S92D_RDR = 'du3';            // 가운데 — 레이더 전용(가로 화면 · 라인 셀렉트 키 없음)
const S92D_PFDWIN = 'du5';         // PFD 창 — 기장(오른쪽) PFD
const S92D_COLD = { du1: 'PFD', du2: 'NAV', du3: 'RADAR', du4: 'EICAS', du5: 'PFD' };
const s92du = { win: 'du4' };
S92D_IDS.forEach(k => { s92du[k] = _s92dDu(S92D_COLD[k]); });
// 지금 다루는 DU — 키 누름 · 그리기가 정한다. s92du.nav · pfdFmt … 는 그 DU 의 것을 읽고 쓴다(메뉴 · 63c · 63e 가 그대로 쓴다)
let _s92dCur = S92D_PFDWIN;
function s92DuCur() { return _s92dCur; }
function s92DuUse(du) { if (s92du[du] && S92D_IDS.includes(du)) _s92dCur = du; return s92du[_s92dCur]; }
const S92D_OWN = ['nav', 'pfdFmt', 'povl', 'cwm', 'obe', 'casPg', 'util', 'uf', 'cf'];
S92D_OWN.forEach(k => Object.defineProperty(s92du, k, { get() { return s92du[_s92dCur][k]; }, set(v) { s92du[_s92dCur][k] = v; }, enumerable: false }));
const S92D_SAVE = ['brt', 'lum', 'cont', 'nav', 'povl', 'pfdFmt', 'obe', 'cwm', 'util', 'vid'];
// VIDEO 화면 — 위 VIDEO 단추를 (이미 VIDEO 일 때) 누를 때마다 HOIST → EO/IR → MAP 차례로(DU 마다 따로 기억)
const S92D_VID = ['HOIST', 'EO/IR', 'MAP'];
try {
  const v = JSON.parse(localStorage.getItem(S92D_KEY) || 'null');
  if (v) {
    S92D_IDS.forEach(k => {
      const o = v[k], d = s92du[k]; if (!o || typeof o !== 'object') return;
      ['brt', 'lum', 'cont'].forEach(b => { if (Number.isFinite(o[b])) d[b] = o[b]; });
      if (o.nav) ['rng', 'fmt', 'dc', 'ovly', 'tfc', 'terInhb', 'lowAlt', 'audInhb', 'gsCncl'].forEach(n => { if (o.nav[n] !== undefined) d.nav[n] = o.nav[n]; });
      if (o.povl) Object.assign(d.povl, o.povl);
      if (typeof o.pfdFmt === 'string') d.pfdFmt = o.pfdFmt;
      d.obe = !!o.obe; d.cwm = !!o.cwm; if (typeof o.util === 'string') d.util = o.util; if (S92D_VID.includes(o.vid)) d.vid = o.vid;
    });
    if (S92D_IDS.includes(v.win)) s92du.win = v.win;
  }
} catch (e) { _swallow(e); }
function _s92dSave() {
  try {
    const o = { win: s92du.win };
    S92D_IDS.forEach(k => { const d = s92du[k]; o[k] = {}; S92D_SAVE.forEach(n => { o[k][n] = d[n]; }); });
    localStorage.setItem(S92D_KEY, JSON.stringify(o));
  } catch (e) { _swallow(e); }
}
// 이름으로 부른다(있으면) — 흰수리 FCP · 소프트키와 같은 함수
const _s92dCall = (n, ...a) => { const f = window[n]; if (typeof f !== 'function') return undefined; try { return f(...a); } catch (e) { _swallow(e); return undefined; } };
const _s92dBez = () => (typeof S92_BEZ !== 'undefined' ? S92_BEZ : { w: 230, h: 285, sx: 29, sy: 29, sw: 172, sh: 226, side: [81, 106, 131, 156, 180, 205], bot: [46.5, 70.5, 94.5, 118.5, 142.5, 166.5, 190.5], lx: 13, rx: 217, by: 270 });
const _s92d3 = v => String(((Math.round(v) % 360) + 360) % 360 || 360).padStart(3, '0');

// ── 메뉴 — 화면(page) × 메뉴(TOP · REF · CTL …) → { L:[6], R:[6], B:[7] } ──
//   항목: lbl · sub(값) · on(켜짐 → 반전) · dim(못 씀 → 회색) · act · go(하위 메뉴 · 테두리) · back · rep(누르고 있으면 되풀이)
const _s92dRow = (name, val, dn, up) => [
  { lbl: `${name} −`, sub: val, act: dn, rep: true },
  { lbl: `+ ${name}`, sub: val, act: up, rep: true }];
const _s92dBack = { lbl: 'BACK', back: true };
const _s92dNavT = k => () => { s92du.nav[k] = !s92du.nav[k]; _s92dSave(); };
const _s92dAck = () => (typeof casAckPending === 'function' ? casAckPending() : '');
function _s92dMenus() {
  // N — 지금 다루는 DU 의 NAV 설정(메뉴는 한 번 만들어 DU 다섯이 함께 쓴다)
  const N = new Proxy({}, { get: (t, k) => s92du.nav[k], set: (t, k, v) => { s92du.nav[k] = v; return true; } });
  const ref = [
    _s92dRow('HDG', () => _s92d3(_spV(() => selHdg, 360)), () => _s92dCall('applyDelta', 'hdg', -1), () => _s92dCall('applyDelta', 'hdg', 1)),
    _s92dRow('CRS', () => _s92d3(_spV(() => toMag(activeCrs()), 360)), () => _s92dCall('applyDelta', 'crs', -1), () => _s92dCall('applyDelta', 'crs', 1)),
    _s92dRow('IAS', () => `${Math.round(_spV(() => selSpd, 0))}`, () => _s92dCall('applyDelta', 'spd', -1), () => _s92dCall('applyDelta', 'spd', 1)),
    _s92dRow('VS', () => `${Math.round(_spV(() => selVS, 0))}`, () => _s92dCall('applyDelta', 'vs', -100), () => _s92dCall('applyDelta', 'vs', 100)),
    _s92dRow('ALT', () => `${Math.round(_spV(() => altaSelGet(), 0))}`, () => _s92dCall('applyDelta', 'alt', -100), () => _s92dCall('applyDelta', 'alt', 100)),
    _s92dRow('CRHT', () => `${Math.round(_spV(() => selCrht, 0))}`, () => _s92dCall('applyDelta', 'crht', -10), () => _s92dCall('applyDelta', 'crht', 10)),
  ];
  const ctl = [
    _s92dRow('BARO', () => (_spV(() => pfdBaroUnit, 'HPA') === 'IN' ? (_spV(() => _qnhHpa, 1013.25) / 33.8639).toFixed(2) : String(Math.round(_spV(() => _qnhHpa, 1013.25)))),
      () => _s92dCall('fcpsBaro', -1), () => _s92dCall('fcpsBaro', 1)),
    _s92dRow('W DIR', () => _s92d3(_spV(() => windDir, 0)), () => _s92dCall('applyDelta', 'wdir', -5), () => _s92dCall('applyDelta', 'wdir', 5)),
    _s92dRow('W SPD', () => `${Math.round(_spV(() => windSpd, 0))}`, () => _s92dCall('applyDelta', 'wspd', -1), () => _s92dCall('applyDelta', 'wspd', 1)),
    _s92dRow('H.HT', () => `${Math.round(_spV(() => selHht, 50))}`, () => _s92dCall('applyDelta', 'hht', -10), () => _s92dCall('applyDelta', 'hht', 10)),
    [{ lbl: 'SPD −', sub: () => `×${_spV(() => simSpeed, 1)}`, act: () => _s92dSpd(-1) }, { lbl: '+ SPD', sub: () => `×${_spV(() => simSpeed, 1)}`, act: () => _s92dSpd(1) }],
    [{ lbl: 'F TRIM', act: () => _s92dCall('forceTrimBtn') }, { lbl: 'G/A', act: () => _s92dCall('gaEngage') }],
  ];
  const rows = r => ({ L: r.map(p => p[0]), R: r.map(p => p[1]) });
  // 하위 메뉴에서 돌아가는 키(누르면 윗 메뉴) — 이름은 들어온 키 이름을 반전으로(OVLY · HUMS)
  const ret = l => ({ lbl: l, on: () => true, back: true });
  const fmt = (l, v) => ({ lbl: l, on: () => s92du.pfdFmt === v, act: () => { s92du.pfdFmt = v; _s92dSave(); } });
  const nfmt = v => ({ lbl: v, on: () => N.fmt === v, act: () => { N.fmt = v; _s92dSave(); } });
  const lay = v => ({ on: () => N.ovly === v, act: () => { N.ovly = N.ovly === v ? 'OFF' : v; _s92dSave(); } });
  const pov = k => ({ on: () => s92du.povl[k], act: () => { const P = s92du.povl; P[k] = !P[k]; if (P[k] && k === 'wxr') P.egpws = false; if (P[k] && k === 'egpws') P.wxr = false; _s92dSave(); } });
  const rngK = [{ lbl: 'RNG +', sub: () => `${N.rng} NM`, act: () => _s92dRng(1) }, { lbl: 'RNG −', act: () => _s92dRng(-1) }];
  return {
    PFD: {
      // 맨 위 — 아래 서브포맷(FULL · ARC · HOVER · COMP · CAT A) · 오른쪽 OVLY ▸ · CTL ▸ · CWM · 왼쪽 항법 원천 · 방위 바늘
      TOP: {
        L: [{}, {}, { lbl: 'SIM', on: () => _spV(() => simModeOn, false), dim: () => typeof SIM_ENABLED !== 'undefined' && !SIM_ENABLED, act: () => _s92dCall('simModeBtnPress') }, {}, {}, {}],
        R: [
          { lbl: 'REF', go: 'REF' },
          { lbl: 'NAV', go: 'NAVM' },
          { lbl: () => (_s92dAck() === 'W' ? 'WARN ACK' : _s92dAck() === 'C' ? 'CAUT ACK' : ''), warn: () => _s92dAck(), act: () => _s92dCall('casAckAll', 'PFD') },
          { lbl: 'OVLY', go: 'OVLY' },
          { lbl: 'CTL', go: 'CTL' },
          { lbl: 'CWM', on: () => s92du.cwm, act: () => { s92du.cwm = !s92du.cwm; _s92dSave(); } },
        ],
        B: [fmt('FULL', 'FULL'), fmt('ARC', 'ARC'), fmt('HOVER', 'HOVER'), fmt('COMP', 'COMP'), fmt('CAT A', 'CATA'),
          // ET — 누를 때마다 시작 → 멈춤 → 0 으로
          { lbl: 'ET', sub: () => _spV(() => swText(), ''), on: () => _spV(() => SW.running, false),
            act: () => { if (!_spV(() => SW.running, false) && _spV(() => swElapsedMs(), 0) > 0) _s92dCall('swReset'); else _s92dCall('swToggle'); } }, {}],
      },
      // NAV ▸ — 항법 원천 · 방위 바늘 · OBS/SUSP · RNP · HOV POS(아래 키 · 이름이 계기를 가리지 않게)
      NAVM: { L: [], R: [{}, ret('NAV'), {}, {}, {}, {}], B: [
        { lbl: 'NAV SRC', sub: () => ({ FMS: 'FMS', NAV1: 'VOR1', NAV2: 'VOR2' })[_spV(() => navSrc, 'FMS')] || '', act: () => _s92dCall('pfdSkNavCycle') },
        { lbl: 'BRG1', sub: () => _spV(() => brgSrcLabel(1), ''), act: () => _s92dCall('brgSrcCycle', 1) },
        { lbl: 'BRG2', sub: () => _spV(() => brgSrcLabel(2), ''), act: () => _s92dCall('brgSrcCycle', 2) },
        { lbl: () => (_spV(() => suspSoftkey(), false) ? 'SUSP' : 'OBS'), on: () => (_spV(() => suspSoftkey(), false) ? _spV(() => navSuspended(), false) : _spV(() => obsOn, false)),
          act: () => { if (_spV(() => suspSoftkey(), false)) _s92dCall('toggleSusp'); else _s92dCall('toggleObs'); } },
        { lbl: 'RNP', sub: () => String(_spV(() => rnp, 1)), act: () => { const o = [4, 2, 1, 0.3], i = o.indexOf(_spV(() => rnp, 1)); _s92dCall('setRnp', o[(i + 1) % o.length]); } },
        { lbl: 'HOV POS', on: () => _spV(() => hoverPosOn, false), act: () => _s92dCall('toggleHoverPosition') }, _s92dBack] },
      // OVLY ▸ — HSI 위에 겹칠 것(WXR · TCAS · EGPWS — WXR 과 EGPWS 는 하나만)
      OVLY: { L: [], R: [{}, {}, {}, ret('OVLY'), {}, {}],
        B: [Object.assign({ lbl: 'WXR' }, pov('wxr')), Object.assign({ lbl: 'TCAS' }, pov('tcas')), Object.assign({ lbl: 'EGPWS' }, pov('egpws')), {}, {}, {}, {}] },
      // REF ▸ — 흰수리 FCP 노브(HDG · CRS · IAS · VS · ALT.A · CR.HT)를 양옆 키로: 왼쪽 − · 오른쪽 + · 아래는 노브 누름
      REF: Object.assign(rows(ref), { B: [
        { lbl: 'HDG SYNC', act: () => _s92dCall('fcpSync', 'hdg') }, { lbl: 'CRS SYNC', act: () => _s92dCall('fcpSync', 'crs') },
        { lbl: 'IAS', on: () => _spV(() => iasModeOn(), false), act: () => _s92dCall('fcpSync', 'ias') },
        { lbl: 'VS', on: () => _spV(() => vsModeOn, false), act: () => _s92dCall('vsPush') },
        { lbl: 'ALT.A', on: () => _spV(() => altArmed, false), act: () => _s92dCall('altaPush') },
        { lbl: 'CRHT', on: () => _spV(() => crhtOn, false), act: () => _s92dCall('crhtPush') }, _s92dBack] }),
      // CTL ▸ — 표시 · FCP 의 나머지(BARO · 바람 · H.HT · SIM SPD · FORCE TRIM · G/A · T-DOWN · T.D.HOV · NAVD CPL · ALT · GSPD)
      CTL: Object.assign(rows(ctl), { B: [
        { lbl: 'STD', act: () => _s92dCall('fcpsBaroStd') }, { lbl: 'T-DOWN', act: () => _s92dCall('tdownSet') }, { lbl: 'T.D.HOV', act: () => _s92dCall('tdhEngage') },
        { lbl: 'NAVD CPL', on: () => _spV(() => navApOn, false), act: () => _s92dCall('navCplPush') },
        { lbl: 'ALT', on: () => _spV(() => altHoldOn, false), act: () => _s92dCall('toggleAltHold') },
        { lbl: 'IN/HPA', sub: () => _spV(() => pfdBaroUnit, 'HPA'), act: () => { pfdBaroUnit = pfdBaroUnit === 'IN' ? 'HPA' : 'IN'; _s92dCall('_skSave'); } }, _s92dBack] }),
    },
    NAV: {
      // 맨 위 — 아래 나침반 모양(FULL · ARC) · 오른쪽 DCTR(중심 이동) · OVLY ▸ · CTL ▸ · CURSOR · 왼쪽 거리
      TOP: {
        L: [rngK[0], rngK[1], {}, {}, {}, {}],
        R: [{}, {}, { lbl: 'DCTR', on: () => N.dc, dim: () => N.fmt === 'ARC', act: _s92dNavT('dc') }, { lbl: 'OVLY', go: 'OVLY' }, { lbl: 'CTL', go: 'CTL' },
          { lbl: 'CURSOR', on: () => N.cursor, act: _s92dNavT('cursor') }],
        B: [nfmt('FULL'), nfmt('ARC'), {}, {}, {}, {}, {}],
      },
      // OVLY ▸ — TFC(TCAS 표적) · 바탕 하나(WXR 기상 레이더 · TWS 지형 경고 · DIGIMAP 수치 지도)
      OVLY: { L: [rngK[0], rngK[1], {}, {}, {}, {}], R: [{}, {}, {}, ret('OVLY'), {}, {}],
        B: [{ lbl: 'TFC', on: () => N.tfc, act: _s92dNavT('tfc') }, Object.assign({ lbl: 'WXR' }, lay('WXR')), Object.assign({ lbl: 'TWS' }, lay('TER')), Object.assign({ lbl: 'DIGIMAP' }, lay('MAP')), {}, {}, {}] },
      // CTL ▸ — 지형 경고(TAWS) 조작
      CTL: { L: [{ lbl: 'TER INHB', on: () => N.terInhb, act: _s92dNavT('terInhb') }, { lbl: 'LOW ALT', on: () => N.lowAlt, act: _s92dNavT('lowAlt') },
        { lbl: 'AUD INHB', on: () => N.audInhb, act: _s92dNavT('audInhb') }, { lbl: 'G/S CNCL', on: () => N.gsCncl, act: _s92dNavT('gsCncl') }, {}, {}],
        R: [{}, {}, {}, {}, ret('CTL'), {}], B: [{}, {}, {}, {}, {}, {}, _s92dBack] },
    },
    EICAS: {
      // 아래 — CAS 글 쪽 넘기기(PAGE ▲ · ▼) · 주의 숨김(SHOW / HIDE OBE)
      TOP: {
        L: [{}, {}, {}, {}, {}, {}], R: [{}, {}, {}, {}, {}, {}],
        B: [{ lbl: 'PAGE ▲', dim: () => !(s92du.casPg > 0), act: () => { s92du.casPg = Math.max(0, s92du.casPg - 1); } },
          { lbl: 'PAGE ▼', dim: () => s92du.casPg >= _s92dCasPages() - 1, act: () => { s92du.casPg = Math.min(_s92dCasPages() - 1, s92du.casPg + 1); } },
          { lbl: () => (s92du.obe ? 'HIDE OBE' : 'SHOW OBE'), on: () => s92du.obe, act: () => { s92du.obe = !s92du.obe; _s92dSave(); } }, {}, {}, {}, {}],
      },
    },
    // HLTH · UTIL — 63e-s92mfd.js(MDC · HUMS · AGW · EPAC · CONFIG)
    HLTH: typeof s92HlthMenus === 'function' ? s92HlthMenus() : { TOP: { L: [], R: [], B: [] } },
    UTIL: typeof s92UtilMenus === 'function' ? s92UtilMenus() : { TOP: { L: [], R: [], B: [] } },
    VIDEO: { TOP: { L: [], R: [], B: [] } },
    RADAR: { TOP: { L: [], R: [], B: [] } },   // 가운데 DU — 라인 셀렉트 키가 없다(아래 레이더 조작 단추)
  };
}
let _s92dM = null;
// HLTH · UTIL 메뉴는 63e-s92mfd.js 가 만든다 — S-92 파일은 기종을 고를 때 늦게 읽혀 63d 와 63e 사이에 그리기가 돌 수 있다.
//   그때 만든 메뉴(HLTH · UTIL 이 빈 것)를 굳혀 두면 끝까지 키가 듣지 않는다 — 63e 가 읽힐 때까지는 굳히지 않는다.
const _s92dFull = () => (typeof acReady !== 'function' || acReady()) && typeof s92HlthMenus === 'function' && typeof s92UtilMenus === 'function';
function _s92dMenu(d) {
  if (!_s92dM || (!_s92dM._full && _s92dFull())) { _s92dM = _s92dMenus(); _s92dM._full = _s92dFull(); }
  if ((d.menu === 'REF' || d.menu === 'CTL') && d.pg === 'PFD' && d.t && performance.now() - d.t > S92D_IDLE_MS) { d.menu = 'TOP'; d.stack = []; }   // REF · CTL 은 45초 동안 누르지 않으면 맨 위로
  const P = _s92dM[d.pg] || _s92dM.PFD;
  return P[d.menu] || P.TOP;
}
function _s92dSpd(s) {
  const o = [1, 2, 4, 8], i = Math.max(0, o.indexOf(_spV(() => simSpeed, 1)));
  _s92dCall('setSimSpeed', o[Math.max(0, Math.min(o.length - 1, i + s))]);
}
const S92D_RNG = [0.5, 1, 2, 5, 10, 20, 40, 80, 160];
function _s92dRng(s) {
  const i = Math.max(0, S92D_RNG.indexOf(s92du.nav.rng));
  s92du.nav.rng = S92D_RNG[Math.max(0, Math.min(S92D_RNG.length - 1, (i < 0 ? 4 : i) + s))]; _s92dSave();
}
// 메뉴 한쪽 줄 — 배열 또는 (화면 상태에 따라 바뀌면) 배열을 돌려주는 함수
const _s92dSide = (m, k) => { const v = m && m[k]; try { return (typeof v === 'function' ? v() : v) || []; } catch (e) { return []; } };
const _s92dVal = (f, d = '') => { try { return typeof f === 'function' ? f() : (f === undefined ? d : f); } catch (e) { return d; } };
function _s92dItem(du, key) {
  const d = s92du[du]; if (!d || !S92D_IDS.includes(du)) return null;
  s92DuUse(du);
  const m = _s92dMenu(d), side = key[0], i = +key.slice(1) - 1;
  return (_s92dSide(m, side)[i]) || null;
}

// ── 키 누름 — 'T:PFD'(화면 단추) · 'OFF' · 'BRT+' … · 'L1'~'L6' · 'R1'~'R6' · 'B1'~'B7' ──
function s92DuKey(du, key) {
  const d = s92du[du];
  if (!d || !key || !S92D_IDS.includes(du)) return false;
  s92DuUse(du);
  if (du === S92D_RDR && (key.startsWith('T:') || /^[LRB]\d$/.test(key))) return false;   // 레이더 전용 — 화면 단추 · 라인 셀렉트 키 없음
  if (/^RB[1-5]$/.test(key)) {   // 레이더 DU 아래 단추 — s92RdrBtn(RB1 CHART · RB2 RANGE · RB3 MODE · RB4 GAIN · RB5 TX/STBY)
    if (du !== S92D_RDR) return false;
    return s92RdrBtn(+key.slice(2));
  }
  else if (key.startsWith('T:')) { const pg = key.slice(2); if (S92D_PAGES.includes(pg)) {
    if (pg === 'VIDEO' && d.pg === 'VIDEO' && !d.off) d.vid = S92D_VID[(S92D_VID.indexOf(d.vid) + 1) % S92D_VID.length];
    d.pg = pg; d.menu = 'TOP'; d.stack = []; d.off = false; } }
  else if (key === 'OFF') d.off = !d.off;
  else if (/^(BRT|LUM|CONT)[+-]$/.test(key)) { const b = key.slice(0, -1).toLowerCase(), s = key.endsWith('+') ? 0.1 : -0.1; d[b] = Math.round(Math.max(0.3, Math.min(1, d[b] + s)) * 10) / 10; }
  else if (/^[LRB]\d$/.test(key)) {
    if (d.off) return false;
    const it = _s92dItem(du, key);
    if (!it || !_s92dVal(it.lbl)) return false;
    if (it.dim && _s92dVal(it.dim, false)) return false;
    if (it.back) { d.menu = d.stack.pop() || 'TOP'; }
    else if (it.go) { d.stack.push(d.menu); d.menu = it.go; }
    else if (it.act) { try { it.act(); } catch (e) { _swallow(e); } }
    d.t = performance.now();
  } else return false;
  _s92dSave();
  s92DuRedraw();
  return true;
}
// 누르고 있으면 되풀이할 키인가(REF · CTL 의 − · +)
function s92DuKeyRep(du, key) { const it = /^[LRB]\d$/.test(key || '') ? _s92dItem(du, key) : null; return !!(it && it.rep); }
function s92DuRedraw() {
  try { if (typeof drawPFD === 'function') drawPFD(); } catch (e) { _swallow(e); }
  try { const w = document.getElementById('sysp-wrap'); if (w && !w.classList.contains('page-hidden') && typeof sysDraw === 'function') sysDraw(); } catch (e) { _swallow(e); }
  try { if (typeof ckpitDraw === 'function') ckpitDraw(); } catch (e) { _swallow(e); }
}
// 조종석 MFD · EICAS 를 누르면 — SYSTEM 팝아웃에 그 DU 를(이미 떠 있으면 DU 만 바꾼다 · 같은 DU 면 닫는다)
function s92DuPop(du) {
  if (!S92D_IDS.includes(du)) return;
  const open = typeof ckConPop !== 'undefined' && ckConPop === 'sysp';
  if (open && s92du.win !== du) { s92du.win = du; _s92dSave(); s92DuRedraw(); return; }
  s92du.win = du; _s92dSave();
  _s92dCall('toggleConsolePop', 'sysp');
}

// ── 그리기 ──
const _s92dLay = new WeakMap();   // 캔버스 → 베젤 자리 { bx, by, k }(누름 셈)
// 칸(x,y,w,h)에 DU 를 — bezel 이 참이면 베젤째(창) · 거짓이면 화면만(조종석 · 베젤은 SVG)
// 그린 뒤 '지금 다루는 DU' 를 되돌린다(키를 누른 뒤 모든 DU 를 다시 그려도 누른 DU 가 그대로 — 63c · 63e 가 읽는 값)
function s92DuPaint(g, c, x, y, w, h, du, bezel) {
  const prev = _s92dCur;
  try { _s92dPaint(g, c, x, y, w, h, du, bezel); } finally { _s92dCur = prev; }
}
function _s92dPaint(g, c, x, y, w, h, du, bezel) {
  if (!(w > 20 && h > 20)) return;
  if (!S92D_IDS.includes(du)) du = S92D_PFDWIN;
  const d = s92DuUse(du);
  g.save();
  if (du === S92D_RDR) {   // 가운데 — 가로 화면 · 아래 레이더 조작 단추(베젤째일 때)
    if (bezel) {
      const B = S92D_RBEZ, k = Math.min(w / B.w, h / B.h), bx = x + (w - B.w * k) / 2, by = y + (h - B.h * k) / 2;
      g.fillStyle = '#17181a'; g.fillRect(x, y, w, h);
      g.save(); g.translate(bx, by); g.scale(k, k); _s92dRBezel(g, d); g.restore();
      if (c) _s92dLay.set(c, { bx, by, k, rdr: true });
      s92DuScreen(g, bx + B.sx * k, by + B.sy * k, B.sw * k, B.sh * k, du);
    } else { if (c) _s92dLay.delete(c); s92DuScreen(g, x, y, w, h, du); }
    g.restore(); return;
  }
  if (bezel) {
    const B = _s92dBez(), k = Math.min(w / B.w, h / B.h), bx = x + (w - B.w * k) / 2, by = y + (h - B.h * k) / 2;
    g.fillStyle = '#17181a'; g.fillRect(x, y, w, h);
    g.save(); g.translate(bx, by); g.scale(k, k); _s92dBezel(g, d); g.restore();
    if (c) _s92dLay.set(c, { bx, by, k });
    s92DuScreen(g, bx + B.sx * k, by + B.sy * k, B.sw * k, B.sh * k, du);
  } else {
    if (c) _s92dLay.delete(c);
    s92DuScreen(g, x, y, w, h, du);
  }
  g.restore();
}
// 화면만 — 그림 좌표 600×800 을 칸에 비율대로 · 키 이름은 베젤 키 자리에 맞춰
function s92DuScreen(g, x, y, w, h, du) {
  if (!S92D_IDS.includes(du)) du = S92D_PFDWIN;
  const d = s92DuUse(du);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#000'; g.fillRect(x, y, w, h);
  if (d.off) { g.restore(); return; }
  if (du === S92D_RDR) { _s92dRadar(g, x, y, w, h); _s92dDim(g, d, x, y, w, h); g.restore(); return; }
  const k = Math.min(w / 600, h / 800), ox = x + (w - 600 * k) / 2, oy = y + (h - 800 * k) / 2;
  try {
    if (d.pg === 'PFD') { if (typeof s92PfdDraw === 'function') s92PfdDraw(g, x, y, w, h, { noKeys: true, du }); }
    else {
      g.save(); g.translate(ox, oy); g.scale(k, k);
      g.beginPath(); g.rect(0, 0, 600, 800); g.clip();
      g.lineCap = 'round'; g.lineJoin = 'round';
      if (d.pg === 'NAV') _s92dNav(g);
      else if (d.pg === 'EICAS') _s92dEicas(g);
      else if (d.pg === 'HLTH') { if (typeof s92HlthDraw === 'function') s92HlthDraw(g, d); }
      else if (d.pg === 'UTIL') { if (typeof s92UtilDraw === 'function') s92UtilDraw(g, d); }
      else _s92dVideo(g, d);
      g.restore();
    }
  } catch (e) { _swallow(e); }
  g.save(); g.translate(ox, oy); g.scale(k, k);
  try { _s92dLabels(g, d, du, w / k, h / k, ox, oy, x, y, k); } catch (e) { _swallow(e); }
  g.restore();
  _s92dDim(g, d, x, y, w, h);
  g.restore();
}
// 밝기(BRT) — 검은 막을 덮는다 · 대비(CONT) — 흐린 회색 막
//   야간에는 오버헤드 INSTR PNL 노브가 함께 줄인다(63b-s92con.js s92LtFactor)
function _s92dDim(g, d, x, y, w, h) {
  const b = d.brt * (typeof s92LtFactor === 'function' ? s92LtFactor('ltInstr') : 1);
  if (b < 1) { g.fillStyle = `rgba(0,0,0,${(1 - b).toFixed(2)})`; g.fillRect(x, y, w, h); }
  if (d.cont < 1) { g.fillStyle = `rgba(60,60,60,${((1 - d.cont) * 0.6).toFixed(2)})`; g.fillRect(x, y, w, h); }
}
// ── 가운데 DU — 레이더 전용(해경 옵션) ──
//   화면은 전탐석(Vendor)의 탐색레이더 그림(37b-msnview.js rdrDrawTo) · 베젤은 가로(라인 셀렉트 키 없음) · 아래 레이더 조작 단추 다섯(s92RdrBtn — CHART · RANGE · MODE · GAIN · TX)
const S92D_RBEZ = { w: 290, h: 252, sx: 15, sy: 15, sw: 260, sh: 196, btn: [89, 117, 145, 173, 201], bw: 18, by: 230 };
function _s92dRadar(g, x, y, w, h) {
  try { s92RdrLblSync(); } catch (e) { _swallow(e); }
  if (typeof rdrDrawTo === 'function') { try { rdrDrawTo(g, x, y, w, h); return; } catch (e) { _swallow(e); } }
  g.fillStyle = '#000'; g.fillRect(x, y, w, h);
  const fs = Math.max(10, Math.round(h / 12));
  g.font = `bold ${fs}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3dff6a';
  g.fillText('RADAR', x + w / 2, y + h / 2);
}
// 레이더 DU 아래 단추 다섯 — 전탐석과 같은 레이더(37-mission.js rdr)를 조종석에서 다룬다.
//   RB1 CHART(해도 — 권한과 상관없이 화면만) · RB2 RANGE(10 → 20 → 50 → 100 → 200 → 10NM) · RB3 MODE(PT · LRS · WX · … 차례로) ·
//   RB4 GAIN(AUTO → 5 → 10 → … → 30 → AUTO) · RB5 TX ↔ STBY. RB2~5 는 레이더 권한(RDR CMD)이 CABIN 이면 듣지 않는다
const S92D_RB_GAIN = [5, 10, 15, 20, 25, 30];
function s92RdrLbl(i) {
  if (typeof rdr === 'undefined') return '';
  return ['CHART', `RNG ${rdr.rng}`, rdr.mode, rdr.agc ? 'G AUTO' : `G ${rdr.gain}`, rdr.tx ? 'TX' : 'STBY'][i - 1] || '';
}
// 조종석 그림(15b-ckpit.js)의 단추 글자 — 값이 바뀌었을 때만 고친다(전탐석에서 바꿔도 DU 를 그릴 때 따라온다)
let _s92RdrSig = '';
function s92RdrLblSync() {
  if (typeof rdr === 'undefined') return;
  const sig = [2, 3, 4, 5].map(s92RdrLbl).join('|'); if (sig === _s92RdrSig) return; _s92RdrSig = sig;
  document.querySelectorAll('.s9-rdrlbl').forEach(e => { const i = +e.dataset.i; e.textContent = s92RdrLbl(i); e.setAttribute('fill', i === 5 && rdr.tx ? '#5dff7e' : '#d9dcdf'); });
}
function s92RdrBtn(n) {
  if (typeof rdr === 'undefined') return false;
  if (n === 1) { if (typeof rdrChartSet !== 'function') return false; rdrChartSet(!rdr.chart); return true; }
  if (typeof rdrCkptOk === 'function' && !rdrCkptOk()) {
    try { uiToast('레이더 권한이 전탐석(CABIN)에 있습니다 — RDR CMD 를 SHARE · CKPT 로', 'warn', 2500); } catch (e) { _swallow(e); }
    return false;
  }
  if (n === 2) { const i = RDR_RNG.indexOf(rdr.rng); rdrRngStep(i >= RDR_RNG.length - 1 ? -(RDR_RNG.length - 1) : 1); }
  else if (n === 3) { rdr.mode = RDR_MODES[(RDR_MODES.indexOf(rdr.mode) + 1) % RDR_MODES.length]; rdrClearPicture(); }
  else if (n === 4) {
    if (rdr.agc) { rdr.agc = false; rdr.gain = S92D_RB_GAIN[0]; }
    else { const i = S92D_RB_GAIN.findIndex(v => v > rdr.gain); if (i < 0) rdr.agc = true; else rdr.gain = S92D_RB_GAIN[i]; }
  }
  else if (n === 5) rdrTx(!rdr.tx);
  s92RdrLblSync();
  return true;
}
function _s92dRBezel(g, d) {
  const B = S92D_RBEZ;
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const gr = g.createLinearGradient(0, 0, 0, B.h); gr.addColorStop(0, '#55585d'); gr.addColorStop(0.3, '#4a4d52'); gr.addColorStop(1, '#3c3f43');
  rr(0, 0, B.w, B.h, 6); g.fillStyle = gr; g.fill(); g.strokeStyle = '#0c0d0f'; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = '#0a0b0c'; g.fillRect(B.sx - 3, B.sy - 3, B.sw + 6, B.sh + 6);
  // 레이더 조작 단추 다섯 — CHART · RANGE · MODE · GAIN · TX/STBY(켜지면 초록 글자)
  B.btn.forEach(bx => { rr(bx - B.bw / 2, B.by - 7, B.bw, 14, 2); g.fillStyle = '#2a2d31'; g.fill(); g.strokeStyle = '#121416'; g.lineWidth = 0.8; g.stroke(); });
  g.font = 'bold 4.2px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  B.btn.forEach((bx, i) => {   // 단추 글자 — 지금 값(CHART 켜짐 · TX 는 초록)
    const on = typeof rdr !== 'undefined' && (i === 0 ? rdr.chart : i === 4 ? rdr.tx : false);
    g.fillStyle = on ? '#5dff7e' : '#d9dcdf'; g.fillText(s92RdrLbl(i + 1), bx, B.by);
  });
  g.font = 'bold 5px Arial, Helvetica, sans-serif'; g.fillStyle = '#d9dcdf';
  g.fillText('RADAR', B.w / 2, B.by + 13);
  [[6, 6], [B.w - 6, 6], [6, B.h - 6], [B.w - 6, B.h - 6]].forEach(([sx, sy]) => { g.strokeStyle = '#0d0e10'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(sx - 2.5, sy); g.lineTo(sx + 2.5, sy); g.moveTo(sx, sy - 2.5); g.lineTo(sx, sy + 2.5); g.stroke(); });
}
// 키 자리(그림 좌표) — 베젤의 화면(172×226)에 600×800 을 맞춘 것과 같은 셈
function _s92dKeyPos() {
  const B = _s92dBez(), k = Math.min(B.sw / 600, B.sh / 800), ox = (B.sw - 600 * k) / 2, oy = (B.sh - 800 * k) / 2;
  return { side: B.side.map(v => (v - B.sy - oy) / k), bot: B.bot.map(v => (v - B.sx - ox) / k) };
}
function _s92dLabels(g, d, du) {
  const m = _s92dMenu(d), P = _s92dKeyPos();
  g.textBaseline = 'middle';
  const one = (it, x, y, al) => {
    if (!it) return;
    const lbl = _s92dVal(it.lbl), sub = _s92dVal(it.sub);
    if (!lbl) return;
    const on = _s92dVal(it.on, false), dim = _s92dVal(it.dim, false), warn = _s92dVal(it.warn, '');
    const maxW = al === 'center' ? 80 : 150;
    g.textAlign = al;
    // 아래 키 이름이 넓으면 두 줄로(CURR FAULT · CREW CHANGE …)
    if (al === 'center' && lbl.includes(' ')) { g.font = _spF(18); if (g.measureText(lbl).width > maxW) {
      const i = lbl.lastIndexOf(' '), L2 = [lbl.slice(0, i), lbl.slice(i + 1)]; let f2 = 16; g.font = _spF(f2);
      while (f2 > 11 && Math.max(...L2.map(t => g.measureText(t).width)) > maxW) { f2--; g.font = _spF(f2); }
      const tw = Math.max(...L2.map(t => g.measureText(t).width));
      g.fillStyle = on ? S92P_C.grn : 'rgba(0,0,0,.72)'; g.fillRect(x - tw / 2 - 4, y - 21, tw + 8, 40);
      if (it.go) { g.strokeStyle = S92P_C.wht; g.lineWidth = 1.6; g.strokeRect(x - tw / 2 - 4, y - 21, tw + 8, 40); }
      g.fillStyle = on ? '#000' : dim ? '#6a6e72' : S92P_C.wht; g.fillText(L2[0], x, y - 9); g.fillText(L2[1], x, y + 10);
      return;
    } }
    let fs = 18; g.font = _spF(fs);
    while (fs > 11 && g.measureText(lbl).width > maxW) { fs--; g.font = _spF(fs); }   // 키 사이에 맞춰 줄인다
    const tw = g.measureText(lbl).width, bx = al === 'left' ? x : al === 'right' ? x - tw : x - tw / 2;
    g.fillStyle = on ? S92P_C.grn : warn === 'W' ? S92P_C.red : warn === 'C' ? S92P_C.yel : 'rgba(0,0,0,.72)';
    g.fillRect(bx - 4, y - 12, tw + 8, 24);
    if (it.go) { g.strokeStyle = S92P_C.wht; g.lineWidth = 1.6; g.strokeRect(bx - 4, y - 12, tw + 8, 24); }
    g.fillStyle = on || warn ? '#000' : dim ? '#6a6e72' : S92P_C.wht;
    g.fillText(lbl, x, y + 1);
    if (sub) {
      g.font = _spF(16); const sw = g.measureText(sub).width, sx = al === 'left' ? x : al === 'right' ? x - sw : x - sw / 2;
      const sy = al === 'center' ? y - 24 : y + 23;
      g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(sx - 3, sy - 10, sw + 6, 20);
      g.fillStyle = S92P_C.cyn; g.fillText(sub, x, sy);
    }
  };
  _s92dSide(m, 'L').forEach((it, i) => one(it, 6, P.side[i], 'left'));
  _s92dSide(m, 'R').forEach((it, i) => one(it, 594, P.side[i], 'right'));
  _s92dSide(m, 'B').forEach((it, i) => one(it, Math.max(40, Math.min(560, P.bot[i])), 786, 'center'));
}

// ── 베젤(그림 좌표 230×285 · 15b-ckpit.js _ckpitS92Bez 와 같은 자리) ──
function _s92dBezel(g, d) {
  const B = _s92dBez();
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const gr = g.createLinearGradient(0, 0, 0, B.h); gr.addColorStop(0, '#55585d'); gr.addColorStop(0.3, '#4a4d52'); gr.addColorStop(1, '#3c3f43');
  rr(0, 0, B.w, B.h, 6); g.fillStyle = gr; g.fill(); g.strokeStyle = '#0c0d0f'; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = '#0a0b0c'; g.fillRect(B.sx - 3, B.sy - 3, B.sw + 6, B.sh + 6);
  const lum = 0.45 + 0.55 * d.lum, txt = `rgba(${Math.round(225 * lum + 30)},${Math.round(228 * lum + 27)},${Math.round(232 * lum + 23)},1)`;
  const T = (x, y, t, fs = 5) => { g.font = `bold ${fs}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = txt; g.fillText(t, x, y); };
  const key = (x, y, w, h) => { rr(x, y, w, h, 1.6); g.fillStyle = '#2a2d31'; g.fill(); g.strokeStyle = '#121416'; g.lineWidth = 0.8; g.stroke();
    g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.22, 0, Math.PI * 2); g.fillStyle = '#e8eaec'; g.fill(); };
  // OFF 노브
  g.beginPath(); g.arc(13, 13, 6.5, 0, Math.PI * 2); g.fillStyle = '#1a1c1e'; g.fill(); g.strokeStyle = '#6a6e74'; g.lineWidth = 1; g.stroke();
  g.beginPath(); g.moveTo(13, 13); g.lineTo(13 + 5 * Math.sin(d.off ? -0.9 : 0.6), 13 - 5 * Math.cos(d.off ? -0.9 : 0.6)); g.strokeStyle = '#d9dcdf'; g.lineWidth = 1.2; g.stroke();
  T(26, 22, 'OFF', 4.4);
  // 화면 단추 — 고른 화면은 밝게
  S92D_PAGES.forEach((t, i) => {
    const x = 42 + i * 26; rr(x, 6, 20, 11, 1.8); g.fillStyle = d.pg === t ? '#5c6168' : '#2a2d31'; g.fill(); g.strokeStyle = '#8a8e93'; g.lineWidth = 0.6; g.stroke();
    T(x + 10, 11.8, t, t.length > 4 ? 3.9 : 4.4);
  });
  // 양옆 라인 셀렉트 키 · 화면까지 흰 선
  B.side.forEach(yy => {
    key(B.lx - 7, yy - 5, 14, 10); key(B.rx - 7, yy - 5, 14, 10);
    g.strokeStyle = '#e8eaec'; g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(B.lx + 8, yy); g.lineTo(B.sx - 4, yy); g.moveTo(B.rx - 8, yy); g.lineTo(B.sx + B.sw + 4, yy); g.stroke();
  });
  for (let i = 0; i < B.side.length - 1; i++) { const yy = (B.side[i] + B.side[i + 1]) / 2; rr(B.lx - 4, yy - 1.4, 8, 2.8, 1.4); g.fillStyle = '#2a2d31'; g.fill(); rr(B.rx - 4, yy - 1.4, 8, 2.8, 1.4); g.fill(); }
  // BRT · LUM · CONT ±
  const pm = (x, y, lbl, ly) => { T(x, ly, lbl, 4.4); [['+', y], ['−', y + 8]].forEach(([s, yy]) => { rr(x - 5, yy - 3.5, 10, 7, 1.4); g.fillStyle = '#2a2d31'; g.fill(); g.strokeStyle = '#121416'; g.lineWidth = 0.6; g.stroke(); T(x, yy + 0.3, s, 6); }); };
  pm(B.rx, 44, 'BRT', 36); pm(B.lx, 244, 'LUM', 236); pm(B.rx, 244, 'CONT', 236);
  // 아래 키
  B.bot.forEach(xx => key(xx - 6.5, B.by - 5, 13, 10));
  // 나사
  [[6, 279], [224, 279], [224, 6]].forEach(([sx, sy]) => { g.strokeStyle = '#0d0e10'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(sx - 2.5, sy); g.lineTo(sx + 2.5, sy); g.moveTo(sx, sy - 2.5); g.lineTo(sx, sy + 2.5); g.stroke(); });
}
// 누른 자리(캔버스 px) → 키 이름
function s92DuHit(px, py, lay) {
  if (!lay) return null;
  if (lay.rdr) {   // 가운데 레이더 DU — 라인 셀렉트 키는 없고 아래 단추 다섯(RB1 = 해도 CHART)
    const B = S92D_RBEZ, u = (px - lay.bx) / lay.k, v = (py - lay.by) / lay.k;
    if (Math.abs(v - B.by) > 8) return null;
    const i = B.btn.findIndex(bx => Math.abs(u - bx) <= B.bw / 2 + 1); return i < 0 ? null : 'RB' + (i + 1);
  }
  const B = _s92dBez(), u = (px - lay.bx) / lay.k, v = (py - lay.by) / lay.k;
  if (u < 0 || v < 0 || u > B.w || v > B.h) return null;
  if (Math.hypot(u - 13, v - 13) < 9) return 'OFF';
  if (v >= 3 && v <= 20) { const i = Math.floor((u - 42) / 26); if (i >= 0 && i < 6 && u - 42 - i * 26 <= 22) return 'T:' + S92D_PAGES[i]; }
  for (const [x, y, n] of [[B.rx, 44, 'BRT'], [B.lx, 244, 'LUM'], [B.rx, 244, 'CONT']]) {
    if (Math.abs(u - x) <= 7) { if (Math.abs(v - y) <= 4) return n + '+'; if (Math.abs(v - y - 8) <= 4) return n + '-'; }
  }
  for (let i = 0; i < B.side.length; i++) {
    if (Math.abs(v - B.side[i]) > 11) continue;
    if (u < B.sx + 30) return 'L' + (i + 1);              // 키 · 화면 왼쪽 가장자리 이름
    if (u > B.sx + B.sw - 30) return 'R' + (i + 1);
  }
  if (v > B.sy + B.sh - 14) {
    let bi = -1, bd = 13;
    B.bot.forEach((x, i) => { const dd = Math.abs(u - x); if (dd < bd) { bd = dd; bi = i; } });
    if (bi >= 0) return 'B' + (bi + 1);
  }
  return null;
}
// 창의 캔버스(PFD #pfd · SYSTEM)를 누르면 — 키(누르고 있으면 되풀이)
function _s92dBind(c, duOf) {
  if (!c || c._s92d) return;
  c._s92d = 1;
  let rep = null, hold = null;
  const stop = () => { clearTimeout(hold); clearInterval(rep); hold = rep = null; };
  c.addEventListener('pointerdown', e => {
    const lay = _s92dLay.get(c);
    if (!lay) return;
    const r = c.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return;
    const key = s92DuHit((e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height, lay);
    if (!key) return;
    e.preventDefault(); e.stopPropagation();
    const du = duOf();
    s92DuKey(du, key);
    stop();
    if (s92DuKeyRep(du, key)) hold = setTimeout(() => { rep = setInterval(() => s92DuKey(du, key), 90); }, 380);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => c.addEventListener(ev, stop));
}
// SYSTEM 창(18-system.js sysDraw) — S-92 면 s92du.win 의 DU 를 베젤째
function s92SysDraw(E) {
  if (!(typeof acIs === 'function' && acIs('s92'))) return false;
  const c = E.c, g = E.g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  s92DuPaint(g, c, 0, 0, c.width, c.height, s92du.win, true);
  _s92dBind(c, () => s92du.win);
  const slot = document.getElementById('sysp-map'); if (slot && slot.style.display !== 'none') slot.style.display = 'none';
  return true;
}
// PFD 창(03-pfd.js drawPFD) — #pfd 는 베젤째 · 조종석 DU 는 화면만
function s92PfdPaint(g, c, W, H, roomH) {
  const own = c && c.id === 'pfd';
  s92DuPaint(g, c, 0, 0, W, own ? roomH : H, S92D_PFDWIN, own);
  if (own) _s92dBind(c, () => S92D_PFDWIN);
}

// ── 공용 그림 조각 ──
const _s92dT = (g, t, x, y, fs, col = S92P_C.wht, al = 'center') => { g.font = _spF(fs); g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(t, x, y); };
// CAS 글상자 — 레벨 1(경고 · 빨강) · 2(주의 · 노랑) · 3(조언 · 흰)
function _s92dCasList(lv) {
  try { if (typeof casUpdate === 'function') casUpdate(); return (typeof casSorted === 'function' ? casSorted() : []).filter(m => lv.includes(m.lvl)); } catch (e) { return []; }
}
// EICAS CAS 글 쪽 수(왼쪽 경고 · 주의 상자 기준 · 한 쪽 5줄) — PAGE ▲ · ▼
function _s92dCasPages() { return Math.max(1, Math.ceil(Math.max(_s92dCasList([1, 2]).length, _s92dCasList([3, 4, 5]).length) / 5)); }
function _s92dCasBox(g, x, y, w, h, lv, border, pg = 0) {
  g.strokeStyle = border; g.lineWidth = 2.4; g.strokeRect(x, y, w, h);
  const L = _s92dCasList(lv), n = Math.floor((h - 8) / 24), o = Math.min(pg, Math.max(0, Math.ceil(L.length / n) - 1)) * n;
  if (o) _s92dT(g, '▲', x + w - 8, y + 18, 15, S92P_C.wht, 'right');
  L.slice(o, o + n).forEach((m, i) => {
    const t = String(m.t).toUpperCase(); let fs = 20; g.font = _spF(fs);
    while (fs > 12 && g.measureText(t).width > w - 14) { fs--; g.font = _spF(fs); }   // 상자 폭에 맞춰 줄인다
    _s92dT(g, t, x + 7, y + 26 + i * 24, fs, m.lvl === 1 ? S92P_C.red : m.lvl === 2 ? S92P_C.yel : S92P_C.wht, 'left');
  });
  if (L.length > o + n) _s92dT(g, `+${L.length - o - n} ▼`, x + w - 6, y + h - 6, 15, S92P_C.wht, 'right');
}
// 항법 정보 묶음(오른쪽 아래) — 63c-s92pfd.js _s92pNav 와 같은 값
function _s92dNavBlock(g, x, y) {
  const src = _spV(() => navSrc, 'FMS'), fms = src === 'FMS';
  let id = '----', dist = null, dtk = null;
  try {
    if (fms && S.awp >= 0 && S.awp < S.wps.length) { const w = S.wps[S.awp]; id = String(w.name || w.id || w.ident || 'WPT').slice(0, 6); dist = distance(S.lat, S.lon, w.lat, w.lon); }
    else if (!fms && navLat !== null) { id = src; dist = distance(S.lat, S.lon, navLat, navLon); }
    dtk = toMag(activeCrs());
  } catch (e) { _swallow(e); }
  const col = fms ? S92P_C.grn : S92P_C.grn;
  _s92dT(g, fms ? 'FMS' : src, x + 14, y, 19, col, 'left');
  g.strokeStyle = col; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y - 26); g.lineTo(x + 34, y - 26); g.moveTo(x + 26, y - 31); g.lineTo(x + 34, y - 26); g.lineTo(x + 26, y - 21); g.stroke();
  _s92dT(g, dist != null ? `${dist.toFixed(1)} NM` : '--.- NM', x, y + 22, 21, col, 'left');
  g.setLineDash([8, 5]); g.strokeStyle = S92P_C.wht; g.lineWidth = 1.6; g.strokeRect(x - 4, y + 34, 120, 24); g.setLineDash([]);
  _s92dT(g, `${fms ? 'FMS' : src}  ${dtk != null ? _s92d3(dtk) : '---'}`, x + 2, y + 53, 18, S92P_C.wht, 'left');
  _s92dT(g, id, x, y + 82, 21, S92P_C.wht, 'left');
  _s92dT(g, `DTK ${dtk != null ? _s92d3(dtk) : '---'}`, x, y + 106, 18, S92P_C.wht, 'left');
  const gs = _spV(() => groundSpdKt(), _spV(() => S.spd, 0));
  let ttg = '--:--';
  if (dist != null && gs > 5) { const mm = dist / gs * 60; ttg = `${Math.floor(mm)}:${String(Math.round((mm % 1) * 60)).padStart(2, '0')}`; }
  _s92dT(g, 'TTG', x, y + 132, 15, S92P_C.wht, 'left'); _s92dT(g, ttg, x + 36, y + 132, 22, S92P_C.wht, 'left');
}

// ── NAV — 지도 화면(기수 위 · 나침반 호 · 거리 고리 · 지형 · 비행 계획 · 바람 · 위치 · 전파고도 · CAS) ──
//   DCTR(기본): 기체를 아래쪽에 두고 앞을 넓게(호) · 끄면 가운데 둥근 나침반
let _s92dTer = { t: 0, key: '', cells: [] };
function _s92dTerCells(lat0, lon0, hdg, rng, alt) {
  const now = performance.now(), key = `${rng}|${Math.round(hdg / 3)}|${lat0.toFixed(3)}|${lon0.toFixed(3)}|${Math.round(alt / 100)}`;
  if (now - _s92dTer.t < 900 && _s92dTer.key === key) return _s92dTer.cells;
  if (now - _s92dTer.t < 400) return _s92dTer.cells;
  const N = 46, cells = [], cosL = Math.cos(lat0 * Math.PI / 180), h = hdg * Math.PI / 180, ch = Math.cos(h), sh = Math.sin(h);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const ux = (i + 0.5) / N * 2 - 1, uy = (j + 0.5) / N * 2 - 1;           // 화면 둘레 −1 ~ 1(위가 기수)
    const ex = ux * rng * 1.15, ny = -uy * rng * 1.15;                          // 기수 축 NM
    const eN = ny * ch - ex * sh, eE = ny * sh + ex * ch;                        // 북 · 동 NM
    const t = (typeof terrainFtAt === 'function') ? terrainFtAt(lat0 + eN / 60, lon0 + eE / (60 * cosL)) : null;
    if (t == null || t < 30) { cells.push([ux, uy, -1, 0]); continue; }   // 바다(DIGIMAP 만 그린다)
    const c = t > alt + 1000 ? 3 : t > alt - 250 ? 2 : t > alt - 2000 ? 1 : 0;   // TAWS — 위 1000ft 넘게 빨강 · 아래 250ft 안 노랑 · 2000ft 안 진한 녹색 · 그 아래 옅은 녹색
    cells.push([ux, uy, c, t]);
  }
  _s92dTer = { t: now, key, cells };
  return cells;
}
let _s92dPat = null;
function _s92dPats(g) {
  if (_s92dPat) return _s92dPat;
  const mk = col => { const c = document.createElement('canvas'); c.width = c.height = 6; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 3, 3); x.fillRect(3, 3, 3, 3); return g.createPattern(c, 'repeat'); };
  const lo = (() => { const c = document.createElement('canvas'); c.width = c.height = 6; const x = c.getContext('2d'); x.fillStyle = '#2fb84a'; x.fillRect(0, 0, 2, 2); x.fillRect(3, 3, 2, 2); return g.createPattern(c, 'repeat'); })();
  _s92dPat = { 0: lo, 1: mk('#2fb84a'), 2: mk('#e8d23a'), 3: mk('#e83a3a') };
  return _s92dPat;
}
// 바탕 겹(OVLY) — TER(TWS 지형 경고 점) · MAP(DIGIMAP — 바다 남색 · 땅 높이 색) · WXR(기상 레이더 — 앞 ±60° 훑는 빛 · 비 자료 없으면 빈 화면)
function _s92dLayer(g, ov, cx, cy, R, rng, alt, hdg, inhb) {
  if (!ov || ov === 'OFF' || !Number.isFinite(S.lat) || !Number.isFinite(S.lon)) return;
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
  if (ov === 'WXR') {
    const a0 = -Math.PI / 2 - Math.PI / 3, sw = (performance.now() / 1600) % 2, a = a0 + (sw < 1 ? sw : 2 - sw) * Math.PI * 2 / 3;
    g.fillStyle = 'rgba(46,200,90,.10)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a - 0.08, a + 0.08); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(46,200,90,.45)'; g.lineWidth = 1.4; g.setLineDash([6, 8]);
    [a0, a0 + Math.PI * 2 / 3].forEach(b => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(b) * R, cy + Math.sin(b) * R); g.stroke(); });
    g.setLineDash([]); g.restore(); return;
  }
  if (inhb && ov === 'TER') { g.restore(); return; }
  const cells = _s92dTerCells(S.lat, S.lon, _spV(() => S.hdg, 0), rng, alt), P = _s92dPats(g), sz = R * 1.15 / 23 + 0.6;
  cells.forEach(([ux, uy, c, t]) => {
    if (ov === 'TER') { if (c < 0) return; g.fillStyle = P[c]; }
    else g.fillStyle = c < 0 ? '#0b2a52' : t < 300 ? '#2f5a2a' : t < 1000 ? '#55702e' : t < 2500 ? '#7a6a36' : '#8a5a3a';
    g.fillRect(cx + ux * R * 1.15 - sz / 2, cy + uy * R * 1.15 - sz / 2, sz, sz);
  });
  g.restore();
}
// TFC — TCAS 표적(33-train4.js traffic) · 기수 위 · 거리 비율(ppn)대로
function _s92dTfc(g, cx, cy, ppn, hdg) {
  const L = _spV(() => tcasTargets(), []); if (!L || !L.length) return;
  const a = -hdg * Math.PI / 180, cl = Math.cos(S.lat * Math.PI / 180);
  L.forEach(t => {
    if (!Number.isFinite(t.lat) || !Number.isFinite(t.lon)) return;
    const dn = (t.lat - S.lat) * 60, de = (t.lon - S.lon) * 60 * cl, x = cx + (de * Math.cos(a) + dn * Math.sin(a)) * ppn, y = cy - (dn * Math.cos(a) - de * Math.sin(a)) * ppn, s = 9;
    const col = t.st === 'RA' ? S92P_C.red : t.st === 'TA' ? '#ffb000' : S92P_C.cyn;
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
    if (t.st === 'RA') g.rect(x - s, y - s, s * 2, s * 2); else if (t.st === 'TA') g.arc(x, y, s, 0, 7);
    else { g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); }
    if (t.st === 'OT' || !t.st) g.stroke(); else g.fill();
    const rel = Math.round((t.rel || 0) / 100);
    _s92dT(g, `${rel >= 0 ? '+' : '−'}${String(Math.abs(rel)).padStart(2, '0')}`, x, rel >= 0 ? y - s - 4 : y + s + 18, 16, col);
  });
}
function _s92dNav(g) {
  const N = s92du.nav, hdg = _spV(() => hdgInd(), _spV(() => S.hdg, 0)), alt = _spV(() => S.alt, 0);
  // FULL — 둥근 나침반(가운데 · DCTR 이면 기체를 아래로 옮겨 앞을 넓게) · ARC — 기체를 아래에 두고 앞쪽 호만
  const arc = N.fmt === 'ARC', cx = 300, cy = arc ? 600 : N.dc ? 500 : 400, R = arc ? 430 : N.dc ? 290 : 215, rng = N.rng, ppn = R / rng;
  g.fillStyle = '#000'; g.fillRect(0, 0, 600, 800);
  g.save(); g.beginPath(); g.rect(0, 66, 600, 534); g.clip();
  _s92dLayer(g, N.ovly, cx, cy, R, rng, alt, hdg, N.terInhb);
  if (N.tfc) _s92dTfc(g, cx, cy, ppn, hdg);
  g.restore();
  // 거리 고리(흰 · 다섯) · 숫자 — ARC 는 기체 앞(위쪽)만
  g.save(); if (arc) { g.beginPath(); g.rect(0, 0, 600, cy + 4); g.clip(); }
  g.strokeStyle = S92P_C.wht; g.lineWidth = 2.6;
  for (let i = 1; i <= 5; i++) { g.beginPath(); g.arc(cx, cy, R * i / 5, 0, Math.PI * 2); g.stroke(); }
  for (let i = 1; i <= 4; i++) {
    const rr = R * i / 5, v = rng * i / 5, t = v < 1 ? v.toFixed(1) : String(Math.round(v * 10) / 10);
    if (arc) _s92dT(g, t, cx - Math.sin(0.7) * rr - 6, cy - Math.cos(0.7) * rr - 6, 18, S92P_C.wht, 'right');
    else { const a = 0.6; _s92dT(g, t, cx + Math.sin(a) * rr + 6, cy + Math.cos(a) * rr * -0.35 + rr * 0.32, 18); }
  }
  // 나침반 눈금 · 숫자(밖 고리)
  g.save(); g.translate(cx, cy);
  for (let d = 0; d < 360; d += 5) {
    const a = (d - hdg) * Math.PI / 180, big = d % 10 === 0, l = big ? 14 : 8;
    g.strokeStyle = S92P_C.wht; g.lineWidth = big ? 2.4 : 1.6;
    g.beginPath(); g.moveTo(Math.sin(a) * R, -Math.cos(a) * R); g.lineTo(Math.sin(a) * (R + l), -Math.cos(a) * (R + l)); g.stroke();
    if (d % 30 === 0) { const t = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d] || String(d / 10); _s92dT(g, t, Math.sin(a) * (R + 30), -Math.cos(a) * (R + 30) + 8, d % 90 === 0 ? 24 : 21); }
  }
  // 기수 칸 · 선택 기수(자홍 표지)
  const sh = (_spV(() => selHdg, hdg) - hdg) * Math.PI / 180;
  g.fillStyle = S92P_C.mag; g.save(); g.rotate(sh); g.beginPath(); g.moveTo(-11, -R - 2); g.lineTo(-11, -R - 14); g.lineTo(-4, -R - 14); g.lineTo(0, -R - 6); g.lineTo(4, -R - 14); g.lineTo(11, -R - 14); g.lineTo(11, -R - 2); g.closePath(); g.fill(); g.restore();
  g.restore(); g.restore();
  g.fillStyle = '#000'; g.fillRect(cx - 34, cy - R - 64, 68, 32); g.strokeStyle = S92P_C.wht; g.lineWidth = 2.4; g.strokeRect(cx - 34, cy - R - 64, 68, 32);
  _s92dT(g, _s92d3(_spV(() => toMag(hdg), hdg)), cx, cy - R - 39, 26);
  g.fillStyle = S92P_C.wht; g.beginPath(); g.moveTo(cx - 8, cy - R - 32); g.lineTo(cx, cy - R - 20); g.lineTo(cx + 8, cy - R - 32); g.closePath(); g.fill();
  // 비행 계획 — 지난 다리 흰 · 지금 다리 자홍 · 점은 네 갈래 별
  const P = (lat, lon) => { const dn = (lat - S.lat) * 60, de = (lon - S.lon) * 60 * Math.cos(S.lat * Math.PI / 180), a = -hdg * Math.PI / 180;
    return [cx + (de * Math.cos(a) + dn * Math.sin(a)) * ppn, cy - (dn * Math.cos(a) - de * Math.sin(a)) * ppn]; };
  try {
    const W = Array.isArray(S.wps) ? S.wps : [], aw = _spV(() => S.awp, -1);
    g.save(); g.beginPath(); g.rect(0, 70, 600, 560); g.clip();
    for (let i = 1; i < W.length; i++) {
      const a = P(W[i - 1].lat, W[i - 1].lon), b = P(W[i].lat, W[i].lon);
      g.strokeStyle = i === aw ? S92P_C.mag : S92P_C.wht; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    if (aw >= 0 && aw < W.length && (aw === 0 || W.length === 1)) { const b = P(W[aw].lat, W[aw].lon); g.strokeStyle = S92P_C.mag; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(b[0], b[1]); g.stroke(); }
    W.forEach((w, i) => {
      const [x, y] = P(w.lat, w.lon); if (x < -20 || x > 620 || y < 50 || y > 650) return;
      const col = i === aw ? S92P_C.mag : S92P_C.wht;
      g.fillStyle = col; g.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, r = q % 2 ? 4 : 13; g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } g.closePath(); g.fill();
      _s92dT(g, String(w.name || w.id || w.ident || '').slice(0, 6), x + 14, y - 8, 19, col, 'left');
      if (Number.isFinite(w.alt) && w.alt > 0) _s92dT(g, String(Math.round(w.alt)), x + 82, y + 12, 18, col, 'left');
    });
    // 항법 원천(VOR · ILS) 자리 — 초록 원
    if (_spV(() => navSrc, 'FMS') !== 'FMS' && _spV(() => navLat, null) !== null) { const [x, y] = P(navLat, navLon); g.strokeStyle = S92P_C.grn; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  } catch (e) { _swallow(e); }
  // 기체(가운데 흰 십자)
  g.strokeStyle = S92P_C.wht; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy - 18); g.lineTo(cx, cy + 22); g.moveTo(cx - 14, cy - 2); g.lineTo(cx + 14, cy - 2); g.moveTo(cx - 7, cy + 18); g.lineTo(cx + 7, cy + 18); g.stroke();
  // 커서 — 기체 앞 거리 고리 하나 자리에 십자 · 위치
  if (N.cursor) {
    const yy = cy - R * 0.4; g.strokeStyle = S92P_C.cyn; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 16, yy); g.lineTo(cx + 16, yy); g.moveTo(cx, yy - 16); g.lineTo(cx, yy + 16); g.stroke();
    _s92dT(g, `${(rng * 0.4).toFixed(1)} NM`, cx + 22, yy - 8, 17, S92P_C.cyn, 'left');
  }
  // 위 — 위치(N · E) · 바람 · 전파고도 AGL · RA(선택 CRHT) · HOV(H.HT)
  const lat = _spV(() => S.lat, 0), lon = _spV(() => S.lon, 0), dm = (v, p, n) => { const a = Math.abs(v), dd = Math.floor(a); return `${v >= 0 ? p : n}  ${String(dd).padStart(p === 'N' ? 2 : 3, '0')}° ${((a - dd) * 60).toFixed(2).padStart(5, '0')}'`; };
  g.fillStyle = '#000'; g.fillRect(150, 6, 236, 56);
  _s92dT(g, dm(lat, 'N', 'S'), 168, 30, 21, S92P_C.wht, 'left'); _s92dT(g, dm(lon, 'E', 'W'), 168, 56, 21, S92P_C.wht, 'left');
  { const ws = _spV(() => windSpd, 0), wd = _spV(() => windDir, 0); _s92dT(g, String(Math.round(ws)), 420, 40, 24);
    g.save(); g.translate(420, 70); g.rotate((wd + 180 - _spV(() => S.hdg, 0)) * Math.PI / 180); g.strokeStyle = S92P_C.wht; g.fillStyle = S92P_C.wht; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(0, 13); g.lineTo(0, -8); g.stroke(); g.beginPath(); g.moveTo(0, -14); g.lineTo(-6, -4); g.lineTo(6, -4); g.closePath(); g.fill(); g.restore(); }
  { const ra = _spV(() => radarAltFt(), 0); if (ra < _spV(() => RA_MAX_FT, 2500)) { _s92dT(g, String(Math.round(ra / 10) * 10), 548, 96, 26); _s92dT(g, 'AGL', 548, 116, 17); } }
  _s92dT(g, `${Math.round(_spV(() => selCrht, 0))} RA`, 594, 170, 18, S92P_C.grn, 'right');
  _s92dT(g, `${Math.round(_spV(() => selHht, 50))} HOV`, 594, 192, 18, S92P_C.wht, 'right');
  // BRG1 원천(청록)
  { const b = _spV(() => brgSrcLabel(1), ''); if (b && b !== 'OFF') { g.strokeStyle = S92P_C.cyn; g.lineWidth = 2.6; g.beginPath(); g.moveTo(452, 556); g.lineTo(486, 556); g.moveTo(478, 551); g.lineTo(486, 556); g.lineTo(478, 561); g.stroke(); _s92dT(g, b, 594, 582, 20, S92P_C.cyn, 'right'); } }
  // 아래 — CAS 글상자 · TCAS-TA · TER · 항법 정보
  g.fillStyle = '#000'; g.fillRect(36, 596, 220, 154);
  _s92dCasBox(g, 40, 600, 212, 146, [1, 2, 3], S92P_C.wht);
  if (N.tfc) _s92dT(g, 'TCAS-TA', 280, 650, 18, S92P_C.wht, 'left');
  const lyr = { TER: N.terInhb ? 'TER INHB' : 'TER', WXR: 'WX  TILT −2.0', MAP: 'DIGIMAP' }[N.ovly];
  if (lyr) _s92dT(g, lyr, 280, 722, 18, N.ovly === 'TER' && N.terInhb ? S92P_C.yel : N.ovly === 'WXR' ? S92P_C.grn : S92P_C.wht, 'left');
  _s92dT(g, arc ? 'ARC' : N.dc ? 'FULL DCTR' : 'FULL', 280, 746, 16, S92P_C.cyn, 'left');
  g.fillStyle = '#000'; g.fillRect(440, 600, 150, 162);
  _s92dNavBlock(g, 452, 626);
}

// ── EICAS — 유압(HYD PRESSURE 1 2 3) · 엔진 칸 둘(NG · TGT · P · T) · MGB(P · T) · 연료 흐름 · 연료량 · CAS 상자 둘 ──
//   막대는 같은 높이에 '최대 연속'(노란 가로줄 0.66) · '한계'(빨간 줄 0.84)가 오게 잰다
const S92D_BAR = { ng: [99, 104.5], tgt: [925, 1000], op: [100, 120], ot: [105, 150], mp: [85, 110], mt: [100, 120] };
function _s92dFrac(v, ylw, red) {
  if (!(v > 0)) return 0;
  if (v <= ylw) return v / ylw * 0.66;
  if (v <= red) return 0.66 + (v - ylw) / (red - ylw) * 0.18;
  return Math.min(1, 0.84 + (v - red) / (red * 0.15) * 0.16);
}
function _s92dHyd(g, cx, cy, psi, n) {
  const r = 22, a0 = Math.PI * 0.62, a1 = Math.PI * 1.38, ang = v => a0 + (a1 - a0) * Math.max(0, Math.min(1, v / 4000));
  g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke();
  g.strokeStyle = S92P_C.grn; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r - 3, ang(2600), ang(3300)); g.stroke();
  g.strokeStyle = S92P_C.red; g.lineWidth = 2.4;
  [2200, 3500].forEach(v => { const a = ang(v); g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9)); g.lineTo(cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5)); g.stroke(); });
  const a = ang(psi), ok = psi >= 2600 && psi <= 3300;
  g.fillStyle = ok ? S92P_C.grn : psi > 0 ? S92P_C.yel : S92P_C.red;
  g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1)); g.lineTo(cx + Math.cos(a + 1.75) * 6, cy + Math.sin(a + 1.75) * 6); g.lineTo(cx + Math.cos(a - 1.75) * 6, cy + Math.sin(a - 1.75) * 6); g.closePath(); g.fill();
  _s92dT(g, String(n), cx - 6, cy + 46, 18);
}
function _s92dBar(g, x, top, h, v, lim, low) {
  const w = 16, f = _s92dFrac(v, lim[0], lim[1]);
  g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.strokeRect(x - w / 2, top, w, h);
  const col = v > lim[1] ? S92P_C.red : v > lim[0] ? S92P_C.yel : S92P_C.grn;
  if (f > 0) { g.fillStyle = col; g.fillRect(x - w / 2 + 2, top + h * (1 - f), w - 4, h * f - 2); }
  g.strokeStyle = S92P_C.red; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - w / 2 - 2, top + h * 0.16); g.lineTo(x + w / 2 + 2, top + h * 0.16); g.stroke();
  if (low) {   // 압력 — 아래 노란(낮음 주의) · 빨간(낮음 경고) 줄
    [[low[0], S92P_C.yel], [low[1], S92P_C.red]].forEach(([lv, cc]) => { const yy = top + h * (1 - _s92dFrac(lv, lim[0], lim[1])); g.strokeStyle = cc; g.beginPath(); g.moveTo(x - w / 2 - 2, yy); g.lineTo(x + w / 2 + 2, yy); g.stroke(); });
  }
  return col;
}
function _s92dEicas(g) {
  g.fillStyle = '#000'; g.fillRect(0, 0, 600, 800);
  let E = null;
  try { E = typeof eisData === 'function' ? eisData() : null; } catch (e) { E = null; }
  const P = (E && E.P) || _spV(() => engParams(), { e1: { ng: 0, tgt: 0, tq: 0, np: 0 }, e2: { ng: 0, tgt: 0, tq: 0, np: 0 }, nr: 0 });
  const hyd = E ? E.hyd : [0, 0], rot = (P.nr || 0) > 40;
  // 유압
  _s92dT(g, 'HYD PRESSURE', 302, 46, 19);
  [[hyd[0], 1], [hyd[1], 2], [E && E.hyd3 != null ? E.hyd3 : (rot ? 3010 : 0), 3]].forEach(([psi, n], i) => _s92dHyd(g, 254 + i * 52, 98, psi, n));
  // OBE — 숨겨 둔 값(NR · NP · TQ)
  if (s92du.obe) {
    _s92dT(g, 'NR', 430, 40, 16, S92P_C.wht, 'left'); _s92dT(g, String(Math.round(P.nr || 0)), 590, 40, 20, S92P_C.grn, 'right');
    _s92dT(g, 'NP', 430, 66, 16, S92P_C.wht, 'left'); _s92dT(g, `${Math.round(P.e1.np || 0)}  ${Math.round(P.e2.np || 0)}`, 590, 66, 20, S92P_C.grn, 'right');
    _s92dT(g, 'TQ', 430, 92, 16, S92P_C.wht, 'left'); _s92dT(g, `${Math.round(P.e1.tq || 0)}  ${Math.round(P.e2.tq || 0)}`, 590, 92, 20, S92P_C.grn, 'right');
    _s92dT(g, 'FF', 430, 118, 16, S92P_C.wht, 'left'); _s92dT(g, E ? `${Math.round(E.ff[0])}  ${Math.round(E.ff[1])}` : '--', 590, 118, 20, S92P_C.grn, 'right');
  }
  // 칸 — 모서리를 자른 녹색 테두리(엔진 1 · MGB · 엔진 2) · MGB 아래는 연료 흐름 칸까지 내려간다
  const top = 180, bot = 340, cut = 12;
  const box = (x0, x1) => { g.beginPath(); g.moveTo(x0 + cut, top); g.lineTo(x1 - cut, top); g.lineTo(x1, top + cut); g.lineTo(x1, bot - cut); g.lineTo(x1 - cut, bot); g.lineTo(x0 + cut, bot); g.lineTo(x0, bot - cut); g.lineTo(x0, top + cut); g.closePath(); g.stroke(); };
  g.strokeStyle = S92P_C.grn; g.lineWidth = 2.6;
  box(16, 230); box(368, 584);
  g.beginPath(); g.moveTo(234 + cut, top); g.lineTo(364 - cut, top); g.lineTo(364, top + cut); g.lineTo(364, bot - cut); g.lineTo(350, bot + 4); g.lineTo(350, 418);
  g.moveTo(234 + cut, top); g.lineTo(234, top + cut); g.lineTo(234, bot - cut); g.lineTo(248, bot + 4); g.lineTo(248, 418); g.stroke();
  // 기둥 — 이름 · 값 · 막대
  const barTop = 238, barH = 98;
  const col = (x, lbl, v, lim, low, fmt) => {
    _s92dT(g, lbl, x, 204, 17);
    const c = _s92dBar(g, x, barTop, barH, v, lim, low);
    _s92dT(g, fmt(v), x, 228, 22, c);
  };
  const eop = E ? E.eop : [0, 0], eot = E ? E.eot : [0, 0], mgb = E ? E.mgb : [0, 0];
  const eng = (n, x0) => { const e = n === 1 ? P.e1 : P.e2;
    col(x0, 'NG', e.ng || 0, S92D_BAR.ng, null, v => v.toFixed(1));
    col(x0 + 54, 'TGT', e.tgt || 0, S92D_BAR.tgt, null, v => String(Math.round(v)));
    col(x0 + 104, 'P', eop[n - 1] || 0, S92D_BAR.op, [30, 15], v => String(Math.round(v)));
    col(x0 + 152, 'T', eot[n - 1] || 0, S92D_BAR.ot, null, v => String(Math.round(v)));
    _s92dT(g, String(n), x0 + 30, 332, 18, S92P_C.grn); };
  eng(1, 48); eng(2, 400);
  col(278, 'P', mgb[1] || 0, S92D_BAR.mp, [30, 15], v => String(Math.round(v)));
  col(326, 'T', mgb[0] || 0, S92D_BAR.mt, null, v => String(Math.round(v)));
  ['M', 'G', 'B'].forEach((t, i) => _s92dT(g, t, 302, 290 + i * 17, 16, S92P_C.grn));
  // 최대 연속 — 노란 가로줄(세 칸을 가로질러)
  g.strokeStyle = S92P_C.yel; g.lineWidth = 2.4; g.beginPath(); g.moveTo(16, barTop + barH * 0.34); g.lineTo(584, barTop + barH * 0.34); g.stroke();
  // 연료 흐름
  const ff = E ? E.ff : [0, 0];
  _s92dT(g, 'FLOW', 299, 368, 18); _s92dT(g, 'TOTAL', 299, 388, 18); _s92dT(g, String(Math.round(ff[0] + ff[1])), 299, 412, 22, S92P_C.grn);
  _s92dT(g, '1', 262, 420, 17); _s92dT(g, '2', 343, 420, 17);
  g.strokeStyle = S92P_C.grn; g.lineWidth = 2.4; g.strokeRect(221, 430, 62, 24); g.strokeRect(319, 430, 62, 24);
  _s92dT(g, String(Math.round(ff[0])), 252, 450, 21, S92P_C.grn); _s92dT(g, String(Math.round(ff[1])), 350, 450, 21, S92P_C.grn);
  // 연료량 — 양쪽 막대 · 위로 화살(탱크 → 엔진)
  const q = E ? E.qty : { l: 0, r: 0, tot: 0 };
  const capL = _spV(() => FUEL_FULL.ft1 + FUEL_FULL.aft + FUEL_FULL.f5, 1000), capR = _spV(() => FUEL_FULL.ft2 + FUEL_FULL.fwd, 1000);
  [[244, q.l, capL], [356, q.r, capR]].forEach(([x, v, cap]) => {
    g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.strokeRect(x - 7, 482, 14, 100);
    const f = Math.max(0, Math.min(1, v / Math.max(1, cap))); g.fillStyle = f < 0.1 ? S92P_C.yel : S92P_C.grn; g.fillRect(x - 5, 482 + 100 * (1 - f), 10, 100 * f - 2);
    g.strokeStyle = S92P_C.grn; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, 478); g.lineTo(x, 458); g.stroke();
    g.fillStyle = S92P_C.grn; g.beginPath(); g.moveTo(x - 6, 466); g.lineTo(x, 456); g.lineTo(x + 6, 466); g.closePath(); g.fill();
  });
  _s92dT(g, 'QTY', 299, 498, 18); _s92dT(g, 'TOTAL', 299, 522, 18); _s92dT(g, String(Math.round(q.tot || 0)), 299, 546, 22, S92P_C.grn);
  _s92dT(g, '1  MAIN  2', 299, 571, 17);
  _s92dT(g, String(Math.round(q.l || 0)), 262, 594, 21, S92P_C.grn); _s92dT(g, String(Math.round(q.r || 0)), 338, 594, 21, S92P_C.grn);
  // CAS — 왼쪽 노란 상자(경고 · 주의) · 오른쪽 흰 상자(조언)
  s92du.casPg = Math.min(s92du.casPg, _s92dCasPages() - 1);
  _s92dCasBox(g, 16, 542, 206, 146, [1, 2], S92P_C.yel, s92du.casPg);
  _s92dCasBox(g, 378, 542, 206, 146, [3, 4, 5], S92P_C.wht, s92du.casPg);
  if (_s92dCasPages() > 1) _s92dT(g, `PAGE ${s92du.casPg + 1}/${_s92dCasPages()}`, 300, 706, 16, S92P_C.wht);
}

// ── VIDEO — VIDEO 단추를 누를 때마다 HOIST(호이스트 카메라 · 24-sar.js) → EO/IR(전탐석 터릿 영상 · 37b-msnview.js) → MAP(움직이는 지도 · 15b-ckpit.js) ──
//   HOIST 를 그리는 동안은 호이스트 카메라(화면 밖 3D 지도)를 거두지 말라고 알린다(24-sar.js _sarCamUpdate 가 본다 · 3초 — 전탐석 msnHoistWant 와 같다)
//   그리기 앞뒤로 적는다 — 처음 카메라를 만들 때 바쁘면 1초 넘게 걸려, 앞에만 적으면 다 만들자마자 '안 쓴다'로 보고 거뒀다
let _s92HoistT = -1e9;
function s92HoistWant() { return performance.now() - _s92HoistT < 3000; }
function _s92dVideo(g, d) {
  const v = (d && S92D_VID.includes(d.vid)) ? d.vid : 'HOIST', X = 12, Y = 84, W = 576, H = 640;
  g.fillStyle = '#000'; g.fillRect(0, 0, 600, 800);
  _s92dT(g, 'VIDEO', 300, 40, 22);
  S92D_VID.forEach((n, i) => { const cx = 150 + i * 150, on = n === v;
    if (on) { g.strokeStyle = S92P_C.cyn; g.lineWidth = 2; g.strokeRect(cx - 60, 52, 120, 26); }
    _s92dT(g, n, cx, 72, 18, on ? S92P_C.cyn : '#7d848a'); });
  let drawn = false;
  try {
    if (v === 'HOIST' && typeof sarHoistCamDrawTo === 'function') { _s92HoistT = performance.now(); sarHoistCamDrawTo(g, X, Y, W, H); _s92HoistT = performance.now(); drawn = true; }
    else if (v === 'EO/IR' && typeof eoirVideoDrawTo === 'function' && typeof EO_ON !== 'undefined' && EO_ON) { eoirVideoDrawTo(g, X, Y, W, H); drawn = true; }
    else if (v === 'MAP' && typeof ckMapDraw === 'function') { ckMapDraw(g, X, Y, W, H); drawn = true; }
  } catch (e) { _swallow(e); }
  if (!drawn) { g.strokeStyle = '#3a3e43'; g.lineWidth = 2; g.strokeRect(X, Y, W, H); _s92dT(g, 'NO VIDEO SIGNAL', 300, Y + H / 2, 26, S92P_C.yel); }
}
