'use strict';
// ══════════════════════════════════════════════════════
// 기종별 화면 — ㉙ 창 배치 기억 · ㉛ 처음 안내 · ㉜ 로그인 기종 그림
//   ㉙ 분할(2 · 3 · 4) · 창마다 고른 화면 · 비율을 기종마다 따로 적어 둔다(localStorage 'layout:<기종>') —
//      팬더로 바꿔 꾸민 배치가 흰수리로 돌아와도 섞이지 않는다. 처음 타는 기종은 지금 배치 그대로.
//   ㉛ 기종을 처음 열면 오른쪽 아래에 짧은 안내 카드(가리지 않는다 · 다음 / 이전 / 닫기) — 한 번 보면 다시 안 뜬다
//      (도움말 ❓ 의 '🧭 처음 안내 다시 보기' · 주소 ?tour=1). 자동 검사(웹드라이버)에서는 저절로 뜨지 않는다.
//   ㉜ 로그인 화면의 기종 단추에 지도 기호(04-map.js AC_ICON_*)를 단다.
// ══════════════════════════════════════════════════════
const ACUI_AC = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189';

// ── ㉜ 로그인 기종 그림 ──
const ACUI_ICONS = () => ({ aw189: typeof AC_ICON_SVG !== 'undefined' ? AC_ICON_SVG : '', b206: typeof AC_ICON_B206 !== 'undefined' ? AC_ICON_B206 : '',
  r22: typeof AC_ICON_R22 !== 'undefined' ? AC_ICON_R22 : '', as565: typeof AC_ICON_AS565 !== 'undefined' ? AC_ICON_AS565 : '', ka32: typeof AC_ICON_KA32 !== 'undefined' ? AC_ICON_KA32 : '', s92: typeof AC_ICON_S92 !== 'undefined' ? AC_ICON_S92 : '', cn235: typeof AC_ICON_CN235 !== 'undefined' ? AC_ICON_CN235 : '' });
function acuiGateIcons() {
  const I = ACUI_ICONS();
  document.querySelectorAll('.gate-ac-btn').forEach(b => {
    if (b.querySelector('.gate-ac-ico') || !I[b.dataset.ac]) return;
    const d = document.createElement('i'); d.className = 'gate-ac-ico'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = I[b.dataset.ac];
    b.insertBefore(d, b.firstChild);
  });
}

// ── ㉙ 기종별 창 배치 ──
const ACUI_LAYOUT_KEY = 'layout:' + ACUI_AC;
function acuiLayoutNow() {
  try {
    return { n: quadMode ? 4 : tripleMode ? 3 : 2, sel: [leftSel, midSel, rightSel, botSel],
      tri: typeof triRatio !== 'undefined' ? triRatio : null, quad: typeof quadRatio !== 'undefined' ? quadRatio : null,
      split: parseFloat(localStorage.getItem('splitRatio')) || null };
  } catch (e) { return null; }
}
function acuiLayoutSave() {
  if (_acuiRestoring) return;
  const L = acuiLayoutNow(); if (!L) return;
  lsSetJson(ACUI_LAYOUT_KEY, L);
}
let _acuiRestoring = false;
function acuiLayoutRestore() {
  let L = null; L = lsJson(ACUI_LAYOUT_KEY, null);
  if (!L || ![2, 3, 4].includes(L.n) || !Array.isArray(L.sel)) return false;
  _acuiRestoring = true;
  try {
    if ((quadMode ? 4 : tripleMode ? 3 : 2) !== L.n) setSplitMode(L.n);
    ['left', 'mid', 'right', 'bot'].forEach((k, i) => { if (typeof L.sel[i] === 'string' && L.sel[i]) panelSet(k, L.sel[i]); });
    if (Array.isArray(L.tri) && L.tri.length === 2) { triRatio = L.tri; try { saveTriRatio(); applyTriRatio(); } catch (e) { _swallow(e); } }
    if (Array.isArray(L.quad) && L.quad.length === 3) { quadRatio = L.quad; lsSetJson('quadSplit', quadRatio); }
    if (Number.isFinite(L.split)) lsSet('splitRatio', String(L.split));
    applyPanels();
  } catch (e) { _swallow(e); } finally { _acuiRestoring = false; }
  return true;
}
// 배치를 바꾸는 길(분할 · 창 고르기 · 비율 끌기)이 끝나면 적어 둔다 — 함수를 감싸 둔다
function _acuiWrap(name) {
  const f = window[name]; if (typeof f !== 'function' || f._acui) return;
  const w = function () { const r = f.apply(this, arguments); try { acuiLayoutSave(); } catch (e) { _swallow(e); } return r; };
  w._acui = true; window[name] = w;
  try { if (typeof APP_ACT !== 'undefined' && APP_ACT[name] === f) APP_ACT[name] = w; } catch (e) { _swallow(e); }   // data-act 단추도 감싼 것을 부르게
}

