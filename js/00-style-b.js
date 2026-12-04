// 00-style-b.js — 앱 화면 꾸밈(CSS) 둘째 조각(효율 19 — 00-style.js 가 커서 나눴다). 00-style.js 가 만든 <style id="app-style"> 뒤에 이어 붙인다
//   (한 <style> 안에 이어 붙이므로 꾸밈의 차례 · 새 창으로 옮겨 붙이기 · 검사(#app-style)는 예전과 같다).
// 고칠 때: 아래 CSS 안에 역따옴표(`) · 역빗금 · '${' 를 쓰지 않는다(00-style.js 와 같다).
(function () {
  const st = document.getElementById('app-style');
  const css = String.raw`/* ── HOLD ENTRY (홀딩 진입 판정 레이어) ── */
#map-hold-btn.active { color: #ffb74d; border-color: #ffb74d; box-shadow: 0 0 6px rgba(255,183,77,0.35); }
#hold-entry {
  display: none; position: absolute; right: 8px; top: 48px; z-index: 996;
  width: 226px; max-width: 52%;   /* 분할 화면에서 지도를 덮지 않게 — 창이 아니라 지도 폭 기준 */
  background: rgba(8,12,18,0.94); border: 1px solid #2a3a4a; border-radius: 6px;
  font: 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  box-shadow: 0 4px 16px rgba(0,0,0,0.6);
}
#map-wrap.hold-entry-on #hold-entry { display: block; }
#hold-entry-head {
  position: relative; color: #ffb74d; font-weight: bold; letter-spacing: .5px;
  padding: 5px 22px 5px 8px; border-bottom: 1px solid #22303c;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
#hold-entry-head button {
  position: absolute; top: 50%; right: 5px; transform: translateY(-50%);
  background: none; border: none; color: #667; font-size: 12px; line-height: 1;
  cursor: pointer; padding: 2px 4px;
}
#hold-entry-canvas { display: block; width: calc(100% - 16px); aspect-ratio: 1; margin: 4px auto 0; }
#hold-entry-info { padding: 4px 8px 7px; color: #8fa6bb; line-height: 1.5; }
#hold-entry-info b { color: #e8eaed; }

#terrain-cut canvas { width: 100%; height: 100%; display: block; }
#tcut-title {
  position: absolute; top: 3px; left: 8px; color: #7fa8c9;
  font: bold 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  letter-spacing: 1px; pointer-events: none;
}
.as-tip {
  background: rgba(10,10,20,0.92) !important; border: 1px solid #555 !important;
  color: #ccc !important; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
  font-size: 11px !important; border-radius: 4px !important;
}
/* Tap-to-add waypoint confirm popup */
.tap-confirm-popup .leaflet-popup-content-wrapper {
  background: #0d1a0d; border: 1.5px solid var(--c-ok); border-radius: 6px;
  padding: 0; box-shadow: 0 4px 16px rgba(0,0,0,0.8);
}
.tap-confirm-popup .leaflet-popup-tip { background: #0d1a0d; }
.tap-confirm-popup .leaflet-popup-content { margin: 0; }
.apt-wx-popup .leaflet-popup-content-wrapper {
  background: #0a1a0a; border: 1.5px solid var(--c-ok); border-radius: 6px;
  padding: 0; color: #ccffcc; box-shadow: 0 4px 16px rgba(0,0,0,0.8);
}
.apt-wx-popup .leaflet-popup-tip { background: #0a1a0a; }
.apt-wx-popup .leaflet-popup-content { margin: 0; min-width: 240px; }
.apt-wx-popup .leaflet-popup-close-button { color: var(--c-ok) !important; font-size: 18px !important; top: 4px !important; right: 6px !important; }
#wx-panel {
  display: none; position: absolute; top: 80px; right: 8px; z-index: 1100;
  width: 380px; background: rgba(5,14,5,0.97); border: 1.5px solid #226622;
  border-radius: 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  box-shadow: 0 8px 24px rgba(0,0,0,0.85);
}
#wx-panel-header {
  color: #00cc88; font-size: 18px; font-weight: bold; text-align: center;
  letter-spacing: 1px; border-bottom: 1px solid #1a3a1a; padding: 7px 10px 6px;
  position: relative; cursor: grab; user-select: none;
}
#wx-panel-body {
  padding: 8px 10px; display: flex; flex-direction: column; gap: 8px;
  max-height: 520px; overflow-y: auto;
}
.wx-ap-btn {
  background: #0e1e0e; border: 1px solid #1a3a1a; color: #559955;
  border-radius: 3px; padding: 6px 2px; font-size: 16px; font-weight: bold;
  cursor: pointer; letter-spacing: 0.3px; font-family: var(--f-ui);
  touch-action: manipulation; text-align: center; line-height: 1.4;
  transition: background 0.1s, border-color 0.1s;
}
.wx-ap-btn.wx-ap-sel { background: #002a10; border-color: var(--c-ok); color: var(--c-ok); }
#wx-fetch-row { display: flex; gap: 5px; align-items: center; }
#wx-icao {
  flex: 1; background: #050e05; border: 1px solid #226622; color: var(--c-ok);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-size: 18px; font-weight: bold;
  padding: 5px 6px; border-radius: 3px; outline: none; min-width: 0;
  text-transform: uppercase; letter-spacing: 3px;
}
.wx-fetch-btn {
  background: #0d2010; border: 1px solid #226622; color: #00cc88;
  font-family: var(--f-ui); font-size: 18px; font-weight: bold;
  padding: 5px 10px; border-radius: 3px; cursor: pointer; letter-spacing: 0.5px;
  touch-action: manipulation; white-space: nowrap;
  transition: background 0.1s, border-color 0.1s;
}
.wx-fetch-btn:active { background: #003a18; border-color: var(--c-ok); }
#wx-result {
  font-size: 18px; line-height: 1.6; color: #aaa;
  border-top: 1px solid #1a3a1a; padding-top: 6px;
}

/* ── Flight Plan (Garmin CDU Style) ── */
#fp-wrap {
  /* CDU와 같은 프레임을 쓰므로 배경·정렬은 #cdu-wrap과 동일하게 */
  background: #111;
  position: relative;
  overflow: hidden;
  font-family: 'Arial', sans-serif;
  color: white;
}
.fp-mode-title {
  background: linear-gradient(to bottom, #555, #111);
  text-align: center; padding: 4px 8px;
  font-size: 9px; font-weight: bold; letter-spacing: 1px;
  border-bottom: 1px solid #000; color: #eee; flex-shrink: 0;
}
.fp-content-area {
  flex: 1; display: flex; flex-direction: column;
  padding: 6px; overflow-y: auto; gap: 5px; min-height: 0;
}
.fp-panel-border {
  border: 1.5px solid #87ceeb; border-radius: 5px;
  padding: 6px; background: #000;
  display: flex; flex-direction: column; overflow-y: auto; gap: 3px;
}
.fp-footer-nav {
  height: 50px; display: flex; justify-content: space-around;
  align-items: center; background: #111;
  border-top: 1.5px solid #333; padding: 0 3px; flex-shrink: 0;
}
.fp-nav-btn {
  background: linear-gradient(to bottom, #444, #111, #000);
  border: 1px solid #444; border-radius: 5px;
  padding: 4px 2px; flex: 1; max-width: 68px;
  height: 40px; box-sizing: border-box;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 2px;
  cursor: pointer; font-size: 7px; color: white;
  touch-action: manipulation; transition: transform 0.05s;
  text-align: center; line-height: 9px; margin: 0 2px;
}
.fp-nav-btn:active { background: linear-gradient(to bottom, #555, #222, #111); transform: scale(0.95); }
/* 아이콘 줄 상자 고정 — nav-btn과 같은 이유 */
.fp-nav-btn span { font-size: 13px; line-height: 16px; height: 16px; display: block; pointer-events: none; }
.fp-nav-btn.fp-nav-enter { background: #1a2a4a; border-color: #87ceeb; }
.fp-nav-btn.fp-nav-active { background: linear-gradient(to bottom, #0e2a0e, #050d05); border-color: #00cc00; color: var(--c-ok); }
.fp-wp-row {
  display: grid;
  grid-template-columns: 14px 18px 1fr 34px 38px 30px 26px;
  align-items: center; gap: 2px;
  padding: 5px 4px; border-bottom: 1px solid #0e0e0e;
  cursor: pointer; touch-action: manipulation;
}
.fp-wp-row:active { background: #0a1510; }
.fp-wp-row.active-wp { background: #081a08; border-left: 3px solid var(--c-ok); }
.fp-wp-seq { color: #333; font-size: 8px; }
/* 순서 바꾸기 손잡이 — 여기만 끌면 목록이 스크롤되지 않고 행이 따라온다 */
.fp-wp-grip {
  color: #4a5a6a; font-size: 12px; line-height: 1; text-align: center;
  cursor: grab; touch-action: none; user-select: none;
}
.fp-wp-grip:active { cursor: grabbing; color: #87ceeb; }
.fp-wp-row.fp-dragging {
  background: #0d1b2a; opacity: 0.9;
  box-shadow: 0 2px 8px rgba(0,0,0,0.6); border-bottom-color: #87ceeb;
}
.fp-wp-ident { color: #fff; font-weight: bold; font-size: 12px; }
.fp-wp-hdg { color: #c8ff00; font-size: 10px; font-weight: bold; text-align: right; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
.fp-wp-dist { color: #00ffff; font-size: 10px; text-align: right; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
.fp-wp-hold {
  background: transparent; border: 1px solid #2a2a2a; color: #555;
  width: 28px; height: 22px; font-size: 8px; font-weight: bold;
  cursor: pointer; border-radius: 2px;
  display: flex; align-items: center; justify-content: center; touch-action: manipulation;
}
.fp-wp-hold.active { border-color: #ffcc44; color: #ffcc44; background: #201a06; }
/* ── 홀딩 설정 화면 ── */
.hold-row { display: grid; grid-template-columns: 62px 1fr; align-items: center; gap: 6px; margin-bottom: 7px; }
.hold-lbl { color: #87ceeb; font-size: 9px; font-weight: bold; letter-spacing: 0.5px; }
.hold-seg { display: flex; gap: 4px; }
.hold-btn {
  flex: 1; background: #0d0d0d; border: 1px solid #2a2a2a; color: #777;
  font-size: 10px; font-weight: bold; padding: 6px 0; border-radius: 3px;
  cursor: pointer; touch-action: manipulation; text-align: center;
}
.hold-btn.on { border-color: #ffcc44; color: #ffcc44; background: #201a06; }
.hold-spin { display: flex; align-items: center; gap: 4px; }
.hold-spin .hold-btn { flex: 0 0 30px; }
.hold-val {
  flex: 1; text-align: center; color: #ffcc44; font-weight: bold; font-size: 15px;
  background: #080808; border: 1px solid #222; border-radius: 3px; padding: 5px 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
.fp-wp-del {
  background: transparent; border: 1px solid #442222; color: #cc4444;
  width: 24px; height: 22px; font-size: 11px; cursor: pointer; border-radius: 2px;
  display: flex; align-items: center; justify-content: center; touch-action: manipulation;
}
.fp-section-hdr {
  display: flex; align-items: center; gap: 5px;
  padding: 4px 4px; background: #0c1520;
  border-bottom: 1px solid #1a2a3a;
  color: #87ceeb; font-size: 8px; font-weight: bold; letter-spacing: 0.5px;
}
.fp-empty-state {
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  gap: 8px; padding: 16px 8px; flex: 1;
}
.fp-empty-label { color: #2a4a3a; font-size: 8px; letter-spacing: 1px; margin-bottom: 4px; }
.fp-empty-btn {
  width: 100%; padding: 10px;
  background: linear-gradient(to bottom, #1a2a3a, #0a1520);
  border: 1.5px solid #2a4a6a; border-radius: 5px;
  color: #87ceeb; font-size: 10px; font-weight: bold;
  text-align: center; cursor: pointer; touch-action: manipulation;
  letter-spacing: 0.5px;
}
.fp-empty-btn:active { background: #1a2a4a; }
.fp-ap-grid { display: flex; flex-wrap: wrap; gap: 4px; }
.fp-ap-btn {
  background: linear-gradient(to bottom, #1a2a3a, #0a1520);
  border: 1px solid #2a4a6a; color: #00ffff;
  padding: 6px 4px; font-size: 11px; cursor: pointer;
  border-radius: 4px; touch-action: manipulation;
  font-weight: bold; min-width: 42px; text-align: center; flex: 1;
}
.fp-ap-btn:active { background: #0a1a2a; }
.fp-input-type-btn {
  height: 48px;
  background: linear-gradient(to bottom, #444, #111, #000);
  border: 1px solid #444; border-radius: 4px;
  color: #fff; font-size: 10px; font-weight: bold;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 2px;
  cursor: pointer; touch-action: manipulation;
  transition: transform 0.05s;
}
.fp-input-type-btn:active { transform: scale(0.95); background: linear-gradient(to bottom, #555, #222, #111); }
.fp-input-type-btn.fp-cyan { border-color: #87ceeb; color: #87ceeb; }
.fp-disp-box {
  flex: 1; height: 42px;
  background: #000; border: 1.5px solid #555; border-radius: 4px;
  color: #c8ff00; font-size: 20px; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; letter-spacing: 2px; padding: 0 10px;
}
.fp-disp-cursor { font-size: 16px; color: #87ceeb; animation: fp-blink 0.9s step-start infinite; }
@keyframes fp-blink { 50% { opacity: 0; } }
.fp-key-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; }
.fp-key {
  height: 44px;   /* CDU item-btn 높이 수준 */
  background: radial-gradient(circle at 30% 30%, #444, #111);
  border: 0.7px solid #555; border-radius: 5px;
  color: white; font-size: 15px; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; touch-action: manipulation;
  transition: transform 0.05s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.5);
}
.fp-key:active { background: radial-gradient(circle at 30% 30%, #666, #222); transform: scale(0.92); }
.fp-numpad-grid { display: grid; grid-template-columns: repeat(3, 44px); gap: 8px; justify-content: center; margin: 6px auto; }
/* 화면 안에 함께 놓는 숫자판 — 값 칸 바로 아래에 붙여 두느라 5열로 낮게 만든다.
   (종전에는 숫자판만 있는 화면으로 넘어갔다 돌아왔다) */
.fp-pad5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; margin-top: 7px; }
.fp-pad-key {
  height: 38px; background: radial-gradient(circle at 30% 30%, #3a3a3a, #111);
  border: 0.7px solid #555; border-radius: 6px;
  color: #fff; font-size: 15px; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; touch-action: manipulation; box-shadow: 0 2px 4px rgba(0,0,0,0.6);
}
.fp-pad-key:active { transform: scale(0.95); box-shadow: inset 0 2px 5px rgba(0,0,0,0.8); }
.fp-pad-key.wide { grid-column: span 2; }
.fp-pad-key.ent  { background: #00252e; border-color: var(--c-accent); color: var(--c-accent); font-size: 13px; }
.fp-pad-key.clr  { background: #2a0e0e; border-color: #663333; color: #ff6666; font-size: 13px; }
.fp-num-circ {
  width: 42px; height: 42px;
  background: radial-gradient(circle at 30% 30%, #444, #111);
  border: 0.7px solid #555; border-radius: 50%;
  color: white; font-size: 16px; font-weight: bold;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; touch-action: manipulation;
  box-shadow: 0 3px 5px rgba(0,0,0,0.6);
  transition: transform 0.05s;
}
.fp-num-circ:active { background: radial-gradient(circle at 30% 30%, #666, #222); transform: scale(0.95); box-shadow: inset 0 3px 6px rgba(0,0,0,0.8); }
.fp-bksp-btn {
  flex-shrink: 0; width: 42px; height: 42px;
  background: linear-gradient(to bottom, #444, #111, #000);
  border: 0.7px solid #555; border-radius: 6px;
  color: white; font-size: 9px; font-weight: bold;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  cursor: pointer; touch-action: manipulation;
}
.fp-bksp-btn:active { background: linear-gradient(to bottom, #555, #222, #111); }
.fp-ifr-tab-row { display: flex; gap: 3px; margin-bottom: 5px; }
.fp-ifr-tab {
  flex: 1; height: 30px;
  background: #2c2c2c; border: 0.7px solid #444;
  border-radius: 4px 4px 0 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 8px; cursor: pointer; color: #aaa; touch-action: manipulation;
}
.fp-ifr-tab.active { background: #eee; color: black; font-weight: bold; }
.fp-ifr-sel {
  background: #0a0a0a; border: 1px solid #1a5a1a; color: #c8ff00;
  padding: 6px; font-size: 11px; border-radius: 3px; width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
.fp-ifr-lbl { color: #87ceeb; font-size: 8px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: bold; margin-top: 4px; }
.fp-ifr-add {
  background: linear-gradient(to bottom, #1a3a1a, #0a1a0a);
  border: 1px solid #2a6a2a; color: var(--c-ok);
  padding: 8px; font-size: 10px; cursor: pointer; border-radius: 4px;
  font-weight: bold; text-align: center; touch-action: manipulation;
  margin-top: 6px;
}
.fp-ifr-add:active { background: #0e1a0e; }
.fp-phase-badge {
  font-size: 7px; padding: 0 2px; border-radius: 2px;
  vertical-align: middle; margin-right: 2px; font-weight: bold; display: inline-block;
}
.badge-dep { background: #0d280d; color: #00cc44; border: 1px solid #226622; }
.badge-enr { background: #0d1a2e; color: #4488ff; border: 1px solid #224466; }
.badge-app { background: #2e1a0d; color: #ff8844; border: 1px solid #664422; }
.sim-btn.on { background: linear-gradient(to bottom, #0e2a0e, #050d05, #000); border-color: #00cc00; color: #00ee00; }
.sim-btn {
  flex: 1; min-width: 0; background: linear-gradient(to bottom, #333, #111, #000);
  border: 1px solid #444; color: #fff;
  padding: 6px 2px; font-size: 10px; cursor: pointer; border-radius: 4px;
  text-align: center; touch-action: manipulation; font-weight: bold;
  font-family: var(--f-ui);
  white-space: nowrap; overflow: hidden;
}
.sim-btn:active { background: linear-gradient(to bottom, #555, #222, #111); }
.sim-btn.clr { border-color: #552222; color: #ee7777; }
.ac-marker svg { display: block; }
        :root {
            --bg-dark: #050505;
            --text-green: #c8ff00; 
            --text-cyan: #00ffff;
            --active-blue: #87ceeb;
            --btn-grad: linear-gradient(to bottom, #444, #111, #000);
            --border-3d: 1px solid #444;
        }


        .cdu-frame {
            width: 354px;
            height: 567px;
            box-sizing: border-box;
            background-color: #111; padding: 8px; border-radius: 12px; border: 3px solid #000;
            display: flex; flex-direction: column;
            box-shadow: 0 13px 33px rgba(0,0,0,0.9);
            font-family: 'Arial', sans-serif; color: white; touch-action: manipulation;
        }
        
        .touch-display { background-color: var(--bg-dark);
            flex: 1; display: flex; flex-direction: column; border: 1.5px solid #000; overflow: hidden;
        }

        /* Header (CNS Bar) */
        .header-grid { display: grid;
            grid-template-columns: 0.9fr 1.2fr 0.8fr 1.2fr 0.8fr; background: #111; padding: 4px; gap: 3px; border-bottom: 1.5px solid #333; height: 63px;
        }
        .header-box { background: #0a0a0a; border: 0.7px solid #444; display: flex; flex-direction: column;
            align-items: center; justify-content: center; position: relative; overflow: hidden; }
        .header-label { font-size: 6px; color: #888; text-align: center; width: 100%; pointer-events: none; }
        .freq-act { color: white; font-size: 11px; font-weight: bold; }
        .freq-stby { color: var(--text-cyan); font-size: 10px; font-weight: bold; }
        .swap-arrow { font-size: 10px; color: #777; cursor: pointer; padding: 2px; z-index: 10;}
        .green-ind { color: var(--text-green); font-size: 8px; font-weight: bold; text-align: center; line-height: 1.1; }

        /* --- 기능 활성화 버튼 시각적 강조 스타일 --- */
        .func-active {
            background: linear-gradient(to bottom, rgba(135, 206, 235, 0.25) 0%, #444 40%, #1a1a1a 100%) !important;
            border-top: 1px solid rgba(135, 206, 235, 0.6) !important;
            transition: background 0.1s ease;
        }
        .func-active:active {
            background: linear-gradient(to bottom, rgba(135, 206, 235, 0.4) 0%, #555 40%, #222 100%) !important;
        }
        .top-func-btn {
            background: linear-gradient(to bottom, rgba(135, 206, 235, 0.2) 0%, transparent 80%);
            transition: background 0.1s ease;
        }
        .top-func-btn:active {
            background: rgba(135, 206, 235, 0.35);
        }

        /* Titles and Sub-headers */
        .mode-title-bar { background: linear-gradient(to bottom, #3a5f86 0%, #1b3654 55%, #0d1d30 100%);
            text-align: center; padding: 3px; font-size: 10px; font-weight: bold; border-bottom: 1px solid #000; color: #e8f3ff;
            border-radius: 0 0 12px 12px; margin: 0 18%; box-shadow: inset 0 1px 0 rgba(255,255,255,0.25), 0 1px 3px rgba(0,0,0,0.6);
        }
        .sub-header { display: flex; align-items: flex-end; padding: 4px 7px 0 7px;
            gap: 5px; background: #1a1a1a; }
        .user-3d-btn { height: 37px; background: var(--btn-grad);
            border: var(--border-3d); border-radius: 4px 4px 0 0; font-size: 7px; text-align: center; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 0 5px;
        }
        
        .tab-container { display: flex; flex: 1; gap: 3px; }
        .tab { flex: 1; height: 30px; background: #2c2c2c; border: 0.7px solid #444;
            border-radius: 4px 4px 0 0; display: flex; align-items: center; justify-content: center; font-size: 7px; cursor: pointer; color: #aaa;
        }
        .tab.active { background: #eee; color: black; font-weight: bold; height: 32px; margin-top: -2px; }

        /* Main Content */
        #mainContentArea { flex: 1; display: flex; flex-direction: column; padding: 7px; overflow-y: auto; }
        .panel-border { flex: 1; border: 1.5px solid var(--active-blue); border-radius: 5px; padding: 8px; background: black; display: flex; flex-direction: column; }

        /* Common Buttons with enhanced active states for touch feedback */
        .item-btn { height: 32px;   /* CDU 버튼 90 % (노브 줄 자리) */ background: var(--btn-grad); border: var(--border-3d);
            color: white; font-size: 8px; display: flex; flex-direction: column; justify-content: center; align-items: center; cursor: pointer; border-radius: 4px; position: relative; text-align: center;
            transition: transform 0.05s, background 0.1s;
        }
        .item-btn:active {
            background: linear-gradient(to bottom, #555, #222, #111); 
            transform: scale(0.96);
        }
        .status-line { position: absolute; bottom: 3px; width: 70%; height: 2px; background: #333; border-radius: 1.5px; }
        /* CDU TCAS(Traffic Settings · Transponder — 09b-cdu-screens.js renderTcasScreen) — 세 칸 · 칸마다 머리글 · 아래 Transponder · System Test */
        .tcas-wrap { display: flex; gap: 6px; padding: 4px 2px 0; }
        .tcas-col { flex: 1; display: flex; flex-direction: column; gap: 5px; border: 1px solid #333; border-radius: 4px; padding: 4px; min-width: 0; }
        .tcas-hd { color: #fff; font-size: 9px; text-align: center; padding-bottom: 3px; border-bottom: 1px solid #555; white-space: nowrap; }
        .tcas-btn span { display: block; margin-top: 1px; }
        .tcas-foot { display: flex; gap: 6px; padding: 6px 2px 0; }
        .tcas-foot .item-btn { flex: 1; }
        .on .status-line { background: var(--text-green); box-shadow: 0 0 3px var(--text-green); }

        /* Sliders */
        .volume-row { display: grid; grid-template-columns: 50px 43px 1fr 63px; align-items: center; margin-bottom: 7px; gap: 5px; }
        .wedge-slider { height: 28px; background: #111; border: 0.7px solid #444; position: relative; overflow: hidden; cursor: ew-resize; border-radius: 3px; }
        .wedge-fill { height: 100%; background: linear-gradient(to right, #1a3a4a, #00d2ff); clip-path: polygon(0% 100%, 100% 0%, 100% 100%); pointer-events: none; }
        .wedge-text { position: absolute; left: 7px; top: 8px; font-size: 8px; color: var(--active-blue); font-weight: bold; z-index: 3; pointer-events: none; }

        /* Audio Radios */
        .freq-display-box { height: 35px; background: #0a0a0a; border: 0.7px solid #444; display: flex; flex-direction: column; justify-content: center; align-items: flex-end; padding-right: 5px; border-radius: 4px; cursor: pointer; transition: background 0.1s; }
        .freq-display-box:active { background: #1a1a1a; }

        /* Intercom Grid */
        .intercom-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 5px; }
        .loop-row { display: flex; gap: 8px; margin-top: 10px; }

        /* Numpad with optimized touch targets */
        .input-row { display: flex; align-items: center; justify-content: center; gap: 7px; margin: 10px 0 20px 0; }
        .freq-box-main { width: 120px; height: 40px; background: #000; border: 1.5px solid #555; border-radius: 4px; color: var(--text-green); font-size: 22px; display: flex; align-items: center; justify-content: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
        .numpad-grid { display: grid; grid-template-columns: repeat(3, 65px); gap: 12px; justify-content: center; }
        .xpdr-numpad-grid { display: grid; grid-template-columns: repeat(4, 55px); gap: 10px; justify-content: center; margin-bottom: 15px;}
        .selcal-grid { display: grid; grid-template-columns: repeat(5, 45px); gap: 8px; justify-content: center; }
        
        .num-circle { 
            width: 55px; height: 55px; /* Increased touch target */
            background: radial-gradient(circle at 30% 30%, #444, #111); border: 0.7px solid #555; border-radius: 50%; color: white; font-size: 18px; font-weight: bold; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 3px 5px rgba(0,0,0,0.6); 
            transition: transform 0.05s, background 0.1s;
        }
        .num-circle:active {
            background: radial-gradient(circle at 30% 30%, #666, #222);
            box-shadow: inset 0 3px 6px rgba(0,0,0,0.8);
            transform: scale(0.95);
        }

        /* Footer */
        /* 노브 셋 — 세 칸을 같은 너비로 나눠 노브 간격이 일정하다 · 노브 옆은 라벨 바 */
        #cdu-knobs { display: grid; grid-template-columns: repeat(3, 1fr); align-items: center; height: 44px; background: #0b0b0b; border-top: 1px solid #2a2a2a; flex-shrink: 0; padding: 0 4px; }
        .cdu-kcell { display: flex; align-items: center; gap: 5px; min-width: 0; padding-left: 6px; }
        .cdu-klbl { font: 7.5px/1.2 Helvetica Neue, Arial, sans-serif; color: #e8e8e8; white-space: nowrap; overflow: hidden; min-width: 0; }
        .cdu-klbl b { color: #2fe0e0; }
        .cdu-knob { width: 36px; height: 36px; flex: 0 0 36px; border-radius: 50%; cursor: pointer; position: relative; touch-action: none; user-select: none;
                    background: radial-gradient(circle at 35% 30%, #666, #222 60%, #111); border: 2px solid #444; box-shadow: 0 2px 4px #000, inset 0 1px 2px #888; box-sizing: border-box; }
        .cdu-knob i { position: absolute; left: 50%; top: 2px; width: 3px; height: 9px; margin-left: -1.5px; background: #ddd; border-radius: 2px; pointer-events: none; }
        .cdu-knob::after { content: ''; position: absolute; left: 50%; top: 50%; width: 18px; height: 18px; margin: -9px; border-radius: 50%; pointer-events: none;
                    background: radial-gradient(circle at 40% 35%, #777, #2a2a2a 70%); border: 1px solid #555; }
        .cdu-knob.kj::after { width: 14px; height: 14px; margin: -7px; background: radial-gradient(circle at 40% 35%, #aaa, #333 70%); border-color: #888; }
        .cdu-knob.kd::after { width: 20px; height: 20px; margin: -10px; border: 2px solid #666; }
        .cdu-knob.pressed { box-shadow: 0 1px 2px #000, inset 0 0 4px #2fe0e0; }
        #h-com1-stb.knob-tuned, #h-com2-stb.knob-tuned { background: #9ff3ff; color: #000; border-radius: 2px; }
        #knob-ptr { position: absolute; z-index: 1200; pointer-events: none; width: 0; height: 0; }
        #knob-ptr .kp-x { position: absolute; left: -11px; top: -11px; width: 22px; height: 22px; animation: kpBlink 1s steps(1) infinite;
                    background: linear-gradient(#fff,#fff) center/2px 100% no-repeat, linear-gradient(#fff,#fff) center/100% 2px no-repeat; filter: drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000); }
        @keyframes kpBlink { 50% { filter: invert(1) drop-shadow(0 0 1px #fff); } }
        #knob-ptr .kp-info { position: absolute; left: 14px; top: 10px; background: rgba(0,0,0,.78); color: #fff; font: 10px/1.25 Helvetica Neue, Arial, sans-serif; padding: 2px 5px; border: 1px solid #2fe0e0; border-radius: 3px; white-space: nowrap; }
        #knob-ptr .kp-info b { color: #2fe0e0; } #knob-ptr .kp-info span { color: #9ab; font-size: 9px; }
        .footer-nav { height: 48px; display: flex; justify-content: space-around; align-items: center; background: #111; border-top: 1.5px solid #333; padding: 0 5px; }
        .nav-btn { background: var(--btn-grad); border: var(--border-3d); border-radius: 5px; padding: 4px 4px;
                   /* 개수와 라벨 길이에 상관없이 모두 같은 크기 — Flight Plan 푸터와 동일한 규칙 */
                   flex: 1 1 0; min-width: 0; max-width: 61px; margin: 0 2px;
                   height: 38px; box-sizing: border-box;
                   display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
                   cursor: pointer; font-size: 7px; line-height: 9px; color: white; transition: transform 0.05s, background 0.1s; }
        .nav-btn:active { background: linear-gradient(to bottom, #555, #222, #111); transform: scale(0.95); }
        /* 아이콘 줄 상자를 고정 — 이모지/기호의 글리프 높이 차이로 버튼 크기가 달라지지 않게 */
        .nav-btn span { font-size: 14px; line-height: 17px; height: 17px; display: block; pointer-events: none; }
        .enter-btn-blue { background: #1a2a4a; border: 1px solid var(--active-blue); }
        .enter-btn-blue:active { background: #2a4a7a; }

        
        /* Home Grid */
        .home-grid { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 7px 5px; padding: 4px; }
        .home-icon-wrapper { width: 23%; display: flex; flex-direction: column; align-items: center; cursor: pointer; text-decoration: none; color: inherit; }
        .icon-box { width: 44px; height: 44px; background: linear-gradient(to bottom, #444, #1a1a1a); border-radius: 8px; border: 1px solid #555; display: flex; align-items: center; justify-content: center; margin-bottom: 3px; overflow: hidden; box-shadow: 0 3px 5px rgba(0,0,0,0.6); transition: transform 0.05s; }
        .icon-box:active { transform: scale(0.92); }
        .icon-box svg { width: 70%; height: 70%; }
        .icon-label { font-size: 8px; color: #eee; text-align: center; font-weight: bold; line-height: 1.1; pointer-events: none; min-height: 18px; display: flex; align-items: flex-start; justify-content: center; }
        /* ── CDU 버튼 디자인(실기 CDU 사진 · 크기·글씨 90 %) — 회색 바탕 위 검은 사각 버튼 · 밝은 테두리 · 아이콘 위 · 글자는 버튼 안 아래 ── */
        #mainContentArea:has(> .home-grid), #mainContentArea:has(> .acsys-page > .home-grid) {
            background: radial-gradient(ellipse at 30% 20%, #8a8c8e 0%, #6f7173 45%, #5d5f61 100%); }
        .home-grid { gap: 7px 6px; padding: 6px 2px; }
        .home-icon-wrapper { width: 19%; height: 60px; box-sizing: border-box; justify-content: space-between; padding: 5.4px 2.7px 4.5px;
            background: linear-gradient(to bottom, #20262c 0%, #07090b 55%, #000 100%); border: 2px solid #d4d8db; border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.12); transition: transform 0.05s, border-color 0.1s; }
        .home-icon-wrapper:active { transform: scale(0.95); border-color: #2fe0e0; }
        .home-icon-wrapper .icon-box, .home-icon-wrapper .icon-box.func-active { width: 100%; height: 31px; margin: 0; border: none !important;
            background: none !important; box-shadow: none; border-radius: 0; overflow: visible; }
        .home-icon-wrapper .icon-box:active { transform: none; }
        .home-icon-wrapper .icon-box svg { width: auto; height: 100%; max-width: 80%; }
        .home-icon-wrapper .icon-label { font-size: 9px; line-height: 1.05; color: #fff; min-height: 0; align-items: center;
            font-family: var(--f-ui); text-shadow: 0 1px 1px #000; }
        /* Waypoint Info — 사진처럼 3칸씩(마지막 줄 Create Waypoint · Airport INFO 는 가운데) */
        .wpt-grid { gap: 9px 8px; padding-top: 10px; }
        .wpt-grid .home-icon-wrapper { width: 26%; }
        /* Aircraft Systems — 사진의 자리: 4칸 격자 두 줄(빈칸 하나) · 아래 한 줄은 바닥에 */
        #mainContentArea:has(> .acsys-grid) { display: flex; flex-direction: column; }
        .acsys-grid { display: grid; grid-template-columns: repeat(4, 19%); justify-content: center; gap: 7px 6px; }
        .acsys-grid .home-icon-wrapper { width: 100%; }
        .acsys-grid.acsys-bot { margin-top: auto; }
        .acsys-empty { height: 60px; }
        .acsys-iconly .icon-box, .acsys-iconly .icon-box.func-active { height: 100%; }
        .acsys-iconly .icon-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
        .acsys-txtbtn { justify-content: center; gap: 4px; }
        .acsys-txt { font: bold 9px/1.1 'Helvetica Neue', Arial, sans-serif; color: #fff; text-align: center; text-shadow: 0 1px 1px #000; pointer-events: none; }
        .acsys-txtbtn .acsys-sub { color: #2fe0ff; font-size: 11px; font-weight: bold; }
        
        /* PERF Page Styles */
        .perf-row { display: flex; justify-content: space-between; margin-bottom: 12px; align-items: center; }
        .perf-label { font-size: 8px; color: #ccc; margin-bottom: 2px; }
        .perf-val-box { border: 1px solid var(--active-blue); background: #000; padding: 4px 8px; border-radius: 4px; color: var(--text-green); font-size: 12px; font-weight: bold; min-width: 50px; text-align: center; cursor: pointer; transition: background 0.1s; }
        .perf-val-box:active { background: #222; }
        .perf-result-box { background: #1a1a1a; border: 1px solid #555; padding: 3px 2px; border-radius: 4px; color: white; font-size: 11px; font-weight: bold; min-width: 45px; text-align: center; display: flex; align-items: center; justify-content: center; }
        .perf-result-title { font-size: 6.5px; color: var(--text-cyan); text-align: center; margin-bottom: 2px; line-height: 1.1; }
        
        /* Error/Warning Animation */
        @keyframes blink { 50% { opacity: 0.4; } }

/* Ship Control */
#ship-panel {
  display: none; position: absolute; bottom: 55px; right: 8px; z-index: 1100;
  width: 196px; background: #111; border: 1.5px solid #2a2a2a; border-radius: 10px;
  padding: 10px; font-family: 'Arial', sans-serif;
  box-shadow: 0 8px 24px rgba(0,0,0,0.85);
}
.ship-tab {
  flex: 1; background: #1a1a1a; border: 1px solid #3a3a3a; color: #666;
  border-radius: 4px; padding: 5px 0; font-size: 9px; font-weight: bold;
  cursor: pointer; letter-spacing: 0.5px; transition: background 0.1s;
}
.ship-tab.ship-tab-active { background: #0d2040; border-color: var(--c-link); color: var(--c-link); }
/* 난이도 — 상·중·하를 색으로 가른다 */
.ship-lvl { font-size: 11px; padding: 4px 0 3px; line-height: 1.2; }
.ship-lvl small { display: block; font-size: 6.5px; font-weight: normal; letter-spacing: 0; opacity: 0.85; }
.ship-lvl.ship-tab-active[data-lvl="HI"]  { background: #3a0f0f; border-color: #ff6b6b; color: #ff8a8a; }
.ship-lvl.ship-tab-active[data-lvl="MID"] { background: #3a2a00; border-color: #ffb74d; color: #ffcc66; }
.ship-lvl.ship-tab-active[data-lvl="LO"]  { background: #0d2a14; border-color: #4ade80; color: #6ee79a; }
.ship-num {
  background: radial-gradient(circle at 35% 35%, #3c3c3c, #111);
  border: 0.7px solid #555; border-radius: 50%; color: #fff;
  font-size: 15px; font-weight: bold; width: 100%; aspect-ratio: 1;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; box-shadow: 0 2px 5px rgba(0,0,0,0.6);
  transition: transform 0.05s, background 0.1s;
}
.ship-num:active { transform: scale(0.91); background: radial-gradient(circle at 35% 35%, #555, #222); }
.ship-clr { background: radial-gradient(circle at 35% 35%, #3a1010, #1a0000) !important; border-color: #772222 !important; font-size: 9px !important; }
.ship-ent { background: radial-gradient(circle at 35% 35%, #0d1f4a, #060e20) !important; border-color: #3355bb !important; color: #88aaff !important; font-size: 9px !important; }
.sim-btn.ship-active { background: #1a3050; border-color: var(--c-link); color: var(--c-link); }
/* ── 야간(Night) 모드: 밝은 지도/차트를 어둡게, 붉은 딤 오버레이 ── */
body.night-mode #map, body.night-mode #map3d { filter: brightness(0.5) contrast(1.05); }
body.night-mode #pfd { filter: brightness(0.72); }
body.night-mode #pdfViewArea, body.night-mode #cdu-wrap { filter: brightness(0.72); }
/* 디자인 B ⑤ — 야간 모드를 모든 계기 · 콘솔 화면에 한꺼번에(53-design-b.js) · 화면 꾸밈(탭 · 단추 줄)도 조금 낮춘다 */
body.night-mode #lcon-wrap, body.night-mode #ovhd-wrap, body.night-mode #povhd-wrap, body.night-mode #sysp-wrap, body.night-mode #arc-wrap,
body.night-mode #grip-wrap, body.night-mode .cnp-wrap, body.night-mode #msn-root, body.night-mode #atc-root { filter: brightness(0.72); }
body.night-mode #left-tabs, body.night-mode #mid-tabs, body.night-mode #page-tabs, body.night-mode #bot-tabs, body.night-mode #ctl3d { filter: brightness(0.65); }
/* NVG 를 쓰면(29-env.js env.nvg) 계기 화면은 녹색 NVG 호환 조명 — 고글이 하얗게 타지 않게 */
body.nvg-light #pfd, body.nvg-light #cdu-wrap, body.nvg-light #lcon-wrap, body.nvg-light #ovhd-wrap, body.nvg-light #povhd-wrap,
body.nvg-light #sysp-wrap, body.nvg-light #arc-wrap, body.nvg-light .cnp-wrap { filter: grayscale(1) sepia(1) hue-rotate(55deg) saturate(2.2) brightness(0.62) !important; }
body.nvg-light::after { background: rgba(0, 30, 0, 0.16) !important; }
body.night-mode::after {
  content: ''; position: fixed; inset: 0; z-index: 4000; pointer-events: none;
  background: rgba(40,0,0,0.16); mix-blend-mode: multiply;
}

/* ── 시작 안내 오버레이 ── */
/* ── 시작 잠금(비밀번호) — 무엇보다 위에서 앱 전체를 덮는다 ── */
#gate-overlay {
  position: fixed; inset: 0; z-index: 2147483000;
  display: flex; align-items: center; justify-content: center; overflow-y: auto; padding: 16px 0;
  background: radial-gradient(circle at 50% 40%, #102030 0%, #05080c 70%);
}
body.gate-open #gate-overlay { display: none; }
#gate-box {
  display: flex; flex-direction: column; align-items: stretch; gap: 10px;
  width: min(300px, calc(100vw - 32px)); padding: 24px 20px;
  background: #0d151d; border: 1px solid #2a3a4a; border-radius: 10px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.6); margin: auto;
}
#gate-box .gate-title { color: var(--c-accent); font: bold 17px Helvetica, Arial, sans-serif; text-align: center; letter-spacing: 1px; }
#gate-box .gate-sub { color: #9fb0c0; font-size: 13px; text-align: center; }
#gate-pw {
  font-size: 16px; padding: 10px 12px; border-radius: 6px;
  border: 1px solid #3a4a5a; background: #05080c; color: #fff; outline: none;
}
#gate-pw:focus { border-color: var(--c-accent); }
#gate-ok {
  font-size: 15px; font-weight: bold; padding: 10px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--c-accent); background: rgba(0,229,255,0.15); color: var(--c-accent);
}
#gate-msg { min-height: 16px; color: #ff6666; font-size: 12px; text-align: center; }
#gate-mode { display: none; flex-direction: column; gap: 10px; }
#gate-box.choose > :not(#gate-mode):not(.gate-title) { display: none; }
#gate-box.choose #gate-mode { display: flex; }
.gate-mode-btn { display: flex; flex-direction: column; gap: 3px; align-items: center; padding: 12px 10px; border-radius: 8px; cursor: pointer;
                 border: 1px solid #2f5a6a; background: rgba(0,229,255,0.08); color: #e8f6ff; font-size: 15px; }
.gate-mode-btn span { font-size: 11px; color: #8fa6b6; }
#gate-ac { display: flex; gap: 8px; flex-wrap: wrap; }
.gate-ac-btn { flex: 1 1 140px; display: flex; flex-direction: column; gap: 3px; align-items: center; padding: 10px 8px; border-radius: 8px; cursor: pointer;
  background: rgba(255,255,255,0.04); border: 1px solid var(--c-line); color: #d8e4ee; font-size: 14px; }
.gate-ac-btn span { font-size: 11px; color: #8fa6b6; }
.gate-ac-btn.on { border-color: #ffd23a; background: rgba(255,210,58,0.16); color: #fff; }
.gate-ac-ico { position: absolute; left: 6px; top: 50%; transform: translateY(-50%); width: 26px; height: 26px; font-style: normal; }
.gate-ac-ico svg { width: 26px; height: 26px; }
.gate-ac-btn:has(.gate-ac-ico) { position: relative; padding-left: 36px; }
.acui-tour { position: fixed; right: 16px; bottom: 16px; z-index: 29000; width: min(340px, calc(100vw - 32px)); background: rgba(14,22,32,0.96); color: #e6edf3; border: 1px solid #ffd23a; border-radius: 10px; padding: 12px 14px; box-shadow: 0 6px 24px rgba(0,0,0,0.5); font: 13px/1.5 sans-serif; }
.acui-tour-h { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.acui-tour-h span { color: #8fa6b6; font-size: 11px; }
.acui-tour p { margin: 8px 0 10px; }
.acui-tour-b { display: flex; gap: 6px; justify-content: flex-end; }
.gate-mode-btn:hover, .gate-mode-btn:focus { border-color: var(--c-accent); background: rgba(0,229,255,0.18); outline: none; }
#gate-box.shake { animation: gate-shake 0.35s; }
@keyframes gate-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
#help-overlay {
  position: fixed; inset: 0; z-index: 5000;
  background: rgba(0,0,0,0.72);
  display: flex; align-items: center; justify-content: center;
}
#help-panel {
  width: min(560px, 92vw); max-height: 86vh;
  background: #0c1118; border: 1px solid #3a6ea5; border-radius: 10px;
  display: flex; flex-direction: column; overflow: hidden;
  box-shadow: 0 8px 40px rgba(0,0,0,0.8);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
#help-head {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 14px; background: #101a28; border-bottom: 1px solid #24405e;
  color: var(--c-link); font-size: 14px; font-weight: bold; letter-spacing: 0.5px;
}
#help-head button {
  background: none; border: none; color: #ff6655; font-size: 16px; font-weight: bold;
  cursor: pointer; padding: 0 4px;
}
#help-body {
  padding: 10px 16px; overflow-y: auto; -webkit-overflow-scrolling: touch;
  color: #ccc; font-size: 12px; line-height: 1.55;
}
#help-body h3 { color: #8ac6ff; font-size: 12px; margin: 10px 0 4px; letter-spacing: 0.5px; }
#help-body ul { margin: 0 0 4px; padding-left: 18px; }
#help-body li { margin-bottom: 2px; }
#help-body b { color: #ffd54f; font-weight: bold; }
#help-body table {
  width: 100%; border-collapse: collapse; margin: 4px 0; font-size: 11px;
}
#help-body td { border: 1px solid #223349; padding: 3px 7px; }
#help-body td b { color: #7fffb0; }
#help-body .help-note { color: #778; font-size: 10px; margin-top: 4px; }
#help-foot {
  display: flex; justify-content: space-between; align-items: center;
  padding: 9px 14px; background: #101a28; border-top: 1px solid #24405e;
}
#help-foot label { color: #99a; font-size: 11px; display: flex; align-items: center; gap: 6px; cursor: pointer; }
#help-foot button {
  background: #14324f; border: 1px solid #4a90d9; color: #8ac6ff;
  font-size: 12px; font-weight: bold; padding: 7px 20px; border-radius: 5px; cursor: pointer;
}
#help-foot button:active { background: #1e4a75; color: #fff; }

/* ── UPPER CONSOLE(상부 콘솔 · js/17-upper.js) — 1000×950 설계 크기를 창에 맞춰 통째로 줄이고 키운다 ── */
#ovhd-wrap, #lcon-wrap { position: relative; overflow: hidden; background: #15171a; }
/* SYSTEM 창(js/18-system.js) — 캔버스 하나에 MFD 계통 화면 */
#sysp-wrap { position: relative; overflow: hidden; background: #000; }
#grip-wrap { position: relative; overflow: auto; background: #0b0e12; }
#grip-wrap .grip-row { display: flex; gap: 10px; justify-content: center; align-items: stretch; height: 100%; padding: 8px; box-sizing: border-box; }
#grip-wrap .grip-cell { flex: 1 1 0; min-width: 0; max-width: 460px; display: flex; flex-direction: column; align-items: center; }
#grip-wrap .grip-t { color: #8fa6b6; font: bold 11px 'Helvetica Neue', Arial, sans-serif; letter-spacing: 1px; margin: 2px 0 4px; }
#grip-wrap .grip-cell > div:last-child { flex: 1 1 auto; min-height: 0; width: 100%; display: flex; justify-content: center; }
#grip-wrap svg { height: 100%; width: auto; max-width: 100%; touch-action: none; user-select: none; }
#sysp-wrap canvas { display: block; }
/* SYSTEM 창 Map 화면(18-system.js) — 큰 칸에 얹은 2D 지도 */
/* SAR CONTROL(24-sar.js) — 함정 설정창과 같은 꼴 */
#sar-panel { display: none; position: fixed; top: 70px; right: 130px; z-index: 1200; width: 214px; background: #111;
  border: 1.5px solid #2a2a2a; border-radius: 10px; padding: 10px; font-family: Arial, sans-serif; color: #cde;
  box-shadow: 0 8px 24px rgba(0,0,0,0.85); }
#sar-panel .sar-hd { color: #ff9a3c; font-size: 10px; font-weight: bold; text-align: center; letter-spacing: 1px;
  border-bottom: 1px solid #222; padding-bottom: 6px; margin-bottom: 8px; position: relative; cursor: grab; user-select: none; touch-action: none; }
#sar-panel .sar-in { display: flex; gap: 3px; } #sar-panel .sar-in input { flex: 1; min-width: 0; background: #0b0b0b; color: #eee; border: 1px solid #3a3a3a; border-radius: 3px; font-size: 11px; padding: 3px 4px; } #sar-panel .sar-in .ship-tab { flex: none; width: auto; padding: 3px 7px; }
#sar-panel .sar-hint { color: #777; font-size: 9px; line-height: 1.3; margin: 2px 0 4px; } #sar-panel .sar-pos { color: #ffcc66; font-size: 10px; font-family: monospace; margin: 3px 0; }
#sar-panel .sar-geo { display: flex; flex-direction: column; gap: 2px; font-size: 10px; color: #aaa; } #sar-panel .sar-geo-it { text-align: left; background: #1a1a1a; border: 1px solid #333; color: #ddd; border-radius: 3px; padding: 3px 5px; cursor: pointer; font-size: 10px; }
#sar-panel .sar-geo-it b { display: block; color: #fff; } #sar-panel .sar-geo-it span { display: block; color: #889; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#sar-panel { width: 250px; }
#sar-panel .sar-x { position: absolute; right: -2px; top: -4px; background: none; border: 0; color: #888; font-size: 13px; cursor: pointer; }
#sar-panel .sar-on { width: 100%; background: #1a1a1a; border: 1px solid #3a3a3a; color: #ccc; border-radius: 4px; padding: 6px 0; font-size: 11px; font-weight: bold; cursor: pointer; }
#sar-panel .sar-on span { color: #888; } #sar-panel .sar-on.on { border-color: #33cc55; } #sar-panel .sar-on.on span { color: #4ade80; }
#sar-panel .sar-lbl { color: #666; font-size: 8px; letter-spacing: .5px; margin: 8px 0 4px; }
#sar-panel .sar-lbl b { font-size: 8px; }
#sar-panel .sar-row { display: flex; gap: 4px; }
#sar-panel .sar-row .ship-tab { font-size: 10px; padding: 6px 0; touch-action: none; }
#sar-panel .sar-h { font-size: 12px !important; padding: 9px 0 !important; }
#sar-panel .sar-st { margin: 8px 0; padding-top: 6px; border-top: 1px solid #1e1e1e; font-size: 10px; line-height: 16px; }
#sar-panel .sar-st b { color: #fff; }
#sar-panel .sar-bar { height: 6px; background: #222; border-radius: 3px; overflow: hidden; margin: 3px 0; }
#sar-panel .sar-bar i { display: block; height: 100%; }
/* HOIST CAM — SYSTEM 창 Video(HOIST) 큰 칸 */
#sysp-hoist { position: absolute; z-index: 3; overflow: hidden; background: #000; }
#sysp-hoist .hcam-map { position: absolute; inset: 0; }
#sysp-hoist .hcam-hud { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
#sysp-map { display: none; position: absolute; z-index: 2; overflow: hidden; background: #000; }
#sysp-map > #map-wrap { position: absolute; inset: 0; width: 100%; height: 100%; }
#ovhd-stage, .ov-stage { position: absolute; left: 0; top: 0; transform-origin: 0 0; user-select: none; -webkit-user-select: none; touch-action: none;
  font-family: var(--f-ui); color: #eef0f2; }
.ov-reset-btn { position: absolute; right: 6px; bottom: 6px; z-index: 2; background: #22262b; color: #9ab; border: 1px solid #3a4250;
  border-radius: 4px; font-size: 10px; padding: 3px 8px; cursor: pointer; }
.ov-plate { position: absolute; background: linear-gradient(#35383c, #2a2d30); border: 2px solid #111; border-radius: 6px;
  box-shadow: inset 0 0 0 1px #474b50, 0 2px 6px #000; }
.ov-screw { position: absolute; width: 12px; height: 12px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #777, #222);
  box-shadow: inset 0 0 0 1px #111; }
.ov-screw::after { content: ''; position: absolute; left: 2px; right: 2px; top: 5px; height: 2px; background: #111; }
.ov-screw.a { left: 8px; top: 8px; } .ov-screw.b { right: 8px; top: 8px; } .ov-screw.c { left: 8px; bottom: 8px; } .ov-screw.d { right: 8px; bottom: 8px; }
.ov-plate > div { position: absolute; width: 0; height: 0; }
.ov-title, .ov-pl, .ov-rl, .ov-lbl { position: absolute; left: 0; transform: translateX(-50%); white-space: nowrap; text-align: center;
  font-weight: bold; letter-spacing: .3px; pointer-events: none; }
.ov-title { bottom: 42px; font-size: 13px; line-height: 1.05; }
.ov-sub { font-size: 9px; font-weight: bold; }
.ov-pl { font-size: 10px; }
.ov-pl.top { top: -40px; } .ov-pl.bot { top: 27px; }
.ov-pl.side { left: -18px; top: -6px; transform: translateX(-100%); }
.ov-lbl { transform: translate(-50%, -50%); font-size: 13px; } .ov-lbl.sm { font-size: 10px; }
.ov-br { height: 8px !important; border: 2px solid #dde; border-bottom: none; }
.ov-br span { position: absolute; left: 50%; top: -9px; transform: translateX(-50%); background: #32353a; padding: 0 6px;
  font-size: 13px; font-weight: bold; white-space: nowrap; }
/* 토글 */
.ov-tg, .ov-guard, .ov-rot, .ov-pb, .ov-th { cursor: pointer; }
.ov-bez { position: absolute; left: -12px; top: -12px; width: 24px; height: 24px; border-radius: 50%;
  background: radial-gradient(circle, #6a6d70 30%, #2a2c2e 70%); box-shadow: 0 0 0 2px #0e0f10, 0 2px 3px #000; }
.ov-lever { position: absolute; left: 7px; width: 10px; height: 19px; border-radius: 5px;
  background: linear-gradient(90deg, #8d9095, #f2f3f4 45%, #9a9da1); box-shadow: 0 2px 3px rgba(0,0,0,.6); transition: all .08s; }
[data-p="up"] .ov-lever { bottom: 10px; }
[data-p="dn"] .ov-lever { top: 10px; }
[data-p="mid"] .ov-lever { top: 5px; left: 5px; width: 14px; height: 14px; border-radius: 50%; }
.ov-tg.red .ov-lever { background: linear-gradient(90deg, #5c1010, #d43a32 45%, #6b1512); }
.ov-tg.big .ov-lever { left: 6px; width: 12px; height: 22px; }
.ov-tg.paddle .ov-lever { left: 5px; width: 14px; border-radius: 2px; background: linear-gradient(90deg, #6a5e4c, #c9b89a 45%, #6a5e4c); }
.ov-tg.tiny .ov-title { font-size: 11px; }
/* 덮개 스위치 */
.ov-cover { z-index: 2; position: absolute; left: -24px; top: -66px; width: 48px; height: 118px; border-radius: 6px 6px 4px 4px;
  background: linear-gradient(90deg, #6d0f0f, #d0302a 45%, #7a1210); box-shadow: 0 4px 6px #000; transform-origin: 50% 0;
  transition: transform .15s; display: flex; align-items: flex-end; justify-content: center; cursor: pointer; }
.ov-cover b { color: #f4f4f4; font-size: 40px; line-height: 1; margin-bottom: 14px; }
.ov-guard.open .ov-cover { transform: translateY(-28px) scaleY(.32); }
.ov-guard .ov-title { bottom: 74px; }
.ov-guard.hazard .ov-cover { left: -46px; top: -24px; width: 92px; height: 56px; border-radius: 3px;
  background: repeating-linear-gradient(135deg, #e8b012 0 9px, #1a1a1a 9px 18px); border: 3px solid #e8b012; }
.ov-guard.hazard .ov-title { bottom: 30px; font-size: 11px; color: #111; background: #e8b012; padding: 1px 4px; z-index: 1; }
.ov-guard.hazard.open .ov-cover { transform: translateY(-34px) scaleY(.25); }
/* 노브 */
.ov-knob { position: absolute; left: -30px; top: -30px; width: 60px; height: 60px; border-radius: 50%;
  background: radial-gradient(circle at 42% 35%, #e4e6e8, #9a9ea2 55%, #5a5d60); box-shadow: 0 4px 8px #000, 0 0 0 3px #1c1d1f;
  transition: transform .12s; }
.ov-ptr { position: absolute; left: 27px; top: 3px; width: 5px; height: 27px; border-radius: 3px; background: #fbfbfb; box-shadow: 0 0 0 1px #333; }
.ov-rot.sm .ov-knob { left: -22px; top: -22px; width: 44px; height: 44px; }
.ov-rot.sm .ov-ptr { left: 19px; height: 20px; }
.ov-rot.dim .ov-knob { box-shadow: 0 4px 8px #000, 0 0 0 3px #1c1d1f, 0 0 0 6px #d8d8d8; }
.ov-rl { transform: translate(-50%, -50%); font-size: 10.5px; pointer-events: auto; cursor: pointer; padding: 5px 6px; border-radius: 4px; }
/* 터치 영역 — 글자 쪽을 누르면 그 위치로(17-upper.js _ovhdZones). 누르는 동안 살짝 밝힌다 · ZONES 로 테두리를 본다 */
.ov-hit { position: absolute; border-radius: 4px; cursor: pointer; z-index: 1; -webkit-tap-highlight-color: transparent; }
.ov-hit:active, .ov-rl:active { background: rgba(255, 255, 255, 0.10); }
.ov-zones .ov-hit { outline: 1px dashed rgba(0, 229, 255, 0.75); background: rgba(0, 229, 255, 0.06); }
.ov-zones .ov-rl { outline: 1px dashed rgba(255, 210, 0, 0.8); }
.ov-zones-btn { position: absolute; right: 62px; bottom: 6px; z-index: 2; background: #22262b; color: #9ab; border: 1px solid #3a4250;
  border-radius: 4px; font-size: 10px; padding: 3px 8px; cursor: pointer; }
.ov-zones-btn.on { color: var(--c-accent); border-color: var(--c-accent); }
.ov-rot .ov-title { bottom: 72px; }
.ov-rot.sm .ov-title { bottom: 56px; }
/* 누름 버튼 · T-핸들 */
.ov-btn { position: absolute; left: -13px; top: -13px; width: 26px; height: 26px; border-radius: 4px;
  background: linear-gradient(#f4f2ea, #c9c6bc); box-shadow: 0 3px 0 #77756d, 0 4px 5px #000; transition: all .05s; }
.ov-lv .ov-slot { position: absolute; left: -9px; top: -15px; width: 18px; border-radius: 9px; background: #0d0e10; box-shadow: inset 0 0 0 2px #1d1f22; }
.ov-lvh { position: absolute; left: -24px; width: 48px; height: 36px; border-radius: 7px; transition: top .12s;
  background: linear-gradient(#e6e8ea, #9fa3a7 55%, #6e7276); box-shadow: 0 4px 6px #000; }
.ov-lvh i { position: absolute; left: 6px; right: 6px; top: 16px; height: 4px; background: #333; border-radius: 2px; }
.ov-lv[data-p="OFF"] .ov-lvh { background: linear-gradient(#ffb3a8, #d9473a 55%, #8a2018); }
/* 하부 콘솔 조작(19-lower.js) — 눌러 두는 사각 버튼 · 키 · 표시등 · 표시창 */
.ov-lpb, .ov-key { cursor: pointer; }
.ov-sq { position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; box-sizing: border-box;
  border-radius: 4px; font-weight: bold; font-size: 11px; line-height: 1.1; color: #6a6e72; pointer-events: none;
  background: linear-gradient(#2c2f33, #1c1e21); box-shadow: 0 0 0 2px #0e0f10, 0 3px 4px #000, inset 0 0 0 1px #4a4f55; transition: all .06s; }
.ov-lpb.in .ov-sq { color: var(--c-caution); text-shadow: 0 0 6px rgba(255,176,0,.7); box-shadow: 0 0 0 2px #0e0f10, 0 1px 2px #000, inset 0 0 0 1px #806020; transform: translateY(1px); }
.ov-lpb.grn.in .ov-sq { color: #5cf07e; text-shadow: 0 0 6px rgba(92,240,126,.7); box-shadow: 0 0 0 2px #0e0f10, 0 1px 2px #000, inset 0 0 0 1px #206030; }   /* 녹색 ON(MPP · AVCS) — 무전기 글씨 빛 */
.ov-key .ov-sq { background: linear-gradient(#e9e7df, #bdbab2); color: #222; box-shadow: 0 3px 0 #77756d, 0 4px 5px #000; }
.ov-key.pressed .ov-sq { transform: translateY(2px); box-shadow: 0 1px 0 #77756d; }
.ov-lamp .ov-sq { font-size: 10px; color: #3c4a3c; background: #111; }
.ov-lamp.on .ov-sq { color: #001a00; background: #3ad13a; box-shadow: 0 0 8px #3ad13a, 0 0 0 2px #0e0f10; }
/* CDU 꺼짐 — 배터리 단독이면 CDU2(기장)는 전원이 없다(36-kuhsys.js) */
#cdu-nopwr { position: absolute; inset: 0; z-index: 50; background: #000; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #445; font: bold 14px Helvetica Neue, Arial, sans-serif; }
#cdu-nopwr b { font-size: 22px; color: #556; }
/* HOCAS MEP CTL — DOI(제어 대상 화면) 표시(36-kuhsys.js) */
#pfd-wrap.hocas-doi, #sysp-wrap.hocas-doi, #map-wrap.hocas-doi { outline: 3px solid #2fe0e0; outline-offset: -3px; }
/* CDU System Tests — Lamp Test: 콘솔 램프 · 눌러 두는 버튼 글씨를 모두 켠다(36-kuhsys.js) */
.lamptest .ov-lamp .ov-sq { color: #001a00; background: #3ad13a; box-shadow: 0 0 8px #3ad13a, 0 0 0 2px #0e0f10; }
.lamptest .ov-lpb .ov-sq { color: var(--c-caution); text-shadow: 0 0 6px rgba(255,176,0,.7); }
/* 절차 훈련판(js/00-edition.js · Flightsimulator) — SIM 모드와 그 조작 버튼을 감춘다 */
/* 절차 훈련판(html.ed-proc) — SIM 조작 버튼도 종합판과 같다. 사이클릭 피치 · 롤만 잠긴다(00-edition.js CYCLIC_LOCK) —
   화면 STICK 의 원형 사이클릭은 흐리게 · 누르지 못하게(GYRO 도 사이클릭이라 감춘다) */
html.ed-proc #vstick .vs-cyc { opacity: 0.3; pointer-events: none; }
html.ed-proc #gyro-btn, html.ed-proc #gyro-align-btn { display: none !important; }
/* CDU 실기 GTC 화면(18-system.js — Fuel Configuration · Video Settings) */
/* 칸이 넘치면 위아래로 밀어 본다(터치 · 휠) — 스크롤 막대를 보여 넘친 칸이 있음을 알린다 */
#mainContentArea { touch-action: pan-y; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
#mainContentArea::-webkit-scrollbar { width: 6px; }
#mainContentArea::-webkit-scrollbar-thumb { background: #3f5b70; border-radius: 3px; }
#mainContentArea::-webkit-scrollbar-track { background: transparent; }
.gtc-page .nav-btn { flex: 1; width: auto; max-width: none; height: 32px; min-height: 32px; font-size: 12px; padding: 2px 4px; white-space: nowrap; }
.gtc-sim { padding: 8px 6px 4px; color: #cde; font-size: 12px; border-top: 1px solid #1e2a33; margin-top: 10px; }
.gtc-page { position: relative; padding: 8px 8px 10px; color: #fff; font-family: var(--f-ui); }
.gtc-head { margin: 0 auto 10px; width: fit-content; padding: 2px 18px; border-radius: 0 0 10px 10px; background: linear-gradient(#1d3b52, #0d2234);
  color: #9fe7ff; font-weight: bold; font-size: 13px; letter-spacing: .3px; }
.gtc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.gtc-grid.three { grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
.gtc-btn { min-height: 62px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; cursor: pointer; text-align: center;
  background: linear-gradient(#262b30, #08090a 40%); border: 1px solid #3a4652; border-top: 3px solid #4f6a82; border-radius: 4px;
  box-shadow: 0 2px 4px #000; padding: 6px 4px; user-select: none; }
.gtc-btn:active { filter: brightness(1.4); }
.gtc-t { font-size: 13px; font-weight: bold; color: #fff; }
.gtc-v { font-size: 16px; font-weight: bold; color: #4fe3d0; letter-spacing: .5px; }
.gtc-bar { width: 60%; height: 7px; border-radius: 4px; background: #555; box-shadow: inset 0 1px 2px #000; }
.gtc-bar.on { background: linear-gradient(#b7f27a, #6ccf2a); }
.gtc-rows { margin-top: 10px; display: flex; flex-direction: column; gap: 6px; }
.gtc-row { display: grid; grid-template-columns: 78px 34px 1fr 34px; gap: 4px; align-items: stretch; padding: 4px; border: 1px solid #3a4652; border-radius: 4px; background: #0b0d0f; }
.gtc-rl { font-size: 12px; font-weight: bold; display: flex; flex-direction: column; justify-content: center; }
.gtc-rl b { font-size: 12px; color: #fff; margin-top: 2px; }
.gtc-pm { display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: bold; color: #cfd8df; cursor: pointer;
  background: linear-gradient(#2a3036, #0b0d0f); border: 1px solid #3a4652; border-top: 2px solid #4f6a82; border-radius: 3px; user-select: none; }
.gtc-pm:active { filter: brightness(1.5); }
.gtc-slide { position: relative; background: #050607; border: 1px solid #2a323a; border-radius: 3px; overflow: hidden; min-height: 34px; }
.gtc-slide i { position: absolute; left: 0; bottom: 0; height: 100%; background: linear-gradient(to top right, #1d6fa8 50%, transparent 50%); }
.gtc-slide u { position: absolute; top: 2px; bottom: 2px; width: 8px; margin-left: -4px; border-radius: 2px; background: linear-gradient(90deg, #2f8f63, #6fe3a7, #2f8f63); }
.gtc-pick { position: absolute; left: 50%; top: 40px; transform: translateX(-30%); width: 42%; display: flex; flex-direction: column; gap: 4px;
  padding: 4px; background: #000; border: 2px solid #5b6b78; border-radius: 4px; box-shadow: 0 6px 16px #000; z-index: 5; }
.gtc-opt { min-height: 40px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 15px; cursor: pointer;
  background: linear-gradient(#262b30, #08090a 40%); border: 1px solid #3a4652; border-top: 3px solid #4f6a82; border-radius: 3px; }
.gtc-opt.sel { color: #4fe3d0; }
/* 하부 콘솔 전원 없음(19-lower.js lconPowerSync) — 버튼 글씨 · 표시등이 꺼진다 */
.lcon-nopwr .ov-lpb.in .ov-sq { color: #555 !important; text-shadow: none !important; }
.lcon-nopwr .ov-lamp.on .ov-sq { color: #3c4a3c !important; background: #111 !important; box-shadow: none !important; }
.lcon-nopwr .npx-led { background: radial-gradient(circle at 40% 35%, #c7c9cc, #6c6f73) !important; box-shadow: 0 0 0 2px #222, 0 0 0 3px #888 !important; }
/* Bell 206 항공전자 스택(js/26-b206radio.js) — 하부 콘솔 자리(980×1400) */
/* Bell 206 — CDU · UPPER CONSOLE 이 없다(00-aircraft.js acScrOk) — 탭 · 단독 · 조종석 버튼을 감춘다 */
html.ac-b206 .page-tab[data-sel="cdu"], html.ac-b206 .page-tab[data-sel="ovhd"], html.ac-b206 .page-tab[data-sel="sysp"], html.ac-b206 #cdu-solo-btn,
html.ac-b206 #ctl3d #cduov-btn, html.ac-b206 #ctl3d #upperc-btn, html.ac-b206 #ctl3d #upperc-btn.show { display: none !important; }
html:not(.ac-aw189):not(.ac-cn235) .page-tab.msn-tab { display: none !important; }
/* AS565MB 팬더 — UPPER CONSOLE · SYSTEM(흰수리 유리 MFD 계통)이 없다(00-aircraft.js acScrOk) */
html.ac-as565 .page-tab[data-sel="ovhd"], html.ac-as565 .page-tab[data-sel="sysp"] { display: none !important; }
html.ac-as565 #pfd-ov { background: transparent; border: 0; box-shadow: none; min-height: 0; min-width: min(260px, calc(100% - 120px)); }   /* Vendor(전탐석) — 흰수리 · CN-235 */
/* CN-235 — 고정익: UPPER CONSOLE · SYSTEM(흰수리 계통) · 회전익 특성 · HOVER 단추가 없다 */
html.ac-cn235 .page-tab[data-sel="ovhd"], html.ac-cn235 .page-tab[data-sel="sysp"], html.ac-cn235 .page-tab[data-sel="lcon"], html.ac-cn235 #ctl3d #lconc-btn, html.ac-cn235 #ctl3d #lconc-btn.show, html.ac-cn235 #ctl3d #upperc-btn, html.ac-cn235 #ctl3d #upperc-btn.show,
html.ac-cn235 [data-act="toggleRotorChar"], html.ac-cn235 [data-act="toggleRcOpt"], html.ac-cn235 [data-act="setRotorDir"],
html.ac-cn235 [data-act="toggleHoverPage"], html.ac-cn235 [data-act="toggleHoverPosition"], html.ac-cn235 [data-act="toggleGspd"] { display: none !important; }
/* ATC 관제석(41-atc.js) */
#atc-wrap { position: relative; container-type: inline-size; }
@container (max-width: 760px) { #atc-root .atc-body { flex-direction: column; } #atc-root .atc-side { width: auto; max-height: 42%; border-left: 0; border-top: 1px solid #1f3a2a; } } #atc-root { position: absolute; inset: 0; display: flex; flex-direction: column; background: #0b1210; color: #cfe8d8; font-family: "Helvetica Neue", Arial, sans-serif; }
#atc-root .atc-top { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; padding: 4px 8px; background: #050906; border-bottom: 1px solid #1f3a2a; font-size: 12px; }
#atc-root .atc-top b { color: #7dffa8; margin-right: 4px; } #atc-root select, #atc-root input { background: #0d1a13; color: #dff; border: 1px solid #2c4a38; border-radius: 3px; font-size: 12px; padding: 2px 4px; }
#atc-root .atc-sp { flex: 1; } #atc-root .atc-b { background: #12251a; border: 1px solid #2c4a38; color: #cfe; border-radius: 4px; padding: 3px 7px; font-size: 11px; cursor: pointer; } #atc-root .atc-b.on { background: #1f6f3f; color: #fff; border-color: #3fd07a; }
#atc-root .atc-body { flex: 1; min-height: 0; display: flex; } #atc-root .atc-scopes { flex: 1; min-width: 0; display: flex; gap: 2px; } #atc-root .atc-scopes canvas { flex: 1; min-width: 0; width: 100%; height: 100%; display: block; }
#atc-root .atc-side { width: 300px; flex: none; overflow-y: auto; border-left: 1px solid #1f3a2a; padding: 6px; font-size: 12px; }
#atc-root .atc-h { color: #7dffa8; font-weight: bold; margin: 6px 0 3px; } #atc-root .atc-list { display: flex; flex-direction: column; gap: 2px; }
#atc-root .atc-t { text-align: left; background: #0d1a13; border: 1px solid #1f3a2a; color: #cfe; border-radius: 3px; padding: 3px 6px; font-size: 11px; cursor: pointer; } #atc-root .atc-t.on { border-color: #ffd23a; color: #ffd23a; }
#atc-root .atc-autorow { display: flex; gap: 6px; align-items: center; margin: 4px 0; font-size: 11px; color: #9fc; } #atc-root .atc-auto { font-size: 12px; padding: 4px 10px; font-weight: bold; } #atc-root .atc-auto.on { background: #8a1f1f; border-color: #ff6b6b; }
#atc-root .atc-par-rd { margin-top: 4px; padding: 4px; background: #08140d; border: 1px solid #1f3a2a; border-radius: 3px; font-size: 11px; } #atc-root .atc-cmd { display: flex; flex-wrap: wrap; gap: 3px; }
#atc-root .atc-in { display: flex; gap: 3px; width: 100%; } #atc-root .atc-in input { flex: 1; min-width: 0; } #atc-root .atc-log { font-size: 11px; font-family: monospace; } #atc-root .atc-log .in { color: #ffd23a; }
@media (max-width: 760px) { #atc-root .atc-body { flex-direction: column; } #atc-root .atc-side { width: auto; max-height: 45%; border-left: 0; border-top: 1px solid #1f3a2a; } }
#atc-root .atc-scopes.v-both { flex-direction: row; } @container (max-width: 700px) { #atc-root .atc-scopes.v-both { flex-direction: column; } }
#atc-reply { display: none; position: fixed; left: 50%; top: 64px; transform: translateX(-50%); z-index: 30010; flex-direction: column; gap: 4px; max-width: min(560px, 94vw); padding: 8px 12px; background: rgba(8,20,13,0.95); border: 1px solid #3fd07a; border-radius: 8px; color: #e8fff0; font-size: 13px; }
#atc-reply b { color: #7dffa8; } #atc-reply div { display: flex; gap: 4px; } #atc-reply .sim-btn { width: auto; flex: none; padding: 3px 10px; margin: 0; }

#msn-wrap { position: relative; overflow: hidden; background: #1b2026; }
html.ac-b206 #lcon-wrap .ov-reset-btn, html.ac-b206 #lcon-wrap .ov-zones-btn { display: none; }   /* 스위치 판이 없다 */
#b206rad { display: flex; flex-direction: column; gap: 6px; background: #121314; font-family: Arial, sans-serif; color: #c9cdd1; }
#b206rad button { font-family: Arial, sans-serif; cursor: pointer; }
.b2r-unit { position: relative; background: linear-gradient(#26292c, #16181a); border: 2px solid #3a3f44; border-radius: 6px; box-shadow: inset 0 0 0 3px #0d0e0f; flex: none; }
.b2r-aud { height: 190px; } .b2r-gns { height: 396px; } .b2r-rad { height: 190px; } .b2r-adf { height: 200px; } .b2r-xp { height: 200px; }
.b2r-brand { position: absolute; left: 28px; top: 12px; font-size: 15px; font-weight: bold; color: #b9bec3; letter-spacing: 1px; }
.b2r-model { position: absolute; right: 30px; top: 12px; font-size: 14px; font-weight: bold; color: #b9bec3; }
.b2r-tag { position: absolute; right: 30px; top: 8px; font-size: 15px; font-weight: bold; color: #b9bec3; letter-spacing: 1px; }
.b2r-knob { position: absolute; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #3a3e42, #0b0c0d 70%); border: 3px solid #5c6166; touch-action: none; cursor: pointer; }
.b2r-knob .b2r-kin { position: absolute; inset: 24%; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #44494e, #111 70%); border: 3px solid #6d7378; }
.b2r-knob.sm { width: 92px; height: 92px; left: 34px; top: 46px; }
.b2r-knob.mic { width: 104px; height: 104px; right: 70px; top: 44px; }
.b2r-knob.big { width: 128px; height: 128px; right: 40px; top: 28px; }
.b2r-knob.big.gl { left: 26px; right: auto; top: auto; bottom: 22px; }
.b2r-knob.big.gr2 { right: 26px; top: auto; bottom: 22px; }
.b2r-knob.mode { width: 92px; height: 92px; right: 60px; top: 26px; }
.b2r-knob.mode .b2r-kin::after { content: ''; position: absolute; left: 50%; top: 6%; width: 4px; height: 40%; margin-left: -2px; background: #ddd; transform-origin: 50% 110%; transform: rotate(var(--a, 0deg)); }
.b2r-knob.xd { position: relative; width: 76px; height: 76px; display: inline-block; margin: 0 46px; }
.b2r-ivl, .b2r-micl { position: absolute; font-size: 13px; font-weight: bold; color: #ff9a3a; }
.b2r-ivl { left: 30px; bottom: 16px; } .b2r-micl { right: 64px; bottom: 16px; } .b2r-ivl b, .b2r-micl b { color: #fff; }
.b2r-cdim { margin-left: 4px; color: #fff; } .b2r-cdim.term { color: #4fc3f7; } .b2r-cdim.apr { color: #7dff3a; }
.b2r-ptt { position: absolute; right: 186px; bottom: 10px; width: 54px; height: 30px; border-radius: 6px; border: 2px solid #5c6166; background: #1b1d1f; color: #ddd; font-weight: bold; font-size: 13px; touch-action: none; cursor: pointer; }
.b2r-ptt.on { background: #b71c1c; border-color: var(--c-warn); color: #fff; }
.b2r-txl { position: absolute; right: 250px; bottom: 16px; font-size: 13px; font-weight: bold; color: var(--c-warn); }
.b2r-gns.tx::after, .b2r-rad.tx::after { content: 'TX'; position: absolute; left: 12px; top: 8px; padding: 1px 6px; border-radius: 3px; background: #b71c1c; color: #fff; font-size: 13px; font-weight: bold; }
.b2r-arow { position: absolute; left: 160px; right: 200px; display: flex; justify-content: space-between; }
.b2r-arow.t { top: 30px; } .b2r-arow.b { top: 112px; }
.b2r-ab { width: 46px; height: 52px; border-radius: 4px; background: #1d1f21; border: 2px solid #4a4f54; display: flex; align-items: center; justify-content: center; padding: 0; }
.b2r-ab i { width: 22px; height: 30px; border-radius: 3px; background: #3a2a22; box-shadow: inset 0 0 4px #000; }
.b2r-ab.on i { background: #ff7a3a; box-shadow: 0 0 10px #ff6a2a, inset 0 0 4px #ffd0a0; }
.b2r-alab { position: absolute; left: 160px; right: 200px; top: 88px; font-size: 15px; font-weight: bold; color: #ff9a3a; text-align: center; letter-spacing: 1px; white-space: nowrap; }
.b2r-sl { position: absolute; left: 160px; font-size: 10px; color: #8a8f94; } .b2r-sl.t { top: 16px; } .b2r-sl.b { top: 168px; }
.b2r-scr { position: absolute; left: 200px; right: 200px; top: 40px; bottom: 70px; background: #1f6fd0; border: 4px solid #0b0c0d; border-radius: 4px; color: #fff; overflow: hidden; font-family: 'Courier New', monospace; font-weight: bold; }
.b2r-scr.off { background: #050607; }
.b2r-boot { position: absolute; inset: 0; padding: 10px 14px; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; font-size: 22px; color: #ffe27a; }
.b2r-boot b { color: #ffe27a; } .b2r-boot i { font-style: normal; color: #9df5c8; font-size: 19px; }
.b2r-ok { position: absolute; right: 14px; bottom: 10px; background: #ffb300; color: #6b3d00; padding: 2px 10px; border-radius: 3px; font-size: 18px; animation: b2rBlink 1s steps(2) infinite; }
.b2r-globe { position: absolute; right: 18px; top: 22px; width: 120px; height: 120px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #8fe64a 0 26%, #2a72d0 27%); border: 3px solid #9df5c8; }
@keyframes b2rBlink { 50% { opacity: 0.25; } }
.b2r-gl { position: absolute; left: 0; top: 0; bottom: 0; width: 34%; background: #000; padding: 8px 6px; box-sizing: border-box; }
.b2r-gf { margin-bottom: 14px; font-size: 22px; } .b2r-gf em { display: block; font-style: normal; font-size: 13px; color: #9aa; }
.b2r-gf b { display: block; color: #3ef; } .b2r-gf span { display: block; color: #fff; } .b2r-gf.foc span { outline: 2px solid #3ef; outline-offset: 1px; }
.b2r-gcdi { position: absolute; left: 6px; bottom: 6px; font-size: 16px; color: #3f3; }
.b2r-gr { position: absolute; left: 34%; right: 0; top: 0; bottom: 0; background: #000; padding: 8px 10px; box-sizing: border-box; }
.b2r-gnav > div { display: flex; justify-content: space-between; font-size: 21px; } .b2r-gnav em { font-style: normal; color: #9aa; } .b2r-gnav b { color: #f6f; }
.b2r-gwpt { color: #fff; font-size: 20px; margin-bottom: 4px; } .b2r-gwpt b { color: #f6f; }
.b2r-cdi { position: absolute; left: 12px; right: 12px; bottom: 10px; height: 18px; border: 2px solid #fff; border-radius: 3px; }
.b2r-cdi.off { text-align: center; font-size: 13px; color: #888; border-color: #555; }
.b2r-cdi i { position: absolute; top: -4px; width: 5px; height: 22px; margin-left: -2px; background: #f6f; }
.b2r-gfpl { font-size: 18px; } .b2r-gfpl em { display: block; font-style: normal; color: #3ef; font-size: 14px; margin-bottom: 4px; } .b2r-gfpl .act { color: #f6f; }
.b2r-gk { position: absolute; width: 56px; height: 56px; border-radius: 6px; background: #1d1f21; border: 2px solid #4a4f54; color: #ddd; font-size: 15px; font-weight: bold; }
.b2r-gk.cflip { left: 120px; top: 60px; } .b2r-gk.vflip { left: 120px; top: 136px; } .b2r-gk.cv { left: 160px; bottom: 30px; width: 40px; height: 40px; font-size: 11px; }
.b2r-gk.crsr { right: 160px; bottom: 30px; width: 40px; height: 40px; font-size: 10px; padding: 0; }
/* ARC-210(49-arc210.js) — 팬더 하부 콘솔 · CN-235 V/U1 · V/U2 · 위 창 탭 */
.arc-wrap { overflow: auto; background: #15171a; }
.arc-host { display: flex; flex-wrap: wrap; gap: 12px; padding: 12px; justify-content: center; }
#arc-pop { position: fixed; inset: 0; z-index: 9000; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; }
#arc-pop .arc-pop-box { background: #09090a; border: 1px solid #3a3d42; border-radius: 8px; box-shadow: 0 8px 30px rgba(0,0,0,.7); max-width: 96vw; max-height: 92vh; overflow: auto; }
#arc-pop .arc-pop-t { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 10px; font: bold 13px Arial, sans-serif; color: #e6e9ec; border-bottom: 1px solid #2a2f35; }
#arc-pop .arc-pop-x { background: #22262b; color: #fff; border: 1px solid #444; border-radius: 4px; font-size: 14px; padding: 2px 8px; cursor: pointer; }
.arc-u { width: 440px; max-width: 100%; background: #2a2d31; border: 3px solid #0d0e10; border-radius: 8px; padding: 10px 12px; color: #dfe3e6; font-family: Arial, sans-serif; box-sizing: border-box; }
.arc-name { font-weight: bold; font-size: 15px; letter-spacing: 1px; } .arc-name small { color: #9fd; margin-left: 6px; }
.arc-disp { flex: 1; min-width: 0; margin: 0 8px; background: #071a0c; border: 2px solid #000; border-radius: 4px; padding: 6px 8px; min-height: 74px; font-family: 'Courier New', monospace; color: #6dff8a; }
.arc-disp em { display: block; font-style: normal; font-size: 11px; color: #3fae55; } .arc-disp em i { font-style: normal; color: #6dff8a; font-size: 14px; margin: 0 4px; } .arc-disp em i.cur { background: #6dff8a; color: #071a0c; }
.arc-disp b { display: block; font-size: 28px; letter-spacing: 2px; } .arc-disp b u { text-decoration: none; background: #6dff8a; color: #071a0c; }
.arc-disp span { display: block; font-size: 12px; white-space: nowrap; overflow: hidden; }
.arc-disp.off { background: #050605; } .arc-disp.edit b { color: #ffd23a; } .arc-disp.bad b { color: #ff5a3a; }
.arc-top { align-items: center; } .arc-kw { display: flex; flex-direction: column; align-items: center; gap: 3px; font-size: 11px; color: #b9c0c6; } .arc-kw b { color: #fff; font-size: 12px; min-height: 14px; }
.arc-pull { background: #1d1f21; border: 1px solid #4a4f54; border-radius: 4px; color: #ccc; font-size: 10px; font-weight: bold; padding: 2px 8px; } .arc-pull.on { background: var(--c-caution); color: #000; }
.arc-row { display: flex; justify-content: space-around; align-items: flex-start; margin-top: 6px; }
.arc-kc { display: flex; flex-direction: column; align-items: center; font-size: 11px; color: #b9c0c6; gap: 3px; } .arc-kc b { color: #fff; font-size: 12px; min-height: 14px; }
.arc-knob { position: relative; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #4a4f54, #0b0c0d 70%); border: 3px solid #5c6166; cursor: pointer; touch-action: none; }
.arc-knob.big { width: 74px; height: 74px; } .arc-knob.mid { width: 60px; height: 60px; } .arc-knob.sm { width: 42px; height: 42px; }
.arc-knob i { position: absolute; left: 50%; top: 8%; width: 4px; height: 38%; margin-left: -2px; background: #f2f2ee; border-radius: 2px; transform-origin: 50% 110%; transform: rotate(var(--a, 0deg)); }
.arc-bt button { background: #1d1f21; border: 2px solid #4a4f54; border-radius: 5px; color: #ddd; font-weight: bold; padding: 8px 18px; font-size: 13px; }
.arc-bt button.on { background: var(--c-caution); color: #000; }
/* 팬더 오버헤드(48-panther.js) */
.povhd-wrap { overflow: hidden; background: #0b0b0c; }
#panovhd { display: block; position: relative; height: 100%; min-height: 240px; margin: 0; padding: 0; background: #0b0b0c; overflow: hidden; }
#panovhd .oc-root { display: block; position: absolute; inset: 0; } #panovhd .lc-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; transform-origin: 0 0; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; } #panovhd .oc-root.lc-zoom .lc-back { display: block; }
.lc-svg .lc-cap.red.on { fill: #e8231c; }
.pan-part { background: #101214; overflow: hidden; } .pan-part-cv { display: block; width: 100%; height: 100%; touch-action: none; }   /* 팬더 계기판 부분 팝아웃(48-panther.js PAN_PARTS) */
/* 팬더 하부 콘솔(48-panther.js) */
#panrad { display: block; position: relative; padding: 0; box-sizing: border-box; height: 100%; background: #0b0b0c; font-family: Arial, sans-serif; color: #dfe3e6; overflow: hidden; }
/* AS565MB 팬더 하부 콘솔 실기 배치(js/48d-panther-lowcon.js) — SVG 한 장 · 판을 누르면 확대(.lc-zoom · viewBox) */
#panrad .lc-root { display: block; position: absolute; inset: 0; }
.lc-root:not(.lc-zoom) .lc-pl { cursor: zoom-in; } .lc-root:not(.lc-zoom) .lc-pl .lc-c { cursor: pointer; }
#panrad .lc-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; transform-origin: 0 0; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.6); }
#panrad .lc-root.lc-zoom .lc-back { display: block; }
#panrad .lc-svg { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-select: none; touch-action: none; }
.lc-svg .lc-c { cursor: pointer; } .lc-svg .lc-ln { fill: none; stroke: #f1eeec; stroke-width: 1.8; }
.lc-svg .lt { fill: #f4f1ee; font-family: var(--f-ui); font-weight: 600; pointer-events: none; } .lc-svg .lt.bd { font-weight: 700; } .lc-svg .lt.dk { fill: #4b4748; font-weight: 700; }
.lc-svg .ld { font-family: 'Menlo', 'Consolas', 'Courier New', monospace; font-weight: 700; pointer-events: none; white-space: pre; }
.lc-svg .ld.vfd { fill: #58ffb0; letter-spacing: 0.15px; } .lc-svg .ld.lcd { fill: #c9efd2; } .lc-svg .ld.led { fill: #ff6a3c; } .lc-svg .ld .cur { fill: #ffd451; text-decoration: underline; }
.lc-svg .l7on { fill: none; stroke: #ff7a33; stroke-width: 2.3; stroke-linecap: round; } .lc-svg .l7off { fill: none; stroke: #ff7a33; stroke-opacity: .07; stroke-width: 2.3; stroke-linecap: round; } .lc-svg .l7dot { fill: #ff7a33; }
.lc-svg [data-l7="afcs"] .l7on { stroke: #ff3527; } .lc-svg [data-l7="afcs"] .l7off { stroke: #ff3527; }
.lc-svg .ld.ld-hid { opacity: 0; } .lc-svg .l7cur .l7on { stroke: #ffd451; } .lc-svg .l7cur .l7off { stroke: #ffd451; stroke-opacity: .25; } .lc-svg .l7dot.l7cur { fill: #ffd451; }
.lc-svg .ld7 .l7on, .lc-svg [data-l7] .l7on { filter: drop-shadow(0 0 1.2px rgba(255, 122, 51, 0.85)); }
.lc-svg .ld.wht { fill: #f4f4f2; font-family: 'Menlo', 'Consolas', 'Courier New', monospace; font-weight: 700; }   /* ARC-210 · HF — 같은 글씨체 · 흰 글자 */
.lc-svg:not(.oc-svg) .ld.lcd, .lc-svg:not(.oc-svg) .ld.led, .lc-svg .ld.fil { fill: #ff7a33; font-family: 'DIN Condensed', 'Arial Narrow', 'Roboto Condensed', sans-serif; font-weight: 700; letter-spacing: 0.6px; filter: drop-shadow(0 0 1.2px rgba(255, 122, 51, 0.8)); }
.lc-svg .lc-btn { fill: color-mix(in srgb, #222226 var(--lc-k, 100%), #000); stroke: #08080a; stroke-width: 2; } .lc-svg .lc-btn.gk { fill: color-mix(in srgb, #19191b var(--lc-k, 100%), #000); stroke: #5a585b; stroke-width: 1.4; } .lc-svg .lc-btn.blk { fill: #09090b; stroke: #3d3c41; } .lc-svg .lc-btn.gry { fill: color-mix(in srgb, #5b595d var(--lc-k, 100%), #000); stroke: #29282b; } .lc-svg .lc-btn.ghost { fill: #000; fill-opacity: 0; stroke: none; } .lc-svg .lc-btn.pl { fill: color-mix(in srgb, #2c2b2e var(--lc-k, 100%), #000); stroke: #77747a; stroke-width: 1; }
.lc-svg .lc-c:active .lc-btn:not(.ghost) { filter: brightness(1.5); } .lc-svg .lc-c.on > .lc-btn.gk { stroke: #58ffb0; } .lc-svg .lc-c.on > .lc-dash { stroke: #58ffb0; } .lc-svg .lc-c.on > .lc-btn.pl { fill: #a06a00; }
.lc-svg [data-lc="arcSq"].on .lt { fill: #ffd451; }
.lc-svg .lv { display: none; } .lc-svg [data-p="up"] .lv.up, .lc-svg [data-p="mid"] .lv.mid, .lc-svg [data-p="dn"] .lv.dn { display: inline; }
.lc-svg .lc-cap { fill: #17171a; stroke: #050506; stroke-width: 1.5; } .lc-svg .lc-cap.on { fill: #c98500; }
.lc-svg .lc-gd { transition: transform .18s, opacity .18s; } .lc-svg .lc-c.on .lc-gd { transform: translateY(-34px) scaleY(.35); opacity: .55; }
.lc-svg .lc-arw { fill: #3a3d3b; font-family: var(--f-ui); font-weight: 700; pointer-events: none; } .lc-svg .lc-arw.on { fill: #3cff6a; filter: drop-shadow(0 0 4px #2bff5c); }
.lc-svg .lc-lamp { fill: #7a5a26; stroke: #2c1e07; } .lc-svg .lc-lamp.on { fill: #ffb53d; filter: drop-shadow(0 0 5px #ffae2e); }
.lc-svg .lc-sq.amb { fill: #2a1f16; } .lc-svg .lc-sq.amb.on { fill: #ffb9a2; } .lc-svg .lc-sq.grn { fill: #0a1f10; } .lc-svg .lc-sq.grn.on { fill: #27c763; } .lc-svg .lc-sq.fl { fill: #7c4a12; } .lc-svg .lc-sq.fl.on { fill: #f29a1c; }
.lc-svg .lt.cap { fill: #57545a; } .lc-svg .lt.cap.on { fill: #ffd98a; } .lc-svg .lc-bar { fill: #39383d; } .lc-svg .lc-bar.on { fill: #3cff7a; filter: drop-shadow(0 0 4px #3cff7a); }
.lc-svg .lc-ckf { fill: #3a1512; stroke: #000; } .lc-svg .lc-ckf.on { fill: #ff3a2a; filter: drop-shadow(0 0 4px #ff3a2a); }
.lc-svg .lc-rl { stroke: #4a494f; } .lc-svg .lc-c.on .lc-rl { stroke: #3cff7a; } .lc-svg .lc-ldot { fill: #fff; fill-opacity: .75; } .lc-svg .lc-ldot.on { fill: #3cff7a; fill-opacity: 1; }
.lc-svg .lc-c.on > .lc-vcap { stroke: #3cff7a; stroke-width: 3; } .lc-svg .lc-c.on > .lc-pullh { transform: scale(1.14) translateY(-3px); }
.lc-root.night .lt:not(.cap) { fill: #ffe9c4; } .lc-root.night .lt.dk { fill: #000; } .lc-root.night .lc-ln { stroke: #cdb98f; }
.lc-svg .lc-ptr { transition: transform .12s; } .lc-svg .lc-c:not(.on) > .lc-ptr { transform: rotate(-90deg); }
.lc-svg .lc-cover { transition: transform .15s; } .lc-svg [data-lc="fltGuard"].on .lc-cover { transform: translateY(-40px) scaleY(.35); }
.lc-svg .lc-hookh { transition: transform .2s; transform-origin: 0 -90px; }
.lc-svg .lc-cb0 { fill: color-mix(in srgb, #4e4c50 var(--lc-k, 100%), #000); stroke: #1a191b; stroke-width: 2; } .lc-svg .lc-cb1 { fill: color-mix(in srgb, #3c3a3e var(--lc-k, 100%), #000); stroke: #141315; stroke-width: 2; } .lc-svg .lc-cbk { fill: color-mix(in srgb, #efece8 var(--lc-k, 100%), #000); stroke: #111; } .lc-svg .lc-c.on > .lc-cb1 { stroke: #d8402c; } .lc-svg .lc-c.on > .lc-cbk { fill: #e0442e; height: 10px; }
/* GNS 430 페이지 체계(47-gns430.js) */
.g4-body { position: absolute; left: 10px; right: 10px; top: 8px; bottom: 26px; overflow: hidden; }
.g4-st { position: absolute; left: 0; right: 0; bottom: 0; height: 22px; background: #0a1a3a; border-top: 1px solid #3ef; display: flex; align-items: center; gap: 10px; padding: 0 8px; font-size: 13px; }
.g4-msg { color: #ff0; padding: 0 3px; } .g4-msg.off { color: #334; } .g4-msg.new { background: #ff0; color: #000; animation: g4blink 1s steps(1) infinite; }
@keyframes g4blink { 50% { background: transparent; color: #ff0; } }
.g4-ann { color: #3f3; } .g4-crs { color: #3ef; } .g4-pg { margin-left: auto; color: #3ef; } .g4-ov { color: #fff; }
.g4-pg i { display: inline-block; width: 9px; height: 9px; border: 1px solid #3ef; margin-left: 2px; vertical-align: middle; } .g4-pg i.on { background: #3ef; }
.g4-t { display: block; font-style: normal; color: #3ef; font-size: 14px; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.g4-r { display: flex; justify-content: space-between; gap: 6px; font-size: 17px; line-height: 1.35; white-space: nowrap; }
.g4-r em { font-style: normal; color: #9aa; font-size: 14px; } .g4-r b { color: #fff; overflow: hidden; text-overflow: ellipsis; } .g4-r.cur b { background: #3ef; color: #000; padding: 0 3px; }
.b2r-gnav.g4-nav .g4-r b { color: #f6f; } .b2r-gnav.g4-nav .g4-xtk b { color: #fff; }
.b2r-gnav > .g4-2c, .g4-2c { display: grid; grid-template-columns: 1fr 1fr; column-gap: 14px; }
.b2r-cdi.g4-cdi { position: relative; left: auto; right: auto; bottom: auto; margin: 4px 2px 8px; }
.g4-li { display: flex; gap: 8px; font-size: 15px; line-height: 1.45; white-space: nowrap; overflow: hidden; padding: 0 2px; }
.g4-li span { flex: 1; overflow: hidden; } .g4-li span:first-child { flex: 1.5; }
.g4-li.cur { background: #3ef; color: #000; } .g4-li.act { color: #f6f; } .g4-li.act.cur { color: #000; } .g4-li.dim { color: #667; } .g4-li.g4-hd { color: #9aa; font-size: 12px; }
.g4-pop { position: absolute; left: 5%; right: 5%; top: 6%; background: #000; border: 2px solid #3ef; padding: 6px 8px; }
.g4-pop .g4-li { display: block; }
.g4-id { font-size: 28px; letter-spacing: 4px; margin: 0 0 4px; color: #fff; } .g4-id span.cur { background: #3ef; color: #000; } .g4-id span.fill { color: #6a7a8a; }
.g4-act { text-align: center; margin-top: 6px; font-size: 17px; background: #3ef; color: #000; animation: g4blink2 1s steps(1) infinite; } .g4-act.off { background: none; color: #556; animation: none; }
@keyframes g4blink2 { 50% { background: transparent; color: #3ef; } }
canvas.g4-map { position: absolute; left: 0; top: 0; width: 100%; height: calc(100% - 22px); display: block; }
.g4-ll { font-size: 16px; color: #fff; margin: 2px 0 4px; } .g4-wid { font-size: 26px; color: #fff; display: inline-block; padding: 0 4px; } .g4-wid.cur { background: #3ef; color: #000; }
.g4-hint { font-size: 11px; color: #6f8396; margin-top: 6px; font-family: Arial, sans-serif; font-weight: normal; white-space: normal; }
.g4-bars { display: flex; align-items: flex-end; gap: 4px; height: 96px; margin-top: 8px; }
.g4-sb { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; } .g4-sb i { width: 100%; background: #3cf; display: block; } .g4-sb span { font-size: 10px; color: #9aa; }
.b2r-gbtm { position: absolute; left: 200px; right: 200px; bottom: 16px; display: flex; justify-content: space-around; }
.b2r-gb { background: #1d1f21; border: 2px solid #4a4f54; border-radius: 5px; color: #ddd; font-size: 15px; font-weight: bold; padding: 8px 12px; }
.b2r-gright { position: absolute; right: 22px; top: 40px; width: 160px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.b2r-gright .b2r-gb { padding: 12px 4px; }
.b2r-pwr { position: absolute; width: 40px; height: 40px; border-radius: 50%; background: radial-gradient(circle, #555, #111); border: 3px solid #777; }
.b2r-pwr.on { border-color: #3c3; }
.b2r-gns .b2r-pwr { left: 40px; top: 50px; }
.b2r-rad .b2r-pwr { right: 236px; top: 80px; }
.b2r-pl { position: absolute; right: 178px; top: 76px; font-size: 12px; font-weight: bold; color: #aaa; text-align: center; }
.b2r-disp { position: absolute; left: 50px; right: 300px; top: 34px; height: 92px; background: #080606; border-radius: 4px; border: 2px solid #2a2d30;
  display: flex; align-items: center; justify-content: space-around; }
.b2r-seg { font-family: 'Courier New', monospace; font-weight: bold; font-size: 64px; color: #ff4a22; text-shadow: 0 0 10px #ff3a10; letter-spacing: 4px; font-style: italic; }
.b2r-disp small { font-size: 16px; font-weight: bold; color: #ff4a22; }
.b2r-ann { position: absolute; left: 8px; top: 8px; } .b2r-fl { position: absolute; left: 10px; bottom: 10px; } .b2r-alt { position: absolute; left: 41%; top: 6px; } .b2r-r { position: absolute; left: 55%; top: 6px; }
.b2r-ul, .b2r-sl2 { position: absolute; top: 132px; font-size: 13px; font-weight: bold; color: #aaa; }
.b2r-ul { left: 170px; } .b2r-sl2 { left: 420px; }
.b2r-flip { position: absolute; left: 270px; bottom: 8px; width: 66px; height: 32px; background: #e8e4da; border: 0; border-radius: 3px; font-size: 18px; font-weight: bold; color: #333; }
.b2r-abtn { position: absolute; left: 120px; bottom: 6px; display: flex; gap: 20px; }
.b2r-wb { background: #e8e4da; border: 0; border-radius: 3px; font-size: 13px; font-weight: bold; color: #333; padding: 8px 12px; }
.b2r-wb.on { background: #ffd27a; }
.b2r-xp .b2r-disp { left: 150px; right: 220px; top: 20px; }
.b2r-wb.idt { position: absolute; left: 24px; top: 46px; padding: 14px 16px; }
.b2r-wb.vfr { position: absolute; right: 40px; bottom: 16px; padding: 12px 16px; }
.b2r-xk { position: absolute; left: 70px; bottom: 6px; }
.b2r-xml { position: absolute; right: 30px; top: 122px; font-size: 10px; font-weight: bold; color: #aaa; }
.b2r-xmv { position: absolute; right: 86px; top: 4px; font-size: 13px; font-weight: bold; color: #ff9a3a; }
.b2r-xptag { left: 30px; right: auto; top: auto; bottom: 8px; }
/* NAT NPX138 FM TRANSCEIVER(js/22-npx138.js) — 하부 콘솔 ⑧ */
#npx { background: linear-gradient(#2a2c2f, #1b1c1f); border-radius: 4px; box-shadow: inset 0 0 0 2px #0c0d0f, inset 0 0 0 3px #3a3e44; color: #e8e8e8; font-family: Arial, sans-serif; }
.npx-title { position: absolute; left: 14px; width: 290px; top: 1px; text-align: center; font: bold 9px Arial; letter-spacing: .5px; }
.npx-lcd { position: absolute; left: 14px; top: 12px; width: 290px; height: 50px; box-sizing: border-box; padding: 2px 5px;
  background: #0a1a0c; border: 3px solid #08090a; border-radius: 3px; box-shadow: inset 0 0 12px #000;
  color: #66e07a; font: bold 19px 'Courier New', monospace; line-height: 22px; opacity: var(--npx-dim, 1); text-shadow: 0 0 3px rgba(102,224,122,.5); }
.npx-lcd.off { color: transparent; text-shadow: none; }
.npx-row { display: flex; white-space: pre; }
.npx-row span { width: 17.4px; text-align: center; }
.npx-row span.npx-cur { animation: npxBlink .8s steps(1) infinite; }
@keyframes npxBlink { 50% { color: transparent; text-shadow: none; } }
.npx-g { font-style: normal; font-size: 9px; line-height: 9px; display: inline-block; width: 10px; word-break: break-all; vertical-align: middle; }
.npx-l { position: absolute; width: 60px; text-align: center; font: bold 7.5px Arial; color: #ddd; pointer-events: none; }
.npx-l.s { font-size: 8px; }
#npx.edit .npx-l { opacity: .55; }
.npx-line { position: absolute; height: 1px; background: #bbb; pointer-events: none; }
.npx-tog, .npx-rock { position: absolute; width: 30px; height: 30px; cursor: pointer; touch-action: none; }
.npx-rock { height: 26px; }
.npx-tog::before { content: ''; position: absolute; left: 7px; top: 7px; width: 16px; height: 16px; border-radius: 50%;
  background: radial-gradient(#d8dadc, #7d8085); box-shadow: 0 0 0 1px #000, 0 2px 3px #000; }
.npx-tog b { position: absolute; left: 10px; top: 10px; width: 10px; height: 10px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fff, #a9adb2); box-shadow: 0 0 0 1px #333; transition: transform .08s; }
.npx-tog[data-pos="ID"] b, .npx-tog[data-pos="CH"] b { transform: translateX(-6px); }
.npx-tog[data-pos="TX"] b, .npx-tog[data-pos="ST"] b { transform: translateX(6px); }
.npx-tog[data-pos="RX"] b, .npx-tog[data-pos="GDTX"] b, .npx-tog[data-pos="GD2"] b { transform: translateY(6px); }
.npx-tog[data-pos="SCAN"] b, .npx-tog[data-pos="GD1"] b { transform: translateY(-6px); }
.npx-rock b { position: absolute; left: 7px; top: 2px; width: 16px; height: 22px; border-radius: 8px; background: linear-gradient(90deg, #8d9095, #e9ebed 45%, #8d9095);
  box-shadow: 0 0 0 1px #000, 0 2px 3px #000; }
.npx-rock b::after { content: ''; position: absolute; left: 6px; top: 4px; width: 4px; height: 14px; border-left: 1px solid #555; border-right: 1px solid #555; }
.npx-rock:active b { filter: brightness(.85); }
.npx-sq { position: absolute; width: 26px; height: 26px; border-radius: 50%; border: 0; cursor: pointer; padding: 0;
  background: radial-gradient(circle at 40% 35%, #fff, #c9cbce 60%, #8d9095); box-shadow: 0 0 0 1px #000, 0 3px 4px #000; }
.npx-sq:active { transform: translateY(1px); filter: brightness(.9); }
.npx-knob { position: absolute; width: 36px; height: 36px; border-radius: 50%; cursor: pointer; touch-action: none;
  background: #111; box-shadow: 0 0 0 2px #050505, 0 3px 5px #000; }
.npx-cap { position: absolute; inset: 3px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #6a6d72, #33363a); transition: transform .1s; }
.npx-cap i { position: absolute; left: 14px; top: 1px; width: 2px; height: 7px; background: #fff; }
.npx-cap span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font: bold 9px Arial; color: #eee; }
.npx-led { position: absolute; width: 14px; height: 14px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #c7c9cc, #6c6f73); box-shadow: 0 0 0 2px #222, 0 0 0 3px #888; }
.npx-led.rx { background: radial-gradient(circle at 40% 35%, #ffe08a, #ff9d00); box-shadow: 0 0 0 2px #222, 0 0 8px #ffa000; }
.npx-led.tx { background: radial-gradient(circle at 40% 35%, #b7ffb7, #20d020); box-shadow: 0 0 0 2px #222, 0 0 8px #30e030; }
.npx-logo { position: absolute; left: 436px; top: 96px; font: bold italic 14px Arial; color: #eee; letter-spacing: -.5px; pointer-events: none; }
/* Wulfsberg C-5000 CMC(js/21-c5000.js) — 하부 콘솔 ⑦ */
.ov-html { position: absolute; }
#c5k { background: linear-gradient(#26292d, #17191c); border-radius: 6px; box-shadow: inset 0 0 0 2px #0c0d0f, inset 0 0 0 3px #3a3e44; color: #eee; font-family: Arial, sans-serif; }
.c5-brand { position: absolute; left: 0; right: 0; top: 4px; text-align: center; font: bold 13px Arial; letter-spacing: 4px; color: #e8e8e8; }
.c5-lcd { position: absolute; left: 62px; top: 24px; width: 372px; height: 78px; box-sizing: border-box; padding: 8px 10px;
  background: #061309; border: 4px solid #0b0c0d; border-radius: 3px; box-shadow: inset 0 0 14px #000;
  color: #5cf07e; font: bold 21px 'Courier New', monospace; line-height: 29px; opacity: var(--c5-dim, 1); text-shadow: 0 0 4px rgba(92,240,126,.5); }
.c5-lcd.off { color: transparent; text-shadow: none; }
.c5-row { white-space: pre; display: flex; }
.c5-row span { width: 17.6px; text-align: center; }
.c5-row span.c5-cur { background: #5cf07e; color: #061309; text-shadow: none; }
/* C-5000 NORMAL/GUARD 고르기 — _ 커서(밑줄) · 첫 1 위의 ‾ 표시 */
.c5-row span { box-sizing: border-box; border-top: 2px solid transparent; border-bottom: 2px solid transparent; }
.c5-row span.c5-ul { border-bottom-color: #5cf07e; }
.c5-row span.c5-ovl { border-top-color: #5cf07e; }
.c5-soft { position: absolute; left: 18px; width: 34px; height: 28px; border-radius: 4px; border: 0; cursor: pointer;
  background: linear-gradient(#e9e7df, #bdbab2); box-shadow: 0 3px 0 #77756d, 0 4px 5px #000; }
.c5-soft.up { top: 32px; } .c5-soft.dn { top: 68px; }
.c5-soft:active, .c5-key:active { transform: translateY(2px); box-shadow: 0 1px 0 #77756d; }
.c5-pad { position: absolute; left: 132px; top: 114px; width: 216px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
.c5-key { height: 37px; border: 0; border-radius: 4px; cursor: pointer; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: linear-gradient(#e9e7df, #bdbab2); color: #222; box-shadow: 0 3px 0 #77756d, 0 4px 5px #000; line-height: 1; }
.c5-key b { font-size: 15px; } .c5-key i { font-style: normal; font-size: 9px; font-weight: bold; margin-top: 2px; }
.c5-tag { position: absolute; top: 112px; width: 110px; text-align: center; font: bold 11px Arial; color: #ddd; }
.c5-tag.vol { left: 12px; } .c5-tag.sel { left: 358px; }
.c5-knob { position: absolute; top: 128px; width: 110px; height: 110px; border-radius: 50%; cursor: pointer; touch-action: none;
  background: repeating-conic-gradient(#2a2c30 0 6deg, #15171a 6deg 12deg); box-shadow: 0 0 0 3px #0c0d0f, 0 4px 8px #000; }
.c5-knob.vol { left: 12px; } .c5-knob.sel { left: 358px; }
.c5-inner { position: absolute; left: 18%; top: 18%; width: 64%; height: 64%; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  background: repeating-conic-gradient(#3a3d42 0 8deg, #26282c 8deg 16deg); box-shadow: 0 0 0 2px #0c0d0f, 0 2px 4px #000; }
.c5-push { width: 50%; height: 50%; border-radius: 50%; background: radial-gradient(#55595f, #2a2c30); box-shadow: 0 0 0 1px #0c0d0f;
  display: flex; align-items: center; justify-content: center; text-align: center; font: bold 7.5px Arial; color: #eee; line-height: 1.1; }
.ov-disp { position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; box-sizing: border-box;
  background: #0b1a10; border: 3px solid #0e0f10; border-radius: 3px; box-shadow: inset 0 0 12px #000;
  color: #59e07a; font: bold 18px 'Courier New', monospace; letter-spacing: 1px; white-space: pre; }
.ov-pb.pressed .ov-btn { transform: translateY(2px); box-shadow: 0 1px 0 #77756d; }
.ov-pb .ov-title { bottom: 22px; }
.ov-thbar { position: absolute; left: -78px; top: -22px; width: 156px; height: 44px; border-radius: 22px;
  background: linear-gradient(#9da1a5, #f2f3f4 30%, #d0d3d6 65%, #7d8085); box-shadow: 0 4px 8px #000;
  display: flex; align-items: center; justify-content: space-between; padding: 0 6px; box-sizing: border-box; transition: transform .12s; }
.ov-thbar::before { content: ''; position: absolute; left: 58px; top: -40px; width: 40px; height: 44px; background: #16171a; border-radius: 4px 4px 0 0; z-index: -1; }
.ov-thbar span { background: #121316; color: #ff3b30; font-weight: bold; font-size: 26px; padding: 1px 12px; border-radius: 3px; letter-spacing: 1px; }
.ov-thbar i { width: 14px; height: 30px; border-radius: 5px; background: #5a1515; box-shadow: inset 0 0 3px #000; }
.ov-th .ov-title { bottom: 58px; }
.ov-th.pulled .ov-thbar { transform: translateY(18px) scale(1.04); }
.ov-th.pulled .ov-thbar i { background: #ff3b30; box-shadow: 0 0 10px #ff3b30; }

/* SIM Mode 창 배치판(07-sim.js simLayoutShow) · 화면 하나만 담는 그릇(본 창에서는 숨긴다) */
.po-screen-host { display: none; }
#simlay { display: none; position: fixed; inset: 0; z-index: 30000; background: rgba(0,0,0,0.72); align-items: center; justify-content: center; }
#simlay.show { display: flex; }
.simlay-box { background: #11161c; border: 1px solid #2c3a48; border-radius: 10px; padding: 18px 20px; width: min(560px, 92vw); color: #cde; font-family: var(--f-ui); }
.simlay-title { font-size: 17px; font-weight: bold; color: var(--c-accent); margin-bottom: 6px; }
.simlay-note { font-size: 12px; color: #8fa6b6; line-height: 1.5; margin-bottom: 12px; }
.simlay-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.simlay-btn { display: flex; flex-direction: column; gap: 3px; align-items: center; padding: 12px 8px; border-radius: 8px; cursor: pointer;
  background: #1a2129; border: 1px solid #34465a; color: #e8f2f8; font-size: 14px; }
.simlay-btn span { font-size: 10px; color: #8fa6b6; }
.simlay-btn.on { border-color: #3ad13a; background: rgba(58,209,58,0.12); }
.simlay-btn.on span { color: #3ad13a; }
.simlay-foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
.simlay-sm { background: #22262b; color: #9ab; border: 1px solid #3a4250; border-radius: 5px; padding: 6px 12px; cursor: pointer; font-size: 12px; }

/* Simple mode(07-sim.js) — 위 막대에서 고른 창 하나만 화면 가득 */
#simple-bar, #simple-view { display: none; }
body.simple-mode #app, body.simple-mode #solo-bar, body.simple-mode #solo-half-btn { display: none !important; }
/* iPad·iPhone 홈 화면 앱은 상태바(시계·배터리)가 화면 위에 겹친다(black-translucent) — 그만큼 내려 둔다 */
body.simple-mode #simple-bar { display: flex; position: fixed; left: 0; right: 0; top: 0; height: calc(40px + env(safe-area-inset-top)); z-index: 20000;
  padding-top: env(safe-area-inset-top); padding-left: env(safe-area-inset-left); padding-right: env(safe-area-inset-right); box-sizing: border-box;
  background: #0b0e12; border-bottom: 1px solid #263240; }
#simple-bar button { flex: 1 1 0; min-width: 0; background: transparent; border: none; border-right: 1px solid #1e2732; color: #9fb4c6;
  font: bold 12px 'Helvetica Neue', Arial, sans-serif; letter-spacing: 0.5px; cursor: pointer; }
#simple-bar button.on { color: var(--c-accent); background: rgba(0,229,255,0.10); box-shadow: inset 0 -3px 0 var(--c-accent); }
#simple-bar button.simple-exit { flex: 0 0 auto; padding: 0 12px; color: var(--c-caution); border-right: none; }
body.simple-mode #simple-view { display: flex; position: fixed; left: 0; right: 0; top: calc(40px + env(safe-area-inset-top)); bottom: 0; background: #000; }
#simple-host { flex: 1 1 0; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
#simple-host > .page-content, #simple-host > #pfd-wrap { flex: 1 1 0; }
#pfdov-size { position: static; align-items: center; }
/* CN-235 — 흰수리 FCP(소프트키 · FCP SIMPLE · 아래 줄) 대신 AP 모드 · 페데스탈 노브 띠(#cn-fcp · 43-cn235panel.js) */
html.ac-cn235 #pfd-sk, html.ac-cn235 #fcp-simple, html.ac-cn235 .ctrl-bar > .ctrl-sub-row { display: none !important; }
#cn-fcp { display: flex; flex-direction: column; gap: 3px; padding: 3px 4px; background: #16181b; border-top: 1px solid #2a2f35; font: bold 10px Arial, sans-serif; color: #e6e9ec; user-select: none; }
#cn-fcp .cnf-row { display: flex; flex-wrap: nowrap; gap: 2px; align-items: stretch; }
#cn-fcp .cnf-b { flex: 1 1 auto; min-width: 0; overflow: hidden; padding: 6px 1px; background: #2a2d30; color: #e6e9ec; border: 1px solid #4d545a; border-radius: 3px; text-align: center; cursor: pointer; white-space: nowrap; }
#cn-fcp .cnf-b.on { background: #1d5b2c; border-color: #3cff6a; color: #fff; }
#cn-fcp .cnf-b.ap.on { background: #1d5b2c; } #cn-fcp .cnf-b.red { background: #5a1a1a; border-color: #c33; }
#cn-fcp .cnf-sep { width: 4px; flex: none; }
#cn-fcp .cnf-row:last-child > .cnf-b { flex: 0.8 1 0; }
#cn-fcp .cnf-k { flex: 2.3 1 0; min-width: 0; display: flex; align-items: center; gap: 2px; background: #0f1113; border: 1px solid #3a4046; border-radius: 3px; padding: 2px; }
#cn-fcp .cnf-k > i { flex: 1; font-style: normal; text-align: center; line-height: 1.1; }
#cn-fcp .cnf-k > i { overflow: hidden; white-space: nowrap; }
#cn-fcp .cnf-k > i small { display: block; color: #8fa2ad; font-size: 8px; }
#cn-fcp .cnf-k > i b { color: #3cf; font-size: 12px; }
#cn-fcp .cnf-k .cnf-b { flex: 0 0 16px; min-width: 16px; padding: 6px 0; }
/* CN-235 화면(위 창 탭 — CENTER · GLARE · OVHD · C/B · CONSOLE · W&B · FMS · RTU · PED · 43-cn235panel.js) */
.cnp-wrap { position: relative; background: #1b1d1f; overflow: hidden; }
.cnp-wrap > canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
/* CN-235 페데스탈(43-cn235panel.js · 그림 1-1-10) — 캔버스 한 장(700×1000) */
#cn-ped { display: none; position: fixed; z-index: 9000; right: 8px; top: 48px; flex-direction: column; background: #1b1d1f; border: 1px solid #4a5157; border-radius: 8px;
  box-shadow: 0 6px 24px rgba(0,0,0,0.6); color: #e6e9ec; font: 12px Arial, sans-serif; max-width: calc(100vw - 16px); }
#cn-ped .cnp-bar { display: flex; align-items: center; gap: 8px; padding: 3px 4px 3px 10px; background: #2a2e32; border-radius: 8px 8px 0 0; }
#cn-ped .cnp-k { flex: 1; color: #8a96a0; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#cn-ped .cnp-x { width: 32px; padding: 2px 0; background: #2f3439; color: #e6e9ec; border: 1px solid #555d64; border-radius: 4px; cursor: pointer; }
#cn-ped .cnp-cv { display: block; height: min(calc(100vh - 90px), 900px); width: auto; aspect-ratio: 700 / 1000; max-width: calc(100vw - 18px); touch-action: none; cursor: pointer; }
#pfdov-size span { flex: 0 0 auto; min-width: 34px; text-align: center; color: #9fb4c6; font: bold 10px 'Helvetica Neue', Arial, sans-serif; }
/* ── 손가락으로 쓰는 기기(51-touch.js) — 콘솔 · 무전기 · 오버헤드 단추를 누르기 쉽게 크게 · 확대한 계기판은 손이 끄는 대로 ── */
@media (pointer: coarse) {
  .arc-u button, .g4-k, .acui-tour .sim-btn { min-height: 40px; min-width: 40px; font-size: 13px; }
  .arc-knob { min-width: 48px; min-height: 48px; }
  .page-tab { min-height: 36px; }
}
#pfd-wrap.tz-on, .tz-on { touch-action: none; }
#pfd { touch-action: manipulation; }
/* ── 디자인 A(52-design.js) ── */
/* ② 창 위 탭 — 화면마다 제 색(새로 생긴 화면 탭에도) · 옆으로 밀리는 줄은 끝을 흐리게(더 있다는 표시) */
.page-tab[data-sel="povhd"] { --tc: #f5b942; }
.page-tab[data-sel="arc"]   { --tc: #ff9a3c; }
.page-tab[data-sel="m3d"]   { --tc: #7dd3fc; }
.page-tab[data-sel="plan"]  { --tc: #c084fc; }
.page-tab[data-sel="msn"]   { --tc: #f472b6; }
.page-tab[data-sel="atc"]   { --tc: #a3e635; }
.page-tab[data-sel^="cn"]   { --tc: #93c5fd; }
.tabs-scroll.sc-r { -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); }
.tabs-scroll.sc-l { -webkit-mask-image: linear-gradient(to left, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to left, #000 calc(100% - 28px), transparent); }
.tabs-scroll.sc-l.sc-r { -webkit-mask-image: linear-gradient(to right, transparent, #000 28px, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to right, transparent, #000 28px, #000 calc(100% - 28px), transparent); }
.tabs-scroll { scroll-behavior: smooth; }
/* ③ 단추 — 모양 · 움직임 · 상태를 한 규칙으로: 누르면 살짝 눌림 · 자판으로 고르면 하늘색 테 · 못 쓰면 흐리게 */
.sim-btn, .page-tab, .arc-u button, .acui-tour .sim-btn, .help-bar .sim-btn {
  transition: background var(--ease), border-color var(--ease), color var(--ease), box-shadow var(--ease), transform 0.08s ease;
}
.sim-btn:active, .arc-u button:active, .page-tab.tab-act:active { transform: translateY(1px) scale(0.98); }
.sim-btn:focus-visible, .page-tab:focus-visible, .arc-u button:focus-visible,
.gate-ac-btn:focus-visible, .gate-mode-btn:focus-visible { outline: none; box-shadow: var(--focus); }
.sim-btn:disabled, .sim-btn[aria-disabled="true"], .page-tab:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
.sim-btn:hover:not(:disabled):not(.on) { border-color: #6a7682; }
.sim-btn.on { box-shadow: inset 0 0 0 1px rgba(0, 238, 0, 0.35), 0 0 6px rgba(0, 238, 0, 0.18); }
/* 경고 · 주의 상태를 단추에도 같은 색으로 — .is-warn(빨강) · .is-caution(황색) · .is-ok(녹색) */
.sim-btn.is-warn { border-color: var(--c-warn) !important; color: var(--c-warn) !important; }
.sim-btn.is-caution { border-color: var(--c-caution) !important; color: var(--c-caution) !important; }
.sim-btn.is-ok { border-color: var(--c-ok2) !important; color: var(--c-ok2) !important; }
/* ── 디자인 B ⑨ — 지도 칸 위 '불러오는 중' · '오프라인' 표(53-design-b.js) ── */
.dz-badge { position: absolute; left: 50%; top: 12px; transform: translateX(-50%); z-index: 40; display: flex; gap: 8px; align-items: center;
  padding: 6px 12px; border-radius: 16px; background: rgba(10, 16, 24, 0.86); border: 1px solid var(--c-line); color: var(--c-text);
  font: 600 var(--fs-md) var(--f-ui); pointer-events: none; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45); white-space: nowrap; }
.dz-badge i { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--c-accent); border-right-color: transparent; animation: dz-spin 0.8s linear infinite; }
.dz-badge.dz-off { top: 44px; border-color: var(--c-caution); color: var(--c-caution); }
.dz-badge.dz-off i { border-color: var(--c-caution); animation: none; border-radius: 2px; }
@keyframes dz-spin { to { transform: rotate(360deg); } }
/* ── 디자인 C(54-design-c.js) ── */
/* ⑦ 첫 화면 — 고르는 단계에서는 상자를 넓혀 기종은 카드 격자 · 화면 모드는 그림 붙은 카드 둘씩 */
#gate-box.choose { width: min(620px, calc(100vw - 24px)); }
#gate-box.choose #gate-ac { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px; }
#gate-box.choose #gate-mode { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 8px; }
#gate-box.choose #gate-mode > .gate-sub, #gate-box.choose #gate-mode > #gate-ac { grid-column: 1 / -1; }
#gate-box.choose .gate-mode-btn { position: relative; align-items: flex-start; text-align: left; padding: 12px 12px 12px 52px; min-height: 64px; }
#gate-box.choose .gate-mode-btn::before { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); font-size: 26px; line-height: 1; }
#gate-mode-pc::before { content: '🖥'; } #gate-mode-cockpit::before { content: '🚁'; } #gate-mode-simple::before { content: '▣'; color: var(--c-accent); }
#gate-mode-sim::before { content: '🕹'; }
#gate-box.choose .gate-mode-btn span { text-align: left; line-height: 1.35; }
#gate-box.choose .gate-ac-btn { transition: transform 0.12s ease, border-color var(--ease), background var(--ease); }
#gate-box.choose .gate-ac-btn:hover { transform: translateY(-1px); }
/* ⑧ 설정 창 — 분류 탭 */
.dz-set-tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 6px 0 8px; border-bottom: 1px solid var(--c-line); margin-bottom: 6px; }
.dz-set-tabs .sim-btn { flex: 1 1 auto; padding: 7px 8px; font-size: var(--fs-sm); }
/* ── 해상 수색 패턴(55-sar-pattern.js) ── */
#spat-wrap { background: rgba(0, 0, 0, 0.25); }
#spat-wrap .spat-box { width: min(600px, 96vw); }
.spat-box .set-bar { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: #1b2731; margin-bottom: 4px; }
.spat-box .set-row { display: flex; align-items: center; gap: 8px; padding: 5px 12px; } .spat-box .set-row > span { width: 120px; flex: none; color: var(--c-muted); }
.spat-box .set-row > div { display: flex; flex-wrap: wrap; gap: 4px; flex: 1; align-items: center; } .spat-box .sim-btn { width: auto; flex: none; padding: 5px 10px; margin: 0; }
.spat-box .set-sum { color: var(--c-muted); font-size: 12px; margin-left: 6px; }
.spat-n { display: inline-flex; align-items: center; gap: 4px; } .spat-n input { width: 76px; background: #0b1218; color: var(--c-text); border: 1px solid var(--c-line); border-radius: var(--r-sm); padding: 4px 6px; }
.spat-n small { color: var(--c-muted); font-size: var(--fs-xs); }
.spat-box select { background: #0b1218; color: var(--c-text); border: 1px solid var(--c-line); border-radius: var(--r-sm); padding: 4px 6px; }
.spat-sum { margin: 8px 12px; padding: 8px 10px; border: 1px solid var(--c-line); border-radius: var(--r-md); background: #0b1218; color: var(--c-muted); }
.spat-sum b { color: var(--c-ok); font: bold 16px var(--f-mono); }
.spat-box .set-note { margin: 4px 12px; font-size: 12px; color: var(--c-muted); }
/* ── 임무 A(56-mission.js) — 호이스트 콜아웃 띠 · 함정 착함 유도사(LSO) 신호 ── */
#hoist-call { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 30000; display: flex; gap: 8px; align-items: center;
  padding: 6px 14px; border-radius: 18px; background: rgba(8, 20, 30, 0.88); border: 1px solid var(--c-accent); color: var(--c-text);
  font: 600 var(--fs-md) var(--f-ui); pointer-events: none; max-width: calc(100vw - 32px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#hoist-call em { font-style: normal; color: var(--c-accent); font-size: var(--fs-xs); letter-spacing: 1px; }
#lso-sig { position: absolute; right: 14px; top: 64px; z-index: 41; display: flex; gap: 10px; align-items: center; pointer-events: none;
  padding: 8px 12px; border-radius: var(--r-lg); background: rgba(10, 16, 24, 0.82); border: 2px solid var(--c-ok2); color: var(--c-text); font: 600 var(--fs-md) var(--f-ui); }
#lso-sig i { font-style: normal; font-size: 30px; line-height: 1; color: var(--c-ok2); min-width: 32px; text-align: center; }
#lso-sig b { display: block; } #lso-sig small { color: var(--c-muted); }
#lso-sig em { font-style: normal; font-size: var(--fs-xs); color: var(--c-muted); align-self: flex-start; }
#lso-sig.lso-waveoff { border-color: var(--c-alert); animation: ui-toast-alert 0.8s ease-in-out infinite; } #lso-sig.lso-waveoff i { color: var(--c-alert); }
#lso-sig.lso-hold { border-color: var(--c-caution); } #lso-sig.lso-hold i { color: var(--c-caution); }
#lso-sig.lso-land i { color: var(--c-ok); }
/* ── CN-235 투하 · CARP(57-cn-drop.js) ── */
#drop-wrap { background: rgba(0, 0, 0, 0.25); }
#drop-wrap .spat-box { width: min(600px, 96vw); }
.drop-cue { margin: 6px 12px; padding: 10px; border-radius: var(--r-md); border: 1px solid var(--c-line); background: #0b1218; color: var(--c-text); font: bold 15px var(--f-mono); text-align: center; }
.drop-cue.go { border-color: var(--c-ok); color: #001a08; background: var(--c-ok); animation: ui-toast-alert 0.6s ease-in-out infinite; }
#drop-wrap .sim-btn small { opacity: 0.75; margin-left: 4px; }
/* ── 새 기능 도움말 카드 · 설정 QR(58-help-qr.js) ── */
#hc-wrap { z-index: 30010; }
.hc-card { width: min(460px, 94vw); background: var(--c-panel); border: 1px solid var(--c-accent); border-radius: var(--r-lg); color: var(--c-text); padding: 10px 14px 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.55); }
.hc-h { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; } .hc-h b { font-size: var(--fs-lg); }
.hc-card ol { margin: 0 0 0 20px; line-height: 1.6; font-size: var(--fs-md); } .hc-card .sim-btn { flex: none; width: auto; padding: 4px 10px; }
.hc-btn { margin-left: auto; margin-right: 6px; }
#help-wrap .hc-list { display: flex; flex-direction: column; gap: 6px; padding: 6px 0 10px; border-bottom: 1px solid var(--c-line); margin-bottom: 8px; }
#help-wrap .hc-list span { display: flex; flex-wrap: wrap; gap: 4px; } #help-wrap .hc-list .sim-btn { flex: none; width: auto; padding: 4px 8px; }
#sqr-wrap .spat-box { width: min(440px, 96vw); }
.sqr-qr { display: flex; justify-content: center; padding: 10px; background: #fff; margin: 8px 12px; border-radius: var(--r-md); min-height: 200px; align-items: center; color: #222; }
.sqr-qr svg { width: min(300px, 80vw); height: auto; }
.sqr-pg { display: flex; justify-content: center; align-items: center; gap: 10px; } .sqr-pg .sim-btn { flex: none; width: auto; padding: 4px 12px; }
.sqr-cam video { width: calc(100% - 24px); margin: 8px 12px; border-radius: var(--r-md); }
#sqr-wrap textarea { flex: 1; min-width: 180px; background: #0b1218; color: var(--c-text); border: 1px solid var(--c-line); border-radius: var(--r-sm); font: 11px var(--f-mono); }

/* 팬더 — 흰수리 FCP 판(PFD 아래 소프트키 · 노브 · 트림)은 없다(팬더 계기판이 그 자리까지 쓴다) · 3D FCP · Simple FCP 도 없다 */
html.ac-as565 #pfd-wrap > .ctrl-bar, html.ac-as565 #fcp-btn, html.ac-as565 #fcp-simple, html.ac-as565 #fcp3d-l, html.ac-as565 #fcp3d-r { display: none !important; }
/* 팬더 조종석 상부 콘솔 — 칸을 그림 비율(1400 x 720)에 맞추고 검은 바탕 · 테를 걷는다(T 자 둘레로 바깥이 보인다) */
html.ac-as565 #sim-ckpit #ck-mini-povhd { background: transparent; border: 0; }
html.ac-as565 #sim-ckpit #ck-mini-povhd > #povhd-wrap { background: transparent; }
html.ac-as565 #sim-ckpit #ck-mini-povhd .oc-bg { display: none; } html.ac-as565 #sim-ckpit #ck-mini-povhd #panovhd { background: transparent; }   /* T 자 바깥 귀퉁이의 검은 바탕 */
/* 판 확대(17-upper.js consoleZoom — 하부 콘솔) */
.ov-stage.ov-anim { transition: transform .24s cubic-bezier(.2,.7,.3,1); }
.ov-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; transform-origin: 0 0; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.6); }
.ov-zoomed .ov-back { display: block; }
.ov-lamp.amb.on .ov-sq, .lamptest .ov-lamp.amb .ov-sq { color: #2a1600; background: #ffb000; box-shadow: 0 0 8px #ffb000, 0 0 0 2px #0e0f10; }
/* ICE RATE METER(19-lower.js iceSvg) — FAIL 깃발은 고장 · 시험 때만 */
#iceRate .ice-flag { display: none; } #iceRate.fail .ice-flag { display: inline; }
/* CHELTON SAR DF(19-lower.js sdfBuild) */
#sardf { background: linear-gradient(#2a2d31, #18191c); border-radius: 6px; box-shadow: inset 0 0 0 2px #0c0d0f, inset 0 0 0 3px #3a3e44; color: #eee; font-family: Arial, sans-serif; }
.sdf-brand { position: absolute; left: 14px; top: 9px; font: bold 12px Arial; letter-spacing: 3px; color: #e6e6e6; }
.sdf-name { position: absolute; right: 16px; top: 9px; font: bold 12px Arial; letter-spacing: 1px; color: #e6e6e6; }
.sdf-sk { position: absolute; width: 38px; height: 24px; border-radius: 3px; background: linear-gradient(#5d6065, #2e3034); box-shadow: 0 2px 0 #111, 0 3px 4px #000; cursor: pointer; }
.sdf-sk.pressed, .sdf-ar.pressed, .sdf-knob.pressed { filter: brightness(1.3); }
.sdf-sk.pressed, .sdf-ar.pressed { transform: translateY(2px); box-shadow: none; }
.sdf-scr { position: absolute; left: 68px; top: 28px; width: 224px; height: 150px; background: #020a04; border: 2px solid #000; border-radius: 4px; box-shadow: inset 0 0 10px #000, 0 0 0 3px #3a3d42; overflow: hidden; }
.sdf-scr svg { display: block; margin: 2px; filter: brightness(var(--sdf-b, 1)); }
#sardf.dark .sdf-scr { background: #060706; }
.sdf-pad { position: absolute; left: 130px; top: 186px; width: 100px; height: 58px; }
.sdf-ar { position: absolute; width: 30px; height: 18px; line-height: 18px; text-align: center; font: bold 10px Arial; color: #e4e4e4; border-radius: 3px; background: linear-gradient(#5d6065, #2e3034); box-shadow: 0 2px 0 #111, 0 3px 4px #000; cursor: pointer; }
.sdf-ar.up { left: 35px; top: 0; } .sdf-ar.dn { left: 35px; top: 40px; } .sdf-ar.lt { left: 0; top: 20px; } .sdf-ar.rt { left: 70px; top: 20px; } .sdf-ar.ent { left: 35px; top: 20px; font-size: 8px; }
.sdf-knob { position: absolute; left: 278px; top: 194px; width: 42px; height: 42px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #5a5a5a, #141414); box-shadow: 0 3px 6px #000, 0 0 0 3px #1c1d1f; cursor: pointer; transform: rotate(-45deg); transition: transform .12s; }
#sardf.on .sdf-knob { transform: rotate(45deg); }
.sdf-knob i { position: absolute; left: 19px; top: 3px; width: 4px; height: 15px; background: #f4f4f4; border-radius: 2px; }
.sdf-kl { position: absolute; font: bold 10px Arial; color: #ddd; pointer-events: none; } .sdf-kl.off { left: 254px; top: 184px; } .sdf-kl.on { left: 320px; top: 184px; }
/* PA — Technisonic TiL A790(검은 면판 · 흰 글씨 · 고무 키 · 녹색 조명) */
.ov-plate.a790 { background: linear-gradient(#1f2022, #111214); box-shadow: inset 0 0 0 1px #3b3d41, inset 0 1px 0 #55585d, 0 2px 6px #000; }
.a790-brand { position: absolute; left: 22px; top: 9px; font: italic bold 15px Georgia, 'Times New Roman', serif; color: #f2f2f2; letter-spacing: .3px; }
.a790-model { position: absolute; right: 24px; top: 10px; font: bold 13px Arial; color: #f2f2f2; letter-spacing: 1.5px; }
.a790-rule { position: absolute; left: 20px; right: 20px; top: 33px; height: 1px; background: linear-gradient(90deg, transparent, #8a8d92 12%, #8a8d92 88%, transparent); }
.a790-jack { position: absolute; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%; background: radial-gradient(circle, #030303 28%, #a4a7ac 33%, #e2e4e7 48%, #6d7075 66%, #26272a 72%); box-shadow: 0 2px 4px #000; }
.a790-cap { position: absolute; transform: translateX(-50%); font: bold 10px Arial; color: #e8e8e8; white-space: nowrap; letter-spacing: .6px; }
.a790 .ov-key .ov-sq, .a790 .ov-lpb .ov-sq { background: linear-gradient(#45474c, #1f2023); color: #f2f2f2; font-size: 10px; border: 1px solid #5a5d62; border-radius: 4px; box-shadow: 0 3px 0 #08090a, 0 4px 5px #000; }
.a790 .ov-key.pressed .ov-sq { transform: translateY(2px); box-shadow: 0 1px 0 #08090a; color: #fff; }
.a790 .ov-lpb.in .ov-sq { color: #6cff8a; text-shadow: 0 0 6px rgba(108,255,138,.8); transform: translateY(1px); }
.a790 .ov-knob { background: radial-gradient(circle at 40% 35%, #4a4b4e, #0f1011 70%); }
/* 모든 패널 — 누르면 확대(59-tapzoom.js) */
.page-content.tzk-on { overflow: hidden !important; }
.tzk-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 30; transform-origin: 0 0; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.6); }
.tzk-on > .tzk-back { display: block; }
/* 팬더 무전기 숫자창(60-seg7.js) — 숨은 글자는 읽기 · 검사용 */
.seg7 { display: inline-flex; align-items: center; position: relative; line-height: 0; }
.seg7-txt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.b2r-disp { background: linear-gradient(135deg, rgba(255,255,255,.09), rgba(255,255,255,.02) 40%, rgba(255,255,255,0) 100%), #0a0304; border-color: #2a2e32; }
.b2r-disp small { color: #ff7a33; }
/* 모든 기종 패널 — 팬더 하부 패널 색감(48d lcDefsSvg lc-gry · lc-screw · lc-glass): 회색 판 · 위에서 비치는 빛 · 검은 받침 · 은빛 나사 */
#ovhd-wrap, #lcon-wrap { background: #09090a; }
.ov-plate { background: linear-gradient(135deg, rgba(255,255,255,.075), rgba(255,255,255,.015) 38%, rgba(255,255,255,0) 60%), linear-gradient(#57555a, #4b4a4e 50%, #424145);
  border: 2px solid #0b0b0c; box-shadow: inset 0 1px 0 rgba(255,255,255,.16), inset 0 0 0 1px rgba(255,255,255,.05), 0 2px 6px #000; }
.ov-screw { background: radial-gradient(circle at 40% 32%, #c9c5c2, #827e7c 60%, #484543); box-shadow: inset 0 0 0 1px #2a2827, 0 1px 1px rgba(0,0,0,.6); }
.ov-screw::after { background: #2a2827; }
.ov-br span { background: #4c4b4f; }
#b206rad { background: #09090a; }
.b2r-unit { background: linear-gradient(135deg, rgba(255,255,255,.06), rgba(255,255,255,0) 45%), linear-gradient(#26262a, #1c1c1f 50%, #151517); border-color: #0b0b0c; box-shadow: inset 0 1px 0 rgba(255,255,255,.12), inset 0 0 0 3px #0d0d0e; }
#arc-wrap { background: #09090a; }
.arc-u { background: linear-gradient(135deg, rgba(255,255,255,.075), rgba(255,255,255,0) 45%), linear-gradient(#57555a, #4b4a4e 50%, #424145); border-color: #0b0b0c; box-shadow: inset 0 1px 0 rgba(255,255,255,.16), 0 2px 6px #000; }
/* 숫자창 덮개 유리의 빛(60-seg7.js seg7Draw 와 같은 비스듬한 줄기 · 위쪽 번쩍임) */
.b2r-disp { overflow: hidden; }
.b2r-disp::after { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit;
  background: radial-gradient(120% 60% at 30% -18%, rgba(255,255,255,.16), rgba(255,255,255,0) 60%),
    linear-gradient(135deg, rgba(233,236,255,.14), rgba(233,236,255,.03) 38%, rgba(233,236,255,.10) 60%, rgba(233,236,255,.02) 70%, rgba(233,236,255,.04));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.22); }
/* 팬더 UPPER — ENG 1 · 2 시동 토글은 사진처럼 노란 머리 */
.oc-svg [data-lc^="start:"] .lv path, .oc-svg [data-lc^="start:"] .lv circle { fill: #e8c21c; stroke: #5a4a08; }
/* 팬더 UPPER(사진) — 판독창은 주황 · SHOT 렌즈는 호박색 */
.oc-svg .ld.vfd { fill: #ff7a33; }
.oc-svg .lc-cap.shot { fill: #3a2a12; } .oc-svg .lc-cap.shot.on { fill: #e89a1a; } .oc-svg .lc-cap.shot.red.on { fill: #e8231c; }
/* 다른 창이 띄운 화면의 탭은 감춘다(같은 화면은 한 창에만 · 07a-panels.js tabsAvail) */
.page-tab.tab-used { display: none !important; }
/* 줄임말 줄 — 탭 폭을 똑같이 나누면 긴 이름(CTRL …)이 잘릴 수 있어, 제 글자 폭을 바탕으로 남는 폭을 나눈다 */
.tabs-compact > .page-tab[data-sel], .tabs-tight > .page-tab[data-sel] { flex: 1 1 auto; }
/* 창 위 탭 줄 — 검은 바탕에 흰 글씨로 통일(화면마다 다르던 색 · 동작 단추 색을 없앴다) · 고른 탭은 회색 바탕 + 흰 밑줄 */
#left-tabs, #mid-tabs, #page-tabs, #bot-tabs { background: #000; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) .page-tab[data-sel] { --tc: #f2f2f2; color: #f2f2f2; background: #000; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) .page-tab[data-sel].active { background: #2a2a2a; box-shadow: inset 0 -2px 0 #f2f2f2; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) .page-tab[data-sel]:hover:not(.active) { background: #161616; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) :is(.page-tab.tab-act, #home-btn.tab-act, #reload-btn.tab-act, .page-tab.po-top-btn) { color: #f2f2f2 !important; background: #000; border-color: #3a3a3a; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) :is(.page-tab.tab-act, #home-btn.tab-act, #reload-btn.tab-act):hover { background: #1e1e1e; }
:is(#left-tabs, #mid-tabs, #page-tabs, #bot-tabs) .page-tab.tab-act.active { background: #2a2a2a; box-shadow: inset 0 -2px 0 #f2f2f2; }
/* ── 앞유리 착빙(29-env.js envIce.ws) — 1인칭 조종석 시야 왼쪽 · 오른쪽 반이 가장자리부터 하얗게 언다 ── */
#map3d .env-wsice { position: absolute; inset: 0; pointer-events: none; z-index: 1; display: flex; }
#map3d .env-wsice > i { flex: 1 1 50%; opacity: 0; transition: opacity 1.2s linear;
  background: radial-gradient(ellipse at 50% 55%, rgba(225,235,242,0) 18%, rgba(225,235,242,0.55) 55%, rgba(240,246,250,0.92) 100%),
    repeating-linear-gradient(115deg, rgba(255,255,255,0.10) 0 2px, rgba(255,255,255,0) 2px 9px); }
#map3d .env-wsice > i:first-child { opacity: var(--wsl, 0); } #map3d .env-wsice > i:last-child { opacity: var(--wsr, 0); }
html.env-night #map3d .env-wsice > i { filter: brightness(0.25); }
/* 해무(29-env.js envSeaFog) — 안개층 속은 엷은 회백색으로 덮인다 */
#map3d .env-seafog { position: absolute; inset: 0; pointer-events: none; z-index: 1; opacity: 0;
  background: linear-gradient(180deg, rgba(205,212,218,0.85) 0%, rgba(196,204,210,0.95) 45%, rgba(178,186,192,0.9) 100%); }
html.env-night #map3d .env-seafog { background: #0d1116; } html.env-dusk #map3d .env-seafog { background: #4a4852; }
/* 조종장치 설정 — 축마다 데드존 · 감도 곡선(09b-cdu-screens.js JOYSTICK) */
.joy-tune { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 5px 8px 7px; margin: -2px 0 4px; border: 1px solid #1e2630; border-top: 0; border-radius: 0 0 5px 5px; background: #081015; font-size: 10px; color: #9fb0c0; }
.joy-tune svg { flex: 0 0 auto; background: #05090c; border: 1px solid #1e2630; border-radius: 3px; }
.joy-tune-c { display: flex; flex-direction: column; gap: 4px; } .joy-tune-c b { display: inline-block; min-width: 30px; text-align: center; color: #ffb74d; }
.joy-tune-b { display: inline-block; min-width: 18px; text-align: center; color: #cdd6df; border: 1px solid #2a3a4a; border-radius: 3px; padding: 1px 5px; margin: 0 3px; cursor: pointer; }
.joy-tune-n { flex: 1 1 100%; color: #4a5563; font-size: 9px; }
/* NOTAM — 국내 유효 고시보(10-tools.js · 보조항법장치(Map)와 같은 꾸밈) */
/* 받는 중 — 단추가 천천히 깜박인다 */
#notam-btn.loading { border-color: #ff9800; color: #ffb74d; animation: ntm-blink 0.9s ease-in-out infinite alternate; }
@keyframes ntm-blink { from { opacity: 1; } to { opacity: 0.45; } }
#notam-panel {
  display: none;
  position: absolute; top: 44px; right: 8px; z-index: 1100;
  width: 260px; max-height: 62%; overflow-y: auto;
  background: rgba(14,10,4,0.94); border: 1px solid #ff9800; border-radius: 8px; padding: 8px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  color: #e8dcc8; font-size: 12px; line-height: 1.45; -webkit-overflow-scrolling: touch;
}
#notam-panel.open { display: block; }
#notam-panel .ntm-hdr { color: #ffb74d; font-weight: bold; font-size: 12px; padding-bottom: 5px; }
#notam-panel .ntm-row { padding: 2px 0; }
#notam-panel .ntm-row b { color: #fff; }
#notam-panel .ntm-dim { color: #9a8f80; font-size: 11px; padding: 3px 0; }
#notam-panel .ntm-ok { color: #8bc34a; }
#notam-panel .ntm-bad { color: #ff5252; font-weight: bold; }
#notam-panel .ntm-up { color: #ffd54f; }
#notam-panel .ntm-warn { color: #ffcc80; background: rgba(255,82,82,0.14); border: 1px solid rgba(255,82,82,0.5);
  border-radius: 5px; padding: 5px 7px; margin: 4px 0; }
#notam-panel .ntm-warn small { color: #c9a; }
#notam-panel .ntm-legend { font-size: 11px; color: #bbb; padding: 4px 0; display: flex; flex-wrap: wrap; gap: 2px 8px; }
#notam-panel .ntm-dash { color: #ffd54f; letter-spacing: -1px; }
#notam-panel .ntm-more { margin: 4px 0; }
#notam-panel .ntm-more summary { color: #ffb74d; font-size: 11px; cursor: pointer; padding: 3px 0; }
#notam-panel .ntm-li { font-size: 11px; color: #d8cbb8; padding: 4px 2px; border-bottom: 1px solid #3a2a12; cursor: pointer; }
#notam-panel .ntm-li b { color: #ffcc80; }
#notam-panel .ntm-btns { display: flex; flex-wrap: wrap; gap: 5px; margin: 6px 0 2px; }
#notam-panel .ntm-btns button { flex: 1 1 auto; min-height: 30px; background: rgba(40,28,10,0.95); border: 1px solid #8a5a10;
  border-radius: 5px; color: #ffcc80; font-size: 12px; font-weight: bold; padding: 4px 8px; cursor: pointer; }
#notam-panel .ntm-btns button:active { background: rgba(255,152,0,0.3); }
.ntm-ph { font-weight: bold; margin-bottom: 4px; }
.ntm-ph.on { color: #ff8a80; }
.ntm-ph.up { color: #ffd54f; }
/* 관리(61-admin.js) — 📚 항공 자료 · 고지 · 📒 훈련 기록부 · 홈 화면 안내 · NOTAM 오래됨 */
#adm-wrap, #tlog-wrap { display: none; position: fixed; inset: 0; z-index: 30002; background: rgba(0,0,0,0.45); align-items: center; justify-content: center; }
#adm-wrap .set-box, #tlog-wrap .set-box { width: min(640px, 96vw); max-height: 88vh; overflow-y: auto; background: var(--c-panel); border: 1px solid var(--c-line); border-radius: 8px; color: var(--c-text); font-size: 14px; padding-bottom: 10px; }
.adm-t { width: calc(100% - 20px); margin: 6px 10px; border-collapse: collapse; font-size: 12px; }
.adm-t th, .adm-t td { border: 1px solid var(--c-line); padding: 3px 6px; text-align: left; vertical-align: top; } .adm-t th { color: var(--c-muted); font-weight: normal; }
.adm-t small { display: block; color: var(--c-muted); }
.adm-ok { color: #5fd38d; } .adm-warn { color: #ffb74d; }
.adm-h { margin: 10px 12px 4px; font-weight: bold; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.adm-h input[type=search] { flex: 1; min-width: 120px; }
.adm-n { margin: 0 12px 0 28px; padding: 0; font-size: 12px; color: var(--c-muted); } .adm-n li { margin: 3px 0; }
#tlog-wrap .set-row input[type=text], #tlog-wrap textarea { flex: 1; min-width: 160px; }
.tl-res { margin-right: 10px; }
.tl-list { margin: 0 10px; } .tl-item { display: flex; align-items: center; gap: 6px; padding: 4px 2px; border-bottom: 1px solid var(--c-line); }
.tl-item > div { flex: 1; } .tl-item small { display: block; color: var(--c-muted); }
.tl-S { color: #5fd38d; } .tl-U { color: #ff6b6b; font-weight: bold; } .tl-N { color: var(--c-muted); }
#inst-hint { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 30010; max-width: min(560px, 94vw); background: #102030; border: 1px solid var(--c-accent); color: var(--c-text); border-radius: 8px; padding: 8px 10px; font-size: 13px; box-shadow: 0 4px 16px rgba(0,0,0,0.5); }
#inst-hint .sim-btn { width: auto; margin: 6px 0 0 8px; padding: 3px 10px; }
#notam-btn.active.stale { border-color: #ff9800; color: #ffb74d; }
#notam-btn.active.stale::after { content: ' !'; }
/* S-92A 오버헤드 · 페디스털(63b-s92con.js) — SVG 한 장씩 · 판을 누르면 확대 */
.s9-host { display: block; position: relative; height: 100%; background: #2c3237; overflow: hidden; }
.s9-host .s9-svg { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-select: none; touch-action: none; }
.s9-host .s9-hit { cursor: pointer; }
.s9-host .s9-flash { fill: #5a6a74 !important; }
.s9-host:not(.s9-zoom) .s9-svg { cursor: zoom-in; }
.s9-host .s9-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.6); }
.s9-host.s9-zoom .s9-back { display: block; }
#sim-ckpit .s9-ckc { background: transparent; border: 0; border-radius: 0; }   /* S-92 조종석 안 콘솔 그림(63b-s92con.js s92CkViewHtml) — 판 테두리가 그림에 있다 */
#sim-ckpit .s9-ckc > .s9-ckv { display: block; width: 100%; height: 100%; }
#sim-ckpit .s9-ckc:hover { outline: 2px solid rgba(120,220,255,.55); outline-offset: -2px; }
#sim-ckpit canvas.ck-scr.ck-tr { background: transparent; }   /* S-92 계기판 윗부분(차양 칸) — 바탕은 SVG 카울(투명도를 따른다)이 보이게 */
#sim-ckpit .s9-dukey, #sim-ckpit .s9-rdrkey { position: absolute; cursor: pointer; pointer-events: auto; border-radius: 2px; }   /* S-92 DU 베젤 키(15b-ckpit.js _ckpitS92Keys) */
#sim-ckpit .s9-dukey:hover, #sim-ckpit .s9-rdrkey:hover { outline: 1.5px solid rgba(120,220,255,.8); }
#sim-ckpit .s9-dukey:active, #sim-ckpit .s9-rdrkey:active { background: rgba(255,255,255,.25); }
html.ac-s92 .ctrl-bar, html.ac-s92 #fcp-btn { display: none !important; }   /* S-92 — 흰수리 FCP · 소프트키 대신 DU 베젤 라인 셀렉트 키(63d-s92du.js) */
/* KA-32 센터 콘솔(62b-ka32con.js) — SVG 한 장 · 녹색 글자 밝기는 CONSOLE LT 노브(--kc-lit) · LT TEST 면 다 밝다 */
#kacon { display: block; position: relative; height: 100%; background: #2c3237; overflow: hidden; }
#kacon .kc-svg { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-select: none; touch-action: none; }
#kacon .kc-hit { cursor: pointer; }
#kacon .kc-lbl { fill-opacity: var(--kc-lit, 0.7); }
#kacon .kc-test .kc-lbl, #kacon .kc-svg.kc-test .kc-lbl { fill-opacity: 1; }
#kacon .kc-flash { fill: #5a6a74 !important; }
#kacon .kc-sel { stroke: #4dff7a; stroke-width: 3; }
#kacon:not(.kc-zoom) .kc-svg { cursor: zoom-in; }
#kacon .kc-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.6); }
#kacon.kc-zoom .kc-back { display: block; }
`;
  if (st) st.textContent += css;
  else { const n = document.createElement('style'); n.id = 'app-style'; n.textContent = css; (document.head || document.documentElement).appendChild(n); }
})();
