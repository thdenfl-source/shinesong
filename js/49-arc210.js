'use strict';
// ══════════════════════════════════════════════════════
// AN/ARC-210(RT-1556) V/UHF 무전기 — AS565MB 팬더(하부 콘솔) · CN-235(V/U1 · V/U2) 가 같이 쓴다
//   주파수 대역 — 30~87.975 FM(VHF 지상) · 108~115.975 AM(수신만) · 116~155.975 AM(VHF 항공) · 156~173.975 FM(해상) · 225~399.975 AM(UHF)
//   왼쪽 노브(주파수 모드) : 243(UHF 비상) · 121(VHF 비상) · MAN(수동) · PRST(프리셋 채널) · MAR(해상 채널) · AJ/M · AJ(HAVE QUICK — 표시만)
//   오른쪽 노브(운용 모드): OFF · TEST(자체 점검 3초 → GO) · TR+G(송수신 + 243.000 감청) · TR · ADF(호밍 — 표시) · CHG PRST(프리셋 바꾸기) · RMT
//   CHAN 노브 — 프리셋 1~25 · MAR 이면 해상 채널(16 = 156.800 …)
//   주파수 선택 노브 다섯 — 100MHz · 10MHz · 1MHz · 100kHz · 25kHz(MAN 은 수동 주파수 · CHG PRST 는 그 채널을 고친다 → LOAD 로 넣는다)
//   SQL(스켈치 끔/켬) · LOAD(CHG PRST 에서 고친 값을 채널에 넣는다)
// 송신 — 팬더: CDU AUDIO 의 MIC 'U/VHF' · CN-235: ACU TX1(V/U1) · TX4(V/U2) — PTT 를 놓으면 그 주파수의 관제가 답한다(32-callout.js)
// 상태는 이 기기(localStorage 'arc210')에 남는다. 위 창 탭 'ARC-210' 에서 다룬다(팬더는 하부 콘솔에도 있다).
// ══════════════════════════════════════════════════════
const ARC_ON = typeof acIs === 'function' && (acIs('as565') || acIs('cn235'));
const ARC_UNITS = (typeof acIs === 'function' && acIs('cn235')) ? ['u1', 'u2'] : ['u1'];
const ARC_NAME = { u1: (typeof acIs === 'function' && acIs('cn235')) ? 'V/U1' : 'ARC-210', u2: 'V/U2' };
const ARC_BANDS = [[30, 87.975, 'FM'], [108, 115.975, 'AM'], [116, 155.975, 'AM'], [156, 173.975, 'FM'], [225, 399.975, 'AM']];
const ARC_FRQ = ['243', '121', 'MAN', 'PRST', 'MAR', 'AJ/M', 'AJ'];
const ARC_OP = ['OFF', 'TEST', 'TR+G', 'TR', 'ADF', 'CHG PRST', 'RMT'];
const ARC_STEPS = [100, 10, 1, 0.1, 0.025];
const ARC_KEY = 'arc210';
// 프리셋(해경 운용 예 — 마음대로 바꿔 쓴다) · 해상 채널
const ARC_PRE_DEF = [243.0, 121.5, 278.4, 156.8, 123.45, 251.0, 282.8, 156.3, 156.45, 156.65, 126.2, 124.6, 129.05, 255.4, 340.2,
  264.6, 300.2, 311.0, 317.7, 225.0, 230.0, 235.0, 240.0, 245.0, 250.0];
function arcMarFreq(ch) { ch = +ch; if (ch >= 1 && ch <= 28) return +(156.0 + 0.05 * ch).toFixed(3); if (ch >= 60 && ch <= 88) return +(156.025 + 0.05 * (ch - 60)).toFixed(3); return 156.8; }
const ARC_MAR_CH = [...Array.from({ length: 28 }, (_, i) => i + 1), ...Array.from({ length: 29 }, (_, i) => i + 60)];
function _arcMk() { return { op: 'TR+G', frq: 'PRST', man: 121.5, ch: 1, mar: 16, pre: ARC_PRE_DEF.slice(), edit: null, sql: true, test: 0 }; }
const arc = {};
ARC_UNITS.forEach(u => { arc[u] = _arcMk(); });
try {
  const v = JSON.parse(localStorage.getItem(ARC_KEY) || 'null');
  if (v) ARC_UNITS.forEach(u => { if (v[u]) { const o = v[u]; Object.assign(arc[u], o); if (!Array.isArray(arc[u].pre) || arc[u].pre.length !== 25) arc[u].pre = ARC_PRE_DEF.slice(); arc[u].edit = null; arc[u].test = 0; } });
} catch (e) { _swallow(e); }
function _arcSave() { try { localStorage.setItem(ARC_KEY, JSON.stringify(arc)); } catch (e) { _swallow(e); } }