// ── ㉛ 처음 안내 ──
const ACUI_TOUR_KEY = 'tour:' + ACUI_AC;
const ACUI_TOUR_COMMON = [
  ['창 고르기', '창 위의 탭(PFD · CDU · MAP · 3D …)을 누르면 그 창에 띄울 화면을 바꿉니다. 고른 배치는 이 기종에 맞춰 기억합니다.'],
  ['분할', '지도 창의 분할 단추로 2 · 3 · 4 분할을 바꿉니다. 창 사이 경계를 끌면 비율이 바뀝니다.'],
  ['SIM · 3D', 'SIM 모드를 켜면 조이스틱(또는 화면 막대)으로 직접 조종합니다. 3D 창의 조종석 ON 으로 1인칭 조종석을 봅니다.'],
  ['🛫 첫 비행 5분', '도구 메뉴(또는 ❓ 도움말)의 \'🛫 첫 비행 5분\' — 시동부터 이륙(지면 위 500 ft)까지 한 걸음씩 따라 해 봅니다. 할 일을 하면 저절로 넘어갑니다.'],
];
const ACUI_TOUR_AC = {
  aw189: [['흰수리 KUH-1CG', 'GLASS Cockpit — PFD · CDU · SYSTEM(MFD 계통) · UPPER(상부 콘솔) · LOWER(하부 콘솔) 탭이 있습니다. 시동은 UPPER 의 엔진 스위치부터.']],
  b206: [['Bell 206B-3', '아날로그 계기판(PFD 창) · LOWER 탭은 항공전자 스택(GNS 430 · 무전기). CDU 는 없습니다.']],
  r22: [['R22', '단발 아날로그 계기판 — PFD 창에 계기, LOWER 탭에 무전기가 있습니다.']],
  as565: [['AS565MB 팬더', '아날로그 계기판 — 7α · 9α 를 누르면 크게 봅니다. HARPOON 단추로 갑판 고정 · 바퀴 레버 · HYD AUX · L.G. PUMP.'],
          ['팬더 콘솔', 'UPPER 탭 = 오버헤드(엔진 전기 제어반 · 조명 노브) · LOWER 탭 = 실기 배치 하부 콘솔(GPS 2101 · ARC-210 · HF · AFCS · W&B · 차단기 — 기기를 누르면 크게, ◀ 전체 콘솔로 돌아옴) · ARC-210 탭.']],
  ka32: [['KA-32', '동축 반전 로터(꼬리로터 없음) — PFD 창에 사진 배치 계기판: 기장 · 부조종사 아날로그 계기(속도 km/h · 고도 m · 승강 m/s) · 가운데 EFIS PFD · 엔진 막대 화면.'],
         ['KA-32 콘솔', 'CDU · UPPER · LOWER 는 아직 흰수리 것을 씁니다(시동은 UPPER 의 엔진 스위치부터). 사진 배치 콘솔은 차례로 넣습니다.']],
  s92: [['S-92A', 'GLASS Cockpit — 조종석에 DU 다섯(PFD · MFD · 가운데 EICAS) · 차양의 주경고 · 주의등 · 가운데 소화 T 손잡이 · 예비 계기. 비행 모델 · CDU · 계통은 흰수리와 같습니다.'],
         ['S-92 콘솔', 'UPPER 탭 = 오버헤드(외부 등 · 방빙 · 전원 · 연료 · 유압 · 엔진 레버 OFF/STOP/IDLE/FLY · 로터 브레이크) · LOWER 탭 = 센터 페디스털(AFCS · 무전 · 표시 조절 · FMS · 착륙장치 손잡이)과 사이드 콘솔 — 판을 누르면 크게, ◀ 로 돌아옵니다.']],
  cn235: [['CN-235', '고정익 — CENTER · GLARE · OVHD · PED 탭 · ARC-210 탭(V/U1 · V/U2). 요크와 스로틀로 조종합니다.']],
};
function acuiTourSteps() { return (ACUI_TOUR_AC[ACUI_AC] || []).concat(ACUI_TOUR_COMMON); }
let acuiTourI = -1;
function tourStart() { acuiTourI = 0; acuiTourRender(); }
function tourStep(d) {
  const n = acuiTourSteps().length;
  acuiTourI += d;
  if (acuiTourI >= n || acuiTourI < 0 || d === 0) { acuiTourI = -1; lsSet(ACUI_TOUR_KEY, '1'); }
  acuiTourRender();
}
function acuiTourRender() {
  let c = document.getElementById('acui-tour');
  if (acuiTourI < 0) { if (c) c.remove(); return; }
  const S0 = acuiTourSteps(), [t, body] = S0[acuiTourI];
  if (!c) { c = document.createElement('div'); c.id = 'acui-tour'; c.className = 'acui-tour'; c.setAttribute('role', 'dialog'); document.body.appendChild(c); }
  c.innerHTML = `<div class="acui-tour-h"><b>🧭 ${t}</b><span>${acuiTourI + 1} / ${S0.length}</span></div><p>${body}</p>` +
    `<div class="acui-tour-b"><button type="button" class="sim-btn" data-act="tourStep" data-arg="[0]">닫기</button>` +
    (acuiTourI > 0 ? `<button type="button" class="sim-btn" data-act="tourStep" data-arg="[-1]">이전</button>` : '') +
    `<button type="button" class="sim-btn on" data-act="tourStep" data-arg="[1]">${acuiTourI === S0.length - 1 ? '끝' : '다음'}</button></div>`;
}
// 도움말(❓ — 31-help.js toggleHelp)에 '처음 안내 다시 보기'
function acuiHelpBtn() {
  const bar = document.querySelector('#help-wrap .help-bar'); if (!bar || bar.querySelector('[data-act="tourStart"]')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'sim-btn'; b.dataset.act = 'tourStart'; b.textContent = '🧭 처음 안내 다시 보기';
  b.addEventListener('click', () => { const w = document.getElementById('help-wrap'); if (w) w.style.display = 'none'; });
  bar.insertBefore(b, bar.lastElementChild);
  const f = document.createElement('button'); f.type = 'button'; f.className = 'sim-btn'; f.dataset.act = 'ffOpen'; f.textContent = '🛫 첫 비행 5분';   // 75-firstflt.js
  f.addEventListener('click', () => { const w = document.getElementById('help-wrap'); if (w) w.style.display = 'none'; });
  bar.insertBefore(f, bar.lastElementChild);
}

try { appRegister({ tourStart, tourStep }); } catch (e) { _swallow(e); }
(function acuiInit() {
  try { acuiGateIcons(); } catch (e) { _swallow(e); }
  const go = () => {
    try { acuiGateIcons(); } catch (e) { _swallow(e); }
    {
      try { acuiLayoutRestore(); } catch (e) { _swallow(e); }
      ['setSplitMode', 'selectPanel', 'saveTriRatio'].forEach(_acuiWrap);
      // 4분할 · 2분할 경계를 끌어 놓으면(07a-panels.js 가 그 자리에서 적는다) — 손을 뗄 때 함께 적는다
      window.addEventListener('pointerup', () => setTimeout(() => { try { acuiLayoutSave(); } catch (e) { _swallow(e); } }, 50), true);
    }
    setInterval(() => { try { acuiHelpBtn(); } catch (e) { _swallow(e); } }, 1000);
    // 처음 안내 — 이 기종을 처음 열었고(적어 둔 것이 없다) 사람이 쓰는 브라우저면 · 또는 ?tour=1
    let seen = true; try { seen = localStorage.getItem(ACUI_TOUR_KEY) === '1'; } catch (e) { _swallow(e); }
    const forced = /[?&]tour=1\b/.test(location.search);
    if (forced || (!seen && !navigator.webdriver)) setTimeout(() => { if (acuiTourI < 0) tourStart(); }, forced ? 300 : 2500);
  };
  appReady(() => setTimeout(go, 0));
})();
