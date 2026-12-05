// ─────────────────────────────────────────────────────────────
// 00-ui.js — 인앱 알림/확인/입력 다이얼로그
// index.html 에서 분리한 조각. 클래식 스크립트라 전역 스코프를 공유하므로
// 로드 순서가 곧 실행 순서다. 순서를 바꾸면 동작이 달라진다.
//
// 브라우저 기본 alert/confirm/prompt 는 모달이 뜬 동안 스크립트를 멈춘다.
// 시뮬레이터는 requestAnimationFrame 으로 계속 돌아가야 하는데, 모달이 뜨면
// 그 루프가 통째로 정지하고 iOS 사파리에서는 복귀 후 화면이 튀거나 전체화면이
// 풀린다. 그래서 여기 있는 uiAlert / uiConfirm / uiPrompt 로 모두 대체했다.
//
// 셋 다 Promise 를 돌려준다(브라우저 원본과 달리 동기 반환이 아니다).
//   await uiAlert('메시지')            → undefined
//   await uiConfirm('물음')            → true / false
//   await uiPrompt('라벨', '기본값')   → 문자열 또는 null(취소)
//   await uiPrompt('라벨', 0, {numeric:true})  → 모바일에서 숫자 키패드
//   await uiConfirm('물음', {linkHref:'https://…'})  → 확인 버튼이 새 탭 링크
// 호출부는 async 함수로 바꾸고 await 를 붙여야 한다.
//
// uiToast 는 대기 없이 잠깐 떴다 사라지는 알림이다. 결과를 알리기만 하고
// 사용자의 응답이 필요 없는 자리에 쓴다.
// ─────────────────────────────────────────────────────────────

(function () {
  const CSS = `
  .ui-dlg-back{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);
    display:flex;align-items:center;justify-content:center;padding:16px;
    -webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
  .ui-dlg{background:#1b1f26;color:#e8eaed;border:1px solid #3a424e;border-radius:10px;
    box-shadow:0 10px 40px rgba(0,0,0,.6);max-width:min(440px,94vw);width:100%;
    font-size:14px;line-height:1.5;overflow:hidden}
  .ui-dlg-msg{padding:18px 18px 14px;white-space:pre-wrap;word-break:break-word;
    max-height:52vh;overflow:auto}
  .ui-dlg-in{display:block;width:calc(100% - 36px);margin:0 18px 14px;padding:9px 10px;
    background:#11151b;color:#e8eaed;border:1px solid #4a5464;border-radius:6px;
    font-size:16px;font-family:inherit}
  .ui-dlg-in:focus{outline:none;border-color:#5a9cff}
  .ui-dlg-btns{display:flex;gap:8px;justify-content:flex-end;padding:0 14px 14px}
  .ui-dlg-btns button{min-width:76px;padding:9px 14px;border-radius:6px;cursor:pointer;
    font-size:14px;font-family:inherit;border:1px solid #4a5464;background:#2a313b;color:#e8eaed}
  .ui-dlg-btns .ui-dlg-ok{background:#2f6fd0;border-color:#2f6fd0;color:#fff}
  .ui-dlg-btns .ui-dlg-extra{background:#1d4a2c;border-color:#2e7d46;color:#d9ffe4}
  .ui-dlg-btns a.ui-dlg-ok{min-width:76px;padding:9px 14px;border-radius:6px;cursor:pointer;
    font-size:14px;font-family:inherit;border:1px solid #2f6fd0;text-align:center}
  .ui-dlg-btns button:active,.ui-dlg-btns a:active{filter:brightness(1.25)}
  .ui-toast-wrap{position:fixed;left:50%;bottom:38px;transform:translateX(-50%);
    z-index:100001;display:flex;flex-direction:column;gap:8px;align-items:center;
    pointer-events:none;max-width:92vw}
  .ui-toast{background:rgba(24,28,34,.95);color:#e8eaed;border:1px solid #3a424e;
    border-radius:8px;padding:10px 16px;font-size:13.5px;white-space:pre-wrap;
    box-shadow:0 6px 20px rgba(0,0,0,.5);opacity:0;transition:opacity .18s ease}
  .ui-toast.on{opacity:1}
  .ui-toast.warn{border-color:#b4632a}
  .ui-toast.err{border-color:#c04a4a}
  .ui-toast{display:flex;gap:8px;align-items:flex-start;border-left-width:4px}
  .ui-toast::before{content:'ℹ';flex:0 0 auto;font-weight:bold;color:#7ab8f5}
  .ui-toast.ok{border-color:#2e7d46;background:rgba(14,32,20,.95)}
  .ui-toast.ok::before{content:'✓';color:#3cff6a}
  .ui-toast.warn{background:rgba(40,28,8,.95);color:#ffe3b0}
  .ui-toast.warn::before{content:'⚠';color:#ffb000}
  .ui-toast.err{background:rgba(52,10,10,.97);color:#fff;font-size:15px;font-weight:bold;border-color:#ff3a2a;
    box-shadow:0 0 0 1px rgba(255,58,42,.35),0 8px 26px rgba(0,0,0,.6);animation:ui-toast-alert 1s ease-in-out 3}
  .ui-toast.err::before{content:'⛔';color:#ff3a2a}
  @keyframes ui-toast-alert{0%,100%{box-shadow:0 0 0 1px rgba(255,58,42,.35),0 8px 26px rgba(0,0,0,.6)}50%{box-shadow:0 0 0 3px rgba(255,58,42,.75),0 8px 26px rgba(0,0,0,.6)}}
  `;
  const st = document.createElement('style');
  st.textContent = CSS;
  (document.head || document.documentElement).appendChild(st);
})();

