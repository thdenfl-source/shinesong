'use strict';
// ══════════════════════════════════════════════════════
// 37b-msnview.js — 흰수리 전탐석 조작기(탐색등 · VCCP) · EO/IR 영상 · NAVI 지도 칸 · 호이스트 칸 · Vendor 창 · 키보드 · 다른 기기 — 37-mission.js 에서 나눈 조각
//   차례: 37-mission.js → 37c-msn-light.js → 37a-dvr.js → 37b-msnview.js → 37d-msnwin.js(맨 끝 — 해도 · Vendor 창 · 화면 박자 · 등록)
// ══════════════════════════════════════════════════════
// ══ 탐색등 조작기(HSL-1600 HCU) — LSR/OFF · IR/VIS · LAMP/OFF · INIT/STOW · OFFSET · MAN/AUTO · FOCUS · 조이스틱 · 표시등 ══
//   (자세한 기능은 교범을 받아 더한다 — 지금은 켜고 끄기 · 수동/연동 · 지향 · 표시등)
const slc = { lsr: false, ir: false, test: false, dim: 1, rdim: 1, joy: { x: 0, y: 0 }, down: {} };
function slcPress(k, down) {
  if (down) slc.down[k] = true; else delete slc.down[k];
  if (k === 'test') slc.test = down;
  if (!down) { slcRender(); return; }
  switch (k) {
    case 'lsr': slc.lsr = !slc.lsr; break;
    case 'ir': hsl.ir = !hsl.ir; slc.ir = hsl.ir; if (hsl.lamp && !hsl.ir && typeof env !== 'undefined' && env.nvg) _mToast('⚠ 주의 — NVG 를 쓴 조종사의 허락 없이 가시광(VIS)으로 바꾸지 마십시오'); _mNote(`탐조등 ${hsl.ir ? 'IR' : 'VIS'}`); break;
    case 'lamp': hslLampSet(!hsl.lamp); break;
    case 'init': if (hsl.stowed || (hsl.mv && hsl.mv.to === 'STOW')) hslInit(); else hslStow(); break;
    case 'manauto': if (!hsl.pwr) { _mToast('SEARCH LT PWR 꺼짐'); break; } srchMode(srch.mode === 'MAN' ? 'EO' : 'MAN'); break;
    case 'offset': _mToast('탐조등 OFFSET — 기능은 교범을 받아 더합니다'); break;
    case 'hdim:up': slc.dim = Math.min(1, slc.dim + 0.25); break; case 'hdim:dn': slc.dim = Math.max(0.25, slc.dim - 0.25); break;
    case 'rdim:up': slc.rdim = Math.min(1, slc.rdim + 0.25); break; case 'rdim:dn': slc.rdim = Math.max(0.25, slc.rdim - 0.25); break;
  }
  slcRender(); msnRenderPanels();
}
function slcStep(dt) {
  const j = slc.joy; if (Math.hypot(j.x, j.y) < 0.05 || !hsl.pwr || hsl.stowed || hsl.mv) return;
  srch.mode = 'MAN';
  hsl.az = clamp(hsl.az + j.x * Math.abs(j.x) * HSL.azRate * dt, HSL.azMin, HSL.azMax);
  hsl.el = clamp(hsl.el + j.y * Math.abs(j.y) * HSL.elRate * dt, HSL.elMin, HSL.elMax);
}
function slcRender() {
  if (!_msnEl) return;
  const T = slc.test, blink = Math.floor(performance.now() / 400) % 2 === 0;
  const L = { FAULT: hsl.fault, LSR: slc.lsr, LAMP: hsl.lit || (hsl.lamp && blink), PWR: hsl.pwr, BLK: hsl.pwr && (hsl.stowed || !!hsl.mv), AUTO: srch.mode !== 'MAN', IR: hsl.ir, STW: hsl.stowed || (hsl.mv && hsl.mv.to === 'STOW' && blink) };
  _msnEl.querySelectorAll('[data-sll]').forEach(e => { const n = e.dataset.sll; e.classList.toggle('on', !!(T || L[n])); e.classList.toggle('f', n === 'FAULT'); });
  const lm = _msnEl.querySelector('[data-m="slclm"]'); if (lm) { lm.classList.toggle('dim', slc.dim < 0.75); lm.style.opacity = String(0.4 + 0.6 * slc.dim); }
  const kpos = { lsr: slc.lsr, ir: hsl.ir, lamp: hsl.lamp, init: !(hsl.stowed || (hsl.mv && hsl.mv.to === 'STOW')) };
  _msnEl.querySelectorAll('.slc-sw .k').forEach(e => { const v = kpos[e.dataset.slc]; e.classList.toggle('up', !!v); e.classList.toggle('dn', !v); });
  _msnEl.querySelectorAll('.slc-pb b').forEach(e => e.classList.toggle('dn', !!slc.down[e.dataset.slc]));
  const pw = _msnEl.querySelector('[data-mact="slpwr"]'); if (pw) { pw.classList.toggle('on', hsl.pwr); pw.textContent = `SEARCH LT PWR ${hsl.pwr ? 'ON' : 'OFF'}`; }
}
// ══ 탐색레이더 조작기(VCCP — Video Converter Control Panel · FLM 5.20) ══
//   MAP 지도 메뉴 · ESC · CLR 뒤로(하위 메뉴 → 메뉴 닫기) · 메뉴 밖 CLR 은 추적 풀기 · FNC 메인 메뉴(화면 왼쪽 세로) · WXR 강수 겹 · TWS 지형 겹 · COM/TFC 쓰지 않음
//   손잡이: 돌림 — 메뉴가 없으면 거리(RNG), 메뉴가 있으면 칸 옮기기 / 누름 — 메뉴 칸 실행 · 없으면 커서 자리 표적 추적(TRK) / 4축(8방향) — 커서
const nv = { nm: 5, cur: null, ctr: null, pushT: 0 };
const NV_RNG = [1, 2, 5, 10, 20, 40];
// 조종실(하부 콘솔 ⑮ VCCP · CDU 노브)이 다룰 수 있는가 — CABIN 이면 전탐석만
function rdrCkptOk() { return rdr.cmd !== 'CABIN'; }
function rdrSideOk(side) { return side === 'CKPT' ? rdrCkptOk() : rdrCabinOk(); }
let _clnSide = 'CABIN';
function _rdrGuard(k) {
  if (rdrSideOk(_clnSide)) return true;
  // 권한이 없는 쪽 — 메뉴를 열어 RDR > CMD 만 바꿀 수 있다
  if (k === 'fnc' || k === 'esc' || (rdr.menu && (k.startsWith('rot:') || k === 'push' || k === 'clr' || /^n[1-9]$/.test(k)))) return true;
  _mToast(_clnSide === 'CKPT' ? 'RDR CMD CABIN — 전탐석이 레이더를 쥐고 있습니다(FNC → CMD ▷ 를 CKPT · INTRLV 로)'
                              : 'RDR CMD CKPT — 조종실이 레이더를 쥐고 있습니다(FNC → CMD ▷ 를 CABIN · INTRLV 로)');
  return false;
}
// 메뉴 — 누름(실행 · 하위 메뉴 열기) · 뒤로(하위 메뉴 닫기 → 메뉴 닫기)
function rdrMenuPush() {
  const M = RDR_MENU[rdr.menu]; if (!M) return;
  rdr.menuT = performance.now();
  const ok = it => rdrSideOk(_clnSide) || it.any;
  if (rdr.sub !== null) {
    const it = M[rdr.sub].sub[rdr.subI]; if (!it) return;
    if (!ok(it)) { _mToast(`RDR CMD ${RDR_CMD_NM[rdr.cmd]} — CMD 만 바꿀 수 있습니다`); return; }
    it.set(1); return;
  }
  const it = M[rdr.menuI]; if (!it) return;
  if (it.sub) { if (!ok(it)) { _mToast(`RDR CMD ${RDR_CMD_NM[rdr.cmd]} — CMD 만 바꿀 수 있습니다`); return; } rdr.sub = rdr.menuI; rdr.subI = 0; return; }
  if (!ok(it)) { _mToast(`RDR CMD ${RDR_CMD_NM[rdr.cmd]} — CMD 만 바꿀 수 있습니다`); return; }
  it.set(1);
}
function rdrMenuBack() { if (rdr.sub !== null) rdr.sub = null; else rdr.menu = null; }
// side: 'CABIN'(전탐석 VCCP · 처음) · 'CKPT'(조종석 하부 콘솔 ⑮ VCCP) — 두 VCCP 는 같은 레이더(rdr)를 다룬다
function clnPress(k, down, side) {
  _clnSide = side === 'CKPT' ? 'CKPT' : 'CABIN';
  if (k === 'push') {
    if (down) { nv.pushT = performance.now(); return; }
    if (!_rdrGuard('push')) return;
    if (rdr.menu) rdrMenuPush();
    else rdrCursorTrk();
    msnRenderPanels(); vccpRender(); return;
  }
  if (!down || !_rdrGuard(k)) return;
  if (rdr.menu) rdr.menuT = performance.now();
  if (k.startsWith('rot:')) {
    const d = +k.slice(4);
    if (rdr.menu && rdr.sub !== null) { const L = RDR_MENU[rdr.menu][rdr.sub].sub.length; rdr.subI = (rdr.subI + d + L) % L; }
    else if (rdr.menu) rdr.menuI = (rdr.menuI + d + RDR_MENU[rdr.menu].length) % RDR_MENU[rdr.menu].length; else rdrRngStep(d);
    return;
  }
  if (/^n[1-9]$/.test(k)) { if (rdr.menu && rdr.sub !== null) { const L = RDR_MENU[rdr.menu][rdr.sub].sub; const i = +k[1] - 1; if (i < L.length) { rdr.subI = i; rdrMenuPush(); } } msnRenderPanels(); vccpRender(); return; }   // 하위 메뉴 번호 바로 고르기
  if (k.startsWith('pan:')) {
    const d = k.slice(4), lim = rdr.sector / 2;
    if (d.includes('n')) rdr.cur.nm = Math.min(rdr.rng, rdr.cur.nm + rdr.rng * 0.04);
    if (d.includes('s')) rdr.cur.nm = Math.max(0, rdr.cur.nm - rdr.rng * 0.04);
    if (d.includes('e')) rdr.cur.az = Math.min(lim, rdr.cur.az + 2);
    if (d.includes('w')) rdr.cur.az = Math.max(-lim, rdr.cur.az - 2);
    return;
  }
  switch (k) {
    case 'map': rdr.menu = rdr.menu === 'MAP' ? null : 'MAP'; rdr.menuI = 0; rdr.sub = null; rdr.menuT = performance.now(); break;
    case 'fnc': rdr.menu = rdr.menu === 'FNC' ? null : 'FNC'; rdr.menuI = 0; rdr.sub = null; rdr.menuT = performance.now(); break;
    case 'esc': rdrMenuBack(); break;
    case 'clr': if (rdr.menu) rdrMenuBack(); else { if (rdr.tgt) rdrTrack(rdr.tgt, false); rdr.cur = { az: 0, nm: rdr.rng / 2 }; } break;
    case 'wxr': rdr.wxr = !rdr.wxr; rdrClearPicture(); break;
    case 'tws': rdr.tws = !rdr.tws; break;
    case 'com': case 'tfc': break;   // 쓰지 않는다
  }
  msnRenderPanels(); vccpRender();
}
let _slHold = null;
function eoFocusBy(d) { if (eo.geo) eo.geoTrim = clamp(eo.geoTrim + d, -99, 99); else eo.focus = clamp(eo.focus + d, 0, 100); }
function msnAct(a) {
  switch (a) {
    case 'fly': try { toggleSim(); } catch (e) { _swallow(e); } break;
    case 'ais': ais.map = !ais.map; aisMapSync(); _mToast(ais.map ? `AIS — 2D 지도에 겹침(${AIS_NM}NM 안 ${aisTargets().length}척)` : 'AIS — 2D 지도에서 거둠'); break;
    case 'spawn': { const n = msnSpawn(6); _mToast(n ? `선박 표적 ${n}척을 둘레 바다(2~12NM)에 띄웠습니다` : '둘레에 바다가 없어 띄우지 못했습니다(지형을 아직 모르면 잠시 뒤에)'); break; }
    case 'clear': msnVslClear(); break;
    case 'nv+': { const i = NV_RNG.indexOf(nv.nm); nv.nm = NV_RNG[clamp((i < 0 ? 2 : i) - 1, 0, NV_RNG.length - 1)]; break; }
    case 'nv-': { const i = NV_RNG.indexOf(nv.nm); nv.nm = NV_RNG[clamp((i < 0 ? 2 : i) + 1, 0, NV_RNG.length - 1)]; break; }
    case 'nvc': nv.ctr = null; nv.cur = null; break;
    case 'help': msnHelp(); break;
    case 'z+': msnZoom(1); break;   // 화면 확대(37c-msn-light.js _mzInit) — 위 막대 ＋ · − · 100%
    case 'z-': msnZoom(-1); break;
    case 'z0': msnZoom(0); break;
    case 'close': if (msnPopped()) { try { popoutElement('msn'); } catch (e) { _swallow(e); } } msnShow(false); setTimeout(() => { try { applyPanels(); } catch (e) { _swallow(e); } }, 0); break;   // Vendor 창이 고른 것이면 그 창으로 돌아간다
    case 'popout': msnPopout(); break;
    case 'rcmd': rdr.cmd = RDR_CMDS[(RDR_CMDS.indexOf(rdr.cmd) + 1) % 3]; _mNote(`RDR > CMD ${RDR_CMD_NM[rdr.cmd]}`); break;
    case 'rtx': case 'rmode': case 'rng-': case 'rng+': case 'tilt-': case 'tilt+': case 'gain-': case 'gain+': case 'rsec': case 'rfrz': case 'ronly':
      if (!_rdrGuard(a)) break;
      if (a === 'rtx') rdrTx(!rdr.tx);
      else if (a === 'rmode') { rdr.mode = RDR_MODES[(RDR_MODES.indexOf(rdr.mode) + 1) % RDR_MODES.length]; rdrClearPicture(); }
      else if (a === 'rng-') rdrRngStep(-1); else if (a === 'rng+') rdrRngStep(1);
      else if (a === 'tilt-') rdr.tilt = Math.max(-30, rdr.tilt - 1); else if (a === 'tilt+') rdr.tilt = Math.min(30, rdr.tilt + 1);
      else if (a === 'gain-') rdr.gain = Math.max(0, rdr.gain - 1); else if (a === 'gain+') rdr.gain = Math.min(30, rdr.gain + 1);
      else if (a === 'rsec') { rdr.sector = RDR_SECTORS[(RDR_SECTORS.indexOf(rdr.sector) + 1) % RDR_SECTORS.length]; rdrClearPicture(); }
      else if (a === 'rfrz') rdr.frz = !rdr.frz; else if (a === 'ronly') rdr.ronly = !rdr.ronly;
      break;
    case 'r2eo': rdrSlaveEo(); break;
    case 'r2sl': if (rdr.tgt) srchMode('RDR'); else _mToast('먼저 레이더 화면에서 표적을 누르십시오'); break;
    case 'rclr': rdr.tgt = null; break;
    case 'slon': hslLampSet(!hsl.lamp); break;
    case 'slpwr': hslPwrSet(!hsl.pwr); break;
    case 'slman': srchMode('MAN'); break;
    case 'sleo': srchMode('EO'); break;
    case 'slrdr': if (rdr.tgt) srchMode('RDR'); else _mToast('먼저 레이더 화면에서 표적을 누르십시오'); break;
    case 'slctr': hslInit(); break;
  }
  msnRenderPanels();
}
function msnHelp() {
  const t = ['흰수리 전탐석 — EO/IR · SAR 레이더 · 서치라이트',
    '· 화면 확대: 두 손가락으로 벌리기 · 오므리기 · 위 막대 ＋ − (100% 를 누르면 원래 크기) · Ctrl+휠(트랙패드 벌리기) — 확대한 채 두 손가락으로 끌어 옮긴다(마우스는 빈 바닥을 끌기). 한 번 누르기는 늘 그 자리 장비를 조작한다',
    '· 표시기: MULTI 4분할(왼쪽 위 지도 · 오른쪽 위 호이스트 카메라 · 왼쪽 아래 레이더 · 오른쪽 아래 EO/IR) · SPLIT 2분할(CH 로 짝 바꾸기) · V-IN 1~4 / VIDEO / NAVI 한 화면 · ▲▼ 밝기 · M-PWR',
    '· 탐조등 HSL-1600 조작기(오른쪽 위 · FLM 5.22): 처음엔 STOW — INIT 로 풀고(−45°) LAMP 를 켜면 5초 뒤 점등 · IR/VIS(IR 은 NVG 로만 보인다)',
    '  MAN/AUTO(AUTO = EO/IR 연동 SLASS) · 조이스틱(고각 −20~−90° · 방위 −150~+30°) · FOCUS 빔폭 4~13° · STOW 25초 · 끄면 냉각팬 7분(그동안 SEARCH LT PWR 를 끄지 않는다)',
    '  ⚠ 10ft(3.04m) 안의 물체를 비추면 100~300℃ · NVG 를 쓴 조종사 허락 없이 가시광 금지 · 조종석 컬렉티브 SRCH LT 와는 다른 등',
    '· 탐색레이더(Seaspray 5000E · VCCP): RDR > CMD 가 CKPT(조종실)이면 전탐석은 다루지 못한다 — FNC 메뉴의 CMD ▷ 를 CABIN · INTRLV 로',
    '· 조종석에서도 같은 레이더: 하부 콘솔 ⑮ VCCP(같은 면판 · CKPT/SHARED 일 때) · SYSTEM 창 Video Channel RADAR 가 이 레이더 화면 그대로 · CDU 조이스틱 Push:Radar',
    '· 전원: 하부 콘솔 MPP 패널 DMM ON → 녹화기(가운데) POWER → 3초 뒤 표시기 화면 전체가 들어온다(DMM 을 끄면 함께 꺼진다)',
    '· 녹화기(DVR): POWER(빨강) → 3초 뒤 REC(초록 깜박) · CH1 EO/IR · CH2 레이더 · CH3 호이스트 · CH4 지도 · PLAYBACK(파랑) ▶▶/◀◀ 0.5~256배 · ◀▶ 10초 · MENU — 날짜/시간 검색 · QUAD/한 채널 · USB(AVI) · SSD INFO',
    '  손잡이 돌림 — 거리 10~200NM(메뉴가 열려 있으면 칸 옮기기) · 누름 — 메뉴 실행 · 커서 자리 표적 추적(TRK) · 4축 — 커서',
    '  레이더는 회전하지 않고 전방 180°(좌우 90°씩)로 동시에 전파를 낸다 — 그 안에 음영 구역 · 스캔선이 없다(처음 180° 반원 화면 · SCN/BLK 로 좁게 볼 수도 있다)',
    '  FNC — 화면 왼쪽 세로 메뉴(FLM 5.20 표 2 · 표 4): RDR RNG ± · MODE ▷(PT · LRS · WX · TURB · SART · STM · MTI · ISAR) · CMD ▷(CKPT · CABIN · INTRLV) · R SET ▷(TILT · GAIN · AUTO GAIN · STS · CONTACT TAILS · GREY-GREEN · LINK R) · TRACK ▷(MK TRK · IN/EX AREA · DEL ALL · FILTER) · SCN/BLK ▷(WIDE 180° · BLN 20° · BLN 60° · MAP OVERLAY · SEARCH · SCAN 120°) · SEARCH ▷(USER 1~6 · ALL · BY DISTANCE · STEER CAM) · MAINT ▷(FAULTS · BIT · RDR NAV) · RDR TX · R ONLY · FREEZE',
    '  손잡이 돌림 고르기 · 누름 실행(▷ 는 오른쪽에 하위 메뉴) · ESC/CLR 뒤로 · 10초 조작 없으면 닫힘 · 키보드(마우스를 Vendor 위에): M 메뉴 · ↑↓ · Enter · 1~9 · Esc · MAP(WXR · TWS · R ONLY · RANGE) · 다시 켜면 90초 예열',
    '· EO/IR: 조이스틱(화면 HCU 가운데 · 실제 조종 장치의 사이클릭 축)으로 터릿을 돌린다. ZOOM ▲확대 ▼축소 · VIC 센서(EOW → EON → IR) · 2X 전자 줌 · POL 백상/흑상',
    '· AVT: 한 번 누르면 게이트(ACQ) — 표적을 게이트에 넣고 한 번 더 누르면 잠금(LOCKED) · 1.5초 누르면 해제',
    '· AUTO: 지금 보는 자리를 좌표로 고정 · MANUAL: 수동 · AID: 지면 고정 보조 · ZMULTI: 화각에 맞춘 감도',
    '· SLEW: MAP 으로 고른 POI(레이더 표적 · 선박 · 함정 · 요구조자 · 비행계획 지점)로 · FWD: 전방(2초 누르면 지금 자리를 새 전방으로) · STOW',
    '· LRF: 한 번 측정 · 2초 누르면 연속 · LASER: MENU 에서 LASER ARM 일 때 누르는 동안 조사',
    '· MENU: ZOOM 으로 고르고 SENS 로 바꾼다(LASER ARM · 서치라이트 연동 · PIP · AVT MODE · 단위)',
    '· 레이더: TX 를 켜고 화면의 표적을 누르면 지정 → "EO/IR → 표적" 으로 터릿을, "서치라이트 → 표적" 으로 빛을 돌린다',
    '· 외장형 탐조등(HSL-1600 · 왼쪽 승무원 도어 밑 검정 램프): 착륙등의 2배 밝기 · 10배 거리 · 조종석 컬렉티브 SRCH LT(접혀 있으면 INIT 뒤 켜짐) · SRCH CTR(◀▶▲▼) · 배정한 조이스틱 단추로도',
    '· EO/IR 영상: 탐조등 · 착륙등이 비춘 자리는 밤에도 밝게 보인다(주간 · 저광 카메라 — 열상 IR 은 가시광을 보지 못한다 · IR 탐조등은 EON 저광에만)',
    '· 서치라이트: 수동(◀▲▼▶) · EO/IR 연동(시선이 닿는 자리를 비춘다 · HCU AUX) · 레이더 표적 연동',
    '· 조종석 SYSTEM 창 Video(CDU Aircraft Systems → Video → Channel EO/IR)에 같은 영상 · 오버레이가 나온다 — 전탐석이 터릿을 돌리면 조종사도 그대로 본다',
    '· 기체는 흰수리 그대로 난다 — "조종석 보기" 로 비행계획 · 자동비행을 다루고, 지도 왼쪽 아래 🎯 전탐석 으로 돌아온다'];
  try { uiAlert(t.join('\n')); } catch (e) { _swallow(e); }
}
// 실제 조종 장치 — 사이클릭(롤 · 피치)으로 배정한 축, 없으면 지금 쓰는 장치의 축 0 · 1
function _msnJoyAxes() {
  if (!msnOpen || typeof joyOn === 'undefined' || !joyOn) return null;
  try {
    if (typeof simModeOn !== 'undefined' && simModeOn) return null;   // SIM 으로 몰고 있으면 사이클릭은 비행에 쓴다
    if (joyAxes.roll || joyAxes.pitch) return { x: joyAxVal('roll'), y: -joyAxVal('pitch') };
    const pads = joyPads(); const p = pads.find(q => q.index === joyActiveIdx) || pads[0];
    if (!p) return null;
    const neu = _joyNeutral[p.index] || [];
    const r = i => { const v = (p.axes || [])[i]; if (!Number.isFinite(v)) return 0; const d = v - (Number.isFinite(neu[i]) ? neu[i] : 0); return Math.abs(d) < 0.08 ? 0 : d; };
    return { x: r(0), y: -r(1) };
  } catch (e) { return null; }
}

