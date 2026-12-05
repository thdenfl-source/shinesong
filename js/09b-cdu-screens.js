// ─────────────────────────────────────────────────────────────
// 09b-cdu-screens.js — CDU 화면들(HOME · PERF · AUDIO · XPDR · CHECKLIST · SETTINGS · 조종장치 · Track & Point · Charts …)
// 09-cdu.js 에서 나눈 조각 — 하나의 닫힌 함수(클로저) 그대로 옮겼다. 09-cdu.js(세션 · 위임) 바로 뒤에 읽힌다.
// 밖에서 쓰는 이름은 맨 끝 '밖으로 공개하는 이름'(window.…)으로만 내보낸다.
// ─────────────────────────────────────────────────────────────
(function () {
    // --- State Variables ---
    let currentMode = 'HOME';
    let audioTab = 'COM'; 
    let inputTarget = 'com1';
    let currentInput = "";
    let xpdrInput = "";
    
    // SELCAL State
    let selcalCode = "BCAJ";
    let selcalInput = "";
    
    let hasStartedTyping = false; 
    
    let micSelected = 'COM1'; 
    let monStates = { com1: true, com2: true, uvhf: false, vhffm: true, hf: false, selcal: false, nav1: true, nav2: true, speaker: true };
    let clicksState = 'Off'; 
    let icStates = { CoPilot: true, Pilot: true, Crew1: true, Pass: true, Crew2: true, wICS: true, Isolate: false, Loop1: false, Loop2: false, Loop5: false };
    
    let voxState = 'Off';
    let volumes = { com1: 100, com2: 75, uvhf: 90, pb: 100, intercom: 100, vhffm: 100, hf: 100, clicks: 100, nav1: 100, nav2: 100, speaker: 100, vox: 50 };
    
    let freqs = { 
        com1: { act: "118.850", stb: "124.600" }, com2: { act: "126.200", stb: "125.300" },
        uvhf: { act: "115.000", stb: "110.000" }, hf: { act: "7.5423", stb: "11.4570" },
        nav1: { act: "117.80", stb: "113.00", id: "TOP" }, nav2: { act: "115.50", stb: "113.25", id: "STJ" }
    };
    
    let xpdrState = { mode: 'Auto', code: '1234', active: 'XPDR1', adsb: true, flightId: 'KUHC 123' };
    let hfState = { tuning: 'Simplex', emission: 'LSB V', sql: 'SQ3', pwr: 'High' };
    // Utilities(단위 환산기) 상태 · 자료 — js/09e-cdu-util.js 로 옮겼다

    // --- 성능 엔진(PERF) — js/09a-cdu-perf.js 로 옮겼다(CDU_PERF) · 이름은 그대로 이 클로저에서 쓴다 ---
    const { perfData, perfResults, calculatePerformance, perfTqForVs, perfVsForTq, perfHoverTq, perfVy, perfMta, perfWeightLb, perfMtaAt } = CDU_PERF;

    // --- 홈 단추 그림(SVG) — js/09a-cdu-perf.js 로 옮겼다(CDU_HOME_BUTTONS) ---
    const homeButtons = CDU_HOME_BUTTONS;

    function switchMode(mode, target = '') {
        if (mode !== currentMode) knobCur = -1;
        currentMode = mode;
        if(target) inputTarget = target;
        
        if (mode === 'PERF_INPUT') {
            // target 없이 들어오면 inputTarget이 COM 쪽 값일 수 있으므로 방어
            if (!(inputTarget in perfData)) inputTarget = 'alt';
            currentInput = String(perfData[inputTarget]);
            hasStartedTyping = false; 
        } else if (mode === 'COM_INPUT') {
            if (!freqs[inputTarget]) inputTarget = 'com1';
            currentInput = freqs[inputTarget].stb.replace(/\./g, '');
            hasStartedTyping = false; 
        } else if (mode === 'XPDR_CODE') {
            xpdrInput = xpdrState.code;
            hasStartedTyping = false;
        } else if (mode === 'SELCAL_INPUT') {
            selcalInput = selcalCode;
            hasStartedTyping = false;
        } else if (mode === 'CHARTS') {
            expandedAirport = null;
        }

        renderContent();
    }

    function switchAudioTab(tab) {
        audioTab = tab;
        renderContent();
    }

    function toggleClicks() {
        clicksState = clicksState === 'Off' ? 'On' : 'Off';
        renderContent();
    }

    function setVoxMode(mode) {
        voxState = mode;
        renderContent();
    }

    // --- Modularized Render Functions ---
    
    function wptOpen(id) {
        // Create Waypoint — Flight Plan 의 Add WPT 와 같은 화면(ADD WAYPOINT)을 연다
        if (id === 'wpt_create') { try { openFlightPlan(); fpGo('ADD'); } catch (e) { _swallow(e); } return; }
        // VOR · NDB — GPX 에서 만든 목록(20-navaids.js)을 보이고, 고르면 Flight Plan 에 넣는다
        // Airport — ICAO 이름이 있는 비행장(04-map.js AIRPORTS_KR)도 같은 목록으로
        // INT — Fix.gpx 의 교차점(20-navaids.js NAVAID_INT)
        // VRP · User Waypoint — Track & Point 폴더의 지점
        const K = { wpt_vor: 'VOR', wpt_ndb: 'NDB', wpt_apt: 'APT', wpt_int: 'INT', wpt_vrp: 'VRP', wpt_user: 'USER' }[id];
        if (K) { _navKind = K; switchMode('NAVLIST'); }
    }
    // Track & Point 폴더의 지점 — VRP 는 이름에 VRP 가 든 폴더 · USER 는 그 밖의 폴더
    function _tpNavPts(vrp) {
        const F = typeof tpFolders === 'function' ? tpFolders() : [];
        return F.filter(f => /VRP/i.test(f.name || '') === vrp).flatMap(f => (f.pts || [])
            .filter(p => Number.isFinite(+p.lat) && Number.isFinite(+p.lon))
            .map(p => ({ id: String(p.name || '?').slice(0, 12), name: f.name, freq: '', lat: +p.lat, lon: +p.lon })));
    }
    let _navKind = 'VOR', _navSort = 'DIST';
    // 목록 자료 — VOR · NDB 는 20-navaids.js, Airport 는 AIRPORTS_KR(ICAO · 이름 · 좌표)
    function _navSrc(kind) {
        if (kind === 'APT') return (typeof AIRPORTS_KR !== 'undefined' ? AIRPORTS_KR : []).map(a => ({ id: a.icao, name: a.name, freq: '', lat: a.lat, lon: a.lon }));
        if (kind === 'VOR') return typeof NAVAID_VOR !== 'undefined' ? NAVAID_VOR : [];
        if (kind === 'INT') return typeof NAVAID_INT !== 'undefined' ? NAVAID_INT : [];
        if (kind === 'VRP') return _tpNavPts(true);
        if (kind === 'USER') return _tpNavPts(false);
        return typeof NAVAID_NDB !== 'undefined' ? NAVAID_NDB : [];
    }
    function _navList() {
        const L = _navSrc(_navKind);
        return L.map((n, i) => ({ n, i, d: distance(S.lat, S.lon, n.lat, n.lon), b: bearing(S.lat, S.lon, n.lat, n.lon) }));
    }
    function navSortToggle() { _navSort = _navSort === 'DIST' ? 'NAME' : 'DIST'; switchMode('NAVLIST'); }
    // 목록에서 고른 시설을 Flight Plan 끝에 넣고 Flight Plan 을 보인다
    function navaidAdd(kind, i) {
        const L = _navSrc(kind), n = L && L[i];
        if (!n) return;
        try { pushWP({ ident: n.id, lat: n.lat, lon: n.lon, name: n.name, navaid: kind, freq: n.freq || '' }); } catch (e) { _swallow(e); }
        try { openFlightPlan(); } catch (e) { _swallow(e); }
    }
    function renderNavList(container, footer, title) {
        title.innerText = { APT: 'Airport', USER: 'User Waypoint' }[_navKind] || _navKind;
        const rows = _navList().sort((a, b) => _navSort === 'DIST' ? a.d - b.d : a.n.id.localeCompare(b.n.id));
        const col = (_navKind === 'VOR' || _navKind === 'INT') ? '#2ab4f0' : _navKind === 'APT' ? '#e040c8' : (_navKind === 'VRP' || _navKind === 'USER') ? '#f08c1e' : '#d23aa8';
        const html = rows.map(r => {
            const sub = r.n.name !== r.n.id ? r.n.name : '';
            return `<div class="nav-row" data-act="navaidAdd" data-arg='["${_navKind}", ${r.i}]' style="display:grid;grid-template-columns:1fr 62px 70px;align-items:center;gap:6px;padding:8px 10px;margin-bottom:5px;border:1px solid #234;border-radius:6px;cursor:pointer;">` +
                `<span><b style="color:${col};font-size:13px;">${r.n.id}</b>${sub ? ` <span style="color:#9fb4c8;font-size:10px;">${sub}</span>` : ''}</span>` +
                `<span style="color:#7fe0c0;font-size:10px;text-align:right;">${r.n.freq || ''}</span>` +
                `<span style="color:#fff;font-size:11px;text-align:right;">${fmtA(toMag(r.b))}° ${r.d < 100 ? r.d.toFixed(1) : Math.round(r.d)}NM</span></div>`;
        }).join('') || ((_navKind === 'VRP' || _navKind === 'USER') ? `<div class="nav-empty" style="color:#9fb4c8;font-size:11px;line-height:1.6;padding:14px 8px;text-align:center;">` +
            (_navKind === 'VRP' ? '넣어 둔 VRP 가 없습니다.<br>Track &amp; Point → POINT 에서 이름에 <b style="color:#f08c1e">VRP</b> 가 든 폴더를 만들고<br>지점을 넣거나 파일로 들여오면 여기에 보입니다.'
                                : '넣어 둔 지점이 없습니다.<br>Track &amp; Point → POINT 에서 지점을 넣거나<br>지도를 길게 눌러 만들면 여기에 보입니다.') +
            `<div data-act="tpSetTab" data-arg='["POINT"]' style="cursor:pointer;margin:12px auto 0;width:max-content;padding:7px 12px;border-radius:6px;border:1px solid #f08c1e;color:#f08c1e;font-weight:bold;">Track &amp; Point 열기</div></div>` : '');
        container.innerHTML = `<div style="padding:8px 6px;overflow-y:auto;height:100%;">` +
            `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">` +
            `<div style="color:#9fb4c8;font-size:10px;">${rows.length}곳 · 누르면 Flight Plan 끝에 넣습니다 · 방위/거리는 지금 자리에서</div>` +
            `<div data-act="navSortToggle" style="cursor:pointer;padding:6px 10px;border-radius:6px;font-weight:bold;font-size:11px;border:1px solid #4a90d9;color:#7ab8f5;white-space:nowrap;">${_navSort === 'DIST' ? '거리순' : '이름순'}</div></div>` +
            html + `</div>`;
        footer.innerHTML = cduFooter("switchMode('WPTINFO')");
    }
    // 홈 배열(사용자 지정) — 4칸씩: MAP·Aircraft Systems·PERF·Charts / Flight Plan·PROC·VNAV·Waypoint Info /
    // NOTAM·Track & Point·Services·Utilities / SkyVector·Tide·ER·Wildfire / Weather·Checklist·Airport INFO
    const HOME_ORDER = ['map', 'acsys', 'perf', 'charts', 'fpl', 'proc', 'vnav', 'wptinfo',
                        'notam', 'sys', 'serv', 'util', 'skyvector', 'tide', 'eravail', 'wildfire', 'wxgrp', 'tcas', 'afld', 'ctrl'];   // Checklist 자리에 TCAS
    // 조종장치 — 조이스틱 · 게임패드 · 키보드(설정에 있던 조종 장치 항목을 모았다)
    const ctrlBtn = { id: 'ctrl', text: '조종장치', icon: '<svg viewBox="0 0 100 100"><rect x="20" y="70" width="60" height="16" rx="5" fill="#9e9e9e"/><rect x="45" y="36" width="10" height="36" rx="3" fill="#cfd8dc"/><ellipse cx="50" cy="30" rx="15" ry="17" fill="#00e5ff"/><circle cx="44" cy="22" r="3.5" fill="#ff5252"/><circle cx="31" cy="78" r="4" fill="#ff5252"/><circle cx="69" cy="78" r="4" fill="#ffca28"/></svg>' };
    function renderHomeScreen(container, footer, title) {
        title.innerText = "Home";
        const all = [wxGroupBtn, acSysGroupBtn, wptInfoBtn, ctrlBtn, tcasBtn].concat(homeButtons);
        container.innerHTML = homeGridHtml(HOME_ORDER.map(id => all.find(b => b.id === id)).filter(Boolean));
        footer.innerHTML = cduFooter('', `<div class="nav-btn" data-act="openUbikais"><span>🛰</span>UBIKAIS</div>`);
    }
    function renderWeatherScreen(container, footer, title) {
        title.innerText = "Weather";
        container.innerHTML = homeGridHtml(WX_IDS.map(id => homeButtons.find(b => b.id === id)));
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    function renderWptInfoScreen(container, footer, title) {
        title.innerText = "Waypoint Info";
        const all = WPT_SUB_BTNS.concat(homeButtons);
        container.innerHTML = homeGridHtml(WPT_INFO_IDS.map(id => all.find(b => b.id === id)).filter(Boolean)).replace('class="home-grid"', 'class="home-grid wpt-grid"');
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }
    function renderAcSysScreen(container, footer, title) {
        title.innerText = "Aircraft Systems";
        const cell = id => {
            const b = id && AC_SYS_BTNS.find(x => x.id === id);
            if (!b) return '<div class="acsys-empty"></div>';
            const act = `data-act="acSysOpen" data-arg='["${b.id}"]'`;
            if (b.textIcon) return `<div class="home-icon-wrapper acsys-txtbtn" ${act}><div class="acsys-txt">${b.text}</div><div class="icon-label acsys-sub">${(typeof b.sub === 'function' ? b.sub() : b.sub) || ''}</div></div>`;
            return `<div class="home-icon-wrapper${b.iconOnly ? ' acsys-iconly' : ''}" ${act}><div class="icon-box func-active">${b.icon}</div><div class="icon-label">${b.text}</div></div>`;
        };
        container.innerHTML = `<div class="home-grid acsys-grid">${AC_SYS_TOP.map(cell).join('')}</div>` +
            `<div class="home-grid acsys-grid acsys-bot">${AC_SYS_BOT.map(cell).join('')}</div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }
    // 계통 버튼은 SYSTEM 창(18-system.js)의 화면도 고른다
    function acSysOpen(id) {
        if (id === 'asys_check') { clOpen(); return; }           // Checklist — 체크리스트 화면(Back 은 Aircraft Systems 로)
        _acSysPage = id;
        try { if (typeof sysPageSet === 'function') sysPageSet(id); } catch (e) { _swallow(e); }
        switchMode('ACSYS_PAGE');
    }
    // 계통 화면 — sysCduHtml(18b) · kuhSysCdu(36) 가 제 칸을 준다. 없으면 제목·아이콘만(acSysFallback 에 남긴다 — 지금은 없다)
    const _acSysFallback = new Set();
    function renderAcSysPage(container, footer, title) {
        const b = AC_SYS_BTNS.find(x => x.id === _acSysPage) || AC_SYS_BTNS[0];
        const name = b.text.replace(/<br>/g, ' ');
        const pic = b.icon || `<div style="color:#00cfff;font:bold 18px Arial;text-align:center;padding-top:22px">${b.text}</div>`;
        title.innerText = name;
        const own = (typeof sysCduHtml === 'function') ? sysCduHtml(b.id) : '';
        if (own) {
            container.innerHTML = `<div class="acsys-page" data-page="${b.id}">${own}</div>`;
            footer.innerHTML = cduFooter("switchMode('ACSYS')");
            try { _fuelCduRefresh(); } catch (e) { _swallow(e); }
            return;
        }
        container.innerHTML = `<div class="acsys-page" data-page="${b.id}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:14px;color:#567;">` +
            `<div style="width:84px;height:84px;opacity:.55">${pic}</div>` +
            `<div style="color:#00cfff;font-size:16px;font-weight:bold;letter-spacing:1px;">${name.toUpperCase()}</div>` +
            `<div style="font-size:12px;">이 기종에서는 이 계통 화면이 없습니다</div></div>`;
        _acSysFallback.add(b.id);
        footer.innerHTML = cduFooter("switchMode('ACSYS')");
    }


    const UBIKAIS_URL = 'https://ubikais.fois.go.kr:8030/common/login?systemId=sysUbikais';

    // UBIKAIS 는 모바일 브라우저를 서버에서 걸러 낸다. 브라우저가 보내는
    // User-Agent 를 웹 페이지가 바꿀 방법은 없으므로 앱이 대신 통과시켜 줄 수는 없다.
    // 다만 브라우저의 '데스크톱 사이트' 설정을 켜면 UA 가 PC 것으로 바뀌어 열린다.
    // 그래서 모바일에서는 링크만 던지지 않고 그 한 단계를 함께 안내한다.
    // (PC 는 곧장 새 탭으로 연다 — 안내가 필요 없다)
    function openUbikais() {
        if (!uiIsMobile()) { uiOpenExternal(UBIKAIS_URL); return; }
        const ios = /iP(ad|hone|od)/.test(navigator.userAgent || '') ||
                    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const how = ios
            ? '사파리 주소창 왼쪽 [ㅏA] → "데스크탑 웹사이트 요청"'
            : '크롬 우측 상단 [⋮] → "데스크톱 사이트" 체크';
        uiConfirm(
            'UBIKAIS 는 모바일 브라우저로는 접속이 막혀 있습니다.\n' +
            '브라우저를 PC 모드로 바꾸면 그대로 열립니다.\n\n' +
            `① 아래 [새 탭에서 열기] 를 누릅니다\n` +
            `② ${how}\n` +
            '③ 새로고침하면 로그인 화면이 나옵니다\n\n' +
            '(한 번 켜 두면 그 브라우저는 다음부터 기억합니다)',
            { okText: '새 탭에서 열기', cancelText: '취소', linkHref: UBIKAIS_URL });
    }

    // ── PERF(FLM 4.9) — Config · Hover · Cruise 세 탭 · MFD 'Helicopter Performance'(SYSTEM 창) ──
    //   Config: Gross WT(12,240 ~ 19,200 lb 밖이면 황색) · ENG ANTI ICE · ECS-H(둘 다 켜면 가용 토크 −18%) · TQ-L(D30M · S10M · S2.5M) · Drag(E-AUX · 서치라이트 · EFS · 호이스트)
    //   Hover: 가용(MTA) · IGE/OGE 요구 토크(넘으면 적) · Go/No-Go · MAX Gross WT IGE/OGE(AEO · OEI — 지금 무게 이하면 황)
    //   Cruise: VNE · MAX END(최소동력 속도 ≈ Vy) · MAX Range(예비 340 lb 빼고) · OEI MAX(120kt 까지) · OEI MIN · MAX ROC
    //   (OEI · 순항 값은 교범 도표가 그림이라 PERF 표 · SIM 모형에서 근사 — 바꾸기 쉬운 셈)
    let perfTab = 'Hover';
    const perfCfg = { ai: false, ecs: false, tql: 'D30M', eaux: false, srch: false, efs: false, hoist: false };
    const PERF_GW = { min: 12240, max: 19200, reserve: 340 };
    function perfSetTab(t) { perfTab = t; renderContent(); }
    function perfCfgSet(k, v) { perfCfg[k] = v === undefined ? !perfCfg[k] : v; renderContent(); try { if (typeof sysDraw === 'function') sysDraw(); } catch (e) { _swallow(e); } }
    function perfUseDefaults() {
        try { perfData.alt = String(Math.round(S.alt || 0)); perfData.temp = String(Math.round(typeof oatNowC === 'function' ? oatNowC() : 15)); } catch (e) { _swallow(e); }
        perfCfg.ai = (typeof ovhdGet === 'function') && (ovhdGet('engAi1') === 'ON' || ovhdGet('engAi2') === 'ON');
        renderContent();
    }
    function _perfHoverAt(wt) { const w0 = perfData.weight; perfData.weight = String(wt); calculatePerformance(); const r = { ige: +perfResults.ige, oge: +perfResults.oge }; perfData.weight = w0; calculatePerformance(); return r; }
    function _perfMaxGw(kind, avail) {
        let lo = 8000, hi = 22000;
        if (_perfHoverAt(lo)[kind] > avail) return lo;
        for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (_perfHoverAt(m)[kind] <= avail) lo = m; else hi = m; }
        return Math.min(PERF_GW.max, Math.round(lo / 10) * 10);
    }
    function perfExt() {
        calculatePerformance();
        const wt = parseFloat(perfData.weight) || 16000, alt = parseFloat(perfData.alt) || 0, temp = parseFloat(perfData.temp);
        const base = { D30M: +perfResults.mta30, S10M: +perfResults.mta10, 'S2.5M': +perfResults.mta25 }[perfCfg.tql];
        const pen = perfCfg.ai && perfCfg.ecs ? -18 : 0;
        const mta = (Number.isFinite(base) ? base : 0) + pen;
        const ige = +perfResults.ige, oge = +perfResults.oge;
        // OEI — 한 엔진 2.5분 165% 를 두 엔진 몫(82.5%)으로, 그날 대기에 비례해 줄인다(근사)
        const m25sl = (typeof perfMtaAt === 'function' ? perfMtaAt(0, 15) : 120) + 11;
        const oei = Math.max(0, 82.5 * Math.min(1, (+perfResults.mta25 || 0) / m25sl) + pen / 2);
        const aeoIge = _perfMaxGw('ige', mta), aeoOge = _perfMaxGw('oge', mta), oeiIge = _perfMaxGw('ige', oei), oeiOge = _perfMaxGw('oge', oei);
        // 순항
        const vne = typeof simVne === 'function' ? simVne(alt) : 160 - 2 * alt / 1000;
        const vy = +perfResults.vy || 70;
        let fuel = 0, ff = 0;
        try { fuel = fuelTotal(); const F = fuelFlow(); ff = (F.e1 || 0) + (F.e2 || 0) || F.total || 0; } catch (e) { _swallow(e); }
        if (!(ff > 200)) ff = 1100;
        const usable = Math.max(0, fuel - PERF_GW.reserve), drag = (perfCfg.eaux ? 0.25 : 0) + (perfCfg.srch ? 0.08 : 0) + (perfCfg.efs ? 0.12 : 0) + (perfCfg.hoist ? 0.07 : 0);
        const endHr = usable / (ff * 0.85), rngSpd = Math.min(vne - 5, Math.round(vy * 1.55 * (1 - drag * 0.3))), rngNm = usable / ff * rngSpd;
        const oeiMax = Math.min(120, vne), oeiMin = oei >= oge ? 0 : Math.min(vy, Math.round(20 + 3 * (oge - oei)));
        const roc = typeof perfVsForTq === 'function' ? Math.max(0, Math.round(perfVsForTq(mta - 0.62 * oge) / 10) * 10) : 0;
        return { wt, alt, temp, mta, base, pen, ige, oge, oei, aeoIge, aeoOge, oeiIge, oeiOge, vne, vy, endHr, endSpd: Math.round(vy), rngNm, rngSpd, oeiMax, oeiMin, roc,
                 gwWarn: wt >= PERF_GW.max || wt <= PERF_GW.min, igeRed: ige > mta, ogeRed: oge > mta, cfg: Object.assign({}, perfCfg), usable, drag };
    }
    window.perfSnap = perfExt;
    window.acSysFallback = () => [..._acSysFallback];   // 제 칸 없이 이름만 보인 계통 화면(검사 — 있으면 안 된다)
    function _perfTabs() {
        return `<div style="display:flex;gap:4px;margin-bottom:8px">` + ['Config', 'Hover', 'Cruise'].map(t => `<div class="item-btn ${perfTab === t ? 'on' : ''}" data-act="perfSetTab" data-arg='["${t}"]' style="flex:1;height:28px;font-size:11px">${t}<div class="status-line"></div></div>`).join('') +
            `</div>`;   // (MFD 보기 탭은 없앴다 — PERF 를 열면 SYSTEM 창에 Helicopter Performance 가 저절로 뜬다)
    }
    function renderPerfScreen(container, footer, title) {
        calculatePerformance(); 
        // PERF 를 열면 MFD(SYSTEM 창 · Aircraft Systems)에 Helicopter Performance — HALF 면 고른 쪽에(이미 떠 있으면 그대로)
        try {
            if (typeof sysPageSet === 'function' && typeof sysPage !== 'undefined') {
                const shown = sysLayout === 'HALF' ? (sysHalf.L === 'perf' || sysHalf.R === 'perf') : sysPage === 'perf';
                if (!shown) sysPageSet('perf');
            }
        } catch (e) { _swallow(e); }
        title.innerText = "Helicopter PERF";
        if (perfTab !== 'Hover') {
            const P = perfExt(), row = (k, v, c) => `<div style="display:flex;justify-content:space-between;padding:6px 4px;border-bottom:1px solid #1d252c;font-size:12px"><span style="color:#9ab">${k}</span><b style="color:${c || '#fff'}">${v}</b></div>`;
            const tog = (k, l) => `<div class="item-btn ${perfCfg[k] ? 'on' : ''}" data-act="perfCfgSet" data-arg='["${k}"]' style="flex:1;height:32px;font-size:10px">${l}<div class="status-line"></div></div>`;
            if (perfTab === 'Config') container.innerHTML = _perfTabs() +
                row('Gross WT', `${Math.round(P.wt)} lb`, P.gwWarn ? '#ffb000' : '#fff') + row('PRESS ALT · OAT', `${Math.round(P.alt)} ft · ${P.temp}°C`) +
                `<div style="color:#567;font-size:9px;margin:8px 0 4px">Anti-Ice · ECS-H(둘 다면 가용 토크 −18%)</div><div style="display:flex;gap:5px">${tog('ai', 'ENG ANTI ICE')}${tog('ecs', 'ECS-H')}</div>` +
                `<div style="color:#567;font-size:9px;margin:8px 0 4px">TQ-L</div><div style="display:flex;gap:5px">${['D30M', 'S10M', 'S2.5M'].map(m => `<div class="item-btn ${perfCfg.tql === m ? 'on' : ''}" data-act="perfCfgSet" data-arg='["tql","${m}"]' style="flex:1;height:30px;font-size:10px">${m}<div class="status-line"></div></div>`).join('')}</div>` +
                `<div style="color:#567;font-size:9px;margin:8px 0 4px">Exterior · Drag Factor ${P.drag.toFixed(2)}</div><div style="display:flex;gap:5px">${tog('eaux', 'E-AUX')}${tog('srch', 'SRCH LT')}${tog('efs', 'EFS')}${tog('hoist', 'E.HOIST')}</div>` +
                `<div style="display:flex;gap:5px;margin-top:10px"><div class="item-btn" data-act="perfUseDefaults" style="flex:1;height:32px;font-size:11px">Use Defaults(지금 고도 · 외기)</div></div>`;
            else container.innerHTML = _perfTabs() +
                row('VNE', `${Math.round(P.vne)} KIAS`) + row('MAX END Time / SPD', `${P.endHr.toFixed(1)} h / ${P.endSpd} kt`) +
                row('MAX Range / SPD', `${Math.round(P.rngNm)} NM / ${P.rngSpd} kt`) + row('OEI MAX SPD', `${Math.round(P.oeiMax)} kt`) +
                row('OEI MIN SPD', `${P.oeiMin} kt`, P.oeiMin > 0 ? '#ffb000' : '#fff') + row('MAX ROC', `${P.roc} fpm`) +
                `<div style="color:#567;font-size:9px;margin-top:8px">연료 ${Math.round(P.usable + PERF_GW.reserve)} lb — 예비 ${PERF_GW.reserve} lb 를 빼고 셈합니다(순항 · OEI 는 근사)</div>`;
            footer.innerHTML = cduFooter("switchMode('HOME')");
            return;
        }
        const PX = perfExt();
        
        let warningHtml = perfResults.outOfLimits ? 
            `<div style="background-color:#3a0000; border:1px solid #f44336; color:#f44336; font-size:9px; font-weight:bold; text-align:center; padding:3px; border-radius:3px; margin-bottom:8px; animation: blink 1.5s infinite;">⚠️ CAUTION: OUT OF CHART LIMITS (Data Capped)</div>` : '';

        container.innerHTML = _perfTabs() + `
            ${warningHtml}
            <div style="display:flex; justify-content:space-between; font-size:10px; padding:0 5px 4px; color:#9ab">
                <span>MTA(${perfCfg.tql}${PX.pen ? ' −18' : ''}) <b style="color:var(--text-cyan)">${PX.mta.toFixed(1)}%</b></span>
                <span>MAX GW AEO <b style="color:${PX.aeoIge <= PX.wt ? '#ffb000' : '#fff'}">${PX.aeoIge}</b>/<b style="color:${PX.aeoOge <= PX.wt ? '#ffb000' : '#fff'}">${PX.aeoOge}</b> · OEI <b style="color:${PX.oeiIge <= PX.wt ? '#ffb000' : '#fff'}">${PX.oeiIge}</b>/<b style="color:${PX.oeiOge <= PX.wt ? '#ffb000' : '#fff'}">${PX.oeiOge}</b></span>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:flex-end; padding:0 5px 5px 5px; border-bottom:1px solid #333; margin-bottom:10px;">
                <span style="color:white; font-size:10px; font-weight:bold;">CONDITIONS</span>
                <span style="color:white; font-size:10px; font-weight:bold;">RESULTS</span>
            </div>
            
            <div style="display:flex; gap:8px; height:100%;">
                <div style="flex:1; display:flex; flex-direction:column; gap:8px; justify-content:flex-start;">
                    <div>
                        <div class="perf-label">ALTITUDE (FT)</div>
                        <div class="perf-val-box" data-act="switchMode" data-arg='["PERF_INPUT","alt"]'>${perfData.alt}</div>
                    </div>
                    <div>
                        <div class="perf-label">TEMP (OAT °C)</div>
                        <div class="perf-val-box" data-act="switchMode" data-arg='["PERF_INPUT","temp"]'>${perfData.temp}</div>
                    </div>
                    <div>
                        <div class="perf-label">GROSS WT (LBS)</div>
                        <div class="perf-val-box" data-act="switchMode" data-arg='["PERF_INPUT","weight"]' style="${PX.gwWarn ? 'color:#ffb000' : ''}">${perfData.weight}</div>
                    </div>
                    <div>
                        <div class="perf-label">V/S (FPM)</div>
                        <div class="perf-val-box" data-act="switchMode" data-arg='["PERF_INPUT","vs"]'>${perfData.vs}</div>
                    </div>
                </div>
                
                <div style="width:1px; background:#333;"></div>

                <div style="flex:1.4; display:flex; flex-direction:column; justify-content:flex-start; gap: 6px;">
                    <div style="display:flex; gap:5px;">
                        <div style="flex:1;">
                            <div class="perf-result-title">IGE TQ</div>
                            <div class="perf-result-box" style="color:${PX.igeRed ? '#ff3030' : '#0f0'};">${perfResults.ige}%</div>
                        </div>
                        <div style="flex:1;">
                            <div class="perf-result-title">OGE TQ</div>
                            <div class="perf-result-box" style="color:${PX.ogeRed ? '#ff3030' : '#0f0'};">${perfResults.oge}%</div>
                        </div>
                    </div>
                    <div style="display:flex; gap:5px;">
                        <div style="flex:1;">
                            <div class="perf-result-title">IGE GO/NO-GO</div>
                            <div class="perf-result-box" style="color:#ff9800;">${perfResults.ige_gonogo}%</div>
                        </div>
                        <div style="flex:1;">
                            <div class="perf-result-title">OGE GO/NO-GO</div>
                            <div class="perf-result-box" style="color:#ff9800;">${perfResults.oge_gonogo}%</div>
                        </div>
                    </div>
                    <div style="display:flex; gap:5px;">
                        <div style="flex:1;">
                            <div class="perf-result-title">Vy (IAS)</div>
                            <div class="perf-result-box" style="color:#fff;">${perfResults.vy} KT</div>
                        </div>
                        <div style="flex:1;">
                            <div class="perf-result-title">V/S ∆TQ</div>
                            <div class="perf-result-box" style="color:#fff;">${perfResults.vsTq}%</div>
                        </div>
                    </div>
                    <div style="display:flex; gap:5px;">
                        <div style="flex:1;">
                            <div class="perf-result-title">MTA(30)</div>
                            <div class="perf-result-box" style="color:var(--text-cyan); font-size:10.5px;">${perfResults.mta30}%</div>
                        </div>
                        <div style="flex:1;">
                            <div class="perf-result-title">MTA(10)</div>
                            <div class="perf-result-box" style="color:yellow; font-size:10.5px;">${perfResults.mta10}%</div>
                        </div>
                        <div style="flex:1;">
                            <div class="perf-result-title">MTA(2.5)</div>
                            <div class="perf-result-box" style="color:#f44336; font-size:10.5px;">${perfResults.mta25}%</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    function renderPerfInputScreen(container, footer, title) {
        let titleText = inputTarget === 'alt' ? 'ALTITUDE' : 
                        (inputTarget === 'temp' ? 'TEMPERATURE' : 
                        (inputTarget === 'vs' ? 'VERTICAL SPEED (FPM)' : 'GROSS WEIGHT'));
        title.innerText = `${titleText} ENTRY`;
        
        let displayVal = !hasStartedTyping ? perfData[inputTarget] : currentInput;
        if (displayVal === "") displayVal = "0";

        container.innerHTML = `<div style="display:flex; flex-direction:column; align-items:center; padding-top:20px;">
            <div class="input-row" style="margin-top:0;">
                <div class="freq-box-main" style="width:150px;">${displayVal}</div>
                <div class="item-btn" style="width:45px; height:45px;" data-act="backspaceInput">⬅<br>Bksp</div>
            </div>
            <div class="numpad-grid" style="margin-top:10px;">
                ${[1,2,3,4,5,6,7,8,9].map(n => `<div class="num-circle" data-act="addInput" data-arg='["${n}"]'>${n}</div>`).join('')}
                <div class="num-circle" data-act="addInput" data-arg='["-"]'>-</div>
                <div class="num-circle" data-act="addInput" data-arg='["0"]'>0</div>
                <div></div>
            </div></div>`;
        
        footer.innerHTML = cduFooter("switchMode('PERF')", `<div class="nav-btn enter-btn-blue" data-act="confirmPerfInput"><span>↩</span>Enter</div>`);
    }

    function renderAudioScreen(container, footer, title) {
        title.innerText = "Audio & Radios";
        
        let audioContent = '';

        if (audioTab === 'COM') {
            audioContent = `
                <div style="display:flex; justify-content:space-between; font-size:7px; color:#888; margin-bottom:5px; padding: 0 60px 0 100px;">
                    <span>Volume</span><span>Control</span>
                </div>
                ${renderAudioRow('COM1', 'com1')} 
                ${renderAudioRow('COM2', 'com2')} 
                ${renderAudioRow('U/VHF', 'uvhf')}
                ${renderPttRow()}
                <div class="volume-row">
                    <div class="item-btn">▶<br>Playback</div>
                    <div class="wedge-slider" style="grid-column: span 2;" data-act="handleVol" data-on="pointerdown" data-arg='["pb","$event","$el"]'>
                        <span class="wedge-text">${volumes.pb}%</span>
                        <div class="wedge-fill" style="width:${volumes.pb}%"></div>
                    </div>
                    <div style="display:flex; gap:3px;">
                        <button class="item-btn" style="width:30px; height:35px;">|◀</button>
                        <button class="item-btn" style="width:30px; height:35px;">▶|</button>
                    </div>
                </div>
            `;
        } 
        else if (audioTab === 'NAV') {
            audioContent = `
                <div style="display:flex; justify-content:space-between; font-size:7px; color:#ccc; margin-bottom:4px; padding: 0 70px 0 80px;">
                    <span>Volume</span><span>Control</span>
                </div>
                <div style="display: grid; grid-template-columns: 60px 1fr 80px; align-items: center; margin-bottom: 7px; gap: 6px;">
                    <div class="item-btn ${monStates.speaker?'on':''}" data-act="toggleMon" data-arg='["speaker"]'>Speaker<div class="status-line"></div></div>
                    <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["speaker","$event","$el"]'>
                        <span class="wedge-text">${volumes.speaker}%</span>
                        <div class="wedge-fill" style="width:${volumes.speaker}%"></div>
                    </div>
                    <div></div>
                </div>
                <div style="display: grid; grid-template-columns: 60px 1fr 80px; align-items: center; margin-bottom: 7px; gap: 6px;">
                    <div class="item-btn">▶<br>Playback</div>
                    <div class="wedge-slider" data-act="handleVol" data-on="pointerdown" data-arg='["pb","$event","$el"]'>
                        <span class="wedge-text">${volumes.pb}%</span>
                        <div class="wedge-fill" style="width:${volumes.pb}%"></div>
                    </div>
                    <div style="display:flex; gap:4px;">
                        <button class="item-btn" style="flex:1; height:35px; font-size:9px;">|◀◀</button>
                        <button class="item-btn" style="flex:1; height:35px; font-size:9px;">▶▶|</button>
                    </div>
                </div>
                ${renderNavRow('NAV1', 'nav1')}
                ${renderNavRow('NAV2', 'nav2')}
            `;
        }
        else if (audioTab === 'Mission') {
            audioContent = `
                <div style="margin-bottom: 6px;">
                    <div style="display:flex; justify-content:space-between; font-size:7px; color:#ccc; margin-bottom:4px; padding: 0 45px 0 130px;">
                        <span>Volume</span><span>Control</span>
                    </div>
                    ${renderMissionRow('VHF-FM', 'vhffm')}
                </div>
                <div style="margin-bottom: 6px;">
                    ${renderMissionRow('HF', 'hf')}
                </div>
                <div class="volume-row">
                    <div class="item-btn ${monStates.selcal?'on':''}" data-act="toggleMon" data-arg='["selcal"]'>SELCAL<div class="status-line"></div></div>
                    <div></div>
                    <div></div>
                    <div class="freq-display-box" style="align-items:center; justify-content:center;" data-act="switchMode" data-arg='["SELCAL_INPUT"]'>
                        <div style="color:white; font-size:7px; margin-bottom:2px;">SELCAL ID</div>
                        <div style="color:var(--text-cyan); font-size:11px; font-weight:bold;">${selcalCode}</div>
                    </div>
                </div>
            `;
        } 
        else if (audioTab === 'Other') {
            audioContent = `
                <div style="display:flex; justify-content:space-between; font-size:7px; color:#ccc; margin-bottom:4px; padding: 0 50px 0 130px;">
                    <span>Volume</span><span>Control</span>
                </div>
                <div style="display: flex; gap: 8px; margin-bottom: 8px; padding-left: 5px;">
                    <div class="item-btn" style="width: 65px; height: 35px;" data-act="toggleClicks">
                        <span style="font-size: 9px; color: white;">Clicks</span>
                        <span style="font-size: 10px; color: var(--text-cyan); font-weight: bold; margin-top: 2px;">${clicksState}</span>
                    </div>
                    <div class="wedge-slider" style="width: 140px; height: 30px; align-self: center;" data-act="handleVol" data-on="pointerdown" data-arg='["clicks","$event","$el"]'>
                        <span class="wedge-text">${volumes.clicks}%</span>
                        <div class="wedge-fill" style="width:${volumes.clicks}%"></div>
                    </div>
                </div>
                <div style="display: flex; gap: 8px; padding-left: 5px;">
                    <div class="item-btn ${micSelected === 'PA' ? 'on' : ''}" style="width: 65px; height: 35px;" data-act="setMic" data-arg='["PA"]'>
                        <span style="font-size: 9px;">PA</span>
                        <div class="status-line"></div>
                    </div>
                    <div class="item-btn cdu-ptt" id="cdu-ptt" data-ptt-kuh="1" title="누르고 있는 동안 고른 MIC(${micSelected || 'OFF'})로 송신 — 조이스틱 PTT · 키 배정도 같다" style="flex: 1; height: 35px; touch-action: none;">
                        <span style="font-size: 10px; font-weight: bold;">🎙 PTT · ${micSelected || 'OFF'}</span>
                        <div class="status-line"></div>
                    </div>
                </div>
            `;
        }

        container.innerHTML = `
            <div class="sub-header">
                <div class="user-3d-btn" style="width:57px;">User<br><span style="color:var(--text-cyan)">Pilot</span></div>
                <div class="tab-container">
                    <div class="tab ${audioTab==='COM'?'active':''}" data-act="switchAudioTab" data-arg='["COM"]'>COM</div>
                    <div class="tab ${audioTab==='NAV'?'active':''}" data-act="switchAudioTab" data-arg='["NAV"]'>NAV</div>
                    <div class="tab ${audioTab==='Mission'?'active':''}" data-act="switchAudioTab" data-arg='["Mission"]'>Mission</div>
                    <div class="tab ${audioTab==='Other'?'active':''}" data-act="switchAudioTab" data-arg='["Other"]'>Other</div>
                </div>
            </div>
            <div class="panel-border">
                ${audioContent}
            </div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    function renderIntercomScreen(container, footer, title) {
        title.innerText = "Intercom";
        container.innerHTML = `
            <div class="sub-header" style="justify-content: space-between; padding-bottom:5px;">
                <div class="user-3d-btn" style="width:60px;">User<br><span style="color:var(--text-cyan)">CoPilot</span></div>
                <div class="wedge-slider" style="flex:1; margin:0 8px;" data-act="handleVol" data-on="pointerdown" data-arg='["intercom","$event","$el"]'>
                    <span class="wedge-text">${volumes.intercom}%</span>
                    <div class="wedge-fill" style="width:${volumes.intercom}%"></div>
                </div>
                <div class="item-btn ${icStates.Isolate?'on':''}" style="width:45px; height:37px;" data-act="toggleIsolate">Isolate<div class="status-line"></div></div>
                <div class="item-btn" style="width:40px; height:37px;" data-act="switchMode" data-arg='["VOX_MODE"]'>VOX<br><span style="color:var(--text-cyan)">${voxState.toUpperCase()}</span></div>
            </div>
            <div class="panel-border" style="padding-top:12px;">
                <div class="intercom-grid">
                    <div class="item-btn ${icStates.CoPilot?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["CoPilot"]'>👨‍✈️<br>CoPilot<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Pilot?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["Pilot"]'>Pilot<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Crew1?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["Crew1"]'>Crew 1<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Pass?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["Pass"]'>Pass<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Crew2?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["Crew2"]'>Crew 2<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.wICS?'on':''}" style="height:60px;" data-act="toggleIC" data-arg='["wICS"]'>wICS<div class="status-line"></div></div>
                </div>
                <div class="loop-row">
                    <div class="item-btn ${icStates.Loop1?'on':''}" style="flex:1; height:45px;" data-act="toggleIC" data-arg='["Loop1"]'>Loop 1<br>Mission Crew<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Loop2?'on':''}" style="flex:1; height:45px;" data-act="toggleIC" data-arg='["Loop2"]'>Loop 2<br>All Pass<div class="status-line"></div></div>
                    <div class="item-btn ${icStates.Loop5?'on':''}" style="flex:1; height:45px;" data-act="toggleIC" data-arg='["Loop5"]'>Loop 5<br>All<div class="status-line"></div></div>
                </div>
            </div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    function renderSelcalInputScreen(container, footer, title) {
        title.innerText = "COM SELCAL";
        
        let displayVal = !hasStartedTyping ? selcalCode : selcalInput.padEnd(4, '_');

        container.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; padding-top:10px; height:100%;">
                <div style="text-align:center; color:white; font-size:10px; font-weight:bold; margin-bottom:5px;">SELCAL ID</div>
                <div class="input-row" style="margin-top:0; margin-bottom: 15px;">
                    <div class="freq-box-main" style="width:140px; letter-spacing: 8px; font-size: 24px;">${displayVal}</div>
                </div>
                <div class="selcal-grid">
                    ${['A','B','C','D','E', 'F','G','H','J','K', 'L','M','P','Q','R'].map(c => 
                        `<div class="num-circle" style="width:45px; height:45px; font-size:16px;" data-act="addSelcalInput" data-arg='["${c}"]'>${c}</div>`
                    ).join('')}
                    <div class="item-btn" style="width:45px; height:45px;">🔍<br>Find</div>
                    <div style="visibility:hidden"></div>
                    <div class="num-circle" style="width:45px; height:45px; font-size:16px;" data-act="addSelcalInput" data-arg='["S"]'>S</div>
                    <div style="visibility:hidden"></div>
                    <div class="item-btn" style="width:45px; height:45px;" data-act="backspaceSelcal">⬅<br>Bksp</div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter(() => { switchMode('AUDIO'); switchAudioTab('Mission'); }, `<div class="nav-btn enter-btn-blue" data-act="confirmSelcal"><span>↩</span>Enter</div>`);
    }

    function renderVoxModeScreen(container, footer, title) {
        title.innerText = "Intercom";

        let isManual = (voxState === 'Manual');
        let sliderOpacity = isManual ? '1' : '0.3';
        let pointerEvents = isManual ? 'auto' : 'none';

        container.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; padding-top:20px; height:100%; width:100%;">
                <div style="color:white; font-size:12px; font-weight:bold; margin-bottom:15px; border-bottom:1px solid #555; width:90%; text-align:center; padding-bottom:5px;">ICS VOX MODE</div>
                
                <div style="display:flex; gap:10px; width:90%; justify-content:center; margin-bottom:25px;">
                    ${['Off', 'Manual', 'Auto'].map(m => 
                        `<div class="item-btn ${voxState === m ? 'on' : ''}" style="flex:1; height:45px; font-size:12px; font-weight:bold;" data-act="setVoxMode" data-arg='["${m}"]'>
                            ${m.toUpperCase()}<div class="status-line"></div>
                        </div>`
                    ).join('')}
                </div>

                <div style="width:90%; opacity:${sliderOpacity}; pointer-events:${pointerEvents}; transition: opacity 0.3s ease;">
                    <div style="font-size:9px; color:#ccc; margin-bottom:5px; text-align:left;">VOX SENSITIVITY (MANUAL)</div>
                    <div class="wedge-slider" style="height:35px; border:1px solid #555; border-radius:4px; margin-bottom:10px;" data-act="handleVol" data-on="pointerdown" data-arg='["vox","$event","$el"]'>
                        <span class="wedge-text" style="font-size:12px; top:11px;">${volumes.vox}%</span>
                        <div class="wedge-fill" style="width:${volumes.vox}%"></div>
                    </div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('INTERCOM')");
    }

    function renderHfControlScreen(container, footer, title) {
        title.innerText = "HF";
        container.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:12px; height:100%; padding-top:5px;">
                <div style="border: 1px solid var(--text-cyan); border-radius: 5px; background: #050505; display: flex; flex-direction: column; margin-bottom: 5px; padding: 5px;">
                    <div style="position: relative; height: 45px; display: flex; justify-content: center; align-items: center;">
                        <div style="position: absolute; top: 0; left: 5px; font-size: 9px; color: white;">Active</div>
                        <div style="position: absolute; bottom: 0; left: 20px; font-size: 10px; color: white; font-weight: bold;">${hfState.emission}</div>
                        <div style="font-size: 24px; color: white; font-weight: bold;">${freqs.hf.act}</div>
                    </div>
                    <div style="position: relative; height: 15px; display: flex; justify-content: center; align-items: center;">
                        <div style="width: 100%; height: 1px; background: #555; position: absolute;"></div>
                        <div style="background: #050505; padding: 0 5px; z-index: 1; color: #555; font-size: 10px;">▼</div>
                    </div>
                    <div style="position: relative; height: 50px; display: flex; justify-content: center; align-items: center;">
                        <div style="position: absolute; top: -5px; left: 5px; font-size: 9px; color: white;">Standby</div>
                        <div class="item-btn" style="width: 130px; height: 35px; border: 1px solid var(--text-cyan); background: transparent; color: var(--text-cyan); font-size: 18px; font-weight: bold; cursor: pointer;" data-act="switchMode" data-arg='["COM_INPUT","hf"]'>
                            ${freqs.hf.stb}
                        </div>
                    </div>
                </div>
                <div style="display: flex; gap: 10px; margin-bottom: 2px;">
                    <div class="item-btn" style="flex: 1; height: 45px;" data-act="toggleHfTuning">
                        <div style="font-size: 9px; color: white; margin-bottom: 3px;">Tuning Mode</div>
                        <div style="font-size: 12px; color: var(--text-cyan); font-weight: bold;">${hfState.tuning}</div>
                    </div>
                    <div class="item-btn" style="flex: 1; height: 45px;" data-act="toggleHfEmission">
                        <div style="font-size: 9px; color: white; margin-bottom: 3px;">Emission Mode</div>
                        <div style="font-size: 12px; color: var(--text-cyan); font-weight: bold;">${hfState.emission}</div>
                    </div>
                </div>
                <div style="display: flex; gap: 8px;">
                    <div class="item-btn" style="width: 45px; height: 45px;">
                        <div style="font-size: 16px; margin-bottom: 2px;">🔍</div>
                        <div style="font-size: 8px; color: white;">Find</div>
                    </div>
                    <div class="item-btn" style="flex: 1; height: 45px;" data-act="toggleHfSql">
                        <div style="font-size: 9px; color: white; margin-bottom: 3px;">SQL LVL</div>
                        <div style="font-size: 12px; color: var(--text-cyan); font-weight: bold;">${hfState.sql}</div>
                    </div>
                    <div class="item-btn" style="flex: 1; height: 45px;" data-act="toggleHfPwr">
                        <div style="font-size: 9px; color: white; margin-bottom: 3px;">XMIT PWR</div>
                        <div style="font-size: 12px; color: var(--text-cyan); font-weight: bold;">${hfState.pwr}</div>
                    </div>
                    <div class="item-btn" style="width: 55px; height: 45px;" data-act="swapFreq" data-arg='["hf"]'>
                        <div style="font-size: 12px; color: white; font-weight: bold;">↕ XFER</div>
                    </div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('AUDIO')");
    }

    function renderComInputScreen(container, footer, title) {
        title.innerText = `${inputTarget.toUpperCase()} Standby`;
        
        let displayStr = currentInput;
        if (hasStartedTyping) {
            if (inputTarget === 'hf' && displayStr.length > 2 && !displayStr.includes('.')) {
                displayStr = displayStr.slice(0, 2) + '.' + displayStr.slice(2);
            } 
            else if (inputTarget !== 'hf' && displayStr.length > 3 && !displayStr.includes('.')) {
                displayStr = displayStr.slice(0, 3) + '.' + displayStr.slice(3);
            }
        }
        
        let displayVal = !hasStartedTyping ? freqs[inputTarget].stb : displayStr;
        let activeFreqHtml = '';
        
        if (inputTarget.startsWith('nav')) {
            activeFreqHtml = `
                <div style="text-align:center; color:white; font-size:10px; font-weight:bold; margin-bottom:2px;">${inputTarget.toUpperCase()}</div>
                <div style="text-align:center; color:white; font-size:11px; margin-bottom:10px;">
                    Active Freq: <span style="color:var(--text-green); font-weight:bold;">${freqs[inputTarget].act}</span>
                </div>
            `;
        }

        container.innerHTML = `<div style="display:flex; flex-direction:column; align-items:center; padding-top:10px;">
            ${activeFreqHtml}
            <div class="input-row" style="margin-top:0;">
                <div class="item-btn" style="width:45px; height:45px;">🔍<br>Find</div>
                <div class="freq-box-main">${displayVal}</div>
                <div class="item-btn" style="width:45px; height:45px;" data-act="backspaceInput">⬅<br>Bksp</div>
            </div>
            <div class="numpad-grid">
                ${[1,2,3,4,5,6,7,8,9].map(n => `<div class="num-circle" data-act="addInput" data-arg='["${n}"]'>${n}</div>`).join('')}
                <div></div><div class="num-circle" data-act="addInput" data-arg='["0"]'>0</div>
                <div class="item-btn" style="height:55px; font-size:12px;" data-act="handleInputXfer">↕ XFER</div>
            </div></div>`;
        
        let backMode = inputTarget === 'hf' ? "'HF_CONTROL'" : "'AUDIO'";
        footer.innerHTML = cduFooter(`switchMode(${backMode}, '${inputTarget}')`, `<div class="nav-btn enter-btn-blue" data-act="confirmInput"><span>↩</span>Enter</div>`);
    }

    // ── TCAS(KUH-1CG FLM 3.1 · 3.3 — CDU Home > TCAS) ──
    //   Traffic Settings: XPDR/TCAS MODE(Auto · TA Only · ALT Reporting · On · Standby) · Altitude Display(Relative · Absolute · Altitude Range) ·
    //   ADS-B(Traffic Display · Motion Vector · VECT Duration · Target selection) · 아래 Transponder · System Test
    //   Transponder: XPDR/TCAS MODE · Active XPDR · ADS-B TX · Flight ID · Code
    const TCAS_MODES = [['Auto', 'Auto'], ['TA Only', 'TA Only'], ['Altitude Reporting', 'ALT Reporting'], ['On', 'On'], ['Standby', 'Standby']];
    const _tc = () => (typeof tcasCfg !== 'undefined' ? tcasCfg : { mode: xpdrState.mode, alt: 'Relative', range: 'Normal', adsb: true, motion: false, vect: 60 });
    const _tcBtn = (on, label, act, arg, sub, h = 36) => `<div class="item-btn tcas-btn ${on ? 'on' : ''}" style="height:${h}px;font-size:10px;" ${act ? `data-act="${act}"` : ''} ${arg !== undefined ? `data-arg='${JSON.stringify(arg)}'` : ''}>${label}${sub ? `<span style="color:var(--text-cyan);font-size:9px;">${sub}</span>` : ''}<div class="status-line"></div></div>`;
    function _tcasModeCol() {
        const c = _tc(); xpdrState.mode = c.mode;
        return `<div class="tcas-col"><div class="tcas-hd">XPDR/TCAS MODE</div>` +
            TCAS_MODES.map(([m, l]) => _tcBtn(c.mode === m, l, 'tcasCduMode', [m])).join('') + `</div>`;
    }
    function renderTcasScreen(container, footer, title) {
        title.innerText = "Traffic Settings";
        const c = _tc(), vect = c.vect >= 60 ? (c.vect / 60) + 'MIN' : c.vect + 'SEC';
        const test = typeof tcasTesting === 'function' && tcasTesting(), am = typeof tcasActMode === 'function' ? tcasActMode() : '';
        container.innerHTML = `<div class="tcas-wrap">` +
            _tcasModeCol() +
            `<div class="tcas-col"><div class="tcas-hd">Altitude Display</div>` +
            _tcBtn(c.alt === 'Relative', 'Relative', 'tcasCduSet', ['alt', 'Relative']) +
            _tcBtn(c.alt === 'Absolute', 'Absolute', 'tcasCduSet', ['alt', 'Absolute']) +
            _tcBtn(false, 'Altitude Range', 'tcasCduCycle', ['range'], c.range === 'Normal' ? 'Normal' : c.range, 40) + `</div>` +
            `<div class="tcas-col"><div class="tcas-hd">ADS-B</div>` +
            _tcBtn(c.adsb, 'Traffic Display', 'tcasCduSet', ['adsb', !c.adsb]) +
            _tcBtn(c.motion, 'Motion Vector', 'tcasCduSet', ['motion', !c.motion], c.motion ? 'On' : 'Off', 40) +
            _tcBtn(false, 'VECT Duration', 'tcasCduCycle', ['vect'], vect, 40) +
            `<div class="item-btn tcas-btn dim" style="height:36px;font-size:10px;opacity:.45;">Target<br>selection<div class="status-line"></div></div></div>` +
            `</div>` +
            `<div class="tcas-foot"><div class="item-btn" style="height:34px;font-size:10px;" data-act="switchMode" data-arg='["TCAS_XPDR"]'>Transponder<span style="color:var(--text-cyan);font-size:9px;">${xpdrState.active} · ${xpdrState.code}</span></div>` +
            `<div class="item-btn ${test ? 'on' : ''}" style="height:34px;font-size:10px;" data-act="tcasCduTest">System Test<span style="color:var(--text-cyan);font-size:9px;">${test ? 'TESTING…' : 'TCAS : ' + (am === 'STBY' ? 'STBY' : am === 'TA' ? 'TA ONLY' : 'TA/RA')}</span><div class="status-line"></div></div></div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }
    function renderTcasXpdrScreen(container, footer, title) {
        title.innerText = "Transponder";
        container.innerHTML = `<div class="tcas-wrap">` + _tcasModeCol() +
            `<div class="tcas-col" style="justify-content:flex-start;padding-top:22px;gap:12px;">` +
            _tcBtn(false, 'Active', 'tcasCduXpdr', [], xpdrState.active.replace('XPDR', 'XPDR '), 44) +
            _tcBtn(xpdrState.adsb, 'ADS-B TX', 'toggleAdsb', undefined, '', 44) +
            _tcBtn(fidEdit, 'Flight ID', 'fidEditToggle', undefined, _fidHtml(), 44) +
            _tcBtn(false, 'Code', 'switchMode', ['XPDR_CODE'], xpdrState.code, 44) + `</div></div>`;
        footer.innerHTML = cduFooter("switchMode('TCAS')");
    }
    // Flight ID — 청록 Datafield: 누르면 오른쪽 노브로 고친다(큰 노브 커서 · 작은 노브 글자 K~Z → 0~9 → A~J · 누름 Enter)
    let fidEdit = false, fidBuf = '', fidCur = 0;
    const FID_LEN = 8, FID_CH = [' ', ...'KLMNOPQRSTUVWXYZ', ...'0123456789', ...'ABCDEFGHIJ'];
    function _fidHtml() {
        if (!fidEdit) return xpdrState.flightId;
        return [...fidBuf].map((c, i) => i === fidCur ? `<span class="knob-cur" style="background:#2fe0e0;color:#000;text-decoration:underline">${c === ' ' ? '_' : c}</span>` : (c === ' ' ? '&nbsp;' : c)).join('');
    }
    function fidEditToggle() {
        fidEdit = !fidEdit;
        if (fidEdit) { fidBuf = (xpdrState.flightId + ' '.repeat(FID_LEN)).slice(0, FID_LEN); fidCur = 0; }
        renderContent();
    }
    function tcasCduMode(m) { setXpdrMode(m); }
    function tcasCduSet(k, v) { try { tcasSet(k, v); } catch (e) { _swallow(e); } renderContent(); }
    function tcasCduCycle(k) { try { tcasCycle(k); } catch (e) { _swallow(e); } renderContent(); }
    function tcasCduXpdr() { xpdrState.active = xpdrState.active === 'XPDR1' ? 'XPDR2' : 'XPDR1'; renderContent(); }
    function tcasCduTest() { try { if (typeof tcasTestStart === 'function') tcasTestStart(); } catch (e) { _swallow(e); } renderContent(); setTimeout(() => { if (currentMode === 'TCAS') renderContent(); }, 8100); }
    function renderXpdrModeScreen(container, footer, title) {
        title.innerText = "Transponder";
        container.innerHTML = `
            <div style="display:flex; height:100%; padding-top:5px;">
                <div style="flex:1; display:flex; flex-direction:column; gap:6px; border-right:1px solid #333; padding-right:10px;">
                    <div style="color:white; font-size:10px; padding-bottom:3px; border-bottom:1px solid #555;">XPDR/TCAS Mode</div>
                    ${['Auto', 'TA Only', 'Altitude Reporting', 'On', 'Standby'].map(m => 
                        `<div class="item-btn ${xpdrState.mode === m ? 'on' : ''}" style="height:35px; font-size:9px;" data-act="setXpdrMode" data-arg='["${m}"]'>
                            ${m.replace(' ', '<br>')}<div class="status-line"></div>
                        </div>`
                    ).join('')}
                </div>
                <div style="flex:1; display:flex; flex-direction:column; gap:15px; padding-left:10px; justify-content:flex-start; padding-top:20px;">
                    <div class="item-btn" style="height:45px; font-size:10px;">Active<br><span style="color:var(--text-cyan); font-size:11px;">${xpdrState.active}</span></div>
                    <div class="item-btn ${xpdrState.adsb ? 'on' : ''}" style="height:45px; font-size:10px;" data-act="toggleAdsb">ADS-B TX<div class="status-line"></div></div>
                    <div class="item-btn" style="height:45px; font-size:10px;">Flight ID<br><span style="color:var(--text-cyan); font-size:11px;">${xpdrState.flightId}</span></div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    function renderXpdrCodeScreen(container, footer, title) {
        title.innerText = "Transponder 2";
        let displayVal = !hasStartedTyping ? xpdrState.code : xpdrInput;
        container.innerHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; padding-top:10px; height:100%;">
                <div style="display:flex; gap:10px; margin-bottom:20px; align-items:center; width:100%; justify-content:center;">
                    <div id="xpdr-code-box" style="background:#0a0a0a; border:1px solid #444; width:120px; height:35px; display:flex; align-items:center; justify-content:center; color:var(--text-cyan); font-size:20px; font-weight:bold; border-radius:4px;">${displayVal}</div>
                    <div class="item-btn" style="width:45px; height:35px;" data-act="backspaceXpdr">←<br>BKSP</div>
                </div>
                <div class="xpdr-numpad-grid">
                    ${[0,1,2,3,4,5,6,7].map(n => `<div class="num-circle" style="width:45px; height:45px;" data-act="addXpdrInput" data-arg='["${n}"]'>${n}</div>`).join('')}
                </div>
                <div style="display:flex; gap:10px; width:100%; justify-content:center; margin-top:10px;">
                    <div class="item-btn" style="flex:1; height:35px; font-size:10px;" data-act="flashIdent">IDENT</div>
                    <div class="item-btn" style="flex:1; height:35px; font-size:10px;" data-act="setXpdrPreset" data-arg='["1200"]'>VFR</div>
                    <div class="item-btn" style="flex:1; height:35px; font-size:10px;" data-act="setXpdrPreset" data-arg='["7700"]'>EMER</div>
                </div>
            </div>
        `;
        footer.innerHTML = cduFooter("switchMode('XPDR_MODE')", `<div class="nav-btn enter-btn-blue" data-act="confirmXpdr"><span>↩</span>Enter</div>`);
    }

    function renderSettingsScreen(container, footer, title) {
      title.innerText = 'Settings';
      const back = `<div data-act="switchMode" data-arg='["HOME"]' style="display:inline-flex;align-items:center;gap:4px;` +
        `padding:5px 10px;margin-bottom:8px;border:1px solid #2a4a5a;border-radius:4px;background:#0a1620;color:#00cfff;` +
        `font-size:10px;font-weight:bold;cursor:pointer;">🏠 홈</div>`;
      const TOG = _setRowTog, ACT = _setRowAct;
      // 단위 선택(2지선다) 행
      const UNI = (kind, label, opts, cur) =>
        `<div style="display:flex;align-items:center;justify-content:space-between;` +
          `padding:8px 10px;margin-bottom:5px;border:1px solid #1e2630;border-radius:5px;background:#0a1116;">` +
          `<div style="color:#cdd6df;font-size:12px;font-weight:bold;">${label}</div>` +
          `<div style="display:flex;gap:4px;">` +
          opts.map(o => `<div data-act="setUnit" data-arg='["${kind}","${o.v}');switchMode('SETTINGS"]' ` +
            `style="cursor:pointer;padding:4px 12px;border-radius:4px;font-size:11px;font-weight:bold;` +
            `border:1px solid ${cur===o.v?'#00e5ff':'#3a4653'};background:${cur===o.v?'#00303c':'#161c23'};` +
            `color:${cur===o.v?'#00e5ff':'#8a97a5'};">${o.t}</div>`).join('') +
          `</div></div>`;
      container.innerHTML = back +
        `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 5px;">단위 (정보 표시)</div>` +
        UNI('alt',  '고도', [{v:'ft',t:'ft'},   {v:'m',t:'m'}],      unitAlt) +
        UNI('dist', '거리', [{v:'NM',t:'NM'},   {v:'km',t:'km'}],    unitDist) +
        UNI('spd',  '속도', [{v:'kt',t:'kt'},   {v:'kmh',t:'km/h'}], unitSpd) +
        UNI('temp', '온도', [{v:'C',t:'°C'},    {v:'F',t:'°F'}],     unitTemp) +
        `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;margin-bottom:5px;border:1px solid #1e2630;border-radius:5px;background:#0a1116;">` +
          `<div style="color:#cdd6df;font-size:12px;font-weight:bold;">자리(CDU · MFD)</div><div style="display:flex;gap:4px;">` +
          [['PLT', '기장 CDU2 · MFD2/4'], ['CPLT', '부기장 CDU1 · MFD1/3']].map(([v, t]) => { const on = typeof mfdSys !== 'undefined' && mfdSys.seat === v; return `<div data-act="mfdSeatSet" data-arg='["${v}"]' style="cursor:pointer;padding:4px 8px;border-radius:4px;font-size:10px;font-weight:bold;` +
            `border:1px solid ${on ? '#00e5ff' : '#3a4653'};background:${on ? '#00303c' : '#161c23'};color:${on ? '#00e5ff' : '#8a97a5'};">${t}</div>`; }).join('') + `</div></div>` +
        `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;margin-bottom:5px;border:1px solid #1e2630;border-radius:5px;background:#0a1116;">` +
          `<div style="color:#cdd6df;font-size:12px;font-weight:bold;">COM Channel Spacing</div><div style="display:flex;gap:4px;">` +
          [['25', '25 kHz'], ['8.33', '8.33 kHz']].map(([v, t]) => `<div data-act="setComSpacing" data-arg='["${v}"]' style="cursor:pointer;padding:4px 10px;border-radius:4px;font-size:11px;font-weight:bold;` +
            `border:1px solid ${comSpacing === v ? '#00e5ff' : '#3a4653'};background:${comSpacing === v ? '#00303c' : '#161c23'};color:${comSpacing === v ? '#00e5ff' : '#8a97a5'};">${t}</div>`).join('') + `</div></div>` +
        `<div style="color:#4a5563;font-size:9px;margin:-1px 0 8px 2px;line-height:1.4;">` +
          `PFD 계기(속도·고도·CRHT·VSI·BRG)와 지도·T-CUT·VNAV·INFO·경보에 모두 적용됩니다.<br>` +
          `고도를 m로 두면 수직속도(VSI)는 m/s로 표시됩니다.</div>` +
        `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:2px 0 5px;">표시 / 경보</div>` +
        TOG('night', '야간 모드', '지도·화면 저휘도 + 붉은 딤', nightMode) +
        TOG('rings', '레인지 링', `항공기 중심 ${ringRadii.join('/')} NM 거리·방위 링`, rangeRingsOn) +
        TOG('metar', '자동 METAR', '근처 공항 METAR로 OAT 자동 반영', autoMetarOn) +
        TOG('aspc', '공역 경보', inhibAspc ? 'INHIBIT(억제됨)' : '접근/진입 경보 사용', !inhibAspc) +
        TOG('taws', 'HTAWS 지형경보', inhibTaws ? 'INHIBIT(억제됨)' : '전방 지형 경보 사용', !inhibTaws) +
        ACT(act('switchMode', 'CONTROLS'), '조종 장치', '조이스틱 · 게임패드 · 버튼 배정 · 키보드 단축키 — CDU 홈의 조종장치') +
        `<div style="color:#556;font-size:9px;letter-spacing:1px;margin:10px 0 5px;">앱 / 오프라인</div>` +
        ACT(act('pwaInstall'), '홈 화면에 추가', 'PWA 설치(앱처럼 실행)') +
        ACT(act('prefetchTiles'), '주변 지도 캐시', '현재 화면 주변 타일 미리 저장') +
        ACT(act('showHelpOverlay'), '사용 안내 다시 보기', '시작 안내 오버레이 표시');
      footer.innerHTML = cduFooter("switchMode('HOME')");
    }

    // --- Main Content Renderer Route ---
    function renderContent() {
        window._cduRenderContent = renderContent; // 전역 노출 (Charts 기능에서 참조)
        const container = document.getElementById('mainContentArea');
        const footer = document.getElementById('footerNav');
        const title = document.getElementById('modeTitle');
        container.innerHTML = '';

        switch(currentMode) {
            case 'HOME': renderHomeScreen(container, footer, title); break;
            case 'WEATHER': renderWeatherScreen(container, footer, title); break;
            case 'ACSYS': renderAcSysScreen(container, footer, title); break;
            case 'WPTINFO': renderWptInfoScreen(container, footer, title); break;
            case 'NAVLIST': renderNavList(container, footer, title); break;
            case 'ACSYS_PAGE': renderAcSysPage(container, footer, title); break;
            case 'PERF': renderPerfScreen(container, footer, title); break;
            case 'PERF_INPUT': renderPerfInputScreen(container, footer, title); break;
            case 'AUDIO': renderAudioScreen(container, footer, title); break;
            case 'INTERCOM': renderIntercomScreen(container, footer, title); break;
            case 'SELCAL_INPUT': renderSelcalInputScreen(container, footer, title); break;
            case 'VOX_MODE': renderVoxModeScreen(container, footer, title); break;
            case 'HF_CONTROL': renderHfControlScreen(container, footer, title); break;
            case 'COM_INPUT': renderComInputScreen(container, footer, title); break;
            case 'NAV_SEL': renderNavSelectScreen(container, footer, title); break;
            case 'AIRFIELD': renderAirfieldScreen(container, footer, title); break;
            case 'CCTV': renderCctvScreen(container, footer, title); break;
            case 'AIRFIELD_DETAIL': renderAirfieldDetailScreen(container, footer, title); break;
            case 'XPDR_MODE': renderXpdrModeScreen(container, footer, title); break;
            case 'XPDR_CODE': renderXpdrCodeScreen(container, footer, title); break;
            case 'UTIL': renderUtilScreen(container, footer, title); break;
            case 'CHECKLIST': renderChecklistScreen(container, footer, title); break;
            case 'CAS_LIST': renderCasListScreen(container, footer, title); break;
            case 'TCAS': renderTcasScreen(container, footer, title); break;
            case 'TCAS_XPDR': renderTcasXpdrScreen(container, footer, title); break;
            case 'SETTINGS': renderSettingsScreen(container, footer, title); break;
            case 'CONTROLS': renderControlsScreen(container, footer, title); break;
            case 'JOYSTICK': renderJoystickScreen(container, footer, title); break;
            case 'TRACKPOINT': renderTrackPointScreen(container, footer, title); break;
            case 'CHARTS': renderChartsScreen(container, footer, title); break;
        }

        updateHeaderUI();
        _knobCursorMark();
        try { if (typeof cduKnobSync === 'function') cduKnobSync(); } catch (e) { _swallow(e); }
    }

    // ── CDU 아래 노브(KUH-1CG FLM 7.15 · SDS 31-42) — 가운데 · 오른쪽 노브가 다루는 무전 · 데이터 입력 ──
    //   가운데: 고른 무전기(MIC) 볼륨 · 누르면 COM 스켈치 / Audio & Radios NAV 탭이면 NAV ID(모르스) 듣기
    //   오른쪽 큰·작은 노브: COM 대기 주파수 1 MHz · 25 kHz, 작은 노브 누름 COM1 ⇄ COM2 · 1.5 초 길게 누름 대기 ⇄ 활성
    //     NAV 탭 — NAV1 · NAV2 활성 주파수(이 앱의 NAV 에는 대기가 없다) 1 MHz · 50 kHz, 누름 NAV1 ⇄ NAV2
    //     데이터 입력 화면(COM 대기 입력 · PERF 입력 · XPDR 코드) — 큰 노브 커서 · 작은 노브 숫자 · 누름 Enter
    let knobTune = 'com1', knobNav = 'nav1', knobCur = -1;
    // COM 채널 간격 — 25 kHz(118.000~136.975 · 760채널 · XXX.XX 로 시현 — .025 → .02) · 8.33 kHz(118.000~136.990 · 2,280채널 · XXX.XXX)
    //   (FLM 7.15 — Utilities > Setup > Avionics Settings > System > COM Channel Spacing · CDU Setting 에 둔다)
    let comSpacing = '25';
    try { if (localStorage.getItem('comSpacing') === '8.33') comSpacing = '8.33'; } catch (e) { _swallow(e); }
    function setComSpacing(v) { comSpacing = v === '8.33' ? '8.33' : '25'; lsSet('comSpacing', comSpacing); renderContent(); }
    const fmtCom = f => comSpacing === '25' ? String(f).replace(/^(\d+\.\d\d)\d$/, '$1') : String(f);
    // 8.33 kHz 채널 이름 — 25 kHz 칸마다 .005 · .010 · .015(+25 · 50 · 75) → 1 MHz 에 120 · 136.990 까지
    const COM833 = []; for (let h = 0; h < 1000; h += 25) [5, 10, 15].forEach(o => COM833.push(h + o));
    window.cduComFmt = fmtCom;
    const knobSq = { com1: true, com2: true, uvhf: true }, knobNavId = { nav1: false, nav2: false };
    const _knobMicVol = () => ({ 'COM1': 'com1', 'COM2': 'com2', 'U/VHF': 'uvhf', 'VHF-FM': 'vhffm', 'HF': 'hf' })[micSelected] || 'com1';
    const _knobNavCtx = () => currentMode === 'AUDIO' && audioTab === 'NAV';
    const _knobEntry = () => ['COM_INPUT', 'PERF_INPUT', 'XPDR_CODE'].includes(currentMode) && !(currentMode === 'COM_INPUT' && inputTarget === 'hf');
    // 데이터 입력 칸의 지금 글자(점 없이 숫자만)
    function _knobBuf() {
        if (currentMode === 'XPDR_CODE') return hasStartedTyping ? xpdrInput : xpdrState.code;
        if (currentMode === 'PERF_INPUT') return hasStartedTyping ? currentInput : String(perfData[inputTarget] ?? '0');
        return hasStartedTyping ? currentInput : String((freqs[inputTarget] || {}).stb || '').replace('.', '');
    }
    function _knobBufSet(v) {
        hasStartedTyping = true;
        if (currentMode === 'XPDR_CODE') xpdrInput = v; else currentInput = v;
    }
    const _knobMax = () => currentMode === 'XPDR_CODE' ? 4 : currentMode === 'PERF_INPUT' ? 6 : 6;
    // 커서 자리를 입력 칸에 밑줄 · 청록 바탕으로(COM 은 MHz 뒤 점을 건너 센다)
    function _knobCursorMark() {
        if (!_knobEntry() || knobCur < 0) return;
        const el = currentMode === 'XPDR_CODE' ? document.getElementById('xpdr-code-box') : document.querySelector('#mainContentArea .freq-box-main');
        if (!el) return;
        const buf = _knobBuf(), dot = currentMode === 'COM_INPUT' && buf.length > 3;
        const shown = dot ? buf.slice(0, 3) + '.' + buf.slice(3) : buf;
        const di = dot && knobCur >= 3 ? knobCur + 1 : knobCur;
        const ch = i => (i === di ? `<span class="knob-cur" style="background:#2fe0e0;color:#000;text-decoration:underline">${shown[i] || '_'}</span>` : shown[i]);
        el.innerHTML = [...Array(Math.max(shown.length, di + 1)).keys()].map(ch).join('');
    }
    function _knobComStep(id, big, d) {
        let [mhz, khz] = String(freqs[id].stb).split('.');
        mhz = +mhz; khz = Math.round(+('0.' + (khz || '0')) * 1000);
        if (big) mhz = 118 + ((mhz - 118 + d) % 19 + 19) % 19;          // 118 ~ 136 MHz
        else if (comSpacing === '8.33') {                              // 8.33 kHz 채널 — 가장 가까운 채널에서 한 칸
            const n = COM833.length, at = COM833.indexOf(khz);
            let i;
            if (at >= 0) i = at + d;                                    // 채널 위면 한 칸
            else if (d > 0) { i = COM833.findIndex(c => c > khz); if (i < 0) i = n; }   // 채널 사이면 그쪽 첫 채널
            else { i = -1; COM833.forEach((c, j) => { if (c < khz) i = j; }); }
            khz = COM833[(i % n + n) % n];
        }
        else khz = ((Math.round(khz / 25) * 25 + 25 * d) % 1000 + 1000) % 1000;              // 25 kHz
        freqs[id].stb = mhz + '.' + String(khz).padStart(3, '0');
        updateHeaderUI();
        const el = document.getElementById(`h-${id}-stb`);
        if (el) { el.classList.add('knob-tuned'); clearTimeout(el._kt); el._kt = setTimeout(() => el.classList.remove('knob-tuned'), 3000); }
    }
    function _knobNavStep(id, big, d) {
        let [mhz, khz] = String(freqs[id].act).split('.');
        mhz = +mhz; khz = Math.round(+('0.' + (khz || '0')) * 1000);
        if (big) mhz = 108 + ((mhz - 108 + d) % 10 + 10) % 10;          // 108 ~ 117 MHz
        else khz = ((khz + 50 * d) % 1000 + 1000) % 1000;              // 50 kHz
        const v = mhz + '.' + String(Math.round(khz / 10)).padStart(2, '0');
        freqs[id].act = v;
        const match = _resolveVor(v, null);
        freqs[id].id = match ? match.id : '';
        try { setNavRadio(id === 'nav1' ? 'NAV1' : 'NAV2', v, match ? match.id : null); } catch (e) { _swallow(e); }
        renderContent();
    }
    window.cduKnobRadio = {
        // 가운데 노브
        vol(d) {
            const id = _knobNavCtx() ? knobNav : _knobMicVol();
            volumes[id] = clamp((volumes[id] ?? 100) + 5 * d, 0, 100);
            if (id === 'uvhf') { try { if (typeof c5SetVolPct === 'function') c5SetVolPct(volumes[id]); } catch (e) { _swallow(e); } }
            if (currentMode === 'AUDIO') renderContent();
            return volumes[id];
        },
        midPush() {
            if (_knobNavCtx()) { knobNavId[knobNav] = !knobNavId[knobNav]; renderContent(); return; }
            const id = _knobMicVol();
            knobSq[id] = !(knobSq[id] ?? true);
            try { uiToast(`${id.toUpperCase()} 스켈치 ${knobSq[id] ? 'ON' : 'OFF'}`, '', 1400); } catch (e) { _swallow(e); }
        },
        // 오른쪽 노브 — big: 큰 노브, d: ±1
        tune(big, d) {
            if (currentMode === 'TCAS_XPDR' && fidEdit) {
                if (big) fidCur = clamp(fidCur + d, 0, FID_LEN - 1);
                else { const a = fidBuf.split(''), i = FID_CH.indexOf(a[fidCur]); a[fidCur] = FID_CH[((i < 0 ? 0 : i) + d + FID_CH.length) % FID_CH.length]; fidBuf = a.join(''); }
                renderContent(); return;
            }
            if (_knobEntry()) {
                const buf = _knobBuf(); if (knobCur < 0) knobCur = Math.max(0, buf.length - 1);
                if (big) { knobCur = Math.max(0, Math.min(Math.min(buf.length, _knobMax() - 1), knobCur + d)); if (!hasStartedTyping) _knobBufSet(buf); renderContent(); return; }
                const top = currentMode === 'XPDR_CODE' ? 8 : 10;
                const a = buf.split(''); while (a.length <= knobCur) a.push('0');
                const n = /\d/.test(a[knobCur]) ? +a[knobCur] : 0;
                a[knobCur] = String(((n + d) % top + top) % top);
                _knobBufSet(a.join('')); renderContent(); return;
            }
            if (_knobNavCtx()) { if (typeof navStbyStep === 'function') { navStbyStep(knobNav.toUpperCase(), big, d); renderContent(); return; } return _knobNavStep(knobNav, big, d); }
            _knobComStep(knobTune, big, d);
        },
        push() {
            if (currentMode === 'TCAS_XPDR' && fidEdit) { xpdrState.flightId = fidBuf.replace(/\s+$/, '') || xpdrState.flightId; fidEdit = false; renderContent(); return; }
            if (_knobEntry()) {
                knobCur = -1;
                if (currentMode === 'XPDR_CODE') confirmXpdr(); else if (currentMode === 'PERF_INPUT') confirmPerfInput(); else confirmInput();
                return;
            }
            if (_knobNavCtx()) { knobNav = knobNav === 'nav1' ? 'nav2' : 'nav1'; return; }
            knobTune = knobTune === 'com1' ? 'com2' : 'com1';
        },
        hold() {
            if (_knobNavCtx() && typeof navSwap === 'function') { navSwap(knobNav.toUpperCase()); return; }   // NAV 예비 ⇄ 활성
            if (_knobEntry() || _knobNavCtx()) return;
            swapFreq(knobTune);
        },
        // 라벨 바 글자
        labels() {
            const nav = _knobNavCtx(), vid = nav ? knobNav : _knobMicVol();
            const mid = [`${vid.toUpperCase()} Volum`, `<b>${volumes[vid] ?? 100}%</b>`, nav ? `Push:ID ${knobNavId[vid] ? 'ON' : 'OFF'}` : `Push:Squelch ${(knobSq[vid] ?? true) ? 'ON' : 'OFF'}`];
            const right = (_knobEntry() || (currentMode === 'TCAS_XPDR' && fidEdit)) ? ['Data Entry', 'Push:Enter']
                        : nav ? [`${knobNav.toUpperCase()} STBY`, `<b>${typeof navStby !== 'undefined' ? navStby[knobNav.toUpperCase()] : freqs[knobNav].act}</b>`, 'Push:1-2 Hold:↕']
                        : [`${knobTune.toUpperCase()} FREQ`, `<b>${fmtCom(freqs[knobTune].stb)}</b>`, 'Push:1-2 Hold:↕'];
            return { mid, right };
        },
        state: () => ({ fid: xpdrState.flightId, fidBuf, fidEdit, spacing: comSpacing, mode: currentMode, tune: knobTune, nav: knobNav, cur: knobCur, sq: { ...knobSq }, navId: { ...knobNavId }, vol: { ...volumes }, freqs: JSON.parse(JSON.stringify(freqs)), xpdr: xpdrState.code, buf: _knobBuf() }),
    };

    // --- Render Helpers ---
    // 🎙 PTT — 고른 MIC 의 무전기(COM1 · COM2 는 그 주 주파수 · U/VHF 는 C-5000 RT1)로 누르는 동안 송신(32-callout.js kuhPtt)
    function micFreqText() {
        if (micSelected === 'COM1' || micSelected === 'COM2') return freqs[micSelected.toLowerCase()].act;
        if (micSelected === 'U/VHF') { try { const uv = typeof c5UvhfInfo === 'function' ? c5UvhfInfo() : null; return uv && uv.on ? uv.f : 'OFF'; } catch (e) { return ''; } }
        return '';
    }
    function renderPttRow() {
        const f = micFreqText(), on = micSelected && micSelected !== 'OFF';
        return `<div style="display:flex; padding: 4px 5px 6px;">
            <div class="item-btn cdu-ptt" data-ptt-kuh="1" title="누르고 있는 동안 MIC 로 고른 무전기(${micSelected || 'OFF'})의 주파수로 송신 — 사이클릭 PTT · 조이스틱 PTT 도 같다" style="flex:1; height:34px; touch-action:none;">
                <span style="font-size:10px; font-weight:bold;">🎙 PTT · ${on ? micSelected + (f ? ' ' + f : '') : 'MIC OFF'}</span><div class="status-line"></div>
            </div></div>`;
    }
    function renderAudioRow(label, id) {
        let isMicOn = (micSelected === label);
        // U/VHF — 하부 콘솔 C-5000(21-c5000.js) 의 RT1: 채널 · 주파수를 보이고, 음량은 C-5000 VOL 과 같다
        let uv = null;
        if (id === 'uvhf') { try { if (typeof c5UvhfInfo === 'function') { uv = c5UvhfInfo(); volumes.uvhf = uv.vol; } } catch (e) { _swallow(e); } }
        let freqBoxHTML = id === 'uvhf'
            ? (uv ? `<div class="freq-display-box" title="C-5000 — 채널 · 주파수는 하부 콘솔 C-5000 에서 바꾼다">
                <div style="color:white; font-size:10px; font-weight:bold;">${uv.on ? uv.f : '---.---'}</div>
                <div style="color:var(--text-cyan); font-size:8px;">${uv.on ? (uv.ch + (uv.guard ? ' G' : '')) : 'C-5000 OFF'}</div>
               </div>` : `<div></div>`)
            : `<div class="freq-display-box" data-act="switchMode" data-arg='["COM_INPUT","${id}"]'>
                <div style="color:white; font-size:10px; font-weight:bold;">${freqs[id].act}</div>
                <div style="color:var(--text-cyan); font-size:8px;">${freqs[id].stb}</div>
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
        const locRows = locs.map(v => row(v.id, `${v.name} RWY ${v.rwy} LOC`, v.freq, '#f06292')).join('');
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

    // ── 비행장 정보 화면 ──
    let _afldIdx = null;
    let _afldUnlocked = false;   // 군공항 포함 전체 공개 여부(보안)
    // 2자리 표준 코드는 ICAO(RK__)로 표기, 그 외(G515 등)는 원본 유지
    // icao 필드가 있으면 그것을 쓰고, 없으면 2자리 코드에서 'RK'+code로 파생한다.
    // (군 비행장 일부는 파생 규칙이 실제 ICAO와 다를 수 있어 데이터로 덮어쓸 수 있게 둔다)
    function _afldIcao(a) { return a.icao || ((a.code && a.code.length === 2) ? 'RK' + a.code : a.code); }
    let _afldMsg = '';   // 튜닝 결과 안내(상세 화면 상단)
    function openAirfield(i) { _afldIdx = i; _afldMsg = ''; _afldPending = null; switchMode('AIRFIELD_DETAIL'); }
    let _afldPending = null;   // 튜닝 대상 선택 대기: { freq, type:'COM'|'NAV' }
    // 주파수 문자열에서 VHF(COM)·NAV(VOR/LLZ) 주파수를 탭 가능한 링크로 변환(UHF/기타는 평문)
    function _afldFreqHtml(str) {
        if (!str) return '-';
        return String(str).replace(/\d{2,3}\.\d{1,3}/g, (m) => {
            const f = parseFloat(m);
            if (f >= 108 && f < 118)  return `<span data-act="afldPick" data-arg='["${m}","NAV"]' style="color:#9fd0ff;text-decoration:underline;cursor:pointer;">${m}</span>`;
            if (f >= 118 && f < 137)  return `<span data-act="afldPick" data-arg='["${m}","COM"]' style="color:#8fe6c8;text-decoration:underline;cursor:pointer;">${m}</span>`;
            return m;   // UHF(225~400)·기타(HF/CH)는 평문
        });
    }
    // 주파수 탭 → 어느 라디오에 넣을지 선택 대기
    function afldPick(freq, type) { _afldPending = { freq, type }; _afldMsg = ''; switchMode('AIRFIELD_DETAIL'); }
    function afldCancelPick() { _afldPending = null; switchMode('AIRFIELD_DETAIL'); }
    // VHF/ATIS → 선택한 COM(STBY)
    function afldPutCom(freq, id) {   // id: 'com1' | 'com2'
        freqs[id].stb = freq;
        _afldMsg = `${id.toUpperCase()} STBY ← ${freq}`;
        _afldPending = null;
        switchMode('AIRFIELD_DETAIL');
    }
    // NAV/LLZ → 선택한 NAV + VOR 매칭 + PFD 연동
    function afldPutNav(freq, id) {    // id: 'nav1' | 'nav2'
        freqs[id].act = freq;
        // VOR 뿐 아니라 로컬라이저까지 찾는다(_resolveVor) — 종전에는 ILS 주파수를
        // 넣으면 명칭 칸이 빈 채로 남았다.
        const m = _resolveVor(freq, null);
        freqs[id].id = m ? m.id : '';
        try { setNavRadio(id === 'nav1' ? 'NAV1' : 'NAV2', freq, m ? m.id : null); } catch(e) { _swallow(e); }
        _afldMsg = `${id.toUpperCase()} ← ${freq}${m ? ' (' + m.id + ')' : ''}`;
        _afldPending = null;
        switchMode('AIRFIELD_DETAIL');
    }
    // 상단 ALL 버튼 — 코드 입력 시 전체(군공항 포함) 공개, 실패 시 AIP 공개 공항만
    async function afldToggleAll() {
        if (_afldUnlocked) { _afldUnlocked = false; switchMode('AIRFIELD'); return; }
        const p = await uiPrompt('전체 비행장 보기\n접근 코드를 입력하세요:', '', { password: true });
        // 코드는 평문으로 두지 않는다 — SHA-256 해시로만 견준다(00-gate.js vfrSha256)
        const AFLD_ALL_HASH = 'fe5f103afb59882d3b0f38d61152a835729626559128e397cff9d09bfc25d92e';
        if (p !== null && typeof window.vfrSha256 === 'function' && window.vfrSha256(p) === AFLD_ALL_HASH) { _afldUnlocked = true; }
        else { _afldUnlocked = false; if (p !== null) uiAlert('코드가 올바르지 않습니다.\nAIP 공개 공항만 표시됩니다.'); }
        switchMode('AIRFIELD');
    }
    function renderAirfieldScreen(container, footer, title) {
        title.innerText = '비행장 정보';
        const list = (typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : []);
        // 원래 인덱스를 유지한 채 이름 가나다순 정렬
        const rows = list
          .map((a, i) => ({ a, i }))
          .filter(o => _afldUnlocked || o.a.pub)      // 잠금 시 군공항 숨김
          .sort((x, y) => x.a.name.localeCompare(y.a.name, 'ko'))
          .map(({ a, i }) => {
            const mil = a.pub ? '' : ` <span style="color:#ff8a65;font-size:9px;">군</span>`;
            return `
            <div data-act="openAirfield" data-arg='[${i}]' style="display:grid;grid-template-columns:1fr 52px 64px;align-items:center;gap:6px;
                padding:9px 10px;margin-bottom:5px;border:1px solid #234;border-radius:6px;cursor:pointer;">
              <span style="color:#fff;font-weight:bold;font-size:13px;">${a.name}${a.code ? ` <span style="color:#7fe0c0;font-size:10px;">(${_afldIcao(a)})</span>` : ''}${mil}</span>
              <span style="color:#00e5ff;font-size:11px;text-align:right;">${a.elev != null ? uAlt(a.elev) : '-'}</span>
              <span style="color:#9fb4c8;font-size:10px;text-align:right;">${(a.rwy || '').split(' ')[0]}</span>
            </div>`;
        }).join('');
        const allBtn = `<div data-act="afldToggleAll" style="cursor:pointer;padding:6px 14px;border-radius:6px;font-weight:bold;font-size:12px;
            border:1px solid ${_afldUnlocked ? '#ff8a65' : '#4a90d9'};color:${_afldUnlocked ? '#ff8a65' : '#7ab8f5'};">${_afldUnlocked ? 'ALL ✓' : 'ALL'}</div>`;
        container.innerHTML = `<div style="padding:8px 6px;overflow-y:auto;height:100%;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">
              <div style="color:#9fb4c8;font-size:10px;">국내 비행장 주파수 · VOR · ILS · RWY · 표고 (2022.1)${_afldUnlocked ? '' : ' · <span style="color:#ffab91;">AIP 공개 공항만</span>'}</div>
              ${allBtn}
            </div>
            ${rows}</div>`;
        footer.innerHTML = cduFooter("switchMode('HOME')");              // Airport INFO 는 홈 맨 아랫줄에서 연다
    }
    function renderAirfieldDetailScreen(container, footer, title) {
        const list = (typeof AIRFIELD_INFO !== 'undefined' ? AIRFIELD_INFO : []);
        const a = list[_afldIdx];
        if (!a || (!_afldUnlocked && !a.pub)) { switchMode('AIRFIELD'); return; }
        title.innerText = a.name + (a.code ? ` (${_afldIcao(a)})` : '');
        const row = (lbl, val, color) => `<div style="display:grid;grid-template-columns:74px 1fr;gap:8px;padding:7px 4px;border-bottom:1px solid #1a2a38;">
            <span style="color:#7a90a4;font-size:11px;font-weight:bold;">${lbl}</span>
            <span style="color:${color || '#e6eef6'};font-size:12px;line-height:1.45;word-break:break-all;">${val || '-'}</span></div>`;
        // 주파수 필드는 탭 튜닝 링크로 변환
        const frow = (lbl, val, color) => row(lbl, _afldFreqHtml(val), color);
        // 라디오 선택 대기 배너(COM1/COM2 또는 NAV1/NAV2)
        let msg;
        if (_afldPending) {
            const f = _afldPending.freq, isCom = _afldPending.type === 'COM';
            const btn = (id, label, col) => `<span ${act(isCom ? 'afldPutCom' : 'afldPutNav', f, id)} style="cursor:pointer;padding:6px 14px;border-radius:5px;font-weight:bold;font-size:12px;border:1px solid ${col};color:${col};">${label}</span>`;
            msg = `<div style="background:#0a1626;border:1px solid #2a4a7a;border-radius:6px;padding:8px;margin-bottom:8px;">
                <div style="color:#cfe0f0;font-size:11px;margin-bottom:7px;"><b style="color:${isCom ? '#8fe6c8' : '#9fd0ff'};">${f}</b> — 어느 라디오에 넣을까요?</div>
                <div style="display:flex;gap:8px;align-items:center;">
                    ${isCom ? btn('com1','COM1','#8fe6c8') + btn('com2','COM2','#8fe6c8') : btn('nav1','NAV1','#9fd0ff') + btn('nav2','NAV2','#9fd0ff')}
                    <span data-act="afldCancelPick" style="cursor:pointer;padding:6px 12px;border-radius:5px;font-size:12px;border:1px solid #555;color:#aaa;">취소</span>
                </div></div>`;
        } else if (_afldMsg) {
            msg = `<div style="background:#062a1c;border:1px solid #0a6;border-radius:5px;color:#4ade80;font-size:11px;font-weight:bold;padding:6px 8px;margin-bottom:8px;">✓ ${_afldMsg} 튜닝됨</div>`;
        } else {
            msg = `<div style="color:#7a90a4;font-size:10px;margin-bottom:8px;">파란(NAV)/초록(COM) 주파수를 누르면 넣을 라디오(1/2)를 선택합니다 (UHF 제외).</div>`;
        }
        container.innerHTML = `<div style="padding:8px 8px;overflow-y:auto;height:100%;">
            ${msg}
            ${row('표고', a.elev != null ? uAlt(a.elev) : '-', '#00e5ff')}
            ${row('RWY', a.rwy)}
            ${frow('TWR', a.twr, '#8fe6c8')}
            ${frow('APP', a.app)}
            ${frow('GND', a.gnd)}
            ${frow('VOR/ATIS', a.vor, '#ffd54f')}
            ${frow('ILS(LLZ)', a.ils, '#9fd0ff')}
            ${a.note ? row('비고', a.note, '#c8b0ff') : ''}
        </div>`;
        footer.innerHTML = cduFooter("switchMode('AIRFIELD')");
    }

    function renderMissionRow(label, id) {
        let isMicOn = (micSelected === label);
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

    // --- Control Logics ---
    function toggleHfTuning() { hfState.tuning = hfState.tuning === 'Simplex' ? 'Duplex' : 'Simplex'; renderContent(); }
    function toggleHfEmission() {
        const modes = ['LSB V', 'USB V', 'AM'];
        hfState.emission = modes[(modes.indexOf(hfState.emission) + 1) % modes.length]; renderContent();
    }
    function toggleHfSql() {
        const sqls = ['SQ0', 'SQ1', 'SQ2', 'SQ3'];
        hfState.sql = sqls[(sqls.indexOf(hfState.sql) + 1) % sqls.length]; renderContent();
    }
    function toggleHfPwr() {
        const pwrs = ['Low', 'Mid', 'High'];
        hfState.pwr = pwrs[(pwrs.indexOf(hfState.pwr) + 1) % pwrs.length]; renderContent();
    }

    function setXpdrMode(m) { xpdrState.mode = m; try { if (typeof tcasSetMode === 'function') tcasSetMode(m); } catch (e) { _swallow(e); } renderContent(); }   // TCAS 모드도 함께(33-train4.js)
    function toggleAdsb() { xpdrState.adsb = !xpdrState.adsb; renderContent(); }
    
    function addXpdrInput(num) {
        if (!hasStartedTyping) { xpdrInput = num; hasStartedTyping = true; }
        else if (xpdrInput.length < 4) { xpdrInput += num; }
        renderContent();
    }
    function backspaceXpdr() {
        if (!hasStartedTyping) { hasStartedTyping = true; }
        xpdrInput = xpdrInput.slice(0, -1); renderContent();
    }
    function setXpdrPreset(code) { xpdrInput = code; hasStartedTyping = true; renderContent(); }
    function flashIdent() { renderContent(); }
    function confirmXpdr() {
        if(hasStartedTyping && xpdrInput.length === 4) { xpdrState.code = xpdrInput; }
        switchMode('XPDR_MODE');
    }

    function toggleIsolate() {
        icStates.Isolate = !icStates.Isolate;
        if (icStates.Isolate) {
            icStates.CoPilot = true; icStates.Pilot = true;
            icStates.Crew1 = false; icStates.Pass = false; icStates.Crew2 = false; icStates.wICS = false;
            icStates.Loop1 = false; icStates.Loop2 = false; icStates.Loop5 = false;
        }
        renderContent();
    }

    function toggleIC(name) { 
        icStates[name] = !icStates[name]; 
        if (name === 'Loop1' && icStates.Loop1) { icStates.Crew1 = true; icStates.Crew2 = true; icStates.Isolate = false; } 
        else if (name === 'Loop2' && icStates.Loop2) { icStates.Pass = true; icStates.Isolate = false; } 
        else if (name === 'Loop5' && icStates.Loop5) {
            icStates.CoPilot = true; icStates.Pilot = true; icStates.Crew1 = true;
            icStates.Pass = true; icStates.Crew2 = true; icStates.wICS = true;
            icStates.Isolate = false;
        }
        if (['Crew1', 'Pass', 'Crew2', 'wICS'].includes(name) && icStates[name]) { icStates.Isolate = false; }
        renderContent(); 
    }

    function setMic(label) { 
        if (micSelected === label) { micSelected = 'OFF'; } else { micSelected = label; }
        renderContent(); 
    }
    function toggleMon(id) { monStates[id] = !monStates[id]; renderContent(); }

    function updateHeaderUI() {
        const topMic = document.getElementById('top-mic-val');
        if(topMic) {
            if (micSelected === 'OFF' || !micSelected) { topMic.innerText = ''; } 
            else { topMic.innerText = micSelected; }
        }
        
        let monArr = [];
        if(monStates.com1) monArr.push("1"); 
        if(monStates.com2) monArr.push("2"); 
        if(monStates.uvhf) monArr.push("M");
        let monText = monArr.length ? monArr.join('/') : 'OFF';
        if(monStates.vhffm && audioTab === 'Mission') { monText = "VHF-FM"; }

        const topMon = document.getElementById('top-mon-val');
        if(topMon) topMon.innerText = monText;

        if(document.getElementById('h-com1-act')){
            document.getElementById('h-com1-act').innerText = fmtCom(freqs.com1.act);
            document.getElementById('h-com1-stb').innerText = fmtCom(freqs.com1.stb);
            document.getElementById('h-com2-act').innerText = fmtCom(freqs.com2.act);
            document.getElementById('h-com2-stb').innerText = fmtCom(freqs.com2.stb);
        }

        const xpdrModeElem = document.getElementById('top-xpdr-mode');
        if(xpdrModeElem) {
            let shortMode = xpdrState.mode.toUpperCase();
            if(shortMode === 'ALTITUDE REPORTING') shortMode = 'ALT';
            if(shortMode === 'TA ONLY') shortMode = 'TA';
            xpdrModeElem.innerText = shortMode;
        }
        const xpdrNameElem = document.getElementById('top-xpdr-name');   // 위 막대 — 고른 트랜스폰더(TCAS > Transponder > Active)
        if (xpdrNameElem && xpdrNameElem.innerText !== xpdrState.active) xpdrNameElem.innerText = xpdrState.active;
        const xpdrCodeElem = document.getElementById('top-xpdr-code');
        if(xpdrCodeElem) xpdrCodeElem.innerText = xpdrState.code;
    }

    function handleVol(id, e, el) {
        const s = el || e.currentTarget;   // 위임에서는 currentTarget이 #cdu-wrap이므로 요소를 직접 받는다
        try { s.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); }   // 📱 기기 분리(71-devscr.js)가 흉내 낸 누름에는 잡을 포인터가 없을 수 있다
        const update = (pe) => {
            const r = s.getBoundingClientRect();
            volumes[id] = Math.round(clamp((pe.clientX - r.left) / r.width * 100, 0, 100));
            if (id === 'uvhf') { try { if (typeof c5SetVolPct === 'function') c5SetVolPct(volumes[id]); } catch (er) { _swallow(er); } }   // C-5000 VOL 과 같다
            s.querySelector('.wedge-fill').style.width = volumes[id] + '%';
            if(s.querySelector('.wedge-text')) s.querySelector('.wedge-text').innerText = volumes[id] + '%';
        };
        update(e); s.onpointermove = update; s.onpointerup = () => s.onpointermove = null;
    }

    function swapFreq(id) { 
        if(!freqs[id]) return;
        [freqs[id].act, freqs[id].stb] = [freqs[id].stb, freqs[id].act];
        renderContent();
    }

    // --- Input Handling Logic ---
    function addInput(num) {
        if (!hasStartedTyping) {
            currentInput = num;
            hasStartedTyping = true;
        } else if (currentMode === 'PERF_INPUT') {
            if (num === '-' && currentInput.length > 0) return;
            if (currentInput.length < 6) currentInput += num;
        } else if (currentInput.length < 7) {
            currentInput += num;
        }
        renderContent();
    }

    function backspaceInput() {
        if (!hasStartedTyping) {
            hasStartedTyping = true;
            if(currentMode === 'PERF_INPUT') currentInput = String(perfData[inputTarget] ?? '0');
        }
        currentInput = currentInput.slice(0, -1);
        renderContent();
    }

    function confirmPerfInput() { 
        if (hasStartedTyping && currentInput !== "" && currentInput !== "-") {
            perfData[inputTarget] = currentInput;
        }
        switchMode('PERF');
    }

    // --- SELCAL Input Logic ---
    function addSelcalInput(char) {
        if (!hasStartedTyping) {
            selcalInput = "";
            hasStartedTyping = true;
        }
        if (selcalInput.length >= 4) return;
        if (selcalInput.includes(char)) return; 

        if (selcalInput.length === 1 && char <= selcalInput[0]) return;
        if (selcalInput.length === 3 && char <= selcalInput[2]) return;

        selcalInput += char;
        renderContent();
    }

    function backspaceSelcal() {
        if (!hasStartedTyping) {
            hasStartedTyping = true;
            selcalInput = selcalCode;
        }
        selcalInput = selcalInput.slice(0, -1);
        renderContent();
    }

    function confirmSelcal() {
        if (hasStartedTyping && selcalInput.length === 4) {
            selcalCode = selcalInput;
        }
        switchMode('AUDIO');
        switchAudioTab('Mission');
    }

    function saveInputAndReturn() {
        if (hasStartedTyping && currentInput.length >= 3) {
            let v = currentInput;
            if (inputTarget === 'hf') {
                if (!v.includes('.') && v.length > 2) v = v.slice(0, 2) + "." + v.slice(2);
            } else {
                if (!v.includes('.') && v.length > 3) v = v.slice(0, 3) + "." + v.slice(3);
            }
            // NAV1/NAV2는 입력 주파수를 즉시 활성(ACT)으로 튜닝 + VOR 자동 매칭 + PFD 연동
            if (inputTarget === 'nav1' || inputTarget === 'nav2') {
                freqs[inputTarget].act = v;
                // VOR + 로컬라이저 (_resolveVor) — 같은 주파수를 여러 LOC 이 쓰면 가까운 국
                let match = _resolveVor(v, null);
                freqs[inputTarget].id = match ? match.id : '';
                try { setNavRadio(inputTarget === 'nav1' ? 'NAV1' : 'NAV2', v, match ? match.id : null); } catch(e) { _swallow(e); }
            } else {
                freqs[inputTarget].stb = v;
            }
        }
        let backMode = inputTarget === 'hf' ? 'HF_CONTROL' : 'AUDIO';
        switchMode(backMode, inputTarget);
    }

    // XFER — COM 은 넣은 값을 대기(STBY)에 두고 활성과 맞바꾼다.
    // NAV 는 대기 개념이 없다(무선 행에도 활성 주파수와 명칭만 보인다).
    // 그래서 종전처럼 맞바꾸면 방금 넣은 값이 대기로 밀려나고 옛 주파수가
    // 다시 활성이 됐다 — 넣어도 반영되지 않는 것처럼 보이던 원인이다.
    // NAV 에서는 ENTER 와 같이 그대로 튜닝만 한다.
    function handleInputXfer() {
        const tgt = inputTarget;
        saveInputAndReturn();
        if (!String(tgt).startsWith('nav')) swapFreq(tgt);
    }

    function confirmInput() { 
        saveInputAndReturn();
    }


switchMode('HOME');

    // ── CDU 액션 등록 ───────────────────────────────────────────────
    // data-act 이름 → 실제 함수. 여기 없는 이름을 쓰면 콘솔에 경고가 찍히므로,
    // 예전처럼 버튼이 조용히 죽지 않는다. 복합 동작은 아래에서 합성 액션으로 만든다.
    cduRegister({
      perfSetTab,
      perfCfgSet,
      perfUseDefaults,
      fidEditToggle,
      setComSpacing,
      _setToggle,
      joyPick,
      joyUnbind,
      joyHidPick,
      joyHidDrop,
      joyAxPick,
      joyAxUnbind,
      joyAxFlip, joyAxTuneAct, joyAxTuneResetAct,
      joyDevTog,
      joyAxAbs,
      joyResetBinds, joyCenterNow,
      addInput,
      addSelcalInput,
      addXpdrInput,
      afldCancelPick,
      afldPick,
      afldPutCom,
      afldPutNav,
      afldToggleAll,
      backspaceInput,
      backspaceSelcal,
      backspaceXpdr,
      cduOpenMap,
      clInto,
      clOpen,
      clResetLeaf,
      clSibling,
      clToggle,
      confirmInput,
      confirmPerfInput,
      confirmSelcal,
      confirmXpdr,
      flashIdent,
      handleInputXfer,
      handleVol,
      openAirfield,
      openAudioCom: () => { switchMode('AUDIO'); switchAudioTab('COM'); },
      openFlightPlan,
      openNavSel,
      openProc: () => { if (_soloActive) setSolo('plan'); else goCduPage('plan'); fpGo('IFR'); },
      openUbikais,
      acSysOpen, wptOpen, navaidAdd, navSortToggle,
      pickNavVor,
      prefetchTiles,
      pwaInstall,
      setMic,
      setUnit,
      setVoxMode,
      setXpdrMode,
      setXpdrPreset,
      tcasCduMode, tcasCduSet, tcasCduCycle, tcasCduXpdr, tcasCduTest,
      showHelpOverlay: () => { document.getElementById('help-overlay').style.display = 'flex'; },
      swapFreq,
      switchAudioTab,
      switchMode,
      toggleAdsb,
      toggleClicks,
      toggleHfEmission,
      toggleHfPwr,
      toggleHfSql,
      toggleHfTuning,
      toggleIC,
      toggleIsolate,
      toggleMon,
      tpAddPoint,
      tpApplyIcon,
      tpDelPoint,
      tpDelTrack,
      tpExportPoints,
      tpExportTrack,
      tpFolderAdd,
      tpFolderBack,
      tpFolderDel,
      tpFolderOpen,
      tpFolderRename,
      tpHideTrackAndBack: () => { tpHideTrack(); switchMode('TRACKPOINT'); },
      tpIconCancel,
      tpImportPoints,
      tpImportTrack,
      tpLoadTrack,
      tpNavPoint,
      tpPickIcon,
      tpRepoBack,
      tpRepoImport,
      tpRepoOpen,
      tpSaveTrackFromFP,
      tpSelAll,
      tpSelNone,
      tpSelToggle,
      tpSetColor,
      tpSetTab,
      tpShowTrack,
      utilFocus,
      utilFuelDensity,
      utilNumKey,
      utilOpen,
      utilTasHere,
      utilSunHere,
    });

    // ── 밖으로 공개하는 이름 ───────────────────────────────────────
    // 함수: CDU 밖 JS 또는 위임이 닿지 않는 인라인 핸들러(지도 팝업)에서 호출
    window.switchMode        = switchMode;         // 앱 각처 + cduFooter의 인라인 문자열
    // 지금 CDU 화면 이름 · 다시 그리기(18-system.js SYSTEM FULL/HALF 단추가 푸터를 고쳐 그릴 때)
    window.cduMode           = () => currentMode;
    // 체크리스트 전체(정상 · 특수 · 비상) — 가상 부조종사(40-crew.js)가 읽어 준다
    window.cduChecklistRoot  = () => _clRoot();
    window.cduRerender       = () => { try { renderContent(); } catch (e) { _swallow(e); } };
    // C-5000 VOL 노브(21-c5000.js) → CDU U/VHF 음량
    window.cduSetUvhfVol     = v => { volumes.uvhf = clamp(Math.round(v), 0, 100); if (currentMode === 'AUDIO') { try { renderContent(); } catch (e) { _swallow(e); } } };
    // 하부 콘솔 MPP 의 COM2(19-lower.js) — COM2 주 · 예비 채널을 둘 다 121.500(GUARD)으로 맞춘다
    window.cduCom2Guard      = () => { freqs.com2.act = '121.500'; freqs.com2.stb = '121.500'; monStates.com2 = true; try { renderContent(); } catch (e) { _swallow(e); } };
    window.cduCom2Freqs      = () => ({ act: freqs.com2.act, stb: freqs.com2.stb });
    // Bell 206 항공전자 스택(26-b206radio.js) — COM1 · COM2 · NAV1 · NAV2 의 주 · 예비 주파수를 그 무전기대로(문자열 · 소수 셋 / 둘)
    window.cduSetRadio       = (k, act, stb) => {
        if (!freqs[k]) return null;
        const d = k.startsWith('nav') ? 2 : 3;
        if (Number.isFinite(+act)) freqs[k].act = (+act).toFixed(d);
        if (Number.isFinite(+stb)) freqs[k].stb = (+stb).toFixed(d);
        try { if (currentMode === 'AUDIO') renderContent(); } catch (e) { _swallow(e); }
        return { act: freqs[k].act, stb: freqs[k].stb };
    };
    window.cduRadio          = k => freqs[k] ? { act: freqs[k].act, stb: freqs[k].stb } : null;
    // 흰수리 PTT(32-callout.js kuhPtt) — 지금 고른 MIC(COM1 · COM2 · U/VHF · VHF-FM · PA · OFF)
    window.cduMic            = () => micSelected;
    window.cduMicFreq        = () => micFreqText();
    // Bell 206 트랜스폰더(26-b206radio.js) — 코드를 CDU XPDR 과 같게(넣으면 바꾸고 · 돌려준다)
    window.cduXpdrCode       = c => { if (/^[0-7]{4}$/.test(String(c || ''))) { xpdrState.code = String(c); try { const e = document.getElementById('top-xpdr-code'); if (e) e.innerText = xpdrState.code; if (currentMode === 'XPDR') renderContent(); } catch (e) { _swallow(e); } } return xpdrState.code; };
    window.openAirfield      = openAirfield;       // 지도 공항 팝업 → INFO 열기
    window._afldIcao         = _afldIcao;          // 지도 ↔ INFO 매칭
    window._tpRenderMapPoints= _tpRenderMapPoints; // 시작 시 저장된 지도 포인트 복원
    window.tpMapHide         = tpMapHide;          // 지도 포인트 팝업(#cdu-wrap 밖)
    window.tpMapAddFpl       = tpMapAddFpl;
    window.tpMapDirect       = tpMapDirect;
    // SIM 모드가 PERF 자료를 그대로 쓰도록 내보낸다(기준 토크·상승률 변환)
    window.perfHoverTq       = (...a) => _perfHovMod(perfHoverTq(...a), perfWeightLb());   // 보정(09a perfModAdd — 팬더 · W&B · 호이스트)을 얹어
    window.perfTqForVs       = (...a) => perfTqForVs(...a);
    window.perfVsForTq       = (...a) => perfVsForTq(...a);
    window.perfVy            = (...a) => perfVy(...a);
    window.perfMta           = (...a) => perfMta(...a);
    window.perfWeightLb      = (...a) => _perfWtMod(perfWeightLb(...a));
    // 상태 변수: 밖에서 '현재 값'을 읽으므로 접근자로 공개(스냅샷이면 갱신이 안 됨)
    Object.defineProperties(window, {
      currentMode:    { get: () => currentMode,    configurable: true },
      _afldUnlocked:  { get: () => _afldUnlocked,  configurable: true },
    });
})();