// 다이얼로그가 열려 있는 동안 그 아래 화면으로 클릭이 새지 않게 하나만 띄운다.
// 이미 열려 있는데 또 열리면 뒤에 줄을 세운다(먼저 뜬 것이 닫혀야 다음이 뜬다).
let _uiDlgQueue = Promise.resolve();

function _uiDialog(opts) {
  const run = () => new Promise((resolve) => {
    const back = document.createElement('div');
    back.className = 'ui-dlg-back';
    const dlg = document.createElement('div');
    dlg.className = 'ui-dlg';
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');

    const msg = document.createElement('div');
    msg.className = 'ui-dlg-msg';
    msg.textContent = String(opts.msg == null ? '' : opts.msg);
    dlg.appendChild(msg);

    let input = null;
    if (opts.kind === 'prompt') {
      input = document.createElement('input');
      input.className = 'ui-dlg-in';
      input.type = 'text';
      // 숫자 입력칸은 모바일에서 숫자 키패드가 바로 뜨게 한다(type=number 는
      // 선행 0·부호 편집이 브라우저마다 달라 text + inputmode 로 둔다).
      if (opts.numeric) { input.inputMode = 'decimal'; input.autocomplete = 'off'; }
      if (opts.password) { input.type = 'password'; input.autocomplete = 'off'; }
      input.value = opts.def == null ? '' : String(opts.def);
      dlg.appendChild(input);
    }

    const btns = document.createElement('div');
    btns.className = 'ui-dlg-btns';
    let done = false;
    const close = (val) => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey, true);
      try { back.remove(); } catch (e) { _swallow(e); }
      resolve(val);
    };

    // 세 번째 단추(extraText) — 누르면 'extra' 를 돌려준다(예: 저장 후 새로고침)
    if (opts.extraText) {
      const ex = document.createElement('button');
      ex.type = 'button'; ex.className = 'ui-dlg-extra';
      ex.textContent = opts.extraText;
      ex.onclick = () => close('extra');
      btns.appendChild(ex);
    }
    if (opts.kind !== 'alert') {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.textContent = opts.cancelText || '취소';
      cancel.onclick = () => close(opts.kind === 'confirm' ? false : null);
      btns.appendChild(cancel);
    }
    // linkHref 가 있으면 확인 버튼을 <a target="_blank"> 로 만든다.
    // await 뒤에 window.open() 을 부르면 사용자 제스처와 끊겨 팝업 차단에 걸리는데,
    // 사용자가 직접 누르는 링크는 차단되지 않는다.
    const ok = document.createElement(opts.linkHref ? 'a' : 'button');
    if (opts.linkHref) {
      ok.href = opts.linkHref;
      ok.target = '_blank';
      ok.rel = 'noopener noreferrer';
      ok.style.textDecoration = 'none';
      ok.style.display = 'inline-block';
    } else {
      ok.type = 'button';
    }
    ok.className = 'ui-dlg-ok';
    ok.textContent = opts.okText || '확인';
    ok.onclick = () => close(opts.kind === 'confirm' ? true
      : opts.kind === 'prompt' ? input.value : undefined);
    btns.appendChild(ok);
    dlg.appendChild(btns);

    // 배경 클릭 = 취소(알림은 확인과 같다)
    back.onclick = (ev) => {
      if (ev.target !== back) return;
      close(opts.kind === 'confirm' ? false : opts.kind === 'prompt' ? null : undefined);
    };
    function onKey(ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault(); ev.stopPropagation();
        close(opts.kind === 'confirm' ? false : opts.kind === 'prompt' ? null : undefined);
      } else if (ev.key === 'Enter' && (opts.kind !== 'prompt' || ev.target === input)) {
        ev.preventDefault(); ev.stopPropagation();
        ok.onclick();
      }
    }
    document.addEventListener('keydown', onKey, true);

    back.appendChild(dlg);
    document.body.appendChild(back);
    // 입력창은 바로 포커스하되, 모바일에서 키보드가 화면을 덮는 걸 피해 선택만 한다.
    if (input) { try { input.focus(); input.select(); } catch (e) { _swallow(e); } }
    else { try { ok.focus(); } catch (e) { _swallow(e); } }
  });
  const p = _uiDlgQueue.then(run, run);
  _uiDlgQueue = p.then(() => {}, () => {});
  return p;
}