// 대역 안으로(25kHz 칸) — 밖이면 움직인 쪽의 가까운 대역 끝으로
function arcBand(f) { return ARC_BANDS.find(([lo, hi]) => f >= lo - 1e-6 && f <= hi + 1e-6) || null; }
function arcSnap(f, dir = 1) {
  f = Math.round(f / 0.025) * 0.025;
  if (arcBand(f)) return +f.toFixed(3);
  if (dir >= 0) { const b = ARC_BANDS.find(([lo]) => lo > f); return b ? b[0] : ARC_BANDS[0][0]; }
  const b = ARC_BANDS.slice().reverse().find(([, hi]) => hi < f); return b ? b[1] : ARC_BANDS[ARC_BANDS.length - 1][1];
}
// 지금 쓰는 주파수(MHz) — 꺼졌거나 AJ 면 null
function arcFreq(u = 'u1') {
  const a = arc[u]; if (!a || a.op === 'OFF' || a.op === 'TEST' && a.test > performance.now()) return null;
  if (a.frq === '243') return 243.0;
  if (a.frq === '121') return 121.5;
  if (a.frq === 'MAN') return a.man;
  if (a.frq === 'MAR') return arcMarFreq(a.mar);
  if (a.frq === 'PRST') return a.op === 'CHG PRST' && a.edit !== null ? a.edit : a.pre[a.ch - 1];
  return null;                                                  // AJ · AJ/M — HAVE QUICK(도약 주파수 · 표시만)
}
function arcMod(f) { const b = f ? arcBand(f) : null; return b ? b[2] : '--'; }
// 송신 대상(32-callout.js kuhTxTarget 이 부른다) — 팬더 MIC U/VHF · CN-235 ACU TX1/TX4
function arcTxTarget(mic) {
  if (!ARC_ON) return null;
  let u = null;
  try {
    if (acIs('as565') && mic === 'U/VHF') u = 'u1';
    else if (acIs('cn235') && typeof cn !== 'undefined' && cn.acu) u = cn.acu.tx === 'TX1' ? 'u1' : cn.acu.tx === 'TX4' ? 'u2' : null;
  } catch (e) { _swallow(e); }
  if (!u) return null;
  const a = arc[u], f = arcFreq(u), name = ARC_NAME[u];
  if (!a || a.op === 'OFF') return { name, ok: false, why: `${name} 전원이 꺼져 있습니다(운용 모드 OFF)` };
  if (a.op === 'ADF') return { name, ok: false, why: `${name} 가 ADF(호밍) 모드입니다 — 송신하지 않습니다` };
  if (f === null) return { name, ok: true, noAtc: true };       // AJ — 도약 통신(관제 응답 없음)
  if (f >= 108 && f < 116) return { name, ok: false, why: `${f.toFixed(3)} 은 수신만 되는 대역입니다` };
  let watch = false; try { watch = typeof atcIsWatchman === 'function' && atcIsWatchman(f); } catch (e) { _swallow(e); }
  return { name, f, ok: true, noAtc: f >= 225 ? !watch : (f >= 156 && f < 174) || f < 88 };
}

