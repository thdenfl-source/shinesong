// FCP SIMPLE — 실기 AFCS 조작 패널 모양 FCP(07-sim.js) + UPLIM 오른쪽 사용자 기능 영역. 옛 FCP 줄은 모두 없앴다(SIMPLE/FULL 구분 없음).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from '../lib/env.mjs';
export const name = 'FCP SIMPLE';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const bar = document.querySelector('#pfd-wrap .ctrl-bar');
    const vis = el => !!el && getComputedStyle(el).display !== 'none' && el.offsetParent !== null;
    const turn = (k, side) => { const el = document.querySelector(`#fcp-simple [data-k="${k}"] .fks-${side}`); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); };
    const o = {};
    // 옛 FCP 줄 · SIMPLE/FULL 탭은 없다 — FCP 는 이 패널 하나
    o.fullRows = !bar.querySelector('.ctrl-sub-row') && !document.getElementById('fcps-tog') && vis(document.getElementById('fcp-simple'))
      && !document.getElementById('spd-up') && !document.getElementById('sw-display') && !document.getElementById('obs-btn') && !document.getElementById('wdir-up');
    o.lbls = [...document.querySelectorAll('#fcp-simple .fks-main .fks-lbl')].map(e => e.textContent.trim()).filter(x => x && x !== ' ').join(',');
    // UPLIM 오른쪽 — 구분선 + 사용자 기능(바람 노브 · RNP · SIM SPD · 인터셉트 · 트림 · FORCE TRIM · G/A · GSPD · 페달)
    const x = document.querySelector('#fcp-simple .fks-x');
    o.xDiv = !!document.querySelector('#fcp-simple .fks-div2');
    o.x = ['[data-k="wdir"]', '[data-k="wspd"]', '#rnp-1', '#simspd-8', '#coll-up', '#trim-pad', '#force-trim-btn', '#ga-btn', '#gspd-btn', '#ped-l']
      .filter(sel => !x.querySelector(sel));
    o.noIcpt = !document.getElementById('icpt-btn');
    const r1 = x.querySelector('.fks-xr1'), r2 = x.querySelector('.fks-xr2');
    o.rows = { up: ['#force-trim-btn', '#ga-btn', '#gspd-btn', '#rnp-1', '#simspd-1'].every(q => r1.querySelector(q)),
               dn: ['#coll-up', '#trim-pad', '#ped-l'].every(q => r2.querySelector(q)) };
    const wd0 = windDir; turn('wdir', 'up'); o.wdir = (windDir - wd0 + 360) % 360; windDir = wd0;
    const ws0 = windSpd; turn('wspd', 'up'); o.wspd = windSpd - ws0; windSpd = ws0;
    // 노브 — 돌리면 지금 FCP 와 같은 값이 움직인다
    const hdg0 = selHdg; turn('hdg', 'up'); o.hdg = (selHdg - hdg0 + 360) % 360;
    const alt0 = altaSelGet(); turn('alta', 'up'); o.alt = altaSel - alt0;   // ALT.A 노브는 목표 고도만 고른다
    fcpPre.crht = true; selCrht = 500; const crht0 = selCrht; turn('crht', 'dn'); o.crht = selCrht - crht0; fcpPre.crht = false;   // (고르는 중 — 기준만 옮긴다)
    const hht0 = selHht; turn('hht', 'up'); o.hht = selHht - hht0;
    window._qnhHpa = 1013; turn('baro', 'up'); o.baro = window._qnhHpa;
    document.querySelector('#fcp-simple [data-k="baro"] .fks-push').click(); o.std = window._qnhHpa;
    // IN 으로 볼 때 — STD 는 29.92, 돌리면 0.01 inHg 씩
    pfdBaroUnit = 'IN'; fcpsSync(); o.stdIn = document.getElementById('fks-baro').textContent;
    const seen = [], orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (tx, ...a) { seen.push(String(tx)); return orig.call(this, tx, ...a); };
    try { drawPFD(); } finally { CanvasRenderingContext2D.prototype.fillText = orig; }
    o.pfdIn = seen.find(x => / IN$/.test(x)) || '';
    turn('baro', 'up'); fcpsSync(); o.inStep = document.getElementById('fks-baro').textContent;
    pfdBaroUnit = 'HPA'; window._qnhHpa = 1013.25;
    // 누름 · 버튼
    altHoldOn = false; document.getElementById('fks-alt').click(); o.altBtn = altHoldOn;
    fcpsSync(); o.altLit = document.getElementById('fks-alt').classList.contains('on');
    const nav0 = navApOn; document.getElementById('fks-navd').click(); o.navd = navApOn !== nav0 || navArmed; if (navApOn !== nav0) toggleNavAp(); navArmed = false;   // 조건 밖이면 무장
    o.uplimOff = !document.querySelector('#fcp-simple [data-k="uplim"]').classList.contains('fks-none') && !!document.querySelector('#fcp-simple [data-k="dh"] .fks-push[data-act="altLimSrc"]');
    window._qnhHpa = window._qnhAct; baroManual = false;   // BARO 를 실제 기압으로 되돌린다(고도계 = 참고도)
    // CRS · HDG 숫자는 자북(PFD 칸과 같다) — 안의 값(vorObsCrs · selHdg)은 진방위
    { const ns = navSrc, vc = vorObsCrs, sh = selHdg; navSrc = 'NAV1'; vorObsCrs = toTrue(90); selHdg = toTrue(270); fcpsSync();
      o.crsMag = document.getElementById('fks-crs').textContent; o.hdgMag = document.getElementById('fks-hdg').textContent; o.var = Math.round(toMag(0));
      navSrc = ns; vorObsCrs = vc; selHdg = sh; fcpsSync(); }
    return o;
  });
  t.ok(r.crsMag === '090°' && r.hdgMag === '270°', `CRS · HDG 숫자는 자북 — CRS ${r.crsMag} · HDG ${r.hdgMag} (편차 ${r.var}°)`);
  t.ok(r.fullRows, '옛 FCP 줄 · SIMPLE/FULL 탭 · OBS/NAV · WDIR/WSPD ▲▼ · STOP WATCH 는 없다 — FCP 는 이 패널 하나');
  t.ok(r.xDiv && r.x.length === 0, `UPLIM 오른쪽 구분선 + 바람 노브 · RNP · SIM SPD · 트림 · FORCE TRIM · G/A · GSPD · 페달 (빠짐: ${r.x.join(',') || '없음'})`);
  t.ok(r.noIcpt && r.rows.up && r.rows.dn, '인터셉트 버튼은 없다 · 윗줄 RNP · SIM SPD · FORCE TRIM · G/A · GSPD / 아랫줄 COLLECTIVE TRIM · 4-WAY TRIM · 페달');
  t.ok(r.wdir === 5 && r.wspd === 1, `WIND DIR 노브 +5° · WIND SPD 노브 +1kt (${r.wdir} · ${r.wspd})`);
  t.eq(r.lbls, 'IAS,HDG,VS,ALT.A,ALT,CR.HT,FLY/PAUSE,NAVD CPL,G/A,T-DOWN,T.D.HOV,H.HT,BARO,UPLIM,CRS,DH', '사진의 배치(위 · 아래 ① FLY/PAUSE · ③ G/A · 오른쪽 BARO/UPLIM · CRS/DH)');
  t.ok(r.hdg === 1 && r.alt === 100 && r.crht === -10 && r.hht === 10, `노브를 돌리면 HDG +1 · ALT.A +100 · CR.HT −10 · H.HT +10 (${r.hdg} · ${r.alt} · ${r.crht} · ${r.hht})`);
  t.ok(r.baro === 1014 && r.std === 1013.25, `BARO — 돌리면 1 hPa, 누르면 STD 1013.25 hPa (${r.baro} → ${r.std})`);
  t.ok(r.stdIn === '29.92' && r.pfdIn === '29.92 IN' && r.inStep === '29.93', `IN 으로 보면 STD 29.92 · PFD 29.92 IN · 돌리면 0.01 (${r.stdIn} · ${r.pfdIn} · ${r.inStep})`);
  t.ok(r.altBtn && r.altLit, 'ALT 버튼 — ALT 유지가 걸리고 녹색으로 켜진다');
  t.ok(r.navd, 'NAVD CPL — NAV 결합(조건 밖이면 무장)');
  t.ok(r.uplimOff, 'UPLIM · DH — 고도 경고 노브(누르면 RA ⇄ BARO)');

  // ── 직접 만든 FCP 패널(아두이노 · USB 시리얼 — 13b-fcpser.js) ──
  // 장치를 꽂을 수 없으므로 아두이노가 보내는 줄을 fcpSerLine · fcpSerFeed 에 바로 넣는다
  const h = await page.evaluate(() => {
    const o = {};
    const hdg0 = selHdg; o.hdgOk = fcpSerLine('ENC,HDG,+3'); o.hdg = (selHdg - hdg0 + 360) % 360;
    const alt0 = altaSelGet(); fcpSerLine('ENC,ALTA,+2'); fcpSerLine('ENC,ALT.A,+1'); o.alt = altaSel - alt0;   // 이름은 점을 가리지 않는다
    const hht0 = selHht; fcpSerLine('ENC,E6,+2'); o.hht = selHht - hht0;              // 처음 아두이노 코드의 E6 = H.HT
    window._qnhHpa = 1013; fcpSerLine('ENC,BARO,-3'); o.baro = window._qnhHpa;
    // 줄 중간에서 끊겨 와도 · 한 번에 여러 줄이 와도
    const hdg1 = selHdg; o.n = [fcpSerFeed('EN'), fcpSerFeed('C,HDG,+1\nENC,H'), fcpSerFeed('DG,+1\n')]; o.feed = (selHdg - hdg1 + 360) % 360;
    // 노브 누름 · 버튼 — 누를 때만(뗄 때는 그대로)
    fcpSerLine('PUSH,BARO,1'); o.std = window._qnhHpa; fcpSerLine('PUSH,BARO,0'); o.std2 = window._qnhHpa;
    altHoldOn = false; fcpSerLine('BTN,ALT,1'); o.alt1 = altHoldOn; fcpSerLine('BTN,ALT,0'); o.alt2 = altHoldOn;
    fcpsSync(); o.altLit = document.getElementById('fks-alt').classList.contains('on');
    if (altHoldOn) toggleAltHold();
    // 아래 줄 ① B1 = FLY/PAUSE · ③ B2 = G/A — 누르면 화면 버튼과 같고, 화면 칸도 켜진다
    const run0 = S.running; o.fly = fcpSerLine('BTN,B1,1') && S.running === !run0; fcpSerLine('BTN,B1,0'); o.fly0 = S.running === !run0;
    fcpsSync(); o.flyLit = document.getElementById('fks-b1').classList.contains('on') === S.running;
    o.fly2 = fcpSerLine('BTN,FLY,1') && S.running === run0;                             // 이름 FLY 도 알아듣는다
    let ga = 0; const tab = APP_ACT.gaEngage ? APP_ACT : CDU_ACT, ga0 = tab.gaEngage; tab.gaEngage = () => { ga++; };
    o.ga = fcpSerLine('BTN,B2,1') && fcpSerLine('BTN,GA,1') && fcpSerLine('BTN,B2,0') && ga === 2; tab.gaEngage = ga0;
    o.gaClick = !!document.querySelector('#fks-b2[data-act="gaEngage"]') && !!document.querySelector('#fks-b1[data-act="toggleSim"]');
    o.blank = fcpSerLine('BTN,ZZ,1');                                                  // 모르는 버튼 — 할 일 없음
    o.junk = [fcpSerLine('ENC,XYZ,+1'), fcpSerLine('hello'), fcpSerLine('')];
    FCPSER.ready = false; o.ready = fcpSerLine('READREADY') && FCPSER.ready;          // 보내다 다시 시작하면 앞 조각이 붙는다
    window._qnhHpa = window._qnhAct; baroManual = false;
    // 조종장치 화면 — 연결 줄 · 열려 있으면 받은 신호가 그 자리에서 바뀐다
    selectPanel('right', 'cdu', true); switchMode('CONTROLS');
    const el = document.getElementById('mainContentArea'), st = fcpSerStatus();
    const pick = el.querySelector('[data-act="fcpSerPick"]');
    o.row = !!pick && pick.innerText.includes('FCP 패널') && (st.supported ? !pick.innerText.includes('못 씀') : pick.innerText.includes('못 씀'));
    FCPSER.port = {}; FCPSER.dev = 'Arduino (2341:0042)'; switchMode('CONTROLS');
    o.drop = !!el.querySelector('[data-act="fcpSerDrop"]');
    fcpSerFeed('ENC,HDG,+1\n'); o.live = document.getElementById('fcpser-st').textContent;
    fcpSerLine('ENC,HDG,-1');
    FCPSER.port = null; FCPSER.dev = ''; switchMode('HOME');
    return o;
  });
  t.ok(h.hdgOk && h.hdg === 3 && h.alt === 300 && h.hht === 20 && h.baro === 1010,
    `패널 노브 n 칸 = 화면 노브 n 번 — HDG +3 · ALT.A +300 · H.HT +20 · BARO 1010 (${h.hdg} · ${h.alt} · ${h.hht} · ${h.baro})`);
  t.ok(h.feed === 2 && h.n.join(',') === '0,1,1', `줄이 끊겨 와도 한 줄씩 처리한다 (HDG +${h.feed} · ${h.n})`);
  t.ok(h.std === 1013.25 && h.std2 === 1013.25, 'BARO 노브 누름 = STD · 뗄 때는 그대로');
  t.ok(h.alt1 && h.alt2 && h.altLit, 'ALT 버튼 — 누르면 ALT 유지 · 뗄 때 다시 풀리지 않는다 · 화면 ALT 도 켜진다');
  t.ok(h.fly && h.fly0 && h.flyLit && h.fly2, `아래 줄 ① FLY/PAUSE — 누르면 시뮬 시작/멈춤 · 뗄 때 그대로 · 칸이 켜진다 (${h.fly} ${h.fly0} ${h.flyLit} ${h.fly2})`);
  t.ok(h.ga && h.gaClick, `아래 줄 ③ G/A — 패널 B2 · GA 이름 모두 복행 · 화면 칸도 눌린다 (${h.ga} ${h.gaClick})`);
  t.ok(!h.blank && h.junk.every(x => !x) && h.ready, '모르는 버튼 · 모르는 이름 · 깨진 줄은 무시 · READY 를 알아본다');
  t.ok(h.row && h.drop && /받은 신호 \d+ · 마지막 ENC,HDG,\+1/.test(h.live), `조종장치 화면에 FCP 패널 연결 · 해제 — 받은 신호가 바로 보인다 (${h.live})`);

  // ── 패널 코드 올리기(STK500v2 · 13b-fcpser.js FCPSTK) — 메가 부트로더처럼 대답하는 가짜 포트에 올려 본다 ──
  const ino = fs.readFileSync(path.join(ROOT, 'docs/fcp_panel/fcp_panel.ino'), 'utf8');
  const sha = crypto.createHash('sha256').update(ino).digest('hex');
  const fw = await page.evaluate(async () => {
    const o = {};
    // 가짜 메가: 9600 이면 앱(READY) · 115200 + DTR 리셋이면 부트로더(STK500v2 — 대답 앞에 잡음 · 두 조각으로 나눠 보낸다)
    const mega = (opt = {}) => {
      const flash = new Uint8Array(262144).fill(0xff), sig = opt.sig || [0x1E, 0x98, 0x01];
      const st = { baud: 0, boot: false, dtr: [], resets: 0, addr: 0, ign: 0, ignored: 0, opens: 0, left: false, ctrl: null };
      const send = b => { try { if (st.ctrl) st.ctrl.enqueue(new Uint8Array(b)); } catch (e) { /* 닫힘 */ } };
      const reply = (seq, body) => {
        const f = [0x1B, seq, body.length >> 8, body.length & 0xff, 0x0E, ...body];
        f.push(f.reduce((x, b) => x ^ b, 0));
        setTimeout(() => { send([0x00, 0x21, 0x1B]); send(f.slice(0, 4)); send(f.slice(4)); }, 1);
      };
      const onWrite = c => {
        if (st.baud !== 115200 || !st.boot || opt.dead) return;
        const n = (c[2] << 8) | c[3];
        if (c[0] !== 0x1B || c[4] !== 0x0E || c.length !== n + 6 || c.reduce((x, b) => x ^ b, 0) !== 0) return;
        const seq = c[1], b = [...c.slice(5, 5 + n)];
        if (b[0] === 0x01) { if (st.ign > 0) { st.ign--; st.ignored++; return; } reply(seq, [0x01, 0, 8, ...[...'AVRISP_2'].map(ch => ch.charCodeAt(0))]); }
        else if (b[0] === 0x1B) reply(seq, [0x1B, 0, sig[b[4]], 0]);
        else if (b[0] === 0x10) reply(seq, [0x10, 0]);
        else if (b[0] === 0x06) { st.addr = (((b[1] & 0x7f) << 24) | (b[2] << 16) | (b[3] << 8) | b[4]) * 2; reply(seq, [0x06, 0]); }
        else if (b[0] === 0x13) { const k = (b[1] << 8) | b[2]; flash.set(b.slice(10, 10 + k), st.addr); st.addr += k; reply(seq, [0x13, 0]); }
        else if (b[0] === 0x14) {
          const k = (b[1] << 8) | b[2], d = [...flash.slice(st.addr, st.addr + k)];
          if (opt.badRead) d[7] ^= 0xff;
          st.addr += k; reply(seq, [0x14, 0, ...d, 0]);
        } else if (b[0] === 0x11) { st.boot = false; st.left = true; reply(seq, [0x11, 0]); }
      };
      const port = {
        readable: null, writable: null, st, flash,
        getInfo: () => ({ usbVendorId: 0x2341, usbProductId: 0x0042 }),
        async open(op) {
          if (port.readable) throw new DOMException('열려 있음', 'InvalidStateError');
          if (opt.busy) throw new DOMException('다른 프로그램이 씀', 'NetworkError');
          st.baud = op.baudRate; st.opens++; st.boot = false;
          port.readable = new ReadableStream({ start(c) { st.ctrl = c; }, cancel() { st.ctrl = null; } });
          port.writable = new WritableStream({ write(c) { onWrite(c); } });
          if (st.baud === 9600) setTimeout(() => send([...'READY\r\n'].map(ch => ch.charCodeAt(0))), 5);
        },
        async close() {
          if (port.readable.locked || port.writable.locked) throw new TypeError('잠겨 있음');
          port.readable = null; port.writable = null; st.ctrl = null;
        },
        async setSignals(s) {
          const prev = st.dtr[st.dtr.length - 1]; st.dtr.push(s.dataTerminalReady);
          if (s.dataTerminalReady && prev === false) { st.boot = true; st.resets++; st.ign = opt.sleepy || 0; }
        },
      };
      return port;
    };
    const img = FCPSTK.image(FCPFW.hex);
    o.img = { len: img.length, head: [img[0], img[1]].map(x => x.toString(16)).join(' '), page: img.length % 256 === 0 };
    // 틀 — 만들고 · 잡음 · 깨진 틀을 건너 꺼낸다
    const fr = [...FCPSTK.frame(5, [0x01])], bad = [...FCPSTK.frame(6, [0x02, 0])]; bad[bad.length - 1] ^= 1;
    const buf = [0x55, 0x1B, ...bad, 0x00, ...fr.slice(0, 3)], first = FCPSTK.take(buf);
    buf.push(...fr.slice(3)); const second = FCPSTK.take(buf);
    o.frame = fr.join(',') === '27,5,0,1,14,1,' + (27 ^ 5 ^ 0 ^ 1 ^ 14 ^ 1) && first === null && second && second.seq === 5 && second.body.join() === '1' && !buf.length;
    // HEX 읽기 — 검사합이 틀리거나 메가 자리를 넘으면 거절
    const err = h => { try { FCPSTK.image(h); return ''; } catch (e) { return e.message; } };
    const rec = (a, type, d) => { const b = [d.length, a >> 8, a & 0xff, type, ...d]; b.push((256 - (b.reduce((x, y) => x + y, 0) & 0xff)) & 0xff);
      return ':' + b.map(x => x.toString(16).padStart(2, '0').toUpperCase()).join(''); };
    o.hexBad = [err(':0400000001020304F1'), err(rec(0, 4, [0, 3]) + '\n' + rec(0xE000, 0, [1, 2, 3, 4])), err(''),
                err(rec(0, 0, [0x0C, 0x94]) + '\n' + rec(0, 1, []))];   // 마지막은 바른 HEX(빈 글 = 됨)
    // 올리기 — 부트로더가 처음 두 번은 아직 깨지 않아 대답이 없다(다시 인사)
    const m = mega({ sleepy: 2 }), steps = [];
    const r = await FCPSTK.flashPort(m, img, (msg, pct) => steps.push(pct));
    o.flash = { ok: r.bytes === img.length, same: img.every((b, i) => m.flash[i] === b), rest: m.flash[img.length] === 0xff,
                ignored: m.st.ignored, resets: m.st.resets, baud: m.st.baud, left: m.st.left, closed: !m.readable,
                pct: steps[steps.length - 1], mono: steps.every((p, i) => !i || p >= steps[i - 1]) };
    // 실패 — 까닭을 알려 주고 포트는 닫는다
    const fail = async opt => { const p = mega(opt); try { await FCPSTK.flashPort(p, img); return 'ok?'; } catch (e) { return (p.readable ? '안 닫힘 ' : '') + e.message; } };
    o.fail = { sig: await fail({ sig: [0x1E, 0x95, 0x0F] }), verify: await fail({ badRead: true }), busy: await fail({ busy: true }), dead: await fail({ dead: true }) };
    // 화면 — 연결된 패널(가짜)에 '패널 코드 올리기' → 확인 → 올린 뒤 9600 으로 다시 이어 READY
    selectPanel('right', 'cdu', true); switchMode('CONTROLS');
    const el = document.getElementById('mainContentArea');
    o.rows = ['fcpFwFlash', 'fcpFwDownload'].every(a => el.querySelector(`[data-act="${a}"]`)) && !!document.getElementById('fcpfw-st');
    o.supported = fcpSerStatus().supported;
    let fake = null;
    if (o.supported) {
      fake = mega({ sleepy: 1 });
      await _fcpSerOpen(fake);
      const go = fcpFwFlash();
      const ok = await new Promise(res => { const t0 = Date.now(); (function look() { const b = document.querySelector('.ui-dlg-ok'); if (b) { b.click(); res(true); } else if (Date.now() - t0 > 3000) res(false); else setTimeout(look, 20); })(); });
      o.ui = { dlg: ok, ret: await go, fw: FCPSER.fw && FCPSER.fw.msg, same: img.every((b, i) => fake.flash[i] === b), port: FCPSER.port === fake,
               baud: fake.st.baud, opens: fake.st.opens };
      await new Promise(res => { const t0 = Date.now(); (function look() { if (FCPSER.ready || Date.now() - t0 > 2000) res(); else setTimeout(look, 20); })(); });
      o.ui.ready = FCPSER.ready;
      o.ui.st = document.getElementById('fcpfw-st').textContent;
      await _fcpSerClose();
    }
    FCPSER.fw = null; FCPSER.err = ''; switchMode('HOME');
    o.src = FCPFW.src; o.sha = FCPFW.sha256; o.bytes = FCPFW.bytes; o.board = FCPFW.board;
    return o;
  });
  t.ok(fw.sha === sha && fw.src === ino, `패널 코드(HEX)가 docs/fcp_panel/fcp_panel.ino 로 구운 것이다 — .ino 를 고쳤으면 node tools/build-fcp-fw.mjs (sha ${fw.sha.slice(0, 8)} · 파일 ${sha.slice(0, 8)})`);
  t.ok(fw.board === 'Arduino Mega 2560' && fw.img.head === 'c 94' && fw.img.page && fw.img.len >= fw.bytes && fw.img.len - fw.bytes < 256,
    `HEX → 메가 2560 이미지(첫 명령 JMP · 256 바이트 쪽 · ${fw.bytes} → ${fw.img.len} 바이트)`);
  t.ok(fw.frame, 'STK500v2 틀 — 만들기 · 잡음과 깨진 틀을 건너 꺼내기 · 덜 온 틀은 기다린다');
  t.ok(/검사합/.test(fw.hexBad[0]) && /자리를 넘/.test(fw.hexBad[1]) && /비었/.test(fw.hexBad[2]) && fw.hexBad[3] === '',
    `HEX 검사 — 검사합 · 메가 자리(부트로더 앞까지) · 빈 HEX 를 거절 (${fw.hexBad.join(' / ')})`);
  t.ok(fw.flash.ok && fw.flash.same && fw.flash.rest && fw.flash.ignored === 2 && fw.flash.resets === 1 && fw.flash.baud === 115200 && fw.flash.left && fw.flash.closed,
    `부트로더에 올리기 — 리셋 · 늦게 깨도 다시 인사 · 쓴 것을 다시 읽어 맞춤 · 끝내고 포트 닫음 (${JSON.stringify(fw.flash)})`);
  t.ok(fw.flash.pct === 100 && fw.flash.mono, '진행 0 → 100% 로만 늘어난다');
  t.ok(/메가 2560 이 아닙니다\(칩 서명 1e 95 0f\)/.test(fw.fail.sig) && /다시 읽어 보니 값이 다릅니다/.test(fw.fail.verify) && /포트를 열 수 없습니다/.test(fw.fail.busy) && /응답하지 않습니다/.test(fw.fail.dead),
    `실패하면 까닭 — 다른 칩 · 다시 읽기 다름 · 포트 쓰는 중 · 응답 없음 (${Object.values(fw.fail).map(x => x.slice(0, 22)).join(' / ')})`);
  t.ok(fw.rows, '조종장치 화면 — 패널 코드 올리기 · 코드 받기(.ino · HEX)');
  if (fw.supported) {
    t.ok(fw.ui.dlg && fw.ui.ret && fw.ui.same && fw.ui.port && fw.ui.baud === 9600 && fw.ui.ready && /다 올렸습니다/.test(fw.ui.st),
      `화면에서 올리기 — 확인 → 올림 → 9600 으로 다시 이어 READY (${JSON.stringify(fw.ui)})`);
  } else t.ok(true, '이 브라우저에는 Web Serial 이 없어 화면 흐름은 건너뜀(올리기 자체는 위에서 확인)');
}
