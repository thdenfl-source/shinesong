'use strict';
// ══════════════════════════════════════════════════════
// 75-firstflt.js — 🛫 첫 비행 5분 — 기종마다 시동부터 이륙(지면 위 500 ft)까지 한 걸음씩
//   · 도구 메뉴 · 기능 찾기 · 도움말(❓)에서 연다(ffOpen). 처음 카드에서 고른다:
//       🔑 냉시동부터 — 전원 · 엔진을 모두 끈 채로 시작해 그 기종의 시동 장치로 시동을 건다
//       🚁 이륙만     — 엔진이 도는 지금 그대로 SIM 모드 · 호버 · 이륙
//   · 걸음은 앱의 실제 상태를 보고 저절로 넘어간다(스위치를 켜면 ✓ — 박자 frameOn('ffTick', 4Hz))
//     걸음마다 할 일 · 어느 창인지(👀 어디? — 그 탭을 띄운다) · 막히면 '대신 해 주기' · 건너뛰기
//   · 시동 장치 — 흰수리 · KA-32 · S-92: BATT → APU → 엔진 레버(PCD/ECL) 1 · 2 IDLE → FLY(36-kuhsys FADEC)
//                 팬더: BAT 1 · 2 → CROSS TALK → 시동 셀렉터 1 · 2 IDLE → FLT(48b-panther-ovhd)
//                 Bell 206 · R22: STARTER → N1 12% 스로틀 IDLE → N1 58% STARTER 놓기 → FULL OPEN(27-b206coll)
//                 CN-235: 컨디션 레버 START → #1 · #2 START → MAX RPM(44-cn235sys)
//   · 끝나면 걸린 시간 · 건너뛴 걸음 · 기종별 최고 기록(localStorage 'firstFlt' — 건너뛰지 않은 것만)
//   · 이 안내는 시뮬레이터 조작을 익히는 것 — 실제 절차는 그 기종의 비행 교범 · 점검표를 따른다
// ══════════════════════════════════════════════════════
const FF_KEY = 'firstFlt';
const ff = { on: false, pick: false, cold: false, i: 0, t0: 0, steps: [], held: 0, skip: 0, end: null };
const _ffV = (f, d) => { try { const v = f(); return v === undefined || v === null ? d : v; } catch (e) { return d; } };
const _ffOv = id => _ffV(() => ovhdGet(id), '');
const _ffPh = n => _ffV(() => fadec.e[n].ph, null);
const _ffNr = () => _ffV(() => engParams().nr, 0);
const _ffAgl = () => _ffV(() => radarAltFt(), 0);
const _ffSet = (id, v) => { if (_ffOv(id) !== v) ovhdSet(id, v); };
function _ffKind() { return acIs('cn235') ? 'cn' : acIs('b206') ? 'b206' : acIs('as565') ? 'pan' : 'kuh'; }
function _ffAcName() { return _ffV(() => AC_TYPES[AC_TYPE].full, AC_TYPE); }

// ── 냉시동 — 전원 · 엔진을 끈 채로 ──
function _ffColdApply() {
  const k = _ffKind();
  if (k === 'kuh') { ['pcd1', 'pcd2'].forEach(id => _ffSet(id, 'OFF')); _ffSet('apuContr', 'OFF'); _ffSet('batt', 'OFF'); }
  else if (k === 'pan') { pano.start[1] = 'OFF'; pano.start[2] = 'OFF'; pano.el.bat1 = 'OFF'; pano.el.bat2 = 'OFF'; panoApply(); _ffV(() => panoRender()); }
  else if (k === 'b206') { b206c.start = 0; b206c.th = 'OFF'; b206c.run = false; b206c.lit = false; b206c.n1 = 0; _ffSet('pcd1', 'OFF'); _ffSet('pcd2', 'OFF'); _ffV(() => b206cRender()); }
  else { cn.cond = ['OFF', 'OFF']; cn.eng.forEach(e => { e.run = false; e.starting = false; }); _ffV(() => _cnRedraw()); }
  if (k !== 'cn' && k !== 'b206') _ffV(() => fadecSync());
  _ffV(() => simEngApply(true));
}

