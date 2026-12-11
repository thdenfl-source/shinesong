// 🔧 HUMS 분석 — ⏱ 비행시간 관리: 이번 비행의 OH(가동 — 첫 시동 ~ 마지막 정지) · FH(비행 — 이륙 ~ 착륙) · Landing · 다음 점검까지 잔여시간.
//   이전 누계(OH · FH · Landing)와 다음 점검 시기를 적으면 누계 · 잔여시간을 저절로 셈한다 — 기체마다 이 기기에 기억(localStorage mtHours).
//   '이 비행 반영'은 누계를 다음 비행의 이전 값으로 옮긴다(같은 비행을 두 번 더하지 않게 비행 id 를 적어 둔다 · 되돌리기 있음).
//   시간은 시+분(h+mm) · 분은 반올림. 적는 칸은 1234+05 · 1234:05 · 1234.5(시간 — 1234+30) 모두 받는다.
//   80b-maint-ui.js 의 탭(MT_TABS 'hr')이 부른다 — 이 파일은 정비 파일과 함께 처음 열 때 읽힌다(data-lazy="maint").

appStyleAdd('maint-hr', String.raw`
#mt-wrap .mh-big { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
#mt-wrap .mh-t { background: #0a1219; border: 1px solid #22313f; border-radius: 8px; padding: 10px 12px; text-align: center; min-width: 0; }
#mt-wrap .mh-t span { display: block; color: #8fa6b6; font-size: 12px; }
#mt-wrap .mh-t b { display: block; font-size: 30px; line-height: 1.2; font-variant-numeric: tabular-nums; color: #ffd9a8; }
#mt-wrap .mh-t small { display: block; color: #8fa6b6; font-size: 11px; }
#mt-wrap .mh-t.exc { border-color: #ff3a2a; } #mt-wrap .mh-t.exc b { color: #ff6b5f; }
#mt-wrap .mh-t.cau { border-color: #8a7a2a; } #mt-wrap .mh-t.cau b { color: #ffd23a; }
#mt-wrap .mh-in td { vertical-align: middle; }
#mt-wrap .mh-in input, #mt-wrap .mh-in select { width: 9.5em; padding: 5px 7px; border-radius: 6px; border: 1px solid #34495c; background: #0b131b; font-variant-numeric: tabular-nums; }
#mt-wrap .mh-in input.n { text-align: right; }
#mt-wrap .mh-acts { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 8px; }
`);

const MT_HR_KEY = 'mtHours';
// 분 → '01+35' · 음수는 '−01+35' · 없으면 '—'
function mtHm(min) {
  if (min == null || !Number.isFinite(min)) return '—';
  const s = min < 0 ? '−' : '', m = Math.abs(Math.round(min));
  return `${s}${String(Math.floor(m / 60)).padStart(2, '0')}+${String(m % 60).padStart(2, '0')}`;
}
// '1234+05' · '1234:05' · '1234 05' → 분 · '1234.5'(시간) → 분 · 빈칸 → null · 못 읽으면 NaN
function mtHmParse(v) {
  v = String(v == null ? '' : v).trim().replace(/,/g, ''); if (!v) return null;
  let m = v.match(/^(\d+)\s*[+: ]\s*(\d{1,2})$/); if (m) return +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN;
  m = v.match(/^\d+(\.\d+)?$/); return m ? Math.round(parseFloat(v) * 60) : NaN;
}

// ── 이번 비행의 시간 — HUMS 기록(H.pts · H.air · H.legs)과 분석(A.starts · A.shuts)에서 ──
//   OH: 첫 시동(NG 15% 넘어 오름) ~ 마지막 정지(NG 40% 아래로) · 못 찾으면 엔진이 돈(NG 60%↑) 처음 · 끝 점
//   FH: 공중 구간(이륙 ~ 착륙)의 합 · Landing: 기록이 끝나기 전에 내려앉은 공중 구간 수
function mtHrOf(F) {
  const H = F.H, P = H.pts, N = P.length, A = F.A, ms = i => P[i].t;
  const span = ns => {
    const st = A.starts.filter(s => ns.includes(s.n)).map(s => s.a), sh = A.shuts.filter(s => ns.includes(s.n)).map(s => s.i);
    let i1 = -1, i2 = -1; for (let i = 0; i < N; i++) if (ns.some(n => _mtOn(P[i], n))) { if (i1 < 0) i1 = i; i2 = i; }
    const a = Math.min(...[...st, i1].filter(i => i >= 0)), b = Math.max(...[...sh, i2].filter(i => i >= 0));
    return Number.isFinite(a) && Number.isFinite(b) && b > a ? { a, b, s: (ms(b) - ms(a)) / 1000, cut0: i1 === 0 && !st.length, cut1: i2 === N - 1 } : null;
  };
  const all = span([1, 2]), eng = [span([1]), span([2])];
  const legs = H.legs.map(([a, b]) => ({ a, b, s: (ms(b) - ms(a)) / 1000, land: b < N - 1, air0: a === 0 }));
  const fh = legs.reduce((s, l) => s + l.s, 0);
  return { oh: all ? all.s : 0, fh, ldg: legs.filter(l => l.land).length, all, eng, legs,
    min: { oh: Math.round((all ? all.s : 0) / 60), fh: Math.round(fh / 60), ldg: legs.filter(l => l.land).length } };
}