function uiAlert(msg) { return _uiDialog({ kind: 'alert', msg }); }
function uiConfirm(msg, opts) {
  return _uiDialog(Object.assign({ kind: 'confirm', msg }, opts || {}));
}
function uiPrompt(msg, def, opts) {
  return _uiDialog(Object.assign({ kind: 'prompt', msg, def }, opts || {}));
}

// 바깥 사이트를 여는 유일한 통로.
//
// window.open('...','_blank') 은 기기마다 결과가 갈린다. 홈 화면에 설치한
// PWA(standalone)에서는 새 탭이 아니라 앱 창 자체를 그 주소로 덮어써서
// 시뮬레이터가 통째로 사라지고 돌아올 길이 없어진다(차트에서 겪은 그 증상이다).
// 사용자가 누른 <a target="_blank"> 는 어느 기기에서도 바깥 브라우저로 나간다.
// 그래서 앵커를 만들어 즉시 클릭한다 — 사용자 제스처 안에서 불러야 한다.
function uiOpenExternal(url) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { try { a.remove(); } catch (e) { _swallow(e); } }, 0);
}

// 손가락으로 쓰는 기기인가. 데스크톱 크롬의 기기 시뮬레이션까지 맞힐 필요는 없고,
// "모바일 안내를 보여 줄 만한가"만 가리면 된다.
function uiIsMobile() {
  const ua = navigator.userAgent || '';
  return /Android|iP(ad|hone|od)|Mobile/.test(ua) ||
         (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS 13+
}

let _uiToastWrap = null;
function uiToast(msg, kind, ms) {
  try {
    if (!_uiToastWrap || !_uiToastWrap.isConnected) {
      _uiToastWrap = document.createElement('div');
      _uiToastWrap.className = 'ui-toast-wrap';
      document.body.appendChild(_uiToastWrap);
    }
    // 알림 정리 — 같은 문구가 떠 있으면 새로 띄우지 않고 그 알림을 늘린다 · 한꺼번에 셋까지(넘으면 오래된 것부터 내린다)
    const txt = String(msg == null ? '' : msg), dur = ms || 2600;
    const same = [..._uiToastWrap.children].find(e => e.textContent === txt && !e._gone);
    const hide = el => { if (el._gone) return; el._gone = true; clearTimeout(el._tm); el.classList.remove('on'); setTimeout(() => { try { el.remove(); } catch (e) { _swallow(e); } }, 250); };
    if (same) { clearTimeout(same._tm); same._tm = setTimeout(() => hide(same), dur); return; }
    // 경고 위계 — 빨강(err · 즉시) · 황색(warn · 주의) · 녹색/파랑(ok · 알림). 셋이 넘으면 덜 급한 것부터 내린다 ·
    //   빨강은 맨 위에 · 적어도 5초 · 짧은 경고음(소리를 켜 두었으면 — 16-sound.js)
    const rank = el => el.classList.contains('err') ? 2 : el.classList.contains('warn') ? 1 : 0;
    const live = [..._uiToastWrap.children].filter(e => !e._gone);
    while (live.length >= 3) { let j = 0; for (let q = 1; q < live.length; q++) if (rank(live[q]) < rank(live[j])) j = q; hide(live.splice(j, 1)[0]); }
    const t = document.createElement('div');
    t.className = 'ui-toast' + (kind ? ' ' + kind : '');
    t.textContent = txt;
    if (kind === 'err') { t.setAttribute('role', 'alert'); _uiToastWrap.insertBefore(t, _uiToastWrap.firstChild); try { if (typeof uiAlertBeep === 'function') uiAlertBeep(); } catch (e) { _swallow(e); } }
    else { if (kind === 'warn') t.setAttribute('role', 'status'); _uiToastWrap.appendChild(t); }
    requestAnimationFrame(() => t.classList.add('on'));
    t._tm = setTimeout(() => hide(t), kind === 'err' ? Math.max(5000, dur) : dur);
  } catch (e) { _swallow(e); }
}

// ── 큰 라이브러리는 쓸 때 읽는다(효율 2) — pdf.js(차트 PDF · 320KB) · JSZip(ZIP · 98KB)
//   처음 화면에서는 받지 않고, 차트 PDF 를 열거나 ZIP 을 만들/읽을 때 한 번 받는다(오프라인 캐시 sw.js CORE 에는 들어 있다).
//   await libNeed('pdf') · await libNeed('zip') — 이미 있으면 바로 끝난다. 실패하면 예외(부르는 쪽이 알린다)
const LIB_SRC = { pdf: 'vendor/pdf.min.js', zip: 'vendor/jszip.min.js', qr: 'vendor/qrcode.js', qrread: 'vendor/jsQR.js' };
const LIB_HAS = { pdf: () => typeof pdfjsLib === 'object', zip: () => typeof JSZip === 'function', qr: () => typeof qrcode === 'function', qrread: () => typeof jsQR === 'function' };
const _libP = {};
function libNeed(k) {
  if (LIB_HAS[k] && LIB_HAS[k]()) return Promise.resolve(true);
  if (_libP[k]) return _libP[k];
  return (_libP[k] = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = LIB_SRC[k];
    s.onload = () => {
      if (k === 'pdf') { try { pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) { /* 그만 */ } }
      ok(true);
    };
    s.onerror = () => { delete _libP[k]; no(new Error('불러오지 못함: ' + LIB_SRC[k])); };
    document.head.appendChild(s);
  }));
}