// ── 걸음 — { t 제목 · d 할 일 · tab 띄울 창 · ok 다 됐나 · fix 대신 해 주기 · hold 그 상태로 머물 초 } ──
function _ffStartSteps() {
  const k = _ffKind(), s92 = acIs('s92');
  if (k === 'kuh') {
    const lv = s92 ? '엔진 레버(ECL)' : '엔진 레버(PCD)';
    const eng = n => ({ t: `${n}번 엔진 시동`, tab: 'ovhd', d: `${lv} ${n} 을 OFF → IDLE. 시동기가 물리고(${n} ENG STRT) NG 12% 에서 점화 — TGT · 엔진 오일 압력이 오르고 NG 54% 에서 시동기가 떨어지면 됩니다(약 25초). TGT 가 927℃ 를 넘을 듯하면 곧바로 OFF.`,
      ok: () => _ffOv('pcd' + n) !== 'OFF' && _ffPh(n) === 'RUN', fix: () => _ffSet('pcd' + n, 'IDLE') });
    return [
      { t: '전원 — BATT ON', tab: 'ovhd', d: `UPPER 탭(${s92 ? '오버헤드' : '상부 콘솔'})의 BATT 스위치를 ON. 계기 · 경고등에 전원이 들어옵니다.${acIs('ka32') ? ' (KA-32 는 UPPER 탭의 흰수리 스위치로 시동합니다 — LOWER 의 START 단추는 아직 위치만 기억합니다)' : ''}`, ok: () => _ffOv('batt') === 'ON', fix: () => _ffSet('batt', 'ON') },
      { t: 'APU 시동', tab: 'ovhd', d: `UPPER 탭의 ${s92 ? 'APU CTRL' : 'APU CONTR'} 를 ON — 약 17초 뒤 'APU ON'. 엔진 시동기를 돌릴 공기를 APU 가 줍니다.`, ok: () => _ffV(() => apuRunning(), false), fix: () => _ffSet('apuContr', 'ON') },
      eng(1), eng(2),
      { t: 'FLY — 로터 100%', tab: 'ovhd', d: `${lv} 1 · 2 를 FLY 로. NR 이 100% 근처에 서면 됩니다. APU 는 이제 꺼도 됩니다.`,
        ok: () => _ffOv('pcd1') === 'FLY' && _ffOv('pcd2') === 'FLY' && _ffNr() >= 97, fix: () => { _ffSet('pcd1', 'FLY'); _ffSet('pcd2', 'FLY'); } },
    ];
  }
  if (k === 'pan') {
    const eng = n => ({ t: `${n}번 엔진 시동`, tab: 'ovhd', d: `엔진 전기 제어반의 시동 셀렉터 ${n} 을 OFF → IDLE. 배터리 전기 시동기로 NG 가 오르고 점화 · 시동기 분리까지 약 25초. TGT(T4)를 지켜봅니다.`,
      ok: () => pano.start[n] !== 'OFF' && _ffPh(n) === 'RUN', fix: () => panoAct(`start:${n}:IDLE`) });
    return [
      { t: '전원 — BAT 1 · 2 ON', tab: 'ovhd', d: 'UPPER 탭 전기 관리 패널의 BAT 1 · BAT 2 를 ON. 두 엔진 FADEC 을 잇는 CROSS TALK 가 서면(약 10초) 시동할 수 있습니다.',
        ok: () => _ffV(() => panBatOn() && panXtalkOk(), false), fix: () => ['bat1', 'bat2'].forEach(b => { if (pano.el[b] !== 'ON') panoAct('el:' + b); }) },
      eng(1), eng(2),
      { t: 'FLT — 로터', tab: 'ovhd', d: '시동 셀렉터 1 · 2 를 FLT 로. 로터 회전(NR)이 녹색 범위에 서면 됩니다.',
        ok: () => pano.start[1] === 'FLT' && pano.start[2] === 'FLT' && _ffNr() >= 95, fix: () => { panoAct('start:1:FLT'); panoAct('start:2:FLT'); } },
    ];
  }
  if (k === 'b206') {
    return [
      { t: 'STARTER 누름', tab: 'grip', d: '스로틀이 OFF(닫힘)인지 보고 컬렉티브 그립(CONTROL 탭)의 STARTER 를 누릅니다(한 번 누르면 ON). 시동기만으로 N1 이 오릅니다.',
        ok: () => b206c.start > 0 || b206c.run, fix: () => b206cStarter(true) },
      { t: 'N1 12% — 스로틀 IDLE', tab: 'grip', d: 'N1 이 12% 를 넘으면 스로틀을 IDLE 로 엽니다 — 점화, TOT 가 솟았다가 가라앉습니다. 12% 전에 열면 HOT START(TOT 927℃ 넘음).',
        ok: () => b206c.th !== 'OFF' && (b206c.lit || b206c.run), fix: () => { if (b206c.n1 >= 12 && b206c.th === 'OFF') b206cThrottle(1); } },
      { t: 'N1 58% — STARTER 놓기', tab: 'grip', d: 'N1 58% 를 넘으면 STARTER 를 다시 눌러 놓습니다 — 엔진이 스스로 IDLE(N1 약 63%)로 섭니다. 일찍 놓으면 HUNG START.',
        ok: () => b206c.run && !b206c.start, fix: () => { if (b206c.n1 >= 58 || b206c.run) b206cStarter(false); } },
      { t: '스로틀 FULL OPEN', tab: 'grip', d: '스로틀을 FULL OPEN 으로 돌립니다 — 로터 NR 100%.', ok: () => b206c.th === 'FULL' && _ffNr() >= 97, fix: () => { while (b206c.th !== 'FULL' && b206c.run) { const t = b206c.th; b206cThrottle(1); if (b206c.th === t) break; } } },
    ];
  }
  const eng = i => ({ t: `#${i + 1} 엔진 시동`, d: `OVHD 탭 ENGINE START — MODE SEL 이 BAT 인지 보고 #${i + 1} START 를 누릅니다. NG 12% 에서 점화, 60% 에서 시동 완료.`,
    ok: () => cn.eng[i].run, fix: () => { if (!cn.eng[i].starting) cnStart(i); } });
  return [
    { t: '컨디션 레버 START', d: 'PED 탭(페데스탈)의 컨디션 레버 둘을 FUEL OFF → START 로 올립니다.', ok: () => cn.cond.every(c => c !== 'OFF'), fix: () => cnCondSet(2, 'START') },
    eng(0), eng(1),
    { t: '컨디션 레버 MAX RPM', d: '두 컨디션 레버를 MAX RPM 으로 — 프로펠러가 이륙 회전수로 섭니다.', ok: () => cn.cond.every(c => c === 'MAX'), fix: () => cnCondSet(2, 'MAX') },
  ];
}
function _ffFlySteps() {
  const sim = { t: 'SIM 모드 — 직접 조종', d: '지도 창의 SIM 단추(또는 아래 \'대신 해 주기\')로 SIM 모드를 켭니다. 조이스틱이 없으면 화면 막대 · 키보드로 조종합니다.', ok: () => simModeOn, fix: () => toggleSimMode(true) };
  if (_ffKind() === 'cn') return [sim,
    { t: '파킹 브레이크 풀기', d: '파킹 브레이크를 풉니다(PED 탭 · 또는 스페이스 두 번).', ok: () => !cnPark(), fix: () => { if (cnPark()) cnParkToggle(); } },
    { t: '이륙 플랩 10', d: 'PED 탭 플랩 레버를 10 으로.', ok: () => cn.flapSel === 10, fix: () => cnFlapSet(10) },
    { t: '파워 레버 앞으로 — 활주', d: '파워 레버(스로틀 축)를 앞으로 밀어 활주합니다. 활주로 가운데를 페달로 지킵니다. 60 kt 넘으면 다음.', ok: () => (+S.spd || 0) >= 60 },
    { t: 'VR 95 kt — 기수 들기', d: '95 kt(VR)에서 요크를 부드럽게 당겨 바퀴를 뗍니다(V2 110 kt).', ok: () => _ffAgl() >= 35 },
    { t: '착륙장치 올림', d: '상승률이 붙으면 GEAR UP.', ok: () => !cn.gearDn, fix: () => cnGearSet(false) },
    { t: '상승 — 지면 위 500 ft', d: '110~130 kt 로 상승합니다. 지면 위 500 ft 에 닿으면 첫 비행 끝!', ok: () => _ffAgl() >= 500 },
  ];
  return [sim,
    { t: '호버 — 지면 위 5~15 ft', d: '컬렉티브를 천천히 올려 바퀴가 뜨면 사이클릭으로 제자리 · 페달로 기수를 지킵니다. 5~15 ft 에서 3초 머무르면 됩니다.', ok: () => { const a = _ffAgl(); return a >= 4 && a <= 20; }, hold: 3 },
    { t: '전진 이륙 — 40 kt', d: '기수를 조금 숙여 속도를 붙입니다. 40 kt 전후 전이 양력(떨림이 잦아들고 기체가 뜬다). 토크 한계를 넘지 않게 컬렉티브를 지킵니다.', ok: () => (+S.spd || 0) >= 40 && _ffAgl() >= 10 },
    { t: '상승 — 지면 위 500 ft', d: '60~70 kt 로 상승합니다. 지면 위 500 ft 에 닿으면 첫 비행 끝!', ok: () => _ffAgl() >= 500 },
  ];
}

