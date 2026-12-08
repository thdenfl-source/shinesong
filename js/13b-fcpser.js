// ─────────────────────────────────────────────────────────────
// 13b-fcpser.js — 직접 만든 FCP 패널(아두이노 메가 · USB) 잇기(Web Serial)
//
// 실물 패널은 FCP SIMPLE(07b-fcp.js)과 배치가 같다 — 노브 10개(IAS · HDG · VS · ALT.A · CR.HT · H.HT ·
// BARO · UPLIM · CRS · DH)와 사각 버튼 6개(ALT · 빈칸 · NAVD CPL · 빈칸 · T-DOWN · T.D.HOV).
// 아두이노가 USB 시리얼(9600)로 한 줄씩 보낸다:
//   ENC,이름,+n / -n   노브를 n 칸 돌렸다(시계 +) — FCP SIMPLE 노브 ‹ › 를 n 번 누른 것과 같다
//   PUSH,이름,1 / 0    노브 누름 / 뗌 — 누를 때 FCP SIMPLE 노브 가운데 누름과 같다
//   BTN,이름,1 / 0     사각 버튼 누름 / 뗌 — 누를 때 FCP SIMPLE 버튼과 같다
//   READY              보드가 막 켜졌다(포트를 열면 메가가 다시 시작한다)
// 이름은 대소문자 · 점 · 줄표를 가리지 않는다(ALT.A = ALTA = alta). 기능은 FCPS_KNOBS · FCPS_BTNS 를 그대로 따른다.
// 한 번 허락한 포트는 권한이 남는다 — 다음에 열 때 · USB 를 다시 꽂을 때 저절로 다시 잇는다('해제'를 누르면 잇지 않는다).
// ─────────────────────────────────────────────────────────────

const FCPSER_BAUD = 9600;
// 아두이노 이름 → FCP SIMPLE 키(대문자 · 점 · 줄표 · 칸을 뺀 뒤) — 처음 나눠 준 아두이노 코드의 E6 은 H.HT 다
const FCPSER_ALIAS = { e6: 'hht', navdcpl: 'navd', tdhov: 'tdh' };
const FCPSER_WHY_MSG = {
  IOS: '아이패드 · 아이폰은 모두 사파리(WebKit) 엔진이라 USB 시리얼(Web Serial)이 없습니다 — 맥 · 윈도우의 크롬 · 엣지에서 쓰십시오.',
  INSECURE: 'https 로 열어야 FCP 패널을 이을 수 있습니다.',
  BROWSER: '이 브라우저는 USB 시리얼(Web Serial)을 지원하지 않습니다 — 크롬 · 엣지를 쓰십시오.',
};

// 연결 상태 — port: 열려 있는 SerialPort · buf: 줄바꿈이 오기 전까지 모은 글자 · count · last: 받은 줄 수 · 마지막 줄(진단) ·
//   ready: READY 를 받았는가 · err: 마지막 문제 · dev: 장치 이름
const FCPSER = { port: null, reader: null, buf: '', count: 0, last: '', ready: false, err: '', dev: '' };

function _fcpSerKey(s) {
  const k = String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return FCPSER_ALIAS[k] || k;
}
// 노브 n 칸 — FCP SIMPLE 노브 한 칸(rot)의 n 배
function _fcpSerTurn(k, n) {
  const d = FCPS_KNOBS[k];
  if (!d || !d.rot || !n) return false;
  const [f, step] = d.rot;
  if (f === 'baro') fcpsBaro(step * n); else applyDelta(f, step * n);
  fcpsSync();
  return true;
}
// [액션 이름, 인자…] — 화면 버튼(data-act)과 같은 레지스트리에서 찾아 부른다
function _fcpSerAct(p) {
  if (!p || !p[0]) return false;
  const fn = _actLookup(p[0], APP_ACT, CDU_ACT);
  if (typeof fn !== 'function') return false;
  fn(...p.slice(1));
  fcpsSync();
  return true;
}
// 한 줄 — 알아듣고 처리했으면 true
function fcpSerLine(line) {
  const s = String(line || '').trim();
  if (!s) return false;
  FCPSER.count++; FCPSER.last = s.slice(0, 40);
  // 보내던 중 보드가 다시 시작하면 앞 조각이 붙는다(READREADY) — 끝이 READY 면 준비된 것
  if (/READY$/.test(s)) { FCPSER.ready = true; return true; }
  const [type, name, val] = s.split(',');
  const k = _fcpSerKey(name), n = parseInt(val, 10);
  if (!Number.isFinite(n)) return false;
  try {
    if (type === 'ENC') return _fcpSerTurn(k, n);
    const knob = FCPS_KNOBS[k], btn = FCPS_BTNS[k];
    if (type === 'PUSH') return n === 1 ? _fcpSerAct(knob && knob.push) : !!knob;   // 뗄 때는 할 일이 없다
    if (type === 'BTN') return n === 1 ? _fcpSerAct(btn && [btn.act]) : !!btn;
  } catch (e) { _swallow(e); }
  return false;
}
// 받은 글자 — 줄 단위로 끊어 fcpSerLine 에 넘긴다(한 번에 여러 줄 · 줄 중간에서 끊겨 와도 된다)
function fcpSerFeed(txt) {
  FCPSER.buf += String(txt || '');
  if (FCPSER.buf.length > 4096) FCPSER.buf = FCPSER.buf.slice(-256);   // 줄바꿈 없이 쌓이면(속도가 다를 때 등) 버린다
  const lines = FCPSER.buf.split('\n');
  FCPSER.buf = lines.pop();
  let n = 0;
  lines.forEach(l => { if (fcpSerLine(l)) n++; });
  if (lines.length) _fcpSerLive();
  return n;
}

