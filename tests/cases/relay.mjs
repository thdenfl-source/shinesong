// 🛰 인터넷 중계 상태 · 중계 점검 · 예비 중계(js/74-relay.js · js/00-link.js — 28)
//   바깥 중계에 닿지 않도록 페이지의 WebSocket 을 가짜 MQTT 중계로 바꿔 낀다 — 주소에 bad 가 들거나 emqx 면 못 잇고,
//   나머지는 CONNECT → CONNACK · PINGREQ → PINGRESP 를 15ms 뒤에 돌려준다.
export const name = '인터넷 중계 상태 · 예비 중계';
import { frames } from '../lib/env.mjs';

const until = (p, f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);

export async function run(page, t) {
  await page.evaluate(() => {
    window.__wsLog = [];
    class FWS {
      constructor(url) {
        this.url = url; this.readyState = 0; window.__wsLog.push(url);
        const bad = /bad|emqx/.test(url) || window.__wsAllBad;
        setTimeout(() => {
          if (bad) { this.readyState = 3; if (this.onerror) this.onerror(); if (this.onclose) this.onclose(); return; }
          this.readyState = 1; if (this.onopen) this.onopen();
        }, 10);
      }
      send(b) {
        const u = new Uint8Array(b), ty = u[0] & 0xf0;
        const r = ty === 0x10 ? [0x20, 2, 0, 0] : ty === 0xc0 ? [0xd0, 0] : null;
        if (r) setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: new Uint8Array(r).buffer }); }, 15);
      }
      close() { if (this.readyState === 3) return; this.readyState = 3; setTimeout(() => { if (this.onclose) this.onclose(); }, 0); }
    }
    window.__realWS = window.WebSocket; window.WebSocket = FWS;
    lsDel(RTC_RELAY_KEY); rtcRelayMem('');
  });
  try {
    // ── 1 주소 가리기 · 도구 메뉴 · 기능 찾기 ──
    const A = await page.evaluate(() => ({
      ok: ['wss://relay.test:8884/mqtt', 'wss://r.test', 'ws://localhost:9001/mqtt'].every(rtcRelayOk),
      no: ['http://relay.test', 'ftp://x', 'wss://', 'relay.test', 'wss://a b'].some(rtcRelayOk),
      tool: TOOLS.some(x => x[1] === 'relayOpen') && FIND_ITEMS.some(x => x[1] === 'relayOpen') && typeof APP_ACT.relayOpen === 'function',
      def: rtcMqttUrls().join() === RTC_MQTT_URLS.join(),
    }));
    t.ok(A.ok && !A.no && A.def, `예비 중계 주소 — wss:// 는 받고 http · 모양이 틀린 것은 거른다 · 넣기 전에는 공개 중계 셋 그대로 ${JSON.stringify(A)}`);
    t.ok(A.tool, '🧰 도구 메뉴 · 기능 찾기에 🛰 인터넷 중계');

    // ── 2 창에서 예비 중계 넣기 — 틀린 주소는 알리고 저장하지 않는다 · 저장하면 맨 앞 ──
    await page.evaluate(() => relayOpen(true));
    await page.fill('#relay-wrap [data-rlv="url"]', 'http://relay.test');
    await page.click('#relay-wrap [data-rl="save"]');
    const B1 = await page.evaluate(() => ({ msg: document.querySelector('#relay-wrap [data-rlv="msg"]').textContent, saved: lsGet(RTC_RELAY_KEY) }));
    await page.fill('#relay-wrap [data-rlv="url"]', 'wss://my.relay.test:8884/mqtt');
    await page.click('#relay-wrap [data-rl="test"]');
    const tested = await until(page, () => /✓ my\.relay\.test — \d+ms/.test(document.querySelector('#relay-wrap [data-rlv="msg"]').textContent));
    await page.click('#relay-wrap [data-rl="save"]');
    const B2 = await page.evaluate(() => ({ saved: lsGet(RTC_RELAY_KEY), first: rtcMqttUrls()[0], n: rtcMqttUrls().length, msg: document.querySelector('#relay-wrap [data-rlv="msg"]').textContent }));
    t.ok(!B1.saved && /주소 모양|wss/.test(B1.msg), `틀린 주소는 저장하지 않고 알린다(${B1.msg})`);
    t.ok(tested, '🔎 이 주소 점검 — 이어지는 데 걸린 시간');
    t.ok(B2.saved === 'wss://my.relay.test:8884/mqtt' && B2.first === B2.saved && B2.n === 4 && /다른 기기/.test(B2.msg), `저장하면 공개 중계 셋보다 먼저 잇는다 ${JSON.stringify(B2)}`);

    // ── 3 링크가 예비 중계에 잇고 · 잇는 시간 · 왕복 시간을 잰다 · 창 위 막대 상태 알약 ──
    await page.evaluate(() => { window.__L = rtcLinkOpen('shinesong/test/relay', 'shinesong/test/relay', () => {}, 'team'); });
    const linked = await until(page, () => window.__L.ready && Number.isFinite(window.__L.rtt));
    const C = await page.evaluate(() => ({ url: window.__L.url, con: window.__L.conMs, rtt: window.__L.rtt, st: rtcStSum() }));
    t.ok(linked && C.url === 'wss://my.relay.test:8884/mqtt' && C.con >= 0 && C.rtt >= 0, `링크가 예비 중계에 이어졌다 — 잇기 ${C.con}ms · 왕복 ${C.rtt}ms`);
    t.ok(C.st.lvl === 'ok' && /my\.relay\.test\(예비\) · \d+ms/.test(C.st.txt), `상태 — ${C.st.txt}(${C.st.lvl})`);
    await page.evaluate(() => { relayOpen(false); rdPanel(); });
    const pill = await until(page, () => { const e = document.querySelector('[data-rtcst]'); return !!e && e.offsetParent !== null && /my\.relay\.test/.test(e.textContent) && e.dataset.lvl === 'ok'; });
    t.ok(pill, '📱 기기 분리 창 위 막대에 🛰 중계 상태(초록)');
    await page.click('[data-rtcst]');
    const D = await page.evaluate(() => { const w = document.getElementById('relay-wrap'); return { open: w.style.display === 'flex', now: w.querySelector('[data-rlv="now"]').textContent, z: +getComputedStyle(w).zIndex }; });
    t.ok(D.open && /TEAM WORK/.test(D.now) && /예비/.test(D.now) && /왕복 \d+ms/.test(D.now), `알약을 누르면 중계 창 — 지금 이어진 것(${D.now.replace(/\s+/g, ' ').slice(0, 80)})`);

    // ── 4 중계 점검 — 넷(예비 + 공개 셋)을 한꺼번에 · 막힌 곳은 ✗ ──
    await page.click('#relay-wrap [data-rl="probe"]');
    const probed = await until(page, () => !relay.busy && relay.probe.length === 4);
    const E = await page.evaluate(() => ({ r: relay.probe.map(p => [rtcRelayHost(p.url), p.ok]), html: document.querySelector('#relay-wrap [data-rlv="probe"]').textContent }));
    t.ok(probed && E.r.filter(x => x[1]).length === 3 && E.r.some(x => /emqx/.test(x[0]) && x[1] === false) && /✓ \d+ms/.test(E.html) && /✗/.test(E.html),
      `중계 점검 — ${E.r.map(x => `${x[0]} ${x[1] ? '✓' : '✗'}`).join(' · ')}`);

    // ── 5 예비 중계가 막히면 공개 중계로 넘어간다 ──
    await page.evaluate(() => { window.__L.close(); lsSet(RTC_RELAY_KEY, 'wss://bad.relay.test/mqtt'); window.__L = rtcLinkOpen('shinesong/test/relay', 'shinesong/test/relay', () => {}, 'team'); });
    const fell = await until(page, () => window.__L.ready);
    const F = await page.evaluate(() => ({ url: window.__L.url, tried: window.__wsLog.slice(-2) }));
    t.ok(fell && /hivemq/.test(F.url) && /bad\.relay/.test(F.tried[0]), `예비 중계가 막히면 다음 중계로(${F.tried.map(u => u.replace(/^wss:\/\//, '')).join(' → ')})`);

    // ── 6 다 막히면 빨강 · 기기 분리 QR 에 예비 중계 · 휴대 기기는 그 창에서만 쓴다 ──
    const G = await page.evaluate(() => {
      lsSet(RTC_RELAY_KEY, 'wss://my.relay.test:8884/mqtt');
      const o = {};
      o.qr = decodeURIComponent((rdUrl('cdu').split('&m=')[1] || ''));   // (2 에서 연 기기 분리 방)
      lsDel(RTC_RELAY_KEY); o.qr0 = !!rdUrl('cdu') && !rdUrl('cdu').includes('&m=');
      rdStop();   // (기기 분리 중계는 '끝' 을 보낸 뒤 0.4초에 닫는다)
      rtcRelayMem('wss://from.qr.test/mqtt'); o.mem = rtcRelayGet(); o.memLs = lsGet(RTC_RELAY_KEY); rtcRelayMem(''); o.after = rtcRelayGet();
      return o;
    });
    await until(page, () => !rtcRelayStat().some(s => s.kind === 'devscr'));
    G.bad = await page.evaluate(() => {
      window.__wsAllBad = true; window.__L.close(); window.__L = rtcLinkOpen('shinesong/test/relay', 'shinesong/test/relay', () => {}, 'team');
      window.__L.t0 = Date.now() - 20000;
      return rtcStSum();
    });
    t.ok(G.qr === 'wss://my.relay.test:8884/mqtt' && G.qr0, `📱 기기 분리 QR 이 예비 중계를 함께 싣는다(${G.qr})`);
    t.ok(G.mem === 'wss://from.qr.test/mqtt' && !G.memLs && G.after === '', 'QR 로 받은 예비 중계는 그 창에서만(기기에 저장하지 않는다)');
    t.ok(G.bad.lvl === 'bad' && /안 됨/.test(G.bad.txt), `어느 중계에도 못 이으면 빨강(${G.bad.txt})`);

    // ── 7 지우기 — 공개 중계 셋으로 돌아간다 ──
    await page.evaluate(() => { lsSet(RTC_RELAY_KEY, 'wss://my.relay.test:8884/mqtt'); relayOpen(false); relayOpen(true); });
    await page.click('#relay-wrap [data-rl="clear"]');
    const H = await page.evaluate(() => ({ ls: lsGet(RTC_RELAY_KEY), urls: rtcMqttUrls().join() === RTC_MQTT_URLS.join(), inp: document.querySelector('#relay-wrap [data-rlv="url"]').value }));
    t.ok(!H.ls && H.urls && H.inp === '', '지우기 — 예비 중계를 빼고 공개 중계 셋으로');
  } finally {
    await page.evaluate(() => {
      try { window.__L.close(); } catch (e) { /* 없음 */ }
      window.__wsAllBad = false; window.WebSocket = window.__realWS; lsDel(RTC_RELAY_KEY); rtcRelayMem('');
      try { relayOpen(false); } catch (e) { /* 없음 */ }
      try { rdStop(); const w = document.getElementById('rd-wrap'); if (w) w.style.display = 'none'; } catch (e) { /* 없음 */ }
    }).catch(() => {});
    await frames(page, 1);
  }
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