// ── 열기 · 시작 · 걸음 ──
function ffOpen() { closeHelp(); ff.on = true; ff.pick = true; ff.end = null; frameOff('ffTick'); _ffRender(); }   // ❓ 도움말 창(🧭 처음 안내 탭의 단추)이 열려 있으면 닫는다
function ffStart(cold) {
  ff.pick = false; ff.cold = !!cold; ff.end = null; ff.i = 0; ff.held = 0; ff.skip = 0; ff.t0 = Date.now();
  // SIM 을 먼저 켠다 — SIM 을 켤 때 엔진 상태를 다시 맞추므로(14-simmode simEngApply) 냉시동은 그 뒤에
  ff.steps = (cold ? [_ffFlySteps()[0]] : []).concat(cold ? _ffStartSteps() : [], _ffFlySteps().slice(cold ? 1 : 0));
  if (cold) { if (!simModeOn) toggleSimMode(true); _ffColdApply(); }
  ff.on = true; frameOn('ffTick', _ffTick, 4); _ffRender();
  _ffV(() => fdrNote(`🛫 첫 비행 시작 — ${_ffAcName()} · ${cold ? '냉시동부터' : '이륙만'}`));
}
function ffStop() { ff.on = false; ff.pick = false; frameOff('ffTick'); _ffRender(); }
function ffSkip() { if (!ff.on || ff.pick || ff.end) return; ff.skip++; _ffNext(); }
function ffFix() { const s = ff.steps[ff.i]; if (s && s.fix) { try { s.fix(); } catch (e) { _swallow(e); } } _ffTick(); }
function ffShow() {
  const s = ff.steps[ff.i]; if (!s || !s.tab) return;
  try { selectPanel(panelSides()[0], s.tab, true); } catch (e) { _swallow(e); }
}
function _ffNext() {
  ff.i++; ff.held = 0;
  if (ff.i >= ff.steps.length) _ffFinish(); else _ffRender();
}
function _ffFinish() {
  frameOff('ffTick');
  const sec = Math.round((Date.now() - ff.t0) / 1000), rec = lsJson(FF_KEY, {}), key = AC_TYPE + (ff.cold ? ':cold' : ':fly'), best = rec[key];
  const isBest = !ff.skip && (!best || sec < best);
  if (isBest) { rec[key] = sec; lsSetJson(FF_KEY, rec); }
  ff.end = { sec, best: isBest ? sec : best || null, isBest, skip: ff.skip };
  _ffV(() => fdrNote(`🛫 첫 비행 끝 — ${_ffAcName()} · ${_ffMmss(sec)}${ff.skip ? ` · 건너뜀 ${ff.skip}` : ''}`, 'ok'));
  _ffRender();
}
function _ffTick() {
  if (!ff.on || ff.pick || ff.end) return;
  const s = ff.steps[ff.i]; if (!s) return;
  let ok = false; try { ok = !!s.ok(); } catch (e) { ok = false; }
  if (ok) { ff.held += 0.25; if (ff.held >= (s.hold || 0)) { _ffNext(); return; } } else ff.held = 0;
  const t = document.querySelector('#ff-card [data-ff="t"]'); if (t) domSet(t, 'text', _ffMmss((Date.now() - ff.t0) / 1000));
}
const _ffMmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ── 카드(오른쪽 아래 — 가리지 않는다 · 꾸밈은 예전 처음 안내 카드의 .acui-tour 를 그대로 쓴다) ──
function _ffHtml() {
  const B = (act, txt, on, arg) => `<button type="button" class="sim-btn${on ? ' on' : ''}" data-act="${act}"${arg ? ` data-arg='${arg}'` : ''}>${txt}</button>`;
  if (ff.pick) {
    return `<div class="acui-tour-h"><b>🛫 첫 비행 5분</b><span>${escHtml(_ffAcName())}</span></div>` +
      `<p>시동부터 이륙(지면 위 500 ft)까지 한 걸음씩 안내합니다. 할 일을 하면 저절로 다음 걸음으로 넘어갑니다.<br><small class="ff-note">시뮬레이터 조작을 익히는 안내입니다 — 실제 절차는 그 기종의 비행 교범 · 점검표를 따릅니다.</small></p>` +
      `<div class="acui-tour-b">${B('ffStop', '닫기')}${B('ffStart', '🚁 이륙만', false, '[false]')}${B('ffStart', '🔑 냉시동부터', true, '[true]')}</div>`;
  }
  if (ff.end) {
    const E = ff.end;
    return `<div class="acui-tour-h"><b>🎉 첫 비행 끝</b><span>${escHtml(_ffAcName())}</span></div>` +
      `<p>걸린 시간 <b>${_ffMmss(E.sec)}</b>${E.isBest ? ' — 🏅 이 기종 최고 기록' : E.best ? ` · 최고 ${_ffMmss(E.best)}` : ''}${E.skip ? `<br>건너뛴 걸음 ${E.skip} — 건너뛰지 않고 끝내면 기록에 남습니다` : ''}</p>` +
      `<div class="acui-tour-b">${B('ffStop', '닫기')}${B('ffOpen', '다시', true)}</div>`;
  }
  const s = ff.steps[ff.i], n = ff.steps.length;
  const dots = ff.steps.map((x, j) => `<i class="${j < ff.i ? 'ok' : j === ff.i ? 'now' : ''}" title="${escHtml(x.t)}"></i>`).join('');
  return `<div class="acui-tour-h"><b>🛫 ${escHtml(s.t)}</b><span>${ff.i + 1} / ${n} · <span data-ff="t">${_ffMmss((Date.now() - ff.t0) / 1000)}</span></span></div>` +
    `<div class="ff-dots">${dots}</div><p>${escHtml(s.d)}</p>` +
    `<div class="acui-tour-b">${B('ffStop', '그만')}${B('ffSkip', '건너뛰기')}${s.tab ? B('ffShow', '👀 어디?') : ''}${s.fix ? B('ffFix', '대신 해 주기', true) : ''}</div>`;
}
function _ffRender() {
  let c = document.getElementById('ff-card');
  if (!ff.on) { if (c) c.remove(); return; }
  if (!c) { c = document.createElement('div'); c.id = 'ff-card'; c.className = 'acui-tour ff-card'; c.setAttribute('role', 'dialog'); document.body.appendChild(c); }
  c.innerHTML = _ffHtml();
}

appRegister({ ffOpen, ffStart, ffStop, ffSkip, ffFix, ffShow });
