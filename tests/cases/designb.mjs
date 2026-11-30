// 디자인 B(js/53-design-b.js · 00-ui.js uiToast) — ⑤ 야간 조명 한꺼번에 · NVG 호환 · ⑥ 경고 위계 · ⑨ 불러오는 중 · 오프라인 표
export const name = '디자인 B — 야간 · 경고 · 로딩';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    const wrap = () => document.querySelector('.ui-toast-wrap');
    document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    // ⑥ 빨강은 맨 위 · 셋이 넘으면 덜 급한 것부터 내린다 · 기호
    uiToast('알림 하나', 'ok'); uiToast('주의 둘', 'warn'); uiToast('경고 셋', 'err'); uiToast('알림 넷');
    await w(50);
    const live = [...wrap().children].filter(e => !e._gone);
    o.order = live.map(e => e.textContent).join('|');
    o.icon = ['err', 'warn'].map(k => { const e = live.find(x => x.classList.contains(k)); return e ? getComputedStyle(e, '::before').content : ''; }).join(' ');
    { const e = document.createElement('div'); e.className = 'ui-toast ok'; document.body.appendChild(e); o.icon += ' ' + getComputedStyle(e, '::before').content; e.remove(); }
    o.role = (live.find(x => x.classList.contains('err')) || {}).getAttribute ? live.find(x => x.classList.contains('err')).getAttribute('role') : '';
    uiToast('경고 다섯', 'err'); uiToast('경고 여섯', 'err'); uiToast('알림 일곱'); await w(50);
    o.keepErr = [...wrap().children].filter(e => !e._gone).map(e => e.className.includes('err') ? 'E' : '-').join('');
    document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    o.beepOff = uiAlertBeep();                                           // 소리를 켜지 않았으면 내지 않는다
    // ⑤ 야간 모드 — 콘솔 · 계통 화면까지 · NVG 면 녹색
    const n0 = nightMode; if (!nightMode) toggleNightMode();
    selectPanel('right', 'lcon', true); await w(300);
    o.lcon = getComputedStyle(document.getElementById('lcon-wrap')).filter;
    o.tabs = getComputedStyle(document.getElementById('page-tabs')).filter;
    env.nvg = true; dzLightSync(); o.nvg = document.body.classList.contains('nvg-light') && /sepia/.test(getComputedStyle(document.getElementById('pfd')).filter);
    env.nvg = false; dzLightSync(); o.nvgOff = !document.body.classList.contains('nvg-light');
    if (nightMode !== n0) toggleNightMode(); selectPanel('right', 'map', true);
    // ⑨ 불러오는 중 · 오프라인 표
    const host = document.getElementById('map3d') || document.body;
    _dzBadge(host, 'load', '🛰 지형 · 위성 지도 불러오는 중…', true);
    const b = host.querySelector('.dz-badge[data-id="load"]'); o.badge = !!b && /불러오는 중/.test(b.textContent) && getComputedStyle(b).pointerEvents === 'none';
    _dzBadge(host, 'load', '', false); o.badgeOff = !host.querySelector('.dz-badge[data-id="load"]');
    window.dispatchEvent(new Event('offline')); await w(50);
    o.offToast = [...document.querySelectorAll('.ui-toast')].some(e => /인터넷이 끊겼습니다/.test(e.textContent) && e.classList.contains('warn'));
    window.dispatchEvent(new Event('online')); await w(50);
    o.onToast = [...document.querySelectorAll('.ui-toast')].some(e => /다시 이어졌습니다/.test(e.textContent));
    return o;
  });
  t.ok(/^경고 셋\|/.test(r.order) && !/알림 하나/.test(r.order) && r.role === 'alert', `빨강 알림은 맨 위 · 넘치면 덜 급한 것부터 내린다(${r.order})`);
  t.ok(/⛔/.test(r.icon) && /⚠/.test(r.icon) && /✓/.test(r.icon), `단계마다 기호(${r.icon})`);
  t.ok(/EEE|EE-|E-E|-EE/.test(r.keepErr) && (r.keepErr.match(/E/g) || []).length >= 2, `빨강이 많으면 빨강을 남긴다(${r.keepErr})`);
  t.ok(r.beepOff === false, '소리를 켜지 않았으면 경고음은 없다');
  t.ok(/brightness/.test(r.lcon) && /brightness/.test(r.tabs), `야간 모드 — 콘솔(${r.lcon}) · 탭 줄까지 어둡게`);
  t.ok(r.nvg && r.nvgOff, '야간 모드 + NVG — 계기 화면이 녹색 NVG 호환 조명 · NVG 를 끄면 원래대로');
  t.ok(r.badge && r.badgeOff, "지도 칸 '불러오는 중' 표(누르기를 막지 않는다) · 다 받으면 사라진다");
  t.ok(r.offToast && r.onToast, '인터넷이 끊기면 황색 알림 · 다시 이어지면 녹색 알림');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
