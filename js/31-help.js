'use strict';
// ══════════════════════════════════════════════════════
// 31-help.js — 도움말(❓) — 단추와 기능 목록
//   (예전 31-ios.js 의 교관 화면 · 기기 잇기 · 보조 계기판 · 확장 기기는 없앴다 — 인터넷이 늘 안정적이어야 하고 무겁고 복잡해서.
//    두 대 협동 비행 · 설정 옮기기 QR 이 쓰는 인터넷 중계 · QR 은 33-train4.js 에 남아 있다)
// ══════════════════════════════════════════════════════
// ── 도움말(❓) ──
const HELP_ITEMS = [
  ['🎬 SCN', '시나리오 — 자리 · 고도 · 바람 · 환경 · 연료 · 비행계획 · SAR 를 이름 붙여 저장하고 불러온다. 파일로 내보내 서로 나눈다.'],
  ['🌙 ENV', '환경 — 시간대(주간 · 황혼 · 야간) · 시정 · 비 · NVG · 바다 상태 · 돌풍 · 구름 밑면 · 흰수리 착륙등 · RA 콜아웃.'],
  ['📋 DEBRIEF', '비행 기록 · 강평 — 항적 · 그래프 · 사건 · 다시 보기(×1 · ×2 · ×4 · ×8 · ×10 — 느릴 때는 1초 기록 사이를 이어 매끄럽게) · 3D 다시 보기 · A/B 구간 채점 · CSV · 비행 저장 · 보고서(인쇄).'],
  ['착빙 탐지기 · BLADE DEICE(흰수리)', '하부 콘솔 맨 위 — ICE RATE METER(LWC 0 · .25 · .5 · 1.0 · 1.5 · 2.0 g/m³ · T/L/M/H · FAIL 깃발): PRESS TO TEST 를 한 번 누르면 바늘이 가운데(1.0)로 25초 · 5초에 CAS ICE DETECD. BLADE DE-ICE: POWER ON → 4초 뒤 TEST 등 15초(PBIT) → POWER 등 · 75초 식힘 / MODE 를 TEST 에 2초 잡으면 IBIT(15초 · 4°C 넘으면 1번 · 이하면 75초 간격) / AUTO 는 OAT · LWC 로 가열(MR 1·3 → 2·4 · 꼬리로터 함께) · 탐지기 고장이면 AUTO FAIL → MANUAL T · L · M / GROUND 는 땅 · 로터 돎 · 4°C 이하에서 1바퀴(3번까지). POWER OFF 로 착빙을 만나면 ICE DETECD — POWER ON · AUTO. 착빙 뒤 토크가 16% 넘게 2분 늘면 MANUAL 로. ENV 의 착빙 탐지기 고장으로 연습한다.'],
  ['🛟 SAR', '요구조자(익수자 · 육상)와 호이스트 구조 훈련. 밤에는 스트로브가 번쩍이고 서치라이트에 반사판이 빛난다.'],
  ['W&B (Bell)', 'Bell 계기판 FUEL QTY 를 누르거나 컬렉티브 창 W&B — 무게 · 무게중심 · 연료 · 호버 성능(HIGE/HOGE).'],
  ['HORN MUTE (Bell)', '계기판 왼쪽 위 — 울리는 경고음(ENG OUT · 낮은 RPM)을 끈다. 경고가 풀리면 다시 산다.'],
  ['HYD SYS (Bell)', '계기판 오른쪽 위 — 유압 BOOST. 끄면(또는 고장) 조종이 무겁고 굼뜨며 HYD PRESS 주의등.'],
  ['CAUTION LT TEST · MASTER CAUTION', '누르는 동안 등 · 경고음 점검 / 새 주의등을 알았다고 끈다.'],
  ['ENG FAIL (Bell)', '컬렉티브 큰 창 — 훈련용 엔진 고장. 스로틀을 OFF 로 닫았다가 다시 시동하면 풀린다.'],
  ['STARTER (Bell)', '한 번 누르면 ON · 다시 누르면 OFF. N1 12% 넘어 스로틀 IDLE → 58% 넘어 STARTER OFF. 60초 넘기지 않는다.'],
  ['컬렉티브 · 사이클릭(흰수리 조종석)', '조종석 그림의 컬렉티브(CDU 오른쪽) · 사이클릭을 누르면 크게 뜬다. 컬렉티브: LDG LT(EXT 펼침 · ON/OFF · RET 접음) · SRCH CTR(서치라이트 방향) · COLL TRIM(DN/UP) · SRCH LT(누르면 ON/OFF · 위아래 광도) · OEI(한 엔진일 때 HI 2.5분 ↔ LOW 10분 — 남은 시간은 SYSTEM 창 살아 있는 엔진의 NG 옆에 보이고, 연속 정격(MTA 30) 위의 출력을 쓰는 동안만 줄어든다(황색)). 사이클릭: DISENGAG(AP 해제) · 빨간 단추(AP FAST CUT OFF) · 4-WAY BEEP · 손잡이 앞 PTT · FORCE TRIM RELEASE · G/SPEED.'],
  ['Watchman(VHF 125.3 · UHF 278.4)', '관제권 밖에서 레이더 조력 요청 — "… radial … miles from RKxx, direct to … for sea patrol(MEDEVAC · SAR)" → "radar contact, maintain VFR". 공항 10NM 안으로 들어오며 다시 부르면 "landing assured to RKxx, request frequency change" → "radar frequency change approved". 임무는 ⚙ 설정에서.'],
  ['관제 교신(TWR)', 'TWR 주파수로 PTT 를 놓으면 자리에 맞춰 조종사 말(🎙 PILOT)을 보여 주고 타워가 답한다 — 활주로 밖 지상 활주 요청 · 활주로 위 이륙 · 5NM 관제권 떠남 · 접근(inbound) · 5마일 final 착륙 허가. 비행계획이 없으면 장주(pattern) 비행.'],
  ['PTT (Bell 오디오 패널)', '누르는 동안 MIC 로 고른 무전기로 송신. 가까운 공항 TWR · GND · APP 주파수면 관제가 답한다.'],
  ['절차 훈련판(Flightsimulator)', '종합판(shinesong)과 같고 SIM 도 쓸 수 있다 — 다만 사이클릭의 피치 · 롤은 듣지 않는다(조이스틱 · 화면 STICK 원형 사이클릭 · GYRO). 자세는 4방향 비퍼 트림(햇 · 4-WAY BEEP · 키보드)과 AFCS(ALT · HDG · IAS · GSPD 등)로 바꾸고, 컬렉티브 · 페달 · COLL TRIM 은 그대로. 시작 비밀번호가 없다.'],
  ['조종 장치 여러 대', '조이스틱 · 스로틀(컬렉티브) · 페달처럼 다른 장치를 여럿 꽂아 함께 쓴다. CDU 조종장치 › 버튼 · 축 배정 › 연결된 장치에서 장치마다 사용/꺼짐. 장치가 둘 이상이면 새로 잡는 버튼 · 축은 그 장치의 것으로 적힌다(같은 번호라도 다른 장치는 듣지 않는다). 장치 하나일 때 잡아 둔 배정은 어느 장치에서든 듣고, 축은 그때 쓰던 장치를 계속 본다. 조종간 중립 맞추기는 연결된 장치 모두.'],
  ['R22', '기종 R22 — 시작 화면(비밀번호 뒤) 기종 고르기에서 R22. 단발 터빈 · 아날로그 계기판(한서대 훈련기 사진의 배치: 왼쪽 위 ENGINE OUT · FIRE · ROTOR RPM 경고등, 비행 계기 3열, 엔진 계기 2열 TRQ · ENG OIL · TOT · XMSN OIL · N1 · FUEL QTY · FUEL SHUT OFF · VOLT/AMP, 오른쪽 주의등 · MASTER CAUTION · TEST · HYD SYS). 엔진 · 시동 · 연료 · 하부 콘솔 무전 · 컬렉티브 · SIM 은 Bell 206 과 같고, VNE 100kt · 최대 2,550lb · 연료 69gal 이 다르다(00-params.js r22Perf 에서 고친다). FUEL QTY 계기를 누르면 무게 · 연료(W&B).'],
  ['지면효과(IGE)', '바퀴 높이 0 · 3 · 5 · 10ft 의 호버 토크(HOV −12 · −10 · −5 · 0%)는 그대로, 그 위는 로터 높이를 넣은 Cheeseman–Bennett 곡선으로 꺾임 없이 OGE 까지 — 흰수리 53ft · Bell 206 40ft · R22 32ft 위는 지면효과가 없다.'],
  ['감속 플레어(quick stop)', '수평 · 상승 중에 기수를 들어 세우면, 플레어가 기체를 띄우는 높이는 그 속도 운동에너지의 25% 까지만(80kt · 레버 호버 −10% 에서 종전 230ft → 약 130ft). 강하 중에 시작한 플레어(Vy 플레어 · 오토로테이션)는 종전과 같다.'],
  ['LTE · VRS(두 기종)', 'LTE 는 흰수리에도 — 기수는 주로터 반작용 쪽으로 돈다(흰수리 왼쪽 · Bell 206 · R22 오른쪽). 위험 상대풍도 그 쪽에 맞춰 거울(흰수리 045~075° · 030~150° · 뒷바람). 회복은 반대쪽 페달 끝까지 · 사이클릭 앞으로. VRS 에 드는 강하율은 원판 하중(호버 유도속도)에 맞춰 흰수리 700 · Bell 206 약 390 · R22 약 340fpm(무게가 늘면 √ 로).'],
  ['NVG 화면', 'ENV 의 NVG 를 켜면 녹색 단색에 둥근 관 시야(40°) · 알갱이(scintillation)가 깔리고, 불빛은 2배 남짓 번져 크게 보인다. 조종석 계기는 고글 아래로 보므로 가리지 않는다.'],
  ['3D 화질 자동', '3D 의 화질 버튼 — 상 → 중 → 하 → 자동. 자동은 2초마다 초당 프레임을 재어 24 아래가 두 번 잇따르면 한 단계 낮추고, 50 넘게 20초 이어지면 한 단계 올린다.'],
  ['지도 미리 받기(오프라인)', '🧰 도구 → 🗺 지도 미리 받기 — 지금 자리 · 비행계획 항로(양옆 10NM) · 저장한 지역(기지 · 작전 해역) 둘레의 위성 사진(8~14 단계)과 3D 지형(8~12 단계)을 받아 둔다. 바다 위 · 섬처럼 인터넷이 끊겨도 2D · 3D · MFD 지도가 뜬다. 받아 둔 지도는 앱이 새 판으로 바뀌어도 남는다.'],
  ['IIMC 연습', '🌙 ENV → ⚠ IIMC — 지금 고도를 구름 속(시정 400m)에 넣고 회복을 잰다: 날개 수평(5초) · 상승 시작(10초) · 자세 한계 · 속도 · 구름 위 안전고도. 지면 근접 · 자세 상실은 바로 불만족. 결과 창에서 환경을 되돌리고, 강평 3D 다시 보기의 ⟲ A~B 로 그 구간을 돌려 본다.'],
  ['연료 · BINGO', '🧰 도구 → ⛽ 연료 · BINGO — 돌아갈 곳(출발 공항 · 가장 가까운 공항 · 함정 · 정한 곳)까지 바람을 넣은 귀환 연료 + 예비(분)를 BINGO 로 셈한다. 여유 150lb 아래 노랑 · 0 이하 BINGO FUEL(음성) — 강평에 남는다.'],
  ['교신 연습', '🧰 도구 → 📻 교신 연습 — 관제 · 해경 임무 · 비상(MAYDAY · PAN-PAN) 표준 문구를 지금 자리 · 고도 · 콜사인을 넣어 읽어 준다. ● 녹음으로 내 교신을 남겨 다시 듣고, 받아쓰기(또는 직접 적기)로 비상 호출 8가지 형식을 점검한다.'],
  ['AIS', '전탐석 — 선박 AIS(이름 · MMSI)가 CH4 항법지도 · 레이더 꼬리표 · 지정 표적 정보 · EO/IR 에 같은 표적으로 보인다. AIS 가 없는 배는 NO AIS(단속 의심) · 요구조자는 AIS-SART. 위 막대 [AIS 지도]로 2D 지도에도 겹친다.'],
  ['가상 부조종사', '🧰 도구 → 👨‍✈️ 부조종사(PM) — 함께 태우면 이륙 콜아웃(Positive climb · Airspeed alive · V Y)과 편차 경고(Bank angle · Sink rate · Torque · Rotor · Speed)를 부르고, 5초 안에 고치지 않으면 다시 부르며 강평에 남긴다. CDU 체크리스트를 한 항목씩 읽어 주고 ✓ 확인(또는 음성)으로 답한다.'],
  ['협동 구조 자산', '🧰 도구 → 🚤 협동 자산 — 경비함(18kt) · 고속단정(30kt)이 요구조자 쪽으로 오며 5 · 2 · 1NM · 현장 도착을 무전한다. 레이더 · AIS · 지도에 보인다. 단정이 구조하게 하거나, 헬기가 구조한 뒤 함정 가까이에서 인계한다.'],
  ['두 대 협동 비행', '🧰 도구 → ✈ 협동 비행 — 방을 만들고 QR(또는 코드)을 다른 기기에서 찍으면 같은 하늘을 난다. 상대는 TCAS · 3D · 레이더에 교통으로, 2D 지도에 콜사인 · 수색 항로로 보이고 짧은 메시지를 주고받는다.'],
  ['ATC 관제석', '창 위 탭 ATC — 공항(ICAO) · 착륙 활주로를 고르면 ASR(공항 감시 레이더 · 표적 꼬리표: 콜사인 · 고도 · 속도 · 기수)과 PAR(고도 · 방위 정밀 접근 레이더)이 뜬다. 표적을 골라 레이더 포착 · 선회 · 고도 · 속도 · PAR 접근 · 착륙 허가 · 복행을 지시하고, 자동 PAR 유도로 15초마다 GCA 문구를 불러 준다. ✈ 협동 비행 방에 관제사로 참가하면 다른 기기 기체를 관제하고 조종사는 WILCO · UNABLE 로 답한다.'],
  ['진단 기록 — 기능별', '🩺 진단 기록에 삼킨 예외를 기능(파일)별 누적으로 보인다. 10초에 100번 넘게 되풀이되면 "반복 고장 의심" 으로 화면 오류 목록에 남긴다(숨은 고장 찾기).'],
  ['외부 등화(흰수리)', '상부 콘솔과 연동 — POSITION LTS 노브(1~5) · STEADY/OFF/FLASH, ANTI COLLISION LTS UPPER/BOTH/LOWER · DIM/OFF/BRT, NAV · ANTI COLL NORM/IR. 3D 모형(외부 시점 · 3D 지도)에 왼쪽 빨강 · 오른쪽 초록 · 꼬리 흰 위치표시등과 위 · 아래 빨간 충돌방지등(번쩍)이 빛난다. 충돌방지등(BRT)은 위치표시등의 2배 밝기(DIM 은 그 반), DISPLAY 스위치로 DAY 100% · NIGHT 50% · NVG 30%. IR 은 NVG 에서만 보이고, DC 전원이 없으면 꺼진다.'],
  ['창 위 탭 줄', '왼쪽 · 가운데 · 오른쪽 · 아래 창의 탭이 모두 같은 차례다 — 화면 탭(CDU · MAP · UPPER · LOWER · SYSTEM · CONTROL, 왼쪽 창은 PFD · SYSTEM)이 먼저, 오른쪽 끝에 동작 단추(⛶ Cockpit · 분할 · ⊞ 창 배치 · ⧉ POP UP · 📌 Top · ⌂ · ⟳). 화면마다 제 색(어느 줄에서나 같다). 창이 좁으면 줄임말(UPR · LWR · SYS · CTRL)과 기호만 — 이름은 마우스를 올리면 나온다.'],
  ['CONTROL 창', '일반 화면(PC)의 가운데 · 오른쪽 · 아래 창 탭 · Simple 화면 위 막대의 CONTROL — 컬렉티브 · 사이클릭(흰수리) · 컬렉티브(Bell 206 · R22) 그림을 창에 띄우고, 누르면 그대로 조작한다(LDG LT · SRCH LT · COLL TRIM · 4-WAY BEEP · PTT · 스로틀 등).'],
  ['SOUND', '로터 소리 — SOUND 아래 − / + 로 크기(0~100%, 로터 · APU · 엔진 모두). 토크에 따라 크기가 바뀐다. 경고음이 울리면 반으로 줄어든다. 계통 소리도 함께 — APU CONTR ON 뒤 17초 시동 소리 → 작동 소리, PCD IDLE 엔진 시동(시동기 · 점화 딸깍 · 터빈, 약 25초) — 시동이 끝나면 8초에 걸쳐 잦아들며 로터 소리로 바뀐다. APU 는 OFF 하면 곧바로 꺼진다. 로터 소리는 NR 을 따라 — 엔진을 모두 끄면 낮아지며 멎는다. 앱을 열면 SOUND 는 늘 꺼진 채로 시작한다(버튼을 눌러 켠다).'],
  ['🧰 도구', '작은 화면에서는 시나리오 · 환경 · 강평 · 설정 · 도움말이 이 메뉴 하나로 모인다.'],
  ['⚙ 설정', '소리 · RA 콜아웃 · 관제 음성 · 리드백 확인 · 말 빠르기 · 콜사인 · 모든 설정 내보내기/들여오기/초기화.'],
  ['TCAS 교통', 'ENV 교통량 — 둘레에 다른 항공기. TA "Traffic" · RA(흰수리) "Climb/Descend". PFD TCAS 창 · 지도 · 3D 에 보인다.'],
  ['평가', '오토로테이션 착지 · VRS 회복(방법 · 시간 · 고도 손실) · 착수(흰수리 플로트) 를 판정해 강평에 남긴다.'],
];
function toggleHelp() {
  let w = document.getElementById('help-wrap');
  if (w && w.style.display === 'flex') { w.style.display = 'none'; return; }
  if (!w) {
    w = document.createElement('div'); w.id = 'help-wrap';
    w.innerHTML = `<div class="help-box"><div class="help-bar"><b>❓ 도움말 — 단추와 기능</b><button class="sim-btn" data-help="x">✕</button></div>` +
      `<div class="help-list">${HELP_ITEMS.map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('')}</div></div>`;
    document.body.appendChild(w);
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-help="x"]')) w.style.display = 'none'; });
  }
  w.style.display = 'flex';
}
try { appRegister({ toggleHelp }); } catch (e) { _swallow(e); }