// ── 기능 찾기(65-find.js)에 줄을 넣는다 — 그 파일보다 먼저 읽히는 기종 파일(68-wb · 62-ka32 …)도 이것으로 넣는다.
//   65-find 가 읽히면 모아 둔 줄을 합치고, 그 뒤로는 바로 FIND_ITEMS 에 들어간다(최적화 12 — 예전 window.FIND_ITEMS_AC)
let _findSink = [];
function findItemAdd(item) { _findSink.push(item); }

// ── 시작 화면 덮개 — 고른 화면(Cockpit · Simple · SIM)으로 넘어가는 동안 앱이 먼저 깔아 둔 PC 화면이 비치지 않게 가린다.
//   bootCover(true) 로 덮고 고른 화면이 자리 잡으면 bootCover(false)(14b-simgnd.js startModeApply). 늦어도 6초면 저절로 걷힌다
function bootCover(on) {
  try {
    let c = document.getElementById('boot-cover');
    if (!on) { if (c) c.remove(); return; }
    if (!c) {
      c = document.createElement('div'); c.id = 'boot-cover'; c.setAttribute('role', 'status');
      c.style.cssText = 'position:fixed;inset:0;z-index:99990;background:#05080b;color:#8aa0b0;display:flex;align-items:center;justify-content:center;font:13px sans-serif;letter-spacing:.05em';
      c.textContent = '화면 준비 중…';
      (document.body || document.documentElement).appendChild(c);
      setTimeout(() => { try { const x = document.getElementById('boot-cover'); if (x) x.remove(); } catch (e) { /* 그만 */ } }, 6000);
    }
  } catch (e) { /* 덮개 없이도 돈다 */ }
}
