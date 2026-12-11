// 시작 화면 기종 카드(시안 10) — 비밀번호 칸 아래에 지원 기종을 옆모습 그림 카드로 늘어놓는다(js/00-gate.js · 그림 js/00-gate-art.js).
//   카드는 화면 고르기의 기종 단추(#gate-ac)에서 만든다 — 개수 · 이름은 그 단추에서 센다(숫자로 못 박지 않는다).
//   미리 누른 카드는 비밀번호 뒤 화면 고르기에서도 골라져 있다. 잠금이 풀린 새 탭이 아니라 처음 여는 탭(잠김)으로 본다.
export const name = '시작 화면 기종 카드';

const ready = p => p.waitForFunction(() => typeof window.gateLocked === 'boolean' && document.querySelectorAll('.gate-card').length > 0,
  null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 10000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
// 카드 · 줄 모양(보이는 상자 기준)
const look = p => p.evaluate(() => {
  const R = e => e.getBoundingClientRect();
  const cards = [...document.querySelectorAll('#gate-fleet .gate-card')], pw = document.getElementById('gate-pw'), ok = document.getElementById('gate-ok');
  const tops = [...new Set(cards.map(c => Math.round(R(c).top)))];
  const cols = cards.filter(c => Math.round(R(c).top) === tops[0]).length;
  return { n: cards.length, tops: tops.length, cols, sameRow: Math.abs(R(pw).top - R(ok).top) < 2 && R(ok).left > R(pw).right - 1,
    hScroll: document.documentElement.scrollWidth > innerWidth + 1 || document.getElementById('gate-overlay').scrollWidth > innerWidth + 1,
    inView: cards.every(c => R(c).left >= 0 && R(c).right <= innerWidth + 1), svgH: cards.map(c => Math.round(R(c.querySelector('svg')).height)) };
});

export async function run(page, t) {
  const url = page.url();
  const tb = await page.context().browser().newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; tb.on('pageerror', e => errs.push(e.message));
  try {
    await tb.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(tb);

    // ── 1 카드 — #gate-ac 단추마다 하나 · 그림 · 이름 · 지금 기종에 '선택' ──
    const a = await tb.evaluate(() => {
      const src = [...document.querySelectorAll('#gate-ac .gate-ac-btn')], cards = [...document.querySelectorAll('#gate-fleet .gate-card')];
      const on = cards.filter(c => c.classList.contains('on'));
      const tag = on[0] && on[0].querySelector('.gate-card-tag');
      return { locked: window.gateLocked === true, src: src.length, n: cards.length,
        head: (document.querySelector('#gate-fleet .gate-fleet-head b') || {}).textContent || '',
        keys: cards.map(c => c.dataset.ac).join() === src.map(b => b.dataset.ac).join(),
        names: cards.every((c, i) => c.querySelector('b').textContent === src[i].querySelector('b').textContent.trim()),
        art: cards.every(c => { const s = c.querySelector('svg'); return !!s && s.childElementCount > 0 && s.getAttribute('fill') === 'currentColor'; }),
        btn: cards.every(c => c.tagName === 'BUTTON' && c.type === 'button'),
        on: on.map(c => c.dataset.ac), ac: AC_TYPE === 'kuhm' ? 'aw189' : AC_TYPE, pressed: on[0] && on[0].getAttribute('aria-pressed'),
        offPressed: cards.filter(c => !c.classList.contains('on')).every(c => c.getAttribute('aria-pressed') === 'false'),
        tag: !!tag && getComputedStyle(tag).display !== 'none' && /선택/.test(tag.textContent),
        acOn: (document.querySelector('#gate-ac .gate-ac-btn.on') || {}).dataset?.ac,
        cyan: on[0] && getComputedStyle(on[0].querySelector('svg')).color };
    });
    t.ok(a.locked && a.n === a.src && a.n > 0 && a.head === '지원 기종 ' + a.src && a.keys && a.names && a.btn,
      `기종 단추마다 카드 하나 · 머리 '${a.head}' · 이름이 같다 (${a.n}/${a.src} · ${a.keys} · ${a.names})`);
    t.ok(a.art, '카드마다 옆모습 그림(SVG · currentColor)');
    t.ok(a.on.length === 1 && a.on[0] === a.ac && a.pressed === 'true' && a.offPressed && a.tag && a.acOn === a.ac,
      `지금 기종(${a.ac}) 카드 하나만 '선택' · aria-pressed · 화면 고르기 단추도 같이 켜짐 (${a.on} · ${a.acOn} · 그림 색 ${a.cyan})`);

    // ── 2 넓은 화면 — 칸 · 확인 한 줄 · 카드 한 줄 · 가로 넘침 없음 ──
    const w = await look(tb);
    t.ok(w.sameRow && w.tops === 1 && !w.hScroll && w.inView && w.svgH.every(h => h > 20),
      `1280 — 비밀번호 칸과 확인이 한 줄 · 카드 ${w.n}장이 한 줄 · 넘침 없음 ${JSON.stringify(w)}`);

    // ── 3 고르기 — 누르면 '선택' 이 옮겨 가고 화면 고르기 단추도 따라간다 · 카드에서 다른 글쇠는 비밀번호 칸으로 ──
    const other = await tb.evaluate(() => [...document.querySelectorAll('.gate-card')].map(c => c.dataset.ac).filter(k => k !== (AC_TYPE === 'kuhm' ? 'aw189' : AC_TYPE)));
    const k1 = other[other.length - 1], k2 = other[0];
    await tb.click(`.gate-card[data-ac="${k1}"]`);
    const c1 = await tb.evaluate(k => ({ on: [...document.querySelectorAll('.gate-card.on')].map(c => c.dataset.ac).join(), ac: [...document.querySelectorAll('#gate-ac .gate-ac-btn.on')].map(b => b.dataset.ac).join(),
      pressed: document.querySelector(`.gate-card[data-ac="${k}"]`).getAttribute('aria-pressed') }), k1);
    t.ok(c1.on === k1 && c1.ac === k1 && c1.pressed === 'true', `누른 카드(${k1})로 '선택' 이 옮겨 가고 화면 고르기 기종도 같다 ${JSON.stringify(c1)}`);
    await tb.evaluate(() => { window.__gcKey = 0; document.addEventListener('keydown', () => { window.__gcKey++; }); });
    await tb.focus(`.gate-card[data-ac="${k2}"]`);
    await tb.keyboard.press('Enter');
    const c2 = await tb.evaluate(() => ({ on: [...document.querySelectorAll('.gate-card.on')].map(c => c.dataset.ac).join(), hit: window.__gcKey }));
    await tb.keyboard.press('a');
    const c3 = await tb.evaluate(() => ({ act: document.activeElement && document.activeElement.id, hit: window.__gcKey, locked: window.gateLocked === true }));
    t.ok(c2.on === k2 && c2.hit === 0 && c3.act === 'gate-pw' && c3.hit === 0 && c3.locked,
      `카드에서 Enter 로 고른다(${c2.on}) · 다른 글쇠는 비밀번호 칸으로 · 뒤의 앱에는 닿지 않는다 ${JSON.stringify({ c2, c3 })}`);

    // ── 4 비밀번호 뒤 화면 고르기 — 카드는 숨고 미리 고른 기종이 켜져 있다(검사는 lockCheck 를 '맞음' 으로 바꿔 끼운다) ──
    await tb.evaluate(() => { window.lockCheck = () => true; });
    await tb.fill('#gate-pw', 'x'); await tb.click('#gate-ok');
    t.ok(await until(tb, () => document.getElementById('gate-box').classList.contains('choose')), '확인을 누르면 화면 고르기로');
    const ch = await tb.evaluate(() => ({ fleet: getComputedStyle(document.getElementById('gate-fleet')).display, on: [...document.querySelectorAll('#gate-ac .gate-ac-btn.on')].map(b => b.dataset.ac).join(),
      locked: window.gateLocked === true, box: Math.round(document.getElementById('gate-box').getBoundingClientRect().width) }));
    t.ok(ch.fleet === 'none' && ch.on === k2 && ch.locked && ch.box <= 640, `화면 고르기 — 카드는 숨고 미리 고른 기종(${k2})이 켜져 있다 ${JSON.stringify(ch)}`);

    // ── 5 휴대폰 — 가로 넘침 없이 여러 칸 ──
    const ph = await page.context().browser().newPage({ viewport: { width: 390, height: 844 } });
    try {
      await ph.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(ph);
      const m = await look(ph);
      t.ok(m.sameRow && !m.hScroll && m.inView && m.cols >= 2 && m.svgH.every(h => h > 14), `390 폭 — 칸 · 확인 한 줄 · 카드 ${m.cols}칸씩 · 넘침 없음 ${JSON.stringify(m)}`);
    } finally { await ph.close(); }
    t.ok(errs.length === 0, `오류 없음 ${errs.slice(0, 3).join(' | ')}`);
  } finally { await tb.close(); }
}