function fcpSerWhy() {
  if (navigator.serial && navigator.serial.requestPort) return '';
  if (joyIsIos(navigator.userAgent, navigator.maxTouchPoints, navigator.platform)) return 'IOS';
  if (!window.isSecureContext) return 'INSECURE';
  return 'BROWSER';
}
function fcpSerStatus() {
  const why = fcpSerWhy();
  return { supported: !why, why, msg: why ? FCPSER_WHY_MSG[why] : '', open: !!FCPSER.port, ready: FCPSER.ready,
           count: FCPSER.count, last: FCPSER.last, name: FCPSER.dev, err: FCPSER.err };
}
function _fcpSerPortName(port) {
  const i = (port && port.getInfo && port.getInfo()) || {};
  const hex = x => (x || 0).toString(16).padStart(4, '0');
  const nm = (i.usbVendorId === 0x2341 || i.usbVendorId === 0x2a03) ? 'Arduino' : 'USB 시리얼';
  return i.usbVendorId != null ? `${nm} (${hex(i.usbVendorId)}:${hex(i.usbProductId)})` : nm;
}

async function _fcpSerOpen(port) {
  if (!port || FCPSER.port) return false;
  try { await port.open({ baudRate: FCPSER_BAUD }); }
  catch (e) {
    _swallow(e);
    FCPSER.err = '포트를 열 수 없습니다 — 아두이노 IDE 의 시리얼 모니터가 켜져 있으면 닫고 다시 누르십시오';
    return false;
  }
  FCPSER.port = port; FCPSER.err = ''; FCPSER.ready = false; FCPSER.count = 0; FCPSER.last = ''; FCPSER.buf = '';
  FCPSER.dev = _fcpSerPortName(port);
  _fcpSerLoop(port);
  return true;
}
// 읽기 — 통신 오류(넘침 등)면 새로 읽고, 장치가 빠지면(readable 이 없어짐) 닫는다
async function _fcpSerLoop(port) {
  const dec = new TextDecoder();
  let errs = 0;
  while (FCPSER.port === port && port.readable && errs < 5) {
    let rd;
    try { rd = port.readable.getReader(); } catch (e) { _swallow(e); break; }
    FCPSER.reader = rd;
    try {
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        if (value && value.length) { fcpSerFeed(dec.decode(value, { stream: true })); errs = 0; }
      }
    } catch (e) { _swallow(e); errs++; }
    finally { try { rd.releaseLock(); } catch (e) { _swallow(e); } }
  }
  if (FCPSER.port === port) {      // 사용자가 해제한 게 아니다 — 빠졌거나 오류
    await _fcpSerClose();
    FCPSER.err = '연결이 끊겼습니다 — USB 를 다시 꽂으면 저절로 이어집니다';
    _fcpSerUi();
  }
}
async function _fcpSerClose() {
  const port = FCPSER.port, rd = FCPSER.reader;
  FCPSER.port = null; FCPSER.reader = null; FCPSER.ready = false; FCPSER.buf = '';
  try { if (rd) { await rd.cancel(); rd.releaseLock(); } } catch (e) { _swallow(e); }
  try { if (port) await port.close(); } catch (e) { _swallow(e); }
}

