'use strict';
// ══════════════════════════════════════════════════════
// 31c-help-guide2.js — ❓ 도움말 창의 📖 사용 안내 글 — 가운데 조각(4 PFD · HOVER PAGE)
//   앞 조각 · 읽는 법은 31b-help-guide.js 머리 글을 본다(관리 9 — 둘로 나눴다).
// ══════════════════════════════════════════════════════
(self.HELP_GUIDE_PARTS = self.HELP_GUIDE_PARTS || [])[1] = String.raw`<h3>4. PFD · HOVER PAGE</h3>
<ul>
  <li><b>PFD 배치</b>(실기 PFD 형식): 자세계 하늘·땅이 위쪽 전체를 덮고, 그 위에 <b>속도계</b>(왼쪽 · 아래 <b>GS</b> 칸)와
      <b>고도계 + 승강계</b>(오른쪽 · 위 <b>RA</b> 칸 — 2,500ft 위면 RA UP · 아래 <b>QNH</b> 칸)가 반투명으로 얹힙니다.
      아래쪽은 땅 빛이 이어진 위에 왼쪽 <b>엔진 파라미터</b>(TGT · NG · TQ1/TQ2 · NP1/NR/NP2), 가운데 HSI, 오른쪽 <b>레이더 고도계(CRHT)</b> 테이프가
      반투명으로 얹힙니다. <b>HSI 나침반 중심은 자세계 중심과 같은 세로선</b>이고, TAS · OAT · GS · ISA 는 HSI 왼쪽 아래에 한 줄에 하나씩 네 줄입니다.
      엔진 파라미터의 TQ 막대에는 HOV · Vy · MTA 선이 그대로 있고, TGT · NG · NP 값은 지금은 토크·NR·엔진 상태(AEO/OEI/IDLE)에서
      어림한 값입니다(엔진 모델은 차차 갖춥니다). 엔진이 돌면 <b>NP 는 거버너가 100% 를 지키고</b>, 레버를 내려 NR 이 넘치면
      바늘이 갈라져 NR 만 오릅니다(출력을 넘겨 당겨 NR 이 처지면 NP 도 함께 처짐). NR 막대 띠는 자동회전 RPM 수정표(녹 88~110 · 황 84~88/110~114 · 적)입니다.</li>
  <li><b>NAV SRC</b>(PFD 소프트키 <b>Active NAV</b> — FCP 버튼은 없앴습니다): NAV1 → NAV2 → FMS. NAV1·NAV2는 CDU에서 튜닝한 국을 따라가고, 이름도 그 국에 맞춰 VOR1 · LOC1(로컬라이저) · TCN1(함정 TACAN)처럼 바뀝니다.</li>
  <li><b>AIP 계기 접근 절차</b> — 비행계획 ＋ ADD APPROACH 에 AIP 차트(AD 2.24)의 접근이 공항마다 들어 있습니다
      (ILS · LOC · VOR · TACAN · RNP · IAF/IF → FAF → 시단 → 실패접근). 웨이포인트에는 차트 고도 제약(AT · 이상 · 이하)이 실리고,
      VNAV 를 켜면 그 고도를 따릅니다(저절로 켜지지는 않습니다). 같은 활주로에 IAF 가 여럿이면 이름 끝에 · IAF 를 붙여 나눴습니다.</li>
  <li><b>AIP 출발 절차(SID)</b> — 비행계획 IFR → DEP 에서 고릅니다. RNAV/RNP SID 는 코딩 표의 경유점 그대로, 재래식 SID 는 차트의 VOR/DME 점
      (예: <b>KWA R037 D10</b> — KWA 037° 방사선 10NM)을 이어 만들었습니다(바람 없이 계산한 선회점). 레이더 유도만 하는 RADAR 출발은 경유점이 없어 목록에 없습니다.</li>
  <li><b>접근절차 자동 튜닝</b> — 비행계획에서 접근절차를 불러오면(＋ ADD APPROACH) <b>NAV1 은 그 공항의 VOR</b>,
      <b>NAV2 는 그 활주로의 LOC</b> 주파수로 저절로 맞춥니다(알림으로 보여 줍니다). VOR 은 절차 경로에 든 VOR →
      비행장 자료의 VOR(공항 25NM 안 — 주파수가 같은 먼 국은 잡지 않습니다) → 공항에서 가장 가까운 VOR(30NM 안) 순으로,
      LOC 는 절차 이름의 활주로(RWY 36R) → 같은 방향 → 그 공항의 다른 LOC 순으로 고릅니다. 맞출 국이 없으면 그대로 둡니다.</li>
  <li><b>RNP</b>: FCP 아래 줄. <b>4 / 2 / 1 / 0.3</b> NM — CDI 최대편위(스케일)를 정합니다.</li>
  <li><b>MG (Slaved) / DG</b> — 방향 기준(MAS). <b>LOWER 창 AHRS 패널</b>에서 정합니다: <b>AHRS 노브</b>(1 · N · 2 · BACKUP)가 PFD 에 쓰는 AHRS 를 고르고
      (2 면 AHRS 2, 그 밖은 AHRS 1), 고른 AHRS 의 <b>TG/MG DG</b> 버튼이 들어가 있으면 DG · 나와 있으면 MG(Slaved) 입니다.
      DG 일 때 고른 AHRS 의 <b>HIQ</b> 노브를 돌리면 한 칸에 1° 씩 HSI 를 맞춥니다(노브는 다시 가운데로).
      3D 창(Cockpit Mode)의 MG/DG 버튼은 없앴습니다 — <b>기종마다 제 패널</b>에서 정합니다
      (팬더 하부 콘솔 DG 스위치 · CN-235 계기판 · KA-32 센터 콘솔 <b>HDG SYS MAG/GYRO</b> 스위치와 SET −/+ ·
      Bell 206 · R22 계기판 방향지시계 오른쪽 아래 <b>SLAVE/FREE</b> 스위치와 왼쪽 아래 노브 — 노브 왼쪽 반 −1° · 오른쪽 반 +1°).
      <b>MG (Slaved)</b> — 방향 자이로를 <b>지구 자기장</b>에 늘 맞춥니다: HSI 가 지도와 꼭 맞습니다(처음 상태).
      <b>DG</b> — <b>방향 자이로만</b>으로 방향을 정합니다: 지구 자전 등으로 <b>1시간에 약 6°</b> 씩 HSI 가 어긋나고
      (비행 중에만 · 배속이면 그만큼 빨리), 패널의 HIQ 노브 · <b>− / +</b> 로 HSI 를 <b>왼쪽 / 오른쪽 1°</b> 씩 맞춥니다.
      자기 나침반(스탠바이)과 견주어 맞추십시오.
      DG 이면 PFD 의 HDG 칸 왼쪽에 호박색 <b>DG</b> 가 뜹니다.<br>
      <b>HSI · HDG 칸 · HDG 유지(HDG 상위모드)</b>는 이 계기 헤딩을 따르므로, 오차가 쌓인 채 HDG 로 날면
      <b>실제 기수는 그만큼 비껴</b> 갑니다(예: 오차 −6° 면 HDG 090 으로 날아도 실제로는 096).
      <b>지도 · 3D · NAV(GPS 항법)</b>는 실제 기수를 쓰므로 그대로 맞습니다.
      <b>MG</b> 로 돌아오면 곧 다시 자기 헤딩에 맞습니다.</li>
  <li><b>SUSP</b>(PFD 소프트키 — 넘어갈지 정할 자리에서 OBS 칸이 SUSP 로 바뀝니다 · FCP 버튼은 없앴습니다): 켜지면 칸 아래 녹색 바. <b>시퀀싱 보류</b> — 켜져 있으면 활성 웨이포인트를 지나도
      <b>다음으로 넘어가지 않고</b> 그 구간의 코스를 계속 따라갑니다. <b>마지막 지점이어도 NAV 가
      풀리지 않아</b>, 홀딩이나 미스드어프로치를 계속 수행할 수 있습니다.
      비행계획에 <b>홀딩이 걸리면 저절로 켜지고</b>(버튼에 「자동」 표시), 그만하고 다음 절차로 가려면
      <b>SUSP 를 눌러 풀면</b> 곧바로 다음 지점으로 넘어갑니다. 손으로 켠 경우에는, 풀 때 지점을
      이미 지나쳤으면 다음 지점으로 넘기고 아직 앞이면 그대로 그 지점으로 갑니다.
      <b>RESET</b>·<b>CLR</b> 하면 풀립니다.</li>
  <li><b>SIM SPD</b>: <b>×1 / ×2 / ×4 / ×8</b> 배속(2×2 로 놓았습니다). 홀딩 한 바퀴 4분, 절차 하나 20분을 실시간으로
      기다리지 않아도 됩니다. <b>시뮬 시간만 빨리 흐르고 계산은 그대로</b>라 항적·진입·타이머가
      실시간과 같습니다(프레임을 건너뛰지 않습니다). <b>RESET</b> 하면 ×1 로 돌아옵니다.</li>
  <li><b>STOP WATCH</b>: 시뮬 시간으로 갑니다 — <b>배속에 비례</b>해 빨라지고 <b>시뮬을 멈추면 함께 멈춥니다</b>.
      그래서 배속을 걸어도 이걸로 <b>아웃바운드 1분·선회 시점</b>을 그대로 잴 수 있습니다
      (홀딩 레그 타이머와 같은 시간축). <b>GPS 모드</b>는 실제 비행이므로 실시간으로 갑니다.
      위쪽 <b>시각</b> 표시는 언제나 실제 현재 시각입니다.</li>
  <li><b>GSPD 작동 중에는 NAV·OBS 가 조향하지 못합니다.</b> GSPD 는 요/롤 축을 가져가
      (요 조작은 <b>ANTI-TORQUE PEDAL</b> 전용) 오토파일럿이 뱅크를 지령해도 기수가 돌지 않습니다.
      이때 NAV·OBS 버튼은 <b>빗금으로 흐리게</b> 표시되고 FMA 는 <b>GS·NAV대기</b>로 바뀝니다.
      GSPD 를 끄면 그대로 이어서 조향합니다(설정은 유지).</li>
  <li><b>NAV 오토파일럿</b>: 코스선을 선택한 각도로 인터셉트한 뒤 롤아웃해 추종합니다.
      NAV 옆 <b>45°</b> 버튼으로 인터셉트 각도를 <b>30 / 45 / 60°</b> 중에서 고릅니다.
      <b>FMS</b>는 실기처럼 그 각을 <b>끝까지 일정하게</b> 지키다가 표준선회로 코스에 눕습니다 — 웨이포인트 가까이서도 그 점으로 직행하지 않고,
      코스에 다 붙기 전에 웨이포인트 <b>옆(abeam)</b>을 지나면 다음 구간으로 넘어가 같은 각으로 이어 잡습니다.
      그 각보다 가파르게 다가오고 있으면(플라이바이 선회 · HDG 로 가로질러 오다 NAV) 표준선회 원호로 앞당겨 돌아 코스를 넘지 않습니다.
      <b>VOR/LOC</b>는 그 각으로 잡기에 국이 너무 가까우면 <b>국으로 직행</b>하며, 이때 FMA에 <b>NAV DIR</b>로 표시됩니다.
      <b>측풍에서는 편류수정각(WCA)</b>을 자동으로 넣어 기수를 바람 쪽으로 틀고 대지트랙을 코스에 맞춥니다.
      VOR/LOC 소스일 때는 편위를 거리(NM)가 아닌 <b>각도(최대편위 10°)</b>로 보아 실제 수신기처럼 동작합니다.</li>
  <li><b>홀딩 패턴</b>: CDU <b>Flight Plan</b>의 각 웨이포인트 행에 있는 <b>HOLD</b> 버튼으로 설정합니다.
      <b>선회방향(LEFT/RIGHT)</b>, <b>인바운드 코스(°M)</b>, <b>레그(TIME 30~180초 / DIST 1~20NM)</b>를 고르고 ENTER 하면
      지도에 노란 레이스트랙으로 그려집니다. <b>NAV 오토파일럿</b>이 그 웨이포인트를 활성으로 잡으면 자동 무장되고,
      FMA에는 <b>HOLD ARM</b> → 진입 후 <b>HOLD D/P/T</b>(진입 방식)로 표시됩니다.
      홀딩 중에는 웨이포인트 시퀀싱이 멈추며, 빠져나가려면 <b>DEL HOLD</b>로 홀딩을 지웁니다.</li>
  <li><b>진입 절차(Entry)</b> — 판정 기준은 <b>픽스 도달 시점의 기수</b>와 인바운드 코스의 각도 차이입니다.
      표준(우선회) 기준 상대각 <b>r = 기수 − 인바운드 코스</b>(좌선회는 좌우 대칭):
      <table style="margin:4px 0;border-collapse:collapse;font-size:11px;">
        <tr><th style="text-align:left;padding:2px 8px 2px 0;">구역</th>
            <th style="text-align:left;padding:2px 8px 2px 0;">범위</th>
            <th style="text-align:left;padding:2px 0;">절차</th></tr>
        <tr><td style="padding:2px 8px 2px 0;"><b>직진</b><br>Direct</td>
            <td style="padding:2px 8px 2px 0;">r 0~180°<br>(180°)</td>
            <td style="padding:2px 0;">픽스 통과 즉시 <b>그려진 홀딩 트랙을 그대로 따라</b> 선회·비행</td></tr>
        <tr><td style="padding:2px 8px 2px 0;"><b>평행</b><br>Parallel</td>
            <td style="padding:2px 8px 2px 0;">r 180~290°<br>(110°)</td>
            <td style="padding:2px 0;">픽스 통과 후 <b>지상항적이 인바운드 역방위각</b>이 되게 기수를 잡고 레그 시간(기본 1분) 비행 →
                <b>좌장주면 우선회 · 우장주면 좌선회</b> 후 인바운드 트래킹</td></tr>
        <tr><td style="padding:2px 8px 2px 0;"><b>눈물방울</b><br>Teardrop</td>
            <td style="padding:2px 8px 2px 0;">r 290~360°<br>(70°)</td>
            <td style="padding:2px 0;">픽스 통과 후 홀딩 패턴의 <b>3선회지점</b>(아웃바운드 레그 끝)으로 직행 →
                그 지점부터 홀딩 트랙 추종</td></tr>
      </table>
      진입이 끝나면 <b>지도에 그려진 레이스트랙 자체를 목표 경로로 추종</b>합니다(경로 추종 방식).
      패턴은 현재 대기속도의 <b>표준선회 반경</b>과 레그(시간·거리)로 그려지고, 항공기는 그 선을 따라 돕니다 —
      무풍에서 <b>패턴 이탈 평균 0.05NM</b>. 바람이 있으면 편류수정으로 대지항적을 패턴에 맞춥니다.
      합류 시 <b>CDI·코스선이 대기 인바운드 코스로 전환(Twist)</b>되고,
      홀딩이 걸린 웨이포인트에서는 <b>NAV 오토파일럿이 해제되지 않습니다</b>(픽스를 지나도 계속 홀딩).</li>
  <li><b>선회 선행</b>: 웨이포인트에서 다음 레그로 꺾을 때 <b>d = R·tan(θ/2)</b> 만큼 미리 선회를 시작합니다
      (R 은 지상속도·실제 뱅크 기준). VNAV 의 TOD 도 레그 방향 거리와 지상속도로 계산합니다.</li>
  <li><b>방위 표기는 모두 자북(°M)</b>입니다 — HDG·CRS·BRG·NAV SOURCE·지도 BRG 라벨·비행계획 구간방위·바람·선박 침로.
      지도의 선과 거리는 정확도를 위해 내부적으로 진북(대권) 기하로 계산하고, 화면 숫자와 입력만 자북으로 변환합니다
      (한국 자기편차 9°W 기준). 측정자는 <b>°T / °M</b>을 함께 표시합니다.</li>
  <li><b>NAV SOURCE 판독</b>(오른쪽 아래 칸 — CRHT 계기를 2/3 높이로 줄이고 그 밑에 둠, HSI 와 겹치지 않음): <b>FMS · NAV1 · NAV2</b> 세 소스가 각각 가리키는 지점의
      <b>명칭 · 방위 · 거리</b>를 소스마다 두 줄(윗줄 소스·명칭, 아랫줄 방위·거리)로 동시에 표시합니다. 현재 선택된 소스는 배경 강조로 구분되며,
      좌우의 <b>BRG1 · BRG2 판독을 모두 대신합니다</b> — 같은 값을 두 번 적지 않습니다.
      <b>나침반의 BRG1(파랑) · BRG2(녹색) 니들</b>은 그대로이고, 하단 <b>BRG</b> 버튼으로 켜고 끕니다.</li>
  <li><b>순서 바꾸기</b>: 비행계획 목록에서 각 줄 왼쪽의 <b>≡ 손잡이</b>를 <b>끌어서</b> 순서를 바꿉니다
      (터치·마우스 모두 됩니다). 놓으면 <b>번호가 1,2,3… 로 다시 매겨지고</b>, <b>활성 웨이포인트</b>는
      자리가 아니라 <b>그 지점</b>을 따라갑니다. 손잡이 밖을 누르면 종전대로
      웨이포인트 카드가 열립니다.</li>
  <li><b>CRS 라벨을 누르면 지금 자리로</b>: PFD 의 <b>CRS</b> 글자를 누르면 코스선이
      <b>지금 있는 자리를 지나도록</b> 다시 잡힙니다(FMS 는 활성 웨이포인트, VOR 은 그 국 기준).
      먼 거리에서 코스선이 항공기를 비켜 가던 것을 바로잡았습니다 — 대권의 방위는 양 끝에서
      다르므로(수렴각), 지점에서 잰 방위로 코스를 잡아야 선이 정확히 항공기를 지납니다
      (80NM 에서 약 1.1NM 어긋났습니다).</li>
  <li><b>Direct To 는 언제든 다시</b>: <b>이미 활성인 지점</b>이어도 버튼을 누르면 <b>지금 있는 자리에서</b>
      그 지점으로 코스를 다시 잡습니다(코스에서 밀려난 뒤 「여기서 다시 곧장」 이 필요한 때를 위해서입니다).
      이렇게 잡은 구간의 <b>레그 코스는 항공기를 따라 계속 다시 잡힙니다</b> — 카드에 <b>「레그 코스 · 현 위치」</b>
      로 적히고, 카드를 열어 둔 채 날면 값이 따라 움직입니다. 늘 현재 위치를 지나는 선이므로
      <b>이 구간에서는 CDI 편차가 0</b> 입니다(코스를 정해 두고 인터셉트하려면 왼쪽 <b>진입 코스</b>를 쓰거나
      FCP 의 <b>CRS</b> 로 코스를 정하십시오 — 그때는 코스가 굳고 편차가 살아납니다).
      비행계획을 따라 다음 지점으로 넘어가면 종전대로 <b>구간(leg) 코스</b>로 돌아갑니다.</li>
  <li><b>진입 코스</b>(웨이포인트 카드): <b>Direct To</b> 버튼이 반으로 나뉘어, <b>왼쪽</b>에서
      <b>그 지점으로 향해 들어갈 방위(°M)</b>를 직접 넣습니다 — <b>OBS 모드처럼</b> 접근 방향을
      골라서 들어갈 수 있습니다. 누르면 <b>아래 빈 자리에 숫자판</b>이 펴지고(값 칸은 그대로 보입니다),
      ENT 하면 그 지점이 활성이 되며 <b>CDI · 지도 코스선 · NAV 오토파일럿</b>이 모두 그 선을 씁니다.
      <b>비우고 ENT</b> 하면 해제되어 앞 지점에서 이어지는 레그 코스로 돌아갑니다.
      <b>오른쪽</b>은 종전 그대로 <b>➤ Direct To</b> — 지금 자리에서 곧장 그 지점으로 갑니다.</li>
  <li><b>웨이포인트 상세</b>: 비행계획 목록에서 <b>항목을 누르면</b> 카드가 열립니다.
      <b>이름 · 좌표</b>를 고치고, <b>VNAV 고도 / 오프셋</b>(지점보다 몇 NM 앞에서 그 고도에 닿을지)을 넣고,
      <b>HOLD</b> 설정과 <b>삭제</b>를 여기서 합니다.
      활성 웨이포인트로 잡으려면 카드 안의 <b>➤ Direct To</b> 를 누릅니다
      (종전에는 목록을 누르면 곧바로 활성이 돼 되돌릴 수가 없었습니다).
      VNAV 고도를 비우고 ENTER 하면 해제됩니다.</li>
  <li><b>웨이포인트 추가</b>(<b>Add WPT</b>): <b>입력 방법을 먼저</b> 고릅니다 —
      <b>LAT/LON</b>(좌표 직접) · <b>RAD/DIS</b>(기준점·방위·거리) ·
      <b>RAD/RAD</b>(두 기준점 방위의 교점) · <b>P.POS</b>(지금 있는 자리).
      그 아래에 <b>IDENT · IFR 절차 · 국내 공항</b> 프리셋이 있습니다.
      P.POS 로 만들면 곧바로 상세 카드가 열려 이름·좌표를 다듬을 수 있습니다.</li>
  <li><b>출발지(ORIGIN)를 넣어도 항공기는 옮기지 않습니다.</b> 다른 공항에서 시작하려면 3D 버튼 줄(Cockpit Mode 에서도)의
      <b>✈ 시작 위치</b>로 공항과 시작 자리(활주로 위 셋 · 활주로 끝에서 5NM · 1500ft 공중 여섯)를 고릅니다 — 처음 시작할 때와 같습니다.</li>
  <li><b>방위 · 거리 입력</b>: RAD/DIS · RAD/RAD 는 <b>값 칸 바로 아래에 숫자판이 함께</b> 있습니다.
      칸을 눌러 고르고 숫자판으로 칩니다 — <b>다른 화면으로 넘어가지 않아</b> 넣은 값과 결과 좌표를 같이 봅니다.
      <b>ENT</b> 를 누르면 다음 칸으로 저절로 옮겨 갑니다.
      범위를 벗어난 값(방위 0~360, 거리 0.1~400NM)은 알리고 <b>원래 값을 그대로 둡니다</b>.
      웨이포인트 카드의 <b>VNAV 고도 · 오프셋</b>, <b>홀딩 설정</b>의 <b>INBD CRS · 시간/거리</b>도 같은 방식입니다.
      홀딩 시간은 이제 <b>아무 값이나</b>(10~600초) 넣을 수 있습니다 — 종전에는 30·60·90·120·150·180초만 골랐습니다.</li>
  <li><b>PFD 소프트키</b>(PFD 바로 아래 12칸 — KUH-1CG FLM 그림 5~8 의 트리): 최상위 Map Range − · Map Range + · <b>PFD Map Settings ▸</b> · Traffic Map · <b>PFD Settings ▸</b> · <b>OBS</b> · <b>Active NAV</b> · <b>Sensors ▸</b> · <b>Hover Display</b> · <b>Hover Position</b> · CAS · <b>SIM</b>.
    <b>OBS</b> 는 지금 FCP 와 같고(NAV 로 날며 홀딩 지점 · 비행계획 마지막 지점(접근 끝 · 미스드어프로치)을 향하거나 보류 중이면 <b>SUSP</b> 로 바뀌어 옛 FCP 의 SUSP 처럼 다음 지점으로 넘어가지 않게 붙잡고, 다시 누르면 풀어 다음으로 — 걸려 있으면(손으로 켬 · 홀딩으로 저절로) 녹색 바), <b>Hover Display · Hover Position</b> 은 옛 FCP 의 HOVER PAGE · HOVER POS(FCP 버튼은 없앴습니다), <b>SIM</b> 은 옛 FCP 의 SIM 버튼(조종간으로 직접 모는 모드 — FCP 버튼은 없앴습니다), <b>Active NAV</b> 는 NAV1 → NAV2 → FMS 로 돌며(로컬라이저를 맞추면 LOC1 · LOC2), Map Range −/+ 는 지도 축척.
    ▸ 칸은 하위 메뉴 — PFD Map Settings(Map Layout ▸ · Detail · Traffic · Terrain · WX Overlay · Lightning) · PFD Settings(<b>Bearing1 · Bearing2</b> OFF → NAV1 → NAV2 → FMS · Other PFD Settings ▸ Altitude Units ▸ Meters · <b>IN · HPA</b>) · Sensors(RA Settings ▸ RA1 · RA2).
    <b>Back</b> 은 한 단계 위로, 45초 동안 누르지 않으면 최상위로 돌아갑니다. 켜진 기능은 칸 아래 녹색 바, 지금 쓸 수 없는 칸은 회색. Traffic · Terrain · WX · Detail · Map Layout · Meters · RA · CAS 는 아직 고른 상태만 기억합니다.</li>
  <li><b>FCP</b>(실기 AFCS 조작 패널 모양 — 옛 FCP 의 줄들과 SIMPLE/FULL 탭은 없앴습니다. 모든 버튼이 이 패널과 PFD 소프트키로 옮겨 왔습니다): 왼쪽은 실기 패널(IAS · HDG · VS · ALT.A · ALT · CR.HT / NAVD CPL · T-DOWN · T.D.HOV · H.HT | BARO · UPLIM / CRS · DH), <b>UPLIM 오른쪽 구분선 뒤</b>는 사용자 기능 — <b>WIND DIR · WIND SPD</b> 노브(위아래) · <b>RNP</b> · <b>SIM SPD</b> · <b>FORCE TRIM · G/A · GSPD</b>(윗줄) · <b>COLLECTIVE TRIM · 4-WAY TRIM · ANTI-TORQUE PEDAL</b>(아랫줄). PFD 창이 좁으면 오른쪽 영역은 아래 줄로 내려갑니다. 위 줄 <b>IAS · HDG · VS · ALT.A · ALT · CR.HT</b>, 아래 줄 <b>NAVD CPL · T-DOWN · T.D.HOV · H.HT</b>, 오른쪽 <b>BARO · UPLIM / CRS · DH</b>.
    노브는 왼쪽(‹) · 오른쪽(›)을 누르면 돌고(누르고 있으면 계속), 가운데를 누르면 PUSH — IAS · HDG · CRS 는 지금 FCP 의 이름 버튼, CR.HT 는 CRHT 유지, BARO 는 STD(1013).
    노브 아래 작은 숫자가 지금 기준값이고, 걸린 모드는 녹색으로 켜집니다. UPLIM · DH 와 빈 버튼 둘은 아직 자리만 있습니다.</li>
  <li><b>S-92 AFCS · MSP</b>(센터 페디스털 — 63g-s92afcs.js): <b>AFCS 판</b> FD COUPLE(축 하나라도 결합이면 초록 ON · 누르면 결합만 풀려 모드는 PFD 명령 막대로 남고 FMA 가 흰 글씨 · 다시 누르면 결합) ·
    FD SELECT(CFD 를 돌리는 FCC) · AP 1 · 2 · <b>ATT/SAS</b> 지시등(ATT = AP 하나 이상 · SAS 1 · 2 ON · PRI 하나 이상 · TRIM CYCLIC · YAW — 아니면 SAS 로 상위모드를 쓸 수 없습니다) ·
    SAS ON/OFF · PRI/SEC(SSAS 로는 이륙하지 않습니다 — 땅에서 CHECK AFCS MODE) · TRIM COLL(꺼지면 컬렉티브 유지 · 비퍼 없음) · RESET(1초 DGRD 지움 · 5초 웜 리부트) · 오버헤드 AP PWR RESET(콜드 리부트 · AUTOPILOT n FAIL · BIT 뒤 끊긴 FCC).
    <b>MSP</b> 위 IAS · ALT · HDG · SBY(모두 풀고 Decouple) · 아래 CRUS · APP · TEST · 화면 위아래 소프트키 넷씩 — CRUS(ALTP · RALT · VS · GA / NAV · VNAV · SAR) · SAR(ALTP · RALT · ATPT · GA / SRCH · APP1 · APP2 · MOT) ·
    APP(ALTP · RA · VS · GA / ILS · BC · VAP — FCC −111 이면 항법 소스대로 ILS · VAP 쪽으로 곧장) · TEST(땅에서만 — ACCL NULL · PFLT BIT 를 0.5~2초 눌렀다 놓기 · MAIN BIT). ARM 은 흰 · CAP · ON 은 초록.
    PFLT BIT 는 GND PUMP · AC · ROTOR BRAKE 가 있어야 하고 화면 안내(SET SAS 1 OFF …)를 10초 안에 따르면 저절로 넘어가며(넘으면 CONT TEST) 끝나면 두 FCC 가 끊깁니다 — AP PWR RESET 1 · 2.
    50 KIAS(Vmin) 아래는 RALT 만 걸립니다(SAR 모드 제외) · AP 0 · PSAS 하나면 AFCS Vne 120 KIAS. MFD UTIL ▸ AFCS 에서 AP · PSAS · FCC · MSP 고장을 넣고(잠김) · UTIL ▸ CONFIG ▸ AMS 에서 AMS 3.2(FD SELECT 쪽 MSP 만 · ALTP 500fpm) · 4.1 · 5.1 · FCC −111 을 고릅니다.</li>
  <li><b>SIM 항공역학 보완</b>(14d-simaero.js · 값은 00-params.js TUNE.aero · aeroAc): <b>무게</b>가 기준보다 무거우면 같은 속도에 기수가 들고, <b>무게중심</b>이 한계 폭 가운데 60% 밖이면 자세가 옮겨 갑니다(뒤 + 기수 듦) · AFCS 없이 날면 <b>장주기 피치 진동</b>(약 20초)이 생기고 빠를수록 기수가 듭니다(Bell 206 · R22 는 팬더 조종감에 맞춰 이 진동을 뺐습니다 — 대신 SAS 가 없어 늘 흰수리 AP OFF 의 20% 만큼 자세가 천천히 흘러갑니다) · <b>AP OFF</b>(흰수리 · S-92 · 팬더): AP1 · AP2(팬더 LANE)는 주 · 예비라 하나만 켜져 있어도 AFCS 를 다 쓰고, 둘 다 끄면 SAS 도 없어 자세가 제자리에 서지 않고 몇 초 안에 눈에 띄게 벗어나 커집니다(FMA OFF · 손으로 계속 잡아야 합니다 · 값은 TUNE.aeroAc unP · unR) · <b>사이클릭 여유</b> — 뒤 무게중심이면 VNE 아래에서도 전방 끝, 앞 무게중심 · 배풍이면 후진 끝에 닿아 속도가 더 늘지 않습니다(경고문은 띄우지 않습니다) · 경사 · 끌어올림의 <b>G</b>(PFD)가 늘면 후퇴익 실속 속도가 낮아집니다 · 페달로 만든 <b>옆미끄럼</b>은 항력 · 토크 · 상반각 경사를 낳습니다 · 쌍발 정지 뒤 <b>NR 처짐</b>은 기종 로터 관성대로이고 반응 시간 · 가장 낮은 NR 로 회복을 판정합니다(토스트 · 강평 기록) · NR 90% 아래면 <b>꼬리로터</b>가 약해집니다(KA-32 동축은 없음) · <b>자동회전</b> 중 PFD 에 최소 강하 · 최대 활공 속도 · 바람 8kt 넘으면 능선 <b>지형풍</b>(풍하측 하강 · 난류 · 풍상측 상승). 기종 자세 표 · 관성은 교범 자료가 없어 지은 연습 값입니다 — 흰수리 HUMS 맞춤(16,000~18,300lb · 가운데 무게중심)과 S-92 4축 AFCS 표는 그대로 둡니다.</li>
  <li><b>시뮬레이터 보완</b>(14e-simeng · 14f-simenv · 29c-sky · 69b-obst · 16b-sndfx · 03c-pfd-svs · 33c-tfcapt · 15d-outview · 값은 00-params.js TUNE.eng · engAc · wx): <b>엔진</b> — 토크는 FADEC 가속 한계로 따라가고, 빨리 올리면 NG 가 늦고 TGT 가 잠깐 넘칩니다 · <b>연료 좌우</b>가 쏠리면(S-92 · KA-32 · 팬더) 무거운 쪽으로 기울고 PFD 에 LAT CG · <b>HIFR</b>(⛵ SHIP 메뉴) — 비행갑판 옆에 함정과 같은 빠르기로 25초 머물면 호스 연결 · 급유, 자리를 벗어나면 BREAKAWAY · <b>윈드시어</b>(🎬 시나리오) — 마이크로버스트 속으로 들어가면 맞바람이 늘었다가 하강기류 · 뒷바람으로 WINDSHEAR · <b>후류</b> — 큰 기체 뒤 · 아래 60m 안 · <b>장애물</b> — 풍력 단지 · 바다 다리 주탑 · 항만 크레인 · 병원 헬기장(CDU Nearest → Helipad · Obstacle · 자리 · 높이는 대략이라 실제 운항은 기관 자료로) · <b>하늘</b> — METAR 구름 여러 층 · 별 · 달 · 도시 불빛 · 해 눈부심 · 바다 반짝임 · <b>소리</b> — BVI · 다른 항공기 좌우 · 도플러 · <b>SVS</b>(흰수리 PFD · ⚙ 설정) · <b>공항 이착륙 교통</b>(⚙ · 🎬 — TCAS 연습) · <b>게임패드 진동</b>(⚙ 조이스틱) · <b>바깥 창</b>(⚙ — 왼쪽 · 오른쪽 · 발밑 창을 새 창으로 띄워 다른 모니터에 · 팝업 허용).</li>
  <li><b>500MD Defender</b>(75-md500.js · 15e-heli3d-md500.js · 시작 화면 기종 500MD): 육군 단발 터빈 경헬기 — 비행 모델 · 엔진 시동 · 연료 · 무게는 Bell 206 갈래를 함께 쓰고 성능(VNE 152kt · 최대 3,000lb · 연료 64gal)은 공개 제원에 맞춘 근사값입니다. 3D 모형은 알 모양 동체 · T 꼬리 · 5날개 주로터 · 올리브 도색. <b>조종석</b>은 접이식 MFD 두 대(왼쪽 부조종사 · 오른쪽 기장) 가운데에 예비 아날로그 계기 — MFD 왼쪽 단추 PFD · ENG · NAV · SYS · SWAP, 오른쪽 단추 D/N(야간) · SYNC(헤딩 버그 맞춤) · RNG+ · RNG− · ACK(주의등 알았음), 아래 노브 BRT(밝기)와 HDG(헤딩 버그 5°) · NAV 화면에서는 RNG — 노브 왼쪽 반 −, 오른쪽 반 +. 위 가운데 <b>경첩 나사</b>를 누르면 MFD 를 접고 폅니다.</li>
  <li><b>S-92 AFCS 토크 한계</b>(63g-s92afcs.js · SIM): 컬렉티브가 AFCS 에 결합된 4축 운용(ALT · VS · RALT · GS …)에서 IAS 가 Vy(80kt) 이상이면 AFCS 가 거는 토크(계기 토크 · 꼬리로터 몫 포함)를 <b>86%</b> 에서 멈춥니다 — 높은 고도를 골라도 86% 로만 오르고, 모자라면 고도가 조금 빠집니다. Vy 아래 · OEI · 손 레버는 막지 않습니다. <b>4축 출렁임 줄임</b>: IAS 는 자세만 잡지 않고 속도 · 가감속을 보고 자세를 고치며(돌풍 · 손 떨림이 속도로 번지지 않게), ALT 는 S-92 의 느린 토크에 맞게 1ft 에 8fpm · 2.5초 앞을 보고, AFCS 가 피치를 쥐고 있으면 조종간 10% 까지는 무시합니다(멈춤쇠 — 더 밀면 fly-through).</li>
  <li><b>S-92 SAR AFCS</b>(63h-s92sar.js · SIM 에서 · FD 가 ATT 일 때): MSP SAR 쪽은 셋 — <b>SAR APP1</b>(ALTP · RALT · ATPT · GA / SRCH · APP1 · APP2 · MOT) ·
    <b>SAR APP2</b>(ALTP · RALT · ATPT · DPT / SRCH · VHLD · APP2 · MOT) · <b>SAR HOV</b>(PHLD · RALT · ATPT · DPT / CHOV · VHLD · APP2 · MOT) — 모드에 따라 저절로 넘어갑니다.
    접근은 <b>선(The Line)</b>을 따릅니다 — 높이 = 목표 높이 + 2.77ft × (속도 − 끝 속도). 선보다 높으면 속도를 지키고 500fpm(MOT 750ft · ATPT 500ft 위는 750fpm)으로 내려가고 ·
    낮으면 높이를 지키며 감속 · 선 위에서는 1.2kt/s(ATPT 1.8)로 감속하며 선을 따라 내려갑니다.
    <b>APP1</b> 80kt · 200ft 에서 끝(IAS · RALT) · <b>APP2</b> 지상속도 0 · 호버 높이(50~150ft)에서 VHLD — PLUNGE 를 눌러 두면 PHLD ·
    <b>MOT</b> 누른 자리를 표시하고 바람 아래로 80kt · 200ft 로 날다 왼쪽으로 돌아 바람을 안고 들어와 표적 50m 뒤 · 왼쪽에서 PHLD ·
    <b>ATPT</b> HOOK(MRK) 표적이나 FMS 다음 지점까지 감속해 표적 위에서 PHLD(너무 가까우면 걸리지 않음 · 감속할 때 선보다 높으면 중단).
    지상속도 50kt 아래면 PFD 가 HOV 화면(속도 벡터 · 가속 원 · 표적 별 · RA · VREF)으로 · 25kt 아래면 롤은 날개 수평.
    <b>VHLD</b> 지상속도 지킴(앞 50 · 뒤 25 · 옆 25kt · 사이클릭 트림 비프 한 번 1kt · 누르고 있으면 3.5kt/s) · <b>PHLD</b> 멈춘 자리(2kt 아래)를 지킴 ·
    <b>CHOV</b> 객실 승무원 호버 그립으로 ±15kt(CONTROL 창 CREW HOVER) · 사이클릭 <b>DPT/GA</b> — 호버에서 65kt 까지 2.5kt/s · 200fpm 상승 → GA 80 KIAS · 750fpm.
    사이클릭 트림 해제는 피치(속도)만, 컬렉티브 TRIM REL 은 높이만 조종사에게 넘기고 · 둘 다 넘기면 모드가 풀립니다.
    호버 모드에서 RA 30ft 아래 · 접근 중 목표 높이 절반 아래면 'HOVER ALTITUDE' 음성 경고 — 컬렉티브 VOICE CNCL 로 끕니다.</li>
  <li><b>BARO · 기압고도계</b>: 고도계(PFD 고도 테이프 · 아날로그 고도계 · S-92 둥근 고도계 · ISI)는 <b>BARO 에 맞춘 기압</b>으로 읽은 높이를 보입니다.
    공항 · 시작 자리를 고르면 가까운 공항(60NM 안) <b>METAR 의 QNH</b> 를 받아 BARO 를 맞추므로, 활주로 위에서는 고도계가 <b>그 공항 표고</b>를 가리킵니다(비행 중에는 5분마다 새 METAR 로 · 인터넷이 없으면 1013).
    BARO 노브를 돌리면 고도계가 함께 움직입니다(1 hPa ≈ 27ft · 0.01 inHg ≈ 9ft · 올리면 높게) — 한 번 돌리면 METAR 가 BARO 를 덮지 않으니, 실제 QNH 와 다르면 그만큼 틀린 고도를 보입니다(QNH 와 같게 맞추면 다시 METAR 를 따라갑니다).
    누르면 <b>STD</b>(1013.25 · 기압고도) ⇄ 앞의 QNH. ALT · ALT.A 기준 고도와 UPLIM · DH(BARO) · BARO 최저 고도는 이 계기 고도를 씁니다(BARO 를 돌리면 ALT 가 걸린 기체는 그 고도계 값을 지키려 오르내립니다).
    지형 · 전파고도(RA) · 3D 는 실제 높이 그대로 · 트랜스폰더 FL 과 성능의 기압고도는 BARO 와 상관없이 실제 기압에서 잽니다 · 관제가 불러 주는 altimeter 도 그 지역 QNH 입니다.</li>
  <li><b>스톱워치</b>(PFD HSI 오른쪽 아래 — 메시지 시현창 바로 아래 · FCP 의 STOP WATCH 는 없앴습니다): 평소에는 현재 시각(TIME), <b>STOP WATCH</b> 를 누르면 스톱워치 — <b>GO/STP</b> · <b>RST</b> · <b>TIME</b>(시각으로). 배속을 걸면 기체와 같은 시간으로 흐릅니다.</li>
  <li><b>메시지 시현창</b>(PFD HSI 오른쪽 위 바람 정보 아래 — 스톱워치 바로 위까지, HOCAS 가 있던 자리까지 넓혔습니다): <span style="color:#ffb000">PITOT HEAT</span>(PITOT HEAT OFF) ·
    <span style="color:#ffb000">1 / 2 GEN</span>(그 GEN 스위치 OFF, 또는 NR 이 84% 아래 — 흰수리 GEN 은 주 기어박스(MGB)에 물려 있어 한 엔진이 멎어도 NR 이 84% 이상이면 두 GEN 모두 정상) ·
    <span style="color:#22e022">PRK ON</span> · <span style="color:#22e022">1 / 2 ENG A/I ON</span>(그 엔진 ANTI ICE 스위치 ON, 또는 NgR 87.5 % 이하면 늘) ·
    <span style="color:#22e022">NLG LOCK</span>(NOSE WHEEL LOCK) · <span style="color:#22e022">EMER FLOATS ARMED</span>(FLOATS 스위치 ARMED). UPPER · LOWER 창 스위치를 따라 곧바로 바뀝니다.</li>
  <li><b>CAS(승무원 경고 · KUH-1CG CWS)</b>: 메시지는 <span style="color:#ff3030">경고(적)</span> &gt; <span style="color:#ffb000">주의(황)</span> &gt; <span style="color:#22e022">조언(녹)</span> 차례로, 같은 등급은 최근 것이 위에 섭니다.
      창에는 한 번에 최대 20줄 — 넘치면 맨 아래에 남은 수(<b>n↑ m↓</b>)가 보이고 소프트키 <b>CAS</b> → <b>CAS UP · DN</b> 으로 한 줄씩 넘깁니다. 경고는 넘기지 않고 늘 맨 위에 고정됩니다.
      새 경고 · 주의는 <b>점멸</b>하고, FMA 오른쪽 <b>MWP</b>(기장석 꼴 REV │ CAUT ◂▸ WARN — 소등 땐 빈 칸 · DISPLAY NIGHT/NVG 면 가르는 줄 · 화살표가 녹색) 램프가 켜지며, 소프트키 12 가 <b>WARN ACK · CAUT ACK</b> 로 깜박이고 음성이 나옵니다
      (교범 Aural 15개 · 우선순위 차례: MINIMUMS(LOW ALTITUDE · 한 번) · ENGINE 1 · 2 FIRE · APU FIRE · MGB FIRE · ENGINE 1 · 2 OUT · ROTOR LOW · AIRSPEED · STALL · AFCS FAIL · MGB PRESSURE · BLADE · CAUTION(그 밖의 주의) · BINGO — 3.5 초마다 되풀이).
      메시지 목록(교범 Visual — 경고 10 · 주의 68 · 조언 16 = 94 · SDS 31-50-04)과 시현 조건은 🎬 시나리오 → 🚨 비상절차 → <b>⚠ CAS 고장</b>에서 보고, 계통 고장(MGB · 유압 · 엔진 오일 · 칩 · 카울링 · 도어 …)을 넣어 연습합니다.
      <b>승인</b> — MWP 램프 · 소프트키 12 · 조이스틱에 배정한 <b>MEP/RST</b> · CDU Checklist &gt; CAS 의 ACK: 점멸 · 램프 · 음성이 멈추고, 메시지는 원인이 풀릴 때까지 남습니다. 조언은 점멸 · 음성이 없습니다.
      CDU <b>Checklist &gt; CAS</b> 에는 켜진 메시지가 모두(승인 전은 청색 테두리) 보입니다. 항전장비 자체 결함(CDU KEY STUCK 등)은 CAS 가 아니라 REV 옆 <b>MSG</b> 가 점멸합니다(누르면 내용).
      SIM 에서는 <span style="color:#ff3030">1 · 2 ENG OUT</span> · <span style="color:#ff3030">LOW ROTOR RPM</span> · <span style="color:#ffb000">IAS</span>(VNE 넘김)도 뜹니다.</li>
  <li><b>CDU 실기 메뉴</b>(흰수리 — 사용자 자료 'CDU 전체 메뉴 및 계층 트리' · FLM 7.15):
      <ul>
      <li><b>홈</b>: 실기 배열 4칸 × 4줄(Map · Traffic · Connext Weather · Terrain Proximity / Direct To · Flight Plan · PROC · Charts / Aircraft Systems · Checklist · Services · Utilities / PERF · Waypoint Info · Nearest) + <b>앱 도구</b>(실기에 없는 이 앱의 단추).
          홈 아래 <b>⇄ 확장 홈</b> · <b>⇄ 실기 홈</b>으로 배열을 바꿉니다(다른 기종은 확장 홈이 기본).</li>
      <li><b>Direct To</b>: 식별부호를 치거나 Flight Plan · Nearest · Recent 에서 고르고 <b>Activate</b>. VNAV 고도 · 오프셋 · 진입 코스(넣으면 그 코스로 들어감) · Hold(우선회 1분)도 함께.
          FPL 에 없는 점은 지금 갈 점 앞에 끼우고, Activate 만 했으면 지나간 뒤 저절로 빠집니다. <b>Activate and Insert in FPL</b> 은 그대로 둡니다.</li>
      <li><b>Nearest</b>: 200NM 안 가까운 25곳 — 고르면 D→ · Flight Plan 에 넣기 · Airport INFO · NAV1/COM1 STBY · METAR. Airspace 는 경계까지 거리(안이면 0). ARTCC 는 비행장 접근 관제(APP) 주파수(국내 ACC 구역 자료는 없음) · FSS 는 자료 없음.</li>
      <li><b>Connext Weather</b>: MFD 에 기상 그림, CDU 에 Settings(범위 10~50NM · 기준점 P.POS/Destination/Flight Plan/Waypoint · 자동 요청 · <b>Send Request</b> — 3초 뒤 받음 · 방향 · Sync to Nav Map · 겹쳐 보기).
          레이더 · 낙뢰는 🌙 환경의 뇌우, 바람은 지금 바람, METAR 는 받을 수 있을 때만 — IR 위성 · SIGMET · AIRMET · PIREP · TFR 는 자료가 없습니다.</li>
      <li><b>Terrain Proximity</b>: MFD 에 진로 위 지형(EGPWS 색 — 붉음 100ft · 노랑 1000ft · 초록 2000ft 안) · 범위 1 · 2 · 5 · 10 · 20NM(CDU 화면 또는 왼쪽 조이스틱 돌리기) · TAWS Inhibit.</li>
      <li><b>Services</b>: 위성 전화(Cockpit/Cabin · 번호 · Dial · Find · End Call) · Contacts(만들기 · 즐겨찾기 · 정렬) · SMS Text(Inbox · Drafts · Outbox · 160자) — <b>흉내만</b> 냅니다(실제로 걸거나 보내지 않음). 교관은 연습 착신 · 연습 문자 단추로 넣습니다.</li>
      <li><b>버튼 막대</b>: <b>INIT</b> — 켤 때 Initialization(Crew Profile · 시각 · DATABASE STATUS — AIRAC · 개정판)을 기장 · 부기장이 모두 Accept 하면 사라짐. <b>TEL</b> — 전화가 오면 깜빡이고 누르면 알림 창 Telephone(Answer · Ignore · End Call).</li>
      <li><b>MSG(알림 창)</b>: System(CAS · 계통) · Telephone · SMS · Connext · MPMDS 탭 — MPMDS 는 지상에서 보낸 비행계획 편집을 <b>Accept</b> 로 Flight Plan 에 넣습니다(교관 연습 단추).</li>
      <li><b>Map Selection</b>(홈 Map): 지도 열기 · 차트 VFR / IFR Low(항로 · 픽스를 켬) / IFR High(자료 없음) · 바탕 Satellite / Street · Map Settings.
          <b>Map Settings</b> — Orientation North Up · Track Up(TRK↑) · Heading Up(HDG↑) · Map Detail Most · DCLTR1 · DCLTR2 · Least(Least 는 NOTAM · 거리 원을 끔) · Map Sync(PFD 지도와 같게) ·
          Sensor 탭(Traffic · Terrain ABS/REL · Lightning · Connext 겹쳐 보기) · Aviation 탭(항로 · 픽스 · NOTAM · 거리 원) · Land 탭(비) · Other 탭(Track Vector · Fuel Range · Wind).
          연료 범위는 지금 연료 · 연료 흐름 · 지면 속도로 셈한 원(초록 = 전체, 노랑 점선 = 예비 남김).</li>
      <li><b>Flight Plan 옵션</b>: 웨이포인트를 누르면 Insert Before · After · Airway(그 점이 들어 있는 항로를 고름) · Along Track(앞뒤 NM 에 새 점 — 'BBB+2') · Fly Over(FO 표시 · 지나서 돈다) · Remove(여기부터 고른 점까지 한꺼번에).
          FPL 옵션 — 이름 바꾸기 · Store(Catalog 에 99개까지) · Catalog(Activate · Standby · .fpl 내보내기 · 지우기) · Closest Point(지도 포인터 또는 P.POS 에서 가장 가까운 항로 위 점 CLSnn) ·
          TEMP COMP(저온 보정 — 비행장 온도를 넣으면 접근 점 VNAV 고도를 ICAO Doc 8168 식으로 올림 · 끄면 원래대로) · Standby 보기. 비행계획은 100점까지입니다.</li>
      <li><b>PROC</b>: 출발 · 도착 · 접근 고른 뒤 <b>Chart</b>(저장한 차트 가운데 맞는 것 · 없으면 CHARTS 목록) · <b>Map</b>(지도에 보기) · <b>Activate Approach</b>(첫 접근 점으로 D→).
          비행장 정보는 <b>Info · Weather(METAR) · Charts · Proc · NOTAMs</b> 탭으로 나뉩니다.</li>
      <li><b>User Waypoint</b>(Waypoint Info → User): LAT/LON · RAD/DIS(기준 점에서 방위 · 거리) · RAD/RAD(두 기준 점의 방위가 만나는 곳) · P.POS 로 만들고(이름을 비우면 USR001…), 가까운 순 목록에서 D→ · FPL · ✕(지우기). Track &amp; Point 'USER WPT' 폴더에 1,000개까지 저장됩니다.</li>
      <li><b>Checklist</b>: 위 탭 <b>CAS · EMER · NORMAL · SPECIAL</b>. 오른쪽 <b>큰 노브</b>를 돌리면 청록 테가 항목을 옮기고 <b>누르면</b> 체크합니다(체크하면 다음 항목으로). 다 끝나면 하늘색 <b>Go to Next Checklist?</b>(마지막이면 CHECKLIST COMPLETE) · <b>☰ Options</b> 에서 다음 점검표 묻기를 끄거나 모든 체크를 지웁니다. 교범(FLM)이 우선입니다.</li>
      <li><b>Audio · Intercom</b>: Audio 의 <b>ICS</b> 줄로 기내 통화 감청 · 음량을 바꾸고 누르면 Intercom 창. Intercom 아래 <b>ACP1 · 2 · 3</b>(기장 · 부기장 · 승무원)으로 이 CDU 가 다루는 음향 제어반을 고릅니다. CNS 막대 COM 은 대기(STBY)가 위 · 활성이 아래입니다.</li>
      <li><b>Aircraft Status · Engines</b>: 연료 셀 · SOV · 부스트 펌프 · 이송 · 피토 히터 · 엔진 방빙을 UPPER 스위치 그대로 보입니다. 흰수리 Engines 에는 <b>ETF</b>(엔진 토크 계수 · PERF MTA 에 곱함) − ＋ 가 있습니다.</li>
      <li><b>W&amp;B FOB</b>(흰수리 PERF → W/B): 연료를 ± 100 lb 로 넣으면 그 값으로 무게중심을 셈합니다 — FQMS 와 50 lb 넘게 다르면 <b>FOB SYNC NEEDED</b>, <b>FOB SYNC</b> 로 FQMS 값에 맞춥니다. PERF TQ-L 은 D30M · D10M · MCP · S10M · S2.5M.</li>
      <li><b>Utilities</b>(홈 Utilities): 실기 14칸 — <b>Trip Statistics</b>(오도미터는 꺼도 남음 · 이번 비행 거리 · 비행 · 이동 시간 · 평균 · 최고 GS — Reset) · <b>Trip Planning</b>(Trip Route: 비행계획 다리마다 거리 · ETE · ETA · 연료 / Manual Entry: 거리 · GS · 연료 흐름 · FOB · 고도 · 기압 · 온도를 ±로 넣으면 ETE · ETA · 필요 · 남는 연료 · 체공 · 항속 · 밀도 고도) ·
          <b>W&amp;B</b>(PERF) · <b>Fuel</b>(END) · <b>Minimums</b>(BARO · RA · OFF — PFD 최저 고도와 같다 · 목적지 온도를 넣으면 ISA 보다 10°C 낮을 때마다 4% 올린 값도 보임) · <b>Timer</b>(올리기 · 내리기 — 내리기가 0 이 되면 TIMER EXPIRED 와 소리, 그 뒤 올려 센다) ·
          <b>Scheduled Messages</b>(연료 점검 · 위치 보고 등 — 한 번 · 되풀이, 때가 되면 MSG 알림) · <b>Crew Profile</b>(시각 · 단위 · 막대 · 소리 설정 묶음 — 이름으로 저장 · 고르기, Initialization 에 이름이 보임) · <b>GPS Status</b>(GPS1 · GPS2 위성 하늘 그림 · 신호 막대 · 3D SBAS NAV / LOI / NO SIGNAL — 위성 번호 · 세기는 흉내) ·
          <b>Backlight</b>(AUTO · DAY · NVIS · 밝기 — 조명 계통과 같다) · <b>Screen Cleaning</b>(검은 화면 · 노브 · 단추가 듣지 않음 · 2초 누르거나 작은 노브 누름으로 끝) · <b>Setup</b> · <b>Initialization</b>. 아래쪽에는 예전 단위 · 계산기가 그대로 있습니다.</li>
      <li><b>Avionics Settings</b>(Utilities &gt; Setup): <b>System</b>(시각 UTC · 지역 12/24시 · 시차 · 비행 시작 기준 · 도착 알림 거리 — 비행계획 끝 점에 그만큼 다가오면 ARRIVING AT) · <b>Units</b> · <b>Alerts</b>(접근 속도 경고 등) · <b>MFD Fields</b>(데이터 막대 네 칸 — 12 가지에서 고름 · 흰수리 MFD 머리는 고정이라 CDU 아래에 보임) · <b>Audio</b>(경고음 · 음량 · COM 25/8.33kHz 간격).
          <b>Avionics Status</b>는 LRU Info(장비 · 판 · 일련번호 — 흉내) · Airframe · Database(AIRAC · 개정판 · Sync) · Data Link.</li>
      <li><b>FMS Sensors</b>(GPS Status 안): EPE(추정 위치 오차) · RNP(ENR 2 · TERM 1 · APPR 0.3) · 비행 단계. GPS 를 잃어 추측 항법(DR)이 되면 오차가 커지고 EPE 가 RNP 를 넘으면 UNABLE RNP — <b>VOR/DME</b>(60NM 안) · <b>웨이포인트 위</b>(1NM 안) · <b>LAT/LON</b> 으로 위치를 갱신하면 오차가 줄어듭니다.</li>
      <li><b>Config Mode</b>(흰수리 정비 — SYSTEM 창 MAINT): 쪽마다 항목 · 값이 보이고 큰 노브로 고른 뒤 누르면 <b>▸</b> 항목이 바뀝니다 — Fan Control(AUTO · FAN 1 · 2) · Database Status(AIRAC) · Restart Options &gt; Normal(Config Mode 끝) · ◀ Back. 값은 흉내입니다.</li>
      </ul></li>
  <li><b>CDU Aircraft Systems — 계통 화면 넷</b>(SYSTEM 창에도 같은 내용):
      <ul>
      <li><b>RA Self Test</b>: <b>Allow</b>(처음) · <b>Inhibit</b>. 전원을 넣으면 한 번, Allow 면 250ft AGL 위에서 60초마다(2,550ft 넘음 · 피치 30° · 롤 45° 넘으면 곧바로) BITE.
          외부 장착물(슬링)을 단 채 Allow 면 BITE 가 <b>GRA1 · GRA2 SERVICE</b>(PFL — MSG)를 냅니다. 슬링 운용 때는 Inhibit.</li>
      <li><b>System Tests</b>: FQMS 1 · 2 · Engine 1 · 2(EPAC — 지상 20초 Done, 공중(흰수리 EPAC)은 29.92 · AIR SOUR · ECS · ENG ANTI ICE OFF · 80~160 KIAS · 상위모드 해제여야 시작하고, 도는 동안 ±20 kt · 고도 300 ft 안 · 승강 ±500fpm · 경사 10° 안이면 Completed 아니면 Abort) ·
          CVFDR(Pass, 두 PCD OFF 면 CVFDR FDR Maintenance) · <b>Lamp Test</b>(MWP · MSG · 콘솔 램프 모두 켬 — 다시 누르면 끔) · TCAS(8초 시험).</li>
      <li><b>Lighting Config</b>: CDU DAY · NVIS · AUTO(광센서 — ENV 시간대) · RMT, 수동 밝기 ± · MFD DAY · NVIS · REMOTE(상부 콘솔 DISPLAY DAY · NIGHT · NVG). 콘솔 조명 전압(8~28V)도 보입니다.</li>
      <li><b>Maintenance</b>: 비밀번호(처음 ADMIN) → System Maintenance → CMC Logs → Faults List → 폴더를 누르면 SYSTEM 창에 <b>CMC Log Viewer</b> — 이번 비행의 PFL 이 생기고 풀릴 때마다 SET · CLEARED 로 쌓입니다(맨 아래가 최근).</li>
      </ul></li>
  <li><b>TCAS II(GTS 8000)</b>: 전파고도로 감도 단계(SL 2 — 1,000ft 아래 RA 없음 · SL 3 · SL 4)를 고르고, 수평 · 수직 tau 와 DMOD · ZTHR 로 PT · TA · RA 를 정합니다.
      RA 는 상승 · 강하 · 예방(Monitor vertical speed) — Crossing · Increase · NOW(뒤집힘) 음성, 풀리면 Clear of conflict.
      PFD 에는 FMA 아래 <b>TRAFFIC</b>(TA 황 · RA 적, 처음 5초 점멸)과 RA 때 자세계 피치 띠 · 승강계 띠(붉은 칸 금지 · 초록 칸 목표)가 뜹니다. TRAFFIC 은 CAS 메시지가 아닙니다.</li>
  <li><b>T700 엔진 시동 · FADEC</b>(흰수리 — TQS PCD): PCD 를 OFF 에서 IDLE/FLY 로 올리면 시동 — 공압원(APU, 또는 건너편 엔진 FLY · TQ 60% · NR 99.5%)이 있어야 합니다.
      NG 12% 에서 점화 · 연료, <b>NG 54%</b> 에서 시동기 분리(시동 중 <span style="color:#22e022">n ENG STRT</span>). 지상에서 TGT <b>963℃</b> 넘으면 HSP 자동 중지(ENGn H-START S-DOWN · n ENG FAULT),
      TGT 927℃ · 18초 TGT · 30초 EOP · NP 가 오르지 않으면 시동 중지 알림. 시동기는 연속 2회(15℃ 넘음) · 4회, 시동마다 60초 식힘 · 모터링 2분 · 점화 2분.
      NG 90% 이하로 2분 식히지 않고 끄면 5분 안에 다시 시동하거나 4시간 기다려야 합니다. 건너편이 멎으면 TGT 한계가 951 → 974℃ 로 넓어집니다.
      SYSTEM 창 Engine 화면 맨 아래에 FADEC 단계가 보입니다.</li>
  <li><b>시동 중 START</b>: 시동 중인 엔진(CRANK · 점화)은 PFD · SYSTEM 의 NG 계기 옆에 세로로 <b>START</b> 가 보입니다.</li>
  <li><b>CDU 노브 — 더</b>:
      <ul>
      <li><b>COM 채널 간격</b>(CDU Setting): 25 kHz(XXX.XX 로 시현 — .025 → .02) · 8.33 kHz(XXX.XXX · .005 · .010 · .015 … 136.990 까지).</li>
      <li><b>Flight ID 입력</b>(TCAS → Transponder 의 Flight ID 를 누르면 청록 Datafield): 오른쪽 작은 노브 K~Z → 0~9 → A~J, 큰 노브 커서, 누르면 Enter.</li>
      <li><b>Push:Radar</b>: SYSTEM 창 Video 채널이 RADAR 일 때 CDU 조이스틱을 누르면 레이더 제어(거리 · RDR TX · FREEZE · TILT −15~+15° · GAIN 0~32) — 다시 누르면 닫힘.</li>
      <li><b>Config Mode</b>: Maintenance → System Maintenance → Restart Options → System to Config Mode. 오른쪽 큰 노브 장 · 작은 노브 항목 · 누름 들어감/나옴(Knobs 장은 노브 입력을 보입니다).</li>
      </ul></li>
  <li><b>NAV 예비 주파수</b>(Audio &amp; Radios NAV 탭): 활성 아래 <b>STBY</b> · <b>↕</b> 교환 · <b>DME HOLD</b>(다시 튜닝해도 잡아 둔 국의 거리 — PFD 에 ident 뒤 H).
      새 활성이 들어오면(입력 · 접근 자동 튜닝) 앞 활성은 예비로 내려갑니다. NAV 탭에서 오른쪽 노브는 예비를 맞추고 1.5초 누르면 교환.
      ILS/LOC 접근은 CDI 가 FMS 인 채로 15NM 안에서 LOC 진로에 들면 LOC 를 맞춘 NAV 로 자동 전환합니다.</li>
  <li><b>HOCAS 스위치</b>(조이스틱 배정 — HOCAS 묶음): <b>MEP CTL</b> 4방향으로 DOI(청록 테두리 — PFD → SYSTEM → 지도) · <b>DMS</b> 4방향 + 누름(지도: DIR · VIEW · QUICK · SETUP, VIEW 누르면 2D ⇄ 3D / SYSTEM: 계통 화면 · HALF 판 / PFD: CAS 넘기기) ·
      컬렉티브 <b>CURSOR</b> X/Y(누르는 동안) · PUSH(기체 자리로) · ENABLE · ▲ 길게(FREEZE). SYSTEM HOCAS 표 Pilot 칸에 지금 값이 보입니다.</li>
  <li><b>전기 버스</b>: GCU 보호(저 · 과전압 4.5초 · 저주파 4초 · 고주파 2초 — GEN 스위치 OFF→ON 으로 다시), 발전기 하나면 AC-BTC 로 반대 버스까지,
      두 발전기 없이 APU GEN 만이면 AC · DC NON-ESSENTIAL 차단, TRU 하나 고장이면 DC BTC(<span style="color:#ffb000">n TRU</span>), 둘 다 없으면 <b>배터리 단독</b>(80% 에서 약 50분 · <span style="color:#ffb000">BATT LOW</span>).
      APU GEN 단독에 비상 유압 펌프 · 윈드실드 · 흡입구 방빙을 함께 2분 넘게 쓰면 경고. SYSTEM Electrical 화면 아래에 버스 상태 · 배터리 남은 시간.</li>
  <li><b>AFCS P FLT TEST</b>: 땅 위 · 유압 · DC 와 함께 <b>AP1 · AP2 OFF</b>(조이스틱이 있으면 사이클릭 · 페달 가운데)여야 시작합니다. 시험 중 다시 누르면 중단.
      결과 — OK · 사소한 결함(한쪽 APM · SEMA2 — 기능 저하 운용) · 중요 결함(두 APM · 한 축 SEMA 둘 — 운용 불가). 결함이 5회면 AFCS 사용 불가(AFCS FAIL).
      AFCS FAIL 이면 130 KIAS 넘으면 IAS 주의.</li>
  <li><b>PERF(Helicopter PERF — FLM 4.9)</b>: CDU PERF 위쪽 <b>Config · Hover · Cruise · W/B</b> 탭 · <b>MFD 보기</b>(SYSTEM 창 Helicopter Performance).
      <ul>
      <li><b>Config</b>: Gross WT(지금 총중량 — 넣은 무게(흰수리 기본 이륙중량 18,300 lb · 그때 실은 연료 기준)에서 탄 연료를 뺀 값 · Hover 의 GROSS WT 아래 NOW · 연료 RESET 이면 넣은 무게로 · 12,240 ~ 19,200 lb 밖이면 황색) · ENG ANTI ICE(−14%) · ECS-H(−4% · 둘 다 −18%) · TQ-L(D30M · S10M · S2.5M — AEO 는 <b>MGB 114%</b>(5분)에서 묶인다) · <b>ATF/ETF</b>(엔진 점검 계수 → TQ RATIO · 35°C 아래 · SIM 가용 토크도 준다) · <b>IAS CORR 7-18</b>(켜면 SIM PFD 속도계가 교범 속도 수정 — 상승은 낮게 · 자동회전은 높게 읽는다) · Exterior(<b>E-AUX</b> = EAFT 외부 보조연료탱크 — CDU 연료 장착과 하나 · 806lb · 연료 최대 1,158lb · <b>VNE 130 KIAS</b> · 착빙 비행 금지 알림 · SRCH LT · EFS · E.HOIST — 흰수리는 <b>항력 ΔF(sq ft)</b>: E-AUX +4.2 · SRCH +1.79 · HOIST +3.01 · EFS/FLIR/CMDS OFF 는 뗀 몫 −) · 흰수리 <b>ICING</b>(호버 +4% · 순항 ×1.16) · <b>WHEEL HT</b>(IGE 바퀴 높이 2 ~ 60ft) · <b>HEADWIND</b>(항속 맞바람) · TQ-L <b>S10M · S2.5M 은 한 엔진 정격</b>(MTA 10 · 2.5분은 교범 표의 30분 대비 비 — 호버 요구 토크 ×2 와 견준다 · SIM OEI 도 같은 비) · <b>Use Defaults</b>(지금 고도 · 외기).</li>
      <li><b>Hover</b>: 가용 토크(MTA) · IGE/OGE 요구 토크(MTA 를 넘으면 적색) · Go/No-Go · MAX Gross WT IGE/OGE(AEO · OEI — 지금 무게 이하면 황색 · 흰수리 OEI 는 한 엔진 정격의 반 · W/B 외부 하중이면 19,700) · 흰수리 <b>MAX HOVER HT</b>(그 가용 토크로 설 수 있는 바퀴 높이 — OGE · ft · NO HOVER) · 호버 토크 ↔ 총중량 도표(IGE · OGE · MTA · 지금 무게).</li>
      <li><b>Cruise</b>: 흰수리는 20kt ~ VNE 를 1kt 씩 훑은 <b>순항 토크 도표</b>(지금 꾸밈 · BASIC · MCP · OEI ÷ 2 · END · RNG · Vh · VNE)와 <b>VNE ON / OFF</b>(교범 식 — 밀도고도 · 총중량 · SIM VNE 도 같다) · <b>Vh</b>(두 엔진 연속 100% 로 낼 수 있는 속도) · <b>OEI SPD MIN – MAX</b>(ETF 0.85 엔진으로 수평 비행 — 안 되면 NO OEI LEVEL FLT) · <b>MAX ROC AEO / OEI</b> · 연료 흐름(HUMS 식 × 기압고도 · 외기 · 방빙 +100 · 히터 +12 pph) · VNE · MAX END(최소동력 속도) · MAX Range(예비 340 lb 제외 — 흰수리는 그 속도의 수평 토크에서 HUMS 연료 흐름으로) · OEI MAX(120kt 까지) · OEI MIN · MAX ROC · <b>AUTO MIN ROD</b>(교범 3.2 — 75kt) · <b>AUTO MAX GLIDE</b>(100kt · NM/1,000ft) · <b>BLADE STALL 30° · 45° · 60°</b>(블레이드 실속 시작 속도 — 무게 · 밀도고도 · 경사로 · SIM 은 경사 10° 넘으면 이 속도부터 후퇴익 실속). (OEI · 순항 · 실속은 교범 도표가 그림이라 근사)</li>
      <li><b>W/B</b>(흰수리): 기본 중량 · 팔 · 조종사 · 승무원 · 2~5열 · 화물 D/E/F · 호이스트 하중을 −/+ 로 넣으면 연료(지금 탱크 · E-AUX)와 함께 <b>종 · 횡 무게중심</b>과 한계 도표(12,240 ~ 19,200lb · 외부 하중 19,700lb · 횡 ±3.15in 넘으면 CAUTION)를 그립니다 — <b>PERF GW ←</b> 로 그 총중량을 PERF 에 넣습니다(MFD 에도 CG 줄).</li>
      <li><b>H-V 선도</b>(MFD — 한 엔진 고장 · OEI 2.5분, 19,200 lb): 해면 ISA 0kt 25~210ft → 22kt 25~45ft, 4,000ft ISA+20 은 465ft · 37.5kt 까지(밀도고도로 잇는다). 지금 IAS · 바퀴 높이 점이 회피영역 안이면 적색.</li>
      </ul></li>
  <li><b>자리 · CDU1/CDU2 · MFD1~4</b>(CDU Setting 의 '자리'): 기장 — CDU2 · MFD2(PFD) · MFD4(SYSTEM) / 부기장 — CDU1 · MFD1 · MFD3. SYSTEM 창은 지상 전원을 넣으면 <b>HALF</b> 로 시작합니다(EIS 는 늘 왼쪽).
      <b>MFD 고장</b>: MWP <b>REV</b> 램프 — 누르면 2초, 안 누르면 8초 뒤 대체 모드(SYSTEM 고장 → PFD 가 PFD/EIS · PFD 고장 → SYSTEM 창이 PFD 백업). 고장이 풀리면 약 17.5초 뒤 정상.
      <b>배터리 단독</b>이면 MFD3 · CDU2 가 꺼집니다 — 기장 자리면 CDU 가, 부기장 자리면 SYSTEM 창이 꺼지고 PFD 가 EIS 대체 모드.</li>
  <li><b>HOCAS</b>(CDU <b>Aircraft Systems → HOCAS</b>): 누르면 <b>SYSTEM 창</b>에 HOCAS 화면(<b>Cyclic Stick Position</b> 원 · Co-Pilot/Pilot 의 Cyclic · Collective · Push to talk 표)이 떠 <b>사이클릭(전후·좌우)과 페달</b>이 가운데(중립)인지,
      한쪽으로 얼마나 치우쳤는지 보입니다 — <b>●</b> 지금 조종간 자리(가운데면 초록 · 치우치면 호박색, F/A·L/R %),
      <b>○</b> SIM 에서 트림이 잡고 있는 자리, 아래 막대는 페달입니다.
      왼쪽 세로 막대는 <b>컬렉티브</b>(아래 0 · 위 끝, SIM 은 레버가 요구하는 토크 % · 흰 눈금은 호버 토크)입니다.
      HOCAS 는 반쪽 크기 화면이라 <b>HALF</b> 면 다른 쪽에 <b>TCAS</b>(교통) 화면이 함께 뜹니다.
      손을 뗐는데도 가운데가 아니면 같은 칸의 <b>CTR</b> 을 누르십시오 — 지금 자리가 가운데(중립)가 되고 <b>이 장치에 저장</b>되어,
      다음에 열거나 다시 꽂아도 그대로 씁니다(저장한 가운데가 있으면 SIM 을 켤 때도 바꾸지 않습니다).
      <b>DEFAULT</b> 는 저장한 가운데를 지우고 기본값(손을 뗀 지금 자리)으로 돌립니다. 칸 아래에 조종 장치 · 저장 여부 · 지금 CYC · PEDAL · COLLECTIVE 값이 보입니다.
      (FCP 의 HOCAS · CTR 버튼은 이 칸으로 옮겼고, FCP 는 HOVER 글씨로 돌아왔습니다.)</li>
  <li><b>SYSTEM 창 FULL/HALF</b>(CDU Aircraft Systems 아래 <b>FULL/HALF</b> 단추): FULL 은 큰 칸 하나, HALF 는 왼쪽 · 오른쪽 반쪽 둘(고른 쪽은 청록 테두리 — 다음에 고른 계통 화면이 그쪽에 들어갑니다).</li>
  <li><b>CDU 아래 노브 셋</b>(KUH-1CG FLM 7.15 · 7.16) — 노브 옆 <b>라벨 바</b>에 노브마다 지금 맡은 일이 보입니다.
      화면에서는 <b>바깥 고리</b>를 끌거나(오른쪽 · 위 = 시계 방향) 휠을 굴리거나 고리의 왼쪽 · 오른쪽 반을 톡 치면 한 칸 돌고, <b>가운데</b>를 누르면 누름입니다.
      <ul>
      <li><b>왼쪽 조이스틱</b>: 돌리면 지도 범위(− Range +). 누르면 <b>지도 포인터</b>(깜박이는 십자)가 켜지고, 가운데를 끌면 8방향으로 움직입니다 —
          가장자리에 닿으면 지도를 밀고, 공항 · VOR · 픽스 위에 놓이면 그 ID 와 기체에서의 방위 · 거리 · 위경도가 보입니다. 다시 누르면 꺼지고 지도가 기체로 돌아옵니다.
          포인터가 꺼져 있을 때 좌 · 우로 기울이면 SYSTEM HALF 의 왼쪽 · 오른쪽 판을 고릅니다(←☐→ Pane).</li>
      <li><b>가운데 노브</b>: 돌리면 고른 무전기(MIC) 볼륨 5 % 씩. 누르면 그 COM 의 스켈치 ON/OFF — Audio & Radios 의 NAV 탭에서는 NAV ID(모르스) 듣기를 켜고 끕니다(활성 주파수 옆 흰 <b>ID</b>).</li>
      <li><b>오른쪽 이중 노브</b>: 바깥(큰 노브)은 COM 대기 주파수 1 MHz, 가운데(작은 노브)는 25 kHz — 돌린 대기 주파수는 위 막대에서 옅은 청색으로 빛납니다.
          작은 노브를 누르면 COM1 ⇄ COM2(Push:1-2), <b>1.5 초 누르고 있으면</b> 대기 ⇄ 활성(Hold:↕). NAV 탭에서는 NAV1 · NAV2 주파수(1 MHz · 50 kHz)를 바로 맞춥니다.
          COM 대기 · PERF · XPDR 코드 입력 화면에서는 <b>Data Entry</b> — 큰 노브 커서, 작은 노브 숫자, 누르면 Enter.</li>
      <li>노브를 누른 채 10 초가 넘으면 PFD 에 <b>CDU KEY STUCK</b>(키 고착).</li>
      </ul></li>
  <li><b>HOVER PAGE</b>(80kt 미만): 호버 속도·위치 지시. 좌측 HOVER 그룹의 <b>HOVER PAGE / HOVER POS</b> 사각 버튼으로 켜고,
      기준 속도는 트림 옆 원형 <b>GSPD</b> 버튼으로 잡습니다(실제 조종간 배치에 맞춘 위치).
      SIM 에서 GSPD 가 걸려 있을 때 <b>트림을 거슬러 조종간을 밀면(against trim)</b> 그쪽으로
      지상속도가 붙습니다 — 끝까지 밀면 <b>초당 10.5kt</b>(종전의 세 배). 놓으면 기준속도로 돌아가고,
      FORCE TRIM 을 누르면 그 순간의 속도가 새 기준이 됩니다.</li>
  <li><b>G/A</b>(FORCE TRIM 아래, SIM 모드): 누르면 FMA 컬렉티브·피치 축이 <b>GA</b> — 두 단계로 갑니다.
      ① <b>40kt 미만</b>이면 기수를 <b>지금 자세에서 7.5° 숙여</b> 증속하고, 컬렉티브는 <b>고도가 떨어지지 않게만</b> 씁니다.
      ② <b>40kt 를 넘으면</b>(넘어서 눌렀으면 곧바로) <b>선택 상승률(기본 1000fpm, VS ▲▼ 로 최저 300fpm)</b>로 오르며 속도는
      <b>Vy 로 수렴</b>합니다(Vy~VNE 면 지금 속도 유지, VNE 초과면 VNE). 상승률은 8초에 걸쳐 붙고 속도가 목표에 다가갈수록 늘어납니다.
      목표 속도에 닿고 상승률이 다 붙으면 컬렉티브 <b>VS</b> · 피치 <b>IAS</b> 로 넘어갑니다. 어느 단계든 누른 고도 아래로는 내려가지 않습니다.
      롤 축은 커플되지 않으므로 뱅크는 그대로 — 기수 유지가 필요하면 조종사가 HDG 를 겁니다.</li>
  <li>HOVER PAGE에는 <b>SHIP</b>(청록)과 <b>비행계획 활성 웨이포인트</b>(빨강 삼각형)가 함께 표시됩니다.
      반경 50 ft 이내면 실제 축척 위치에, 밖이면 방향 니들과 점선으로 나타납니다.</li>
  <li><b>ANTI-TORQUE PEDAL ◀▶</b>(GSPD 우측): 뱅크 없이 기수만 즉시 회전(홀드 시 약 12°/s).
      <b>GSPD 작동 중에는 HDG 화살표가 기수와 분리</b>되므로 요 조작은 이 페달로 합니다.</li>
  <li><b>COLLECTIVE TRIM ▲▼</b>(4-way 트림 좌측): 현재는 VS ▲▼와 같은 동작(±100 fpm)입니다.
      4-way 트림은 <b>사이클릭</b>, 페달은 <b>요</b>, 컬렉티브는 <b>파워</b>를 맡는 수동 조작 구성으로
      확장하기 위한 배치입니다.</li>
  <li>지도에 SHIP이 켜져 있으면 호버 페이지에 <b>선박 상대위치</b>가 표시됩니다(멀면 니들, 50ft 이내면 실제 위치).</li>
  <li><b>T-CUT</b>: 전방 20NM 지형 단면. 현재 고도가 화면 중앙에 오고 지형이 상대적으로 움직입니다.</li>
  <li><b>⟳ HOLD</b>: 홀딩 진입 판정 레이어. 홀딩 픽스를 중심으로 <b>직진 / 평행 / 눈물방울</b> 구역을
      자북 기준으로 칠하고, <b>픽스에서 본 항공기 방위</b>(어느 방향에서 들어오는가)가 어느 구역에 있는지
      항공기 기호로 표시합니다. 판정·방위·픽스까지 거리·기수와 <b>바람 보정 기수</b>(인바운드/아웃바운드)를 함께 읽어 줍니다.
      비행계획에 홀딩이 <b>아직 활성이 아니어도</b>(예정) 미리 볼 수 있습니다.
      홀딩은 <b>FPL → 웨이포인트 → HOLD</b> 에서 넣습니다.</li>
</ul>

`;