// ── 조작 ──
function arcKnob(u, k, d) {
  const a = arc[u]; if (!a) return;
  if (k === 'op') {
    const i = Math.max(0, Math.min(ARC_OP.length - 1, ARC_OP.indexOf(a.op) + d)); const was = a.op; a.op = ARC_OP[i];
    if (a.op === 'TEST' && was !== 'TEST') a.test = performance.now() + 3000;
    if (a.op !== 'CHG PRST') a.edit = null;
  } else if (a.op === 'OFF') return;
  else if (k === 'frq') { a.frq = ARC_FRQ[Math.max(0, Math.min(ARC_FRQ.length - 1, ARC_FRQ.indexOf(a.frq) + d))]; a.edit = null; }
  else if (k === 'ch') {
    if (a.frq === 'MAR') { const i = ARC_MAR_CH.indexOf(a.mar); a.mar = ARC_MAR_CH[((i < 0 ? 0 : i) + d + ARC_MAR_CH.length) % ARC_MAR_CH.length]; }
    else { a.ch = ((a.ch - 1 + d + 25) % 25) + 1; a.edit = null; }
  } else if (/^d[0-4]$/.test(k)) {
    const st = ARC_STEPS[+k[1]];
    if (a.op === 'CHG PRST' && a.frq === 'PRST') { const f0 = a.edit !== null ? a.edit : a.pre[a.ch - 1]; a.edit = arcSnap(f0 + st * d, d); }
    else if (a.frq === 'MAN') a.man = arcSnap(a.man + st * d, d);
    else { a.frq = 'MAN'; a.man = arcSnap((arcFreq(u) || a.man) + st * d, d); }   // 다른 모드에서 돌리면 MAN 으로 넘어간다
  }
  _arcSave(); arcRender();
}
function arcAct(u, act) {
  const a = arc[u]; if (!a) return;
  if (act === 'sql') a.sql = !a.sql;
  else if (act === 'load') {
    if (a.op === 'CHG PRST' && a.frq === 'PRST' && a.edit !== null) {
      a.pre[a.ch - 1] = a.edit; a.edit = null;
      try { uiToast(`${ARC_NAME[u]} PRESET ${String(a.ch).padStart(2, '0')} ← ${a.pre[a.ch - 1].toFixed(3)}`, 'ok', 1600); } catch (e) { _swallow(e); }
    }
  }
  _arcSave(); arcRender();
}

