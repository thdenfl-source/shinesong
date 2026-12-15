// 📱 기기 분리(js/71-devscr.js · remote.html · js/remote-view.js · 통로 js/00-link.js)
//   PC(앱)와 휴대 기기 화면(remote.html)을 같은 문맥의 두 탭으로 열어 BroadcastChannel 로 잇는다(인터넷 중계는 끈다)
//   CDU 묶음(CDU ↔ Flight Plan · PROC) · FCP · PFD(캔버스 그림) · 대화창 · ▤ 화면 목록(지금 기종의 창만) · 기종 바꿈
//   세 묶음으로 나눴다(한 묶음이 CI 에서 3분 넘게 걸렸다) — 1 통로 · CDU 묶음 · 차트 · 2 Cockpit Mode · 분할 화면 · 3 보기만 · FCP · PFD · 기종 바꿈
//   묶음마다 새 페이지 — 방을 열고(devRoom) 휴대 기기 탭을 여는 것(devTab)부터 한다
import { netGuard, reopenApp, ticks } from '../lib/env.mjs';

export const name = '기기 분리';

const NO_RELAY = () => { window._rtcLinkFactory = () => ({ ready: false, pub() {}, close() {} }); };
// 가짜 인터넷 중계 — 같은 문맥의 탭끼리 BroadcastChannel('fake-mq')로 · 같은 PC 길(ss-rd-*)과 직접 통로는 막는다(중계로만 간다)
//   window.__fr — lat(지연 ms) · jit(더하는 무작위 지연 — 순서가 바뀐다) · loss(잃는 몫) · down(이 탭의 망이 끊김) · hold(받기만 멈춤)
//   __frKill() — 이 탭의 줄이 닫혔다는 알림 없이 멎는다(잠들었다 깬 기기) · 줄의 kick() 이 되살린다(kicks 로 센다)
const FAKE_RELAY = () => {
  const NBC = window.BroadcastChannel;
  window.BroadcastChannel = function (name) { return /^ss-rd-/.test(name) ? { postMessage() {}, close() {} } : new NBC(name); };
  window.RTCPeerConnection = undefined;
  const F = window.__fr = { lat: 0, jit: 0, loss: 0, down: false, hold: false, sent: 0, lost: 0, kicks: 0, links: [] };
  window.__frKill = () => F.links.forEach(L => { L.dead = true; });
  window._rtcLinkFactory = (rx, tx, onText) => {
    const ch = new NBC('fake-mq');
    const L = { ready: true, dead: false,
      pub(t) { F.sent++; if (F.down || L.dead) return; if (Math.random() < F.loss) { F.lost++; return; } setTimeout(() => ch.postMessage({ topic: tx, t }), F.lat + Math.random() * F.jit); },
      close() { ch.close(); }, kick() { F.kicks++; L.dead = false; } };
    ch.onmessage = e => { if (F.down || F.hold || L.dead || !e.data || e.data.topic !== rx) return; onText(e.data.t); };
    F.links.push(L);
    return L;
  };
};
// 인터넷 없는 현장 — 중계에 닿지 않고(ready 아님) 같은 PC 길(ss-rd-*)도 막는다 · 직접 통로(WebRTC)는 둔다(같은 Wi-Fi)
const OFFLINE = () => {
  const NBC = window.BroadcastChannel;
  window.BroadcastChannel = function (name) { return /^ss-rd-/.test(name) ? { postMessage() {}, close() {} } : new NBC(name); };
  window._rtcLinkFactory = () => ({ ready: false, pub() {}, close() {}, kick() {} });
};
const BACK = '[data-rv-root] [data-act=fpBackToCdu], [data-rv-root] [data-act=fpGoCduHome]';

// 방 열기 — 칵핏 패널의 📱 단추와 같은 rdPanel(QR 창) · 이 문맥의 탭 모두(다시 연 PC 도) 인터넷 중계 없이
async function devRoom(page, relay = NO_RELAY) {
  await page.context().addInitScript(relay);
  await page.evaluate(relay);
  return page.evaluate(async () => {
    const btn = document.querySelector('#panel-grp-body #rd-btn');
    rdPanel();
    for (let i = 0; i < 40 && !document.querySelector('#rd-wrap .rd-qr svg'); i++) await new Promise(r => setTimeout(r, 100));
    const w = document.getElementById('rd-wrap');
    return { btn: !!btn && btn.dataset.act === 'rdPanel', open: getComputedStyle(w).display === 'flex', qr: !!w.querySelector('.rd-qr svg'), url: rdUrl(), sess: !!localStorage.getItem('rdSess'),
      L: rdScreens().map(x => x[0]), chips: [...w.querySelectorAll('.rd-chip')].map(b => b.dataset.s), on: (w.querySelector('.rd-chip.on') || {}).dataset };
  });
}

