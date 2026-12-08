// 디자인(js/52-design.js · 00-style.js 디자인 토큰) — ① 색 · 글꼴 토큰 · ② 창 위 탭 줄 · ③ 단추 상태
export const name = '디자인 — 토큰 · 탭 · 단추';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const o = {}, cs = getComputedStyle(document.documentElement);
    o.tok = ['--c-accent', '--c-ok', '--c-caution', '--c-warn', '--f-ui', '--r-md'].map(k => cs.getPropertyValue(k).trim());
    // 토큰으로 바꾼 자리의 색이 예전 값 그대로 — 고른 탭(초록 밑줄 계열)과 CDU 글자 등
    const css = document.getElementById('app-style').textContent;
    o.uses = (css.match(/var\(--c-/g) || []).length;
    o.noHexAccent = !/[:\s]#00e5ff\b/i.test(css.split(':root {')[2] || css.slice(css.indexOf('--ease')));
    // ② 탭 줄을 좁혀 밀리게 — 끝 흐림 · 휠로 밀기 · 고른 탭 보이기
    const row = document.getElementById('page-tabs'), keep = row.style.width;
    row.style.width = '150px'; row.style.maxWidth = '150px'; tabsFitRow(row); dzTabsSync();
    for (let i = 0; i < 40 && !row.classList.contains('sc-r'); i++) { await w(50); dzTabEdges(row); }
    o.scroll = row.classList.contains('tabs-scroll'); o.edgeR = row.classList.contains('sc-r');
    row.style.scrollBehavior = 'auto'; row.dispatchEvent(new WheelEvent('wheel', { deltaY: 400, bubbles: true, cancelable: true }));
    for (let i = 0; i < 40 && !(row.scrollLeft > 0); i++) await w(50);
    o.wheel = row.scrollLeft > 0; dzTabEdges(row); o.edgeL = row.classList.contains('sc-l');
    // 맨 끝 탭을 고르면 보이는 자리로
    row.scrollLeft = 0; const tabs = [...row.querySelectorAll('.page-tab[data-sel]')]; const last = tabs[tabs.length - 1];
    tabs.forEach(b => b.classList.remove('active')); last.classList.add('active'); await w(100);
    const lr = last.getBoundingClientRect(), rr = row.getBoundingClientRect(); o.activeVis = lr.right <= rr.right + 1 && lr.left >= rr.left - 1;
    row.style.width = keep; row.style.maxWidth = ''; row.style.scrollBehavior = ''; try { applyPanels(); tabsFit(); } catch (e) {}
    // 새 화면 탭에도 제 색
    o.tabCols = ['povhd', 'arc', 'm3d', 'atc'].map(k => { const b = document.createElement('button'); b.className = 'page-tab'; b.dataset.sel = k; row.appendChild(b); const c = getComputedStyle(b).color; b.remove(); return c; });
    // ③ 단추 — 눌림 · 자판 테 · 못 씀 · 경고 색
    const b = document.createElement('button'); b.className = 'sim-btn'; document.body.appendChild(b);
    o.trans = getComputedStyle(b).transitionProperty; b.disabled = true; o.dis = getComputedStyle(b).opacity; b.disabled = false;
    b.style.transition = 'none'; b.classList.add('is-warn'); o.warn = getComputedStyle(b).color; b.remove();   // (움직임을 끄고 잰다 — 바쁘면 바뀌는 중간 색을 잰다)
    o.rules = [':focus-visible', ':active'].map(k => css.includes('.sim-btn' + k));
    return o;
  });
  t.ok(r.tok.join('|') === "#00e5ff|#00ff88|#ffb000|#ff5252|'Helvetica Neue', Arial, sans-serif|6px", `디자인 토큰(${r.tok.join(' · ')})`);
  t.ok(r.uses > 100, `화면 꾸밈이 토큰을 쓴다(${r.uses}곳)`);
  t.ok(r.scroll && r.edgeR && r.wheel && r.edgeL, `밀리는 탭 줄 — 끝 흐림(오른쪽 → 휠로 밀면 왼쪽도) · 휠로 옆으로`);
  t.ok(r.activeVis, '고른 탭이 가려져 있으면 보이는 자리로 옮긴다');
  t.ok(r.tabCols.every(c => c === 'rgb(242, 242, 242)'), `창 위 탭 — 검은 바탕에 흰 글씨로 통일(${r.tabCols.join(' · ')})`);
  t.ok(/transform/.test(r.trans) && +r.dis < 0.6 && r.warn === 'rgb(255, 82, 82)' && r.rules.every(Boolean), `단추 — 움직임 · 못 씀 흐림(${r.dis}) · 경고 색 · 눌림 · 자판 테`);
  // 27 — !important 를 걷은 자리(선택자를 구체적으로)가 여전히 이긴다 — 앱과 같은 짜임을 만들어 잰다
  const I = await page.evaluate(() => {
    const mk = h => { const d = document.createElement('div'); d.innerHTML = h; document.body.appendChild(d); return d; };
    const cs = (root, q) => getComputedStyle(root.querySelector(q));
    const o = {};
    let d = mk('<div class="tm-coord-box"><div class="tm-c-foot"><button class="sim-btn on tm-send">x</button></div></div>');
    o.send = [cs(d, '.tm-send').backgroundColor, cs(d, '.tm-send').fontSize]; d.remove();
    d = mk('<div id="sar-panel"><div class="sar-row"><button class="ship-tab sar-h">x</button></div></div>');
    o.sar = [cs(d, '.sar-h').fontSize, cs(d, '.sar-h').paddingTop]; d.remove();
    d = mk('<div class="ov-plate"><div class="ov-br" style="width:40px"><span>x</span></div></div>');
    o.br = cs(d, '.ov-br').height; d.remove();
    d = mk('<div id="pm-wrap" class="crew-wrap"><div class="set-box"><div class="set-row"><span>a</span><div class="pm-cls">b</div></div><div class="set-row"><span>a</span><div class="as-list">c</div></div><button class="sim-btn on pm-big">x</button></div></div>');
    o.pm = [cs(d, '.pm-cls').alignItems, cs(d, '.as-list').alignItems, cs(d, '.pm-big').paddingLeft]; d.remove();
    d = mk('<div class="leaflet-container"><div class="leaflet-popup apt-wx-popup"><a class="leaflet-popup-close-button" href="#">×</a></div></div>');
    o.lf = [cs(d, 'a').color, cs(d, 'a').fontSize, cs(d, 'a').top]; d.remove();
    return o;
  });
  t.ok(I.send.join() === 'rgb(20, 83, 45),14px' && I.sar.join() === '12px,9px' && I.br === '8px' && I.pm.join() === 'stretch,stretch,18px' && I.lf[1] === '18px' && I.lf[2] === '4px' && I.lf[0] !== 'rgb(117, 117, 117)',
    `27 · !important 없이도 이긴다 — 좌표 전송 ${I.send.join(' ')} · 호이스트 ${I.sar.join(' ')} · 오버헤드 묶음 테 ${I.br} · 부조종사 ${I.pm.join(' ')} · 공항 기상 닫기 ${I.lf.join(' ')}`);
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
