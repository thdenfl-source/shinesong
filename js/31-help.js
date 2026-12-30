'use strict';
// ══════════════════════════════════════════════════════
// 31-help.js — ❓ 도움말 창 하나 — 탭 넷(단순화 1)
//   📖 사용 안내   — 처음 켜면 한 번(localStorage helpDismissed ≠ HELP_VERSION · 아래 '다시 보지 않기') · CDU 홈 → 설정 '사용 안내 다시 보기'.
//                    글(약 120KB)은 이 탭을 열 때 js/31b-help-guide.js · 31c-help-guide2.js(두 조각)를 읽는다 — index.html 에는 type="text/plain" 으로만 적혀 있어
//                    처음에는 받지 않는다(오프라인 캐시 sw.js CORE 에는 들어 있다 · helpGuideLoad)
//   ❓ 단추와 기능 — HELP_ITEMS(37d-msnwin · 70-team 도 더한다) · 지도 ❓ HELP · 🧰 도구 · 기능 찾기(toggleHelp)
//   🧭 처음 안내   — 기종마다 몇 줄 + 공통(tourStart). 그 기종을 처음 열면 한 번 저절로(사용 안내를 띄울 때는 탭에 ● 만) ·
//                    자동 검사(웹드라이버)에서는 저절로 뜨지 않는다 · 주소 ?tour=1 이면 늘 · 보면 'tour:<기종>' 에 적는다
//   🆕 새 소식 · 기능 — 위에 📰 새 소식(HELP_NEWS · 관리 17 — 판마다 바뀐 것) · 아래 수색 패턴 · 투하 · 호이스트 · LSO 같은 기능마다 짧은 카드(helpCard). 수색 패턴 · 투하 창 제목 줄에 ❓ 단추 ·
//                    그 창을 처음 열면 한 번 저절로(그 창을 그리는 함수의 걸이 spatRender · dropRender · 자동 검사에서는 뜨지 않는다)
//   (예전에는 시작 안내 오버레이(index.html 의 118KB) · ❓ 도움말 창 · 오른쪽 아래 처음 안내 카드(50-acui) · 새 기능 카드(58-help-qr)가
//    따로 있었고, 도움말 창에 단추 · 목록을 붙이려고 1초 되풀이(50-acui)와 화면 전체 감시(58 MutationObserver)를 썼다 — 이제 창이 제 탭을 그린다)
//   그릇 #help-overlay 는 index.html 에 빈 채로 있다(67-offline 이 닫히는 순간을 지켜본다) — 처음 열 때 안을 짓는다.
//   (예전 31-ios.js 의 교관 화면 · 기기 잇기 · 보조 계기판 · 확장 기기는 없앴다 — 설정 옮기기 QR 은 33-train4.js · 두 대 협동 비행은 TEAM WORK 🌐 같은 하늘(70-team.js))
// ══════════════════════════════════════════════════════
// 사용 안내가 크게 바뀌면 올린다 → '다시 보지 않기'를 했어도 한 번 더 띄운다
const HELP_VERSION = '2';
const HELP_TABS = [['guide', '📖 사용 안내'], ['items', '❓ 단추와 기능'], ['tour', '🧭 처음 안내'], ['new', '🆕 새 소식 · 기능']];
// ── ❓ 단추와 기능 ──
const HELP_ITEMS = [
  ['📱 기기 분리', '칵핏 모드 🪟 패널 → 📱 기기 분리 — QR 을 휴대폰 · 태블릿 카메라로 찍으면 CDU 가 그 기기에 열린다. 기기에서 누른 버튼 · 노브 · 슬라이더는 PC 의 CDU 에 그대로 간다(계산은 PC). PC 에서 CDU 를 닫아도 기기는 계속 본다. 같은 PC 의 새 창(두 번째 모니터) · 같은 Wi-Fi(직접) · 인터넷 중계 — 모두 암호화. 🔑 새 열쇠로 모두 끊는다.'],
  ['👥 TEAM WORK · 📻 무전', '🧰 도구 → 👥 TEAM WORK — 방 하나가 한 팀(항공기 한 대 · 콜사인)이다. 🌐 같은 하늘을 켠 방끼리는 서로의 기체가 보이고, 무전기 주파수로 말할 수 있다 — PTT(키보드 V · 조이스틱 PTT · 흰수리 그립 · 아래 막대 📻 단추)를 누르는 동안 고른 MIC 무전기의 주파수로 송신하고, 같은 주파수를 듣는 사람(다른 방도)에게 들린다. 조종사는 기체 무전기대로(송신 = 고른 MIC · 수신 = 그 무전기와 MON 을 켠 무전기), 관제사 · 전탐사 · 모니터는 TEAM WORK 창에서 주파수 하나를 고른다. PC 는 헤드셋 마이크, 휴대폰 · 태블릿은 기기 마이크와 스피커. 무전 음성은 암호화하지 않는다.'],
  ['🎬 SCN', '시나리오 — 자리 · 고도 · 바람 · 환경 · 연료 · 비행계획 · SAR 를 이름 붙여 저장하고 불러온다. 파일로 내보내 서로 나눈다.'],
  ['🌙 ENV', '환경 — 시간대(주간 · 황혼 · 야간) · 시정 · 비 · NVG · 바다 상태 · 돌풍 · 구름 밑면 · 흰수리 착륙등 · RA 콜아웃.'],
  ['📋 DEBRIEF', '비행 기록 · 강평 — 항적 · 그래프 · 사건 · 다시 보기(×1 · ×2 · ×4 · ×8 · ×10 — 느릴 때는 1초 기록 사이를 이어 매끄럽게) · 3D 다시 보기 · A/B 구간 채점 · CSV · GPX · KML 저장 · 📂 GPX/KML 열기 · 🛩 HUMS(흰수리 HUMS zip · MFLIT.HSD 를 올리면 강평에 바로 올리고 GPX · KML 로 바꾼다 — 실제 IAS · 승강률 · 자세 · 토크 · NR · 이착륙 · 제자리) · 비행 저장 · 보고서(인쇄). GPS 모드(실제 비행)에서도 적는다 — 지도 REC · FDR 단추도 이 창을 연다.'],
  ['착빙 탐지기 · BLADE DEICE(흰수리)', '하부 콘솔 맨 위 — ICE RATE METER(LWC 0 · .25 · .5 · 1.0 · 1.5 · 2.0 g/m³ · T/L/M/H · FAIL 깃발): PRESS TO TEST 를 한 번 누르면 바늘이 가운데(1.0)로 25초 · 5초에 CAS ICE DETECD. BLADE DE-ICE: POWER ON → 4초 뒤 TEST 등 15초(PBIT) → POWER 등 · 75초 식힘 / MODE 를 TEST 에 2초 잡으면 IBIT(15초 · 4°C 넘으면 1번 · 이하면 75초 간격) / AUTO 는 OAT · LWC 로 가열(MR 1·3 → 2·4 · 꼬리로터 함께) · 탐지기 고장이면 AUTO FAIL → MANUAL T · L · M / GROUND 는 땅 · 로터 돎 · 4°C 이하에서 1바퀴(3번까지). POWER OFF 로 착빙을 만나면 ICE DETECD — POWER ON · AUTO. 착빙 뒤 토크가 16% 넘게 2분 늘면 MANUAL 로. ENV 의 착빙 탐지기 고장으로 연습한다.'],
  ['NOTAM(지도)', '지도 위 NOTAM 단추 — 누르면 국내 유효 NOTAM 을 받아 지도에 곧바로 그린다(보조항법장치와 같은 자료 · 항공정보통합관리 AIM 에서 2시간마다 모은 것). 끝난 것은 거르고, 24시간 안에 시작하는 것은 점선. 색: 빨강 공역 제한 · 주황 경고 · 보라 공역·항로 · 노랑 비행장·시설. 도형을 누르면 원문 · 해석 · 발효 상태(남은 시간). 창에 수집 시각 · 표시 건수 · 지도에 없는 고시보(FIR 전역 안내 등) · 새로 받기 · 파일로 불러오기(KML/GPX). 못 받으면 기기에 남은 마지막 자료로 그리고 알린다(오프라인). 참고용 — 비행 전 AIM 에서 확인.'],
  ['🔄 차트 갱신', 'CDU → CHART → 🔄 차트 갱신 — 최신 AIRAC 의 AIP 차트(비행장도 · SID · STAR · 계기접근 · 항로 차트 등)를 단추 하나로 받는다. 바뀐 차트만 받고, AIP 에서 빠진 차트는 지운다. 새 차트가 나오면 단추에 "새 차트 N개" 로 알린다. 장애물 차트(TYPE A · B)는 한 장에 수십 MB 라 기본으로 받지 않는다 — "⛰ 장애물 차트 고르기" 에서 필요한 비행장 것만 골라 받고(다음 AIRAC 에도 함께 갱신), 체크를 풀면 지운다. 처음 한 번은 크니 Wi-Fi 에서. 차트는 매일(한국 시각 10:17) 수집기가 eAIP 에서 모아 둔 것을 받는다 — 서버가 모으는 동안에는 단추와 알림에 진행(예: 120 / 270 · 44% · 약 6분)이 나오고, 다 모이면 알려 준다. 수집이 실패하면 사유와 다음 수집 시각을 알린다(ZIP · 폴더 가져오기도 그대로 쓸 수 있다).'],
  ['📒 훈련 기록부', '🧰 → 📒(또는 ⚙ 설정 → 기록 · 자료) — 비행마다 교육생 · 교관 · 과목 · 판정(만족/불만족) · 비고를 적고 강평 요약(비행 시간 · 착륙 · 한계 넘음 · 점수 · 사건)과 함께 남긴다. 이름 · 과목으로 걸러 CSV(엑셀) · 기록부(인쇄 → PDF)로 낸다. 이 기기에 남고 전체 백업에 들어간다.'],
  ['📚 항공 자료 · 고지', '🧰 → 📚 — 지금 AIRAC 주기 · 다음 발효일, 항공 자료마다 출처 · 개정판 · 확인일, NOTAM 수집 시각, 훈련용 고지 · 상표 · 지도 출처. 자료 확인일이 지난 주기 것이면 AIRAC 이 바뀔 때 한 번 알린다. NOTAM 은 켜 둔 동안 30분마다 다시 받고, 오래됐거나 기기에 남은 자료면 단추에 ! 가 붙는다.'],
  ['전체 백업', '⚙ 설정 → 전체 백업 내보내기 — 설정 · 조이스틱 · 창 배치 · 시나리오 · 저장 비행 · 비행계획 · 훈련 기록부를 한 파일로. 마지막 백업 날짜 · 저장 보존 여부가 보이고, 기록부에 새 기록이 있는데 14일 넘게 백업하지 않았으면 알린다. 아이폰 · 아이패드는 Safari 공유 → 홈 화면에 추가해야 기록이 지워지지 않는다.'],
  ['로터 하강풍', '낮게 호버하면 하강풍이 아래를 친다 — 세기는 높이(로터 지름 1배 아래 가득 · 3배 위 없음) · 출력 · 속도(30kt 넘으면 흩어짐) · 기종(흰수리 1 · 팬더 0.9 · Bell 206 0.55 · R22 0.35). 바다 위면 물보라(바다 상태가 높을수록 짙다) · ENV 지면 모래 · 눈이면 브라운아웃 · 화이트아웃. 익수자는 기체 둘레(로터 지름 0.5~2배)에서 바깥으로 밀려난다 — 바로 위에서는 밀지 않으니 높이를 두고 바람 아래쪽에서 천천히 다가간다.'],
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
  ['LTE(두 기종)', 'LTE 는 흰수리에도 — 기수는 주로터 반작용 쪽으로 돈다(흰수리 왼쪽 · Bell 206 · R22 오른쪽). 위험 상대풍도 그 쪽에 맞춰 거울(흰수리 045~075° · 030~150° · 뒷바람). 회복은 반대쪽 페달 끝까지 · 사이클릭 앞으로.'],
  ['NVG 화면', 'ENV 의 NVG 를 켜면 녹색 단색에 둥근 관 시야(40°) · 알갱이(scintillation)가 깔리고, 불빛은 2배 남짓 번져 크게 보인다. 조종석 계기는 고글 아래로 보므로 가리지 않는다.'],
  ['3D 화질 자동', '3D 의 화질 버튼 — 상 → 중 → 하 → 자동. 자동은 2초마다 초당 프레임을 재어 24 아래가 두 번 잇따르면 한 단계 낮추고, 50 넘게 20초 이어지면 한 단계 올린다.'],
  ['지도 미리 받기(오프라인)', '🧰 도구 → 🗺 지도 미리 받기 — 지금 자리 · 비행계획 항로(양옆 10NM) · 저장한 지역(기지 · 작전 해역) 둘레의 위성 사진(8~14 단계)과 3D 지형(8~12 단계)을 받아 둔다. 바다 위 · 섬처럼 인터넷이 끊겨도 2D · 3D · MFD 지도가 뜬다. 받아 둔 지도는 앱이 새 판으로 바뀌어도 남는다.'],
  ['IIMC 연습', '🌙 ENV → ⚠ IIMC — 지금 고도를 구름 속(시정 400m)에 넣고 회복을 잰다: 날개 수평(5초) · 상승 시작(10초) · 자세 한계 · 속도 · 구름 위 안전고도. 지면 근접 · 자세 상실은 바로 불만족. 결과 창에서 환경을 되돌리고, 강평 3D 다시 보기의 ⟲ A~B 로 그 구간을 돌려 본다.'],
  ['연료 · BINGO', '🧰 도구 → ⛽ 연료 · BINGO — 돌아갈 곳(출발 공항 · 가장 가까운 공항 · 함정 · 정한 곳)까지 바람을 넣은 귀환 연료 + 예비(분)를 BINGO 로 셈한다. 여유 150lb 아래 노랑 · 0 이하 BINGO FUEL(음성) — 강평에 남는다.'],
  ['교신 연습', '🧰 도구 → 📻 교신 연습 — 관제 · 해경 임무 · 비상(MAYDAY · PAN-PAN) 표준 문구를 지금 자리 · 고도 · 콜사인을 넣어 읽어 준다. ● 녹음으로 내 교신을 남겨 다시 듣고, 받아쓰기(또는 직접 적기)로 비상 호출 8가지 형식을 점검한다.'],
  ['AIS', '전탐석 — 선박 AIS(이름 · MMSI)가 CH4 항법지도 · 레이더 꼬리표 · 지정 표적 정보 · EO/IR 에 같은 표적으로 보인다. AIS 가 없는 배는 NO AIS(단속 의심) · 요구조자는 AIS-SART. 위 막대 [AIS 지도]로 2D 지도에도 겹친다.'],
  ['가상 부조종사', '🧰 도구 → 👨‍✈️ 부조종사(PM) — 함께 태우면 이륙 콜아웃(Positive climb · Airspeed alive · V Y)과 편차 경고(Bank angle · Sink rate · Torque · Rotor · Speed)를 부르고, 5초 안에 고치지 않으면 다시 부르며 강평에 남긴다. CDU 체크리스트를 한 항목씩 읽어 주고 ✓ 확인(또는 음성)으로 답한다.'],
  ['✈ 협동 비행 → 👥 TEAM WORK 🌐 같은 하늘', '🧰 도구 → ✈ 협동 비행(또는 👥 TEAM WORK) — 다른 기기와 함께 나는 일은 TEAM WORK 의 🌐 같은 하늘 하나로 모았다. 방을 만들 때 콜사인을 정하고 🌐 같은 하늘을 켜 두면(처음부터 켜짐) 같은 하늘을 켠 다른 방(팀)의 기체가 TCAS · 3D · 레이더 · ATC 에 교통으로, 2D 지도에 콜사인 · 수색 항로(점선)로 보이고 📻 공용 글(빠른 문구 · 직접 적기)을 주고받는다. 코드 · QR 없이 방 목록에서 골라 들어간다.'],
  ['ATC 관제석', '창 위 탭 ATC — 공항(ICAO) · 착륙 활주로를 고르면 ASR(공항 감시 레이더 · 표적 꼬리표: 콜사인 · 고도 · 속도 · 기수)과 PAR(고도 · 방위 정밀 접근 레이더)이 뜬다. 표적을 골라 레이더 포착 · 선회 · 고도 · 속도 · PAR 접근 · 착륙 허가 · 복행을 지시하고, 자동 PAR 유도로 15초마다 GCA 문구를 불러 준다. 👥 TEAM WORK 에 관제사로 들면(ATC 창 위 👥 TEAM 단추) 방의 조종사 · 🌐 같은 하늘의 다른 팀 기체를 관제하고 조종사는 WILCO · UNABLE 로 답한다.'],
  ['진단 기록 — 기능별', '🩺 진단 기록에 삼킨 예외를 기능(파일)별 누적으로 보인다. 10초에 100번 넘게 되풀이되면 "반복 고장 의심" 으로 화면 오류 목록에 남긴다(숨은 고장 찾기).'],
  ['외부 등화(흰수리)', '상부 콘솔과 연동 — POSITION LTS 노브(1~5) · STEADY/OFF/FLASH, ANTI COLLISION LTS UPPER/BOTH/LOWER · DIM/OFF/BRT, NAV · ANTI COLL NORM/IR. 3D 모형(외부 시점 · 3D 지도)에 왼쪽 빨강 · 오른쪽 초록 · 꼬리 흰 위치표시등과 위 · 아래 빨간 충돌방지등(번쩍)이 빛난다. 충돌방지등(BRT)은 위치표시등의 2배 밝기(DIM 은 그 반), DISPLAY 스위치로 DAY 100% · NIGHT 50% · NVG 30%. IR 은 NVG 에서만 보이고, DC 전원이 없으면 꺼진다.'],
  ['창 위 탭 줄', '왼쪽 · 가운데 · 오른쪽 · 아래 창의 탭이 모두 같은 차례다 — 화면 탭(CDU · MAP · UPPER · LOWER · SYSTEM · CONTROL, 왼쪽 창은 PFD · SYSTEM)이 먼저, 오른쪽 끝에 동작 단추(⛶ Cockpit · 분할 · ⊞ 창 배치 · ⧉ POP UP · 📌 Top · ⌂ · ⟳). 화면마다 제 색(어느 줄에서나 같다). 창이 좁으면 줄임말(UPR · LWR · SYS · CTRL)과 기호만 — 이름은 마우스를 올리면 나온다.'],
  ['CONTROL 창', '일반 화면(PC)의 가운데 · 오른쪽 · 아래 창 탭 · Simple 화면 위 막대의 CONTROL — 컬렉티브 · 사이클릭(흰수리) · 컬렉티브(Bell 206 · R22) 그림을 창에 띄우고, 누르면 그대로 조작한다(LDG LT · SRCH LT · COLL TRIM · 4-WAY BEEP · PTT · 스로틀 등).'],
  ['SOUND', '로터 소리 — SOUND 아래 − / + 로 크기(0~100%, 로터 · APU · 엔진 모두). 토크에 따라 크기가 바뀐다. 경고음이 울리면 반으로 줄어든다. 계통 소리도 함께 — APU CONTR ON 뒤 17초 시동 소리 → 작동 소리, PCD IDLE 엔진 시동(시동기 · 점화 딸깍 · 터빈, 약 25초) — 시동이 끝나면 8초에 걸쳐 잦아들며 로터 소리로 바뀐다. APU 는 OFF 하면 곧바로 꺼진다. 로터 소리는 NR 을 따라 — 엔진을 모두 끄면 낮아지며 멎는다. 앱을 열면 SOUND 는 늘 꺼진 채로 시작한다(버튼을 눌러 켠다).'],
  ['🧰 도구', '작은 화면에서는 시나리오 · 환경 · 강평 · 설정 · 도움말이 이 메뉴 하나로 모인다.'],
  ['⚙ 설정', '소리 · RA 콜아웃 · 관제 음성 · 리드백 확인 · 말 빠르기 · 콜사인 · 모든 설정 내보내기/들여오기/초기화.'],
  ['TCAS 교통', 'ENV 교통량 — 둘레에 다른 항공기. TA "Traffic" · RA(흰수리) "Climb/Descend". PFD TCAS 창 · 지도 · 3D 에 보인다.'],
  ['평가', '오토로테이션 착지 · 착수(흰수리 플로트) 를 판정해 강평에 남긴다.'],
];

