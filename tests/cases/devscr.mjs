// 📱 기기 분리(js/71-devscr.js · remote.html · js/remote-view.js · 통로 js/00-link.js)
//   PC(앱)와 휴대 기기 화면(remote.html)을 같은 문맥의 두 탭으로 열어 BroadcastChannel 로 잇는다(인터넷 중계는 끈다)
import { netGuard } from '../lib/env.mjs';

export const name = '기기 분리';

const NO_RELAY = () => { window._rtcLinkFactory = () => ({ ready: false, pub() {}, close() {} }); };

export async function run(page, t) {
  // ── 통로 — 암호 · 압축 · 가운데 조각 ──
  const lk = await page.evaluate(async () => {
    const key = rtcNewKey(), big = { t: 'f', html: '<div class="a">'.repeat(400) + '가나다' };
    const s = await rtcPack(key, big, true), back = await rtcUnpack(key, s);
    let wrong = false; try { await rtcUnpack(rtcNewKey(), s); } catch (e) { wrong = true; }
    const a = '<b>12:00:01</b><i>x</i>', b = '<b>12:00:02</b><i>x</i>', d = rdDiff(a, b);
    return { same: back.html === big.html, small: s.length < JSON.stringify(big).length / 4, wrong, d: d.d, re: a.slice(0, d.a) + d.d + a.slice(a.length - d.b) === b };
  });
  t.ok(lk.same && lk.small && lk.wrong, '통로 — 열쇠로 싸고 푼다(gzip 으로 작게) · 다른 열쇠로는 못 푼다');
  t.ok(lk.re && lk.d.length <= 2, `화면이 조금 바뀌면 바뀐 가운데만 보낸다('${lk.d}')`);

  // ── PC — 칵핏 패널 단추 · 창 · QR ──
  await page.evaluate(NO_RELAY);
  const pc = await page.evaluate(async () => {
    const btn = document.querySelector('#panel-grp-body #rd-btn');
    rdPanel();
    for (let i = 0; i < 40 && !document.querySelector('#rd-wrap .rd-qr svg'); i++) await new Promise(r => setTimeout(r, 100));
    const w = document.getElementById('rd-wrap');
    return { btn: !!btn && btn.dataset.act === 'rdPanel', open: getComputedStyle(w).display === 'flex', qr: !!w.querySelector('.rd-qr svg'), url: rdUrl(), sess: !!localStorage.getItem('rdSess') };
  });
  t.ok(pc.btn, "칵핏 모드 🪟 패널에 '📱 기기 분리' 단추");
  t.ok(pc.open && pc.qr && pc.sess, '누르면 QR 창이 열리고 방(열쇠)을 만든다 — PC 를 다시 열어도 같은 방');
  t.ok(/\/remote\.html#r=\w+&k=[\w-]{20,}&s=cdu$/.test(pc.url), 'QR 주소 — remote.html # 뒤에 방 · 열쇠(서버로 가지 않는다)');

  // ── 휴대 기기 — 같은 문맥의 둘째 탭(BroadcastChannel) ──
  const vw = await page.context().newPage();
  await vw.setViewportSize({ width: 390, height: 844 });
  await netGuard(vw);
  await vw.addInitScript(NO_RELAY);
  const verr = []; vw.on('pageerror', e => verr.push(e.message));
  await vw.goto(pc.url);
  await vw.waitForFunction(() => document.getElementById('cdu-scaler').innerHTML.length > 2000 && document.getElementById('rv-cover').hidden, null, { timeout: 15000 }).catch(() => {});
  const v1 = await vw.evaluate(() => {
    const r = document.getElementById('cdu-scaler').getBoundingClientRect();
    return { len: document.getElementById('cdu-scaler').innerHTML.length, title: (document.getElementById('modeTitle') || {}).textContent || '', msg: document.getElementById('rv-msg').textContent, w: Math.round(r.width), h: Math.round(r.height) };
  });
  t.ok(v1.len > 2000 && /home/i.test(v1.title), `기기에 CDU 가 보인다(${v1.title} · ${Math.round(v1.len / 1024)}KB)`);
  t.ok(Math.abs(v1.w - 390) <= 2 && Math.abs(v1.h - Math.round(567 * 390 / 354)) <= 3, `기기 화면에 맞춰 키운다(${v1.w}×${v1.h})`);
  t.ok(/CDU · 같은 PC/.test(v1.msg), `알림 줄 — '${v1.msg}'`);
  const h1 = await page.evaluate(() => ({ n: rd.viewers.size, mq: rd.bus.sent.mq, list: document.querySelector('#rd-wrap .rd-list').textContent }));
  t.ok(h1.n === 1 && /같은 PC/.test(h1.list), `PC 창에 붙은 기기가 보인다(${h1.list.slice(0, 40)})`);
  t.eq(h1.mq, 0, '같은 PC 창이면 인터넷 중계로는 보내지 않는다');

  // ── 기기에서 누르기 → PC 의 CDU ──
  const at = sel => vw.evaluate(q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; }, sel);
  const ic = await vw.evaluate(() => { const b = [...document.querySelectorAll('#cdu-scaler [data-act=switchMode]')].find(e => /INTERCOM/.test(e.dataset.arg || '')); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await vw.mouse.click(ic[0], ic[1]);
  await page.waitForFunction(() => currentMode === 'INTERCOM', null, { timeout: 5000 }).catch(() => {});
  await vw.waitForFunction(() => /intercom/i.test((document.getElementById('modeTitle') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  const m1 = await page.evaluate(() => currentMode), vt = await vw.evaluate(() => document.getElementById('modeTitle').textContent);
  t.ok(m1 === 'INTERCOM' && /intercom/i.test(vt), `기기에서 누른 단추가 PC 의 CDU 에 듣고 화면이 돌아온다(${m1} · ${vt})`);

  // 슬라이더(인터콤 음량) — 끌기가 PC 의 슬라이더로 간다
  const sl = await vw.evaluate(() => { const s = document.querySelector('#cdu-scaler .wedge-slider'); if (!s) return null; const r = s.getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width, txt: (s.querySelector('.wedge-text') || {}).textContent || '' }; });
  if (sl) {
    await vw.mouse.move(sl.x + sl.w * 0.15, sl.y); await vw.mouse.down();
    for (let i = 2; i <= 9; i++) await vw.mouse.move(sl.x + sl.w * i / 10, sl.y);
    await vw.mouse.up();
    await vw.waitForFunction(() => { const e = document.querySelector('#cdu-scaler .wedge-slider .wedge-text'); return e && parseInt(e.textContent, 10) >= 80; }, null, { timeout: 5000 }).catch(() => {});
  }
  const sv = await vw.evaluate(() => { const e = document.querySelector('#cdu-scaler .wedge-slider .wedge-text'); return e ? e.textContent : ''; });
  t.ok(sl && parseInt(sv, 10) >= 80, `슬라이더 끌기 — 기기에서 끈 만큼 PC 가 바꾸고 돌아온다(${sl && sl.txt} → ${sv})`);

  // ── PC 에서 CDU 를 닫아도 — 보관 자리(화면 밖 · 배율 1)에 펼쳐 둔다 ──
  const park = await page.evaluate(async () => {
    const w = document.getElementById('cdu-wrap'), side = (w.parentElement.id || '').replace('-panel', '');
    if (['left', 'mid', 'right', 'bot'].includes(side)) selectPanel(side, side === 'left' ? 'pfd' : 'sysp');
    switchMode('HOME');
    for (let i = 0; i < 20 && document.getElementById('cdu-scaler').style.transform !== 'translate(0px, 0px) scale(1)'; i++) await new Promise(r => requestAnimationFrame(r));
    const r = document.getElementById('cdu-scaler').getBoundingClientRect();
    return { side, par: w.parentElement.id, hid: w.classList.contains('page-hidden'), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x) };
  });
  t.ok(park.par === 'rd-park' && !park.hid && park.w === 354 && park.h === 567 && park.x < -5000, `PC 창에서 CDU 를 빼면 보관 자리로(${park.side} → ${park.par} · ${park.w}×${park.h})`);

  // 노브 끌기(오른쪽 바깥 고리) — PC 의 노브가 돈다
  await vw.waitForFunction(() => /home/i.test((document.getElementById('modeTitle') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => { window.__rdKo = []; const f = cduKnobOp; window.cduKnobOp = (...a) => { __rdKo.push(a.slice(0, 2).join(':')); return f(...a); }; });
  const kb = await at('#cdu-scaler .cdu-knob[data-k=R]');
  await vw.mouse.move(kb[0] + kb[2] * 0.42, kb[1]); await vw.mouse.down();
  for (let i = 1; i <= 8; i++) await vw.mouse.move(kb[0] + kb[2] * 0.42, kb[1] - i * 10);
  await vw.mouse.up();
  await page.waitForFunction(() => __rdKo.filter(x => x === 'R:rot').length >= 3, null, { timeout: 5000 }).catch(() => {});
  const ko = await page.evaluate(() => __rdKo.join(' '));
  t.ok((ko.match(/R:rot/g) || []).length >= 3, `노브 끌기 — 보관 자리의 CDU 노브가 돈다(${ko.slice(0, 60)})`);

  // ── 👁 보기만 — 기기 누름을 받지 않는다 ──
  await page.evaluate(() => document.querySelector('#rd-wrap [data-rd=ctl]').click());
  await vw.waitForFunction(() => /보기만/.test(document.getElementById('rv-msg').textContent), null, { timeout: 5000 }).catch(() => {});
  const vo = await vw.evaluate(() => document.getElementById('rv-msg').textContent);
  const ic2 = await vw.evaluate(() => { const b = [...document.querySelectorAll('#cdu-scaler [data-act=switchMode]')].find(e => /SETTINGS/.test(e.dataset.arg || '')); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await vw.mouse.click(ic2[0], ic2[1]);
  await page.evaluate(() => new Promise(r => setTimeout(r, 400)));
  const m2 = await page.evaluate(() => currentMode);
  await page.evaluate(() => document.querySelector('#rd-wrap [data-rd=ctl]').click());
  t.ok(/보기만/.test(vo) && m2 === 'HOME', `👁 보기만 — 기기 알림 줄에 보이고 누름은 PC 에 가지 않는다(${m2})`);

  // ── 기기를 닫으면 PC 가 거두고 보관 자리를 푼다 · ⏹ 끝내기 ──
  await vw.close({ runBeforeUnload: true });   // 진짜 탭 닫기처럼(pagehide 가 돈다)
  await page.waitForFunction(() => rd.viewers.size === 0 && !rd.parked, null, { timeout: 5000 }).catch(() => {});
  const gone = await page.evaluate(() => { const w = document.getElementById('cdu-wrap'); return { n: rd.viewers.size, parked: rd.parked, shown: w.parentElement.id === 'rd-park' && !w.classList.contains('page-hidden') }; });
  t.ok(gone.n === 0 && !gone.parked && !gone.shown, '기기를 닫으면 곧바로 거두고 보관 자리를 푼다(CDU 는 예전처럼 숨는다)');
  const end = await page.evaluate(() => { document.querySelector('#rd-wrap [data-rd=stop]').click(); return { bus: !!rd.bus, sess: localStorage.getItem('rdSess'), open: getComputedStyle(document.getElementById('rd-wrap')).display }; });
  t.ok(!end.bus && end.sess === null && end.open === 'none', '⏹ 끝내기 — 방을 닫고 저장한 열쇠를 지운다');
  t.eq(verr.length, 0, `기기 화면에 오류 없음${verr.length ? ' — ' + verr[0] : ''}`);
}