// 기체마다 적어 둔 값 { oh, fh, ldg(이전 누계 · 분 · 회 · 비면 null), due(다음 점검 누계 · 분), basis('fh'|'oh'), what(점검 이름), done[비행 id] }
function _mtHrE(tail, all) {
  const e = (all || lsJson(MT_HR_KEY, {}))[tail || '?'] || {}, num = v => v == null || !Number.isFinite(+v) ? null : +v;
  return { oh: num(e.oh), fh: num(e.fh), ldg: num(e.ldg), due: num(e.due), basis: e.basis === 'oh' ? 'oh' : 'fh', what: typeof e.what === 'string' ? e.what : '',
    done: Array.isArray(e.done) ? e.done.filter(x => typeof x === 'string') : [] };
}
function _mtHrPut(tail, E, all) { all = all || lsJson(MT_HR_KEY, {}); all[tail || '?'] = E; lsSetJson(MT_HR_KEY, all); }
// 누계(이번 비행 포함) — 이 비행을 이미 반영했으면 이전 값에 이미 들어 있다
function _mtHrTot(E, r, on) {
  const t = k => E[k] == null ? null : E[k] + (on ? 0 : r.min[k]), T = { oh: t('oh'), fh: t('fh'), ldg: t('ldg') };
  T.rem = E.due == null || T[E.basis] == null ? null : E.due - T[E.basis];
  return T;
}

