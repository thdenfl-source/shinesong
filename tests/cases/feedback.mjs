// 💡 건의사항(js/73-feedback.js) — 시작(잠금) 화면 단추 · 의견 쓰기 · 암호화해 남기기 · 관리자 보기 · 상태 서명 · 정리
//   잠긴 새 탭 둘(같은 문맥 — 같은 localStorage · BroadcastChannel)을 가짜 중계(team.mjs fakeLink)로 잇는다.
//   관리자 비밀번호는 검사에 적지 않는다 — 검사가 그 자리에서 시험용 열쇠(시험 비밀번호)를 만들어 FB_KEYS 에 끼운다.
//   진짜 FB_KEYS 는 열쇠 모양이 맞는지 · 틀린 비밀번호로는 안 풀리는지만 본다.
export const name = '건의사항';
import { fakeLink } from './team.mjs';

// 시험 비밀번호(진짜와 무관) — 한글 자판으로 친 같은 글쇠('안녕!7')로도 풀려야 한다
const TPW = 'dkssud!7', TPW_KO = '안녕!7';
const ready = p => p.waitForFunction(() => typeof fbOpen === 'function' && typeof S === 'object' && S !== null && !!document.getElementById('gate-fb'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 10000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);

export async function run(page, t) {
  const url = page.url();
  const ctx = await page.context().browser().newContext({ viewport: { width: 1200, height: 860 } });
  await ctx.addInitScript(fakeLink);
  const open = async () => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p); return p; };
  const a = await open();
  try {
    // ── 1 시작 화면에 💡 건의사항 단추 — 누르면 창이 잠금 덮개 위에 뜬다 · 화면 고르기 단계에서도 보인다 ──
    const g = await a.evaluate(() => {
      const b = document.getElementById('gate-fb'), f = document.getElementById('gate-box');
      const o = { locked: window.gateLocked === true, vis: !!b && b.offsetParent !== null && b.closest('#gate-box') === f, txt: b ? b.textContent : '' };
      f.classList.add('choose'); o.choose = getComputedStyle(b).display !== 'none' && getComputedStyle(document.getElementById('gate-pw')).display === 'none'; f.classList.remove('choose');
      o.tool = TOOLS.some(x => x[1] === 'toggleFeedback') && FIND_ITEMS.some(x => x[1] === 'toggleFeedback') && typeof APP_ACT.toggleFeedback === 'function';
      return o;
    });
    t.ok(g.locked && g.vis && /건의사항/.test(g.txt) && g.choose, `잠긴 시작 화면에 💡 건의사항 단추(화면 고르기 단계에서도) ${JSON.stringify(g)}`);
    t.ok(g.tool, '🧰 도구 메뉴 · 기능 찾기에도 💡 건의사항');
    await a.click('#gate-fb');
    const w = await a.evaluate(() => { const w = document.getElementById('fb-wrap'), cs = getComputedStyle(w); return { on: cs.display === 'flex', z: +cs.zIndex, gz: +getComputedStyle(document.getElementById('gate-overlay')).zIndex, ta: !!w.querySelector('[data-fbv="text"]'), act: document.activeElement && document.activeElement.dataset.fbv }; });
    t.ok(w.on && w.z > w.gz && w.ta, `창이 잠금 덮개 위에 뜬다(z ${w.z} > ${w.gz})`);

    // ── 2 잠긴 채 글쇠로 친다 — 시작 잠금의 키보드 붙잡기(00-gate.js)가 창 안 글은 막지 않는다 ──
    await a.focus('#fb-wrap [data-fbv="text"]');
    await a.keyboard.type('hello v');
    const k = await a.evaluate(() => ({ v: document.querySelector('#fb-wrap [data-fbv="text"]').value, act: document.activeElement.dataset.fbv, pw: document.getElementById('gate-pw').value, cnt: document.querySelector('#fb-wrap [data-fbv="cnt"]').textContent }));
    t.ok(k.v === 'hello v' && k.act === 'text' && k.pw === '' && /^7 \//.test(k.cnt), `잠긴 채 창에 글을 친다(비밀번호 칸으로 끌려가지 않는다) ${JSON.stringify(k)}`);

    // 시험 열쇠 — 진짜 열쇠는 따로 두고, 시험 비밀번호로 잠근 열쇠를 끼운다(PBKDF2 횟수는 줄여서)
    const K = await a.evaluate(async pw => {
      window.__fbReal = JSON.parse(JSON.stringify(FB_KEYS));
      const S = crypto.subtle, b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
      const e = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
      const g = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      const priv = { e: b64(await S.exportKey('pkcs8', e.privateKey)), g: b64(await S.exportKey('pkcs8', g.privateKey)) };
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const base = await S.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      const k = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 2000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
      const c = await S.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(priv)));
      const K = { pub: b64(await S.exportKey('raw', e.publicKey)), sig: b64(await S.exportKey('raw', g.publicKey)), lock: { s: b64(salt), i: b64(iv), n: 2000, c: b64(c) } };
      Object.assign(FB_KEYS, K);
      return K;
    }, TPW);

    // ── 3 너무 짧으면 보내지 않는다 ──
    await a.fill('#fb-wrap [data-fbv="text"]', 'ab');
    await a.click('#fb-wrap [data-fb="send"]');
    const sh = await a.evaluate(() => ({ msg: document.querySelector('#fb-wrap [data-fbv="msg"]').textContent, n: window.__tmPubs.filter(x => x.t.startsWith('shinesong/feedback/')).length }));
    t.ok(/4글자/.test(sh.msg) && sh.n === 0, `너무 짧은 의견은 보내지 않는다(${sh.msg})`);

    // ── 4 보내기 — 관리자 열쇠로 암호화해 남겨 둔다(글 · 이름 · 분류가 평문으로 나가지 않는다) ──
    await a.selectOption('#fb-wrap [data-fbv="cat"]', '오류 · 고장');
    await a.fill('#fb-wrap [data-fbv="nm"]', '시험조종사');
    await a.fill('#fb-wrap [data-fbv="text"]', '시험 의견 XYZZY — 지도 확대가 느립니다');
    await a.click('#fb-wrap [data-fb="send"]');
    await until(a, () => _fbMine().length === 1 && _fbMine()[0].pubT > 0 && /XYZZY/.test(document.querySelector('#fb-wrap [data-fbv="mine"]').textContent) && !/아직 못 보냄/.test(document.querySelector('#fb-wrap [data-fbv="mine"]').textContent));
    const s1 = await a.evaluate(() => {
      const m = _fbMine()[0], P = window.__tmPubs.filter(x => x.t === `shinesong/feedback/v1/m/${m.id}`), body = P.length ? P[0].text : '';
      let j = {}; try { j = JSON.parse(body); } catch (e) { /* 그만 */ }
      return { id: m.id, n: P.length, ret: P.length && P[0].retain, plain: /XYZZY|시험조종사|오류|지도/.test(body), shape: j.v === 1 && j.id === m.id && !!j.e && !!j.c && !!j.i,
        msg: document.querySelector('#fb-wrap [data-fbv="msg"]').textContent, mine: document.querySelector('#fb-wrap [data-fbv="mine"]').textContent,
        ta: document.querySelector('#fb-wrap [data-fbv="text"]').value, st: JSON.parse(localStorage.getItem('__fakemqRet') || '{}')[`shinesong/feedback/v1/m/${m.id}`] === body, nm: lsGet('fbName') };
    });
    const id = s1.id;
    t.ok(s1.n === 1 && s1.ret && s1.shape && !s1.plain && s1.st, `의견을 암호화해 남겨 둔다(평문 없음 · retained) ${JSON.stringify({ n: s1.n, ret: s1.ret, shape: s1.shape, plain: s1.plain, st: s1.st })}`);
    t.ok(/보냈습니다/.test(s1.msg) && /XYZZY/.test(s1.mine) && /보냄/.test(s1.mine) && s1.ta === '' && s1.nm === '시험조종사', `보낸 뒤 칸을 비우고 '내가 보낸 의견'에 보인다 ${JSON.stringify({ msg: s1.msg, mine: s1.mine.slice(0, 80), ta: s1.ta, nm: s1.nm })}`);
    // 중계가 남겨 둔 글을 잃어도 — 보낸 기기가 다시 남긴다
    const rp = await a.evaluate(async id => {
      const T = `shinesong/feedback/v1/m/${id}`, st = JSON.parse(localStorage.getItem('__fakemqRet') || '{}'), keep = st[T]; delete st[T]; localStorage.setItem('__fakemqRet', JSON.stringify(st));
      const n0 = await fbRefresh(false), n1 = await fbRefresh(true);
      return { n0, n1, back: JSON.parse(localStorage.getItem('__fakemqRet') || '{}')[T] === keep };
    }, id);
    t.ok(rp.n0 === 0 && rp.n1 === 1 && rp.back, `12시간 전에는 다시 남기지 않고, 잃은 글은 다시 남긴다 ${JSON.stringify(rp)}`);

    // ── 5 관리자 — 다른 탭(잠긴 시작 화면)에서 비밀번호로 연다 · 틀리면 안 열린다 · 한글 자판으로 쳐도 열린다 ──
    const b = await open();
    await b.evaluate(K => Object.assign(FB_KEYS, K), K);
    await b.click('#gate-fb');
    await b.click('#fb-wrap [data-fb="v:admin"]');
    await b.fill('#fb-wrap [data-fbv="apw"]', 'wrong-pass');
    await b.press('#fb-wrap [data-fbv="apw"]', 'Enter');
    await until(b, () => /다릅니다/.test(document.querySelector('#fb-wrap [data-fbv="amsg"]').textContent));
    const bad = await b.evaluate(() => ({ adm: !!fb.adm, msg: document.querySelector('#fb-wrap [data-fbv="amsg"]').textContent, pw: document.querySelector('#fb-wrap [data-fbv="apw"]').value }));
    t.ok(!bad.adm && /다릅니다/.test(bad.msg) && bad.pw === '', `틀린 비밀번호로는 열리지 않는다(칸은 비운다)`);
    await b.fill('#fb-wrap [data-fbv="apw"]', TPW_KO);
    await b.click('#fb-wrap [data-fb="ago"]');
    const opened = await until(b, id => !!fb.adm && !!document.querySelector('#fb-wrap [data-fbv="alist"]') && /XYZZY/.test(document.querySelector('#fb-wrap [data-fbv="alist"]').textContent) && !!fb.list[id], id);
    const ad = await b.evaluate(id => ({ q: fbQwerty('안녕!7'), txt: document.querySelector('#fb-wrap [data-fbv="alist"]').textContent, x: fb.list[id] }), id);
    t.ok(opened && ad.q === 'dkssud!7' && /오류 · 고장/.test(ad.txt) && /시험조종사/.test(ad.txt) && /새 의견/.test(ad.txt) && ad.x && ad.x.ac && ad.x.ed && ad.x.dev, `한글 자판으로 친 비밀번호로 열고, 받은 의견(분류 · 이름 · 기종 · 판 · 기기)을 본다 ${JSON.stringify(ad.x)}`);

    // ── 6 상태 — 관리자 서명을 붙여 남긴다 · 보낸 기기가 본다 · 가짜 · 고친 상태는 믿지 않는다 ──
    await b.click(`#fb-wrap [data-fb="st:read:${id}"]`);
    const rd = await until(a, id => (_fbMine()[0] || {}).st === 'read' && /관리자가 읽음/.test(document.querySelector('#fb-wrap [data-fbv="mine"]').textContent), id);
    const sig = await b.evaluate(id => { const P = window.__tmPubs.filter(x => x.t === `shinesong/feedback/v1/s/${id}`); const m = P.length ? JSON.parse(P[P.length - 1].text) : {}; return { ret: P.length && P[P.length - 1].retain, st: m.st, g: typeof m.g === 'string' && m.g.length > 40 }; }, id);
    t.ok(rd && sig.ret && sig.st === 'read' && sig.g, `👀 읽음 — 서명한 상태를 남기고, 보낸 기기에 '관리자가 읽음' ${JSON.stringify(sig)}`);
    const forge = await a.evaluate(async id => {
      let n = 0; const v = _fbVerify; window._fbVerify = async m => { const r = await v(m); n++; return r; };
      const T = `shinesong/feedback/v1/s/${id}`, real = JSON.parse(JSON.parse(localStorage.getItem('__fakemqRet') || '{}')[T]);
      _fbRx(T, JSON.stringify({ v: 1, id, st: 'done', t: Date.now() + 5000, g: real.g }));             // 서명은 진짜 · 글이 다르다
      _fbRx(T, JSON.stringify({ v: 1, id, st: 'del', t: Date.now() + 6000, g: 'AAAA' }));               // 서명 없음
      const t0 = Date.now(); while (n < 2 && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 30));
      window._fbVerify = v;
      return { n, st: _fbMine()[0].st };
    }, id);
    t.ok(forge.n === 2 && forge.st === 'read', `가짜 · 고친 상태는 믿지 않는다 ${JSON.stringify(forge)}`);
    await b.click(`#fb-wrap [data-fb="st:done:${id}"]`);
    t.ok(await until(a, () => (_fbMine()[0] || {}).st === 'done' && /반영함/.test(document.querySelector('#fb-wrap [data-fbv="mine"]').textContent)), `✅ 반영 — 보낸 기기에 '반영함'`);

    // ── 7 분류 · 내보내기 ──
    await b.click('#fb-wrap [data-fb="f:new"]');
    const fNew = await until(b, () => /이 분류의 의견이 없습니다/.test(document.querySelector('#fb-wrap [data-fbv="alist"]').textContent));
    await b.click('#fb-wrap [data-fb="f:done"]');
    const fDone = await until(b, () => /XYZZY/.test(document.querySelector('#fb-wrap [data-fbv="alist"]').textContent));
    const ex = await b.evaluate(() => { let o = null; const d = appDownload; window.appDownload = (n, data) => { o = { n, data: String(data) }; }; document.querySelector('#fb-wrap [data-fb="aexp"]').click(); window.appDownload = d; return o; });
    t.ok(fNew && fDone && ex && /^건의사항-\d{8}\.txt$/.test(ex.n) && /XYZZY/.test(ex.data) && /오류 · 고장/.test(ex.data) && /반영함/.test(ex.data), `분류(새 의견 · 반영) · ⬇ 내보내기(글 파일) ${ex && ex.n}`);

    // ── 8 관리자 기기에 모아 둔다(암호 그대로) — 잠갔다 다시 열면 중계에 없어도 보인다 ──
    await b.click('#fb-wrap [data-fb="alock"]');
    const lk = await b.evaluate(id => ({ adm: !!fb.adm, n: Object.keys(fb.list).length, pwBox: !!document.querySelector('#fb-wrap [data-fbv="apw"]'), cache: localStorage.getItem('fbAdmin') || '', has: !!(lsJson('fbAdmin', {}).m || {})[id] }), id);
    t.ok(!lk.adm && lk.n === 0 && lk.pwBox && lk.has && !/XYZZY|시험조종사/.test(lk.cache), `🔒 잠그면 목록을 지우고, 모아 둔 것은 암호 그대로다`);
    await b.evaluate(id => { const st = JSON.parse(localStorage.getItem('__fakemqRet') || '{}'); delete st[`shinesong/feedback/v1/m/${id}`]; localStorage.setItem('__fakemqRet', JSON.stringify(st)); }, id);
    await b.fill('#fb-wrap [data-fbv="apw"]', TPW);
    await b.click('#fb-wrap [data-fb="ago"]');
    t.ok(await until(b, () => !!fb.adm && /XYZZY/.test((document.querySelector('#fb-wrap [data-fbv="alist"]') || {}).textContent || '') && /반영함/.test(document.querySelector('#fb-wrap [data-fbv="alist"]').textContent)), '다시 열면 모아 둔 의견 · 상태가 그대로 보인다(중계에서 사라져도)');

    // ── 9 🗂 정리 — 한 번 더 눌러야 지운다 · 남긴 글을 지우고 보낸 기기는 다시 남기지 않는다 ──
    await a.evaluate(() => fbRefresh(true));   // 보낸 기기가 다시 남겨 둔다
    await b.click('#fb-wrap [data-fb="f:all"]');
    await b.click(`#fb-wrap [data-fb="st:del:${id}"]`);
    const ask = await until(b, id => /한 번 더/.test(document.querySelector(`#fb-wrap [data-fb="st:del:${id}"]`).textContent) && !!fb.list[id], id);
    await b.click(`#fb-wrap [data-fb="st:del:${id}"]`);
    const gone = await until(b, id => !fb.list[id] && !/XYZZY/.test(document.querySelector('#fb-wrap [data-fbv="alist"]').textContent), id);
    const del = await a.evaluate(async id => {
      const t0 = Date.now(); while ((_fbMine()[0] || {}).st !== 'del' && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 30));
      const st = JSON.parse(localStorage.getItem('__fakemqRet') || '{}'), n = window.__tmPubs.length, r = await fbRefresh(true);
      return { st: _fbMine()[0].st, m: st[`shinesong/feedback/v1/m/${id}`], s: JSON.parse(st[`shinesong/feedback/v1/s/${id}`] || '{}').st, r, pub: window.__tmPubs.slice(n).some(x => x.t.endsWith('/m/' + id)), mine: document.querySelector('#fb-wrap [data-fbv="mine"]').textContent };
    }, id);
    t.ok(ask && gone && del.st === 'del' && del.m === undefined && del.s === 'del' && del.r === 0 && !del.pub && /정리함/.test(del.mine), `🗂 정리 — 두 번 눌러 지우고, 보낸 기기는 '정리함'을 보고 다시 남기지 않는다 ${JSON.stringify({ ask, gone, st: del.st, m: del.m, s: del.s, r: del.r, pub: del.pub })}`);

    // ── 10 Esc 로 닫으면 관리자는 잠긴다 · 시작 잠금은 그대로 ──
    await b.press('#fb-wrap [data-fb="alock"]', 'Escape');
    const es = await b.evaluate(() => ({ hid: getComputedStyle(document.getElementById('fb-wrap')).display === 'none', adm: !!fb.adm, locked: window.gateLocked === true }));
    t.ok(es.hid && !es.adm && es.locked, `Esc 로 닫으면 관리자는 잠기고 시작 잠금은 그대로 ${JSON.stringify(es)}`);

    // ── 11 진짜 열쇠 — 공개 열쇠 · 서명 열쇠 모양이 맞고, 틀린 비밀번호로는 풀리지 않는다 ──
    const real = await a.evaluate(async () => {
      Object.assign(FB_KEYS, window.__fbReal); fb.adm = null;
      const o = {};
      try { const m = await fbSeal({ x: 1 }); o.seal = !!(m.e && m.c); } catch (e) { o.seal = 'ERR ' + e.message; }
      o.ver = await _fbVerify({ id: 'abcdef12', st: 'read', t: 1, g: 'AAAA' });
      o.n = FB_KEYS.lock.n; o.bad = await fbAdminUnlock('wrong-pass-123');
      return o;
    });
    t.ok(real.seal === true && real.ver === false && real.n >= 300000 && real.bad === false, `진짜 관리자 열쇠 — 암호화 · 서명 확인이 되고, PBKDF2 ${real.n}회 · 틀린 비밀번호로는 안 풀린다 ${JSON.stringify(real)}`);

    const errs = [...a.errs, ...b.errs];
    t.ok(errs.length === 0, `오류 없음 ${errs.slice(0, 3).join(' | ')}`);
  } finally {
    await ctx.close().catch(() => {});
  }
}
