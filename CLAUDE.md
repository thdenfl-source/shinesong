# shinesong — Claude 작업 지침

## 저장소 구분 (요청을 받으면 먼저 확인)
사용자는 두 저장소를 목적별로 나눠 쓴다. 요청이 **어느 저장소의 일인지 먼저 가린다.**

| 저장소 | 목적 | 해당 작업 예 |
|---|---|---|
| **thdenfl-source/shinesong** (이 저장소) | **모든 걸 합친 종합 시뮬레이터** | 조이스틱 직접 조종(SIM 모드), 비행 모델(토크·NR), 3D 조종석 시야·CHIN BUBBLE, 함정 착함 등 |
| **thdenfl-source/Flightsimulator** | **절차 훈련** | AIP 절차·공항 자료, CDU·FPL, HOVER PAGE, SHIP 접근 훈련 등 |

- 이 저장소는 Flightsimulator 에서 갈라져 나왔다 — 코드 구조(js/00~14, tests/)가 같고,
  기능도 모두 같다(다른 것은 시작 비밀번호뿐).
- 요청한 기능이 이 저장소에 없으면 Flightsimulator 에 있는지 확인하고 그쪽에서 작업한다
  (사용자가 저장소를 잘못 짚어 말하는 일이 있다).
- (아래 '두 저장소는 같은 코드다' — 이제는 shinesong 에서 고쳐 Flightsimulator 로 복사한다.)

## 두 저장소는 같은 코드다 — shinesong 에서만 고친다
- 앱 파일(js · index.html · sw.js · tests · data · vendor · 그림)은 **두 저장소가 같고 기능도 모두 같다.**
  `js/00-edition.js` 가 주소에 `flightsimulator` 가 들어 있으면 **절차 훈련판(proc)** — 다른 것은 **시작 비밀번호뿐**(비밀번호는 SHA-256 해시로만 둔다 — js/00-gate.js · 평문은 코드 · 검사 · 문서 어디에도 적지 않는다).
  (예전의 사이클릭 피치 · 롤 잠금 `CYCLIC_LOCK` 은 이제 두 판 모두 꺼져 있다 — 검사 proccyc 만 잠가 본다.)
- **고칠 일은 shinesong 에서 한다.** Flightsimulator 로는 **자동 복사**된다(관리 10 · `.github/workflows/sync-fs.yml`):
  shinesong main 에 머지되면 앱 파일이 Flightsimulator main 에 곧바로 들어간다(캐시 번호 꼬리 `.sN`).
  (`.git` · `.github` · `.nojekyll` · `.gitignore` · `CLAUDE.md` · `node_modules` · `package-lock.json` 은 그 저장소 것을 둔다)
  - 자동 복사가 도는지: Flightsimulator main 의 마지막 커밋이 `shinesong-sync` 의 "shinesong xxxxxxx 복사 — …" 인지 본다.
    돌면 **Flightsimulator 복사 PR 을 따로 올리지 않는다**(겹치면 서로 충돌한다).
  - 돌지 않으면(FS_SYNC_TOKEN 없음 — docs/OPERATIONS.md) 예전처럼 `node tools/sync-fs.mjs ../flightsimulator` 로 복사해 PR 을 하나 더 올린다.
  - Flightsimulator 의 CLAUDE.md · .github 를 고칠 때만 그 저장소에 따로 PR 을 올린다.
- SIM 기능은 SIM 파일(14-simmode · 15-heli3d · 16-sound) 안에 두고, 다른 파일에서 부를 때는 '있으면 부른다'로 짠다.
- 검사: 두 판 모두 모든 검사를 돌린다. 절차 훈련판을 shinesong 에서 미리 보려면 `EDITION=proc node tests/run.mjs` · 주소 `?edition=proc`.

## 항상 따를 규칙

### 작업 단위 완료 시 Push + PR 생성
**하나의 작업 단위(기능/수정 요청)가 끝났을 때** 아래 순서를 실행한다:

1. 변경 파일을 `git add` → `git commit` (의미 있는 단위로 커밋)
2. `git push -u origin claude/keen-darwin-9c4ek`
3. GitHub MCP(`mcp__github__create_pull_request`)로 PR 생성
   - owner: `thdenfl-source`
   - repo: `shinesong`
   - head: `claude/keen-darwin-9c4ek`
   - base: `main`
