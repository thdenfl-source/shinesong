'use strict';
// ══════════════════════════════════════════════════════
// 31d-help-guide3.js — ❓ 도움말 창의 📖 사용 안내 글 — 뒤 조각(5 CDU 홈 ~ 11 흰수리 Cockpit · 교신)
//   앞 조각 · 읽는 법은 31b-help-guide.js 머리 글을 본다(관리 9 — 셋으로 나눴다 · 31c 가 120KB 상한의 86% 에 닿아).
// ══════════════════════════════════════════════════════
(self.HELP_GUIDE_PARTS = self.HELP_GUIDE_PARTS || [])[2] = String.raw`<h3>5. CDU 홈 (20개 기능)</h3>
<ul>
  <li><b>배열</b>(4칸씩): MAP · Aircraft Systems · PERF · Charts / Flight Plan · PROC · VNAV · Waypoint Info / NOTAM · Track &amp; Point · Services · Utilities / SkyVector · Tide forecast · ER availability · Wildfire status / Weather · Checklist · <b>Airport INFO</b> · <b>조종장치</b>.
    <b>Waypoint Info</b>를 누르면 실기처럼 3칸씩 <b>Airport · INT · VOR / NDB · VRP · User Waypoint / Create Waypoint</b>가 나옵니다. <b>Airport INFO</b>(홈 맨 아랫줄)는 비행장 정보(Back 은 홈으로), <b>조종장치</b>는 조이스틱 · 게임패드 사용 · 버튼/축 배정 · 키보드 단축키(아래 10항), <b>Create Waypoint</b>는 Flight Plan 의 <b>Add WPT</b> 와 같은 ADD WAYPOINT 화면을 엽니다. <b>Airport</b> · <b>INT</b> · <b>VOR</b> · <b>NDB</b>는 ICAO 비행장(28곳) · Fix(146곳) · VOR(41곳) · ADF/NDB(113곳) 목록을 보입니다(지금 자리에서 방위·거리, <b>거리순/이름순</b> 버튼). 줄을 누르면 그 시설을 Flight Plan 끝에 넣고 Flight Plan 을 엽니다. 나머지는 차차 갖춥니다(지금은 준비 중 화면).</li>
  <li><b>기상</b>: 홈의 <b>Weather</b> 버튼을 누르면 <b>Windy · 저고도 날씨 · CCTV · METAR/TAF</b> 네 버튼이 나옵니다(CCTV 의 Back 은 Weather 로). Tide forecast 는 홈에 그대로 있습니다.</li>
  <li><b>Aircraft Systems</b>(홈 둘째 버튼): 누르면 <b>AFCS · Aircraft Status · Electrical · Engines · Fuel · RA Self Test · HOCAS · System Tests · Lighting Config · Video · Maintenance</b>
      버튼이 나옵니다. 누른 버튼이 <b>SYSTEM 창</b>(창 탭의 SYSTEM)의 화면도 고릅니다. Back 은 Aircraft Systems 로 돌아옵니다.</li>
  <li><b>SYSTEM 창</b>(창 탭 — CDU · MAP · 3D · UPPER 옆, 제일 왼쪽 PFD 창의 탭에도 있어 PFD 자리에 띄울 수 있습니다 — PFD 탭으로 돌아옵니다): 실기 MFD 계통 화면. 왼쪽 띠에 TGT · NG · EOT · EOP · MGB · Fuel F · Fuel P · HYD P ·
      Fuel QTY · Battery · ACCP, 위 줄에 END(남은 연료 ÷ 연료 흐름) · FLT(비행 시간) · DNALT. 지금 갖춘 화면은 <b>Fuel</b> —
      Left · Total · Right · AUX, 탱크(FWD · FT1 · FT2 · AFT · F5)의 양과 채움, 엔진마다 PPH · 연료 압력, 경고 칸(PRESS LOW · FUEL LOW ·
      FUEL IMBALANCE 는 걸리면 호박색). 연료는 시뮬 시계가 돌 때 엔진 토크를 따라 줄고(배속 반영 · 흰수리는 실기 HUMS FF1 · FF2 에 맞춘
      엔진마다 <b>192 + 4.76 × 토크 pph</b> · IDLE 135 — 토크 75% 면 두 엔진 약 1,100pph · 강평 HUMS 다시 보기는 기록한 값), 집합 탱크(FT1 · FT2)는 주 탱크에서
      채워 둡니다. <b>흰수리 셀 용량</b>(교범 7.4.1.1 · 5.24): 오른쪽 무리 FWD 864 + FT2 413 = 1,277 · 왼쪽 무리 FT1 400 + AFT 547 + F5 347 = 1,294 · 합 2,571 lbs.
      그 가운데 <b>불가용 연료</b> 오른쪽 48 · 왼쪽 61(합 109)은 엔진으로 보낼 수 없어 집합 탱크(FT1 · FT2) 바닥에 남깁니다 — <b>연료량 값은 모두 가용 연료</b>(가득 L 1,233 · R 1,229 · 합 2,462)이고
      0 이면 불가용 연료만 남은 것입니다(엔진이 멎습니다). FT1 · FT2 칸도 가용 값(가득 339 · 365)이고, FUEL 1 · 2 LOW 는 그 값이 156 · 163 아래일 때 켜집니다. W/B 도 가용 연료로 셉니다.
      <b>AUX 탱크</b>(EAFT — EXT AUX1 왼쪽 · EXT AUX2 오른쪽)는 CDU Fuel Configuration 의 <b>E-AUX Refuel</b> 로 급유 방식을 고릅니다 —
      <b>PRESS</b>(압력식 · 동체 후방 급유구) 1기 576 lbs · <b>GRAV</b>(중력식 · 상부 점검창) 595 lbs, 1기 불가용 16 lbs 라 가용은 560 · 579(2기 1,120 · 1,158 · 총 가용 3,582 · 3,620).
      탱크 458.6 + 지지대 · 페어링 347.4 = 806 lbs 가 STA 252.0 에 더해지고, VNE 130 · <b>무동력 110 KIAS</b>(FLM 1.2.1 그림 1 적색 파선 — SIM 에서 토크 10% 아래 자동회전이면 이 값으로 IAS · VNE 경고) · 착빙 조건 비행 금지.
      압력식 급유는 최대 50 psi · 배유 −10 psi 이내이고, 전원이 들어온 채(Hot Refuel 포함) 압력식으로 EAFT 를 채울 때는 하부 콘솔 <b>AUX1 · AUX2 XFER 를 OFF</b> 로 둡니다
      (RESET 을 누를 때 OFF 가 아니면 알려 줍니다). EAFT 연료는 LOWER 창 FUEL 패널의 <b>AUX1/AUX2 XFER</b> 로
      주 탱크에 보냅니다 — <b>AUTO</b>: 그쪽 주 탱크가 100 lbs 넘게 비면 이송 펌프가 저절로 돌고 거의 차면 멈춤 · <b>ON</b>: 주 탱크가 찰 때까지 늘 · <b>OFF</b>: 안 보냄.
      펌프가 돌 때만 Fuel 화면에 <b>TP</b> 심벌(AUX1 칸 · AUX2 의 TP1/TP2)이 나오고 이송 배관이 녹색이 됩니다.
      <b>가용 토크(MTA)</b>: UPPER 창 ECS 노브 <b>HEAT</b> 면 #1·#2 엔진 모두 4% 씩(계기 MTA −4%), <b>ENG ANTI ICE</b> 를 켠 엔진마다 14%(둘 다 −14% · 하나 −7%)가 줄어
      TQ 막대의 MTA 선과 SIM 에서 낼 수 있는 토크가 함께 낮아집니다.
      CDU 의 <b>Aircraft Systems → Fuel</b> 에서 −100 · +100 · 기내 가용 합계 정하기(1000 · 1500 · 2000 · 2462) · RESET(가득 — 기내 가용 2,462 + EAFT) 로 연료를 조정합니다.
      <b>Electrical</b> — GEN 1·2 · APU GEN · AC GPU → AC 1·2 Primary Bus(DIC · ESS · N-ESS) → TRU 1·2 → DC 1·2 Primary Bus(SEC · ESS · N-ESS) · BATT · BATT BUS.
      UPPER 창의 스위치를 따릅니다: GEN n(엔진이 돌 때) · APU CONTR + APU GEN · TRU n · BATT. 발전기 하나가 멎으면 남은 발전기가 두 AC 버스를
      맡고(가운데 연결선), TRU 가 다 없으면 배터리가 DC 를 맡아 방전합니다.
      <b>주 발전기(GEN 1·2)가 하나라도 살아 있으면 APU GEN · AC GPU 는 돌고 있어도 버스에서 떨어집니다</b>(원 표시는 녹색 · 아래로 가는 선은 회색 = 대기).
      주 발전기가 없을 때 APU GEN 이 붙으면 AC 1·2 를 맡고, 불필요한 전기를 줄이려고 <b>DC 쪽 N-ESS 는 끊습니다</b>(회색). 전기가 오는 선·버스는 녹색, 안 오면 회색.
      (UPPER 창의 GEN · TRU · BATT 는 정상 비행 구성인 ON 이 처음 값입니다.) CDU 의 Electrical 칸에는 전원 상태가 줄로 나옵니다.
      <b>AFCS</b> — AP1 · AP2 레인(SEMA1 · SEMA2 · TRIM)과 AFCS MAINTENANCE MODE. CDU 의 AFCS 칸에서 <b>AFCS TEST</b> 를 누르거나 LOWER 창 AFCAU 의 <b>P FLT TST</b> 를 누르면
      두 AP 가 함께 시험(C · YR · P 액추에이터가 붉게)을 시작해 AP2 TEST OK → AP1 TEST OK 뒤 AFCS TEST OK 화면이 됩니다(약 10초 · 이때는 AFCS MAINTENANCE MODE · NOM DEF 를 지운다).
      <b>Engine</b> — 엔진마다 EHC 자료(Anti-Ice · T45 Margin · T2 · PS3 · P0 · LDS · PCD Position 등)와 MGB · IGB · TGB 온도. 엔진이 멎으면 값이 노란 X.
      <b>Aircraft Status</b> — 유압 1·2(PSI · °C · Liters), 연료 FQMS 표(탱크별 · L/R · Total), Feed PRESS · MFSOV 상태, 이송 펌프,
      화재 탐지(FIRE DETECTOR 노브로 시험) · 화재 소화(TQS T HANDLE ARM → ENG CMD · APU T-핸들 · RESERVE), ADS 가열(PITOT HEAT), ACC PRESS, 방빙(ENG ANTI ICE).
      나머지 화면은 '준비 중'입니다.</li>
  <li><b>정보</b>: CCTV · Charts · NOTAM · <b>INFO</b>(비행장) · Services · SkyVector · ER availability · Wildfire status</li>
  <li><b>항법</b>: Flight Plan · PROC · <b>VNAV</b> · Track &amp; Point · MAP</li>
  <li><b>운영</b>: PERF · Checklist · Utilities · Setting</li>
  <li>하단 공통 버튼: <b>Home · Full/Half · Setting · Back</b> (홈 화면에는 <b>UBIKAIS</b> 바로가기)</li>
</ul>

<h3>6. 주요 기능</h3>
<ul>
  <li><b>INFO</b>: 비행장별 TWR·APP·GND 주파수, VOR/ATIS, ILS, RWY, 표고. <b>주파수를 탭하면 COM1/2·NAV1/2에 바로 튜닝</b>됩니다. 상단 <b>ALL</b>은 코드 입력 시 전체 공개(기본은 AIP 공개 공항만).</li>
  <li><b>VNAV</b>: 타깃 고도와 강하각(−3° 등)을 넣으면 요구고도·편차·수직속도·TOD를 실시간 계산하고, T-CUT에 강하선을 그립니다. <b>강하 10초 전</b>과 <b>Begin Descent</b> 알림 제공.</li>
  <li><b>TAS / IAS</b> (UTIL → True / Indicated Airspeed): <b>기압고도·외기온도</b>를 넣고
      <b>IAS 를 넣으면 TAS 가</b>, <b>TAS 를 넣으면 IAS 가</b> 나옵니다.
      <b>✈ 현재 비행상태 사용</b> 을 누르면 지금 고도·속도·외기온도가 그대로 들어갑니다.
      ISA 편차·밀도고도·배율을 함께 보여 주므로 원판 계산기로 검산할 수 있습니다.
      (밀도비 환산 TAS = IAS × √(ρ₀/ρ) — 압축성 보정 없음)</li>
  <li><b>Utilities</b>: 길이·속도·온도·중량·압력·연료 환산, Time/Speed/Distance, <b>Fuel Endurance</b>, <b>Wind Component</b>, <b>Sunrise/Sunset</b>, <b>True↔Magnetic</b>, 밀도고도, 좌표 변환.</li>
  <li><b>Track &amp; Point</b>: 포인트·항적을 기기에 저장, 폴더·아이콘 관리, GPX/KML 내보내기·가져오기. 지도 포인트를 탭하면 <b>숨기기·플랜 추가·Direct</b> 선택.</li>
  <li><b>Checklist</b>: KUH-1CG 정상·특수·비상 절차(계통별), 이전/다음 이동.</li>
  <li><b>웨이포인트 좌표 산출</b>(Flight Plan → <b>Add WPT</b>):
      <b>BRG / DIST</b>는 참조점에서 지정한 <b>자북 방위(라디얼)</b>로 지정 거리만큼 나아간 지점을,
      <b>BRG / BRG</b>는 두 참조점의 방위선이 <b>만나는 지점</b>을 대권 기하로 계산해 웨이포인트로 만듭니다.
      참조점은 <b>VOR · AIP 픽스 · 공항 · 현재 비행계획 WP</b> 중에서 고르며(카테고리 필터 + 이름 검색,
      현 위치에서 가까운 순), 산출 좌표는 확정 전에 <b>DMS·십진수·현 위치 기준 방위/거리</b>로 미리 보여줍니다.
      이름은 <b>SEL270/20</b>, <b>SEL/TGU</b> 처럼 자동으로 붙습니다.
      BRG/BRG 는 교차각이 10° 미만이면 거부하고 30° 미만이면 경고합니다
      (얕은 각도에서는 방위 1°가 좌표를 크게 흔듭니다).</li>
</ul>

<h3>7. GPS 모드 (실비행)</h3>
<ul>
  <li>GPS 버튼을 켜면 실제 위치·속도·고도로 계기가 움직입니다. 앱을 열면 GPS 는 꺼져 있습니다.</li>
  <li>헤딩: <b>10kt 미만은 기기 나침반</b>, 10kt 이상은 항적 기준(첫 실행 시 나침반 권한 허용).</li>
  <li>신호가 잠시 끊겨도 GPS는 꺼지지 않고 자동으로 재개됩니다.</li>
</ul>

<h3>8. 설정 (하단 Setting)</h3>
<ul>
  <li><b>단위</b>: 고도 ft/m · 거리 NM/km · 속도 kt/km·h · 온도 °C/°F — PFD 계기까지 함께 전환됩니다.</li>
  <li>야간 모드, 레인지 링, 자동 METAR, 공역·HTAWS 경보 on/off.</li>
  <li><b>조종 장치</b>(조이스틱 · 게임패드 · 버튼 배정 · 키보드 단축키)는 <b>CDU 홈 맨 아랫줄의 조종장치</b>로 옮겼습니다(설정에서도 한 줄로 갑니다).</li>
  <li>홈 화면에 추가(PWA 설치), 주변 지도 캐시 저장, 사용 안내 다시 보기.</li>
</ul>

<h3>9. 키보드 조작</h3>
<table>
  <tr><td><b>1 / 2</b></td><td>IAS −1 / +1 kt</td><td><b>- / =</b></td><td>CRHT −10 / +10 ft</td></tr>
  <tr><td><b>3 / 4</b></td><td>HDG 좌 / 우 1°</td><td><b>Space</b></td><td>FLY / PAUSE</td></tr>
  <tr><td><b>5 / 6</b></td><td>CRS 좌 / 우 1°</td><td><b>Enter</b></td><td>Force Trim Release</td></tr>
  <tr><td><b>7 / 8</b></td><td>VS −10 / +10 fpm</td><td><b>우측 Shift</b></td><td>GSPD 켜기/끄기</td></tr>
  <tr><td><b>9 / 0</b></td><td>ALT −10 / +10 ft</td><td><b>← → ↑ ↓</b></td><td>트림 좌/우/전/후</td></tr>
</table>
<h3>10. 조이스틱 / 게임패드</h3>
<ul>
  <li>USB·블루투스로 연결한 뒤 <b>이 창을 클릭해 앞으로 가져오고</b>, <b>아무 버튼이나 한 번</b>
      누르면 인식됩니다(브라우저는 첫 입력이 있어야 장치를 알려 줍니다).</li>
  <li><b>인식이 안 될 때</b>: ① 장치의 <b>X-input / D-input 모드 스위치</b>를 <b>D-input</b> 으로 —
      X-input 은 윈도우 전용이라 맥에서는 값이 올라오지 않는 기종이 많습니다(PXN 계열 등).
      ② 창을 클릭해 <b>포커스</b>를 준 뒤 버튼을 누릅니다.
      ③ 아래 <b>입력 진단</b>에 장치 이름이 뜨는지 확인합니다 — 이름이 뜨는데 값이 안 움직이면 ①번입니다.</li>
  <li>스틱 하나가 <b>여러 대로 잡히는</b> 기종(복합 HID)에서는 <b>값을 내는 장치</b>로 자동으로 옮겨 붙습니다.
      진단에 연결된 장치가 모두 나오고 사용 중인 것에 <b>←사용</b> 이 붙습니다.</li>
  <li><b>CDU 홈 → 조종장치 → 버튼 · 축 배정</b>에서 동작을 누르면 <b>입력 대기</b>가 되고,
      그때 누른 버튼이 그 동작에 잡힙니다. 배정은 기기에 저장되어 다음에도 그대로입니다.</li>
  <li>배정할 수 있는 동작: <b>FLY/PAUSE · FORCE TRIM · G/S·GSPD(지상속도) · HOVER POSITION</b>,
      <b>트림 ▲▼◀▶ · 페달</b>, <b>HDG · IAS · ALT · CRHT · VS · CRS</b> 증감,
      <b>ALT/CRHT 유지 · NAV · SUSP · OBS</b>, <b>HOVER PAGE</b>,
      지도 <b>추종 · HDG↑/N↑ · 확대/축소</b>, <b>PTT</b>,
      흰수리 <b>컬렉티브 · 사이클릭</b>(COLL TRIM · SRCH LT · SRCH CTR · LDG LT ON/EXT/RET · AP CUT · OEI HI/LOW).</li>
  <li>동작 성격에 따라 <b>누르는 순간 한 번</b>(FLY/PAUSE 등), <b>누르는 동안 유지</b>(트림),
      <b>누르고 있으면 연속</b>(HDG·IAS 등, 화면 버튼과 같은 리듬)으로 동작합니다.</li>
  <li><b>햇(HAT) 스위치</b>: 8방향 햇을 <b>축 하나</b>로 올려 보내는 기종(대개 축 9)은
      <b>▲▶▼◀ 네 방향</b>으로 풀어 각각 배정합니다. 쉬는 자리가 범위 밖(3.2857)인 기종은 물론,
      <b>0 에서 쉬는 기종</b>도 8등분 격자값으로 알아봅니다. <b>대각</b>은 이웃한 두 방향이 함께 걸립니다
      (예: ▲▶ 를 밀면 전방 트림 + 우 트림). 화면에는 <b>햇 9 ▲</b> 처럼 표시됩니다.</li>
  <li>일반 아날로그 축은 <b>＋/−</b> 방향별로 잡을 수 있고, 쉬는 자리가 0 이 아닌 장치(정지 상태 −1 등)도
      연결 시점 값을 중립으로 잡아 오작동하지 않습니다.</li>
  <li>장치를 뽑거나 창이 뒤로 가면 누르고 있던 동작은 자동으로 풀립니다.</li>
  <li><b>안드로이드</b>: 조종 장치의 버튼을 게임패드 버튼이 아니라 <b>키</b>로 넘기는 기종이 많습니다
      (축·햇만 잡히고 버튼은 조용한 증상). 그런 버튼도 그대로 배정할 수 있고
      <b>키 F13</b> 처럼 표시됩니다. 배정한 키만 듣기 때문에 기존 키보드 단축키와 다투지 않습니다.</li>
  <li><b>아이패드 · 아이폰</b>: 이 기기는 브라우저 이름과 상관없이 <b>모두 사파리(WebKit) 엔진</b>이라
      크롬을 깔아도 <b>직접 연결(WebHID)이 없습니다</b>. 여기서는 <b>게임패드로 인식되는 컨트롤러</b>
      (Xbox · PS · MFi)를 쓰거나, <b>키보드처럼 잡히는 장치</b>를 키로 배정해 쓰십시오.
      같은 장치라도 맥 · 윈도우 · 안드로이드의 크롬에서는 직접 연결이 됩니다.</li>
  <li><b>맥에서 게임패드로 아예 안 잡힐 때</b>: 배정 화면의 <b>🔌 장치 직접 연결(WebHID)</b> 을 누르고
      목록에서 장치를 고르십시오. 브라우저가 게임패드로 보여 주지 않는 장치도 직접 열어 씁니다
      (Chrome · Edge. 한 번 허락하면 다음부터 자동으로 다시 연결됩니다).</li>
  <li><b>입력 진단</b>: 배정 화면 아래에 지금 들어오는 <b>버튼 번호와 축 값</b>이 그대로 나옵니다.
      잡히지 않는 입력이 무엇으로 올라오는지 여기서 확인할 수 있습니다
      (<b>HAT</b> 로 표시된 축은 8방향 햇으로 풀어 씁니다).</li>
</ul>
<div class="help-note">※ SIM 모드에서는 사이클릭 · 컬렉티브 · 페달의 <b>아날로그 축</b>도 배정해 직접 조종합니다(버튼 · 축 배정 화면).</div>

<div class="help-note">※ 숫자·트림 키는 누르고 있으면 연속 조작됩니다. 입력창 타이핑 중에는 동작하지 않습니다.<br>
※ DeX·데스크톱에서 물리 키보드로 입력할 때 계기가 움직이면 <b>CDU 홈 → 조종장치 → 키보드 단축키</b>를 끄십시오.</div>

<h3>11. 흰수리 Cockpit · 교신</h3>
<ul>
  <li><b>교범 한계(🧰 → 📖 교범 한계 · 초과 기록)</b>: 계기 띠가 교범대로 — TQ(AEO 70 KIAS 위는 100% 넘으면 곧 빨강 · 아래는 100~114 노랑 · OEI 145/165 · 훈련 127/145 · 한 엔진이면 눈금 180) ·
      TGT(AEO · OEI HI/LO · 훈련 HI/LO) · NG · NP · NR(동력 96~104 · NR 이 NP 보다 2% 넘게 높으면 무동력 88~110) · EOT · EOP · MGB · HYD P.
      노랑 띠의 시간(TQ 5분 · 20초 · OEI 2.5분 · 12초 · TGT 30분 · 10분 · NP 12초 · NR 20초)을 넘기거나 빨강에 들면 <b>초과 기록</b>에 넘은 때 · 길이 · 최고값 · 허용을 넘긴 시간이 남고 강평 사건에도 적힙니다(CSV 저장).
      속도 · 운용 한계(OEI · 착빙 VNE 120 · 측방/후진 35 kt · 탐조등 110 · 착륙등 130 · 와이퍼 110 · 80 KIAS 위 급한 페달 · 피치 30° · 롤 60°(착빙 30°) · 기압고도 · 외기 · 총중량)도 함께 봅니다.
      '교범 한계 · 출처' 탭 · 📖 DB 탭에서 값마다 교범 절 · 쪽 · 개정(FLM Rev.006 · CL Rev.006 · AWL/SDS)과 개정 이력을 봅니다.</li>
  <li><b>계통 고장(🎬 시나리오 → 🚨 비상절차 → 🛠 흰수리 계통 고장)</b>: 교관이 엔진 · 유압 · MGB · 꼬리로터 고장을 넣습니다.
      <b>연소 정지</b>는 EECU 가 3초 안에 다시 붙이지만, 출력이 낮아 NG 가 50% 아래로 먼저 내려가면 중단되어 수동 재시동(EMER APU START → AIR SOURCE APU → 그 PCD OFF → FLY)을 해야 합니다 — 땅 위는 NG 63% 아래면 정지 · PMA 고장은 자동 재점화가 없습니다.
      <b>구동축 절단</b>은 TQ 0 · NP 가 119% 로 올라 OS S-DOWN, 다시 시동해도 막힙니다. <b>NG 과속</b>은 108.5% 를 넘으면 연료를 끊고 내려오면 다시 점화하기를 되풀이합니다(PCD OFF 로 끝).
      <b>유압</b> — 공중에서 1번 주 펌프가 고장 나면 E-PUMP(AUTO)가 저절로 켜지고, 비상 펌프 혼자 1번을 맡으면 조종을 크게 할 때 압력이 처집니다. 저장조 누출이면 그 계통이 0, 둘 다 잃으면 조종이 무거워지고, 유압 고장 중에는 경사 30° 를 넘으면 초과 기록에 남습니다.
      <b>MGB 오일 상실</b>은 메인 → 비상 → 전체 압력 차례로 떨어집니다(MGB MAIN P · EM P · TOT P — TOT P 면 75 KIAS · LAND AS SOON AS POSSIBLE).
      <b>바람</b> 탭 — 로터 시동 · 정지는 정풍 45 · 측풍 30 · 배풍 25 kt 까지, 강풍 A 영역(상대풍 260~295° · 15~35 kt)에서 제자리비행하면 좌측 피토가 40 kt 넘게 읽어 기수가 좌로 돕니다 — AHRS 패널 ADC 를 2 로 둡니다.
      <b>전기 버스</b> 탭에서 버스마다 전원과 장비(FLM 7.12)를 봅니다.</li>
  <li><b>계통 3(🎬 시나리오 → 🚨 비상절차 → 🛟 흰수리 방빙 · 비상부주 · 호이스트 · AFCS 보호)</b>:
      <b>방빙</b> — 착빙 강도 T · L · M · H(0.25 · 0.5 · 1.0 g/m³) · 엔진 · 흡입구 · 블레이드 · 피토 · 윈드실드 · 전선 절단기 6계통이 모두 돌아야 M 까지 날고, 하나라도 안 되면 1분 넘게 머물 때 초과 기록에 남습니다. H 착빙 · 어는 비(비 + 외기 0°C 이하)는 곧바로 기록. 비행 중 외기 15°C 초과나 T1 13°C 이상이면 FADEC 가 엔진 방빙을 끊고(스위치는 ON 그대로), 엔진 TQ 10% 이하에서는 방빙이 다 되지 않으며, 지상 점검은 1분 안에 OFF. 블레이드 제빙으로 얼음이 떨어지면 10~30초 약한 2/REV 진동. 피토 히터 AUTO 는 지상 50 · 공중 100%.
      <b>자동회전</b> — 무동력으로 내려앉으면 활공 속도(75 최소 강하율 · 100 최대 활공) · NR(88~110%) · 플레어 높이(100 ft)를 강평합니다.
      <b>착수 · 비상부주</b> — 30 KIAS · 300 fpm · 수평 ~ 5°(SIM) · 정풍. 입수 감지기 넷 가운데 인접한 둘이 젖으면 저절로 펴지고, 교관이 감지기를 고장 내 대각선 둘만 남으면 안 펴집니다 — 5초 안에 하부 콘솔 FLOAT 를 손으로 누르지 않으면 전복. 수동 전개는 400 ft AGL 이하 제자리비행에서만, 우발 팽창 · 팽창 뒤 지상 활주 · 착수 뒤 재이륙은 기록. 실린더 압력은 외기별 표(−40 · +20 · +60°C)로.
      <b>AFCS 보호</b> — VS · ALT.A 강하는 RA 150 ft, ILS GS 강하는 RA 80 ft 에서 ALT 로 바뀌고, HDG · NAV 경사는 22° 까지, CR.HT 기준이 230 ft 이상인데 200 ft 아래면 FLY-UP, 한 엔진이 서면 G/A 가 풀립니다.
      <b>호이스트</b> — 250 ft · PILOT OVERRIDE 100 fpm(가장 먼저) · 펜던트 0~325(▲▼ 는 보통 250) · 240 ft 넘게 풀렸거나 10 ft 안이면 감속 · AC-ESS BUS 2 · 케이블 고착(CBL/TEMP) · 호이스트 중 총중량 19,200 lb · 강하율 1,000 fpm.
      <b>성능</b> — OEI 상한 고도(PERF 의 OEI 상승률이 0 이 되는 높이) · 지상 연료(표 4.8-1 · 외기 · 방빙 · 히터) · MAX END.</li>
  <li><b>훈련 · 평가(🎬 시나리오 → 🚨 비상절차 → 🎯 흰수리 EP 연습 · 채점 / 📏 표준화 평가 · 🗒 비행 전 브리핑)</b>:
      <b>EP 연습</b> — 절차(한 엔진 고장 · 재점화 · 엔진 화재 · MGB 오일 · 1번 유압 · 연료 압력 · 연료 필터)를 고르면 고장이 들어가고, 오버헤드 · 하부 콘솔 스위치를 움직일 때마다 시각과 함께 적어 채점합니다 —
      순서(맞게 한 차례) · 빠뜨림(즉시 조치 −25 · 뒤 단계 −10) · 절차에 없는 엔진 쪽 스위치(−5) · 반응 시간(첫 조작 · 즉시 조치 20초 · 모두 90초) · 유지 항목(NR · 한 엔진 속도 — 머문 시간 80% 아래면 감점).
      정상 엔진의 PCD IDLE/OFF · FIRE 레버 · BP OFF · 연료 차단은 곧바로 <b>불합격</b>입니다. 등급은 우수 90 · 만족 75 · 보통 60 · 미흡 · 불합격, 기록은 이 기기에 30개까지 남습니다.
      즉시 조치의 나눔 · 감점 · 시간 기준은 교범에 없어 교관이 정한 값입니다(기관 기준이 있으면 바꿉니다).
      <b>조건부 고장</b> — AGL · IAS · TQ · 제자리 시간 · 외기 · 구름 속 · 지상 · 고도 · 승강률 · 이륙 뒤 시간을 모두(AND) 만족하면 고장을 넣습니다(통과 · 지속 초 · 지연 초 · 한 번 / 되풀이).
      기본 넷(이륙 뒤 AGL 300 ft 통과 → 1번 엔진 정지 · 저속 제자리 3분 → 꼬리로터 구동 · 외기 2°C 이하 구름 속 → 착빙 3 · 이륙 5초 뒤 → FAIL FIX)에 교관 규칙(JSON)을 더하고 파일로 주고받습니다.
      <b>표준화 평가</b> — 호버(RA · 위치 · 기수) · 순항(속도 · 고도 · 기수) · ILS(속도 · LOC · GS 점) · 자동회전(속도 · NR) 항목마다 허용 범위 안에 머문 시간 비율로 S · A · B · Re-check 를 매기고 가장 낮은 항목이 전체 등급입니다.
      지금 비행을 재거나, 강평에서 고른 구간(a~b)으로 매깁니다(RA · LOC · GS 는 기록에 없어 지금 비행에서만). 기준은 '평가 기준' 탭에서 JSON 으로 바꿉니다.
      <b>비행 전 브리핑</b> — 기상(기압 고도 · 외기 · 밀도 고도 · 정풍 · 측풍) · W/B(총중량 · CG · 무연료 중량) · 성능(MTA · IGE · OGE · VNE · Vy · 상승률) · 연료(BINGO · 예비 340 lb · 체공 · 항속)를 한 장으로 보고 인쇄 · 저장합니다.</li>
  <li><b>교범 보완 A</b>: <b>무동력 VNE</b>(토크 10% 아래 — 자동회전)는 FLM 1.2.1 그림 1 대로 기압고도 · 외기에 따라 낮아집니다(기본 120 · E-AUX 110 KIAS 가 위 한도 · 10,000 ft · −10°C 면 약 117 — 그림의 두 예에서 다시 그린 선이라 TUNE.kuhFlm.off 로 고칩니다).
      <b>MGB EM P</b> — 주 압력이 정상(50 psi 위)이면 32 psi, 주 압력이 낮으면 14.5 psi 이하에서 켜집니다(FLM 3.1 CAS Rev.006). 자동회전 급강하(−1,500 fpm 아래) 중에는 주 압력이 잠깐 50 아래로 떨어질 수 있고 MGB T · TOT P 가 정상이면 비행을 계속합니다(떨어지는 양 18 psi 는 교범에 없어 정한 값).
      <b>1/2 F/L PRES</b>(승압 펌프 멈춤)이면 경사 30° · 기압고도 5,000 ft 를, <b>1/2 FUEL LOW</b> 면 착륙(100 ft 아래) 피치 10° 를 넘을 때 초과 기록에 남습니다.
      <b>AUX-C</b> — E-AUX 를 달고 주 연료(AUX 제외) 1,800 lb 이하인데 보조탱크에 100 lb 이상 남은 채 30초가 넘으면 주의 — LOWER 창 AUX1 · AUX2 XFER 를 ON 으로.</li>
  <li><b>교범 보완 B</b>: CDU <b>CHECK LIST → 비상 및 고장 조치</b>에서 교범 3.1.2 의 <b>밑줄 항목(Memory Items)</b>은 밑줄과 <span style="color:#ff5555">MEM</span> 표가 붙습니다(제 1 절 끝에 매크로 줄 — EMER ENG SHUTDOWN = PCD OFF → FUEL SYS CLOSE → BP OFF · EMER APU START = APU CONTR ON → APU GEN).
      🎯 EP 채점의 즉시 조치(❗)도 이 밑줄 항목만입니다 — 화재는 BP OFF 까지, 연료 압력 · 유압 펌프 · 재시동은 즉시 조치가 없습니다. 새 절차: 두 엔진 고장(NR 88~110 · 75~100 KIAS) · 꼬리로터 추력 상실(비행 — 75 KIAS · AUTOROTATE / 제자리 — 컬렉티브 감소 · PCD OFF) · AFCS FAIL(130 KIAS) · 전기 · APU · 지상 화재 · BATT TEMP · FAIL FIX · 구동축 · 연기 · 불시착수.
      <b>꼬리로터</b>(SIM · 🛠 흰수리 계통 고장 창): 좌 페달 고정(낮은 피치 — 출력을 올리면 기수 좌) · 우 페달 고정(높은 피치) · T/R CABLE(25~110 KIAS 기수 우 · 25 아래와 125 위는 좌 · 사이는 이어짐 · 기울기 값은 TUNE.trFail 로 고칩니다).
      <b>AFCS</b>: 같은 창의 AFCS 단추로 APM · SEMA · COLL LINK 고장을 넣습니다. 두 APM 이면 FMA 세 칸이 OFF 적색으로 10초 깜빡인 뒤 황색, 한 축 SEMA 둘 · COLL LINK 면 그 칸 SAS 가 적색 → 황색 · 130 KIAS. COLL LINK 는 AP2 를 OFF 했다 ON 하면 풀리고 '지속'은 남습니다.
      <b>전기 버스</b>: 배터리 단독(GEN1 · GEN2 · APU 모두 또는 TRU 둘 고장)이면 DC-DIRECT 만 남고(80% 로 약 50분) DC-ESS · DC-SEC · DC-NON ESS 는 끊깁니다. APU GEN 단독이면 AC · DC NON-ESS 차단(로터 제빙 TEST 만 · 방빙 동시 2분).</li>
  <li><b>교범 보완 C(🎬 시나리오 → 🚨 비상절차 → 🧭 흰수리 시동 · APU · HIT/EPAC · EGPWS · 도어)</b>:
      <b>성능</b> — PERF 의 OEI 상승률은 FLM 4.4.3 그림 1 대로 한 엔진이 더 낼 수 있는 토크(ΔTQ)로 셉니다(18,000 lb 에서 +28% 당 +1,000 fpm · 무게에 반비례 · 위 끝 1,500 · 모자라면 음수).
      Category A 도표는 교범에 없어 표준 프로파일(10 ft 호버 → 40 KIAS → 50 KIAS 로 50 ft)의 이륙 370±50 m · 착륙 440±50 m 와 H-V 회피 영역에 머문 시간을 재 알려 줍니다.
      <b>시동</b> — 모터링 2분 – 5분 – 2분 – 30분 · 1분 미만 모터링이나 시동 중 PCD OFF 도 60초 냉각 · 연속 시동(외기 15°C 이하 4회 · 16°C 이상 2회) 뒤에는 매번 30분 ·
      외기 0°C 이하 무점화(NG 증가 뒤 18초 안 TGT 안 오름)는 PCD OFF → BP ON → VAPOR VENT ON 3초면 풀립니다.
      <b>APU</b> — 배터리 전압(외기 −18°C 미만 24 V · 이상 25 V · 최소 23 V)이 모자라면 느리게 돌고 23 V 아래면 걸립니다. ESU 5%(연료 · 점화) → 60%(시동모터 OFF) → 95%(점화 OFF) ·
      EGT 987°C · 오일 30 psi 이하 · 163°C 초과 · 5% 뒤 8초 안 +70°C 미달 · 40초 안 90% 미달이면 <span style="color:#ffb000">APU FAIL</span> — CONTR OFF 뒤 2분이 지나야 다시 됩니다.
      <b>HIT</b>(지상) — ECS · ENG ANTI ICE · AIR SOUR OFF · NR 100 · 다른 엔진 PCD IDLE · TQ 60% 를 30초 지킨 뒤 CDU System Tests → Engine # 이 끝나면 T45 Margin 이 기록되고
      기준선 ±20 · 최근 10회 평균 ±10 을 넘으면 재수행(3회 → 정비). AIR SOUR ENG · ENG ANTI ICE ON 이 TGT 를 올린 만큼 T45 Margin 이 줄어듭니다(밸브 점검).
      <b>EPAC</b>(공중) — 위 조건이 아니면 Engine # 이 곧바로 Abort · 최대 동력 점검은 다른 엔진을 TRAINING(TRNG)으로 두고 컬렉티브를 올려 NR −2% · TGT 951±5 · NG 멈춤에서 끝 → ETF 가 PIP EPAC 에 들어갑니다.
      <b>EGPWS</b> — 모드 1(SINK RATE · PULL UP) · 3(DON'T SINK) · 5(GLIDE SLOPE) · 6(감도별 고도 호창 — NORM 300 필수 · LOW-SENS 100 · TACTICAL 20) · SENS 단추에 TACTICAL · OBST ONLY ·
      MUTE 2초 누르고 있으면 TAWS INHIBIT · MINS 는 RA · BARO(TEMP COMP)로 'Minimums, minimums'(150 ft 위로 오르면 다시).
      <b>야간 · NVG</b> — WICS LED · CONS LT 5 V · 탐조등 VIS 는 'NVG 벗음 확인' 뒤에만 경고 없이 켜집니다(IR 250 W · 110 KIAS).
      <b>객실 문</b> — CLOSED · OPEN · LOCKED(60 KIAS 이하에서 여닫음 · 열림 60 · 활짝 잠금 140 KIAS 초과는 초과 기록) · 교관 '비행 중 열림' · <span style="color:#ffb000">CABIN DOOR OPEN LH/RH</span> ·
      호이스트 횡 팔은 교범 그림대로 +56.4 in(W/B 횡 CG). 프로파일 판정 · APU 단계 시간 · 밸브 점검 상승 크기 · TACTICAL 감도 · GS 1.3 dot 은 교범에 수치가 없어 이 앱이 정한 값입니다.</li>
  <li><b>교범 보완 Part A(🎬 시나리오 → 🚨 비상절차 → 🛠 흰수리 ADC · MFD/MC · 실속 · 진동 · 윈드실드 · 냉방)</b>:
      <b>ADC · AHRS</b>(FLM 3.8.1 · 7.5 · 7.15 표 11) — 센서마다 '고장'(신호 없음)과 '어긋남'을 넣습니다. 노브 N 이면 부조종사석 PFD 는 1번 · 기장석 PFD 는 2번 센서를 씁니다.
      어긋나면 두 PFD 에 <span style="color:#ffcc00">황색 비교 상자</span>(ALT 60 ft · 8,000 ft 위로 100 ft 까지 · IAS 둘 다 40 kt 이상에서 6 kt · HDG 5° · PIT 5° · ROL 6°) —
      ISI(자세 · 속도 · 고도) · 대기 나침반(기수)과 견주어 맞는 쪽으로 노브를 돌리면 "BOTH on ADC#" 이 뜹니다. 한쪽이 고장이면 흰색 상자 · 그 센서를 쓰는 PFD 에 적색 X.
      ADC 둘 다 고장이면 <span style="color:#ffb000">IAS</span> 주의 · AFCS ALT · IAS 가 풀리고, 노브 BACKUP 이면 "ADC on BU"(AFCS 는 ISI 자료 · MFD 에는 ISI 값이 안 보임) · 130 KIAS · 경사 30°.
      <b>MFD · CDU · MC</b>(3.8.2 · 3.8.3 · 3.12.10) — 한 MFD 는 🧰 계통 창(REV 2초 · 약 8초 자동) · 3개 이상 MFD · 2 CDU 는 MFD/CDU 회로차단기 Out → In(교관이 살아남/안 살아남을 고름) ·
      2 CDU 면 FMS 비행계획 입력 · 수동 무선 조정 · PERF 를 쓸 수 없습니다. MC 1 · 2 고장이면 PFD 의 AFCS 상태 · 자세계 · HSI 기수 창 · EIS TQ(대체 모드 EIS 의 MGB · FUEL P · HYD P · ACCP)에 적색 X,
      CAS 는 화재 경고만 남고 AFCS 상위모드를 걸 수 없습니다 — ISI · 대기 나침반 · 130 KIAS · 경사 30°.
      <b>엔진</b>(3.2.13 · 3.2.14) — 압축기 실속(쾅 소리 · 요 · TGT 오름 · NG/TQ/NP 출렁)은 컬렉티브 감소로 사라지는 것 · PCD IDLE 까지 가야 하는 것 · FLY 로 돌리면 재발해 EMER ENG SHUTDOWN 해야 하는 것 셋 ·
      비정상 엔진 소음(FOD)은 NG 를 따라 높낮이가 바뀌는 고주파 — 컬렉티브 감소 · LAND AS SOON AS PRACTICABLE.
      <b>진동</b> — 메인로터 RTB 수준 1 · 2 · 3(1/R 0.2~0.3 · 0.3~0.4 · 0.4 ips 이상 — PIP MAN VIB RTB 값 · 수준 3 은 PIP EXCEEDANCE) · 조종계통 되먹임 · 걸림 · 뻑뻑 · 헐거움(3.3.4) · 블레이드 실속은 STALL 주의 때 4/rev 떨림.
      <b>윈드실드 · 낙뢰</b> — 윈드실드 파손(3.12.8)은 75 KIAS · 피치 −5° 위(넘으면 한계 기록) · 낙뢰는 번쩍임과 함께 ADC1 · AHRS2 · MFD3 · 1 FADEC 가운데 하나가 잠시 고장 나고, 착륙 뒤 AWL 05-20-01 · 05-50-00 점검 19곳을 체크합니다.
      <b>냉방</b>(5.27 · 3.12.11) — ECS A/C HI · LOW 에서 압축기가 돌면 TQ +0.5% · 연료 약 +5 lb/hr · 증발기 출구 4°C 아래면 멈췄다 8°C 에서 다시 · 냉매 2.0 bar 이하면 멈췄다 2.5 bar 에서 다시.
      냉매가 새거나 압력이 이상하면 냉방장치 주의등 → ECS VENT 또는 OFF · 1 · 2 GEN 주의면 ECS OFF. 창 아래 '조치 확인'에 고장을 넣은 뒤 맞는 조치까지 걸린 초가 남습니다.
      <b>CAS 94</b> — SDS 31-50-04 경고 10 · 주의 68 · 조언 16(HOOK 두 줄은 뺐습니다) · 음성 · 되풀이 · 교범과 SDS 의 다른 점(LOW ALTITUDE "Minimums" · 1 GEN 띄어쓰기 · CABIN DOOR 오타)을 📋 CAS 94 탭에서 봅니다.
      DEV 크기 · 실속 간격 · 소음 높낮이 · 진동 세기 · 냉매 정상 압력 · 냉각 빠르기 · 낙뢰 뒤 일시 고장 시간은 교범에 수치가 없어 시뮬레이터가 정했습니다.</li>
  <li><b>교범 보완 Part B(🎬 시나리오 → 🚨 비상절차 → 🚪 흰수리 착수 뒤 탈출 · 구명보트 · ELT · HEELS)</b>:
      <b>착수 뒤 탈출</b>(FLM 3.13) — 착수 판정이 나면 창이 저절로 열립니다. 부주가 펴져 있으면 객실 문 대신 비상창(손잡이 → 밀기)으로 나갑니다.
      <b>구명보트</b>(5.25) — 끈 묶기 → 꺼내기 → 펼치기(5~10초 · 펼치는 동안 타지 않음) → 타기(10인승 · 15명까지) → 끈 끊기 순서 · 개인 S-ELT 는 A 형상 1 · B 형상 2.
      <b>AD-ELT</b>(5.29) — 5 G 이상 충격 또는 물 3 ft 아래면 저절로 떨어져 송신 · CPI 의 ARM 으로 손으로 펴기 · XMIT · TX TEST · RESET · 배터리 24시간(S-ELT 48시간).
      <b>HEELS</b>(5.30) — ARM 이면 4 G 또는 침수 센서 두 곳이 다 젖을 때 켜집니다(한 곳만은 켜지지 않음) · −15 °C 아래면 5분 예열 · 배터리로 10분 넘게 · 엔진 전원을 잃어도 켜집니다.
      <b>패스트로프 FAD</b>(5.26) — 📋 FAD 탭에서 좌 · 우 설치 · 로프 인원(한쪽 2명 · 557 lb)을 넣으면 W/B 에 들어가고, 한쪽만 쓰면 횡 CG 를 봅니다. 분리는 정한 순서를 지켜야 합니다.
      <b>PA</b>(5.23) — 회로차단기 AMP · CONT · VOL 과 DC NON-ESS 전원이 있어야 소리가 나고 SIREN · TRILL · PLAY 는 한 번 눌러 켜고 다시 눌러 끕니다(하나만). MIC 를 PA 로 두고 PTT 를 누르면 객실 방송 ·
      AUX-REC 를 누른 뒤 4초 안에 말하면 녹음되어 PLAY 로 다시 들립니다. 지상에서 크게 틀면 알림이 뜹니다.
      <b>객실 바닥 · 목차</b>(5.24 · 5장) — 바닥 하중 200 lb/sq.ft · 테이블 6.3 lb · 구급함 2개 · 5장 장비 목차는 A · B 형상에 따라 있는 장비가 다릅니다(AIS · Seaspray 는 A · Osprey · PS-LTE 는 B).
      호이스트 인양 하중 팔은 교범 5.23 6절대로 STA 164.6 · BL +56.4 in 로 고쳤습니다. 하강 속도(ft/min → G) · 가라앉는 빠르기 · HEELS 켜진 시간 · 탈출 인원은 교범에 수치가 없어 시뮬레이터가 정했습니다.</li>
  <li><b>교범 보완 Part C(🎬 시나리오 → 🚨 비상절차 → 🛫 흰수리 시운전 · 저속 속도계 · 환경 · 지상 운용)</b>:
      <b>시운전 점검</b>(FLM 2.3.3 · 2.3.4 · 2.5.2 · 2.8.3 · 7.9) — 지상 아이들(PCD IDLE) NG 약 68%(두 엔진 3% 안) · EOP 23~100 psi · MGB P 6 psi 이상 · HYD 2,700~3,200 psi,
      Runup(PCD FLY) NR · NP 96~104% · TQ 차 5% 안 · LOW ROTOR RPM 점멸 뒤 소등, TRAINING 엔진 NP 약 95% · ENG TRAIN HI · NORM 으로 돌리면 약 15초에 걸쳐 돌아옵니다. AFCS PBIT 는 지상에서 NR 이 오르면 저절로 돕니다.
      칸마다 ✓ · ✗ 로 기대값과 견주고, 최대 동력 점검(EPAC) 단추로 🛩 계통 4 의 점검을 겁니다.
      <b>저속 속도계</b>(4.6.1 · 7.15) — 이륙 때 40 KIAS · 높은 동력 상승 때 50 KIAS 아래에서 PFD 속도가 하향풍으로 흔들리고 20 KIAS 아래는 숫자가 사라집니다. 그 구간에 머물면 PFL 에 APM1 LOCAL FAIL 이 잠깐 뜨고 벗어나면 사라집니다. ISI 는 오를 때 20 kt 에서 켜지고 내릴 때 18 kt 에서 0 이 됩니다.
      <b>4장 목차</b> — 4.1 ~ 4.10 과 시뮬레이터에서 쓰는 곳.
      <b>저온 · 고온 · 해상</b>(2.11 · 2.2 · 1.1.6 · AWL) — 0 °C 이하에서 30분 넘게 멎었던 엔진의 첫 시동은 EOP 가 201 psi 를 넘어도 2분까지 황색으로 두고, 5분 안에 정상 범위로 돌아오지 않으면 알립니다. 배터리 전압 · SATCOM 예열(−20 °C) · HEELS 난방 · 환기구 커버(15 · 40 °C) · 지상 NGR 87% · 해상 비행 요건(구명조끼 · 보트 2척 · ELT)을 봅니다.
      <b>세척 · 건조</b>(AMM 12-20-06) — 세척 · 헹굼 · 건조 가동을 단계마다 시간을 재며 안내합니다(시동기 2분 · 세척 뒤 2시간 안 건조).
      <b>지상 운용</b>(1.6.3 · 1.3.1 · 2.4.1 · 2.7.1 · 1.4.4) — 로터 브레이크는 엔진 정지 뒤 NR 50% 아래가 정상 · 50~70% 는 긴급(그 뒤 비행 불가) · 70% 이상과 엔진이 FLY 로 도는 동안은 금지 · 1차 → 2차 5분 · 그 뒤 15분 간격 · 걸려 있으면 CAS RTR BRK ON.
      후진 지상 활주 · 등이 나온 채 활주(31 cm) · NOSE WHEEL LOCK 이 풀린 채 PCD 를 바꾸면 기록하고, 화물실 결박고리 강도를 방향마다 견줍니다.
      2번 엔진 아이들 NG · PBIT 시간 · 속도 요동 크기 · 저온 EOP 식 · 브레이크 감속은 교범에 수치가 없어 시뮬레이터가 정했습니다. 전 속도 IAS → CAS 표 · 고도계 위치오차 도표 · 함상 고박 절차는 교범 발췌본에 없습니다.</li>
  <li><b>AFCS 축</b>: 시작할 때 ALT 는 꺼져 있습니다. ALT 단독은 Vy 이상에서 피치 축(FMA 오른쪽 칸), Vy−5kt 아래로 내려오면 컬렉티브 축 — 옮겨 갈 때 받는 칸이 깜빡이고 풀림 경보는 울리지 않습니다. CRHT 는 늘 컬렉티브 축이고 바다 물결 · 갑판 가장자리의 전파고도 출렁임은 걸러 씁니다. VRS 에 들면 PFD 에 VORTEX RING · 음성 경고.</li>
  <li><b>CAS 쪽넘김</b>: PFD 메시지가 5줄을 넘으면 소프트키 <b>CAS</b> 가 살아나고, 누르면 <b>CAS UP · CAS DN</b> 으로 쪽을 넘깁니다.</li>
  <li><b>CDU TCAS</b>(홈의 Checklist 자리 · Checklist 는 Aircraft Systems 안으로 옮겼습니다) — KUH-1CG FLM 의 Traffic Settings: XPDR/TCAS MODE(Auto — 지상 · AGL 1,000ft 아래 TA Only, 위 TA/RA · TA Only · ALT Reporting · On · Standby — 뒤 셋은 TCAS 대기) · Altitude Display(Relative · Absolute · Altitude Range Normal · Above · Below · Unrestricted — 범위 밖 비위협 교통은 숨기고 TA · RA 는 늘 시현) · ADS-B(Traffic Display · Motion Vector · VECT Duration) · Transponder(Active XPDR · ADS-B TX · Flight ID · Code) · System Test(8초 시험 그림 뒤 "TCAS two system test passed").</li>
  <li><b>결빙</b>: 🌙 ENV '지면 기온'(METAR · 15 · 5 · 0 · −5 · −15°C)으로 외기를 고릅니다. 외기 5°C 이하에서 구름 속 · 비 · 짙은 안개에 들면 PFD 에 ICE DETECTED — 착빙이 쌓이면 SIM 필요 토크가 늘고(최대 8%), 엔진 방빙(NO1 · NO2 ENG A/I)이 꺼진 엔진은 n ENG ICING · 낼 수 있는 토크가 줄며, 피토 히트 OFF 면 PITOT ICING · 속도계가 굳습니다.</li>
  <li><b>공항 주기 기체</b>: 가까운 공항(12km 안) 활주로 옆 주기장에 S-92 · KA-32 · 흰수리 · Bell 206 · R22 · 팬더 · CN-235 일곱 기종이 차례로(로터 · 프로펠러를 멈춘 채) 서 있습니다(🌙 ENV 에서 끔).</li>
  <li><b>CDU 연료</b>: 연료 흐름 · END 아래에 예비(Return Fuel) 도달 시각 · 그때까지 갈 거리(지상속도) · 바닥까지 시간.</li>
  <li><b>교통 · 착함</b>: 🌙 ENV 의 교통 기종 · 장주비행 몫 · 3D 꼬리표(기종 · 상대고도 · NM) · 장주 위치 보고(무전). 함정 0.5NM · 500ft 안에서는 착함 신호(LSO — 좋음 · ▲▼ · ◀▶ · WAVE OFF · 착함)가 3D 위에 뜹니다.</li>
  <li><b>Cockpit</b>: 팝아웃 창 막대의 − · + 로 크기(50~100%) · 서치라이트가 켜지면 차양 위에 방향 지시기 · ⚙ 설정의 STICK 감도 · 데드존 · EXT 카메라 자리는 기억합니다.</li>
  <li><b>STICK(절차 훈련판)</b>: Cockpit Mode 화면의 STICK 으로 화면 조종간을 띄웁니다. 켜는 동안은 종합판(shinesong)과 똑같은 SIM 비행 모델로 조종합니다(컬렉티브 = 토크 · 사이클릭 = 자세 · 페달 = 요). 끄거나 Cockpit Mode 를 나가면 AFCS 비행으로 돌아갑니다.</li>
  <li><b>교통(🌙 ENV 교통량 1 · 3 · 5대)</b>: 흰수리 · Bell 206 이 번갈아 뜨고, 3D 화면에는 실제 모형(로터가 돌고 선회하면 기운다)으로 보입니다. 셋에 하나는 가까운 공항(15NM 안)에서 <b>장주비행</b>(왼쪽 장주 · 1,000ft AGL · 접지 후 이륙), 나머지는 <b>항로비행</b>(곧게 · 일부는 내 쪽으로 다가와 TCAS 연습). 낮에는 4km 밖이면 점으로, 밤에는 충돌방지등으로 보입니다.</li>
  <li><b>HEELS 등</b>(상부 콘솔 HEELS): OFF 꺼짐 · ON 켜짐 · ARM 이면 배터리가 연결된 채 주 발전기 둘이 모두 끊기거나 NR 84% 미만일 때 켜집니다 — Cockpit 모드에서 좌우 문 기둥(문이 있는 곳)에 녹색 띠로 켜집니다.</li>
  <li><b>Cockpit Mode</b>: 조종석 그림의 화면 · 콘솔 · CDU · <b>컬렉티브</b>(CDU 오른쪽) · <b>사이클릭</b>(좌우)을 누르면 크게 뜹니다(바깥을 누르면 닫힘).
      컬렉티브 — LDG LT(ON/OFF — 접혀 있으면 켜는 대로 펼쳐 전방 30° 를 비추고, 펼쳐 둔 자리는 그대로 켜고 끈다 · EXT 더 앞으로 · RET 접는 쪽으로 · 서치라이트보다 밝고 두 배 멀리) · 상부 콘솔 STOW SEL(3방향 · 놓으면 가운데 — LDG/SRCH 쪽으로 젖히면 그 등을 끄고 원위치로) · SRCH CTR(서치라이트 방향) · COLL TRIM · SRCH LT(누르면 ON/OFF · 위아래 광도) · OEI(한 엔진일 때 HI 2.5분 ↔ LOW 10분).
      사이클릭 — DISENGAG · AP CUT(빨간 단추) · 4-WAY BEEP · 손잡이 앞 PTT · FORCE TRIM RELEASE · G/SPEED.</li>
  <li><b>교신</b>: CDU AUDIO 에서 MIC(COM1 · COM2 · U/VHF)를 고르고 <b>🎙 PTT</b>(또는 사이클릭 · 조이스틱 PTT)를 누르는 동안 송신합니다.
      놓으면 그 주파수의 TWR · GND · APP 또는 Watchman(125.3 · 278.4)이 답하고, 화면에 조종사가 할 말(🎙 PILOT)이 뜹니다.
      관제 목소리 · 콜사인 · 임무(Sea patrol · MEDEVAC · SAR)는 🧰 도구 → ⚙ 설정에서 고릅니다.</li>
</ul>
`;