function mtHrHtml(F) {
  const r = mtHrOf(F), E = _mtHrE(F.tail), on = E.done.includes(F.id), T = _mtHrTot(E, r, on), B = E.basis.toUpperCase();
  const hm = (F2, i) => _mtHms(F2, F2.H.pts[i].t).slice(0, 5);
  const remCls = T.rem == null ? '' : T.rem < 0 ? 'exc' : T.rem < 600 ? 'cau' : '';
  const tile = (lab, v, sub, cls = '') => `<div class="mh-t ${cls}"><span>${lab}</span><b>${v}</b><small>${sub}</small></div>`;
  const remSub = E.due == null ? '다음 점검 시기를 적으면 셉니다' : `${escHtml(E.what || '다음 점검')} ${mtHm(E.due)}(${B} 누계)까지${T.rem != null && T.rem < 0 ? ' — 넘었습니다' : ''}`;
  const inp = (k, lab, v, ph, hint) => `<tr><td>${lab}</td><td><input class="n" data-mthr="${k}" value="${v}" placeholder="${ph}" aria-label="${lab}" autocomplete="off"></td><td class="mt-dim">${hint}</td></tr>`;
  const cut = r.all && (r.all.cut0 || r.all.cut1);
  // 시각 — 시동 · 이륙 · 착륙 · 정지(이 기체의 현지 시각)
  const rows = [];
  [1, 2].forEach(n => { const s = F.A.starts.find(x => x.n === n); if (s) rows.push([`${n}번 시동`, hm(F, s.a), '']); });
  r.legs.forEach((l, i) => {
    const k = r.legs.length > 1 ? ` ${i + 1}` : '';
    rows.push([`이륙${k}`, l.air0 ? '—' : hm(F, l.a), l.air0 ? '기록이 공중에서 시작' : '']);
    rows.push([`착륙${k}`, l.land ? hm(F, l.b) : '—', `${l.land ? '' : '기록 끝까지 공중(착륙으로 세지 않음) · '}FH ${mtHm(Math.round(l.s / 60))}`]);
  });
  [1, 2].forEach(n => { const s = F.A.shuts.filter(x => x.n === n).pop(); if (s) rows.push([`${n}번 정지`, hm(F, s.i), '']); });
  // 열어 둔 비행이 여럿이면 — 비행마다 · 합(반영 차례를 보기 쉽게)
  const many = _mt.F.length > 1 ? (() => {
    const L = _mt.F.map(f => ({ f, r: mtHrOf(f), on: _mtHrE(f.tail).done.includes(f.id) })), sum = k => L.reduce((s, x) => s + x.r.min[k], 0);
    return `<div class="mt-card wide"><h3>열어 둔 비행 ${L.length}개</h3><div class="mt-scroll"><table class="mt-nw"><tr><th>비행</th><th class="n">OH</th><th class="n">FH</th><th class="n">Landing</th><th>누계</th></tr>
      ${L.map(x => `<tr><td>${x.f === F ? '▶ <b>' + escHtml(x.f.name) + '</b>' : escHtml(x.f.name)}</td><td class="n">${mtHm(x.r.min.oh)}</td><td class="n">${mtHm(x.r.min.fh)}</td><td class="n">${x.r.min.ldg}</td><td>${x.on ? '✓ 반영함' : '—'}</td></tr>`).join('')}
      <tr><th>합</th><th class="n">${mtHm(sum('oh'))}</th><th class="n">${mtHm(sum('fh'))}</th><th class="n">${sum('ldg')}</th><th></th></tr></table></div>
      <div class="mt-note">위에서 비행을 골라 차례대로(먼저 난 비행부터) 반영하세요.</div></div>`;
  })() : '';
  return `<div class="mt-grid">
    <div class="mt-card wide"><h3>⏱ 이번 비행 — ${escHtml(F.name)}</h3><div class="mh-big">
      ${tile('OH · 가동', mtHm(r.min.oh), '첫 시동 ~ 마지막 정지')}
      ${tile('FH · 비행', mtHm(r.min.fh), '이륙 ~ 착륙' + (r.legs.length > 1 ? ` · ${r.legs.length}구간` : ''))}
      ${tile('Landing', `${r.min.ldg}<small style="display:inline">회</small>`, '내려앉은 횟수')}
      ${tile('잔여시간', T.rem == null ? '—' : mtHm(T.rem), remSub, remCls)}</div>
      <div class="mt-note">HUMS 기록으로 셉니다(분은 반올림).${cut ? ' <span class="mt-cau">기록이 엔진이 도는 중에 시작 · 끝나 OH 가 실제보다 짧을 수 있습니다 — 기록부와 맞춰 보세요.</span>' : ''}</div></div>
    <div class="mt-card"><h3>이전 누계 · 다음 점검 — 기체 ${escHtml(F.tail || '?')}${on ? ' <span class="mt-ok" style="font-weight:400">(이 비행 반영함)</span>' : ''}</h3>
      <table class="mh-in">
        ${inp('oh', `이전 OH${on ? '(이 비행 포함)' : ''}`, E.oh == null ? '' : mtHm(E.oh), '0000+00', '시+분')}
        ${inp('fh', `이전 FH${on ? '(이 비행 포함)' : ''}`, E.fh == null ? '' : mtHm(E.fh), '0000+00', '시+분')}
        ${inp('ldg', `이전 Landing${on ? '(이 비행 포함)' : ''}`, E.ldg == null ? '' : E.ldg, '0', '회')}
        <tr><td>다음 점검</td><td><input data-mthr="what" value="${escHtml(E.what)}" placeholder="예: 100시간 점검" aria-label="점검 이름" autocomplete="off"></td><td class="mt-dim">이름</td></tr>
        ${inp('due', '점검 시기(누계)', E.due == null ? '' : mtHm(E.due), '0000+00', '이 누계가 되면')}
        <tr><td>기준</td><td><select data-mthr="basis" aria-label="잔여시간 기준"><option value="fh" ${E.basis === 'fh' ? 'selected' : ''}>FH(비행)</option><option value="oh" ${E.basis === 'oh' ? 'selected' : ''}>OH(가동)</option></select></td><td></td></tr>
      </table>
      <div class="mt-note">1234+05 · 1234:05 · 1234.5(시간) 모두 됩니다. 칸을 벗어나거나 Enter 를 누르면 셈합니다 · 기체마다 이 컴퓨터에 기억합니다.</div></div>
    <div class="mt-card"><h3>누계 — 이번 비행 포함</h3><div class="mt-kv">
      <span>총 OH</span><div class="mt-big">${mtHm(T.oh)}</div>
      <span>총 FH</span><div class="mt-big">${mtHm(T.fh)}</div>
      <span>총 Landing</span><div class="mt-big">${T.ldg == null ? '—' : T.ldg + '회'}</div>
      <span>잔여(${B})</span><div class="mt-big ${remCls === 'exc' ? 'mt-exc' : remCls === 'cau' ? 'mt-cau' : ''}">${T.rem == null ? '—' : mtHm(T.rem)}</div></div>
      <div class="mh-acts">${on
        ? '<button type="button" class="mt-btn" data-mt="hr:undo" title="이 비행을 누계에서 뺍니다">↩ 반영 취소</button><span class="mt-dim">다음 비행을 열면 지금 누계가 그 비행의 이전 값입니다.</span>'
        : '<button type="button" class="mt-btn mt-hot" data-mt="hr:apply" title="누계를 다음 비행의 이전 값으로 옮깁니다(이 비행을 한 번만 더함)">✓ 이 비행 반영</button><span class="mt-dim">누르면 위 누계가 다음 비행의 이전 값이 됩니다.</span>'}</div></div>
    <div class="mt-card"><h3>시각 · 엔진별 가동</h3><div class="mt-scroll"><table class="mt-nw">
      ${rows.map(([a, b, c]) => `<tr><td>${a}</td><td class="n">${b}</td><td class="mt-dim">${c}</td></tr>`).join('')}
      ${[0, 1].map(k => `<tr><td>${k + 1}번 엔진 가동</td><td class="n">${r.eng[k] ? mtHm(Math.round(r.eng[k].s / 60)) : '—'}</td><td class="mt-dim">시동 ~ 정지</td></tr>`).join('')}</table></div></div>
    ${many}
  </div>`;
}