// ── 🧭 처음 안내 — 이 기종 것 다음에 공통(예전 50-acui.js ㉛ 의 카드) · 보면 localStorage 'tour:<기종>' ──
const HELP_TOUR_COMMON = [
  ['창 고르기', '창 위의 탭(PFD · CDU · MAP · 3D …)을 누르면 그 창에 띄울 화면을 바꿉니다. 고른 배치는 이 기종에 맞춰 기억합니다.'],
  ['분할', '지도 창의 분할 단추로 2 · 3 · 4 분할을 바꿉니다. 창 사이 경계를 끌면 비율이 바뀝니다.'],
  ['SIM · 3D', 'SIM 모드를 켜면 조이스틱(또는 화면 막대)으로 직접 조종합니다. 3D 창의 조종석 ON 으로 1인칭 조종석을 봅니다.'],
];
const HELP_TOUR_AC = {
  aw189: [['흰수리 KUH-1CG', 'GLASS Cockpit — PFD · CDU · SYSTEM(MFD 계통) · UPPER(상부 콘솔) · LOWER(하부 콘솔) 탭이 있습니다. 시동은 UPPER 의 엔진 스위치부터.']],
  b206: [['Bell 206B-3', '아날로그 계기판(PFD 창) · LOWER 탭은 항공전자 스택(GNS 430 · 무전기). CDU 는 없습니다.']],
  r22: [['R22', '단발 아날로그 계기판 — PFD 창에 계기, LOWER 탭에 무전기가 있습니다.']],
  as565: [['AS565MB 팬더', '아날로그 계기판 — 7α · 9α 를 누르면 크게 봅니다. HARPOON 단추로 갑판 고정 · 바퀴 레버 · HYD AUX · L.G. PUMP.'],
          ['팬더 콘솔', 'UPPER 탭 = 오버헤드(엔진 전기 제어반 · 조명 노브) · LOWER 탭 = 실기 배치 하부 콘솔(GPS 2101 · ARC-210 · HF · AFCS · W&B · 차단기 — 기기를 누르면 크게, ◀ 전체 콘솔로 돌아옴) · ARC-210 탭.']],
  ka32: [['KA-32', '동축 반전 로터(꼬리로터 없음) — PFD 창에 사진 배치 계기판: 기장 · 부조종사 아날로그 계기(속도 km/h · 고도 m · 승강 m/s) · 가운데 EFIS PFD · 엔진 막대 화면.'],
         ['KA-32 콘솔', 'CDU · UPPER · LOWER 는 아직 흰수리 것을 씁니다(시동은 UPPER 의 엔진 스위치부터). 사진 배치 콘솔은 차례로 넣습니다.']],
  s92: [['S-92A', 'GLASS Cockpit — 조종석에 DU 다섯(PFD · MFD · 가운데 EICAS) · 차양의 주경고 · 주의등 · 가운데 소화 T 손잡이 · 예비 계기. 비행 모델 · CDU · 계통은 흰수리와 같습니다.'],
         ['S-92 콘솔', 'UPPER 탭 = 오버헤드(외부 등 · 방빙 · 전원 · 연료 · 유압 · 엔진 레버 OFF/STOP/IDLE/FLY · 로터 브레이크) · LOWER 탭 = 센터 페디스털(AFCS · 무전 · 표시 조절 · FMS · 착륙장치 손잡이)과 사이드 콘솔 — 판을 누르면 크게, ◀ 로 돌아옵니다.']],
  cn235: [['CN-235', '고정익 — CENTER · GLARE · OVHD · PED 탭 · ARC-210 탭(V/U1 · V/U2). 요크와 스로틀로 조종합니다.']],
};
// ── 🆕 새 기능 카드(예전 58-help-qr.js ⑰) — { 키: [제목, [할 일 …]] } ──
const HELP_CARDS = {
  spat: ['🔎 해상 수색 패턴', ['ES 확대 사각형 — 기준점이 정확할 때 · S, S, 2S, 2S … 오른쪽으로 넓혀 간다', 'PS 평행 탐색 — 넓은 구역 · VS 섹터 — 작은 구역을 120°씩 세 번', '탐색 조건을 고르면 간격 · 고도 · 속도가 권고값으로 · 야간은 좁고 낮게', '🗺 지도에 보기 → ✈ 비행계획에 깔기(ES00 …) — NAV 로 따라 난다']],
  drop: ['🪂 투하 — CARP', ['투하물과 목표(요구조자 · 기준점)를 고른다', '맞바람으로 낮게 · 천천히 지나가며 노란 CARP 원을 향한다', '초록 ▼ DROP 이 깜박이면 투하 — 바람에 밀려 목표 근처에 떨어진다', '착수하면 목표에서 빗나간 거리를 알려 준다']],
  hoist: ['🪝 호이스트', ['SAR CONTROL ▲▼ 로 케이블을 풀고 감는다', '아래 띠의 운용사 콜아웃(Forward · Right · Hook down · Steady)대로 기체를 옮긴다', '고리는 진자 — 급히 움직이면 흔들린다(hook swinging) · 부드럽게', '높이 10ft · 반경 10m 안에 20초면 결속 → 감아 올린다(85kg 이 무게에 더해진다)']],
  lso: ['🚢 함정 착함 신호(LSO)', ['착함 원 400m · 갑판 위 300ft 안에서 3D 화면 오른쪽 위에 신호', 'COME ON → 앞/뒤 · 왼/오른 → MOVE DOWN → LAND', '갑판 요동이 한계(롤 6° · 피치 3°)를 넘으면 HOVER · 60ft 아래면 WAVE OFF(빨강)', '팬더는 HARPOON 을 ARMED 로 — 갑판에 닿으면 걸린다']],
  pansys: ['🚁 팬더 계통', ['하부 콘솔 — 기기(판)를 손가락으로 누르면 그 기기가 크게 · ◀ 전체 콘솔(Esc)로 돌아온다', '교범대로 — 연료 패널 FUEL TEST · FUEL JET(덮개) · EMERG FLOAT AUT(90kt) · CDV 155 CPL/F-D COLL·CYCL · CHECK · UPPER 전기 관리 패널 · FADEC MEM ▶', '하부 콘솔 W&B(오른쪽 위 빈 상자 자리) — 승무원 · 승객 · 화물 → 총중량 · 무게중심', 'BREAKER PANEL 5α — 당기면 그 장비가 꺼진다', '연료 — 앞(엔진1) · 뒤(엔진2) 묶음 · 비면 TRANSFER 를 연다', '계기판 7α · 9α 를 누르면 크게 · HARPOON 단추로 갑판 고정']],
  touch: ['📱 휴대폰 · 태블릿', ['계기판을 두 손가락으로 벌리면 크게(최대 4배) · 한 손가락으로 옮긴다', '두 번 톡 — 원래대로', '좁은 세로 화면은 처음 2분할로 열린다']],
  layout: ['🪟 기종별 창 배치', ['분할 · 창마다 고른 화면 · 비율을 기종마다 기억한다', '⚙ 설정 → 화면 → 이 기종 창 배치 처음으로']],
  cdu715: ['📻 CDU 무전(교범 7.15)', ['CNS 막대 — MIC 를 누르면 송신 COM1 ⇄ COM2 · MON 은 다른 COM 듣기 · 대기 주파수를 누르면 COM STBY 창',
    '활성 초록 · 노브로 맞추는 대기 연청록 · 스켈치를 끄면 흰 RX · 송신 중 TX(PFD 오른쪽 위 COM 칸도 같다)',
    'COM STBY 창 🔍 Find — Recent · Nearest · Flight Plan · Favorite / Airport INFO 주파수 → Load Frequency(Active · Standby · Add to Favorites)',
    '버튼 막대 ✉ MSG — 알림(Notifications) · ▲▼ 화면 넘기기 · XPDR 코드는 넷째 숫자 1.5 초 뒤 저절로 입력 · Utilities → Setup → Avionics Settings',
    '조종석 ON — 하부 콘솔 왼쪽 CDU 는 MFD1, 오른쪽(기장석) CDU 는 MFD2 화면을 고른다 · 칸이나 MFD 를 누르면 그쪽 CDU · 창 모드(PC)는 기장석 것',
    'MFD2 · SYSTEM 창은 엔진 계기 띠가 오른쪽(MFD1 은 왼쪽) · Map 은 HALF 반쪽 · 조종석 SYSTEM 창에도 움직이는 지도 · 조종석에서 CDU 홈의 MAP 은 그 CDU 의 MFD 에 Map']],
};
// ── 📰 새 소식(관리 17) — [날짜, 제목, [바뀐 것 …]] 새것부터 · 사용자 눈에 띄는 변화를 머지할 때 맨 위에 한 줄 더한다 ──
//   아직 안 본 소식이 있으면 앱을 켤 때 한 번 알린다(알림 줄 · 🆕 탭에 점) · 🆕 탭을 열면 본 것으로(localStorage newsSeen — 날짜) · 처음 쓰는 기기는 조용히 본 것으로
const HELP_NEWS = [
  ['2026-12-30', 'PFD — ALT 가 걸린 채 고른 ALT.A 목표도 보입니다', [
    'ALT 가 걸린 채 ALT.A 노브로 다른 목표 고도를 고르면 PFD 고도계 위 칸 첫 줄에 ALT.A 목표 · 둘째 줄에 지금 지키는 ALT 기준 고도가 함께 나옵니다 — 종전엔 ALT 기준만 보여 고른 값은 FCP 노브 아래에서만 보였습니다',
    '고도계 테이프 왼쪽에 ALT.A 목표를 속 빈 하늘색 삼각형으로 표시합니다(테이프 밖이면 위 · 아래 끝) · 둘이 같으면(50ft 안) 예전처럼 ALT 한 줄 + VS 입니다']],
  ['2026-12-28', 'NAV — 90° 로 급히 다가가도 저절로 결합', [
    'NAV 를 무장하고 HDG 로 코스에 90° 처럼 가파르게 다가가도 RNP 안에 들면 저절로 결합해 45° 인터셉트로 돌아 들어가 코스에 눕습니다 — 종전엔 기수가 코스와 50° 를 넘으면 결합하지 않았습니다',
    '빠르게 날아 표준선회로 코스에 눕는 데 드는 옆거리가 RNP 보다 넓으면 그 거리에서 미리 결합해 코스를 넘어가지 않습니다 · 코스에서 멀어지는 쪽이나 반대 방향으로는 결합하지 않습니다']],
  ['2026-12-28', 'NAV 무장(ARM) → 결합(ENGAGE)이 제대로 됩니다', [
    'NAV 를 무장해 두면 목표 항로점으로 가는 코스선에서 좌우 50° 안으로 다가가고 RNP 안에 들 때 저절로 결합합니다 — 레그를 코스 밖에서 활성화했을 때 CRS 가 레그 코스와 어긋나 결합하지 않던 것을 고쳤습니다',
    '기준은 지금 날고 있는 레그(코스선) 그 자체의 방향입니다 — DME 아크는 그 자리의 접선, B/C(LOC)는 반대 방향']],
  ['2026-12-27', 'S-92 BC(백코스)는 LOC 에서만 걸립니다', [
    'S-92 MSP APP → BC — VOR 이 들어 있으면 걸지 않고 알려 줍니다(팬더 · CN-235 와 같게 · 실기와 같게). VOR 로 반대 방향을 날 때는 CRS 를 가려는 방향으로 맞추고 VAP 를 거십시오',
    'BC 가 걸린 채 NAV 를 VOR 로 바꿔 넣어도 코스를 뒤집어 따라가지 않습니다']],
  ['2026-12-18', '앱이 더 가볍게 열립니다 — 소리는 쓰는 기종 것만 · 항공 자료 확인 알림', [
    '처음 설치할 때 여덟 기종의 소리(약 1.4MB)를 모두 받지 않습니다 — 앱이 뜬 뒤 쉬는 틈에 지금 기종 소리 · APU · PA 만 받아 두어, 한 번 연 기종은 인터넷 없이도 소리가 납니다(다른 기종까지 미리 받으려면 🩺 진단 기록 → 오프라인 준비)',
    '🧰 도구 → 📚 항공 자료 · 고지 — 이번 AIRAC 주기에 AIP 와 맞춰 보지 않은 자료가 있으면 메뉴에 ⚠ 수가 붙습니다',
    '도움말 · TEAM WORK · CDU AUDIO 코드를 나눠 파일이 가벼워졌습니다(쓰는 법은 그대로)']],
  ['2026-12-18', '🧊 입체 기체 — 방빙 · 제빙 계통', [
    '🔧 MAINTENANCE 🏥 기체 건강 입체 그림에 🧊 방빙 계통 단추 — 시뮬레이터 흰수리 방 · 제빙 6계통대로 엔진 방빙(블리드 → AISBV → 엔진 앞), 공기흡입구 히터매트 · 윈드실드 · 피토 · 와이어 커터 히터 배선, 로터 블레이드 제빙(제어기 → 슬립링 → 주로터 · 꼬리로터 날개 가열 매트), 착빙 탐지기를 색으로 나눠 보입니다.',
    '자리를 누르면 교범 FLM 1.8 · CAS 한계가 나옵니다 — FADEC 자동 차단 15 °C · T1 13 °C, INLET A/I 112 °C, 블레이드 제빙 PBIT · 외기 4 °C, 착빙 강도 T · L · M 등(HUMS 자료에는 없어 판정 색은 없습니다).',
  ]],
  ['2026-12-18', '❄ 입체 기체 — 공조 계통 덕트 · 배관', [
    '🔧 MAINTENANCE 🏥 기체 건강 입체 그림에 ❄ 공조 계통 단추 — 시뮬레이터 흰수리 ECS 대로 엔진 · APU 블리드 공기(AIR SOUR) → ECS 혼합 · 송풍 장치 → 조종실 · 객실 덕트, 냉방 냉매 배관(압축기 → 앞 응축기 → 조종실 뒤 증발기), 바깥 공기 흡입 · 실내 공기 되돌림(AIR SEL)을 색으로 나눠 보입니다.',
    '압축기 · 증발기(냉방장치 주의등) · ECS FAN · 블리드 자리 — 누르면 교범 FLM 5.27 · 3.12.11 한계(증발기 4 °C · 냉매 2.0 bar 정지 등)가 나옵니다.',
  ]],
  ['2026-12-18', '⛽ 입체 기체 — 연료 계통 배관', [
    '🔧 MAINTENANCE 🏥 기체 건강에서 ⛽ 연료 카드를 고르면 시뮬레이터 흰수리 연료 계통대로 배관이 보입니다 — 집합 탱크 승압 펌프 BP1 · BP2 → 차단 밸브 MFSOV → 엔진, 교차공급 밸브(X-FEED), 주 탱크 이송 펌프(XFER · FWD ↔ AFT), F5 → AFT, EXT AUX → 주 탱크.',
    '연료 셀은 비쳐 보이게 그려 안쪽 배관이 보입니다 — 공급 라인 압력(F/L PRES) · X-FEED · XFER 센서 자리와 셀마다 급유량 · 저연료 · 이송 한계를 누르면 볼 수 있습니다.',
  ]],
  ['2026-12-18', '⚡ 입체 기체 — 전기 계통 배선', [
    '🔧 MAINTENANCE 🏥 기체 건강 입체 그림에 ⚡ 전기 계통 단추 — 시뮬레이터 흰수리 전기 계통대로 GEN 1 · 2(MGB 구동) → GCU → AC 버스(AC-BTC) → TRU 1 · 2 → DC 버스(DC BTC), 배터리 → BATT BUS, APU GEN · 지상 전원(AC GPU), AC-ESS BUS 2 → 비상 유압 펌프 배선을 AC · DC · 배터리 색으로 나눠 보입니다.',
    '발전기 · TRU · 배터리 · 버스 · APU GEN · GPU 자리 — 누르면 시뮬레이터 CAS · EIS 한계와 GCU 보호값이 나옵니다(HUMS 자료에는 전기가 없어 판정 색은 없습니다).',
  ]],
  ['2026-12-18', '💧 입체 기체 — 유압 계통 배관', [
    '🔧 MAINTENANCE 🏥 기체 건강 입체 그림에 💧 유압 계통 단추 — 시뮬레이터 흰수리 계통대로 1 · 2번 유압 계통(저장조 → AGB 펌프 → LDIS 모듈 → 메인로터 서보 3개 · 꼬리로터 액추에이터)과 비상 펌프 · 휠 브레이크 배관을 색으로 나눠 보입니다.',
    '펌프 압력 · 저장조 유량 · 유압유 온도 · 비상 펌프 · 서보 센서 자리 — 누르면 시뮬레이터 CAS 한계가 나옵니다(HUMS 자료에는 유압이 없어 판정 색은 없습니다).',
  ]],
  ['2026-12-18', '🛢 입체 기체 — 오일 계통 배관', [
    '🏥 기체 건강에서 🛢 오일 카드를 고르면 시뮬레이터 흰수리 계통대로 오일 배관이 보입니다 — MGB 메인 · 비상 펌프 → 필터 → 오일 냉각기(냉각 팬) → 기어 · 베어링 분사, 엔진 1 · 2 오일 탱크 → 필터 → 냉각기 → 베어링.',
    'MGB 압력(MAIN P · EM P · TOT P) · MGB · IGB · TGB 오일 온도 · APU 오일 센서 자리 — 누르면 시뮬레이터 CAS 한계가 나옵니다(HUMS 자료에는 없는 센서).',
    '계통을 고르면 센서가 몰린 곳으로 다가갑니다(멀리 떨어진 센서는 ⤢ 로).',
  ]],
  ['2026-12-17', '🎛 FCP 아랫줄 ① FLY/PAUSE · ③ G/A', [
    'FCP SIMPLE 아랫줄 첫째 빈칸이 FLY/PAUSE(시뮬 시작 · 멈춤), 셋째 빈칸이 G/A(복행 · SIM 모드)가 됐습니다 — 글자가 보이고, 날고 있을 때 · 복행 중일 때 칸이 켜집니다.',
    '직접 만든 FCP 패널(아두이노)의 아랫줄 ① · ③ 버튼도 같은 기능입니다 — 패널 코드를 다시 올리지 않아도 됩니다.',
  ]],
  ['2026-12-17', '🎓 평가 기능 — 시드 재현 · 강평 지점에서 다시 비행 · 평가 한 장', [
    '🎬 시나리오 창에 🎲 시드 — 같은 시나리오 · 같은 시드면 돌풍 · 난류 · 고장 시각 · 뇌우 · 교통이 똑같이 나옵니다(교육생끼리 같은 조건 · 시나리오 저장에 함께 담김).',
    '강평 창 · 3D 다시 보기에 ✈ 여기서 다시 비행 — 고른 순간의 자리 · 자세 · 속도 · 바람 · 기상 · 계기/꼬리로터 고장 · 엔진 스위치 그대로 다시 날고 기록을 이어 적습니다(잘리는 원본은 저장한 비행에 남김).',
    '📒 기록부 — 올릴 때 강평 비행도 저장해 잇고, 줄마다 📄 한 장(시나리오 · 시드 · 판정 · 채점 · 항적 · 사건 · 서명 — 인쇄 → PDF) · 강평 열기.',
    '📚 항공 자료 창에 공역 · 항로 자료끼리 대조 줄(경유점 좌표 · 공역 다각형) — AIP ENR 원문 대조는 따로입니다.',
    'AIRAC 2026-11-25 차트에 ILS · LOC 절차가 없는 활주로(무안 01/19 — 철회 · 광주 04R · 김해 36R · 사천 24R · 청주 24L)는 접근 자동 튜닝에서 빼고 NAV 목록에 \'절차 없음\'을 붙였습니다.',
  ]],
  ['2026-12-17', '🛡 안정화 — 비행 상태 감시 · 조이스틱 재연결 · 지도 예비 서버', [
    '비행 계산 값이 깨지면(NaN · 발산) 0.5초 전 정상 상태로 되돌리고 알립니다 — 계기 · 지도가 굳지 않습니다(🩺 진단에 횟수).',
    '조이스틱이 빠지면 컬렉티브는 그 자리에 두고, 사이클릭 · 페달은 2초 버틴 뒤 1초에 걸쳐 중립으로 — 다시 꽂으면 1초에 걸쳐 부드럽게 이어받습니다.',
    '위성 · 지도 타일 서버가 안 되면 같은 사진을 내는 다른 주소로 한 번 더 받고, 그래도 못 받은 3D 위성 칸은 위 단계 사진으로 메웠다가 30초 뒤 다시 받습니다.',
    '그래픽 문맥을 자꾸 잃으면(GPU 메모리 모자람) 보조 3D 화면(EO/IR · 전탐석 · 호이스트) 해상도부터 단계적으로 낮춰 본 화면을 지킵니다.',
  ]],
  ['2026-12-17', '🚁 입체 기체 — 계통을 고르면 그 부위 · 센서가 보입니다', [
    '🏥 기체 건강 · 🌀 로터 · 구동계(구동계 지도)에 흰수리 입체 그림 — 끌어서 돌리기 · 휠로 확대 · 입체 · 옆 · 위 · 앞 · 뒤 보기.',
    '계통 카드를 고르면 그 계통의 부위(엔진 · 기어박스 · 구동축 행어 · 로터 등)가 밝아지고 카메라가 다가갑니다 — 진동 가속도계 24곳 · 엔진 TOT · NG · NP · 연료 흐름 · 오일 · 연료량 탐침 · 피토 · 전파 고도 · HUMS DAU · 착륙 장치 · 콜렉티브 자리를 판정 색으로.',
    '센서 점이나 목록을 누르면 그 센서의 지표 · 판정 · 까닭이 나오고, 걸린 센서가 있는 계통으로 바로 넘어갑니다.',
    '기체 모양은 시뮬레이터의 흰수리 3D 모형 그대로(주로터 4날개 · 왼쪽 수평 꼬리날개 · 오른쪽 꼬리로터 · 해경 도색) · 연료 셀은 연료 계통 화면 배치대로(FWD · FT1 · FT2 · AFT · F5 · EXT AUX1 · 2).',
  ]],
  ['2026-12-16', '📚 항공 자료 확인일 · 라이브러리 새 판', [
    '🧰 → 📚 항공 자료 표 — 비행장 VOR · ILS 주파수와 로컬라이저(LOC) 표지소를 AIRAC 2026-11-25 접근 차트와 맞춰 확인일을 적었습니다(맞춘 곳 · 못 맞춘 곳은 개정판 칸에).',
    '병원 헬기장 · 바다 장애물 · 활주로 끝점처럼 AIP 가 아닌 공개 자료는 \'공개 자료 · 주기 점검 없음\'으로 보여, AIRAC 이 바뀔 때 알림에서 빠집니다.',
    '3D 지도(MapLibre 5.24.2) · ZIP(JSZip 3.10.2) · 바람 입자 · QR 라이브러리를 새 판으로 올렸습니다 — 쓰는 법은 그대로입니다.',
  ]],
  ['2026-12-16', '🏥 기체 건강 · 🔬 계통 분석 · 🌀 로터 · 구동계 — HUMS 분석 20가지', [
    '🔧 MAINTENANCE 에 새 탭 셋 — 쌓인 비행으로 보므로 비행을 열지 않아도 됩니다(호기 · 기간을 고르면 모든 그림이 같이 바뀜).',
    '🏥 기체 건강: 엔진 1 · 2 · 주로터 · 꼬리로터 · 구동계 · 오일 · 연료 · 센서 · HUMS · 기체 계통마다 🟢🟡🟠🔴 카드(작은 추세 그림 · 까닭) · 호기 × 계통 지도 · 이상 달력 · 평소와 다른 비행(이상 점수) · 🔧 정비 기록(모든 추세 그림에 세로선 · 정비 앞뒤 5비행 견줌).',
    '🔬 계통 분석: 한계 도달 예측 · 1 · 2번 엔진 짝 비교 · 시동 품질 · 정지 런다운 · 가속 응답 · 오일 압력 · 온도 · 연료량 대 연료 흐름 · TQ · TOT 사용 시간 · 센서 교차 점검(T1 · P0 · NP ↔ NR · 전파 고도) · 필요 동력 · 리깅 · 착지 강하율 · HUMS 반복 결함.',
    '🌀 로터 · 구동계: 1R · 1T 극좌표 추세 · 블레이드별 트랙 · 래그 · 구동계 지도(행어 1~6 · IGB · TGB) · 기어박스 지표 행렬 · 진동 대 비행 조건 · 진단 길잡이(의심 부위 · 확인할 것).',
    '예전에 저장한 비행은 🔄 저장한 비행 다시 분석으로 새 분석 값을 채웁니다. 판정은 정비 참고용입니다 — 정비 판단은 교범 · 정비 기록 · HUMS 지상국으로 합니다.']],
  ['2026-12-16', '⟳ 차트 회전', [
    'CDU CHARTS 의 PDF 차트 위 막대에 ⟳ 단추가 생겼습니다 — 누를 때마다 시계 방향으로 90°씩 돌아가 가로로 눕힌 차트도 세워 볼 수 있습니다.',
    '돌린 각도는 차트의 쪽마다 기억해, 다음에 열어도 세워진 채로 나옵니다(네 번 누르면 제자리).',
    '📍 현재 위치 표시와 위치 맞춤은 돌려도 그대로 맞고, 돌린 화면에서 찍은 보정점도 바르게 저장됩니다.']],
  ['2026-12-15', '📱 기기 분리 — 느린 PC 에서도 화면이 멈추지 않게', [
    '차트(PDF)를 기기에 띄웠다 닫으면, 바쁜 PC 에서 기기 화면이 차트에 멈춰 CDU 로 돌아오지 않던 것을 고쳤습니다 — PC 가 그림을 보내는 속도를 맞추고, 기기는 PC 와 화면이 어긋나면 스스로 다시 받습니다.']],
  ['2026-12-15', '🧭 NAV 소스 — 로컬라이저면 LOC', [
    'PFD 소프트키 Active NAV(S-92 NAV SRC)가 로컬라이저(ILS · LOC)를 맞춰도 VOR1 로 나오던 것을 고쳤습니다 — 이제 LOC1 · LOC2 로 나오고, 함정 TACAN 이면 TCN1 · TCN2 입니다.']],
  ['2026-12-15', '🔊 EGPWS · 콜아웃이 늘 영어로', [
    'Edge 등의 \'다국어(Multilingual)\' 목소리가 "Caution terrain" · "Terrain, terrain, pull up" 을 프랑스어로 읽던 것을 고쳤습니다 — 자동 목소리는 이제 영어 전용 목소리를 고릅니다.',
    '⚙ 설정 → 관제 목소리 목록에서 다국어 목소리에는 ⚠ 표시가 붙습니다(직접 고르면 경보를 다른 말로 읽을 수 있음).']],
  ['2026-12-15', '📁 HUMS 폴더 열기 — 하위 폴더까지 한 번에', [
    '🔧 MAINTENANCE 위쪽의 📁 폴더 열기로 연도 · 날짜별로 모아 둔 HUMS 폴더를 하나 고르면, 그 아래 하위 폴더의 HUMS(MFLIT · IDENT · INDEX · 진동 · zip)까지 모두 읽습니다 — 파일을 일일이 고르지 않아도 됩니다.',
    '폴더를 창에 끌어 놓아도 같습니다 · 폴더(HUMS 내려받기 하나)마다 한 비행 묶음으로 나눠 몇 묶음씩 차례로 읽고 저장합니다(HUMS 가 아닌 파일은 읽지 않음).',
    '기록 비밀번호는 한 번만 묻고, 이미 저장한 비행이 있으면 한 번 물어 나머지에도 같은 답(덮어쓰기 · 건너뛰기)을 씁니다 — 새 달 자료를 더한 뒤 연도 폴더를 다시 열어도 새 비행만 쌓입니다.']],
  ['2026-12-14', '🔧 HUMS 분석 — 📊 진동 추세 · ⇆ 2분할 비교 · 누적 관리 · 🛟 자동 보관본', [
    '📊 진동 추세 탭 — 비행을 열지 않아도 쌓인 비행의 진동 요약으로 호기마다 진동 센서 24개의 변화(기준 대비 · 10비행당 기울기 · 판정)를 봅니다 · 센서를 누르면 항목마다 꺾은선과 표 · 변화 큰 항목을 따로 모읍니다.',
    '⇆ 2분할 — 📉 엔진 추세 · 📊 진동 추세를 두 호기 나란히 봅니다(같은 세로 눈금 · 고른 센서 · 항목 · 체제 · 기간 · 토크 띠도 함께).',
    '📉 엔진 추세를 상한 없이 쌓습니다(예전에는 모든 호기를 합쳐 최근 400 비행) — 이 기기 보관함에 있던 비행 · 빠졌던 진동 요약도 다시 채웁니다 · 비행시간 반영 기록도 상한 없음.',
    '✏ 호기 이름 바꾸기 — 호기 칸에 새 이름을 적고 두 번 누르면 엔진 추세 · 보관함 · 기록 폴더 · 비행시간 누계 · 평가가 새 이름으로 옮겨 갑니다.',
    '이미 저장한 비행을 다시 열면 덮어쓸지 묻습니다 · 📅 지난 날 \'이 날 모두 열기\' 가 빈 화면이 되던 것을 고쳤습니다 · 비행마다 보는 탭 위에 고른 비행의 날짜 · 시각 · 호기.',
    '🛟 자동 보관본 — 앱이 업데이트되면 새 판이 자료를 읽기 전에, 그리고 하루 한 번 HUMS 자료를 이 기기에 담아 둡니다 · 🗂 보고 · 자료 탭에서 되살립니다.']],
  ['2026-12-14', '🔧 HUMS 분석 — 🔒 기록 비밀번호 · ☑ 골라 지우기 · 🌐 비행시간 웹에 남기기', [
    'HUMS 를 열 때 기록 비밀번호를 넣습니다(처음 한 번은 두 번 넣어 정함) — 저장한 비행 기록은 그 비밀번호를 알아야 지웁니다(보기 · 열기는 그대로 · 그만두면 보기만 하고 저장하지 않음)',
    '📅 기록 조회의 그날 비행 목록에 ☑ 가 생겼습니다 — 맨 위 ☑ 로 모두 고르고 🗑 고른 것 지우기 한 번(비밀번호 한 번)으로 함께 지웁니다 · 🔑 비밀번호 바꾸기',
    '📅 기록 조회 맨 위에 ⏱ 호기별 비행시간 · 잔여(OH · FH · Landing · 가장 급한 점검) — 🌐 웹에 남기기를 켜고 공유 비밀번호를 넣으면, 다른 기기 · 컴퓨터에서도 같은 비밀번호로 봅니다',
    '웹에는 비행시간 표만 공유 비밀번호로 암호화해 남깁니다(HUMS 자료 · 위치는 보내지 않음) · 공용 중계라 늘 남는다고 장담하지 못하니 기기마다 받은 값도 그 기기에 남습니다',
  ]],
  ['2026-12-14', '🔧 HUMS 분석 — 자료를 이 기기에 날짜별로 계속 저장 · 📅 기록 조회', [
    'HUMS 를 열면 비행마다 자료 전체가 이 기기에 저절로 저장됩니다 — 💾 기록 저장을 누르지 않아도 되고, 엔진 추세에도 바로 들어갑니다',
    '크롬 · 엣지(PC)에서 기록 폴더를 골라 두면 그 폴더에도 호기/날짜/ 폴더로 나눠 요약(.json)과 자료(.hums.gz)가 남습니다 — 태블릿 · 사파리는 브라우저 저장소에 둡니다',
    '🔧 MAINTENANCE 로 다시 들어오면 저장소와 기록 폴더를 다시 잇고, 첫 화면에 저장된 비행 카드가 떠 마지막 날 비행을 바로 엽니다',
    '새 탭 📅 기록 조회 — 호기를 고르고 달력에서 ✈ 표시 날을 누르면 그날 비행 목록 · 📂 열기(모든 탭이 그대로) · 🗑 지우기(두 번 눌러)',
    '자료는 이 기기 안에만 두고 어디로도 보내지 않습니다',
  ]],
  ['2026-12-14', '🔧 HUMS 분석 — 기종 아래 호기 목록(여러 대 따로 관리)', [
    '기종 줄 바로 아래에 호기 줄이 생겼습니다 — 흰수리는 처음에 KCG B521 ~ B528 여덟 대, 다른 기종은 빈 목록에서 시작합니다',
    '호기를 고른 뒤 HUMS 를 열면 그 호기 기록으로 들어갑니다(파일 안 IDENT 표시는 따로 남김) — 비행 고르기 · 엔진 추세 · 비행시간 · 기간 요약이 고른 호기 것만 봅니다',
    '새 호기는 칸에 적고 Enter 나 ＋ 추가 · 빼기는 두 번 눌러야 하고, 빼도 저장한 기록은 그대로 남습니다 · 호기 목록은 이 기기에 기억되고 💾 백업에도 함께 들어갑니다',
  ]],
  ['2026-12-13', '새 기종 500MD Defender — 접이식 MFD 두 대 조종석 · 알 모양 3D 모형', [
    '시작 화면에서 500MD 를 고르면 육군 500MD Defender(단발 터빈)로 납니다 — 비행 · 시동 · 연료는 Bell 206 과 같은 방식, 성능은 공개 제원 근사(VNE 152kt · 최대 3,000lb)',
    '조종석은 접이식 MFD 두 대(기장 오른쪽 · 부조종사 왼쪽)와 가운데 예비 아날로그 계기 — MFD 단추로 PFD · ENG · NAV · SYS 화면을 고르고 SWAP 으로 바꾸며, 위 경첩 나사로 접고 폅니다',
    '3D 모형 — 알 모양 동체 · T 꼬리 · 5날개 주로터 · 올리브 도색(코드로 새로 그림)']],
  ['2026-12-13', 'SIM — Bell 206 · R22 SAS 없음(흰수리 AP OFF 의 20% 불안정성) · 사이클릭 한계 경고문 없앰', [
    'Bell 206 · R22 는 AFCS · SAS 가 없어 늘 자세가 제자리에 서지 않습니다 — 흰수리 AP OFF 보다 훨씬 천천히(벗어나는 빠르기 · 흔들림 20%) 피치 · 롤이 흘러가니 손으로 가볍게 계속 잡아 주세요',
    '사이클릭 끝에 닿을 때 뜨던 CYCLIC FWD · AFT LIMIT(PFD) · 「CYCLIC 여유 없음」 알림을 없앴습니다 — 무게중심 · 배풍에 따라 속도가 막히는 것은 그대로입니다']],
  ['2026-12-13', 'SIM — AP OFF 불안정성 2배(피치 · 롤) — 흰수리 · S-92 · 팬더', [
    'AP1 · AP2(팬더 LANE 1 · 2)를 모두 끄면 자세가 벗어나는 빠르기와 흔들림을 처음의 2배로 키웠습니다(4배로 타 보고 그 50% 로 줄임) — 조종간을 놓으면 몇 초 안에 피치 · 롤이 눈에 띄게 벗어납니다 · 손으로 계속 잡아 주세요(값은 TUNE.aeroAc unP · unR)']],
  ['2026-12-13', 'SIM — AP1 · AP2 주 · 예비 · 둘 다 끄면 AP OFF(안정 증대 없음) — 흰수리 · S-92 · 팬더', [
    'AP1 · AP2(팬더 LANE 1 · 2)는 주 · 예비 — 하나만 켜져 있어도 상위모드 · 자세 유지를 모두 씁니다(CAS 1 APM OFF 만)',
    '둘 다 끄면(AP FAST CUT · AFCAU AP1 · AP2 OFF) SAS 로 내려가지 않고 AP OFF — 조종간을 놓으면 자세가 제자리에 서지 않고 조금씩 벗어나 커집니다 · 기수도 이리저리 돕니다 · 손으로 계속 잡아 주세요',
    '흰수리 PFD FMA 세 칸은 SAS 가 아니라 황색 OFF · AP 를 하나라도 다시 켜면 2초 안에 안정됩니다']],
  ['2026-12-13', 'SIM — Bell 206 · R22 속도 출렁임 줄임(팬더 조종감)', [
    'Bell 206 · R22 는 AFCS 가 없어 조종간을 놓으면 장주기 피치 진동으로 속도가 크게 오르내렸습니다 — 이제 팬더처럼 자세를 놓으면 그 속도로 곧게 돌아옵니다(흰수리 · S-92 는 AP OFF 일 때 그대로)']],
  ['2026-12-13', 'SIM — 마스트 범핑 · VRS 뺌', ['VFR 조작에 이상 현상을 일으키던 저중력(Low-G) · 마스트 범핑과 VRS(정착 강하 · VORTEX RING) 의 조작 영향 · 경고 · 회복 평가를 뺐습니다. LTE · 꼬리로터 고장은 그대로입니다.']],
  ['2026-12-13', '시뮬레이터 보완 17가지 — 엔진 과도 · 연료 불균형 · 고정 박자 · HIFR · 헬기장 · 장애물 · 윈드시어 · 구름층 · 밤하늘 · 눈부심 · 후류 · BVI · SVS · 공항 교통 · 진동 · 바깥 창 · 로터', [
    '① 토크를 빨리 올리면 FADEC 가속 한계로 따라가고 NG 가 늦게 오르며 TGT 가 잠깐 넘칩니다 · ② 연료가 한쪽으로 쏠리면(S-92 · KA-32 · 팬더) 무거운 쪽으로 기울고 PFD 에 LAT CG 알림 · ⑥ SIM 물리는 화면 빠르기와 상관없이 1/60초 걸음',
    '⑧ ⛵ SHIP 메뉴 HIFR — 비행갑판 옆(가운데선 12~35m · 갑판 위 15~60ft)에 25초 머물면 호스 연결 · 급유 · 벗어나면 BREAKAWAY · ⑪ CDU Nearest → Helipad(병원 헬기장) · ⑫ Obstacle(풍력 단지 · 바다 다리 주탑 · 항만 크레인 — 3D · 지도 · 밤 붉은 불빛 · 낮게 다가가면 OBSTACLE 알림 · 자리는 대략)',
    '⑬ 🎬 시나리오 → 윈드시어 — 앞 1.5NM 마이크로버스트(맞바람 늘었다 뒷바람 · 하강기류 · WINDSHEAR) · 뇌우 셀 곁에도 생깁니다 · ⑰ 큰 기체 뒤 · 아래에 들면 후류로 구르고 흔들립니다(기종 무게대로)',
    '⑭ METAR 구름 여러 층(FEW · SCT · BKN · OVC)을 3D 하늘에 덩이로 · 덩이 속에 들면 하얗게 · ⑮ 밤 — 별 · 달(실제 위상) · 해안 도시 불빛 · NVG 밝기가 달빛을 따릅니다 · ⑯ 해를 보면 눈부심 · 바다 반짝임',
    '⑱ 강하 중 블레이드 · 와류 간섭(BVI) 철썩 소리 · 다른 항공기 소리가 좌우 자리 · 거리 · 도플러로 · ⑲ 흰수리 PFD 자세계에 SVS 지형(내 고도보다 높으면 빨강 · 500ft 안 주황 — ⚙ 설정에서 끔)',
    '⑳ ⚙ · 🎬 공항 이착륙 교통 — 가까운 공항에 고정익 도착(3° 길) · 출발(상승 · 선회) · TCAS 연습 · ㉖ 게임패드 진동(NR 처짐 · VNE · 난류 · BVI · 착지) · ㉗ ⚙ 바깥 창 — 왼쪽 · 오른쪽 · 발밑 창을 새 창으로(다른 모니터) · ㉚ 로터 — 멈추면 처지고 힘을 쓰면 위로(코닝) · 밤엔 날개 끝 불빛']],
  ['2026-12-13', 'SIM 항공역학 보완 9가지 — 무게 · 무게중심 · 장주기 진동 · 사이클릭 여유 · G · 옆미끄럼 · 로터 관성 · 꼬리로터 · 자동회전 속도 · 지형풍', [
    '⑧ 무거우면 같은 속도에 기수가 들고 가벼우면 숙입니다 · 무게중심이 한계 쪽(가운데 60% 밖)이면 자세가 옮겨 갑니다 · 팬더 · Bell 206 · R22 는 기종 자세 표(순항 속도에 맞춘 연습 값)',
    '⑨ AFCS 없이(AP · SAS 꺼짐 · Bell · R22) 조종간을 놓으면 기수가 20초 안팎 주기로 천천히 출렁이다 가라앉고, 빠를수록 기수가 듭니다 · ⑩ 뒤 무게중심이면 더 일찍 전방 사이클릭이 끝나고(CYCLIC FWD LIMIT) · 앞 무게중심 · 배풍이면 후진이 막힙니다(CYCLIC AFT LIMIT)',
    '⑪ 경사 · 끌어올림의 하중배수를 PFD 에 G 로 보이고, 하중이 늘면 후퇴익 실속이 더 낮은 속도에서 옵니다 · ⑫ 앞으로 날며 페달로 기수를 돌리면 옆미끄럼 — 항력 · 토크가 늘고 상반각 효과로 기웁니다',
    '⑬ 쌍발 정지 뒤 NR 처짐은 기종 로터 관성대로 — 레버를 내리기까지 걸린 시간 · 가장 낮은 NR 로 회복을 판정합니다 · ⑭ NR 이 90% 아래로 처지면 꼬리로터가 약해져 페달이 덜 듣고 로터 반대쪽으로 돕니다',
    '⑮ 자동회전 중 PFD 에 최소 강하 · 최대 활공 속도(맞바람이면 활공 속도가 오릅니다) · 하중이 늘면 NR 이 오릅니다 · ⑰ 바람이 8kt 넘으면 능선 풍하측은 하강기류 · 난류, 풍상측은 상승기류']],
  ['2026-12-13', 'S-92 AFCS — 4축 출렁임 줄임(IAS 속도 되먹임 · ALT 이득 · 사이클릭 멈춤쇠)', ['IAS 가 속도를 보고 자세를 고칩니다 — 돌풍에 흔들린 자세가 그대로 속도 · 고도 · 토크 출렁임으로 번지던 것을 줄였습니다(돌풍 15kt · 느린 화면에서 속도 흔들림 약 14 → 3kt · 토크 25 → 7%)',
    'ALT 가 S-92 의 느린 토크에 맞게 덜 세게(1ft 에 8fpm) · 더 멀리(2.5초) 내다봅니다 · AFCS 가 피치를 쥐고 있으면 조종간 10% 까지는 손 떨림 · 축 치우침으로 보고 무시합니다(더 밀면 손이 들어갑니다)']],
  ['2026-12-13', 'S-92 AFCS — 4축 토크 한계 86%(Vy 이상)', ['컬렉티브가 AFCS 에 결합(ALT · VS · RALT · GS 등 · 4축)되어 있으면 IAS 가 Vy(80kt) 이상일 때 AFCS 가 토크를 86% 위로 올리지 않습니다 — 모자라면 상승이 느려지거나 고도가 조금 빠집니다',
    'Vy 아래 · 한 엔진(OEI) · 손으로 레버를 쓸 때는 이 한계로 막지 않습니다(엔진 · 계기 한계는 그대로)']],
  ['2026-12-13', 'S-92 SAR AFCS — APP1 · APP2 · MOT · ATPT · VHLD · PHLD · CHOV · DPT/GA', ['SAR 접근 — 선(The Line · 2.77ft/kt): 선보다 높으면 속도 지키고 500fpm 강하 · 낮으면 높이 지키고 감속 · 선 위면 1.2kt/s 감속하며 따라 내려감 · APP1 은 80kt · 200ft · APP2 는 지상속도 0 · 호버 높이(50~150ft) 뒤 VHLD(PLUNGE 면 PHLD)',
    'MOT — 누른 자리 표시 · 바람 아래로 80kt · 200ft → 왼쪽 선회 → 바람 안고 최종 · 표적 50m 뒤 · 왼쪽에서 PHLD · ATPT — HOOK(MRK) 이나 FMS 다음 지점까지 1.8kt/s 감속해 표적 위 PHLD(너무 가까우면 안 걸림)',
    '호버 — VHLD(지상속도 앞 50 · 뒤 25 · 옆 25kt · 트림 비프 1kt) · PHLD(멈춘 자리 · PLUNGE 1초) · CHOV(객실 승무원 호버 그립 ±15kt · HOVER 등) · 사이클릭 DPT/GA — 65kt 까지 가속 · 200fpm → GA 80 KIAS · 750fpm',
    'MSP SAR 쪽 셋(SAR APP1 · SAR APP2 · SAR HOV) · PFD FMA 4번째 칸 · HOV 화면(속도 벡터 · 표적 · RA · VREF) · NAV 원천 MOT/ATPT(HOOK · MARK) · HOVER ALTITUDE 음성 경고(컬렉티브 VOICE CNCL) · 사이클릭 트림 해제는 피치만 · 컬렉티브 TRIM REL 은 높이만 넘겨받음']],
].concat(HELP_NEWS_OLD);   // 지난 소식은 31a-help-news.js(큰 파일 나누기)
const newsLatest = () => (HELP_NEWS[0] || [''])[0];
function newsUnseen() { const s = lsGet('newsSeen', '') || ''; return HELP_NEWS.filter(n => n[0] > s); }
// 앱을 켤 때 — 안 본 소식 수(알렸으면) · 처음 쓰는 기기(newsSeen 없음)는 알리지 않고 지금까지를 본 것으로
function newsNotify() {
  if (lsGet('newsSeen', null) === null) { lsSet('newsSeen', newsLatest()); return 0; }
  const L = newsUnseen(); if (!L.length) return 0;
  const tab = document.querySelector('#help-tabs [data-ht="new"]'); if (tab) tab.classList.add('dot');
  uiToast(`🆕 새 소식 ${L.length} — ${L[0][1]} · ❓ 도움말 → 🆕 새 소식에서 봅니다`, '', 6000);
  return L.length;
}
function _newsHtml() {
  const seen = lsGet('newsSeen', '') || '';
  return `<section class="hc-news"><b>📰 새 소식</b>${HELP_NEWS.map(([d, t, L]) =>
    `<div class="hc-news-item${d > seen ? ' new' : ''}"><i>${d}</i> <b>${t}</b><ul>${L.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</section>`;
}
// 카드가 있는 창 — { 카드: [창 그릇, 그 창을 그리는 함수의 걸이] } · 제목 줄(.set-bar)에 ❓ · 처음 열면 한 번 저절로
const HELP_CARD_WINS = { spat: ['spat-wrap', 'spatRender'], drop: ['drop-wrap', 'dropRender'] };

// ── 창 ──
const _help = { tab: 'items', launch: null, launched: null, guide: null };   // launch — 앱을 켤 때 연 탭(그동안 아래 '시작하기' 줄) · launched — 켤 때 무엇을 띄웠나 · guide — 사용 안내 글 읽기(Promise)
const _helpM = appModal('help-overlay', {
  onClose(w) {   // ✕ · 시작하기 · 배경 · Esc 모두 — '다시 보지 않기'는 켤 때 띄운 사용 안내에서만
    if (_help.launch === 'guide' && document.getElementById('help-dontshow')?.checked) lsSet('helpDismissed', HELP_VERSION);
    _help.launch = null; w.classList.remove('launch');
  },
});
function _helpShell() {
  const w = _helpM.el();
  if (w.firstElementChild) return w;
  w.innerHTML = `<div id="help-panel" role="dialog" aria-modal="true" aria-label="도움말">
    <div id="help-head"><span>✈ Flight Simulator 도움말</span><button data-act="closeHelp" title="닫기">✕</button></div>
    <div id="help-tabs" role="tablist">${HELP_TABS.map(([k, l]) => `<button type="button" role="tab" data-ht="${k}" data-act="helpOpen" data-arg='["${k}"]'>${l}</button>`).join('')}</div>
    <div id="help-body"></div>
    <div id="help-foot"><label><input type="checkbox" id="help-dontshow"> 다시 보지 않기</label><button data-act="closeHelp">시작하기</button></div>
  </div>`;
  w.addEventListener('click', e => { if (e.target === w) closeHelp(); });   // 그릇이 index.html 에 있어 appModal 이 배경 누름을 달지 않는다
  return w;
}
// 사용 안내 글 — 처음 한 번 읽는다(index.html 의 text/plain data-lazy="help-guide" 꼬리표마다 같은 주소 → 같은 캐시 · 관리 9 — 조각 31b · 31c · 31d)
const _helpGuideSrc = () => { const L = [...document.querySelectorAll('script[data-lazy="help-guide"]')].map(t => t.getAttribute('src')); return L.length ? L : ['js/31b-help-guide.js', 'js/31c-help-guide2.js', 'js/31d-help-guide3.js']; };
function helpGuideHtml() {   // 조각이 모두 읽혔으면 이은 글 · 아니면 null
  const P = self.HELP_GUIDE_PARTS, n = _helpGuideSrc().length;
  return P && P.length >= n && P.slice(0, n).every(x => typeof x === 'string') ? P.join('') : null;
}
function helpGuideLoad() {
  const h = helpGuideHtml(); if (h) return Promise.resolve(h);
  return _help.guide || (_help.guide = Promise.all(_helpGuideSrc().map(src => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = ok; s.onerror = () => { s.remove(); no(new Error('불러오지 못함: ' + src)); };
    document.head.appendChild(s);
  }))).then(() => helpGuideHtml() || Promise.reject(new Error('사용 안내 글이 없다')))
    .catch(e => { _help.guide = null; throw e; }));
}
function _helpTab(tab, card) {
  if (!HELP_TABS.some(([k]) => k === tab)) tab = 'items';
  _help.tab = tab;
  document.querySelectorAll('#help-tabs [data-ht]').forEach(b => {
    const on = b.dataset.ht === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); if (on) b.classList.remove('dot');
  });
  const body = document.getElementById('help-body'); body.scrollTop = 0;
  if (tab === 'guide') {
    const has = helpGuideHtml();
    body.innerHTML = has || '<p class="help-note">사용 안내를 여는 중…</p>';
    if (!has) helpGuideLoad().then(h => { if (_help.tab === 'guide') body.innerHTML = h; },
      e => { _swallow(e); if (_help.tab === 'guide') body.innerHTML = '<p>사용 안내를 불러오지 못했습니다 — 새로고침한 뒤 다시 여십시오.</p>'; });
  } else if (tab === 'items') {
    body.innerHTML = `<div class="help-list">${HELP_ITEMS.map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('')}</div>`;
  } else if (tab === 'tour') {
    body.innerHTML = `<ol class="help-tour">${(HELP_TOUR_AC[AC_TYPE] || []).concat(HELP_TOUR_COMMON).map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>`;
    lsSet(`tour:${AC_TYPE}`, '1');
  } else {
    body.innerHTML = _newsHtml() + Object.entries(HELP_CARDS).map(([k, [t, L]]) =>
      `<section class="hc-card" data-hc="${k}"><b>${t}</b><ol>${L.map(x => `<li>${x}</li>`).join('')}</ol></section>`).join('');
    lsSet('newsSeen', newsLatest());
    const nt = document.querySelector('#help-tabs [data-ht="new"]'); if (nt) nt.classList.remove('dot');
    const c = card && body.querySelector(`[data-hc="${card}"]`);
    if (c) { c.classList.add('on'); c.scrollIntoView({ block: 'nearest' }); }
  }
}
// 연다(열려 있으면 탭만 바꾼다) — tab: guide · items · tour · new · card: 새 기능 카드 키 · launch: 앱을 켤 때(아래 '시작하기' 줄)
function helpOpen(tab, card, launch) {
  const w = _helpShell();
  if (!_helpM.isOpen()) { _help.launch = launch ? tab : null; w.querySelector('#help-dontshow').checked = false; }
  w.classList.toggle('launch', !!_help.launch);
  w.querySelector('#help-foot label').style.visibility = _help.launch === 'guide' ? '' : 'hidden';
  _helpM.open();
  if (newsUnseen().length) w.querySelector('#help-tabs [data-ht="new"]').classList.add('dot');   // 안 본 새 소식
  _helpTab(tab || _help.tab, card);
  return true;
}
function closeHelp() { return _helpM.close(); }
// 지도 ❓ HELP · 🧰 도구 · 기능 찾기 — 단추와 기능(같은 탭이 열려 있으면 닫는다)
function toggleHelp(tab) {
  if (_helpM.isOpen() && (tab === undefined || tab === _help.tab)) return closeHelp();
  return helpOpen(tab || 'items');
}
function tourStart() { return helpOpen('tour'); }
function helpCard(k) {
  if (!HELP_CARDS[k]) return false;
  helpOpen('new', k);
  lsSet(`hc:${k}`, '1');
  return true;
}
// 카드가 있는 창을 그린 뒤(그 창의 걸이) — 제목 줄에 ❓ · 처음이면 카드
function _helpCardWin(k) {
  const w = document.getElementById(HELP_CARD_WINS[k][0]); if (!w || w.style.display === 'none') return;
  const bar = w.querySelector('.set-bar');
  if (bar && !bar.querySelector('.hc-btn')) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sim-btn hc-btn'; b.dataset.act = 'helpCard'; b.dataset.arg = JSON.stringify([k]); b.title = '이 기능 도움말'; b.textContent = '❓';
    bar.insertBefore(b, bar.lastElementChild);
  }
  if (lsGet(`hc:${k}`, null) !== '1' && !navigator.webdriver && !_helpM.isOpen()) helpCard(k);
}
// 앱을 켤 때 — 사용 안내(처음 · 판이 바뀌었으면) · 아니면 이 기종의 처음 안내(처음 탄 기종) · ?tour=1 이면 처음 안내
function helpLaunch() {
  const forced = /[?&]tour=1\b/.test(location.search);
  const tour = forced || (lsGet(`tour:${AC_TYPE}`, null) !== '1' && !navigator.webdriver);
  const tab = forced ? 'tour' : lsGet('helpDismissed', null) !== HELP_VERSION ? 'guide' : tour ? 'tour' : null;
  _help.launched = tab;
  if (!tab) return null;
  helpOpen(tab, null, true);
  if (tab === 'guide' && tour) document.querySelector('#help-tabs [data-ht="tour"]').classList.add('dot');   // 사용 안내 다음에 볼 것
  return tab;
}

try { appRegister({ toggleHelp, helpOpen, closeHelp, tourStart, helpCard }); } catch (e) { _swallow(e); }
for (const [k, [, hook]] of Object.entries(HELP_CARD_WINS)) appHook(hook, () => _helpCardWin(k));   // 55-sar-pattern · 57-cn-drop 이 그린 뒤 부른다
try { helpLaunch(); } catch (e) { _swallow(e); }
// 새 소식 알림은 앱이 뜬 뒤에(시작 화면 덮개 뒤에 가려지지 않게 — 14b-simgnd.js vfrStartDone)
frameOn('newsNote', () => { if (window.gateLocked || !window.vfrStartDone) return; frameOff('newsNote'); try { newsNotify(); } catch (e) { _swallow(e); } }, 2);