// 휴대 기기 — 같은 문맥의 둘째 탭(BroadcastChannel) · 누르기 도우미
async function devTab(page, url, opt = {}) {
  const vw = await page.context().newPage();
  await vw.setViewportSize({ width: 390, height: 844 });
  await netGuard(vw);
  const verr = []; vw.on('pageerror', e => verr.push(e.message));
  await vw.goto(url);
  if (!opt.noWait) await vw.waitForFunction(() => document.getElementById('cdu-scaler') && document.getElementById('cdu-scaler').innerHTML.length > 2000 && document.getElementById('rv-cover').hidden, null, { timeout: 15000 }).catch(() => {});
  const at = sel => vw.evaluate(q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; }, sel);
  // 기기가 PC 의 지금 모습을 다 받은 뒤에 누른다 — 바쁘면(CI · 3D 조종석) 기기가 한 장 늦어, 누른 자리가 PC 에서는 다른 요소였다
  //   (앱은 그런 누름을 엉뚱한 단추로 보내지 않고 버린다 — _rdTarget) · 기기가 보는 화면의 PC 쪽 그림이 멈추고 기기가 그 번호까지 받을 때까지
  const devSync = async () => {
    for (let i = 0; i < 10; i++) {
      const s = await vw.evaluate(() => rv.s);
      const n = await page.waitForFunction(k => { const st = rd.S.get(k); return st && st.root && !st.dirty && _rdHtml(st.root) === st.html ? st.n : 0; }, s, { timeout: 3000 }).then(h => h.jsonValue()).catch(() => 0);
      if (n && await vw.waitForFunction(k => rv.n >= k && document.getElementById('rv-cover').hidden, n, { timeout: 3000 }).then(() => true).catch(() => false)) return true;
    }
    return false;
  };
  const tap = async sel => { await devSync(); const p = await at(sel); if (p) await vw.mouse.click(p[0], p[1]); return !!p; };
  const devRoot = () => vw.evaluate(() => { const r = document.querySelector('[data-rv-root]'); return { id: r && r.id, pg: rv.pg }; });
  const pcGrp = () => page.evaluate(() => ({ cdu: _rdShown(document.getElementById('cdu-wrap')), fp: _rdShown(document.getElementById('fp-wrap')), pg: rd.S.get('cdu').pg, fpMode, sel: [leftSel, midSel, rightSel].join() }));
  const waitDev = id => vw.waitForFunction(i => { const r = document.querySelector('[data-rv-root]'); return r && r.id === i && document.getElementById('rv-cover').hidden; }, id, { timeout: 15000 }).catch(() => {});
  const homeDev = () => vw.waitForFunction(() => /home/i.test((document.getElementById('modeTitle') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  return { vw, verr, at, devSync, tap, devRoot, pcGrp, waitDev, homeDev };
}

// CDU 가 놓인 PC 창(없으면 가운데에 띄운다) · 빼기(보관 자리로)
const cduSideOf = page => page.evaluate(() => {
  switchMode('HOME');
  const sides = { left: leftSel, mid: midSel, right: rightSel };
  let side = Object.keys(sides).find(k => sides[k] === 'cdu');
  if (!side) { side = 'mid'; selectPanel('mid', 'cdu'); }
  return side;
});
const cduOff = (page, side) => page.evaluate(side => { selectPanel(side, side === 'left' ? 'pfd' : 'sysp'); switchMode('HOME'); }, side);

// PC 의 노브 조작을 적어 둔다(__rdKo — 'R:rot' 꼴)
const knobSpy = page => page.evaluate(() => { window.__rdKo = []; if (cduKnobOp.__spy) return; const f = cduKnobOp; window.cduKnobOp = (...a) => { __rdKo.push(a.slice(0, 2).join(':')); return f(...a); }; cduKnobOp.__spy = 1; });

// 차트(PDF) — 시험용 한 장을 넣어 두고, 열어서 기기에 오는지 · 기기에서 닫는지
async function chartPut(page) {
  await page.evaluate(async () => {
    const ops = 'BT /F1 24 Tf 100 700 Td (TEST CHART) Tj ET\n';
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [4 0 R] /Count 1 >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 5 0 R /Resources << /Font << /F1 3 0 R >> >> >>', `<< /Length ${ops.length} >>\nstream\n${ops}endstream`];
    let out = '%PDF-1.4\n'; const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const x = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
    const u = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) u[i] = out.charCodeAt(i);
    await idbPut('ZZZZ|T-1', new Blob([u], { type: 'application/pdf' }));
    switchMode('HOME');
  });
}

// 기기 화면이 PC 를 따라오지 못했을 때 — PC 판 · 장 · 싸는 줄 · 기기가 받은 장(어느 단계에서 멈췄나)
async function devWhy(page, vw) {
  const p = await page.evaluate(() => { const st = rd.S.get('cdu'); return st ? `PC 판 ${st.pg} · 장 ${st.n} · 뿌리 ${st.root ? st.root.id : '없음'} · dirty ${st.dirty} · needFull ${st.needFull} · need ${st.needN || 0} · 기기 ${rd.viewers.size} · 박자 오류 ${(frameStats().list.find(x => x.name === 'rdscr') || {}).err} · 줄 ${rd.bus.q} · 버림 ${rd.bus.drop || 0} · 보냄 ${JSON.stringify(rd.bus.sent)}` : 'PC cdu 없음'; }).catch(e => 'PC ' + e.message);
  const q = await vw.evaluate(() => `기기 판 ${rv.pg} · 장 ${rv.n} · 덮개 ${document.getElementById('rv-cover').hidden ? '없음' : '있음'} · 끊김 ${rv.lost} · 끝 ${rv.ended} · 그릇 ${rv.g && rv.g.pg}/${rv.g && rv.g.id} · 받음 ${JSON.stringify(rv.bus.got)} · 받은 장 ${rv.fl.join(' ')}`).catch(e => '기기 ' + e.message);
  return ` · ${p} · ${q}`;
}
async function chartRound(page, { vw, tap, devRoot, waitDev }) {
  await page.evaluate(() => openChart('ZZZZ', 'T-1', ''));
  await waitDev('pdfViewerOverlay');
  const d = await devRoot();
  const whyOpen = d.id === 'pdfViewerOverlay' ? '' : ' · 열기' + await devWhy(page, vw);
  const pc0 = await page.evaluate(() => { const o = document.getElementById('pdfViewerOverlay'); return { w: o ? o.offsetWidth : 0, h: o ? o.offsetHeight : 0, park: !!(o && o.closest('#rd-park')) }; });
  const cov = await vw.evaluate(() => {
    const b = document.querySelector('[data-rv-root] [data-act=closePdfViewer]'); if (!b) return 'none';
    const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (!b.contains(e)) return (e && (e.id || String(e.className))) || '?';
    const q = document.getElementById('rv-bar').getBoundingClientRect();   // 막대는 단추만 누름을 받아 elementFromPoint 로는 겹침이 안 보인다 — 자리로 잰다
    return r.right <= q.left || r.left >= q.right || r.bottom <= q.top || r.top >= q.bottom ? '' : 'rv-bar 자리';
  });
  await tap('[data-rv-root] [data-act=closePdfViewer]');
  // 닫기는 두 단계 — PC 가 차트를 닫고(누름이 PC 에 닿아) · 기기가 PC 의 CDU 장을 받는다. 단계마다 따로 기다리고(바쁜 CI 에서
  //   한 15초에 둘을 몰아 기다리다 모자랐다 — 2026-12-07 느린 환경) 실패하면 어느 단계에서 멈췄는지 값을 남긴다
  const tc = Date.now();
  const pcMs = await page.waitForFunction(() => !document.getElementById('pdfViewerOverlay'), null, { timeout: 20000 }).then(() => Date.now() - tc).catch(() => -1);
  await waitDev('cdu-scaler');
  const back = (await devRoot()).id;
  const why = whyOpen + (back !== 'cdu-scaler' ? ' · 닫기' + await devWhy(page, vw) : '');
  return { id: d.id, pg: d.pg, ...pc0, cov, closed: pcMs >= 0, pcMs, back, why };
}

// ── 1 — 통로 · 비밀번호 · PC 패널 · 기기에서 누르기 · CDU 묶음 · 차트 ──
async function part1(page, t) {
  const pc = await devRoom(page);

  // ── 통로 — 암호 · 압축 · 가운데 조각 · 직접 통로의 큰 글 나누기 ──
  const lk = await page.evaluate(async () => {
    const key = rtcNewKey(), big = { t: 'f', html: '<div class="a">'.repeat(400) + '가나다' };
    const s = await rtcPack(key, big, true), back = await rtcUnpack(key, s);
    let wrong = false; try { await rtcUnpack(rtcNewKey(), s); } catch (e) { wrong = true; }
    const a = '<b>12:00:01</b><i>x</i>', b = '<b>12:00:02</b><i>x</i>', d = rdDiff(a, b);
    // 직접 통로(가짜 한 쌍) — 6만 자보다 큰 글은 조각으로 가고 받는 쪽이 다시 잇는다
    const mk = () => { const x = new EventTarget(); x.readyState = 'open'; x.bufferedAmount = 0; return x; };
    const da = mk(), db = mk(), parts = [];
    da.send = q => { parts.push(q.length); setTimeout(() => db.dispatchEvent(new MessageEvent('message', { data: q }))); };
    db.send = q => setTimeout(() => da.dispatchEvent(new MessageEvent('message', { data: q })));
    const room = 'rt' + rdId(), k2 = rtcNewKey(), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    let txt = ''; for (let j = 0; j < 3; j++) for (const c of crypto.getRandomValues(new Uint8Array(50000))) txt += A[c & 63];
    let got = null;
    const H = rdBus(room, k2, 'h', () => {}), V = rdBus(room, k2, 'v', m => { got = m; });
    H.dcAdd(da); V.dcAdd(db);
    await H.send({ t: 'x', txt }, { bc: false, mq: false });
    for (let i = 0; i < 50 && !got; i++) await new Promise(r => setTimeout(r, 50));
    H.close(); V.close();
    return { same: back.html === big.html, small: s.length < JSON.stringify(big).length / 4, wrong, d: d.d, re: a.slice(0, d.a) + d.d + a.slice(a.length - d.b) === b,
      parts: parts.length, max: Math.max(...parts), whole: !!got && got.txt === txt };
  });
  t.ok(lk.same && lk.small && lk.wrong, '통로 — 열쇠로 싸고 푼다(gzip 으로 작게) · 다른 열쇠로는 못 푼다');
  t.ok(lk.re && lk.d.length <= 2, `화면이 조금 바뀌면 바뀐 가운데만 보낸다('${lk.d}')`);
  t.ok(lk.parts >= 2 && lk.max <= 60100 && lk.whole, `직접 통로 — 큰 글(그림)은 6만 자씩 나눠 보내고 다시 잇는다(${lk.parts}조각)`);

  // ── 비밀번호 칸 — 값을 기기로 보내지 않는다 ──
  const pw = await page.evaluate(() => {
    const secret = 'pw' + rdId(), box = document.createElement('div');
    box.innerHTML = `<input type="password" value="${secret}"><input type="text" value="keep">`;
    box.querySelector('[type=password]').value = secret;
    const h = _rdHtml(box), f = JSON.stringify(_rdForms(box));
    return { html: h.includes(secret), forms: f.includes(secret), keep: h.includes('keep') && f.includes('keep') };
  });
  t.ok(!pw.html && !pw.forms && pw.keep, '비밀번호 칸의 값은 화면 글에도 입력칸 값에도 넣지 않는다(다른 칸은 그대로)');

  // ── PC — 칵핏 패널 단추 · 창 · 화면 고르기 · QR ──
  t.ok(pc.btn, "칵핏 모드 🪟 패널에 '📱 기기 분리' 단추");
  t.ok(pc.open && pc.qr && pc.sess, '누르면 QR 창이 열리고 방(열쇠)을 만든다 — PC 를 다시 열어도 같은 방');
  t.ok(/\/remote\.html#r=\w+&k=[\w-]{20,}&s=cdu$/.test(pc.url), 'QR 주소 — remote.html # 뒤에 방 · 열쇠(서버로 가지 않는다)');
  t.ok(['pfd', 'fcp', 'cdu'].every(k => pc.L.includes(k)) && pc.L.length >= 5 && !pc.L.includes('plan') && pc.chips.join() === pc.L.join() && pc.on && pc.on.s === 'cdu',
    `띄울 화면 — 지금 기종(AW189)의 창 · FCP 를 고를 수 있다(${pc.L.join(' ')})`);
  const pick = await page.evaluate(async () => {
    document.querySelector('#rd-wrap .rd-chip[data-s=pfd]').click();
    const u1 = rdUrl(), s1 = lsJson('rdSess', {}).pick;
    document.querySelector('#rd-wrap .rd-chip[data-s=cdu]').click();
    return { u1, s1, u2: rdUrl() };
  });
  t.ok(/s=pfd$/.test(pick.u1) && pick.s1 === 'pfd' && /s=cdu$/.test(pick.u2), '화면 단추를 고르면 QR 주소가 그 화면으로 바뀌고 기억한다');

  // ── 휴대 기기 — 같은 문맥의 둘째 탭(BroadcastChannel) ──
  const D = await devTab(page, pc.url), { vw, verr, at, tap, devSync, devRoot, pcGrp, waitDev, homeDev } = D;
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

  // ── CDU 묶음 — PC 에 CDU 가 보이면 기기의 FPL · PROC · BACK 이 PC 를 바꾸고 기기는 따라온다 ──
  const cduSide = await cduSideOf(page);
  await homeDev();
  await vw.waitForFunction(() => /home/i.test((document.getElementById('modeTitle') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  const fplBtn = await tap('[data-rv-root] [data-act=openFlightPlan]');
  await waitDev('fp-scaler');
  const g1 = await pcGrp(), d1 = await devRoot();
  t.ok(fplBtn && g1.fp && !g1.cdu && g1.pg === 'plan' && d1.id === 'fp-scaler' && d1.pg === 'plan', `기기 FPL — PC 가 Flight Plan 으로 바뀌고 기기도 따라온다(${cduSide} · PC ${g1.fp ? 'FPL' : '?'} · 기기 ${d1.id})`);
  await tap('[data-rv-root] [data-act=fpBackToCdu], [data-rv-root] [data-act=fpGoCduHome]');
  await waitDev('cdu-scaler');
  const g2 = await pcGrp(), d2 = await devRoot();
  t.ok(g2.cdu && !g2.fp && g2.pg === 'cdu' && d2.id === 'cdu-scaler', `기기 BACK — PC · 기기 모두 CDU 로(${d2.id})`);
  // 기기 화면이 한 장 늦어 누른 자리에 PC 는 다른 단추가 있으면 — 그 단추를 누르지 않는다:
  //   같은 단추(표)가 PC 화면에 하나뿐이면 그 단추로(자리만 옮겨 갔다) · 없으면 버린다(엉뚱한 PROC 를 누르지 않는다)
  await devSync();
  const fm0 = await page.evaluate(() => fpMode);
  const stale = await vw.evaluate(() => {
    const b = document.querySelector('[data-rv-root] [data-act=openFlightPlan]'), o = document.querySelector('[data-rv-root] [data-act=openProc]');
    if (!b || !o) return false;
    const go = (p, k) => { const q = { fx: 0.5, fy: 0.5 }; rvEv('pointerdown', p, q, { k }); rvEv('pointerup', p, q); rvEv('click', p, q); };
    go(rvPath(o), ['DIV', '', 'noSuchAct', '']);   // 늦은 화면에서 누른 단추가 PC 에 없다 → 버린다
    go(rvPath(o), rvSig(b));                       // PROC 자리를 눌렀지만 기기 화면에서는 FPL 이었다 → PC 의 FPL
    return true;
  });
  await page.waitForFunction(() => _rdShown(document.getElementById('fp-wrap')), null, { timeout: 8000 }).catch(() => {});
  const sg = await page.evaluate(() => ({ fp: _rdShown(document.getElementById('fp-wrap')), fpMode }));
  t.ok(stale && sg.fp && sg.fpMode !== 'IFR', `기기 화면이 한 장 늦은 누름 — PC 의 같은 자리 다른 단추(PROC)로 가지 않는다(${fm0} → ${sg.fpMode} · FPL ${sg.fp})`);
  await waitDev('fp-scaler');
  await tap('[data-rv-root] [data-act=fpBackToCdu], [data-rv-root] [data-act=fpGoCduHome]');
  await waitDev('cdu-scaler');
  await tap('[data-rv-root] [data-act=openProc]');
  await waitDev('fp-scaler');
  const g3 = await pcGrp(), d3 = await devRoot();
  t.ok(g3.fp && g3.fpMode === 'IFR' && d3.id === 'fp-scaler', `기기 PROC — PC 가 IFR 절차로 바뀌고 기기도 그 화면(${g3.fpMode})`);
  // 고르기 칸 — 기기에서 바꾼 값이 PC 의 같은 칸으로
  const so = await vw.evaluate(() => { const s = [...document.querySelectorAll('[data-rv-root] select')].find(x => x.id && x.options.length > 1 && x.offsetParent); return s ? { id: s.id, v: s.options[s.selectedIndex === 1 ? 0 : 1].value } : null; });
  if (so) {
    await vw.selectOption('#' + so.id, so.v);
    await page.waitForFunction(q => document.getElementById(q.id).value === q.v, so, { timeout: 5000 }).catch(() => {});
  }
  const pv = so ? await page.evaluate(id => document.getElementById(id).value, so.id) : null;
  t.ok(so && pv === so.v, `기기에서 고른 값이 PC 의 같은 칸으로 간다(${so && so.id} = ${pv})`);
  await tap('[data-rv-root] [data-act=fpBackToCdu], [data-rv-root] [data-act=fpGoCduHome]');
  await waitDev('cdu-scaler');

  // ── PC 에서 CDU 묶음을 닫으면 — 보관 자리(화면 밖 · 배율 1) · 기기의 FPL · BACK 은 기기만 넘긴다(PC 창 배치는 그대로) ──
  const park = await page.evaluate(async side => {
    selectPanel(side, side === 'left' ? 'pfd' : 'sysp');
    switchMode('HOME');
    for (let i = 0; i < 20 && document.getElementById('cdu-scaler').style.transform !== 'translate(0px, 0px) scale(1)'; i++) await new Promise(r => requestAnimationFrame(r));
    const w = document.getElementById('cdu-wrap'), r = document.getElementById('cdu-scaler').getBoundingClientRect();
    return { side, park: !!w.closest('#rd-park'), slot: w.parentElement.dataset.k, hid: w.classList.contains('page-hidden'), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x) };
  }, cduSide);
  t.ok(park.park && park.slot === 'cdu' && !park.hid && park.w === 354 && park.h === 567 && park.x < -5000, `PC 창에서 CDU 를 빼면 보관 자리로(${park.side} → ${park.slot} · ${park.w}×${park.h})`);
  const sel0 = (await pcGrp()).sel;
  await vw.waitForFunction(() => /home/i.test((document.getElementById('modeTitle') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  await tap('[data-rv-root] [data-act=openFlightPlan]');
  await waitDev('fp-scaler');
  const g4 = await pcGrp(), d4 = await devRoot(), fpPark = await page.evaluate(() => !!document.getElementById('fp-wrap').closest('#rd-park'));
  t.ok(g4.pg === 'plan' && g4.sel === sel0 && !g4.fp && fpPark && d4.id === 'fp-scaler', `PC 에 CDU 가 없을 때 기기 FPL — 기기만 Flight Plan(PC 창 배치 그대로 · ${g4.sel})`);
  await tap('[data-rv-root] [data-act=fpBackToCdu], [data-rv-root] [data-act=fpGoCduHome]');
  await waitDev('cdu-scaler');
  const g5 = await pcGrp(), d5 = await devRoot();
  t.ok(g5.pg === 'cdu' && g5.sel === sel0 && !g5.cdu && d5.id === 'cdu-scaler', '기기 BACK — 기기만 CDU 로 돌아온다(PC 는 그대로)');

  // 노브 끌기(오른쪽 바깥 고리) — PC 의 노브가 돈다
  await vw.waitForFunction(() => /home/i.test((document.getElementById('modeTitle') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  await knobSpy(page);
  const kb = await at('#cdu-scaler .cdu-knob[data-k=R]');
  await vw.mouse.move(kb[0] + kb[2] * 0.42, kb[1]); await vw.mouse.down();
  for (let i = 1; i <= 8; i++) await vw.mouse.move(kb[0] + kb[2] * 0.42, kb[1] - i * 10);
  await vw.mouse.up();
  await page.waitForFunction(() => __rdKo.filter(x => x === 'R:rot').length >= 3, null, { timeout: 5000 }).catch(() => {});
  const ko = await page.evaluate(() => __rdKo.join(' '));
  t.ok((ko.match(/R:rot/g) || []).length >= 3, `노브 끌기 — 보관 자리의 CDU 노브가 돈다(${ko.slice(0, 60)})`);

  await chartPut(page);
  const c1 = await chartRound(page, D);
  t.ok(c1.id === 'pdfViewerOverlay' && c1.pg === 'chart' && c1.park && Math.abs(c1.w / c1.h - 390 / 844) < 0.03 && !c1.cov && c1.closed && c1.back === 'cdu-scaler',
    `차트 — PC 에 CDU 가 없으면 기기 화면 비율로 펴서 기기에(${c1.w}×${c1.h}) · '← 목록'이 가리지 않고${c1.cov ? '(' + c1.cov + ')' : ''} 닫으면 CDU 로(PC 닫힘 ${c1.pcMs}ms · 뒤 ${c1.back}${c1.why})`);

  t.eq(verr.length, 0, `기기 화면에 오류 없음${verr.length ? ' — ' + verr[0] : ''}`);
}

// ── 2 — Cockpit Mode(하부 콘솔 · 겹친 칸 · 차트 · MAP) · 분할 화면 3D 조종석의 작은 CDU 칸 ──
async function part2(page, t) {
  const pc = await devRoom(page);
  const D = await devTab(page, pc.url), { vw, verr, at, tap, devSync, devRoot, waitDev } = D;
  // 1 과 같은 자리에서 — PC 창에서 CDU 를 뺀(보관 자리) 채 기기는 CDU HOME · 시험용 차트 한 장
  const cduSide = await cduSideOf(page);
  await cduOff(page, cduSide);
  await chartPut(page);
  await waitDev('cdu-scaler');

  // ── Cockpit Mode — CDU 가 조종석 칸(하부 콘솔 · 겹친 칸)에 있어도 기기에서 누르고 FPL · PROC · BACK 이 PC 와 함께 간다 ──
  const pre = await page.evaluate(() => ({ sim: simModeOn, fol: followMode, hdg: mapHdgUp, ck: ckpitOn, t: tripleMode, q: quadMode, sel: { left: leftSel, mid: midSel, right: rightSel, bot: botSel } }));
  await page.evaluate(() => cockpitStart());
  await page.waitForFunction(() => _soloActive && _soloCurrent === 'm3d' && !!document.getElementById('cdu-wrap').closest('#cdu-ov'), null, { timeout: 15000 }).catch(() => {});
  const ck0 = await page.evaluate(() => { const w = document.getElementById('cdu-wrap'); return { ov: !!w.closest('#cdu-ov'), slot: !!w.closest('.ck-con'), shown: _rdShown(w) }; });
  await waitDev('cdu-scaler');
  await vw.waitForFunction(() => { const b = document.querySelector('[data-rv-root] [data-act=openFlightPlan]'); return b && getComputedStyle(b).pointerEvents === 'auto'; }, null, { timeout: 6000 }).catch(() => {});
  const hit = await vw.evaluate(() => { const b = document.querySelector('[data-rv-root] [data-act=openFlightPlan]'); if (!b) return false; const q = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)); });
  await tap('[data-rv-root] [data-act=openFlightPlan]'); await waitDev('fp-scaler');
  const k1 = await page.evaluate(() => ({ pg: cduOvPage, fp: !!document.getElementById('fp-wrap').closest('#cdu-ov'), st: rd.S.get('cdu').pg }));
  await tap(BACK); await waitDev('cdu-scaler');
  const k2 = await page.evaluate(() => ({ pg: cduOvPage, st: rd.S.get('cdu').pg }));
  t.ok(ck0.ov && ck0.shown && hit && k1.pg === 'plan' && k1.fp && k1.st === 'plan' && k2.pg === 'cdu' && k2.st === 'cdu',
    `Cockpit Mode — ${ck0.slot ? '하부 콘솔' : '겹친'} CDU 칸도 기기에서 누르고(PC 칸의 '눌러 크게' 막음은 옮기지 않는다) FPL · BACK 이 PC 칸을 바꾼다`);
  await vw.waitForFunction(() => !!document.querySelector('[data-rv-root] .cdu-knob[data-k=R]'), null, { timeout: 8000 }).catch(() => {});
  await knobSpy(page);
  await tap('[data-rv-root] .cdu-knob[data-k=R]');
  await page.waitForFunction(() => __rdKo.length > 0, null, { timeout: 8000 }).catch(() => {});
  const corner = await vw.evaluate(() => { const r = document.querySelector('[data-rv-root]').getBoundingClientRect(); return [r.x + 3, r.y + 3]; });
  await vw.mouse.click(corner[0], corner[1]);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const kp = await page.evaluate(() => ({ pop: ckConPop, ko: __rdKo.join(' '), slot: !!document.getElementById('cdu-wrap').closest('#ck-mini-cdu') }));
  t.ok(!kp.pop && kp.ko && kp.slot, `하부 콘솔 칸 — 기기의 노브 · 빈 자리 누름이 칸의 '눌러 크게'로 올라가 PC CDU 를 팝아웃하지 않는다(노브 ${kp.ko || '없음'} · 팝아웃 ${kp.pop})`);
  await page.evaluate(() => { if (!cduOvOn) toggleCduOverlay(); });
  await tap('[data-rv-root] [data-act=openProc]'); await waitDev('fp-scaler');
  const k3 = await page.evaluate(() => ({ pg: cduOvPage, fpMode, host: document.getElementById('cdu-ov').parentElement.id }));
  const pcHome = await page.evaluate(() => { const b = document.querySelector('#cdu-ov [data-act=fpGoCduHome], #cdu-ov [data-act=fpBackToCdu]'); if (b) b.click(); return !!b; });
  await waitDev('cdu-scaler');
  const k4 = (await devRoot()).id;
  t.ok(k3.pg === 'plan' && k3.fpMode === 'IFR' && k3.host !== 'ck-mini-cdu' && pcHome && k4 === 'cdu-scaler', `CDU ON(겹친 칸) — 기기 PROC 가 PC 칸도 바꾸고 PC 에서 누른 HOME 을 기기가 따라온다(${k3.host}${pcHome ? '' : ' · PC 칸에 HOME 없음'})`);
  await page.evaluate(() => { if (cduOvOn) toggleCduOverlay(); });
  const c2 = await chartRound(page, D);
  t.ok(c2.id === 'pdfViewerOverlay' && !c2.park && !c2.cov && c2.closed && c2.back === 'cdu-scaler',
    `Cockpit Mode — 차트도 기기에 · 기기에서 닫으면 PC · 기기 모두 CDU(기기 ${c2.id}/${c2.pg} · 보관 ${c2.park} · 가림 ${c2.cov || '없음'} · PC 닫힘 ${c2.pcMs}ms · 뒤 ${c2.back}${c2.why})`);
  // 그릇(뿌리)을 만든 판과 다른 판의 조각이 그릇 없이 오면 — 붙이지 않고 통째로 다시 달라고 한다(2026-12-12 CI 에서 차트 그릇에 CDU 조각이 붙어 멈췄다)
  const guard = await vw.evaluate(() => {
    const k = { n: rv.n, html: rv.html, needT: rv.needT, pg: rv.g && rv.g.pg };
    rv.needT = 0;
    rvFrame({ t: 'f', s: rv.s, pg: k.pg === 'chart' ? 'cdu' : 'chart', n: rv.n + 1, a: 0, b: 0, d: 'x' });
    const r = { asked: rv.needT > 0, kept: rv.n === k.n && rv.html === k.html, pg: k.pg };
    if (!r.asked) rv.needT = k.needT;
    return r;
  });
  t.ok(guard.asked && guard.kept, `기기 — 그릇(${guard.pg})과 다른 판의 조각은 붙이지 않고 통째로 다시 달라고 한다(다시 달라 ${guard.asked} · 그대로 ${guard.kept})`);
  // 장 번호는 맞는데 기기 그릇이 PC 와 다르면(2026-12-14 CI — 차트를 닫은 뒤 기기 뿌리가 차트로 남았다) — PC 가 살아 있다는 글(k)에
  //   실어 보내는 판 · 뿌리 id 를 보고 기기가 통째로 다시 달라고 해 스스로 CDU 그릇으로 돌아온다
  await devSync();
  await vw.evaluate(() => { rvRoot().id = 'pdfViewerOverlay'; rv.g = { ...rv.g, id: 'pdfViewerOverlay' }; rv.needT = 0; rv.fl.length = 0; });
  await waitDev('cdu-scaler');
  const heal = await vw.evaluate(() => ({ id: rvRoot() && rvRoot().id, g: rv.g && rv.g.id, fl: rv.fl.join(' ') }));
  t.ok(heal.id === 'cdu-scaler' && heal.g === 'cdu-scaler' && /need:g|F:cdu:cdu-scaler/.test(heal.fl), `기기 — 그릇이 PC 와 다르면 스스로 다시 받는다(살아 있다는 글 need:g · 또는 그 앞에 온 통째 장 — 뿌리 ${heal.id} · 받은 장 ${heal.fl})`);
  await page.evaluate(() => { if (!mapOvOn) toggleMapOverlay(); });
  await vw.evaluate(() => rvSwitch('map'));
  await waitDev('map-wrap');
  const mo = await page.evaluate(() => { const a = !!document.getElementById('map-wrap').closest('#map-ov'); applyPanels(); return { dev: a, ap: !!document.getElementById('map-wrap').closest('#map-ov') }; });
  await page.evaluate(() => { if (mapOvOn) toggleMapOverlay(); });
  const mo2 = await page.evaluate(() => { const w = document.getElementById('map-wrap'); return { conn: !!w && w.isConnected, ov: !!(w && w.closest('#map-ov')) }; });
  t.ok(mo.dev && mo.ap && mo2.conn && !mo2.ov, `MAP 겹치기 — 기기가 MAP 을 봐도 · 창 배치를 다시 해도 겹친 칸에 남고 끄면 제자리로(${JSON.stringify([mo, mo2])})`);
  // 기기가 CDU 를 떠나 보관 칸이 지워진 뒤 Cockpit 을 나와도 CDU 창이 문서에 남는다(종전 — 칸이 검게 비고 📱 목록에서 CDU 가 빠졌다)
  await vw.evaluate(() => rvSwitch('pfd'));
  await page.waitForFunction(() => !rd.park.has('cdu') && !document.querySelector('#rd-park > .rd-slot[data-k=cdu]'), null, { timeout: 6000 }).catch(() => {});
  await page.evaluate(() => exitSolo());
  await page.waitForFunction(() => !_soloActive, null, { timeout: 5000 }).catch(() => {});
  const back = await page.evaluate(async side => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const inDoc = !!document.getElementById('cdu-wrap'), L = rdScreens().some(x => x[0] === 'cdu');
    const stale = [...document.querySelectorAll('#rd-park > .rd-slot')].filter(s => !rd.park.has(s.dataset.k)).map(s => s.dataset.k + ':' + [...s.children].map(e => e.id).join('+'));
    selectPanel(side, 'cdu');
    const w = document.getElementById('cdu-wrap');
    return { inDoc, L, shown: !!w && _rdShown(w), stale };
  }, cduSide);
  t.ok(back.inDoc && back.L && back.shown && !back.stale.length, `기기가 CDU 를 떠난 뒤 Cockpit 을 나와도 CDU 창이 남고(📱 목록에도) 다시 띄우면 보인다 · 기기가 떠난 보관 칸에 창이 남지 않는다(${JSON.stringify(back)})`);
  await page.evaluate(side => { selectPanel(side, side === 'left' ? 'pfd' : 'sysp'); switchMode('HOME'); }, cduSide);   // 원래대로 — PC 창에서 CDU 를 빼고
  await vw.evaluate(() => rvSwitch('cdu'));
  await waitDev('cdu-scaler');
  await page.evaluate(() => { tripleMode = false; quadMode = false; selectPanel('left', 'pfd'); selectPanel('right', 'm3d'); });
  await page.waitForFunction(() => document.getElementById('cdu-wrap').parentElement.id === 'ck-mini-cdu', null, { timeout: 8000 }).catch(() => {});
  const sp0 = await page.evaluate(() => ({ par: document.getElementById('cdu-wrap').parentElement.id, shown: _rdShown(document.getElementById('cdu-wrap')) }));
  await tap('[data-rv-root] [data-act=openFlightPlan]'); await waitDev('fp-scaler');
  const sp1 = await page.evaluate(() => ({ sel: leftSel + ',' + rightSel, par: document.getElementById('cdu-wrap').parentElement.id }));
  await tap(BACK); await waitDev('cdu-scaler');
  const sp2 = await page.evaluate(() => ({ sel: leftSel + ',' + rightSel, pop: ckConPop }));
  t.ok(sp0.par === 'ck-mini-cdu' && !sp0.shown && sp1.sel === 'pfd,m3d' && sp1.par === 'ck-mini-cdu' && sp2.sel === 'pfd,m3d' && (await devRoot()).id === 'cdu-scaler',
    `분할 화면 3D 조종석의 작은 CDU 칸(보기만) — 기기 FPL · BACK 은 기기만 넘기고 PC 창(3D 조종석)은 그대로(${JSON.stringify([sp0, sp1, sp2])})`);
  await page.evaluate(p => {   // Cockpit Mode 전으로 — 창 배치 · SIM · 따라가기 · 기수 위 · 조종석
    tripleMode = p.t; quadMode = p.q; Object.entries(p.sel).forEach(([k, v]) => panelSet(k, v));
    if (simModeOn !== p.sim) toggleSimMode(p.sim);
    if (followMode !== p.fol) toggleFollow();
    if (mapHdgUp !== p.hdg) toggleMapOrient();
    ckpitSet(p.ck);
    applyPanels();
  }, pre);
  await waitDev('cdu-scaler');
  t.eq(verr.length, 0, `기기 화면에 오류 없음${verr.length ? ' — ' + verr[0] : ''}`);
}

// ── 3 — 👁 보기만 · ▤ 다른 화면(FCP · PFD · 대화창) · 기종 바꿈 · 기기 닫기 · ⏹ 끝내기 ──
async function part3(page, t) {
  const pc = await devRoom(page);
  await page.evaluate(() => switchMode('HOME'));
  const D = await devTab(page, pc.url), { vw, verr, tap, waitDev, homeDev } = D;
  await homeDev();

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
  await vw.waitForFunction(() => !/보기만/.test(document.getElementById('rv-msg').textContent), null, { timeout: 5000 }).catch(() => {});

  // ── ▤ 다른 화면 — FCP(기기 폭에 맞춰 다시 늘어놓는다) · 노브 ──
  const menu = await vw.evaluate(() => ({ hid: document.getElementById('rv-menu').hidden, L: rv.L.map(x => x[0]) }));
  t.ok(!menu.hid && menu.L.join() === pc.L.join(), `기기 ▤ 목록 — PC 의 지금 기종 창과 같다(${menu.L.length}개)`);
  await vw.click('#rv-menu');
  await vw.click('#rv-list [data-s=fcp]');
  await waitDev('fcp-simple');
  const fc = await vw.evaluate(() => { const r = document.querySelector('[data-rv-root]'), b = r && r.getBoundingClientRect(); return { id: r && r.id, w: b && Math.round(b.width), right: b && Math.round(b.right), hash: location.hash, knobs: r ? r.querySelectorAll('.fks-cell[data-k]').length : 0 }; });
  t.ok(fc.id === 'fcp-simple' && fc.knobs >= 8 && fc.right <= 392 && /s=fcp/.test(fc.hash), `FCP — 기기 화면 안에 노브가 모두 보인다(${fc.knobs}개 · 폭 ${fc.w})`);
  const h0 = await page.evaluate(() => selHdg);
  await tap('[data-rv-root] .fks-cell[data-k=hdg] .fks-up');
  await page.waitForFunction(h => selHdg !== h, h0, { timeout: 5000 }).catch(() => {});
  const h2 = await page.evaluate(() => ({ v: selHdg, txt: document.getElementById('fks-hdg').textContent }));
  await vw.waitForFunction(x => (document.querySelector('[data-rv-root] #fks-hdg') || {}).textContent === x, h2.txt, { timeout: 5000 }).catch(() => {});
  const hv = await vw.evaluate(() => (document.querySelector('[data-rv-root] #fks-hdg') || {}).textContent);
  const dh = (h2.v - h0 + 360) % 360;
  t.ok(dh >= 1 && dh <= 3 && hv === h2.txt, `FCP HDG 노브 — 기기에서 누르면 PC 의 HDG 가 돌고 값이 돌아온다(${h0} → ${h2.v} · ${hv})`);

  // ── PFD — 캔버스는 그림으로 · 머리칸 누름이 연 PC 대화창을 기기에서 답한다 ──
  await vw.evaluate(() => rvSwitch('pfd'));
  await vw.waitForFunction(() => document.getElementById('rv-cover').hidden && rv.imgN > 0, null, { timeout: 10000 }).catch(() => {});
  await vw.waitForFunction(n => rv.imgN > n, await vw.evaluate(() => rv.imgN), { timeout: 5000 }).catch(() => {});
  // 그림 번호(rv.imgN)는 받은 그림을 풀기 전에 오른다 — 바쁘면 번호가 오른 뒤에도 캔버스가 잠깐 비어 있다(밝은 점 0): 그려질 때까지 기다린다
  const pfdPix = any => {
    const c = document.querySelector('[data-rv-root] canvas#pfd') || document.querySelector('[data-rv-root] canvas');
    if (!c) return any ? { n: rv.imgN } : false;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0;
    for (let i = 0; i < d.length; i += 4 * 97) if (d[i] + d[i + 1] + d[i + 2] > 60) lit++;
    const r = { n: rv.imgN, id: c.id, lit, all: Math.floor(d.length / (4 * 97)) };
    return any || (r.n > 0 && r.lit > r.all * 0.05) ? r : false;
  };
  const pi = await vw.waitForFunction(pfdPix, false, { timeout: 8000 }).then(h => h.jsonValue()).catch(() => vw.evaluate(pfdPix, true));
  t.ok(pi.n > 0 && pi.lit > pi.all * 0.05, `PFD — 캔버스 그림이 기기에 온다(${pi.n}장 · 밝은 점 ${pi.lit}/${pi.all})`);
  const fr = await page.evaluate(() => { const c = document.getElementById('pfd'); const ctrl = document.querySelector('#pfd-wrap > .ctrl-bar'); const L = pfdLayout(c.width, c.height, pfdFcpSide() ? 0 : (ctrl ? ctrl.offsetHeight : 80)); return [(L.alt.x + L.alt.w / 2) / c.width, (L.alt.y + 6) / c.height]; });
  const cp = await vw.evaluate(f => { const c = document.querySelector('[data-rv-root] canvas#pfd'); const r = c.getBoundingClientRect(); return [r.x + r.width * f[0], r.y + r.height * f[1]]; }, fr);
  await vw.mouse.click(cp[0], cp[1]);
  await vw.waitForFunction(() => !document.getElementById('rv-dlg').hidden && document.querySelector('#rv-dlg input'), null, { timeout: 6000 }).catch(() => {});
  const dl = await vw.evaluate(() => ({ open: !document.getElementById('rv-dlg').hidden, n: document.querySelectorAll('#rv-dlg button').length, inp: !!document.querySelector('#rv-dlg input') }));
  if (dl.inp) { await vw.fill('#rv-dlg input', '4500'); await vw.click('#rv-dlg button:last-child'); }
  await page.waitForFunction(() => selAlt === 4500 && !document.querySelector('.ui-dlg-back'), null, { timeout: 5000 }).catch(() => {});
  const da = await page.evaluate(() => ({ alt: selAlt, open: !!document.querySelector('.ui-dlg-back') }));
  await vw.waitForFunction(() => document.getElementById('rv-dlg').hidden, null, { timeout: 5000 }).catch(() => {});
  const dc = await vw.evaluate(() => document.getElementById('rv-dlg').hidden);
  t.ok(dl.open && dl.inp && da.alt === 4500 && !da.open && dc, `기기에서 연 대화창(ALT 고르기)이 기기에 뜨고 답이 PC 로 간다(ALT ${da.alt})`);

  // ── 기종을 바꾸면 — 같은 방으로 이어 가고 ▤ 목록은 그 기종의 창만 ──
  page = await reopenApp(page, { ac: 'as565' });
  await page.waitForFunction(() => rd.bus && rd.viewers.size === 1, null, { timeout: 15000 }).catch(() => {});
  const L2 = await page.evaluate(() => rdScreens().map(x => x[0]));
  await vw.waitForFunction(k => rv.L.map(x => x[0]).join() === k, L2.join(), { timeout: 8000 }).catch(() => {});
  const vL2 = await vw.evaluate(() => rv.L.map(x => x[0]));
  t.ok(L2.includes('pfd') && !L2.includes('cdu') && !L2.includes('fcp') && L2.join() !== pc.L.join() && vL2.join() === L2.join(),
    `팬더로 바꾸면 기기 목록도 팬더 창만(${L2.join(' ')})`);
  await vw.waitForFunction(() => document.getElementById('rv-cover').hidden && rv.imgN > 0, null, { timeout: 10000 }).catch(() => {});
  t.ok(await vw.evaluate(() => rv.imgN > 0 && !!document.querySelector('[data-rv-root]')), '보던 화면(PFD)은 다시 연 PC 에서 이어 받는다');

  // ── 기기를 닫으면 PC 가 거두고 보관 자리를 푼다 · ⏹ 끝내기 ──
  await vw.close({ runBeforeUnload: true });   // 진짜 탭 닫기처럼(pagehide 가 돈다)
  await page.waitForFunction(() => rd.viewers.size === 0 && rd.park.size === 0, null, { timeout: 5000 }).catch(() => {});
  const gone = await page.evaluate(() => ({ n: rd.viewers.size, park: rd.park.size, slots: document.querySelectorAll('#rd-park > .rd-slot > *').length }));
  t.ok(gone.n === 0 && gone.park === 0 && gone.slots === 0, '기기를 닫으면 곧바로 거두고 보관 자리를 푼다(창은 예전처럼 숨는다)');
  const end = await page.evaluate(() => { rdPanel(); document.querySelector('#rd-wrap [data-rd=stop]').click(); return { bus: !!rd.bus, sess: localStorage.getItem('rdSess'), open: getComputedStyle(document.getElementById('rd-wrap')).display }; });
  t.ok(!end.bus && end.sess === null && end.open === 'none', '⏹ 끝내기 — 방을 닫고 저장한 열쇠를 지운다');
  t.eq(verr.length, 0, `기기 화면에 오류 없음${verr.length ? ' — ' + verr[0] : ''}`);
}


// ── 4 — 인터넷 중계(가짜 — 지연 · 순서 바뀜 · 잃음 · 끊김) · 늦은 누름 막기 · 저절로 다시 잇기 ──
async function part4(page, t) {
  const pc = await devRoom(page, FAKE_RELAY);
  await page.evaluate(() => switchMode('HOME'));
  const D = await devTab(page, pc.url), { vw, verr, tap, devSync, waitDev, homeDev } = D;
  await homeDev();
  await vw.waitForFunction(() => /인터넷 중계/.test(document.getElementById('rv-msg').textContent), null, { timeout: 8000 }).catch(() => {});
  const via = await page.evaluate(() => [...rd.viewers.values()].map(v => v.via).join());
  const vmsg = await vw.evaluate(() => document.getElementById('rv-msg').textContent);
  t.ok(via === 'mq' && /인터넷 중계/.test(vmsg), `같은 PC 길 · 직접 통로 없이 인터넷 중계(가짜)로만 잇는다(${via} · '${vmsg}')`);
  // PC → 기기: 지연 100~350ms(순서가 바뀐다) · 15% 잃음 / 기기 → PC: 지연 150ms(한 줄의 웹소켓 — 순서 · 잃음 없음)
  await page.evaluate(() => Object.assign(__fr, { lat: 100, jit: 250, loss: 0.15 }));
  await vw.evaluate(() => Object.assign(__fr, { lat: 150 }));
  const same = () => page.waitForFunction(() => { const st = rd.S.get('cdu'); return st && !st.dirty && _rdHtml(st.root) === st.html ? st.n : 0; }, null, { timeout: 8000 }).then(h => h.jsonValue()).catch(() => 0)
    .then(n => n && vw.waitForFunction(k => rv.n === k && rv.shown === rv.html, n, { timeout: 10000 }).then(() => true).catch(() => false));
  await tap('[data-rv-root] [data-act=switchMode][data-arg*=INTERCOM]');
  await page.waitForFunction(() => currentMode === 'INTERCOM', null, { timeout: 8000 }).catch(() => {});
  await vw.waitForFunction(() => /intercom/i.test((document.getElementById('modeTitle') || {}).textContent || ''), null, { timeout: 10000 }).catch(() => {});
  const lost1 = await page.evaluate(() => __fr.lost);
  const ok1 = await same();
  t.ok(await page.evaluate(() => currentMode === 'INTERCOM') && ok1, `지연 · 순서 바뀜 · 잃음(${lost1}장)에도 누름이 가고 기기 화면이 PC 와 같아진다(놓친 장은 통째로 다시)`);
  await page.evaluate(() => switchMode('HOME'));
  await homeDev();
  await tap('[data-rv-root] [data-act=openFlightPlan]'); await waitDev('fp-scaler');
  const fp = await page.evaluate(() => rd.S.get('cdu').pg);
  await tap(BACK); await waitDev('cdu-scaler');
  t.ok(fp === 'plan' && (await page.evaluate(() => rd.S.get('cdu').pg)) === 'cdu', `중계로도 CDU ↔ Flight Plan 을 오간다(${fp})`);

  // 늦은 누름 — 기기가 HOME 을 보는 동안 PC 는 SETTINGS 로 바뀌었다(기기는 아직 못 받았다 · 누름은 0.9초 늦게 간다):
  //   기기가 누른 HOME 단추가 PC 화면에는 없으면 그 자리의 다른 요소를 누르지 않는다(_rdTarget)
  await page.evaluate(() => Object.assign(__fr, { jit: 0, loss: 0 }));
  await vw.evaluate(() => Object.assign(__fr, { lat: 900 }));
  await page.evaluate(() => switchMode('HOME')); await homeDev(); await devSync();
  await vw.evaluate(() => { __fr.hold = true; });
  const pcSig = await page.evaluate(() => { switchMode('SETTINGS'); const r = rd.S.get('cdu').root; return [...r.querySelectorAll('[data-act]')].map(e => e.dataset.act + '|' + (e.dataset.arg || '')); });
  const pick = await vw.evaluate(sig => {
    const b = [...document.querySelectorAll('[data-rv-root] [data-act]')].find(e => e.offsetParent && !sig.includes(e.dataset.act + '|' + (e.dataset.arg || '')) && rvPath(e) && rvPath(e).length > 2);
    if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, act: b.dataset.act, arg: b.dataset.arg || '', p: rvPath(b) };
  }, pcSig);
  await page.evaluate(() => { window.__clk = []; document.addEventListener('click', e => { if (rd.inEv) __clk.push(e.target.tagName + '.' + (e.target.dataset.act || '')); }, true); });
  if (pick) await vw.mouse.click(pick.x, pick.y);
  await page.waitForFunction(() => rd.S.get('cdu').needFull === false, null, { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => new Promise(r => setTimeout(r, 1500)));   // 0.9초 늦은 누름이 다 닿을 때까지
  const st1 = await page.evaluate(() => ({ mode: currentMode, clk: __clk.slice() }));
  await vw.evaluate(() => { __fr.hold = false; __fr.lat = 150; });
  t.ok(pick && st1.mode === 'SETTINGS' && !st1.clk.length, `한 장 늦은 화면에서 누른 단추(${pick && pick.act})가 PC 화면에 없으면 버린다(${st1.mode} · PC 에서 누른 것 ${st1.clk.join(',') || '없음'})`);
  await page.evaluate(() => switchMode('HOME')); await homeDev();

  // 기기가 잠들었다 깸 — 줄이 닫혔다는 알림 없이 멎었다: 다시 보이면 곧바로 다시 잇는다
  await vw.evaluate(() => __frKill());
  await vw.waitForFunction(() => Date.now() - rv.hostT > 4500, null, { timeout: 8000 }).catch(() => {});
  const k0 = await vw.evaluate(() => __fr.kicks);
  await vw.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await vw.waitForFunction(k => __fr.kicks > k && Date.now() - rv.hostT < 1500, k0, { timeout: 5000 }).catch(() => {});
  const wake = await vw.evaluate(() => ({ kicks: __fr.kicks, quiet: Date.now() - rv.hostT, lost: rv.lost }));
  t.ok(wake.kicks === k0 + 1 && wake.quiet < 1500, `잠들었다 깬 기기 — 다시 보이면 중계를 곧바로 다시 잇는다(다시 잇기 ${wake.kicks - k0}번 · ${wake.quiet}ms 전에 PC 글)`);
  // 망이 12초 끊김 — PC 는 기기를 거두고(9초) · 기기는 '끊김 — 다시 잇는 중' · 망이 돌아오면 QR 없이 다시 붙어 화면을 통째로 받는다
  await vw.evaluate(() => { __fr.down = true; });
  await page.waitForFunction(() => rd.viewers.size === 0, null, { timeout: 15000 }).catch(() => {});
  // 기기는 2초마다 스스로 살핀다(PC 글이 7초 끊기면 끊김) — 바쁜 CI 에서는 PC 가 먼저 거둔 뒤에 알아챈다(2026-12-15 main CI 10/12)
  await vw.waitForFunction(() => rv.lost, null, { timeout: 8000 }).catch(() => {});
  const gone = await page.evaluate(() => rd.viewers.size);
  const vl = await vw.evaluate(() => ({ lost: rv.lost, quiet: Date.now() - rv.hostT, msg: document.getElementById('rv-msg').textContent, dot: document.getElementById('rv-dot').className }));
  await page.evaluate(() => switchMode('INTERCOM'));   // 끊긴 동안 PC 가 바뀌었다
  await vw.evaluate(() => { __fr.down = false; });
  await page.waitForFunction(() => rd.viewers.size === 1, null, { timeout: 8000 }).catch(() => {});
  await vw.waitForFunction(() => !rv.lost && /intercom/i.test((document.getElementById('modeTitle') || {}).textContent || ''), null, { timeout: 10000 }).catch(() => {});
  const back = await vw.evaluate(() => ({ lost: rv.lost, title: (document.getElementById('modeTitle') || {}).textContent || '', toast: document.getElementById('rv-toast').textContent }));
  t.ok(gone === 0 && vl.lost && /끊김/.test(vl.msg) && vl.dot === 'bad', `망이 끊기면 PC 는 기기를 거두고 기기는 '${vl.msg}'(빨간 점 · PC 기기 ${gone} · 끊김 ${vl.lost} · ${vl.quiet}ms 조용 · 점 ${vl.dot})`);
  t.ok(!back.lost && /intercom/i.test(back.title) && /다시 이었습니다/.test(back.toast) && (await page.evaluate(() => rd.viewers.size)) === 1,
    `망이 돌아오면 QR 을 다시 찍지 않고 붙어 끊긴 동안 바뀐 화면(${back.title})을 받는다`);
  await page.evaluate(() => switchMode('HOME'));
  t.eq(verr.length, 0, `기기 화면에 오류 없음${verr.length ? ' — ' + verr[0] : ''}`);
}

// ── 5 — 두 손가락 확대(화면 · 차트) · ☀ 밝기 · 야간 · 확대 배율 · 기기 오류 → PC ──
async function part5(page, t) {
  const pc = await devRoom(page);
  await page.evaluate(() => switchMode('HOME'));
  const D = await devTab(page, pc.url), { vw, verr, tap, devSync, waitDev, homeDev } = D;
  await homeDev(); await devSync();
  const cdp = await vw.context().newCDPSession(vw);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const tp = pts => pts.map(([x, y], i) => ({ x, y, id: i }));
  const pinch = async (cx, cy, d0, d1, dy = 0) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[cx - d0 / 2, cy], [cx + d0 / 2, cy]]) });
    for (let s = 1; s <= 6; s++) { const d = d0 + (d1 - d0) * s / 6, y = cy + dy * s / 6; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[cx - d / 2, y], [cx + d / 2, y]]) }); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const scale = () => vw.evaluate(() => { const m = /scale\(([\d.]+)\)/.exec(document.getElementById('rv-frame').style.transform); return { z: rv.z, f: rv.f, s: m ? +m[1] : 0 }; });
  // 첫 손가락을 단추(INTERCOM) 위에 두고 두 손가락으로 벌린다 — 확대만 되고 PC 의 단추는 눌리지 않는다
  const ib = await vw.evaluate(() => { const b = document.querySelector('[data-rv-root] [data-act=switchMode][data-arg*=INTERCOM]'), r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  const s0 = await scale();
  await pinch(ib[0] + 50, ib[1], 100, 220);
  await vw.waitForFunction(() => rv.z > 1.5, null, { timeout: 3000 }).catch(() => {});
  const s1 = await scale();
  await page.evaluate(() => new Promise(r => setTimeout(r, 400)));
  const m1 = await page.evaluate(() => currentMode);
  t.ok(Math.abs(s1.z - 2.2) < 0.25 && Math.abs(s1.s - s1.f * s1.z) < 0.01 && s0.z === 1 && m1 === 'HOME', `두 손가락 벌리기 — 기기 화면만 ×${s1.z.toFixed(2)}(PC 는 그대로 · 첫 손가락의 단추는 눌리지 않는다 — ${m1})`);
  const z1 = await vw.evaluate(() => { const b = document.getElementById('rv-z1'); return b && !b.hidden ? b.textContent : ''; });
  // 확대한 채 누르기 — 화면 가운데의 단추가 PC 의 같은 단추로
  await page.evaluate(() => { window.__hit = []; document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-act]'); if (rd.inEv && a) __hit.push(a.dataset.act + '|' + (a.dataset.arg || '')); }, true); });
  const cb = await vw.evaluate(() => {
    for (const e of document.querySelectorAll('[data-rv-root] [data-act]')) { const r = e.getBoundingClientRect(); if (r.width > 20 && r.x > 0 && r.y > 60 && r.right < innerWidth && r.bottom < innerHeight) return { x: r.x + r.width / 2, y: r.y + r.height / 2, sig: e.dataset.act + '|' + (e.dataset.arg || '') }; }
    return null;
  });
  if (cb) await vw.mouse.click(cb.x, cb.y);
  await page.waitForFunction(() => __hit.length > 0, null, { timeout: 5000 }).catch(() => {});
  const hit = await page.evaluate(() => __hit.slice());
  t.ok(/⤢ \d+%/.test(z1) && cb && hit[0] === cb.sig, `확대한 채 누른 단추가 PC 의 같은 단추로 간다(${cb && cb.sig} → ${hit[0] || '없음'} · 막대 ${z1})`);
  await vw.click('#rv-z1');
  const s2 = await scale();
  t.ok(s2.z === 1 && Math.abs(s2.s - s2.f) < 0.001, `⤢ — 확대를 풀고 화면 맞춤으로(×${s2.z})`);
  await page.evaluate(() => switchMode('HOME')); await homeDev();

  // ☀ 밝기 · 야간 · 확대 배율 — 이 기기에 남는다(다시 열어도)
  await vw.click('#rv-opt');
  await vw.waitForFunction(() => !document.getElementById('rv-opts').hidden, null, { timeout: 3000 }).catch(() => {});
  await vw.evaluate(() => { const r = document.getElementById('rv-bri'); r.value = '50'; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await vw.click('#rv-opts [data-o=night]');
  const br = await vw.evaluate(() => ({ f: document.getElementById('rv-stage').style.filter, night: document.documentElement.classList.contains('rv-night'), ls: localStorage.getItem('rvPref') }));
  await vw.click('#rv-opts [data-z="2"]');
  const zz = await vw.evaluate(() => rv.z);
  await vw.click('#rv-opts [data-z="1"]');
  t.ok(/brightness\(0\.5\)/.test(br.f) && /sepia/.test(br.f) && br.night && /"b":0\.5/.test(br.ls) && zz === 2 && (await vw.evaluate(() => rv.z)) === 1,
    `☀ — 밝기 50% · 야간(붉은빛) · 확대 2× · 맞춤(${br.f})`);
  await vw.reload();
  await vw.waitForFunction(() => document.querySelector('[data-rv-root]') && document.getElementById('rv-cover').hidden, null, { timeout: 15000 }).catch(() => {});
  const br2 = await vw.evaluate(() => document.getElementById('rv-stage').style.filter);
  t.ok(br2 === br.f, `다시 열어도 이 기기의 밝기 · 야간이 남는다(${br2})`);
  await vw.evaluate(() => { localStorage.removeItem('rvPref'); rv.pref = { b: 1, night: false }; rvPrefApply(); });

  // 차트 — 두 손가락으로 벌리면 PC 의 차트를 그 자리에서 확대한다(PC 가 선명하게 다시 그린 그림이 온다 · 기기 화면은 그대로)
  await chartPut(page);
  await page.evaluate(() => openChart('ZZZZ', 'T-1', ''));
  await waitDev('pdfViewerOverlay');
  // PC 가 차트(PDF)를 다 읽고 처음 그린 뒤에 벌린다 — 그 전에 온 확대는 첫 그리기(_pdfRender — 배율 1 로 맞춤)가 덮는다
  //   (pdf.js 를 늦게 읽는 CI 에서 ×1.00 으로 실패한 까닭)
  await page.waitForFunction(() => !!_pdfDoc && !!document.querySelector('#pdfViewArea canvas'), null, { timeout: 20000 }).catch(() => {});
  await ticks(page, 250);
  await vw.waitForFunction(() => rv.imgN > 0, null, { timeout: 10000 }).catch(() => {});
  const ca = await vw.evaluate(() => { const a = document.querySelector('[data-rv-root] #pdfViewArea'), r = a && a.getBoundingClientRect(); return r ? [r.x + r.width / 2, r.y + r.height / 2] : null; });
  const ps0 = await page.evaluate(() => _pdfScale), im0 = await vw.evaluate(() => rv.imgN);
  if (ca) await pinch(ca[0], ca[1], 80, 200);
  await page.waitForFunction(() => _pdfScale > 2, null, { timeout: 5000 }).catch(() => {});
  await vw.waitForFunction(n => rv.imgN > n, im0, { timeout: 8000 }).catch(() => {});
  const ps1 = await page.evaluate(() => _pdfScale), dv = await vw.evaluate(() => ({ z: rv.z, im: rv.imgN }));
  t.ok(ca && ps0 === 1 && ps1 > 2 && ps1 < 3 && dv.z === 1 && dv.im > im0, `차트를 두 손가락으로 벌리면 PC 차트가 ×${ps1.toFixed(2)}(기기는 새 그림을 받는다 · 기기 화면 배율 ${dv.z})`);
  await tap('[data-rv-root] [data-act=closePdfViewer]');
  await waitDev('cdu-scaler');

  // 기기 오류 → PC — 🩺 진단 기록 · 📱 창 '기기 오류'(같은 오류는 한 번)
  await vw.evaluate(() => { setTimeout(() => { throw new Error('rv-test-boom'); }); setTimeout(() => { throw new Error('rv-test-boom'); }, 20); Promise.reject(new Error('rv-test-rej')); });
  await page.waitForFunction(() => rd.errs.length >= 2, null, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => _rdUiErrs());
  const er = await page.evaluate(() => ({ n: rd.errs.length, msgs: rd.errs.map(e => e.msg).join(' / '), diag: _DIAG_ERR.filter(e => /^📱/.test(e.msg)).length,
    ui: (document.querySelector('#rd-wrap .rd-errs summary') || {}).textContent || '' }));
  t.ok(er.n === 2 && /rv-test-boom/.test(er.msgs) && /약속 거절: rv-test-rej/.test(er.msgs) && er.diag === 2 && /기기 오류 2건/.test(er.ui),
    `기기 화면의 오류가 PC 에 모인다 — 🩺 진단 기록 ${er.diag}건 · 📱 창 '${er.ui.slice(0, 12)}…'(같은 오류는 한 번)`);
  const vbad = verr.filter(m => !/rv-test-(boom|rej)/.test(m));
  t.eq(vbad.length, 0, `기기 화면에 오류 없음(시험으로 낸 것 빼고)${vbad.length ? ' — ' + vbad[0] : ''}`);
}

// ── 인터넷 없는 현장(같은 Wi-Fi) — 중계 안내 · QR 두 번으로 잇기(PC QR 의 o= → 기기 답 QR → PC 카메라) ──
async function part6(page, t) {
  const pc = await devRoom(page, OFFLINE);
  await page.evaluate(() => switchMode('HOME'));
  // 안내 — 중계에 6초 넘게 닿지 않으면(또는 망이 없다고 알면) 왜 안 되는지 · 핫스팟 · QR 두 번
  const off = await page.evaluate(() => {
    rd.t0 -= 10000; _rdUiList();
    const n = document.querySelector('#rd-wrap .rd-off');
    return { shown: !!n && n.style.display !== 'none', txt: n ? n.textContent : '', btn: !!document.querySelector('#rd-wrap .rd-off [data-rd=pair]'), list: document.querySelector('#rd-wrap .rd-list').textContent };
  });
  t.ok(pc.qr && off.shown && off.btn && /핫스팟/.test(off.txt) && /서로를 처음 찾는 신호/.test(off.txt) && /닿지 않습니다/.test(off.list),
    `중계에 닿지 않으면 PC 창에 까닭 · 핫스팟 · 📷 QR 두 번 안내(${off.shown} · ${off.btn} · '${off.list.slice(-24)}')`);
  // QR 두 번 — PC 의 QR 은 o=(방 열쇠로 싼 offer · 줄인 SDP)를 싣는다 · 카메라가 없으면(검사 창) 그렇다고 알린다
  await page.click('#rd-wrap .rd-off [data-rd=pair]');
  await page.waitForFunction(() => rd.pair && rd.pair.url && document.querySelector('#rd-wrap .rd-qr svg') && (rd.pair.cam || rd.pair.camBad), null, { timeout: 10000 }).catch(() => {});
  const P1 = await page.evaluate(async () => {
    const R = rd.pair, u = new URL(R.url), o = new URLSearchParams(u.hash.slice(1)).get('o');
    const m = await rtcUnpack(rd.key, o);
    // QR 이 읽히는지 — PC 창의 QR 그림을 그대로 읽어 본다
    const svg = document.querySelector('#rd-wrap .rd-qr svg'), img = new Image();
    img.src = 'data:image/svg+xml,' + encodeURIComponent(svg.outerHTML); await img.decode();
    const cv = document.createElement('canvas'); cv.width = cv.height = 640; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 640, 640); g.drawImage(img, 0, 0, 640, 640);
    const read = await qrDecode(g.getImageData(0, 0, 640, 640));
    return { url: R.url, len: R.url.length, thin: !!m.u && !m.sdp && m.c.length > 0, k: m.k, p: m.p === R.id, read: read === R.url, off: document.querySelector('#rd-wrap .rd-off').style.display,
      pair: !!document.querySelector('#rd-wrap .rd-pair'), cam: R.cam || R.camBad, note: (document.querySelector('#rd-wrap .rd-pair') || {}).textContent || '' };
  });
  t.ok(P1.thin && P1.k === 'offer' && P1.p && P1.read && P1.len < 600 && P1.off === 'none' && P1.pair && P1.cam && /PC 카메라/.test(P1.note),
    `PC QR — 줄인 offer(${P1.len}자) · 읽힘 ${P1.read} · ①② 안내 · 카메라(${P1.cam})`);
  // 기기 — 주소의 o= 에 답 QR(SSRD1.)을 보인다 · 기다리는 동안 다시 잇기(rvRevive)가 그 통로를 거두지 않는다
  const D = await devTab(page, P1.url, { noWait: true }), { vw, verr, tap, homeDev } = D;
  await vw.waitForFunction(() => { const b = document.getElementById('rv-pair'); return b && /^SSRD1\./.test(b.dataset.ans || '') && b.querySelector('svg'); }, null, { timeout: 10000 }).catch(() => {});
  const A = await vw.evaluate(() => { rv.kickT = 0; rv.hostT = 0; rvRevive('net'); const b = document.getElementById('rv-pair');
    return { ans: b ? b.dataset.ans : '', svg: b && b.querySelector('svg') ? b.querySelector('svg').outerHTML : '', kept: !!rv.pair && rv.pc === rv.pair, txt: b ? b.textContent : '' }; });
  const readA = await page.evaluate(async svg => {
    const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await img.decode();
    const cv = document.createElement('canvas'); cv.width = cv.height = 640; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 640, 640); g.drawImage(img, 0, 0, 640, 640);
    return qrDecode(g.getImageData(0, 0, 640, 640));
  }, A.svg).catch(() => null);
  t.ok(A.ans.length > 0 && A.ans.length < 400 && readA === A.ans && A.kept && /PC 카메라/.test(A.txt), `기기 답 QR(${A.ans.length}자 · 읽힘 ${readA === A.ans}) · 다시 잇기에도 통로를 둔다(${A.kept})`);
  // 다른 열쇠 · 다른 짝의 답은 받지 않는다
  const bad = await page.evaluate(async () => [
    await rdPairTake('SSRD1.' + await rtcPack(rtcNewKey(), { k: 'answer', p: rd.pair.id, sdp: 'x' }, false)),
    await rdPairTake('SSRD1.' + await rtcPack(rd.key, { k: 'answer', p: 'zzzz', sdp: 'x' }, false)), !!rd.pair && !rd.pair.took]);
  t.ok(bad.join() === 'false,false,true', `엉뚱한 답 QR 은 버린다(${bad.join()})`);
  // PC 카메라가 답을 읽으면 → 같은 망 안의 주소로 직접 통로 · 그 통로가 이 기기 것이 된다(중계로 새 통로를 걸지 않는다)
  const took = await page.evaluate(a => rdPairTake(a), A.ans);
  await page.waitForFunction(() => !rd.pair && [...rd.viewers.values()].some(v => v.dc && v.dc.readyState === 'open'), null, { timeout: 15000 }).catch(() => {});
  await vw.waitForFunction(() => document.getElementById('rv-cover').hidden && document.getElementById('cdu-scaler') && /직접/.test(document.getElementById('rv-msg').textContent), null, { timeout: 15000 }).catch(() => {});
  const C = await page.evaluate(() => { const v = [...rd.viewers.values()][0] || {}; return { n: rd.viewers.size, own: !!v.pc && v.pc.dc === v.dc, dcs: rd.bus.dcs.size, list: document.querySelector('#rd-wrap .rd-list').textContent, pair: !!document.querySelector('#rd-wrap .rd-pair') }; });
  const V = await vw.evaluate(() => ({ msg: document.getElementById('rv-msg').textContent, o: /(^|&)o=/.test(location.hash.slice(1)), box: !!document.getElementById('rv-pair') }));
  t.ok(took && C.n === 1 && C.own && C.dcs === 1 && /직접/.test(C.list) && !C.pair && /직접/.test(V.msg) && !V.o && !V.box,
    `인터넷 없이 이었다 — PC '${C.list.slice(0, 30)}' · 기기 '${V.msg}' · 통로 ${C.dcs} · 주소의 o= 지움 ${!V.o}`);
  await homeDev();
  const ok = await tap('[data-rv-root] [data-act=switchMode][data-arg*=INTERCOM]');
  const mode = await page.waitForFunction(() => currentMode === 'INTERCOM' && currentMode, null, { timeout: 8000 }).then(h => h.jsonValue()).catch(() => page.evaluate(() => currentMode));
  t.ok(ok && /INTERCOM/.test(mode), `직접 통로로 누름이 간다(${mode})`);
  // ☀ — 📥 이 기기에 저장(파일 주소에서는 못 한다고 알린다)
  await vw.click('#rv-opt'); await vw.click('#rv-opts [data-o=save]');
  const sv = await vw.waitForFunction(() => { const b = document.querySelector('#rv-opts [data-o=save]'); return b && !/인터넷 없이도 열리게/.test(b.textContent) && b.textContent; }, null, { timeout: 5000 }).then(h => h.jsonValue()).catch(() => '');
  t.ok(/저장/.test(sv), `☀ 📥 저장 단추가 답한다('${sv}')`);
  t.ok(verr.length === 0, `기기 화면 오류 없음${verr.length ? ' — ' + verr.slice(0, 2).join(' | ') : ''}`);
  await vw.close();
  await page.evaluate(() => rdStop());
}

export const suites = [['1 통로 · CDU 묶음 · 차트', part1], ['2 Cockpit Mode · 분할 화면', part2], ['3 보기만 · FCP · PFD · 기종 바꿈', part3],
  ['4 인터넷 중계 · 다시 잇기', part4], ['5 확대 · 밝기 · 기기 오류', part5], ['6 인터넷 없이 — QR 두 번', part6]]
  .map(([n, run]) => ({ name: `기기 분리 · ${n}`, run }));