// ── 그리기(HTML) — data-arc="u1" 인 자리마다 같은 모양을 넣는다 ──
function arcUnitHtml(u) {
  const knob = (k, cls, t) => `<div class="arc-knob ${cls}" data-arck="${u}:${k}" title="${t} — 왼쪽 − · 오른쪽 + · 휠"><i></i></div>`;
  return `<div class="arc-u" data-arc="${u}"><div class="arc-name">AN/ARC-210 <small>${ARC_NAME[u]}</small></div>` +
    `<div class="arc-disp" data-arcd="${u}"></div>` +
    `<div class="arc-row">` +
      `<div class="arc-kc">${knob('frq', 'big', '주파수 모드(243 · 121 · MAN · PRST · MAR · AJ/M · AJ)')}<span>FREQ MODE</span><b data-arcl="${u}:frq"></b></div>` +
      `<div class="arc-kc">${knob('ch', 'mid', 'CHAN — 프리셋 1~25 · MAR 은 해상 채널')}<span>CHAN</span><b data-arcl="${u}:ch"></b></div>` +
      `<div class="arc-kc">${knob('op', 'big', '운용 모드(OFF · TEST · TR+G · TR · ADF · CHG PRST · RMT)')}<span>MODE</span><b data-arcl="${u}:op"></b></div>` +
    `</div><div class="arc-row arc-dg">${['100M', '10M', '1M', '100K', '25K'].map((t, i) => `<div class="arc-kc">${knob('d' + i, 'sm', `주파수 선택 ${t}`)}<span>${t}</span></div>`).join('')}</div>` +
    `<div class="arc-row arc-bt"><button data-arcb="${u}:sql">SQL</button><button data-arcb="${u}:load">LOAD</button></div></div>`;
}
function arcRender() {
  if (!ARC_ON) return;
  const now = performance.now();
  ARC_UNITS.forEach(u => {
    const a = arc[u], f = arcFreq(u), off = a.op === 'OFF', testing = a.op === 'TEST' && a.test > now;
    let l1, l2;
    if (off) { l1 = ''; l2 = ''; }
    else if (a.op === 'TEST') { l1 = testing ? 'TEST' : 'GO'; l2 = testing ? 'BIT IN PROGRESS' : 'BIT PASS'; }
    else {
      l1 = f === null ? 'AJ  NET 00.000' : f.toFixed(3);
      const chTxt = a.frq === 'PRST' ? `PRST ${String(a.ch).padStart(2, '0')}` : a.frq === 'MAR' ? `MAR ${String(a.mar).padStart(2, '0')}` : a.frq;
      l2 = `${chTxt}  ${arcMod(f)}  ${a.op}${a.op === 'TR+G' ? ' G' : ''}${a.sql ? '' : '  SQL OFF'}${a.edit !== null ? '  ▶LOAD' : ''}`;
    }
    const html = `<b>${l1}</b><span>${l2}</span>`;
    document.querySelectorAll(`[data-arcd="${u}"]`).forEach(e => { if (e.innerHTML !== html) e.innerHTML = html; e.classList.toggle('off', off); e.classList.toggle('edit', a.edit !== null); });
    const set = (k, t) => document.querySelectorAll(`[data-arcl="${u}:${k}"]`).forEach(e => { if (e.textContent !== t) e.textContent = t; });
    set('frq', a.frq); set('op', a.op); set('ch', a.frq === 'MAR' ? `M${a.mar}` : String(a.ch));
    const rot = (k, i, n) => document.querySelectorAll(`[data-arck="${u}:${k}"] i`).forEach(e => e.style.setProperty('--a', `${(i / Math.max(1, n - 1) - 0.5) * 240}deg`));
    rot('frq', ARC_FRQ.indexOf(a.frq), ARC_FRQ.length); rot('op', ARC_OP.indexOf(a.op), ARC_OP.length); rot('ch', a.ch - 1, 25);
    document.querySelectorAll(`[data-arcb="${u}:sql"]`).forEach(e => e.classList.toggle('on', !a.sql));
  });
}
// 자리 안을 채우고 누름 · 노브를 단다(같은 자리는 한 번만)
function arcMount(host) {
  if (!host || host.dataset.arcMounted) return;
  host.dataset.arcMounted = '1';
  const units = (host.dataset.arcUnits || ARC_UNITS.join(',')).split(',');
  host.innerHTML = units.map(arcUnitHtml).join('');
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-arcb]'); if (!b) return;
    e.stopPropagation(); const [u, act] = b.dataset.arcb.split(':'); arcAct(u, act);
  });
  host.querySelectorAll('[data-arck]').forEach(kn => {
    let t0 = null, rep = null;
    const [u, k] = kn.dataset.arck.split(':');
    const dir = e => { const r = kn.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
    const stop = () => { clearTimeout(t0); clearInterval(rep); t0 = rep = null; };
    kn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const d = dir(e); arcKnob(u, k, d); t0 = setTimeout(() => { rep = setInterval(() => arcKnob(u, k, d), 130); }, 420); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => kn.addEventListener(ev, stop));
    kn.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); arcKnob(u, k, e.deltaY > 0 ? -1 : 1); }, { passive: false });
  });
  arcRender();
}
// 위 창 탭 'ARC-210'(왼쪽 · 가운데 · 오른쪽 · 아래 창 어디에나)
if (ARC_ON) {
  window.EXTRA_WRAPS = Object.assign(window.EXTRA_WRAPS || {}, { arc: 'arc-wrap' });
  const R = document.getElementById('right-panel');
  if (R && !document.getElementById('arc-wrap')) {
    const d = document.createElement('div'); d.id = 'arc-wrap'; d.className = 'page-content page-hidden arc-wrap';
    d.innerHTML = '<div class="arc-host"></div>'; R.appendChild(d); arcMount(d.querySelector('.arc-host'));
  }
  [['left-tabs', 'left'], ['mid-tabs', 'mid'], ['page-tabs', 'right'], ['bot-tabs', 'bot']].forEach(([id, side]) => {
    const row = document.getElementById(id); if (!row || row.querySelector('.page-tab[data-sel="arc"]')) return;
    const b = document.createElement('button'); b.className = 'page-tab'; b.dataset.sel = 'arc'; b.dataset.short = 'ARC';
    b.dataset.act = 'selectPanel'; b.dataset.arg = JSON.stringify([side, 'arc']); b.textContent = 'ARC-210'; b.title = 'AN/ARC-210 V/UHF 무전기';
    row.insertBefore(b, row.querySelector('.tab-act') || null);
  });
  try { if (typeof SIMPLE_SCREENS !== 'undefined' && !SIMPLE_SCREENS.some(x => x[0] === 'arc')) SIMPLE_SCREENS.push(['arc', 'ARC-210']); } catch (e) { _swallow(e); }
  try { if (typeof applyPanels === 'function') applyPanels(); } catch (e) { _swallow(e); }
  // 팬더 하부 콘솔 · CN-235 페데스탈 — 다른 파일이 만든 자리(data-arc-host)도 채운다
  document.querySelectorAll('[data-arc-host]').forEach(arcMount);
  setInterval(() => { try { document.querySelectorAll('[data-arc-host]').forEach(arcMount); arcRender(); } catch (e) { _swallow(e); } }, 500);
}