4. **PR 머지 — 사용자가 Claude 에게 맡겼다("묻지 않고 머지해줘").**
   - CI 검사가 **모두 통과**하고 `mergeable_state` 가 `clean` 일 때만 머지한다(빨강 · 충돌 · 검사 중이면 기다리거나 고친다).
     `gh api -X PUT repos/thdenfl-source/shinesong/pulls/<번호>/merge -f merge_method=merge -f sha=<head>`
   - 머지 뒤 `deploy.yml`(Pages 배포)과 `sync-fs.yml`(Flightsimulator 복사)이 성공했는지 본다 — 사용자 토큰(gh)으로 머지하면
     Actions 가 정상으로 돈다(예전 메모 'API 로 머지하면 안 돈다'는 GITHUB_TOKEN 으로 머지할 때 이야기).
   - 머지가 막히면(권한 · 보호 규칙 · 거부) **한 번만 다시** 해 보고, 그래도 안 되면 까닭을 적어 사용자에게 알린다(우회하지 않는다).
   - 모든 머지가 끝나면 **언제나 알린다** — 머지한 PR · 배포 · Flightsimulator 복사 결과 · 남은 PR.

#### PR 분할 기준 (남발 방지)
- **한 작업 요청 = 1 PR** 을 원칙으로 한다. 같은 요청에 대한 후속 미세 수정
  (오타·색상·굵기 조정 등)은 **새 PR을 만들지 말고 같은 브랜치에 커밋을 추가**한다.
- 직전 PR이 아직 머지되지 않았다면, 이어지는 수정은 그 PR에 커밋을 쌓는다.
- 서로 무관한 별개 기능일 때만 새 PR로 분리한다.

#### 후속 커밋 주의 (반영 누락 방지)
- 새 커밋을 푸시하기 전, **직전 PR이 이미 머지·종료됐는지 먼저 확인**한다.
  머지됐으면 **반드시 새 PR을 만든다.** (브랜치에만 쌓으면 main에 안 들어감)

### 테스트 실행 원칙 (시간 절약)
- **무엇을 돌릴지는 도구가 고른다** — `npm run test:changed`(= `node tools/pick-tests.mjs --local --run`: origin/main 에서 갈라진 뒤
  고친 파일 · 커밋 안 한 것까지 보고 그 파일의 이름을 쓰는 묶음을 고른다 · `npm run test:why` 는 왜 골랐는지). 파일을 나누거나
  옮길 때도 이것으로 돌린다(손으로 고르다 '효율 20가지'를 빠뜨려 머지 뒤 CI 가 깨진 일이 있었다). PR CI 도 같은 도구로 고른다.
- 기종 · 판을 바꾸려고 검사에서 `page.goto` 로 다시 불러오지 않는다 — 처음부터면 `export const ac = 'b206'`, 중간이면
  `page = await reopenApp(page, { ac })`(tests/lib/env.mjs · 같은 저장소의 새 탭). 개수는 숫자로 못 박지 않고 자료에서 센다.
- 기본은 **고친 부분과 관련된 검사 묶음만** 돌린다(`node tests/run.mjs '<이름>'`, 몇 분). 통과하면 바로 PR 을 올려
  사용자가 직접 확인하게 한다. 전체 실행(혼자 돌리면 약 40분 · CI 는 main 에서 12조각 3~4분 · PR 은 고른 검사 양만큼 조각)을 기다리지 않는다.