// 칸을 바꾸면(change) — 이 비행의 기체 값에 적고 다시 셈
function mtHrSet(k, v) {
  const F = _mtF(); if (!F) return;
  const all = lsJson(MT_HR_KEY, {}), E = _mtHrE(F.tail, all);
  if (k === 'basis') E.basis = v === 'oh' ? 'oh' : 'fh';
  else if (k === 'what') E.what = String(v).trim().slice(0, 40);
  else if (k === 'ldg') {
    const s = String(v).trim(), n = s === '' ? null : +s;
    if (n !== null && !(Number.isInteger(n) && n >= 0)) { _mtSay('Landing 은 0 이상의 정수로 적습니다.', true); _mtBody(); return; }
    E.ldg = n;
  } else if (k === 'oh' || k === 'fh' || k === 'due') {
    const m = mtHmParse(v);
    if (Number.isNaN(m)) { _mtSay('시간은 1234+05 처럼 시+분으로 적습니다(1234:05 · 1234.5 시간도 됩니다).', true); _mtBody(); return; }
    E[k] = m;
  } else return;
  _mtHrPut(F.tail, E, all); _mtSay(''); _mtBody();
}
// ✓ 이 비행 반영 · ↩ 반영 취소 — 이전 누계에 이 비행을 더하거나 뺀다(적어 둔 칸만 · 같은 비행은 한 번만)
function mtHrApply(undo) {
  const F = _mtF(); if (!F) return false;
  const all = lsJson(MT_HR_KEY, {}), E = _mtHrE(F.tail, all), on = E.done.includes(F.id), r = mtHrOf(F), ks = ['oh', 'fh', 'ldg'];
  if (undo ? !on : on) return false;
  if (!undo && ks.every(k => E[k] == null)) { _mtSay('이전 누계(OH · FH · Landing)를 먼저 적으세요 — 처음이면 0 을 적습니다.', true); return false; }
  ks.forEach(k => { if (E[k] != null) E[k] = Math.max(0, E[k] + (undo ? -1 : 1) * r.min[k]); });
  E.done = undo ? E.done.filter(x => x !== F.id) : [...E.done, F.id].slice(-200);
  _mtHrPut(F.tail, E, all);
  _mtSay(undo ? `반영을 취소했습니다 — ${F.name}` : `누계에 반영했습니다 — OH ${mtHm(E.oh)} · FH ${mtHm(E.fh)} · Landing ${E.ldg ?? '—'}회(다음 비행의 이전 값)`);
  _mtBody();
  return true;
}