// 조종장치 화면의 '연결' — 브라우저의 포트 선택 창을 띄운다(누름이 있어야 뜬다)
async function fcpSerPick() {
  const s = fcpSerStatus();
  if (!s.supported) { uiAlert(s.msg); return false; }
  if (FCPSER.port) { _fcpSerUi(); return true; }
  let port = null;
  try { port = await navigator.serial.requestPort(); }
  catch (e) { if (!e || e.name !== 'NotFoundError') _swallow(e); return false; }   // NotFoundError — 고르지 않고 닫음
  lsDel('fcpSerOff');
  const ok = await _fcpSerOpen(port);
  _fcpSerUi();
  return ok;
}
// '해제' — 포트를 닫고, 다음부터 저절로 잇지 않는다(아두이노 IDE 로 코드를 올릴 때)
async function fcpSerDrop() {
  lsSet('fcpSerOff', '1');
  await _fcpSerClose();
  FCPSER.err = '';
  _fcpSerUi();
}

// ── 조종장치 화면(09g-cdu-cl-ctl.js renderControlsScreen)의 한 줄 ──
function _fcpSerStText(s) {
  if (!s.supported) return [s.msg, '#5a6673'];
  if (s.open) return s.count ? [`연결됨 — ${s.name} · 받은 신호 ${s.count} · 마지막 ${s.last}`, '#00ff88']
                             : [`${s.name} 을(를) 열었습니다 — 노브를 돌리거나 눌러 보십시오`, '#ffcc44'];
  if (s.err) return [s.err, '#ff8877'];
  return ['직접 만든 FCP 패널(아두이노)을 USB 로 꽂고 누르십시오 — 노브 · 버튼이 화면 FCP 와 똑같이 움직입니다', '#567'];
}
function fcpSerRow() {
  const s = fcpSerStatus(), [t, c] = _fcpSerStText(s);
  return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">` +
    `<div data-act="fcpSerPick" style="flex:1;padding:9px 10px;border:1px solid ${s.open ? '#00e5ff66' : (s.supported ? '#2a4a5a' : '#232a33')};` +
    `border-radius:5px;background:${s.supported ? '#0a1620' : '#0c1014'};cursor:pointer;">` +
    `<div style="color:${s.supported ? '#8ac6ff' : '#5a6673'};font-size:12px;font-weight:bold;">` +
    `🎛 FCP 패널 연결 (아두이노 · USB)${s.supported ? '' : ' — 이 기기에서는 못 씀'}</div>` +
    `<div id="fcpser-st" style="color:${c};font-size:9px;margin-top:2px;line-height:1.4;">${escHtml(t)}</div></div>` +
    (s.open ? `<div data-act="fcpSerDrop" style="flex:0 0 auto;color:#ff8877;font-size:9px;border:1px solid #5a2a2a;` +
              `border-radius:3px;padding:5px 9px;cursor:pointer;">해제</div>` : '') + `</div>`;
}
// 받은 신호 수 · 마지막 줄은 화면을 다시 그리지 않고 그 칸만 고친다
function _fcpSerLive() {
  const el = document.getElementById('fcpser-st');
  if (!el) return;
  const [t, c] = _fcpSerStText(fcpSerStatus());
  domSet(el, 'text', t); domSet(el, 'color', c);
}
function _fcpSerUi() {
  try { if (currentMode === 'CONTROLS') switchMode('CONTROLS'); } catch (e) { _swallow(e); }
}

try { appRegister({ fcpSerPick, fcpSerDrop }); } catch (e) { _swallow(e); }

// 한 번 허락한 포트 — 열 때 · USB 를 다시 꽂을 때 조용히 다시 잇는다('해제'를 눌렀으면 그대로 둔다)
(function fcpSerAutoReopen() {
  if (!navigator.serial || !navigator.serial.getPorts) return;
  const off = () => lsGet('fcpSerOff', '') === '1';
  navigator.serial.getPorts().then(ps => {
    if (!FCPSER.port && !off() && ps && ps.length) _fcpSerOpen(ps[0]).then(_fcpSerUi);
  }).catch(e => _swallow(e));
  navigator.serial.addEventListener('connect', e => {
    if (!FCPSER.port && !off()) _fcpSerOpen(e.target).then(_fcpSerUi);
  });
  navigator.serial.addEventListener('disconnect', e => {
    if (FCPSER.port && e.target === FCPSER.port) _fcpSerClose().then(() => { FCPSER.err = 'USB 가 빠졌습니다 — 다시 꽂으면 저절로 이어집니다'; _fcpSerUi(); });
  });
})();