// ── EO/IR 영상(3D 지도) ──
// 지도 하나를 그릇(_eoHost)에 담아 둔다 — 전탐석이 열려 있으면 그 화면 안에, 아니면 화면 밖에 두고
// 조종석 SYSTEM 창 Video(Channel EO/IR) · 3D 조종석 MFD 가 그 그림을 옮겨 그린다(eoirVideoDrawTo).
// 보는 곳이 없으면(5초) 거둔다 — 그래픽 부담.
let _eoHost = null, _eoWantT = -Infinity;   // 처음에는 아무도 보지 않는다(0 이면 페이지가 뜨자마자 5초 동안 3D 지도를 만들었다 — 페이지마다)
const EO_IDLE_MS = 5000;
// EO/IR 3D 지도가 필요한가 — 조종석 SYSTEM · MFD 가 막 그렸거나(5초), 전탐석 표시기에 EO/IR 칸이 보이거나, 녹화기가 CH1 을 녹화 중일 때만.
//   전탐석을 열어 두어도 레이더 · 지도 한 칸만 보고 있으면 EO/IR 지도(WebGL)를 거둬 그래픽 메모리를 아낀다(다시 보이면 새로 만든다 — 5초 여유).
let _eoNeedT = -Infinity;
function _eoNeed() {
  const now = performance.now();
  if (now - _eoWantT < EO_IDLE_MS) return true;
  if (!msnOpen) return false;
  let need = false;
  try {
    if (dvrRecCh(1)) need = true;
    else if (_msnEl && msnScreenOn()) { const ceo = _msnEl.querySelector('.c-eo'); need = !!ceo && _cellVis(ceo); }
  } catch (e) { need = true; }
  if (need) _eoNeedT = now;
  return now - _eoNeedT < EO_IDLE_MS;
}
function _eoHostPlace() {
  if (!_eoHost) { _eoHost = document.createElement('div'); _eoHost.className = 'eo-map'; }
  let vid = msnOpen && _msnEl ? _msnEl.querySelector('.eo-vid') : null;
  if (vid && !(vid.clientWidth > 20 && vid.clientHeight > 20)) vid = null;   // 표시기에 EO/IR 칸이 없으면 화면 밖에
  const want = vid || document.body;
  if (_eoHost.parentElement !== want) {
    if (vid) { _eoHost.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; vid.insertBefore(_eoHost, vid.firstChild); }
    else { _eoHost.style.cssText = 'position:fixed;left:-10000px;top:0;width:768px;height:576px;pointer-events:none;overflow:hidden'; document.body.appendChild(_eoHost); }
    try { if (_eoMap) _eoMap.resize(); } catch (e) { _swallow(e); }
  }
  return _eoHost;
}
function _eoMapEnsure() {
  if (typeof maplibregl === 'undefined' || !document.body) return null;
  const el = _eoHostPlace();
  if (_eoMap) return _eoMap;
  if (!(el.clientWidth > 20 && el.clientHeight > 20)) return null;
  try {
    const map = new maplibregl.Map({ container: el, style: _map3dStyle(), center: [S.lon, S.lat], zoom: 14, pitch: 80, bearing: S.hdg, maxPitch: 180, maxZoom: 24,
      interactive: false, attributionControl: false, pixelRatio: map3dPixelRatio(true),
      canvasContextAttributes: { preserveDrawingBuffer: true } });   // 조종석 SYSTEM 창 · MFD 로 옮겨 그릴 수 있게
    appHookRun('map3dNew', map);   // 64-gl3d — 함께 보이는 3D 지도 수(최적화 23)
    map.on('error', e => console.warn('[EO/IR]', e && e.error ? e.error.message : e));
    try { mapGlGuard(map, 'EO/IR', m => { if (_eoMap === m) _eoMapDrop(); }); } catch (e) { _swallow(e); }   // 그래픽 문맥을 잃고 안 돌아오면 거둔다(다음 그림에서 새로 만든다)
    map.on('style.load', () => {
      try { if (!map.getSource('ship-3d')) _ship3dAddTo(map); } catch (e) { _swallow(e); }
      try { if (!map.getLayer('sar-3d')) map.addLayer(_sarLayer(true)); } catch (e) { _swallow(e); }
      try { if (typeof TFC3D_LAYER !== 'undefined' && !map.getLayer('traffic-3d')) map.addLayer(Object.assign({}, TFC3D_LAYER)); } catch (e) { _swallow(e); }
    });
    map.on('load', () => {
      try { map.setTerrain({ source: 'terrain', exaggeration: MAP3D_EXAG }); } catch (e) { _swallow(e); }
      try { map.setSky(MAP3D_SKY); } catch (e) { _swallow(e); }
    });
    try { map.setCenterClampedToGround(false); } catch (e) { _swallow(e); }
    _eoMap = map;
  } catch (e) { console.warn('[EO/IR] map failed:', e); _eoMap = null; }
  return _eoMap;
}
function _eoMapDrop() { try { if (_eoMap) _eoMap.remove(); } catch (e) { _swallow(e); } _eoMap = null; try { if (_eoHost) _eoHost.remove(); } catch (e) { _swallow(e); } _eoHost = null; }
// EO/IR 카메라 높이(m, 지도에 그려진 높이) — 지도가 그린 땅(지형을 MAP3D_EXAG 배 과장해 그린다) + 실제 지면 위 높이 − 터릿(기체 밑 1.2m)
//   그 자리 지형 타일이 아직 없을 때(null · 0)는 05-gps.js map3dGroundM 이 실제 땅 × 과장비로 메운다 —
//   그려진 땅이 그보다 낮게 나와도 그보다 아래에 두지 않는다.
//   (종전: 지형 전에는 과장하지 않은 땅에, 타일 전에는 해수면에 카메라를 두었다 — 표고가 있는 공항 · 산 위에서는 카메라가 땅속에 들어가
//    조종석 모니터 · 전탐석 EO/IR 영상이 회색(하늘 · 안개만) · 빈 화면이었고, 땅속에서는 발밑 지형 타일을 부르지도 않아 기체가 멈춰 있으면 그대로였다)
function eoCamAlt(map) {
  const phys = Math.max(0, _mGndFt(S.lat, S.lon) * FT2M), agl = Math.max(2, _mAltM() - phys);
  return Math.max(map3dGroundM(map, S.lat, S.lon), phys * MAP3D_EXAG) + agl - 1.2;
}
function _eoCamera() {
  const map = _eoMapEnsure(); if (!map) return;
  const el = map.getContainer(), W = el.clientWidth, Hh = el.clientHeight;
  if (!(W > 0 && Hh > 0)) return;
  const hf = eoFov(), vf = clamp(2 * Math.atan(Math.tan(hf / 2 * D2R) * Hh / W) / D2R, 0.1, 150);
  try { if (Math.abs(map.getVerticalFieldOfView() - vf) > 1e-3) map.setVerticalFieldOfView(vf); } catch (e) { _swallow(e); }
  const camAlt = eoCamAlt(map);
  const p = eoLosPoint(), dist = clamp(p ? p.gnd : 5000, 150, 30000);
  try { _mJump(map, _ml3dCamOptions(S.lon, S.lat, camAlt, normA(S.hdg + eo.az), clamp(90 + eo.el, 0, 180), 0, dist, map), _eoLiveKey(), _eoDyn()); } catch (e) { _swallow(e); }
}
// 조종석 SYSTEM 창 Video(Channel EO/IR) · 3D 조종석 MFD — 그 칸(x, y, w, h)에 EO/IR 영상 + 오버레이를 그린다(18-system.js 가 부른다)
//   전탐석에서 터릿을 움직이면 그대로 보인다. CDU Video 의 Brightness · Contrast · Saturation 도 먹는다.
function eoirVideoDrawTo(g, x, y, w, h) {
  _eoWantT = performance.now();
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#000'; g.fillRect(x, y, w, h);
  const map = _eoMapEnsure();
  if (map && eo.pwr && eo.mode !== 'STOW') {
    const mc = map.getCanvas(), el = map.getContainer(), cw = el.clientWidth, ch = el.clientHeight;
    if (mc && mc.width && cw > 0) {
      // 칸을 다 채우게(가운데를 기준으로 남는 쪽을 자른다)
      const s = Math.max(w / cw, h / ch), ox = x + (w - cw * s) / 2, oy = y + (h - ch * s) / 2;
      let f = eoVideoFilter();
      try { const V = typeof videoCfg !== 'undefined' ? videoCfg : null; if (V) f += ` brightness(${(V.bri / 50).toFixed(2)}) contrast(${(V.con / 50).toFixed(2)}) saturate(${(V.sat / 50).toFixed(2)})`; } catch (e) { _swallow(e); }
      try { g.filter = f; } catch (e) { _swallow(e); }
      try { g.drawImage(mc, ox, oy, cw * s, ch * s); } catch (e) { _swallow(e); }
      g.save(); g.translate(ox, oy); g.scale(s, s); try { _eoSpritesG(g, cw, ch); } catch (e) { _swallow(e); } g.restore();
      try { g.filter = 'none'; } catch (e) { _swallow(e); }
      g.save(); g.translate(ox, oy); g.scale(s, s); try { _eoBeamsG(g, cw, ch); } catch (e) { _swallow(e); } g.restore();   // 빛 무리(필터 밖)
    }
  }
  try { _eoHudG(g, x, y, w, h, false); } catch (e) { _swallow(e); }
  g.restore();
}
// 영상 필터 — 센서 · 밤낮 · 시정 · 비 · 극성 · 수동 감도 · 초점
function eoVideoFilter() {
  const E = typeof env !== 'undefined' ? env : {};
  const tod = E.tod || 'DAY', vis = +E.vis || 0, rain = +E.rain || 0;
  const f = [];
  let bri = 1, con = 1, blur = 0;
  if (eo.sensor === 'IR') {
    f.push('grayscale(1)'); con *= 1.5; bri *= tod === 'NIGHT' ? 0.85 : 0.95;
    if (vis && vis < 3) { blur += (3 - vis) * 0.4; con *= 0.85; }
    if (rain) { con *= 1 - rain * 0.12; blur += rain * 0.3; }
  } else {
    if (tod === 'NIGHT') { if (eo.sensor === 'EON' && eo.ll) { f.push('grayscale(1)'); bri *= 0.75; con *= 1.3; } else bri *= 0.16; }
    else if (tod === 'DUSK') bri *= eo.sensor === 'EON' && eo.ll ? 0.85 : 0.5;
    if (vis && vis < 5) { blur += (5 - vis) * 0.5; con *= 0.55 + vis * 0.09; bri *= 1.05; }
    if (rain) { con *= 1 - rain * 0.2; blur += rain * 0.5; }
    if (eo.filt === 'ND') bri *= 0.6; else if (eo.filt === 'XLP') con *= 1.15; else if (eo.filt === 'LP') con *= 1.07;
    // 서치라이트가 시선 자리를 비추면 밤에도 보인다
    if (tod !== 'DAY' && _srchLights()) bri = Math.max(bri, 0.6);
  }
  if (eo.scene === 'HAZE') { con *= 1.25; blur = Math.max(0, blur - 0.6); } else if (eo.scene === 'LOW CON') con *= 1.4; else if (eo.scene === 'HIGH CON') con *= 0.8;
  if (!eo.imgAuto) { con *= 0.3 + eo.sens / 50 * 0.7; bri *= 0.3 + eo.off / 50 * 0.7; }
  blur += eoFocusBlur();
  f.push(`brightness(${bri.toFixed(2)})`, `contrast(${con.toFixed(2)})`);
  if (blur > 0.05) f.push(`blur(${blur.toFixed(1)}px)`);
  if (eo.sensor === 'IR' && eo.pol === 'BLK') f.push('invert(1)');
  return f.join(' ');
}
// 초점 — GEO FOCUS 면 거리에 맞춰 저절로(트림만큼 흐림), 아니면 FOCUS 다이얼이 거리에 맞아야 선명
function eoIdealFocus() { const p = eoAimPoint(); const r = p ? eoAngTo(p.lat, p.lon, p.hM).rng : 20000; return 100 * (1 - Math.exp(-r / 2500)); }
function eoFocusBlur() {
  const k = clamp(30 / Math.max(1, eoFov()), 1, 6);   // 좁게 볼수록 초점에 민감
  if (eo.geo) return Math.abs(eo.geoTrim) * 0.012 * k;
  return Math.min(8, Math.abs(eo.focus - eoIdealFocus()) * 0.05 * k);
}
function _srchLights() {
  if (!hsl.lit || hsl.ir) return false;
  const p = eoLosPoint(); if (!p) return false;
  const a = eoAngTo(p.lat, p.lon, p.hM);
  const w = Math.max(3, hsl.focus / 2 + 1);
  const B = hslBeam(); return a.rng < (B ? B.reach : HSL.reach) * 1.3 && Math.abs(normAS(a.az - hsl.az)) < w && Math.abs(a.el - hsl.el) < w;
}
// 탐조등 · 착륙등 빛 무리 — EO/IR 영상 위(영상 필터 밖: 밤에 어둡게 깎인 영상 위로 빛난 자리가 밝게 보인다)
//   주간 · 저광 카메라(EOW · EON)에 보인다. 열상(IR)은 가시광을 보지 못한다(IR 탐조등은 EON 저광에만).
//   빛 무리 크기는 거리에 맞춰(초점거리 px ÷ 거리) · 내려다보는 각만큼 납작한 타원
function eoBeamSpots() {
  if (!_eoMap || !eo.pwr || eo.mode === 'STOW' || eo.sensor === 'IR') return [];
  const out = [], losB = normA(S.hdg + eo.az), fov = eoFov();
  let bs = []; try { bs = envBeams(); } catch (e) { _swallow(e); }
  // IR 탐조등(맨눈 · NVG 없으면 envBeams 에 없다) — 저광(EON LL)은 근적외선을 본다
  if (hsl.lit && hsl.ir && eo.sensor === 'EON' && eo.ll && typeof env !== 'undefined' && !env.nvg) {
    const sv = env.nvg; env.nvg = true;
    try { bs = bs.concat(envBeams().filter(b => b.src)); } catch (e) { _swallow(e); } finally { env.nvg = sv; }
  }
  for (const b of bs) {
    const hM = _mGndFt(b.lat, b.lon) * FT2M, a = eoAngTo(b.lat, b.lon, hM);
    if (Math.abs(normAS(a.brg - losB)) > fov * 0.75 + 2 || Math.abs(a.el - eo.el) > fov * 0.75 + 2) continue;   // 화면 밖(뒤에 있으면 project 가 엉뚱한 자리를 준다)
    out.push({ lat: b.lat, lon: b.lon, r: b.r, k: b.k, rng: a.rng, dn: Math.max(0.05, Math.sin(Math.max(1, -a.el) * D2R)) });
  }
  return out;
}
let _eoLitCv = null;
function _eoBeamsG(g, W, H) {
  const spots = eoBeamSpots(); if (!spots.length) return;
  const tod = (typeof env !== 'undefined' && env.tod) || 'DAY', ll = eo.sensor === 'EON' && eo.ll;
  let a0 = tod === 'NIGHT' ? 0.9 : tod === 'DUSK' ? 0.6 : 0.18;
  if (eo.filt === 'ND') a0 *= 0.6;
  const fx = (W / 2) / Math.tan(eoFov() / 2 * D2R), col = ll ? '255,255,255' : '255,246,222';
  const mc = _eoMap.getCanvas();
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const sp of spots) {
    let pt; try { pt = _eoMap.project([sp.lon, sp.lat]); } catch (e) { continue; }
    if (!pt || !Number.isFinite(pt.x) || pt.x < -W || pt.x > 2 * W || pt.y < -H || pt.y > 2 * H) continue;
    const rp = clamp(fx * sp.r / Math.max(1, sp.rng), 4, Math.max(W, H) * 1.5), al = Math.min(1, a0 * Math.min(1.6, sp.k / 1.4));
    // 비친 자리의 땅 · 바다가 낮처럼 보이게 — 영상(필터 전)을 그 타원에만 부드럽게 덧그린다
    if (mc && mc.width && tod !== 'DAY') {
      const bw = Math.ceil(rp * 2), bh = Math.max(2, Math.ceil(rp * 2 * sp.dn)), x0 = pt.x - rp, y0 = pt.y - rp * sp.dn;
      if (!_eoLitCv) _eoLitCv = document.createElement('canvas');
      const oc = _eoLitCv; if (oc.width < bw) oc.width = bw; if (oc.height < bh) oc.height = bh;
      const q = oc.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, oc.width, oc.height);
      try { q.filter = ll ? 'grayscale(1) brightness(1.15)' : 'brightness(1.05) sepia(0.15)'; } catch (e) { _swallow(e); }
      try { q.drawImage(mc, x0 * mc.width / W, y0 * mc.height / H, bw * mc.width / W, bh * mc.height / H, 0, 0, bw, bh); } catch (e) { _swallow(e); }
      try { q.filter = 'none'; } catch (e) { _swallow(e); }
      q.globalCompositeOperation = 'destination-in';
      q.save(); q.translate(bw / 2, bh / 2); q.scale(1, sp.dn);
      const m = q.createRadialGradient(0, 0, 0, 0, 0, rp); m.addColorStop(0, `rgba(0,0,0,${Math.min(1, al * 1.1).toFixed(3)})`); m.addColorStop(0.6, `rgba(0,0,0,${(al * 0.7).toFixed(3)})`); m.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = m; q.beginPath(); q.arc(0, 0, rp, 0, 2 * Math.PI); q.fill(); q.restore();
      g.save(); g.globalCompositeOperation = 'source-over'; g.drawImage(oc, 0, 0, bw, bh, x0, y0, bw, bh); g.restore();
    }
    g.save(); g.translate(pt.x, pt.y); g.scale(1, sp.dn);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rp);
    const ga = tod === 'DAY' ? al : al * 0.55; gr.addColorStop(0, `rgba(${col},${ga.toFixed(3)})`); gr.addColorStop(0.45, `rgba(${col},${(ga * 0.5).toFixed(3)})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rp, 0, 2 * Math.PI); g.fill(); g.restore();
  }
  g.restore();
}
// 선박 표적 — 지도 위에 실루엣(IR 에서는 뜨겁게). g 는 지도 그릇의 CSS px 좌표(W × H)
function _eoSprites(cv, W, H) {
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  if (!_eoMap) return;
  const el = _eoMap.getContainer(), cw = el.clientWidth || W, ch = el.clientHeight || H;
  g.setTransform(W / cw, 0, 0, H / ch, 0, 0);
  _eoSpritesG(g, cw, ch);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
function _eoSpritesG(g, W, H) {
  if (!_eoMap || !eo.pwr) return;
  const fx = (W / 2) / Math.tan(eoFov() / 2 * D2R), ir = eo.sensor === 'IR', tod = (typeof env !== 'undefined' && env.tod) || 'DAY';
  const losB = normA(S.hdg + eo.az);
  for (const c of msnContacts()) {
    if (c.kind !== 'vsl' && !(ir && (c.kind === 'surv' || c.kind === 'ship'))) continue;
    const a = eoAngTo(c.lat, c.lon, c.hM);
    if (a.rng > 25000 || Math.abs(normAS(a.brg - losB)) > eoFov()) continue;
    let pt; try { pt = _eoMap.project([c.lon, c.lat]); } catch (e) { continue; }
    if (!pt || !Number.isFinite(pt.x)) continue;
    const s = fx / a.rng;                                  // m → px
    if (c.kind !== 'vsl') { if (ir) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(pt.x, pt.y - Math.max(1.5, 0.5 * s), Math.max(1.5, (c.kind === 'ship' ? 6 : 0.5) * s), 0, 2 * Math.PI); g.fill(); } continue; }
    const rel = (c.hdg - a.brg) * D2R, Lp = Math.max(2, (c.len * Math.abs(Math.sin(rel)) + c.len * 0.3 * Math.abs(Math.cos(rel))) * s);
    const hh = Math.max(1.5, c.len * 0.12 * s), cab = Math.max(1, c.len * 0.14 * s), dir = Math.sin(rel) >= 0 ? 1 : -1;
    if (!ir && tod === 'NIGHT') {   // 밤 — 항해등만
      g.fillStyle = dir > 0 ? '#3f3' : '#f33'; g.fillRect(pt.x - 1.5, pt.y - hh - cab - 2, 3, 3);
      g.fillStyle = '#fff'; g.fillRect(pt.x - 1, pt.y - hh - cab * 2 - 3, 2, 2); continue;
    }
    if (c.spd > 2 && !ir) { g.fillStyle = 'rgba(240,250,255,0.55)'; g.fillRect(pt.x - dir * Lp * 0.5 - dir * Lp * 0.9, pt.y - hh * 0.3, dir * Lp * 0.9, hh * 0.35); }   // 항적(흰 물결)
    g.fillStyle = ir ? 'rgb(225,225,225)' : '#3b4148';
    g.beginPath(); g.moveTo(pt.x - Lp / 2, pt.y - hh); g.lineTo(pt.x + Lp / 2, pt.y - hh); g.lineTo(pt.x + Lp / 2 - dir * Lp * 0.1, pt.y); g.lineTo(pt.x - Lp / 2 + dir * Lp * 0.05, pt.y); g.closePath(); g.fill();
    g.fillStyle = ir ? 'rgb(255,255,255)' : '#dfe3e6'; g.fillRect(pt.x - dir * Lp * 0.15 - Lp * 0.12, pt.y - hh - cab, Lp * 0.24, cab);
    if (ir) { g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(pt.x - dir * Lp * 0.38, pt.y - hh * 0.8, Math.max(1.5, Lp * 0.08), hh * 0.7); }   // 기관실 열
  }
  if (eo.laserFire && ir) { g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, H / 2, 3, 0, 2 * Math.PI); g.fill(); }   // 레이저 조사 점(IR 에서 보인다)
}
// 도 · 분 · 초(37:31:25N)
function eoDms(v, h) { const a = Math.abs(v); let d = Math.floor(a), m = Math.floor((a - d) * 60), sc = Math.round(((a - d) * 60 - m) * 60); if (sc === 60) { sc = 0; m++; } if (m === 60) { m = 0; d++; } const p2 = n => String(n).padStart(2, '0'); return `${d}:${p2(m)}:${p2(sc)}${v >= 0 ? h[0] : h[1]}`; }
function eoZoomStep() {
  if (eo.sensor === 'EOW') return Math.round(Math.log(EO_FOV.EOW[0] / eo.fovW) / Math.log(EO_FOV.EOW[0] / EO_FOV.EOW[1]) * 9) + 1;
  return eo.step[eo.sensor] + 1;
}
// EO/IR 영상 오버레이 — 흰수리 SYSTEM 창 Video(실기 사진) 배치 · 흰 글씨에 검은 테
//   왼쪽 위: 날짜 · 모드(AUTO 등은 반전) · VIC · 초점 MAN/GEO · 현지 시각 · UTC 차
//   가운데 위: 센서(EOW · EON · IR — 테두리) · 필터 표시
//   오른쪽 위: 줌 단계 · COL/WHT/BLK · AUTO/MAN · 장면(DFLT) · 감도 · 초점(∞)
//   왼쪽: 고각 띠(10° 눈금 — 01 · 00 · −01) · 가운데 작은 + · 북쪽 화살표
//   아래: ACFT 위경도 · 기수 · 고도 | 시선 방위 띠(34 35 00 01) | 표적 높이 · 거리 · LOS/LRF | 레이저 · 추적 · MAP TGT 좌표
//   full(전탐석 화면)일 때만 AVT 게이트 · MENU · PIP · CUE 를 더 그린다
function _eoHudG(g, x0, y0, W, H, full) {
  const k = clamp(Math.min(W / 760, H / 560), 0.45, 1.6), F = n => `${Math.round(n * k)}px Consolas, "Lucida Console", "Courier New", monospace`;
  const T = (s, x, y, al = 'left', n = 15, col = '#f4f6f4', inv = false) => {
    g.font = F(n); g.textAlign = al; g.lineJoin = 'round';
    if (inv) { const w = g.measureText(s).width, xl = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x; g.fillStyle = '#f4f6f4'; g.fillRect(xl - 3 * k, y - 13 * k, w + 6 * k, 17 * k); g.fillStyle = '#111'; g.fillText(s, x, y); return; }
    g.lineWidth = 3 * k; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  };
  const L = x0 + 14 * k, R = x0 + W - 14 * k, cx = x0 + W / 2, cy = y0 + H / 2;
  if (!eo.pwr) { T('EO/IR OFF', cx, cy, 'center', 20, '#888'); return; }
  // ── 왼쪽 위 ──
  const now = new Date(), tzh = -now.getTimezoneOffset() / 60, loc = new Date(now.getTime() + tzh * 3600000), d2 = n => String(n).padStart(2, '0');
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const mode = eo.mode === 'MAN' ? (eo.aid ? 'RAID' : 'MAN') : eo.mode === 'AVT' ? 'AVT' : eo.mode;
  T(`${d2(loc.getUTCDate())}${MON[loc.getUTCMonth()]}${loc.getUTCFullYear()}`, L, y0 + 28 * k);
  T(mode, L + 128 * k, y0 + 28 * k, 'left', 15, '#f4f6f4', mode !== 'FWD' && mode !== 'MAN');
  T('VIC', L + 196 * k, y0 + 28 * k);
  T(`${d2(loc.getUTCHours())}:${d2(loc.getUTCMinutes())}:${d2(loc.getUTCSeconds())}`, L, y0 + 46 * k);
  T(eo.geo ? 'GEO' : 'MAN', L + 196 * k, y0 + 46 * k);
  T(`UTC${tzh >= 0 ? '+' : ''}${tzh.toFixed(1)}`, L, y0 + 64 * k);
  // ── 가운데 위: 센서(테두리) ──
  const sn = eo.sensor === 'EON' ? (eo.ll ? 'EON LL' : 'EON') : eo.sensor;
  g.font = F(15); const sw = g.measureText(sn).width;
  g.strokeStyle = '#f4f6f4'; g.lineWidth = 1.5 * k; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx - sw / 2 - 4 * k, y0 + 14 * k, sw + 8 * k, 19 * k); g.strokeRect(cx - sw / 2 - 4 * k, y0 + 14 * k, sw + 8 * k, 19 * k);
  T(sn, cx, y0 + 29 * k, 'center');
  if (eo.sensor !== 'IR' && eo.filt !== 'CLR') T('≋', cx, y0 + 50 * k, 'center', 13);
  if (eo.ez > 1) T(`${eo.ez}X`, cx + sw / 2 + 12 * k, y0 + 29 * k, 'left', 13);
  // ── 오른쪽 위 ──
  T(`${eoZoomStep()}  ${eo.sensor === 'IR' ? eo.pol : 'COL'}  ${eo.imgAuto ? 'AUTO' : 'MAN'}`, R - 30 * k, y0 + 28 * k, 'right');
  T(`${eo.scene === 'NORM' ? 'DFLT' : eo.scene}  ${Math.round(eo.sens)}`, R - 30 * k, y0 + 46 * k, 'right');
  const ideal = eoIdealFocus(), fc = eo.geo ? ideal + eo.geoTrim * 0.3 : eo.focus;
  T(fc >= 96 ? '∞' : String(Math.round(fc)), R, y0 + 30 * k, 'right', 17);
  // ── 북쪽 화살표 ──
  const losB = normA(S.hdg + eo.az), na = -losB * D2R, nx = L + 22 * k, ny = y0 + 0.2 * H;
  g.save(); g.translate(nx, ny); g.rotate(na);
  g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = 3.5 * k; g.beginPath(); g.moveTo(0, 14 * k); g.lineTo(0, -14 * k); g.moveTo(-4 * k, -8 * k); g.lineTo(0, -14 * k); g.lineTo(4 * k, -8 * k); g.stroke();
  g.strokeStyle = '#f4f6f4'; g.lineWidth = 1.5 * k; g.stroke();
  g.restore();
  T('N', nx + Math.sin(-na) * 0 + 9 * k, ny + 4 * k, 'left', 12);
  // ── 왼쪽 고각 띠(10° 마다 두 자리 · 사이 점) ──
  const tx = L + 4 * k, sp = 36 * k;
  for (let d = Math.floor((eo.el - 60) / 10) * 10; d <= eo.el + 60; d += 5) {
    const yy = cy - (d - eo.el) / 10 * sp;
    if (yy < y0 + 0.28 * H || yy > y0 + 0.74 * H) continue;
    if (d % 10 === 0) { const n = d / 10; T(`${n < 0 ? '-' : ''}${String(Math.abs(n)).padStart(2, '0')}-`, tx, yy + 5 * k, 'left', 14); }
    else { g.fillStyle = '#f4f6f4'; g.fillRect(tx + 28 * k, yy - 1, 2 * k, 2 * k); }
  }
  // ── 가운데 작은 + ──
  g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(cx - 6 * k, cy); g.lineTo(cx + 6 * k, cy); g.moveTo(cx, cy - 6 * k); g.lineTo(cx, cy + 6 * k); g.stroke();
  g.strokeStyle = '#f4f6f4'; g.lineWidth = 1.2 * k; g.stroke();
  // ── 아래 가운데 시선 방위 띠(10° 마다 두 자리) ──
  const by = y0 + H - 42 * k, bs = 34 * k;
  for (let d = Math.floor((losB - 40) / 5) * 5; d <= losB + 40; d += 5) {
    const xx = cx - (normAS(losB - d)) / 10 * bs;
    if (d % 10 === 0) { T(String(normA(d) / 10).padStart(2, '0'), xx, by, 'center', 15); g.fillStyle = '#f4f6f4'; g.fillRect(xx - 0.5, by - 22 * k, 1.5 * k, 5 * k); }
    else { g.fillStyle = '#f4f6f4'; g.fillRect(xx - 0.5, by - 20 * k, 1.5 * k, 3 * k); }
  }
  g.fillStyle = '#f4f6f4'; g.fillRect(cx - 0.75 * k, by - 28 * k, 1.5 * k, 12 * k);
  // ── 아래 왼쪽: ACFT ──
  T('ACFT', L - 4 * k, y0 + H - 62 * k);
  T(`${eoDms(S.lat, 'NS')} ${fmtA(S.hdg)}°`, L + 16 * k, y0 + H - 43 * k);
  T(`${eoDms(S.lon, 'EW')}  ${Math.round(S.alt)}FT`, L, y0 + H - 24 * k);
  // ── 표적 — 높이 · 거리 · 거리 출처 · 좌표 ──
  const p = eoAimPoint(), lrfOk = eo.lrf.st === 'VALID' && eo.lrf.rng;
  const tp = (lrfOk && eo.lrf.pt) || p;
  const rngM = lrfOk ? eo.lrf.rng : tp ? eoAngTo(tp.lat, tp.lon, tp.hM).rng : null;
  const rs = rngM == null ? '' : eo.units === 'KM' ? `${(rngM / 1000).toFixed(1)}KM` : `${(rngM / NM2M).toFixed(1)}NM`;
  const mx = x0 + W * 0.69;
  T(tp ? `${Math.round((tp.hM || 0) / FT2M)}FT` : '', mx - 70 * k, y0 + H - 16 * k, 'right');
  if (rs) T(`${rs} ${lrfOk ? 'LRF' : 'LOS'}`, mx + 50 * k, y0 + H - 16 * k, 'right');
  const lzr = eo.laserFire ? 'FIRE' : eo.laserArm ? 'ARM' : 'OFF', avt = eo.mode !== 'AVT' ? 'NONE' : eo.trk === 'LOCKED' ? 'LOCK' : eo.trk === 'ACQ' ? 'ACQ' : eo.trk;
  T(`${eo.lrf.cont ? 'CONT' : eo.lrf.st === 'RANGING' ? 'RNG' : lzr}  ${avt}`, R, y0 + H - 74 * k, 'right', 15, eo.laserFire ? '#ff6060' : '#f4f6f4');
  T('MAP TGT', R, y0 + H - 54 * k, 'right');
  if (tp) {
    T(`${fmtA(bearing(S.lat, S.lon, tp.lat, tp.lon))}°  ${eoDms(tp.lat, 'NS')}`, R, y0 + H - 36 * k, 'right');
    T(eoDms(tp.lon, 'EW'), R, y0 + H - 18 * k, 'right');
  } else {
    T(`${fmtA(losB)}°  NO TGT SOL`, R, y0 + H - 36 * k, 'right');
    T('ENABLE LRF', R, y0 + H - 18 * k, 'right');
  }
  if (eo.mode === 'STOW') { g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(x0, y0 + 80 * k, W, H - 170 * k); T('STOW', cx, cy, 'center', 22); }
  if (eo.cal > 0) { g.fillStyle = 'rgba(80,80,80,0.92)'; g.fillRect(x0, y0 + 80 * k, W, H - 170 * k); T('IR CAL', cx, cy, 'center', 20); }
  // ── AVT 게이트(조종석에도 보인다) ──
  if (eo.mode === 'AVT') {
    const gw = EO_GATE_K[eo.gate] * W / 2, b = 12 * k, col = eo.trk === 'LOCKED' ? '#ffd23a' : '#f4f6f4';
    g.strokeStyle = col; g.lineWidth = 2 * k;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { g.beginPath(); g.moveTo(cx + sx * gw, cy + sy * gw - sy * b); g.lineTo(cx + sx * gw, cy + sy * gw); g.lineTo(cx + sx * gw - sx * b, cy + sy * gw); g.stroke(); });
    if (full) T(`${eo.gate} ${eo.alg}`, cx, cy - gw - 6 * k, 'center', 12, col);
    if (eo.trk === 'LOCKED' && eo.lock && eo.lock.kind === 'obj') { T(`TRK ${eo.lock.id}`, cx, cy + gw + 16 * k, 'center', 12, col); const lc = msnContacts().find(x => x.id === eo.lock.id); if (lc && lc.kind !== 'air') T(aisLabel(lc), cx, cy + gw + 30 * k, 'center', 11, lc.ais ? '#6dff9a' : '#ffa040'); }
  }
  if (!full) return;
  // ── 전탐석 화면만 ──
  if (eo.mode === 'SLEW' && eo.slewTgt) T(`CUE ${eo.slewTgt.kind === 'obj' ? eo.slewTgt.id : 'POI'}`, cx, cy + 52 * k, 'center', 13, '#ffd23a');
  if (hsl.lit) T(`SRCH ${hsl.ir ? 'IR ' : ''} ${srch.mode === 'EO' ? 'SLAVE' : srch.mode}${srch.lim ? ' LIMIT' : ''}`, R, y0 + 92 * k, 'right', 12, srch.lim ? '#ffd23a' : '#f4f6f4');
  if (eo.pip === 'RDR') { const pc = _msnEl && _msnEl.querySelector('.msn-rdr canvas'); if (pc && pc.width) { const s2 = 150 * k; g.drawImage(pc, x0 + W - s2 - 14 * k, y0 + 100 * k, s2, s2); g.strokeStyle = '#f4f6f4'; g.lineWidth = 1; g.strokeRect(x0 + W - s2 - 14 * k, y0 + 100 * k, s2, s2); } }
  if (eo.menu) {
    const mw = 290 * k, mh = (MSN_MENU.length * 21 + 36) * k, mx2 = cx - mw / 2, my = cy - mh / 2;
    g.fillStyle = 'rgba(0,0,0,0.78)'; g.fillRect(mx2, my, mw, mh); g.strokeStyle = '#f4f6f4'; g.lineWidth = 1; g.strokeRect(mx2, my, mw, mh);
    T('MAIN MENU', cx, my + 20 * k, 'center', 14);
    MSN_MENU.forEach((m, i) => { const yy = my + (42 + i * 21) * k; T(m.n, mx2 + 12 * k, yy, 'left', 13, '#f4f6f4', i === eo.menuI); T(String(m.v()), mx2 + mw - 12 * k, yy, 'right', 13, i === eo.menuI ? '#ffd23a' : '#f4f6f4'); });
  }
}
function _eoHud(cv, W, H) {
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  if (_eoMap && eo.pwr) {   // 빛 무리(영상 필터 밖)
    const el = _eoMap.getContainer(), cw = el.clientWidth || W, ch = el.clientHeight || H;
    g.setTransform(W / cw, 0, 0, H / ch, 0, 0); try { _eoBeamsG(g, cw, ch); } catch (e) { _swallow(e); } g.setTransform(1, 0, 0, 1, 0, 0);
  }
  _eoHudG(g, 0, 0, W, H, true);
}
// 레이더 화면
// 탐색레이더 화면 — 부채꼴(Sector · B-scope) · 240°(E-scan)는 가운데가 안테나
function _rdrGeo(W, H) {
  const top = 64, bot = 46;   // 위 — 채널 이름(CH2) 한 줄 + 머리 글 두 줄
  if (rdr.sector <= 180) {   // 부채꼴 · 반원(180°) — 꼭짓점이 아래(자기 기체)
    const k = clamp(Math.min(W, H) / 420, 0.6, 2), t2 = Math.max(top, 62 * k), b2 = Math.max(bot, 40 * k);
    const half = rdr.sector / 2 * D2R, side = rdr.sector > 120 ? 34 * k : 12;   // 반원이면 좌우 끝 방위 숫자 자리
    const R = clamp((W / 2 - side) / Math.max(0.5, Math.sin(Math.min(half, Math.PI / 2))), 40, H - t2 - b2 - 18 * k);
    return { ox: W / 2, oy: H - b2 - (rdr.sector > 120 ? 8 * k : 4), R };
  }
  // 전 방향(원) — 머리 글 · 아랫줄은 글자 크기(k)만큼 커지므로 그만큼 비우고, 둘레 방위 숫자 자리도 둔다
  const k = clamp(Math.min(W, H) / 420, 0.6, 2), t2 = Math.max(top, 62 * k), b2 = Math.max(bot, 36 * k), m = 16 * k;
  const R = clamp((H - t2 - b2) / 2 - m, 40, W / 2 - m - 8); return { ox: W / 2, oy: t2 + (H - t2 - b2) / 2, R };
}
function _rdrDraw(cv) {
  const W = cv.width, H = cv.height; if (!(W > 0 && H > 0)) return;
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
  _rdrPaint(g, W, H);
}
// 조종석 SYSTEM 창 Video(Channel RADAR) · 3D 조종석 MFD — 그 칸(x, y, w, h)에 전탐석과 같은 탐색레이더 화면(18-system.js 가 부른다)
function rdrDrawTo(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
  try { _rdrPaint(g, w, h); } finally { g.restore(); }
}
function _rdrAis(g, P, half, k) {
  for (const c of aisTargets()) {
    if (c.nm > rdr.rng) continue;
    const rel = normAS(bearing(S.lat, S.lon, c.lat, c.lon) - S.hdg); if (Math.abs(rel) > half) continue;
    const [x, y] = P(rel, c.nm), s2 = 7 * k;
    g.save(); g.lineWidth = 1.5 * Math.max(1, k * 0.8);
    if (c.ais.sart) { g.strokeStyle = '#ff4040'; g.beginPath(); g.arc(x, y, s2, 0, 2 * Math.PI); g.moveTo(x - s2 * 0.7, y - s2 * 0.7); g.lineTo(x + s2 * 0.7, y + s2 * 0.7); g.moveTo(x + s2 * 0.7, y - s2 * 0.7); g.lineTo(x - s2 * 0.7, y + s2 * 0.7); g.stroke(); }
    else {
      if (c.spd > 0.5) { const [la, lo] = destPoint(c.lat, c.lon, c.hdg || 0, c.spd / 60 * 3); const [x2, y2] = P(normAS(bearing(S.lat, S.lon, la, lo) - S.hdg), distance(S.lat, S.lon, la, lo)); g.strokeStyle = 'rgba(109,255,154,0.7)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
      g.translate(x, y); g.rotate(((c.hdg || 0) - S.hdg) * D2R); g.strokeStyle = '#6dff9a'; g.beginPath(); g.moveTo(0, -s2); g.lineTo(s2 * 0.6, s2 * 0.75); g.lineTo(-s2 * 0.6, s2 * 0.75); g.closePath(); g.stroke();
    }
    g.restore();
    g.font = `${Math.round(10 * k)}px monospace`; g.textAlign = 'left'; g.fillStyle = c.ais.sart ? '#ff6060' : '#6dff9a';
    g.fillText(c.ais.sart ? 'AIS-SART' : c.ais.name, x + s2 + 3, y + s2 + 6 * k);
  }
}
