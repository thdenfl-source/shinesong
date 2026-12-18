'use strict';
// ─────────────────────────────────────────────────────────
// 09o-cdu-audio-rows.js — CDU AUDIO 화면의 줄 그리기(🎙 PTT · ICS · 무전기 줄 · NAV 줄 · NAV1/NAV2 VOR 튜닝 · 임무 무전 줄)
//   09b-cdu-screens.js 가 커져 파일 크기 상한(120KB)에 다가가서 떼어 냈다(큰 파일 나누기 — 개선 19) — 09b 보다 먼저 읽힌다.
//   전역 이름을 늘리지 않게 함수 하나(cduAudioRowsKit)로 둔다: 09b 가 제 안의 이름을 넘겨 부르고 돌려받은 함수를 제 안의 이름으로 쓴다.
//   09b 에서 값이 바뀌는 것(MIC · VOX · 노브가 맞춘 무전기)은 S 의 읽기 창구(S.micSelected · S.voxState · S.knobTune)로 읽는다 —
//   값을 그대로 넘기면 처음 값에 멈춘다. 자리가 바뀌지 않는 객체(freqs · volumes …)는 그대로 넘긴다.
// ─────────────────────────────────────────────────────────
function cduAudioRowsKit(S, { monStates, icStates, volumes, freqs, hfState, switchMode, fmtCom, setMic, toggleMon, _rxHtml, handleVol, knobNavId }) {
      // --- Render Helpers ---
      // 🎙 PTT — 고른 MIC 의 무전기(COM1 · COM2 는 그 주 주파수 · U/VHF 는 C-5000 RT1)로 누르는 동안 송신(32-callout.js kuhPtt)
      function micFreqText() {
          if (S.micSelected === 'COM1' || S.micSelected === 'COM2') return freqs[S.micSelected.toLowerCase()].act;
          if (S.micSelected === 'U/VHF') { try { const uv = typeof c5UvhfInfo === 'function' ? c5UvhfInfo() : null; return uv && uv.on ? uv.f : 'OFF'; } catch (e) { return ''; } }
          return '';
      }
      function renderPttRow() {
          const f = micFreqText(), on = S.micSelected && S.micSelected !== 'OFF';
          return `<div style="display:flex; padding: 4px 5px 6px;">
            <div class="item-btn cdu-ptt" data-ptt-kuh="1" title="누르고 있는 동안 MIC 로 고른 무전기(${S.micSelected || 'OFF'})의 주파수로 송신 — 사이클릭 PTT · 조이스틱 PTT 도 같다" style="flex:1; height:34px; touch-action:none;">
                <span style="font-size:10px; font-weight:bold;">🎙 PTT · ${on ? S.micSelected + (f ? ' ' + f : '') : 'MIC OFF'}</span><div class="status-line"></div>
            </div></div>`;
      }
      // ICS(기내 통화) — 감청 · 음량(Intercom 창과 같은 음량) · 누르면 Intercom 창(FLM 7.15 Audio & Radios)
      function renderIcsRow() {
          return `<div class="volume-row" data-aud-ics="1">
            <div class="item-btn ${monStates.ics ? 'on' : ''}" data-act="toggleMon" data-arg='["ics"]'>ICS<div class="status-line"></div></div>
            <div></div>
            <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["intercom","$event","$el"]'>
                <span class="wedge-text">${volumes.intercom}%</span>
                <div class="wedge-fill" style="width:${volumes.intercom}%"></div>
            </div>
            <div class="freq-display-box" data-act="switchMode" data-arg='["INTERCOM"]'>
                <div style="color:white; font-size:9px; font-weight:bold;">Intercom ›</div>
                <div style="color:var(--text-cyan); font-size:8px;">${icStates.Isolate ? 'ISOLATE' : 'VOX ' + S.voxState.toUpperCase()}</div>
            </div>
        </div>`;
      }
      function renderAudioRow(label, id) {
          let isMicOn = (S.micSelected === label);
          // U/VHF — 하부 콘솔 C-5000(21-c5000.js) 의 RT1: 채널 · 주파수를 보이고, 음량은 C-5000 VOL 과 같다
          let uv = null;
          if (id === 'uvhf') { try { if (typeof c5UvhfInfo === 'function') { uv = c5UvhfInfo(); volumes.uvhf = uv.vol; } } catch (e) { _swallow(e); } }
          let freqBoxHTML = id === 'uvhf'
              ? (uv ? `<div class="freq-display-box" title="C-5000 — 채널 · 주파수는 하부 콘솔 C-5000 에서 바꾼다">
                <div style="color:white; font-size:10px; font-weight:bold;">${uv.on ? uv.f : '---.---'}</div>
                <div style="color:var(--text-cyan); font-size:8px;">${uv.on ? (uv.ch + (uv.guard ? ' G' : '')) : 'C-5000 OFF'}</div>
               </div>` : `<div></div>`)
              : `<div class="freq-display-box" data-act="switchMode" data-arg='["COM_INPUT","${id}"]'>
                <div style="color:var(--text-green); font-size:10px; font-weight:bold;">${fmtCom(freqs[id].act)}${_rxHtml(id)}</div>
                <div class="aud-stby" style="color:${S.knobTune === id ? '#9ff3ff' : '#fff'}; font-size:8px;">${fmtCom(freqs[id].stb)}</div>
               </div>`;

          return `<div class="volume-row">
            <div class="item-btn ${monStates[id]?'on':''}" data-act="toggleMon" data-arg='["${id}"]'>${label}<div class="status-line"></div></div>
            <div class="item-btn ${isMicOn?'on':''}" data-act="setMic" data-arg='["${label}"]'>MIC<div class="status-line"></div></div>
            <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["${id}","$event","$el"]'>
                <span class="wedge-text">${volumes[id]}%</span>
                <div class="wedge-fill" style="width:${volumes[id]}%"></div>
            </div>
            ${freqBoxHTML}
        </div>`;
      }

      function renderNavRow(label, id) {
          return `<div style="display: grid; grid-template-columns: 60px 1fr 80px; align-items: center; margin-bottom: 7px; gap: 6px;">
            <div class="item-btn ${monStates[id]?'on':''}" data-act="toggleMon" data-arg='["${id}"]'>${label}<div class="status-line"></div></div>
            <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["${id}","$event","$el"]'>
                <span class="wedge-text">${volumes[id]}%</span>
                <div class="wedge-fill" style="width:${volumes[id]}%"></div>
            </div>
            <div class="freq-display-box" style="align-items:center; padding:0; justify-content:center; cursor:pointer;" data-act="openNavSel" data-arg='["${id}"]'>
                <div style="display:flex; gap:4px; font-size:12px; font-weight:bold; margin-bottom:2px;">
                    <span style="color:var(--text-green);">${_navAct(id)}</span>
                    <span style="color:white;">${_navIdent(id)}</span>
                    ${knobNavId[id] ? '<span class="knob-navid" style="color:#fff;border:1px solid #fff;font-size:9px;padding:0 2px;">ID</span>' : ''}
                </div>
                <div style="color:var(--text-cyan); font-size:9px; font-weight:bold;">▾ 표지 선택</div>
            </div>
        </div>
        <div style="display:flex; gap:5px; margin:-3px 0 8px 66px; align-items:center;">
            <span style="color:#9ab; font-size:9px;">STBY</span><span class="nav-stby" style="color:var(--text-cyan); font-size:12px; font-weight:bold; min-width:44px;">${typeof navStby !== 'undefined' ? navStby[id.toUpperCase()] : freqs[id].stb}</span>
            <div class="item-btn" style="height:24px; flex:0 0 34px; font-size:12px;" data-act="navSwap" data-arg='["${id.toUpperCase()}"]'>↕</div>
            <div class="item-btn ${typeof navDmeHold !== 'undefined' && navDmeHold[id.toUpperCase()] ? 'on' : ''}" style="height:24px; flex:0 0 66px; font-size:9px;" data-act="navDmeHoldToggle" data-arg='["${id.toUpperCase()}"]'>DME HOLD<div class="status-line"></div></div>
        </div>`;
      }
      // NAV 활성은 실제 튜닝(01-state.js navRadios) — CDU 값은 그것을 따른다
      const _navAct = id => { try { const r = navRadios[id.toUpperCase()]; return r && r.freq ? Number(r.freq).toFixed(2) : freqs[id].act; } catch (e) { return freqs[id].act; } };
      const _navIdent = id => { try { const r = navRadios[id.toUpperCase()]; return r ? (r.id || '') : freqs[id].id; } catch (e) { return freqs[id].id; } };

      // ── NAV1/NAV2 VOR 튜닝 화면 ──
      let _navSelTarget = 'nav1';   // 현재 튜닝 대상 무선
      function openNavSel(id) { _navSelTarget = id; switchMode('NAV_SEL'); }
      function renderNavSelectScreen(container, footer, title) {
          title.innerText = (_navSelTarget === 'nav1' ? 'NAV1' : 'NAV2') + ' — 항행표지 선택';
          const cur = freqs[_navSelTarget];
          // 한 줄 = 한 표지소. VOR 은 하늘색, 로컬라이저는 분홍(지도 심볼과 같은 색).
          const row = (id, name, freq, col) => {
              const sel = (id === cur.id) ? 'border-color:#00e5ff;background:#03202a;' : '';
              return `<div data-act="pickNavVor" data-arg='["${id}"]' style="display:grid;grid-template-columns:56px 1fr 64px;align-items:center;gap:8px;
                padding:9px 10px;margin-bottom:6px;border:1px solid #234;border-radius:6px;cursor:pointer;${sel}">
                <span style="color:#fff;font-weight:bold;font-size:13px;">${id}</span>
                <span style="color:#9fb4c8;font-size:11px;">${name}</span>
                <span style="color:${col};font-weight:bold;font-size:12px;text-align:right;">${freq}</span>
            </div>`;
          };
          const grp = t => `<div style="color:#6a8494;font-size:9px;letter-spacing:1px;margin:10px 2px 5px;">${t}</div>`;
          const vorRows = (typeof ENR_VORS !== 'undefined' ? ENR_VORS : []).filter(v => v.freq)
              .map(v => row(v.id, v.name, v.freq, '#00e5ff')).join('');
          // 로컬라이저는 공항끼리 주파수가 겹친다 — 이름으로 고르면 그 국이 확실히 잡힌다.
          const locs = (typeof LOC_STATIONS !== 'undefined' ? LOC_STATIONS : []);
          const locRows = locs.map(v => row(v.id, `${v.name} RWY ${v.rwy} LOC${v.apch === false ? ' · 절차 없음' : ''}`, v.freq, v.apch === false ? '#8a6f7a' : '#f06292')).join('');
          // 함정 TACAN — 움직이는 함정이 국(로컬라이저 꼴 · 고정 채널 110X)
          const shipRow = row('I-SHP', '함정 TACAN (함정 따라 움직임)', '110X', '#ff5a5a');
          const rows = grp('함정 TACAN') + shipRow + grp('VOR · VORTAC') + vorRows +
                       (locRows ? grp(`로컬라이저(LOC) — ${locs.length}개소`) + locRows : '');
          container.innerHTML = `<div style="padding:8px 6px;overflow-y:auto;height:100%;">
            <div style="color:#9fb4c8;font-size:10px;margin-bottom:8px;">현재: <b style="color:#00e5ff;">${cur.id||'----'} ${cur.act||''}</b>
                &nbsp;·&nbsp;명칭을 선택하거나 아래 버튼으로 주파수를 직접 입력하세요.
                <br><span style="color:#6a8494;">로컬라이저는 여러 공항이 같은 주파수를 씁니다 —
                주파수만 넣으면 <b>가장 가까운 국</b>이 잡힙니다.</span></div>
            <div data-act="switchMode" data-arg='["COM_INPUT","${_navSelTarget}"]' style="text-align:center;padding:9px;margin-bottom:10px;
                border:1px solid #b8860b;border-radius:6px;color:#facc15;font-weight:bold;font-size:12px;cursor:pointer;">⌨ 직접 주파수 입력</div>
            ${rows}
        </div>`;
          footer.innerHTML = cduFooter("switchMode('AUDIO')");
      }
      // 명칭 선택 → 무선 튜닝 + PFD 연동 (VOR · 로컬라이저 공용)
      function pickNavVor(vorId) {
          const v = _resolveVor(null, vorId);
          if (!v) return;
          freqs[_navSelTarget].act = v.freq;
          freqs[_navSelTarget].id  = v.id;
          try { setNavRadio(_navSelTarget === 'nav1' ? 'NAV1' : 'NAV2', v.freq, v.id); } catch(e) { _swallow(e); }
          switchMode('AUDIO');
      }

      function renderMissionRow(label, id) {
          let isMicOn = (S.micSelected === label);
          let rightBox = '';
          
          if (id === 'vhffm') {
              rightBox = `<div style="background:black; border:0.7px solid #444; border-radius:4px; height:35px;"></div>`;
          } else if (id === 'hf') {
              rightBox = `<div class="freq-display-box" style="align-items:flex-start; justify-content:center; padding:2px 6px; cursor:pointer;" data-act="switchMode" data-arg='["HF_CONTROL"]'>
                            <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                                <div style="color:white; font-size:14px; font-weight:bold;">${freqs.hf.act}</div>
                                <div style="color:var(--text-cyan); font-size:8px; font-weight:bold; margin-top:2px;">${hfState.sql}</div>
                            </div>
                            <div style="color:var(--text-cyan); font-size:8px; font-weight:bold; text-align:left; margin-top:2px;">${hfState.emission}</div>
                        </div>`;
          }
          
          return `<div class="volume-row" style="margin-bottom:0;">
            <div class="item-btn ${monStates[id]?'on':''}" data-act="toggleMon" data-arg='["${id}"]'>${label}<div class="status-line"></div></div>
            <div class="item-btn ${isMicOn?'on':''}" data-act="setMic" data-arg='["${label}"]'>MIC<div class="status-line"></div></div>
            <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["${id}","$event","$el"]'>
                <span class="wedge-text">${volumes[id]}%</span>
                <div class="wedge-fill" style="width:${volumes[id]}%"></div>
            </div>
            ${rightBox}
        </div>`;
      }
      return { micFreqText, renderPttRow, renderIcsRow, renderAudioRow, renderNavRow, openNavSel, renderNavSelectScreen, pickNavVor, renderMissionRow };
}