- CI 조각 시간표(tests/timings.json)는 검사를 여럿 더하거나 지웠으면 `node tools/update-timings.mjs --ci`(main 의 마지막 성공 CI 5번 가운데값)로 고친다.
- 새 검사 파일(tests/cases/*.mjs)은 run.mjs 가 저절로 찾는다 — 따로 import 하지 않는다. 정적 점검을 더하면 package.json 'check' 한 곳에만 넣는다(CI 도 그것을 돌린다).
- 버튼·화면(index.html · data-act)을 건드렸으면 **'스모크' '액션 위임'** 도 함께 돌린다(1분 안팎) —
  버튼 연결이 빠진 것을 잡는다(파일 읽는 순서 때문에 appRegister 가 조용히 실패한 일이 있었다).
- 전체 실행은 비행 물리처럼 여러 기능에 두루 걸치는 큰 변경이거나 사용자가 요청할 때만 한다.
- 'SIM 모드' 는 주제별 다섯 묶음(`SIM 모드 · 1 …` ~ `· 5 …`)으로 나뉘어 있다 — 고친 주제의 묶음만 돌리고,
  다섯을 다 돌릴 때는 `JOBS=5 node tests/run.mjs 'SIM 모드'` 처럼 함께 돌린다(묶음마다 새 페이지라 서로 간섭하지 않는다).

### 파일 구성
- 화면 꾸밈(CSS)은 `js/00-style.js` · `js/00-style-a.js` · `js/00-style-b.js` · `js/00-style-c.js`(뒤 조각 — 같은 <style id="app-style"> 에 차례로 이어 붙인다)(<head> 에서 <style> 로 넣는다 · index.html 은 HTML 만 — CSS 안에 역따옴표 · 역빗금 · '${' 금지) · `03-pfd.js` → `03b-pfd-draw.js`(PFD 그리기 둘째 조각) · `11-charts.js` → `11b-charts-pdf.js`(PDF 차트) 로 나눴다 · `07-sim.js` 는 차례대로 `07-sim.js`(조종 · 시뮬) → `07a-panels.js`(창 배치 · 화면 모드) → `07b-fcp.js`(FCP SIMPLE · PFD 소프트키)로 나눴다 · `01-state.js` → `01b-state-nav.js`(함정 TACAN · 홀딩 · NAV 무선 · ILS · DME · 코스선) · `18-system.js` → `18b-sys-cdu.js`(CDU 계통 화면) · CDU 점검표 자료는 `09c-cdu-checklist.js`(CDU_CL — 09b 보다 먼저 읽힌다)로 나눴다 · `80b-maint-ui.js` → `80p-maint-pages.js`(정비 탭 쪽 그리기 · 시계열 · 추세) · `10-tools.js` → `10b-notam.js`(NOTAM · 파일 겹치기 · 지명 검색) · `37-mission.js` → `37c-msn-light.js`(탐조등 · 전탐석 화면) · `04-map.js` → `04b-map-ui.js`(3D 화면 FCP · 비 · 바람 · 기체 기호) · `09-cdu.js` → `09f-ship3d.js`(3D 지도의 함정) · `09b-cdu-screens.js` ← `09g-cdu-cl-ctl.js`(홈 단추 자료 · CHECK LIST · CAS · 조종장치 · 조이스틱 · CCTV) · `09h-cdu-home-perf.js`(홈 화면 · Waypoint Info · Aircraft Systems · Weather · UBIKAIS · PERF)(둘 다 09b 보다 먼저 읽히고, 09b 가 내놓은 switchMode · currentMode · cduRerender 만 함수 안에서 쓴다)(관리 15 — 나눌 때 앞 조각이 읽히는 동안 뒤 조각 함수를 부르지 않는지 본다).
- 파일 크기 상한: `node tests/check-size.mjs`(CI · `npm run check`) — js/ 파일은 모두 120KB 아래(예외 없음). 넘으면 조각으로 나눈다 — index.html 에 순서대로 넣고 `node tools/gen-core.mjs`(sw.js CORE 를 index.html 에서 다시 쓴다 · 손으로 고치지 않는다) · 34-infra.js 진단 이름표(DIAG_FILE_LABEL)에 이름을 붙인다(`gen-core --check` 가 빠진 것을 알린다).
- 기종 전용 꾸밈(팬더 · CN-235 · KA-32 콘솔 등)은 00-style 에 두지 않고 그 기종 첫 파일에서 `appStyleAdd('<기종>', String.raw\`…\`)`로 붙인다(그 기종일 때만 읽힌다).
- 3D 지도 그림을 재는 검사는 고정 대기 대신 `await __mapsIdle()`(tests/lib/env.mjs)로 지도가 다 그려질 때까지 기다린다.

### 공통 도우미 — 새 코드는 같은 일을 다시 짜지 않고 이것을 쓴다
- `00-sched.js` — `frameOn` · `frameOff`(한 박자 그리기 · setInterval 대신 · 몇 Hz 로 다시 그리는 화면 · rAF 고리도 이것 하나에) · `domSet`(값이 바뀔 때만 DOM 을 고친다) · `appOnHide` · `appOnShow`(탭 숨김) · `lsSet` · `lsSetJson` · `lsDel` · `lsGet` · `lsJson`(localStorage — try/catch 없이 · 새 키는 `node tests/check-lskeys.mjs --write` 로 tests/ls-keys.json 에) · `consoleSave(키, () => 값)` · `consoleSaveFlush()`(콘솔 스위치 저장 — 0.8초 모아 한 번 · 탭 숨김 · pagehide 에 바로 씀)
- `00-ui.js` — `libNeed('pdf'|'zip'|'qr'|'qrread'|'velocity'|'snap')`(쓸 때 읽는 라이브러리 · LIB_SRC · LIB_CSS) · `appHook` · `appHookRun` · `appHookPipe`(파일끼리 '있으면 부른다' 대신 걸이) · `appAudioCtx` · `appKeyOn` · `appEscOn` · `appKeyTyping`(키 묶음 · Esc) · `escHtml` · `appDownload` · `canvasPx` · `canvasFit`(캔버스 화소를 보이는 크기 × 배율에) · `holdRepeat`(누르고 있기) · `appReady` · `fetchT` · `sigT`(시간 넘으면 끊는 fetch) · `appModal('xx-wrap', { attr, onClick, onOpen, onClose, backdrop, keep })`(모달 창 — 그릇 · 배경 닫기 · ✕ · Esc · data- 단추를 짜지 않는다) · `sndLoadBuf(ctx, url)` · `sndLoopSrc(ctx, buf, url)` → `{ src, at }`(되풀이 소리 파일 — MP3 는 두 바퀴 담아 가운데 한 바퀴만 되풀이 · `src.start(0, at)`)
- `00-console.js` — `zoomView({ full, cls, host, svg, back, draw, local })`(콘솔 판 확대 하나 — 움직임 · Esc · 되돌아가기 단추 · `go` · `clear`) · `zoomFit` · `zoomTapGo`(판 상자 → 확대 상자 · 눌러 확대) · `zoomXf` · `zoomPinch(요소, { X, … })`(두 손가락 · 휠 확대 하나) · `lampDraw(g, x, y, w, h, 글, 켬, 색, 꼴)` · `lampAck()` · `lampBlink(ms, 켜짐 비율)`(경고등 그리기 · 승인 · 깜빡임 — 기종마다 꼴 객체만 둔다)
- `00-link.js` — `mqLink({ kind, cid, url, subs, onMsg })`(MQTT 중계 한 줄 — 잇기 · 다시 잇기 · 살아 있나) · `pbkdf2Bits(비밀, salt, 횟수)`(PBKDF2 — 새 암호 키도 이것으로) · `rtcLinkOpen`(기기 분리 · 협동 비행)
- `02-math.js` — `clamp` · `FT2M` · `NM2M` · `M_PER_DEG` · `mPerDegLon` · `llOffM` · `llNEm`(짧은 거리 위경도 ↔ 북 · 동 m — 111320 · 110540 을 다시 쓰지 않는다) · `01-state.js` — `simRate` · `_swallow(e)`(삼킨 예외를 진단 기록에 — 빈 catch 대신)
- 화면 기능(단순화 D) — `07a-panels.js` `layoutStore`(창 배치 키 한 곳 · capture · put · reset · saved · acKey) · `09-cdu.js` `metarFetch(icao, sig, all)` · `metarNearest(maxNm, ms)` · `metarParse(raw)` · `metarApply(p)`(METAR 받기 · 읽기 하나) · `31-help.js` `helpOpen(tab, card)`(❓ 창 하나 — guide · items · tour · new · 사용 안내 본문은 `31b-help-guide.js`(1~3장) · `31c-help-guide2.js`(4장) · `31d-help-guide3.js`(5~11장)를 열 때 함께 읽는다 — `HELP_GUIDE_PARTS[0 · 1 · 2]` · 120KB 상한 아래로 나눔(관리 9)) · `33-train4.js` `SET_ROWS` · `setRowAdd(줄, 앞 id)`(⚙ · CDU 설정 · 조종장치가 같은 줄 표 — 뒤 파일은 DOM 을 끼우지 않고 줄을 더한다 · 글쇠 배정은 ⌨ 단축키 한 곳) · `55-sar-pattern.js` `sarPatVerts`(수색 패턴 꼭짓점 셈 하나)
- 기록 · 팀(단순화 E) — `28-debrief.js` 강평이 비행 기록 · 재생 하나(예전 지도 REC · FDR 파일 재생 · 로그북) · `gpxKmlParse(text)` · `gpxKmlTrack(g)` · `gpxKmlWrite(fmt, o)` · `gpxKmlSave(base, fmt, o)` · `gpxKmlPick(cb)`(GPX/KML 읽기 · 쓰기 · 고르기 한 곳 — 강평 · CDU Track & Point · 지도 파일 겹치기) · `70-team.js` 다른 기기와 함께 날기는 👥 TEAM 🌐 같은 하늘 하나(`teamSkyOpen(role)` · 관제 `teamAtcSend` · `teamAtcReply` · `TEAM_QUICK` — 예전 ✈ 협동 비행 방은 없앴다)
- 자료 · 기종 장비(단순화 F) — `02b-radio.js` `radioKnob` · `radioLine` · `radioSnap` · `com833Name` · `com833Snap`(무전 노브 돌리기 하나 — 25 · 50 · 8.33kHz) · `marineCh(ch)`(해상 채널 표 하나 — ITU App.18 · 06 은 단신 156.300) · `radioRegister(ac, { tx, ptt, rx, arc, ownPttKey })` · `radioSet()` · `radioTxTarget()`(기종이 제 무전을 등록 — 무전 코드에 기종 분기를 두지 않는다) · `02b-gauges.js` 원형 계기 키트(바늘 · 눈금 · 자세 · 고도 · 시계 · RMI · `gaugeVals()`) · `seg7Draw` · `seg7Html` · `seg7Path`(일곱 조각 하나) · `glassDial` · `glassBar`(유리 원호 · 막대 하나) — `25-b206panel.js` · `27-b206coll.js` 는 Bell 206 · R22 일 때만 읽는다 · `09a-cdu-perf.js` `wbCalc(W, L, fuel, G)`(무게 · 무게중심 셈 하나 — 팬더 · S-92 · KA-32) · `15-heli3d.js` `_h3KcgPaint` · `_h3KcgBadge` · `_h3TextDraw` · `_h3KcgDecals`(해경 도색 하나 — KA-32 · S-92) · 항로 픽스는 `js/data/ifr-fixes.js` `ENR_FIX_RAW` 하나(`08-ifrdb.js` `ENR_FIXES` · `syncIfrDbFromAip`)
- AFCS · 교관(G) — `01-state.js` `afcsEngageWhy(k)` · `afcsEngageOk(k)`(상위모드를 걸 수 있나 · 안 되면 까닭 — IAS 40kt · HDG 45kt 이상 · ALT 는 VNE 아래 · `TUNE.afcs.iasMin` · `hdgMin` · 팬더는 CDV 엔벨로프 · CN-235 는 없음 — 새 상위모드도 걸기 전에 이것을 묻는다) · `afcsHdgRevert()`(NAV 가 풀릴 때 HDG 로 · 45kt 아래면 날개 수평) · `30-scenario.js` `SCN_EMG`(🎬 시나리오 창 🚨 비상절차 줄 — [이름, 함수 이름, 상태 글] · 교관이 넣는 비상은 🧰 도구 메뉴가 아니라 여기에 더한다) · `scnEmgOpen(fn)`(시나리오 창을 열고 그 줄을 누른다 — 기능 찾기에서)
- 늘 읽히는 앞 파일의 함수는 `typeof X === 'function'` 으로 감싸지 않고 바로 부른다(check-globals 가 군더더기 가드를 잡는다) — SIM 파일 · 기종 전용 파일(늦게 읽힘)의 함수만 '있으면 부른다'.

### 캐시 버전 올리기
- 사이트를 Actions 로 배포하게 바꾼 뒤(Settings → Pages → Source: GitHub Actions · docs/OPERATIONS.md)에는
  `deploy.yml` 이 배포마다 번호에 꼬리를 붙이고 CI 도 '올렸는지' 검사를 건너뛴다 — 그때부터는 올리지 않아도 된다.
  그 전('Deploy from a branch')에는 아래처럼 꼭 올린다.
- 앱 파일을 고치면 `node tools/bump-cache.mjs` 로 `sw.js` 의 `CACHE`(vfr-flight-vNNN)를 올리고 지문을 다시 적는다(손으로 sed 하지 않는다) —
  `tests/check-swver.mjs` 가 번호를 안 올렸거나 꼬리표(`?v=`)가 그 파일 지문과 다르면 실패시킨다
  (배포 직후 새 index.html 이 브라우저 캐시의 옛 JS 와 섞여 버튼이 듣지 않는 일을 막는다).
- 바뀐 파일만 받기(관리 1 · 3 · 4): 파일마다 내용 지문(SHA-256 앞 12자)을 sw.js `HASH` · 스크립트 꼬리표 `?v=<지문>` 에 적고 판 번호는
  `<meta name="app-ver">`(🩺 진단 `_diagVer()`)에 둔다 — `tools/content-hash.mjs` 한 곳 · 저장소는 `bump-cache`(번호 + 지문) · `gen-core`(지문만)가 적고
  check-swver · `gen-core --check` 가 어긋나면 실패시킨다(앱 파일을 고친 뒤 `node tools/bump-cache.mjs`) · 배포본은 stamp-cache 가 줄인 파일로 다시 적는다.
  서비스 워커는 바뀐 파일만 받고 나머지는 옛 캐시에서 옮긴다. 쓸 때 읽는 라이브러리(LIB_SRC · LIB_CSS)는 sw.js `LAZY`(gen-core 가 만든다 ·
  설치 때 받지 않음 · 🩺 '오프라인 준비'가 받는다) · 사이트에 쓰지 않는 저장소 파일은 `tools/build-dist.mjs` SKIP · DROP 에 더한다.
- 소리(관리 2): 원본 WAV(22.05kHz 모노 · 끊김 없이 되풀이)는 `tools/sounds/` 에 두고 `node tools/sounds/encode.mjs`(ffmpeg)로
  `sounds/*.mp3`(두 바퀴 · 64kbps) · `js/00-ui.js SND_LOOP_N`(표본 수)을 만든다 — `--check` 가 npm run check 에 있다.
- Flightsimulator 로 손으로 복사(자동 복사가 안 돌 때만): `node tools/sync-fs.mjs ../flightsimulator`(미리보기 `--dry` · 같은지 `--verify`) — 그 저장소의 .git · .github · CLAUDE.md 등은 그대로 둔다.

### 관리 도구 (docs/OPERATIONS.md)
- 배포 태그 `deploy-YYYYMMDD-rN` 은 머지마다 저절로 생긴다 — 되돌리기는 docs/OPERATIONS.md '되돌리기'.
- 월간 건강검진(관리 15 · 16): `.github/workflows/health.yml` 이 매달 1일 `tools/health.mjs` 보고서를 이슈로 올리고 `tools/prune-refs.mjs` 로 다 머지된 브랜치 · 오래된 배포 태그를 정리한다
  (이 세션의 프록시는 브랜치 · 태그 지우기와 저장소 설정 쓰기를 막는다 — 손으로 지우지 말고 이 워크플로에 맡긴다) · Safari(WebKit) 스모크는 slow.yml(관리 14 · `BROWSER=webkit`).
- 항공 자료(js/data)를 고치면 `js/data/aip-meta.js` 의 `amdt` · `checked` 도 고친다(새 파일이면 줄을 넣는다).
- `node tests/check-globals.mjs` — 파일끼리 같은 전역 이름 · 검사 손잡이와 앱 이름 겹침 · 군더더기 typeof 가드(CI 가 돌린다) · `node tools/find-dead.mjs` — 안 쓰는 함수 후보 · `node tools/find-dead-css.mjs` — 안 쓰는 CSS 규칙 · !important 상한(66 — 늘리지 않는다).
- 외부 라이브러리(vendor/)는 `vendor/vendor.json` 한 목록 — 판을 올리면 version · license 를 고치고 `node tools/check-vendor.mjs --write` · 새 판 · 취약점 조회는 `--online`(관리 6).
- 저장 키의 이름 · 값 모양을 바꾸면 `js/00-sched.js` `LS_SCHEMA` 를 올리고 `LS_MIGRATE[새 번호]` 에 옮기는 함수를 더한다(옛 기기 · 옛 백업도 그 길로 옮겨진다 — 관리 7).
- 이 파일에서만 쓰는 이름은 파일 안에 둔다(관리 10) — 정비 · HUMS(`28b` · `80*`)는 `(() => { … Object.assign(self, { 바깥에서 쓰는 이름 }); })();` 로 묶었다.
  새 화면도 이렇게 짠다: `node tools/scope-wrap.mjs js/<파일>.js` 가 묶고 내놓을 이름을 고른다(js · 검사 · 도구 · html 에서 쓰는 것) ·
  `--check`(npm run check)가 바깥에서 쓰는데 안 내놓은 이름 · 안에 없는 이름 · 안 쓰는 이름 · 바깥이 `window.X =` 로 바꿔 끼우는데 부르는 곳은 그 파일 안뿐인 이름(바꿔 끼운 것이 안 듣는다 — 검사는 그것이 바꾸는 자료로 잰다)을 잡는다(묶인 파일은 여는 줄 표시로 찾는다 · 새 이름을 바깥에서 쓰게 되면 그 파일로 다시 돌린다).
- 사용자에게 보이는 변화를 머지하면 `js/31-help.js` `HELP_NEWS` 맨 위에 [날짜, 제목, [바뀐 것 …]] 한 줄을 더한다(관리 17 — 켤 때 안 본 소식을 한 번 알리고 ❓ → 🆕 새 소식에 모은다 · 처음 쓰는 기기는 조용히).
- 기능 사용 횟수(관리 18): 사람이 누른 data-act 단추 · appModal 창 열기는 걸이('act' · 'modal')로 `34-infra.js` `useCount` 가 이 기기에만 센다(🩺 '자주 쓰는 기능' · 보내지 않는다) —
  data-act · appModal 을 쓰면 저절로 세지므로 따로 부르지 않는다. 💡 오류 보내기는 `diagReportSend()` → `73-feedback.js` `fbOpenWith(분류, 글)`(칸만 채우고 보내기는 사용자가 누른다 · 위치 · 이름 · 사용 횟수는 넣지 않는다).
- 시작 화면 쓰는 사람(관리 20 · `00-gate.js` roleSet): 🧑‍✈️ 조종 훈련 · 🎓 교관(앱이 뜬 뒤 🎬 시나리오 창 — `30-scenario.js` · sessionStorage vfrRole) · 🔧 정비(MAINTENANCE 를 앞에) — localStorage gateRole · 지난번 화면 gateLastMode.
- 새 기종(관리 12): `node tools/new-aircraft.mjs <id> --name "…" --full "…" [--engines 2] [--family aw189] --like <닮은 기종>`(미리 보기) → `--write` —
  기종 표 · 시작 단추 · 기종 전용 파일(data-ac) · 진단 이름표 · 검사 · sw.js 를 쓰고, 닮은 기종을 따로 가르는 자리를 목록으로 보인다.
- 검사에서만 부르는 함수는 앱 파일이 아니라 `tests/lib/app-hooks.js` 에 둔다(검사 창마다 먼저 넣는다 · 맨 위에는 function 만).
- 검사는 고정 대기(`waitForTimeout`) 대신 조건 대기(`page.waitForFunction` · `__mapsIdle` · `appStarted(page)` — 도움말 닫기 · `ticks(page, ms)` — 앱 박자가 한 번 더 돈 뒤 · `frames(page, n)` — 창 크기를 바꾼 뒤 그림 n 박자 · tests/lib/env.mjs)를 쓴다 — `node tests/check-waits.mjs` 가 고정 대기 수를 상한(래칫)으로 막는다. '시작하기' 를 `page.getByText(…).click()` 으로 다시 누르지 않는다(닫혀 있으면 30초를 기다린다).
- 부하가 걸리면 가끔 실패하는 검사는 `tests/flaky.md` 에 적고 원인을 고친다(검사를 끄거나 건너뛰지 않는다).
- node_modules 는 저장소에 넣지 않는다(.gitignore) — `npm ci` 로 설치한다.
