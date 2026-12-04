// ─────────────────────────────────────────────────────────────
// 14-simmode.js — SIM 모드(조종간 직접 조종)
//
// 평소 이 시뮬레이터는 AFCS 목표값(선택 헤딩·고도·속도)으로 난다. SIM 모드는
// 그 위에 '손으로 모는' 길을 하나 더 얹는다 — 조이스틱 축을 그대로 받아
// 자세와 속도를 만들고, 그 결과가 PFD(자세·속도·고도)와 지도(위치·항적)에
// 같이 나타난다. 두 화면이 따로 노는 일이 없도록 상태(S)만 고치고,
// 그리기는 종전 경로를 그대로 쓴다.
//
// 조종 법칙은 '그럴듯하게 날리는' 수준으로 단순하게 둔다(공력 모델이 아니다).
//   · 사이클릭 좌우 → 뱅크, 뱅크가 선회를 만든다(조화선회는 기존 코드가 한다)
//   · 사이클릭 전후 → 피치, 피치가 가감속을 만든다(기수를 내리면 빨라진다)
//   · 페달         → 기수만 돌린다(저속에서 쓰는 요 조작)
//   · 컬렉티브     → 토크(TQ %). 남는 토크가 상승률이 된다
// SIM 모드로 들어갈 때 AFCS(NAV·HDG·ALT·CRHT·GSPD·IAS)는 놓는다. 들어온 뒤 조종사가
// 상위모드를 걸면 그 축은 AFCS 가 몰고 조종간의 그 축 값은 무시한다 — 두 곳에서
// 같은 축을 몰면 서로 싸운다(HDG·NAV → 좌우·페달, ALT·CRHT → 컬렉티브).
// IAS 만은 조종간 전후를 무시하지 않는다 — 밀고 당기는 만큼 기수가 벗어났다가
// 놓으면 IAS 자세로 돌아온다(fly-through · simAfcsPitch).
// ─────────────────────────────────────────────────────────────

const SIM_BANK_MAX  = 45;      // 사이클릭 최대 뱅크(°)
const SIM_ROLL_RATE = 24;      // 사이클릭에 뱅크가 따라가는 빠르기(°/s) — 12 에서 두 배(뱅크가 먼저 들어와야 선회가 시작되므로 피치보다 둔하게 느껴졌다)
// 기수 자세의 한계 — 위아래 60° 까지. 속도는 제 한계에서 멎는다
// (들면 16° 에 뒤로 40kt, 숙이면 −20° 에 160kt).
const SIM_PITCH_MAX = 48;      // 사이클릭 최대 피치(°) — 종전 60° 의 80%: 같은 조종간 움직임에 자세가 덜 변해 더 정밀하다
// ── 바퀴형 — 땅 위에서 ──
// 흰수리는 바퀴가 달려 있다. 땅에서 토크를 20% 넘게 쓰면 원판이 앞으로 끌어 천천히
// 굴러가기 시작하고(GND_CREEP — 토크가 클수록), 사이클릭을 민 만큼(기수를 숙인 각만큼)
// 더 빨리 붙는다. 당기면(기수를 들면) 그만큼 늦춘다. 토크를 20% 아래로 내리면 바퀴
// 브레이크·저항으로 선다. 땅 위의 자세는 위아래 10° 까지다. 뒤로는 구르지 않는다.
const GND_PITCH_MAX = 10;      // 땅 위의 최대 피치(°)
const GND_TQ_ROLL   = 20;      // 이 토크(%)를 넘기면 굴러가기 시작한다
const GND_CREEP     = 0.02;    // 20% 를 넘긴 토크 1% 당 가속(kt/s) — 40% 면 0.4kt/s
const GND_CYC_ACC   = 0.3;     // 기수를 1° 숙일 때마다 더하는 가속(kt/s) — 10° 면 3kt/s
const GND_DRAG      = 0.04;    // 구름·공기 저항(1/s) — 사이클릭 가운데 · 토크 40% 면 10kt 쯤에서 선다
const GND_BRAKE     = 2;       // 토크를 내렸을 때 서는 감속(kt/s)
const GND_AERO_K    = 2;       // 기수 10° 들고 레버를 내리면 원판이 받는 바람으로 자연 감속의 3배(1+2)
const GND_WHEEL_BRK = 6;       // 스페이스(휠 브레이크)를 누르고 있는 동안의 감속(kt/s)
const GND_PARK_BRK  = 12;      // 파킹 브레이크가 걸린 채 구를 때 끌리며 서는 감속(kt/s)
const GND_EMER_BRK  = 9;       // EMER 브레이크(하부 콘솔 PARKING BRAKE 레버 가운데) — 스페이스(6)와 파킹 SET(12) 사이
let simWheelBrake = false;     // 스페이스를 누르고 있다
let simParkBrake = false;      // PARKING BRAKE SET — 1초 안에 스페이스 두 번
let simParkWarn = 0;           // 파킹 브레이크를 건 채 굴러 내려앉았다 — PFD 경고 남은 시간(s)
let simEmerBrake = false;      // EMER 브레이크 — 하부 콘솔 PARKING BRAKE 레버 EMER(19-lower.js)
function simParkBrakeOn() { return simModeOn && simParkBrake; }
function simEmerBrakeOn() { return simModeOn && simEmerBrake && !simParkBrake; }
function simParkWarnOn() { return simModeOn && simParkWarn > 0; }
let _simSpaceAt = -1e9;
function simSpaceDown(now) {
  simWheelBrake = true;
  if (now - _simSpaceAt <= 1000) {
    simParkBrake = !simParkBrake; _simSpaceAt = -1e9;
    try { uiToast(simParkBrake ? 'PARKING BRAKE SET' : 'PARKING BRAKE RELEASE', simParkBrake ? 'warn' : '', 2000); } catch (e) { _swallow(e); }
    // 하부 콘솔 PARKING BRAKE 레버도 함께(SET · RELEASE)
    try { if (typeof ovhdSet === 'function') ovhdSet('parkBrake', simParkBrake ? 'SET' : 'RELEASE'); } catch (e) { _swallow(e); }
  } else _simSpaceAt = now;
}
function simSpaceUp() { simWheelBrake = false; }
// ── 회전익 특성(3D 창 '회전익 특성') ──
// 로터 회전 방향(위에서 볼 때): CW 시계 · CCW 반시계. 켜면 세 가지 커플링이 붙는다.
//  COLLECTIVE TO YAW  : 호버 토크에서 벗어난 만큼 계속 돈다 — 올리면 로터 반대, 내리면 로터 방향(공중) · 반대 페달로 잡는다(레버 끝까지 = 페달 50%)
//  COLLECTIVE TO PITCH: 레버와 비례해 기수가 최대 ±5° (올리면 들리고 내리면 숙여진다)
//  YAW TO PITCH       : 로터 반대 방향 페달 → 최대 2° 들림 · 로터 방향 페달 → 최대 2° 숙임
const RC_DRIFT_BANK = 3;        // 전이성향 — 호버 편류를 막는 데 드는 뱅크(°)
const RC_YAW_FRAC = 0.15, RC_COLL_PIT = 5, RC_YAW_PIT = 2;
let rotorChar = false, rotorDir = 'CW';
// 회전익 특성의 항목별 켜기/끄기(3D 창 회전익 특성 아래 버튼) — 회전익 특성이 켜져 있을 때만 뜻이 있다
const rcOpt = { etl: true, blowback: true, collPitch: true, collYaw: true, yawPitch: true, spdTq: true, transverse: true };
function rcOn(k) { return rotorChar && !!rcOpt[k]; }
function toggleRcOpt(k) { if (k in rcOpt) { rcOpt[k] = !rcOpt[k]; updateRotorBtns(); } }
function rotorSign() { return rotorDir === 'CW' ? 1 : -1; }   // 로터가 도는 쪽(요 + = 오른쪽)
// 기종별 조종 특성(00-params.js TUNE.hand) — 흰수리 · 그 밖의 기종은 1(바꾸지 않음)
function simHandTy() { try { return typeof acIs === 'function' ? (acIs('s92') ? 's92' : acIs('ka32') ? 'ka32' : '') : ''; } catch (e) { return ''; } }
function simHand(k) { const h = TUNE.hand && TUNE.hand[simHandTy()]; return h && Number.isFinite(h[k]) ? h[k] : (k === 'coax' ? 0 : 1); }
// 동축 반전(KA-32) — 위아래 로터가 서로 반대로 돌아 토크가 맞서 없어진다: 꼬리로터 현상(토크 반작용 요 · LTE · 전이성향 · 횡류 구름)이 없다
function simCoax() { return simHand('coax') > 0; }
// 동축 반전 페달 효율(−…1) — 차동 피치는 출력이 걸려야 듣는다. 오토로테이션 저속(토크 coaxTq0 아래)에서는 거꾸로 듣고(최대 coaxRev),
// 속도가 붙으면 쌍꼬리날개 방향타가 맡는다(0 → coaxRudKt 에서 coaxRud 몫까지)
let _simCoaxRevT = -1e9;
function simCoaxRevNote(on) {
  if (!on || performance.now() - _simCoaxRevT < 20000) return;
  _simCoaxRevT = performance.now();
  try { uiToast('KA-32 오토로테이션 — 출력이 빠져 페달이 거꾸로 듣습니다: 페달은 작게 · 속도를 붙이면 방향타가 잡아 줍니다', 'warn', 4500); } catch (e) { _swallow(e); }
  try { if (typeof fdrNote === 'function') fdrNote('KA-32 페달 역전(오토로테이션 저속)', 'warn'); } catch (e) { _swallow(e); }
}
function simCoaxYawK(tq, kt) {
  if (!simCoax()) return 1;
  const H = TUNE.hand.ka32, t0 = H.coaxTq0, t1 = H.coaxTq1;
  const diff = (tq - t0) / (t1 - t0);                                     // 토크 coaxTq0 에서 0 · coaxTq1 에서 다
  const rud = H.coaxRud * Math.max(0, Math.min(1, (kt || 0) / H.coaxRudKt));
  return Math.max(-H.coaxRev, Math.min(1, diff + rud));
}
// 컬렉티브 투 피치를 뺀 나머지(컬렉티브→요 · 요→피치 · 전이성향)는 저속 현상이다 —
// 15kt 부터 줄어 20kt 이상이면 없다
const RC_IGE_FT = 40;           // 전이양력 지대 침하는 지면효과(IGE) 안(이 높이 이내)에서만
const RC_BLOWBACK = 2.5;        // 블로우 백 기수 들림(°) — 전진 10~15kt 에서 다, 8·18kt 에서 0(후진에는 없다)
const RC_BB_KT = [8, 10, 15, 18];
// 블로우 백 크기(0…1) — 전진 대기속도로만
// ase: ASE(SAS) 가 켜져 있으면 SAS 가 잡아 줘 18kt 에서 사라지고, 꺼져 있으면 들린 채 남는다(조종사가 한 번 더 밀어 준다)
function rcBlowbackK(v, ase = true) {
  const [a, b, c, d] = RC_BB_KT;
  if (!ase) { if (!(v > a)) return 0; const x = Math.min(1, (v - a) / (b - a)); return x * x * (3 - 2 * x); }
  if (!(v > a) || v >= d) return 0;
  const sm = x => x * x * (3 - 2 * x);                 // 부드럽게 들고 놓는다(한 번의 들림)
  return v < b ? sm((v - a) / (b - a)) : v <= c ? 1 : sm((d - v) / (d - c));
}
let simBb = 0;                  // 지금 걸린 블로우 백(°)
// 횡류 효과(transverse flow) — 전진 10~20kt 에서 원판 앞쪽은 유도류를 많이, 뒤쪽은 적게 받아
// 앞쪽 양력이 준다. 자이로 세차(90° 늦음)로 옆으로 나타나 한쪽으로 구른다(CCW 로터 → 오른쪽,
// CW 로터 → 왼쪽 · 전이성향 편류와 같은 쪽). 전이양력 지대를 지나면 사라진다.
// ASE(SAS)가 켜져 있으면 대부분 잡아 준다(30% 만 남는다).
const RC_TF_BANK = 2, RC_TF_KT = [8, 12, 18, 24], RC_TF_ASE = 0.3;
function rcTransverseK(v) {
  const [a, b, c, d] = RC_TF_KT;
  if (!(v > a) || v >= d) return 0;
  const sm = x => x * x * (3 - 2 * x);
  return v < b ? sm((v - a) / (b - a)) : v <= c ? 1 : sm((d - v) / (d - c));
}
let simTf = 0;                  // 지금 걸린 횡류 효과 뱅크(°, 오른쪽 +)
const RC_LOW_KT0 = 15, RC_LOW_KT1 = 20;
function rcLowK() { return Math.max(0, Math.min(1, (RC_LOW_KT1 - Math.abs(S.spd)) / (RC_LOW_KT1 - RC_LOW_KT0))); }
function rcPitchOff(a) {
  if (!rotorChar) return 0;
  // 20kt 위(전진 비행)에서는 수평·수직 안정판이 잡아 주므로 셋 다 없다 — 호버 운용에서만
  return ((rcOpt.collPitch ? RC_COLL_PIT * a.coll : 0) - (rcOpt.yawPitch ? RC_YAW_PIT * rotorSign() * a.yaw : 0)) * rcLowK();
}
// COLLECTIVE TO YAW — 컬렉티브가 호버 토크에서 벗어난 만큼 토크 반작용이 남아 동체가 '계속' 돈다
// (올리면 로터 반대 방향, 내리면 로터 방향). 레버를 멈춰도 그치지 않고, 반대 페달로 잡아 줘야 멎는다.
// 레버 전 범위(맨 아래 ~ 맨 위)의 요는 페달 50% 안에서 잡힌다 — 끝까지 올렸을 때의 요율 = 페달 50% 의 요율.
// 조이스틱 페달은 중립 문턱(JOY_AX_DEAD)을 빼고 펴므로, 실제 페달 50% 자리가 내는 값으로 맞춘다(그 자리에서 정확히 잡힌다)
const RC_YAW_PED = (0.5 - JOY_AX_DEAD) / (1 - JOY_AX_DEAD);   // 레버 끝까지 = 페달 50%
let _rcLevPrev = null;
const RC_YAW_DELAY = 0.5;      // 컬렉티브 → 요가 나타나기까지(s)
let _rcYawBuf = [], _rcT = 0;
// 회전익 특성이 쓰는 컬렉티브 변위(−1…1) — 조종사 레버 축이 아니라 '실제로 걸린 컬렉티브'(레버가 요구하는
// 토크 · ALT·CRHT·G/A 등 AFCS 가 몰 때는 AFCS 가 낸 값)를 호버 토크 기준으로 잰다. 레버 축 값을 그대로 쓰면
// 절대값 레버는 켤 때의 자리가 중립이 되어(맨 아래에서 켜면 호버에서도 +1 언저리) 호버에서 기수가 5° 들린 채 남고,
// AFCS 가 컬렉티브를 몰아도 손에 쥔 레버 자리가 피치를 흔들었다(G/A 에서 뒤로 간 원인).
function rcCollDefl() {
  const hov = hoverTqRef(), d = (Number.isFinite(simTqCmd) ? simTqCmd : hov) - hov;   // 이 높이의 호버 토크가 기준(가운데로 돌아오는 레버의 중립과 같다)
  return Math.max(-1, Math.min(1, d > 0 ? d / (SIM_LEVER_TOP - hov) : d / TQ_SPAN));
}
function rcAxes(a) { return { coll: rcCollDefl(), yaw: a.yaw }; }
// defl — 호버 토크에서 벗어난 컬렉티브(rcCollDefl, −1 맨 아래 … 0 호버 … +1 맨 위)
function rcYawRate(defl) {
  if (!rcOn('collYaw') || !rcLowK() || !defl || simCoax()) return 0;   // 동축 반전 — 토크가 맞서 없어진다
  const d = Math.max(-1, Math.min(1, defl));
  return -rotorSign() * RC_YAW_PED * SIM_YAW_RATE * d * rcLowK();
}
function toggleRotorChar() { rotorChar = !rotorChar; updateRotorBtns(); }
function setRotorDir(d) { rotorDir = d === 'CCW' ? 'CCW' : 'CW'; updateRotorBtns(); }
function updateRotorBtns() {
  try {
    const box = document.getElementById('rotor-3d'); if (!box) return;
    box.classList.toggle('on', rotorChar);
    const m = box.querySelector('.rotor-main'); if (m) m.classList.toggle('on', rotorChar);
    box.querySelectorAll('[data-rdir]').forEach(b => {
      b.classList.toggle('on', b.dataset.rdir === rotorDir); b.disabled = !rotorChar;
    });
    box.querySelectorAll('[data-rc]').forEach(b => {
      b.classList.toggle('on', !!rcOpt[b.dataset.rc]); b.disabled = !rotorChar;
    });
  } catch (e) { _swallow(e); }
}
// ── ASE(수리온 계열 자동 안정 장치) ──
// 하부 콘솔 AFCAU 로 켜진다(23-afcs.js afcsGuard) — AP 가 살아 있고 AUTO TRIM(YAW · ROLL · PITCH) · TRIM FEEL(COL · CYC)이
// 모두 켜져 있으면(세 축 모두 SAS 가 아니면) 안정화 · HOVER FOLLOW 가 돈다(종전의 3D 창 ASE 버튼은 없앴다).
//  HOVER FOLLOW — 40kt 이내에서 조종간을 트림에 맞서 쥐고(against trim) 자세를 초당 2° 이내로
//                 천천히 움직이거나 붙잡고 있으면, 트림 기준이 그 자세를 따라온다(trim follow).
//                 그래서 조종간을 놓아도 그 자세가 남는다. 빠르게(2°/s 넘게) 움직이는 동안은 따라오지 않는다.
const ASE_HF_KT = 40, ASE_HF_RATE = 2;
let aseOn = false, aseFollowing = false;
function toggleAse() { aseOn = !aseOn; if (!aseOn) aseFollowing = false; updateAseBtns(); }
function updateAseBtns() {
  try {
    const box = document.getElementById('ase-3d'); if (!box) return;
    const m = box.querySelector('.ase-main'); if (m) m.classList.toggle('on', aseOn);
    const hf = box.querySelector('.ase-hf');
    if (hf) { hf.classList.toggle('avail', aseOn); hf.classList.toggle('on', aseOn && aseFollowing); }
  } catch (e) { _swallow(e); }
}
// AFCAU AUTO TRIM — HOVER FOLLOW 만 맡는다(롤 축 = YAW · ROLL, 피치 축 = PITCH 버튼이 켜져(OUT) 있어야)
function aseAutoTrim(k) {
  if (typeof ovhdGet !== 'function') return true;
  const on = id => { try { return ovhdGet(id) !== 'IN'; } catch (e) { return true; } };
  return k === 'pitch' ? on('atPitch') : (on('atRoll') && on('atYaw'));
}
function aseHoverFollow(a, onGnd, rollRate, pitRate) {
  const was = aseFollowing;
  aseFollowing = false;
  if (aseOn && simModeOn && !onGnd && Math.abs(S.spd) < ASE_HF_KT && !(typeof acB206 === 'function' && acB206())) {   // Bell 은 HOVER FOLLOW 가 없다
    const axes = [
      // 블로우 백·횡류 효과 몫은 트림에 넣지 않는다(넣으면 그 위에 또 얹힌다 — FORCE TRIM 과 같다)
      ['roll', a.roll, rollRate, !simAfcsLat(), S.bnk - (simTf || 0), SIM_TRIM_MAX_ROLL],
      ['pitch', a.pitch, pitRate, !simAfcsPitch(), -(S.pit - rcPitchOff(rcAxes(a)) - (simBb || 0)), SIM_TRIM_MAX_PITCH],
    ];
    for (const [k, stick, rate, free, att, max] of axes) {
      if (!free || !aseAutoTrim(k) || Math.abs(stick) <= SIM_TRIM_HOLD_DEAD || simTrimHeld[k] === null) continue;
      if (Math.abs(rate) > ASE_HF_RATE) continue;
      // 쥐고 있는 동안은 종전 트림을 붙잡아 두므로(against trim) 자세는 그대로 — 기준만 지금 자세로 옮긴다
      simTrim[k] = Math.max(-max, Math.min(max, att));
      simTrimAct[k] = simTrim[k]; _simTrimSlewing[k] = false;
      aseFollowing = true;
    }
  }
  if (was !== aseFollowing) updateAseBtns();
}
let simLow = false;            // LIGHT ON WHEELS — 바퀴가 떨어지기 직전(HOV−20%…HOV−10%)
function simLightOnWheels() { return simModeOn && simLow; }
const SIM_PITCH_RATE = 12;     // 피치가 따라가는 빠르기(°/s) — 조종간(against trim) 피치 반응 2배(종전 6)
const SIM_YAW_RATE  = 25;      // 페달 최대 요율(°/s)
const SIM_YAW_TAU = 0.8;       // 페달에 요율이 따라붙는 시간(s) — 종전 1.0 에서 20% 빠르게
let simYawRate = 0;
let simSkidHalf = 0;           // 볼을 선회 바깥쪽으로 비키는 몫(1 = 반 볼) — 03-pfd.js drawSlipBall
// ── 저속의 옆미끄럼(측방 비행) ──
// 헬기는 속도가 낮을 때 뱅크를 주면 선회하지 않고 '옆으로 간다'. 속도가
// 붙을수록 그 성분은 사라지고 보통의 선회가 된다.
const SIDE_FADE_KT = 45;      // 이 속도부터는 옆으로 가지 않고 선회만 한다
const SIDE_MAX_KT  = 35;      // 최대 뱅크에서의 옆방향 속도(kt)
const SIDE_K       = 0.5;     // 옆방향 속도가 따라가는 빠르기(1/s)
// ── 상위모드가 잡은 축 ──
// SIM 모드에서도 상위모드를 걸면 그 축은 AFCS 가 몬다. 조종간의 그 축 값은 무시한다.
//   좌우(뱅크)·페달: HDG SEL · NAV (GSPD 가 걸려 있으면 GSPD 가 우선이다)
//   컬렉티브(고도): ALT(선택 고도로 가는 것 포함) · CRHT
//   전후(기수 자세): IAS — 조종간 몫은 그 위에 얹는다(fly-through)
function simAfcsLat() {
  if (typeof acFixedWing === 'function' && acFixedWing() && !cnApOn()) return false;   // 고정익 — AP ENG 가 꺼져 있으면 모드는 FD(지시)만
  return simModeOn && !gspdOn && !gspdCoasting && (navApOn || (hdgSelOn && rollApOn));
}
// 상위모드가 하나라도 걸려 있는가 — 그때는 AFCS 가 협조 선회로 잡아 볼이 가운데다(내활·외활 없음)
function simAfcsAny() {
  return simModeOn && !!(hdgSelOn || navApOn || altHoldOn || crhtOn || simIasOn || gspdOn || gsOn ||
    (typeof holdOn !== 'undefined' && holdOn));
}
// ALT 단독(IAS 없이)이면 Vy 아래에서는 컬렉티브 축(출력으로 고도), Vy 이상에서는 피치 축(자세로 고도 — 컬렉티브는 조종사 손)에 물린다.
//   경계에서 오락가락하지 않게 Vy 에서 올라타고 Vy−ALT_PITCH_HYS 아래로 떨어져야 내려온다. CRHT 는 늘 컬렉티브 축.
const ALT_PITCH_HYS = TUNE.afcs.altPitchHys;   // kt (00-params.js)
let _altPitch = false;
function simAltPitch() {
  // ALT 단독일 때만 — IAS 가 걸려 있으면 IAS 가 피치 축이고 ALT 는 컬렉티브 축에 남는다
  const can = simModeOn && altHoldOn && !simIasOn && !crhtOn && !tdOn && !gaOn && !gspdOn && !(gsOn && _simGs());
  if (!can) { _altPitch = false; return false; }
  const vy = simVyKt();
  if (!_altPitch && S.spd >= vy) _altPitch = true;
  else if (_altPitch && S.spd < vy - ALT_PITCH_HYS) _altPitch = false;
  return _altPitch;
}
// 피치 축 ALT — 지금 속도의 수평 자세에 원하는 상승률과의 차이만큼 기수를 들고 숙인다(1,000fpm 에 2.5° · ±4°)
const ALT_PITCH_K = TUNE.afcs.altPitchK, ALT_PITCH_MAX = TUNE.afcs.altPitchMax;
function simAltPitchTgt() {
  const err = simAfcsVsCmd() - (S.vs || 0);
  // 속도 지킴 — Vy 에 가까워질수록(Vy+guard kt 안) 기수를 덜 든다. 그 이상 오르려면 조종사가 컬렉티브를 올린다
  //   (속도가 그래도 Vy−hys 아래로 떨어지면 ALT 는 컬렉티브 축으로 넘어가 출력으로 오른다)
  const guard = Math.max(0, Math.min(1, (S.spd - simVyKt()) / Math.max(1, TUNE.afcs.altPitchGuard)));
  const up = ALT_PITCH_MAX * guard;
  return pitchFromSpd(Math.max(0, S.spd)) + Math.max(-ALT_PITCH_MAX, Math.min(up, err * ALT_PITCH_K));
}
// ALT 가 지금 피치 축에 물려 있나 — SIM 은 simAltPitch, SIM 밖(AFCS 비행 · 절차 훈련판)도 같은 규칙(Vy 이상 · Vy−5kt 아래로 내려와야 풀림)
//   FMA 가 이것을 보고 ALT 를 피치 칸(오른쪽)에 적는다
let _altPitchNs = false;
function afcsAltPitch() {
  if (simModeOn) return simAltPitch();
  const can = altHoldOn && !iasNsOn && !crhtOn && !gspdOn && !(typeof gsOn !== 'undefined' && gsOn);
  if (!can) { _altPitchNs = false; return false; }
  const vy = simVyKt();
  if (!_altPitchNs && S.spd >= vy) _altPitchNs = true;
  else if (_altPitchNs && S.spd < vy - ALT_PITCH_HYS) _altPitchNs = false;
  return _altPitchNs;
}
function simAfcsVert() { return simModeOn && (altHoldOn || crhtOn || (gsOn && !!_simGs()) || gaOn || vsModeOn || tdOn) && !simAltPitch(); }
// ── G/A(복행) ── FCP 의 G/A 버튼. 누르면 컬렉티브·피치 축이 GA 가 되어 두 단계로 간다.
//   ① 가속(40kt 미만에서 눌렀을 때): 기수를 지금 자세에서 7.5° 숙여 증속하고, 컬렉티브는 고도가 떨어지지 않게 쓴다
//      (누른 고도 아래로 내려가지 않는다 · 아직 오르지는 않는다)
//   ② 상승(40kt 를 넘으면 · 40kt 넘어서 눌렀으면 곧바로): 선택 상승률(selVS, 기본 1,000fpm · VS ▲▼ 로 300fpm 까지)로
//      오르고(처음 GA_VS_RAMP 초에 걸쳐 · 속도가 붙을수록 몫을 늘린다), 속도는 Vy 로 수렴한다
//      목표 = Vy(지금이 Vy 보다 느리면) · 지금 속도(Vy~VNE) · VNE(VNE 를 넘으면) — IAS 기준
// 목표 속도에 닿고 상승률이 다 붙으면 컬렉티브는 VS(그 상승률로 계속 상승), 피치는 IAS(목표 속도)로 넘어간다.
// 롤 축은 붙이지 않는다 — 뱅크가 있었으면 그대로 간다(HDG 는 조종사가 건다).
const GA_DUR_FWD = 17, GA_P2_KT = 40, GA_PITCH_DN = 7.5, GA_VS_DEF = 1000, GA_VS_MIN = 300, GA_VS_RAMP = 8;
let gaOn = false, vsModeOn = false, _gaT = 0, _gaDur = GA_DUR_FWD, _gaSpd0 = 0, _gaSpdTgt = 0;
let _gaPhase = 2, _gaPitchTgt = 0, _gaAlt0 = 0, _gaRamp = true;
function gaTarget(spd = S.spd) {
  const vy = simVyKt(), vne = simVne();
  return spd < vy ? vy : spd <= vne ? spd : vne;
}
// 속도 우선 — 목표 속도에 얼마나 다가갔는가(0→1)에 따라 상승률 몫을 준다.
// 처음에는 출력을 가속에 먼저 쓰고(상승은 GA_VS_SHARE0 만큼), 속도가 붙을수록 상승을 늘린다.
const GA_VS_SHARE0 = 0.15;
function gaSpdShare() {
  const span = _gaSpdTgt - _gaSpd0;
  if (!(span > 5)) return 1;                       // 이미 목표 속도 언저리 — 상승을 다 준다
  const p = Math.max(0, Math.min(1, (S.spd - _gaSpd0) / span));
  return GA_VS_SHARE0 + (1 - GA_VS_SHARE0) * p * p * (3 - 2 * p);
}
// ② 상승 단계로 — fromAccel 이면 ① 에서 넘어온 것(기수가 이미 숙여져 있어 속도 기준을 목표로 곧바로 둔다)
function _gaClimb(fromAccel) {
  _gaPhase = 2; _gaT = 0;
  _gaSpd0 = Math.max(0, S.spd); _gaSpdTgt = gaTarget(_gaSpd0);
  _gaRamp = !fromAccel; _gaDur = GA_DUR_FWD;
  selSpd = fromAccel ? _gaSpdTgt : _gaSpd0;
}
function gaEngage() {
  if (!simModeOn) { try { uiToast('G/A 는 SIM 모드에서 씁니다', '', 2000); } catch (e) { _swallow(e); } return; }
  try { if (gspdOn) toggleGspd(); } catch (e) { _swallow(e); }
  try { if (gsOn || gsArmed) toggleGs(); } catch (e) { _swallow(e); }
  altHoldOn = false; crhtOn = false;
  selVS = GA_VS_DEF;
  _gaAlt0 = S.alt; _gaT = 0;
  simIasOn = true;
  if (S.spd < GA_P2_KT) {
    // ① 기수를 7.5° 숙인 자세 — IAS 가 그 자세를 내는 속도를 기준으로 삼아 그 자세로 간다
    _gaPhase = 1; _gaPitchTgt = S.pit - GA_PITCH_DN;
    _gaSpd0 = Math.max(0, S.spd); _gaSpdTgt = gaTarget(GA_P2_KT);
    selSpd = Math.max(_gaSpd0, spdFromPitch(_gaPitchTgt));
  } else _gaClimb(false);
  gaOn = true; vsModeOn = false; tdOn = false;
  updateGaBtn();
  try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
}
function gaRelease() { gaOn = false; vsModeOn = false; try { tdownRelease(); } catch (e) { _swallow(e); } updateGaBtn(); }
function updateGaBtn() {
  const b = document.getElementById('ga-btn'); if (b) b.classList.toggle('on', gaOn);
  const t = document.getElementById('tdh-btn'); if (t) t.classList.toggle('on', typeof tdOn !== 'undefined' && tdOn);
}
// simFly 가 구간마다 부른다 — ① 가속 자세를 지키다 40kt 를 넘으면 ② 로, ② 는 속도 기준을 목표로 옮기고 다 되면 VS · IAS 로 넘긴다
function gaStep(dt) {
  if (!gaOn) return;
  if (!simIasOn || altHoldOn || crhtOn) { gaOn = false; if (!altHoldOn && !crhtOn) vsModeOn = true; updateGaBtn(); return; }  // 조종사가 축을 가져갔다
  if (_gaPhase === 1) {
    selSpd = Math.max(selSpd, spdFromPitch(_gaPitchTgt));
    if (S.spd >= GA_P2_KT) _gaClimb(true);
    return;
  }
  _gaT += dt;
  if (_gaRamp) {
    const x = Math.min(1, _gaT / _gaDur), k = x * x * (3 - 2 * x);   // 점점 붙고 점점 풀린다
    selSpd = _gaSpd0 + (_gaSpdTgt - _gaSpd0) * k;
  } else selSpd = _gaSpdTgt;
  const spdOk = _gaRamp ? _gaT >= _gaDur : Math.abs(S.spd - _gaSpdTgt) < 3;
  if (spdOk && _gaT >= GA_VS_RAMP) { gaOn = false; vsModeOn = true; selSpd = _gaSpdTgt; updateGaBtn(); }
}
// G/A 가 원하는 상승률(fpm) — ① 은 누른 고도 아래로 가지 않게만(오르지 않는다), ② 는 선택 상승률(점점 · 속도 우선).
// 어느 단계든 누른 고도 아래로는 내려가지 않는다
function gaVsCmd() {
  const ahead = S.alt + (S.vs || 0) / 60 * SIM_AFCS_LEAD;
  const floor = Math.max(0, Math.min(500, (_gaAlt0 - ahead) * SIM_AFCS_ALT_K));
  if (_gaPhase === 1) return floor;
  const r = Math.max(GA_VS_MIN, selVS);
  return Math.max(floor, r * Math.min(1, _gaT / GA_VS_RAMP) * gaSpdShare());
}
// ── TDOWN(제원 변경) ── FCP 의 TDOWN 버튼. 누르면 속도 80kt · 전파고도 200ft 로 기준만 바꾼다
//   (IAS 80 · CRHT 200 을 건다 — FMA 는 CRHT · IAS). SIM 밖에서도 같은 기준으로 간다.
const TDN_SPD = 80, TDN_AGL = 200;
function tdownSet() {
  try { if (tdOn) tdownRelease(); } catch (e) { _swallow(e); }
  try { if (gspdOn) toggleGspd(); } catch (e) { _swallow(e); }
  gaOn = false; vsModeOn = false;
  selSpd = TDN_SPD;
  if (simModeOn) simIasOn = true;
  selCrht = TDN_AGL; crhtOn = true; hhtOn = false; altHoldOn = false;
  updateGaBtn();
  try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
  const b = document.getElementById('tdown-btn');
  if (b) { b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 600); }
}
// ── T/D to H(호버로 전환 강하) ── FCP 의 T/D to H 버튼(TDOWN 아래). 50kt 이상 · 전파고도 200ft 이상에서 건다.
//   · 지금 자리에서 3° 강하각으로 내려가 HHT(전파고도 기준 호버 높이)에 닿는다.
//   · 속도는 0 으로 모은다 — 남은 높이에 맞춰 v = v0·√(h/h0)(일정 감속)로 기준을 줄이고,
//     강하율은 지상속도 × tan3° 로 낸다. 그래서 속도와 높이가 같은 3° 선 위에서 함께 0·HHT 로 간다.
//   · 속도·3° 강하 모두 지상속도 기준(바람이 있어도 땅 위의 한 점으로 내려간다).
//   · 다 내려오면 GSPD 0kt + CRHT(HHT) 로 넘긴다 — 바람이 불어도 그 자리에서 호버한다(FMA CRHT · GS · GS).
//   · 롤 축은 HDG·NAV 그대로 몬다. 45kt 밑으로 줄면 FMA 가 황색(성능 감소 주의),
//     30kt 밑이면 롤 축을 놓는다(decouple) — 그 뒤 HDG·NAV 를 다시 거는 것은 조종사 몫.
const TD_MIN_KT = 50, TD_MIN_AGL = 200, TD_ANG = 3, TD_AMBER_KT = 45, TD_DECPL_KT = 30;
let tdOn = false, _tdV0 = 0, _tdH0 = 1, _tdDecpl = false, _tdDone = false;
function tdhEngage() {
  if (tdOn) { tdownRelease(); return; }
  if (!simModeOn) { try { uiToast('T/D to H 는 SIM 모드에서 씁니다', '', 2000); } catch (e) { _swallow(e); } return; }
  const ra = radarAltFt();
  if (S.spd < TD_MIN_KT || ra < TD_MIN_AGL || ra <= selHht + 10) {
    const why = S.spd < TD_MIN_KT ? `속도 ${TD_MIN_KT}kt 이상` : ra < TD_MIN_AGL ? `전파고도 ${TD_MIN_AGL}ft 이상` : 'HHT 보다 높은 곳';
    try { uiToast(`T/D to H 조건 — ${why}에서 걸 수 있습니다`, '', 2500); } catch (e) { _swallow(e); }
    return;
  }
  try { if (gspdOn) toggleGspd(); } catch (e) { _swallow(e); }
  gsOn = false; gsArmed = false; try { gsAutoLatch(); updateGsBtn(); } catch (e) { _swallow(e); }
  altHoldOn = false; crhtOn = false; hhtOn = false; gaOn = false; vsModeOn = false;
  _tdV0 = Math.max(0, tdGsFwd()); _tdH0 = Math.max(1, ra - selHht); _tdDecpl = false; _tdDone = false;
  simIasOn = true; selSpd = S.spd;
  tdOn = true;
  updateGaBtn();
  try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
}
function tdownRelease() { tdOn = false; _tdDone = false; updateGaBtn(); }
// 기수 방향 지상속도(kt) — 진대기속도(TAS)에서 맞바람 몫을 뺀다. T/D to H 는 땅 위에 멈춰야 하므로
// 속도 프로파일과 3° 강하를 모두 이 지상속도로 잡는다(대기속도로 잡으면 맞바람에서는 땅 위로 0 이 되어도
// 대기속도가 남아 강하가 멎고, 끝나면 바람에 실려 흘러간다).
function tdGsFwd() { const w = simWindRel(); return tasKt(S.spd) - w.fwd; }
// 그 지상속도를 내는 계기속도(IAS) — 맞바람 몫을 더하고 TAS → IAS 로 되돌린다
function tdIasForGs(vg) { const w = simWindRel(); return (vg + w.fwd) / tasRatio(); }
// 지금 남은 높이(HHT 위 · ft)
function _tdH() { return radarAltFt() - selHht; }
function tdStep(dt) {
  if (!tdOn) return;
  if (!simModeOn || !simIasOn || altHoldOn || crhtOn || gspdOn || gaOn) { tdOn = false; updateGaBtn(); return; }   // 조종사가 축을 가져갔다
  const h = _tdH();
  // 남은 높이에 맞춰 지상속도 기준을 줄인다(일정 감속 · √) → 그 지상속도를 내는 IAS 를 기준으로
  const vg = _tdV0 * Math.sqrt(Math.max(0, Math.min(1, h / _tdH0)));
  selSpd = Math.max(0, tdIasForGs(vg));
  if (h < 3 || vg < 3) {
    // 다 내려왔다 — 땅 위 제자리 호버로 넘긴다: GSPD 0kt(바람이 있어도 제자리) + CRHT = HHT(전파고도)
    tdOn = false; _tdDone = false;
    hhtOn = true; crhtOn = true; altHoldOn = false;   // HHT — H.HT 노브 값(전파고도)으로 호버 높이를 지킨다(CR.HT 값은 그대로 · FMA HHT)
    try { if (!gspdOn) toggleGspd(); gspdRefFwd = 0; gspdRefLat = 0; } catch (e) { _swallow(e); }
    updateGaBtn();
    try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
    return;
  }
  // 30kt 밑 — 롤 축을 놓는다(한 번만 · 다시 거는 것은 조종사 몫)
  if (!_tdDecpl && S.spd < TD_DECPL_KT) {
    _tdDecpl = true;
    try {
      if (navApOn) { navApOn = false; try { if (holdOn) holdExit(); } catch (e) { _swallow(e); }
                     const b = document.getElementById('nav-ap-btn'); if (b) b.classList.remove('on'); }
      if (hdgSelOn || rollApOn) simAfcsLatRelease();
      updateApInhibit();
    } catch (e) { _swallow(e); }
  }
}
// T/DOWN 이 원하는 상승률(fpm, 내려가면 −)
function _tdVsCmd() {
  const h = _tdH();
  const base = Math.max(0, tdGsFwd()) * Math.tan(TD_ANG * D2R) * FT_PER_NM / 60;   // 3° 선의 강하율(지상속도 기준)
  return -Math.min(1500, Math.max(base, Math.min(150, h * 3)));
}
// FMA 롤 축 — 45kt 밑이면 황색(성능 감소)
function tdRollAmber() { return tdOn && !_tdDecpl && S.spd < TD_AMBER_KT; }
// G/S 를 잡고 있으면 강하선(gsDeviation)이 고도를 정한다 — ALT·CRHT 보다 앞선다
function _simGs() { try { return gsOn ? gsDeviation() : null; } catch (e) { return null; } }
// ALT·CRHT 가 원하는 상승률(fpm) — 목표 고도까지 남은 높이에 비례하고, ALT 는 선택
// 상승률(selVS) · CRHT 는 500fpm 을 넘지 않는다. 고도가 빠지면 그만큼 올리려 한다.
// 상승률은 출력을 따라 천천히 붙으므로, 지금 상승률로 조금 뒤(SIM_AFCS_LEAD) 닿을
// 고도를 보고 정한다 — 그래야 되찾을 때 넘치거나 출렁이지 않는다.
const SIM_AFCS_ALT_K = 10;     // 1ft 어긋날 때마다 원하는 상승률(fpm)
const SIM_AFCS_LEAD  = 2;      // 앞을 내다보는 시간(s)
// CRHT 가 지키는 땅 높이 — 전파고도의 바닥(바다 물결 · 갑판 가장자리 · 타일 바뀜)을 걸러 쓴다(TUNE.afcs.crhtGndTau 초)
//   CRHT 를 새로 걸었거나 1초 넘게 안 봤으면 지금 값에서 시작한다
let _crhtGnd = null, _crhtGndT = 0;
function crhtGroundFt() {
  const g = radarGroundFt(), now = performance.now(), dt = (now - _crhtGndT) / 1000; _crhtGndT = now;
  if (_crhtGnd === null || !crhtOn || dt > 1 || !Number.isFinite(_crhtGnd)) _crhtGnd = g;
  else _crhtGnd += (g - _crhtGnd) * Math.min(1, dt / Math.max(0.1, TUNE.afcs.crhtGndTau));
  return _crhtGnd;
}
function simAfcsVsCmd() {
  // G/A · VS — 선택 상승률로 오른다(G/A 처음 몇 초는 점점 붙인다 · 내려가지는 않는다)
  if (tdOn) return _tdVsCmd();
  if ((gaOn || vsModeOn) && !altHoldOn && !crhtOn && !(gsOn && _simGs())) {
    return gaOn ? gaVsCmd() : Math.max(-3000, Math.min(3000, selVS));   // VS — 부호대로(− 면 강하)
  }
  // CRHT 는 전파고도(AGL)를 지킨다 — 기압고도로 바꾸면 '발밑 땅 + 선택 높이'
  const g = _simGs();
  if (g) {
    // 강하각과 지상속도가 내는 기본 강하율(3°·120kt ≈ 640fpm)에, 강하선에서 벗어난 만큼을 얹는다
    const gsKt = Math.max(20, groundSpdKt());
    const base = gsKt * Math.tan(g.angle * D2R) * FT_PER_NM / 60;
    const ahead = S.alt + (S.vs || 0) / 60 * SIM_AFCS_LEAD;
    const corr = Math.max(-400, Math.min(400, (g.path - ahead) * 0.5));
    return Math.max(-2000, Math.min(500, -base + corr));
  }
  const tgt = altHoldOn ? selAlt : crhtTgtFt() + crhtGroundFt();   // CRHT(또는 HHT — H.HT 값)
  const rate = altHoldOn ? Math.max(50, Math.abs(selVS)) : 500;
  const ahead = S.alt + (S.vs || 0) / 60 * SIM_AFCS_LEAD;
  return Math.max(-rate, Math.min(rate, (tgt - ahead) * SIM_AFCS_ALT_K));
}
// GSPD 가 걸려 있으면 GSPD 가 자세와 속도를 맡는다
// (Vy 이상의 ALT 도 피치 축 모드다 — simAltPitch)
function simAfcsPitch() { return simModeOn && (simIasOn || simAltPitch()) && !gspdOn; }
// HDG SEL 을 손으로 넘겨 받는다(좌우 트림을 누를 때) — 지금 뱅크를 트림으로 잡아
// 두어 놓는 순간 자세가 튀지 않게 한다(조종간이 가운데가 아니면 그 몫은 뺀다).
function simAfcsLatRelease() {
  hdgSelOn = false; rollApOn = false;
  const r = simModeAxes().roll * SIM_BANK_MAX;
  simTrim.roll = Math.max(-SIM_TRIM_MAX_ROLL, Math.min(SIM_TRIM_MAX_ROLL, Math.round(S.bnk - r)));
  bankTarget = S.bnk;
}

// 지금 속도에서 뱅크가 '선회' 로 쓰이는 몫(0=전부 옆미끄럼, 1=전부 선회)
// HDG·NAV 가 뱅크를 잡고 있으면 평소처럼 선회만 한다(옆으로 미끄러지면 기수를 못 돌린다).
function simTurnFrac() {
  if (!simModeOn || simAfcsLat() || (typeof acFixedWing === 'function' && acFixedWing())) return 1;   // 고정익은 뱅크가 늘 선회
  return Math.max(0, Math.min(1, Math.abs(S.spd) / SIDE_FADE_KT));
}
const SIM_SPD_MAX   = 160;     // 최대 대기속도(kt)
const SIM_SPD_BACK  = -40;     // 후방 비행 한계(kt) — 헬기는 뒤로도 난다
// ── 공력적 지연 ──
// 자세나 출력을 바꿔도 속도·고도는 곧바로 따라오지 않는다. 로터 원판이 기울어
// 힘이 생기고, 그 힘이 기체 무게를 밀어 움직이기까지 시간이 걸린다.
//   속도: 가감속(simAcc)이 정해진 빠르기(SPD_JERK)로 점점 커진다 — 기수를 숙이거나
//         들면 처음엔 느리게, 갈수록 빠르게 속도가 바뀐다(가속이 오래 커지도록 한계를
//         넉넉히 두고 천천히 키운다 — 한계에 금방 닿아 '일정한 빠르기' 로 바뀌지 않게).
//         목표 속도가 가까워져서야 짧게 풀어 넘치지 않는다(푸는 쪽은 세 배 빠르다).
//         감속은 가속보다 빨리 붙고 세다(1초에 6kt/s 씩 · 최대 15kt/s).
//         가속은 속도가 붙을수록(전이양력으로 출력이 남을수록) 세진다.
//   고도: 상승률도 같은 식이다 — 레버를 움직이면 오르내림이 점점 빨라지며 붙는다.
const SPD_JERK = 6.0;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
const SPD_ACC_UP0 = 3.75;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
const SPD_ACC_UP = 7.5;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
const SPD_ETL_KT   = 40;      // 가속이 다 세지는 속도(kt)
const SPD_DEC_JERK = 18.0;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
const SPD_DEC_MAX = 11.25;   // 자세에 따른 증감속 — 종전보다 50% 빠르게
// 감속·강하율 감소에 걸리는 시간 배율 — 2 면 같은 변화에 두 배 걸린다(오토로테이션·접근 감속이 너무 빨랐다).
// 시간을 T 배로 늘리려면 최대 감속은 1/T, 그것이 붙는 빠르기(저크)는 1/T² 로 줄인다.
const SIM_DEC_TIME = 2.4;   // 2 → 2.4(그 120%)
// 상승·강하율이 바뀌는 빠르기 — 변화의 빠르기가 일정하게 커져(저크) 바뀐 양이 시간의 제곱으로 는다.
// 종전보다 저크 4배 · 한계 5배(레버에 상승률이 훨씬 빨리 붙는다). 차차 맞춰 간다
// 피치로 바뀌는 상승·강하(감속·가속이 돌려주는 운동에너지 몫)는 가감속 저크를 4배(가속 8 · 감속 24kt/s²)로 해 4배 빨리 붙는다
const VS_JERK      = 500;   // 속도·상승률 변화 빠르기를 종전의 반으로     // 상승률의 변화가 커지는 빠르기(fpm/s²)
// 조종(컬렉티브·사이클릭)에 따른 속도·고도 변화 빠르기 배율 — 종전보다 10% 느리게
const SIM_RATE_K   = 0.9;
const VS_ACC_MAX   = 1250;   // 속도·상승률 변화 빠르기를 종전의 반으로     // 상승률이 바뀌는 최대 빠르기(fpm/s)
const VS_IGE_TAU   = 0.3;
const VS_DROP_TAU  = 0.9;     // 오르던 상승률이 출력 부족으로 줄 때 따라가는 시간(s) — 늘 때보다 빠르게     // 지면효과 안(땅 가까이)에서 상승률이 토크를 따라가는 시간(s)
const TQ_TAU       = 0.25;    // 토크가 레버를 따라가는 시간(s) — 엔진·거버너 지연(처음 0.5 의 반 = 2배 빠르게)
// 레버를 급히 올리면 엔진이 따라붙는 동안 모자란 몫을 로터 회전이 내줘 NR 이 잠깐 처지고,
// 급히 내리면 잠깐 넘친다 — 엔진 토크가 레버를 따라잡는 만큼 돌아온다.
const NR_GOV_DROOP = 0.2, NR_GOV_RISE = 0.1;   // 토크 지연 1% 당 NR(%)
// ── 남는 토크 → 상승률 ──
// 상승률 = 남는 동력 ÷ 무게 — 남는 토크(레버 토크 − 그 속도의 필요 토크, tqRequired)에 곧게 비례한다.
// 속도에 따른 차이는 필요 동력 곡선(U 자 · 01-state.js)이 이미 담는다: 100% 에서 제자리(77%)는 약
// 1,000fpm, Vy(약 48%)는 약 2,300fpm. 강하 쪽은 조금 덜 가파르다 — 레버를 다 내린 오토로테이션
// 강하율이 Vy 언저리에서 가장 작고(≈1,800fpm) 제자리·고속에서 커진다.
const CLIMB_REF_TQ    = 100;   // 상승 성능을 견주는 토크(%)
const CLIMB_FPM_UP = 44;       // 남는 토크 1% 당 상승률(fpm)
const CLIMB_FPM_DN = 38;       // 모자란 토크 1% 당 강하율(fpm)
function climbFpmUp() { return acB206() ? B206P.fpmUp : CLIMB_FPM_UP; }   // Bell 206 — 남는 토크 1% 당 24fpm
// 상승·강하율의 한계(fpm). 기수를 숙인 채 레버를 끝까지 내리면 4,000fpm 까지 떨어지고,
// 토크를 100% 넘게(MTA 까지) 당기면 3,000fpm 까지 오른다(100% 에서는 위의 Vy 2,300fpm).
const SIM_VS_UP_MAX = 3000, SIM_VS_DN_MAX = 4000;
// ── 컬렉티브 레버와 그날의 MTA ──
// 레버 맨 위는 토크 140% 다. 하지만 엔진이 낼 수 있는 토크는 그날의 MTA(CDU PERF 의
// MTA(30) — 고도·온도로 정해진다 · mtaNow)까지다. 그보다 더 당기면 토크는 MTA 에
// 멈추고, 모자란 힘을 로터 회전(NR)이 내주며 처진다(RPM LOW). 양력은 NR² 로 줄어
// 오르던 힘이 빠지고 가라앉는다 — 더 당길수록 NR 이 더 처지고 더 빨리 가라앉는다.
// 레버를 MTA 아래로 내리면 NR 이 돌아온다.
const SIM_LEVER_TOP = 140;     // 레버 맨 위의 토크(%)
const SIM_NR_DROOP  = 0.6;     // MTA 를 1% 넘길 때마다 처지는 NR(%)
const SIM_NR_MIN    = 85;      // NR 이 처지는 바닥(%)
const SIM_NR_LOW    = 97;      // 이 아래면 RPM LOW
const NR_TAU_DN     = 1.0;     // NR 이 처지는 시간(s)
const NR_TAU_UP     = 1.5;     // NR 이 돌아오는 시간(s)
const SIM_NR_SINK   = 40000;   // 양력이 다(100%) 모자랄 때의 강하율(fpm) — 2% 모자라면 800fpm
let simNr = 100;               // 로터 회전(NR, %)
let _simNrGov = 0;             // 계기 NR 가운데 거버너 지연 몫(%)
let _simTrTqF = 0;             // 상승률 셈에 쓰는 꼬리로터 토크(엔진 토크처럼 TQ_TAU 로 따라간다)
let simTqCmd = 0;              // 레버가 요구하는 토크(%) — MTA 를 넘어도 그대로(계기의 레버 표식)
function simRpmLow() { return simModeOn && simNr < SIM_NR_LOW; }
// ── 엔진(쌍발) ── 2: 두 엔진(AEO) · 1: 한 엔진 고장(OEI) · 0: 두 엔진 IDLE(동력 없는 오토로테이션 연습)
// OEI 는 남은 엔진 하나가 2.5분 정격(AEO MTA 의 73%)을 내다가 그 뒤로는 연속 정격(64%)까지 낸다.
const OEI_25_FRAC = 0.73, OEI_CONT_FRAC = 0.64, OEI_25_SEC = 150;
// 컬렉티브 OEI 스위치(35-kuhgrip.js) — 누를 때마다 HI(2.5분 정격) ↔ LOW(10분 정격). 바꾸면 그 정격의 시간을 새로 센다.
// 정격 토크는 CDU PERF 의 표(09-cdu.js) — 남은 엔진 하나의 토크: HI = MTA(2.5) · LOW = MTA(10) · 시간이 지나면 MTA(30).
//   PERF 화면이 MTA(10) = MTA(30) + 7 · MTA(2.5) = MTA(30) + 11 로 셈한다(같은 고도 · 기온).
//   SIM 의 토크(S.tq)는 두 엔진이 나눠 내는 몫(엔진 하나의 토크)이라, 엔진 하나가 다 내는 OEI 의 출력은 그 절반이다.
//   계기(TQ)는 남은 엔진의 토크를 보인다(01-state.js tqShown — OEI 면 S.tq × 2).
const OEI_LO_FRAC = 0.68, OEI_LO_SEC = 600, OEI_HI_ADD = 11, OEI_LO_ADD = 7;
// 남은 엔진 하나가 지금 낼 수 있는 토크(%) — PERF 의 MTA(2.5) · MTA(10) · MTA(30)
function simOeiTqLim() {
  const m = mtaNow(), k = simOeiAcK();
  if (simOeiT >= simOeiLim()) return m * k;
  return (m + (simOeiMode === 'LOW' ? OEI_LO_ADD : OEI_HI_ADD)) * k;
}
// 20 기종 — 남은 엔진 하나가 낼 수 있는 몫(흰수리 1 기준 · 엔진 비상 정격 ÷ 같은 무게 호버에 드는 동력):
//    S-92(CT7-8A) 1.12 · KA-32(TV3-117 비상 정격) 1.1 · 흰수리 1 · 팬더(Arriel 2C) 0.88
//    → 같은 무게 · 고도에서 OEI 호버(지면 효과 밖)를 S-92 · KA-32 는 버티고 팬더는 먼저 내려앉는다
const OEI_AC = { s92: 1.12, ka32: 1.1, aw189: 1, as565: 0.88 };
function simOeiAcK() { const k = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189'; return OEI_AC[k] != null ? OEI_AC[k] : 1; }
let simEng = 2, simOeiT = 0, simOeiMode = 'HI';
// OEI 정격 시간은 그 범위의 출력(연속 정격 MTA(30) 위 · 2.5분/10분 정격 띠)을 쓰는 동안만 줄어든다
function simOeiInBand() {
  let tq = 0; try { tq = tqShown(); } catch (e) { _swallow(e); }
  return tq > mtaNow() + 0.5;
}
// SYSTEM 창 NG 옆 OEI 표시(18-system.js · 03-pfd.js drawOeiVert) — 한 엔진일 때만
function simOeiInfo() {
  if (!simModeOn || simEng !== 1) return null;
  const left = Math.max(0, simOeiLim() - simOeiT);
  return { live: simEngFail === 1 ? 2 : 1, mode: simOeiMode, left, band: simOeiInBand(), cont: left <= 0 };
}
function simOeiLim() { return simOeiMode === 'LOW' ? OEI_LO_SEC : OEI_25_SEC; }
function simOeiToggle() {
  if (simEng !== 1) { try { uiToast('OEI 출력 전환은 한 엔진 상황(OEI)에서만 씁니다', 'warn', 2500); } catch (e) { _swallow(e); } return false; }
  simOeiMode = simOeiMode === 'HI' ? 'LOW' : 'HI'; simOeiT = 0;
  const txt = simOeiMode === 'HI' ? 'OEI HI — 2.5분 정격' : 'OEI LOW — 10분 정격';
  try { uiToast(txt, '', 2500); } catch (e) { _swallow(e); }
  try { if (typeof fdrNote === 'function') fdrNote(txt); } catch (e) { _swallow(e); }
  return true;
}
// OEI 일 때 멎은(또는 훈련으로 줄인) 엔진 번호 · 상부 콘솔 TRAINING 스위치로 든 훈련인가
let simEngFail = 2, simEngTrng = false;
// ── 엔진마다의 상태 ── 'FLY'(출력을 낸다) · 'IDLE' · 'TRNG'(훈련으로 줄임 — IDLE 로 보인다) · 'OFF'(멎음)
// 상부 콘솔(17-upper.js)의 조작으로 정한다:
//   TQS PCD — OFF · IDLE · FLY        · FUEL CLOSE · T HANDLE ARM → 그 엔진 OFF
//   TRAINING NO1/NO2 ENG TRNG — 한쪽만 올리면 그 엔진을 줄인 OEI 훈련(둘 다면 걸리지 않는다)
//   3D 의 ENG 버튼 — AEO · OEI(2번 고장) · IDLE(두 엔진)
// 출력을 내는 엔진 수가 simEng(2 AEO · 1 OEI · 0 동력 없음)다 — 남은 엔진은 2.5분 → 연속 정격까지.
const simEngSt = { 1: 'FLY', 2: 'FLY' };
let _simEngBtn = 2;
function simEngApply(quiet) {
  const g = id => { try { return typeof ovhdGet === 'function' ? ovhdGet(id) : undefined; } catch (e) { return undefined; } };
  const prev = { eng: simEng, s1: simEngSt[1], s2: simEngSt[2], trng: simEngTrng ? simEngFail : 0 };
  const st = {};
  [1, 2].forEach(n => {
    const pcd = g('pcd' + n), fire = g('fire' + n);
    let v = pcd === 'OFF' ? 'OFF' : pcd === 'IDLE' ? 'IDLE' : 'FLY';
    if (g('fuel' + n) === 'CLOSE' || fire === 'ARM') v = 'OFF';            // FUEL CLOSE · T HANDLE ARM → 연료가 끊긴다
    if (typeof fadecRun === 'function' && !fadecRun(n)) v = 'OFF';        // T700 FADEC — 시동 중 · 실패 · 멈춤이면 돌지 않는다(36-kuhsys.js)
    st[n] = v;
  });
  if (_simEngBtn === 1) st[2] = 'OFF';                                   // ENG 버튼 OEI — 2번 고장
  if (_simEngBtn === 0) [1, 2].forEach(n => { if (st[n] === 'FLY') st[n] = 'IDLE'; });
  // Bell 206 은 단발 — 엔진이 하나뿐이다. 2번 자리는 1번을 그대로 따라(출력 셈은 AEO 와 같이 MTA 를 다 낸다),
  // OEI · TRAINING 은 없다.
  const single = typeof acIs === 'function' && acIs('b206');
  if (single) st[2] = st[1];
  const t1 = !single && g('trng1') === 'TRNG', t2 = !single && g('trng2') === 'TRNG';
  const tn = (t1 && !t2) ? 1 : (t2 && !t1) ? 2 : 0;
  let trng = false;
  if (tn && st[1] === 'FLY' && st[2] === 'FLY') { st[tn] = 'TRNG'; trng = true; }   // 훈련은 두 엔진이 다 돌 때만
  simEngSt[1] = st[1]; simEngSt[2] = st[2];
  simEng = (st[1] === 'FLY' ? 1 : 0) + (st[2] === 'FLY' ? 1 : 0);
  simEngTrng = trng;
  simEngFail = simEng === 1 ? (st[1] === 'FLY' ? 2 : 1) : 2;
  if (simEng !== prev.eng || (trng ? simEngFail : 0) !== prev.trng) { simOeiT = 0; simOeiMode = 'HI'; }
  updateEngBtn();
  if (quiet) return;
  const changed = simEng !== prev.eng || st[1] !== prev.s1 || st[2] !== prev.s2;
  let msg = null, kind = 'err';
  if (single) {
    // Bell 컬렉티브(27-b206coll.js)가 시동 · 고장 · 소진을 제 알림으로 알릴 때는 겹쳐 띄우지 않는다
    if (changed && !(window._engToastQuiet > performance.now())) {
      const air = simModeOn && !_simOnGnd;
      if (simEng === 2) { msg = '엔진 정상 — FULL OPEN'; kind = ''; }
      else if (st[1] === 'OFF') msg = air ? 'ENG OUT — 엔진 꺼짐 · 오토로테이션' : 'ENG OFF — 엔진 꺼짐';
      else { msg = air ? 'ENG IDLE — 동력 없는 오토로테이션' : 'ENG IDLE'; kind = air ? 'err' : ''; }
    }
  } else if (t1 && t2 && !changed) msg = 'TRNG 두 스위치가 다 올라가 있어 훈련이 걸리지 않습니다(AEO)';
  else if (changed) {
    if (trng) msg = `ENG ${simEngFail} TRNG — OEI 훈련(ENG ${simEngFail === 1 ? 2 : 1} 이 2.5분 정격)`;
    else if (simEng === 2) { msg = '두 엔진 정상(AEO)'; kind = ''; }
    else if (simEng === 1) msg = `ENG ${simEngFail} ${st[simEngFail]} — OEI(2.5분 정격)`;
    else msg = (st[1] === 'OFF' && st[2] === 'OFF') ? '두 엔진 OFF — 동력 없는 오토로테이션' : '두 엔진 IDLE — 동력 없는 오토로테이션';
  }
  if (msg) { try { uiToast(msg, kind, 2500); } catch (e) { _swallow(e); } }
}
function simEngAvail() {
  const m = mtaNow(), ice = typeof iceEngK === 'function' ? iceEngK() : 1;   // 엔진 착빙(29-env.js) — 엔진마다 최대 6% 덜 낸다
  if (simEng >= 2) return m * ice;
  if (simEng === 1) return simOeiTqLim() / 2 * ice;                    // 엔진 하나가 둘의 몫을 다 낸다
  return 0;
}
function cycleSimEng() {
  _simEngBtn = _simEngBtn === 2 ? 1 : _simEngBtn === 1 ? 0 : 2;
  simEngApply();
}
// 엔진 상태 이름 — AEO · OEI · ENGn TRNG · ENG OFF · ENG IDLE (3D 창의 ENG 버튼은 없앴다 — 상부 콘솔 TQS · 레버로 정한다)
function engStateLabel() {
  if (typeof acIs === 'function' && acIs('b206'))                        // 단발 — 엔진 하나
    return simEng >= 1 ? 'ENG RUN' : simEngSt[1] === 'OFF' ? 'ENG OFF' : 'ENG IDLE';
  return simEng === 2 ? 'ENG AEO' : simEng === 1 ? (simEngTrng ? `ENG${simEngFail} TRNG` : 'ENG OEI')
       : (simEngSt[1] === 'OFF' && simEngSt[2] === 'OFF') ? 'ENG OFF' : 'ENG IDLE';
}
function updateEngBtn() {
  try {
    const b = document.getElementById('eng-3d'); if (!b) return;
    b.textContent = engStateLabel();
    b.classList.toggle('warn', simEng === 1); b.classList.toggle('fail', simEng === 0);
  } catch (e) { _swallow(e); }
}
// ── Bell 206 고유 위험(시소형 2날개 로터 · 꼬리로터) ──
// ① 저중력(Low-G) — 사이클릭을 급히 밀어(pushover) 하중배수 n 이 0.5 아래로 떨어지면 시소형 로터는 추력이 없어
//    동체가 꼬리로터 추력에 밀려 오른쪽으로 구른다(롤 몫 simLowG.r). 이때 왼쪽 사이클릭으로 롤을 바로잡으려 하거나
//    오른쪽 롤이 25° 를 넘은 채 저중력이 0.8초 넘게 이어지면 로터 허브가 마스트를 친다(MAST BUMPING) — 비행이 멈춘다.
//    회복: 사이클릭을 먼저 부드럽게 뒤로(G 를 되찾는다) → 그다음 롤을 바로잡는다.
//    n ≈ 1 + V·q/g(피치율 q · 대기속도 V) + 승강 가속/g. 40kt 아래는 없다.
// ② LTE(꼬리로터 효과 상실) — 30kt 아래 · 바람 8kt 넘게 · 상대풍이 위험 방위면 기수가 오른쪽으로 저절로 돈다.
//    285~315°(주로터 와류) · 210~330°(꼬리로터 와류고리) · 120~240°(뒷바람 — 바람 쪽으로 돈다). 오른쪽 선회 중이면 더 세다.
//    회복: 왼쪽 페달 끝까지 · 사이클릭 앞으로(속도) · 고도 여유가 있으면 컬렉티브를 낮춘다. 30kt 넘으면 사라진다.
const LOWG_N = TUNE.lowg.n, LOWG_ROLL = TUNE.lowg.roll, LOWG_BUMP_S = TUNE.lowg.bumpS, LTE_YAW = TUNE.lte.yaw;   // 값은 00-params.js
const simLowG = { n: 1, r: 0, t: 0, bump: 0, warned: false, pit0: null, vs0: null };
const simLte = { yaw: 0, risk: 0, warned: false };
function _bump(x, c, w) { const d = Math.abs(((x - c + 540) % 360) - 180); return Math.max(0, 1 - d / w); }
// ── 꼬리로터 고장(교관 · IOS — 두 기종) ──
//   'drive' — 구동 상실: 페달이 듣지 않고, 주로터 토크의 반작용으로 기수가 돈다(토크가 클수록 · 느릴수록 빠르게).
//             앞으로 40kt 넘게 날면 꼬리날개(수직안정판)가 바람개비처럼 잡아 준다. 엔진 출력을 줄이면(오토로테이션) 멎는다.
//   'fixed'  — 피치 고정: 페달이 그 자리에 굳는다. 고장 때 토크보다 출력을 올리면 반작용 쪽으로, 내리면 반대쪽으로 돈다.
let simTrFail = null, _trFailTq = 0, simTrYaw = 0, _simLastDt = 0.05;
function simTrFailSet(mode) {
  // KA-32(동축 반전) — 꼬리로터가 없다. 그 기종의 방향 조종은 위 · 아래 로터 피치 차(페달) — 이것이 굳는 'coax'(방향 조종 고장)만 걸린다
  if (mode && simCoax() && mode !== 'coax') { try { uiToast('KA-32 는 꼬리로터가 없습니다(동축 반전) — 대신 방향 조종 고장(페달 차동 피치)을 거십시오', 'warn', 3000); } catch (e) { _swallow(e); } mode = null; }
  if (mode === 'coax' && !simCoax()) mode = null;
  simTrFail = mode || null; _trFailTq = S.tq; simTrYaw = 0;
  try { if (typeof fdrNote === 'function') fdrNote(mode ? (mode === 'coax' ? 'KA-32 방향 조종 고장(페달 차동 피치)' : `꼬리로터 고장 — ${mode === 'drive' ? '구동 상실' : '피치 고정'}`) : '꼬리로터 고장 풀림', mode ? 'err' : ''); } catch (e) { _swallow(e); }
  if (mode === 'coax') try { uiToast('KA-32 방향 조종 고장 — 페달이 굳었다: 출력을 천천히 · 속도 40kt 넘게(꼬리날개) · 활주 착륙', 'err', 6000); } catch (e) { _swallow(e); }
  else if (mode) try { uiToast(mode === 'drive' ? '꼬리로터 구동 상실 — 기수가 돈다: 속도를 붙이거나(40kt↑) 출력을 줄여 오토로테이션' : '꼬리로터 피치 고정 — 출력으로 기수를 맞춘다(올리면 반작용 쪽 · 내리면 반대)', 'err', 5000); } catch (e) { _swallow(e); }
}
function simTrFailStep(dt, onGnd) {
  if (!simTrFail || onGnd) { simTrYaw *= Math.max(0, 1 - dt * 2); return; }
  const V = simAirspeed(), dir = -rotorSign();             // 반작용 — 로터가 도는 반대쪽
  const T = TUNE.trFail, vane = Math.max(0, Math.min(1, (V - T.vaneKt) / T.vaneSpan));    // 25 → 50kt 사이에서 꼬리날개가 잡는다
  let tgt;
  if (simTrFail === 'drive') tgt = dir * (S.tq / 100) * T.driveRate * (1 - T.driveVane * vane);
  // 동축 방향 조종 고장 — 페달(차동 피치)이 굳어 고장 때 출력에서 벗어난 만큼 위 · 아래 로터 돌림힘이 어긋난다. 쌍꼬리날개가 속도에서 잡는다
  else if (simTrFail === 'coax') tgt = (S.tq - _trFailTq) * T.coaxK * (1 - T.coaxVane * vane);
  else tgt = dir * (S.tq - _trFailTq) * T.fixedK * (1 - T.fixedVane * vane);
  simTrYaw += (tgt - simTrYaw) * Math.min(1, dt / 1.0);
  if (Math.abs(simTrYaw) > 0.05) { S.hdg = normA(S.hdg + simTrYaw * dt); selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; }
}
// ── VRS 회복 평가 — 빠졌다 나오면 걸린 시간 · 잃은 고도 · 회복 방법(전진 · Vuichard(옆) · 컬렉티브 내림)을 적는다 ──
const simVrsRec = { on: false, t: 0, alt0: 0, spd0: 0, tq0: 0, maxLat: 0, minTq: 999, last: null };
function simVrsEval(onGnd) {
  const R = simVrsRec, on = simVrs > 0.3;
  if (on && !R.on) {
    Object.assign(R, { on: true, t: 0, alt0: S.alt, spd0: simAirspeed(), tq0: S.tq, maxLat: 0, minTq: S.tq });
    try { if (typeof speak === 'function') speak('Vortex ring'); } catch (e) { _swallow(e); }   // PFD 메시지 VORTEX RING(03-pfd.js)
  }
  if (R.on) {
    R.t += (typeof _simLastDt === 'number' ? _simLastDt : 0.05); R.maxLat = Math.max(R.maxLat, Math.abs(simLat)); R.minTq = Math.min(R.minTq, S.tq);
    if (!on && simVrs < 0.05) {
      const loss = Math.max(0, R.alt0 - S.alt), gain = simAirspeed() - R.spd0;
      const how = onGnd ? '지면 충돌' : R.maxLat >= 6 ? 'Vuichard(옆으로 · 출력)' : gain >= 10 ? '전진 비행' : R.minTq < R.tq0 - 15 ? '컬렉티브 내림' : '기타';
      const grade = onGnd ? '실패' : loss <= 100 ? '좋음' : loss <= 300 ? '보통' : '늦음';
      R.last = { t: R.t, loss, how, grade }; R.on = false;
      const txt = `VRS 회복 — ${how} · ${R.t.toFixed(1)}초 · 고도 손실 ${Math.round(loss)}ft · ${grade}`;
      try { uiToast(txt, grade === '좋음' ? '' : 'warn', 5000); } catch (e) { _swallow(e); }
      try { if (typeof fdrNote === 'function') fdrNote(txt, grade === '좋음' ? '' : 'warn'); } catch (e) { _swallow(e); }
    }
  }
}
// ── 착수(물 위에 내려앉기) — 흰수리 비상 플로트(하부 콘솔 EMERG FLOATS ARMED) ──
//   ARMED 로 300fpm · 20kt 안에 내려앉으면 플로트가 펴져 성공, 그보다 세면 플로트 손상, OFF 면 전복 · 침수. Bell 은 플로트가 없다.
let simDitchLast = null;
// 물 위인가 — 지형 자료를 읽었고(모르면 땅으로 본다) · 땅 높이 0 · 갑판 아님 · 공항 2NM 밖
//   해수면 높이의 낮은 땅(간척지 · 논 · 하구 둑)을 바다로 잘못 보지 않게, 가공 전 지형 값을 둘레 다섯 곳에서 본다:
//   모두 해수면 근처(1m 아래)이고, 바다 밑(수심 · 음수)이 보이거나 다섯 곳이 거의 같은 높이(잔잔한 물낯)여야 물이다.
const SIM_WATER_R = 40;     // 둘레를 볼 거리(m)
function simWaterRaw(la, lo) {
  const d = SIM_WATER_R / 111120, dl = d / Math.max(0.2, Math.cos(la * D2R)), z = [];
  for (const [a, b] of [[0, 0], [d, 0], [-d, 0], [0, dl], [0, -dl]]) {
    let m = null; try { m = _tcElev(la + a, lo + b); } catch (e) { _swallow(e); }
    if (m == null) return null; z.push(m);
  }
  if (z[0] > 0.5 || z.some(v => v > 1.0)) return false;
  const lo2 = Math.min(...z), hi = Math.max(...z);
  return lo2 <= -1 || hi - lo2 <= 0.3;
}
function simWaterBelow() {
  try { if (typeof simDeckFt === 'function' && simDeckFt() != null) return false; } catch (e) { _swallow(e); }
  try { simTerrainFt(); } catch (e) { _swallow(e); }
  if (!_simGndFresh) return false;
  let g = 1; try { g = simGroundFt(); } catch (e) { _swallow(e); }
  if (g > 0.5) return false;
  if (simWaterRaw(S.lat, S.lon) !== true) return false;
  try { if (typeof AIRPORTS_KR !== 'undefined' && AIRPORTS_KR.some(a => distance(S.lat, S.lon, a.lat, a.lon) < TUNE.ditch.aptNm)) return false; } catch (e) { _swallow(e); }
  return true;
}
// 조종석 눈높이(m) — 기종마다(TUNE.eyeM) · 없으면 3m(05-gps.js SIM_EYE_MIN_M)
function simEyeM() {
  const E = (typeof TUNE !== 'undefined' && TUNE.eyeM) || {};
  for (const k of Object.keys(E)) { try { if (acIs(k)) return E[k]; } catch (e) { _swallow(e); } }
  return typeof SIM_EYE_MIN_M !== 'undefined' ? SIM_EYE_MIN_M : 3;
}
function simDitchCheck(vs, spd) {
  if (!simWaterBelow()) return false;
  const v = Math.max(0, -vs), gs = Math.max(0, spd), b2 = typeof acB206 === 'function' && acB206();
  let armed = false; try { armed = !b2 && typeof ovhdGet === 'function' && (ovhdGet('fltArmSw') === 'ARMED' || ovhdGet('floatDeploy') === 'DEPLOY'); } catch (e) { _swallow(e); }
  try { if (typeof panr !== 'undefined' && acIs('as565')) armed = panr.float === 'ARMED' || !!panr.floatInfl; } catch (e) { _swallow(e); }   // 팬더 — 콘솔 EMER FLOAT · 컬렉티브 FLOAT(48-panther.js)
  const sea = (typeof env !== 'undefined' && env.sea) || 0, seaMax = TUNE.ditch.seaMax != null ? TUNE.ditch.seaMax : 4;
  let grade = armed ? (v <= TUNE.ditch.fpm && gs <= TUNE.ditch.kt ? '성공 — 플로트 전개' : '플로트 손상 — 너무 세게') : (b2 ? '침수 — 플로트 없음' : '전복 · 침수 — 플로트 미전개(ARMED 아님)');
  if (/성공/.test(grade) && sea > seaMax) grade = `전복 — 해상 상태 ${sea}(플로트 한계 ${seaMax})`;   // 높은 파도 — 플로트가 펴져도 넘어간다
  simDitchLast = { vs: v, spd: gs, armed, grade };
  const txt = `착수 ${grade} · 강하 ${Math.round(v)}fpm · ${Math.round(gs)}kt`;
  try { uiToast(txt, /성공/.test(grade) ? '' : 'err', 6000); } catch (e) { _swallow(e); }
  try { if (typeof fdrNote === 'function') fdrNote(txt, /성공/.test(grade) ? '' : 'err'); } catch (e) { _swallow(e); }
  if (!/성공/.test(grade)) { S.running = false; try { updateFlyBtns(); } catch (e) { _swallow(e); } }
  return true;
}
// ── 돌풍 난류 · 유압 · 무게중심 ──
// 돌풍(29-env.js env.gust kt): 바람 세기가 흔들리고(simWindRel) 자세도 조금씩 흔들린다 — 공중에서만
// 19 기종 — 무게(원판 하중)가 가벼울수록 같은 돌풍에 더 크고 빠르게 흔들린다(흰수리 1 기준 · 대략 √(8.3t / 최대이륙중량))
//    R22 2.0 · Bell 206 1.7 · 팬더 1.35 · 흰수리 1 · CN-235 0.9 · KA-32 0.85 · S-92 0.8
const TURB_AC = { r22: 2.0, b206: 1.7, as565: 1.35, aw189: 1, cn235: 0.9, ka32: 0.85, s92: 0.8 };
function simTurbAcK() {
  const k = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189';
  if (TURB_AC[k] != null) return TURB_AC[k];
  return typeof acIs === 'function' && acIs('b206') ? TURB_AC.b206 : 1;
}
const simTurb = { r: 0, p: 0, ph: Math.random() * 100 };
function simTurbStep(dt, onGnd) {
  const g = Math.max((typeof envGustKt === 'function') ? envGustKt() : 0, (typeof tsTurbKt === 'function') ? tsTurbKt() : 0);   // 돌풍 · 뇌우 셀 안(29b-storm.js)
  if (!(g > 0) || onGnd) { simTurb.r *= 0.9; simTurb.p *= 0.9; return; }
  const a = simTurbAcK();
  simTurb.ph += dt * (0.85 + 0.15 * a);                     // 가벼우면 더 잦게
  const t = simTurb.ph, k = Math.min(1, g / 25) * a;
  simTurb.r = k * 6 * (0.6 * Math.sin(t * 1.3) + 0.3 * Math.sin(t * 3.1 + 1) + 0.1 * Math.sin(t * 7.7));
  simTurb.p = k * 2.5 * (0.6 * Math.sin(t * 0.9 + 2) + 0.4 * Math.sin(t * 2.7));
}
// 유압(Bell HYD BOOST — 25-b206panel.js b206HydOn) — 없으면 1 보다 작게(조종 반응 · 굼뜸)
function simHydK() { try { return (typeof acB206 === 'function' && acB206() && typeof b206HydOn === 'function' && !b206HydOn()) ? TUNE.hydOffK : 1; } catch (e) { return 1; } }
// 무게중심(Bell W&B) — 기준(110in)보다 뒤면 기수가 들리고, 앞이면 숙는다(°)
function simCgPitch() { try { return (typeof acB206 === 'function' && acB206() && typeof b206Cg === 'function') ? Math.max(-TUNE.cgPitch.max, Math.min(TUNE.cgPitch.max, (b206Cg() - TUNE.cgPitch.ref) * TUNE.cgPitch.k)) : 0; } catch (e) { return 0; } }
function simB206Hazards(dt, a, onGnd) {
  try { simTurbStep(dt, onGnd); simAutoTrack(onGnd); simTrFailStep(dt, onGnd); } catch (e) { _swallow(e); }
  _simLastDt = dt;
  const L = simLowG;
  // LTE 는 두 기종 모두(아래 simLteStep) — 저중력 · 마스트 범핑은 시소형 2날개 로터(Bell 206 · R22)만
  try { simLteStep(dt, a, onGnd); } catch (e) { _swallow(e); }
  if (!(typeof acB206 === 'function' && acB206()) || onGnd || !(dt > 0)) {
    L.n = 1; L.r *= Math.max(0, 1 - dt * 2); L.t = 0; L.bump = 0; L.warned = false; L.pit0 = S.pit; L.vs0 = S.vs; return;
  }
  const V = simAirspeed();
  // ① 저중력
  const q = L.pit0 == null ? 0 : (S.pit - L.pit0) / dt * D2R, av = L.vs0 == null ? 0 : (S.vs - L.vs0) / 60 / dt;
  L.pit0 = S.pit; L.vs0 = S.vs;
  const nRaw = V < 40 ? 1 : 1 + (V * 1.6878 * q + av) / 32.17;
  L.n += (nRaw - L.n) * Math.min(1, dt / 0.2);
  if (L.n < LOWG_N) {
    L.t += dt;
    // 잠깐(0.3초 안) 스친 것은 그냥 둔다 — 기수를 조금 숙이는 보통 조작까지 잡지 않게
    if (L.t > 0.3) L.r = Math.min(60, L.r + LOWG_ROLL * Math.min(1, (LOWG_N - L.n) / LOWG_N + 0.3) * dt);
    if (!L.warned && L.t > 0.5) {
      L.warned = true;
      try { uiToast('LOW G — 사이클릭을 부드럽게 뒤로(G 회복) · 그다음 롤 바로잡기', 'err', 3500); } catch (e) { _swallow(e); }
      try { if (typeof fdrNote === 'function') fdrNote(`저중력 Low-G (n ${L.n.toFixed(2)})`, 'err'); } catch (e) { _swallow(e); }
    }
    if (L.t > 0.3 && (a.roll < -0.3 || S.bnk > 25)) L.bump += dt; else L.bump = Math.max(0, L.bump - dt * 0.5);
    if (L.bump >= LOWG_BUMP_S) simMastBump();
  } else {
    L.t = 0; L.bump = 0;
    if (L.n > 0.8) { L.r -= L.r * Math.min(1, dt / 0.8); L.warned = false; }
  }
}
// ── LTE(꼬리로터 효과 상실) — 두 기종 같은 기준 ──
//   기수가 도는 쪽은 주로터 반작용 쪽: Bell 206 · R22(위에서 반시계) 오른쪽 · 흰수리(로터 방향 설정 CW · 기본) 왼쪽.
//   위험 상대풍은 그 쪽에 맞춰 거울로 — Bell 기준 285~315°(주로터 와류) · 210~330°(꼬리로터 와류고리) · 120~240°(뒷바람)
//   → 흰수리(왼쪽으로 도는 기체)는 045~075° · 030~150° · 120~240°.
//   흰수리는 꼬리로터 여유가 커 최대 빠르기를 LTE_KUH_K 배로. 회복: 반작용 반대쪽 페달 끝까지 · 사이클릭 앞으로 · 고도 여유가 있으면 컬렉티브 낮춤.
const LTE_KUH_K = 0.7;
function lteReact() { return (typeof acB206 === 'function' && acB206()) ? 1 : -rotorSign(); }   // +1 오른쪽으로 돈다
function simLteStep(dt, a, onGnd) {
  const T = simLte;
  if (onGnd || !(dt > 0) || simCoax()) { T.yaw = 0; T.risk = 0; T.warned = false; return; }   // 동축 반전 — 꼬리로터가 없어 LTE 도 없다
  const V = simAirspeed(), side = lteReact();
  const rel0 = ((windDir - S.hdg) % 360 + 360) % 360, rel = side > 0 ? rel0 : (360 - rel0) % 360;   // 오른쪽으로 도는 기체의 방위로 바꿔 본다
  const wK = Math.max(0, Math.min(1, (windSpd - 5) / 15)), vK = Math.max(0, Math.min(1, (30 - V) / 20));
  const right = Math.max(_bump(rel, 300, 20), 0.8 * _bump(rel, 270, 65));
  const wc = 0.6 * _bump(rel, 180, 65), wcDir = rel < 180 ? 1 : -1;
  const dir = (right >= wc ? 1 : wcDir) * side;
  T.risk = Math.max(right, wc) * wK * vK * (simYawRate * side > 2 ? 1.5 : 1);
  // 반작용 반대쪽 페달이 맞선다 — 흰수리는 AFCS 요 채널(HDG 등)이 페달을 몰면 그 몫도(꼬리로터 여유 안에서)
  const counter = Math.max(0, -a.yaw * side, (!acB206() && simAfcsLat()) ? 0.6 : 0);
  const k = acB206() ? 1 : LTE_KUH_K;
  const tgt = dir * LTE_YAW * k * Math.min(1, T.risk) * (1 - 0.75 * counter);
  T.yaw += (tgt - T.yaw) * Math.min(1, dt / 1.2);
  if (Math.abs(T.yaw) > 0.05) { S.hdg = normA(S.hdg + T.yaw * dt); selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; }
  if (Math.abs(T.yaw) > 10 && !T.warned) {
    T.warned = true;
    const ped = side > 0 ? '왼쪽' : '오른쪽';
    try { uiToast(`LTE — 기수가 저절로 돈다: ${ped} 페달 끝까지 · 사이클릭 앞으로(속도) · 고도 여유 있으면 컬렉티브 낮춤`, 'err', 4500); } catch (e) { _swallow(e); }
    try { if (typeof fdrNote === 'function') fdrNote(`LTE (상대풍 ${rel0.toFixed(0)}° · ${windSpd.toFixed(0)}kt · ${V.toFixed(0)}kt)`, 'err'); } catch (e) { _swallow(e); }
  }
  if (Math.abs(T.yaw) < 3) T.warned = false;
}
let simMastBumpN = 0;
function simMastBump() {
  simMastBumpN++; simLowG.bump = 0; simLowG.t = 0;
  try { if (typeof fdrNote === 'function') fdrNote('마스트 범핑 — 로터 허브가 마스트를 쳤다', 'err'); } catch (e) { _swallow(e); }
  S.running = false;
  try { if (typeof updateFlyBtns === 'function') updateFlyBtns(); } catch (e) { _swallow(e); }
  try {
    uiAlert('MAST BUMPING — 저중력 상태에서 롤을 사이클릭으로 바로잡으려 했거나 오른쪽 롤이 커져 로터 허브가 마스트를 쳤습니다(실기에서는 치명적).\n\n' +
      '회복 순서: ① 사이클릭을 부드럽게 뒤로 — 하중(G)을 먼저 되찾는다  ② 그다음 롤을 바로잡는다.\n비행이 멈췄습니다 — 다시 시작하려면 ▶ 를 누르십시오.');
  } catch (e) { _swallow(e); }
}

// ── 로터 회전(NR) — 오토로테이션 ──
// 엔진이 레버가 요구하는 만큼(D)을 다 내면 거버너가 NR 100% 를 지킨다. 모자란 몫(U = D − 엔진)은
// 로터가 낸다 — 강하가 붙기 전(수평)에는 NR 이 U 만큼 처지고, 오토로테이션 강하가 자리 잡을수록
// (wA) 흘러드는 바람이 로터를 돌린다. 레버를 AUTO_LREF(12%) 에 두면 100%, 다 내리면 넘친다(ROTOR HIGH),
// 올리면 처진다. 플레어(감속)는 NR 을 올리고, 처지는 NR 의 운동에너지는 잠깐 양력으로 쓰인다(쿠션).
const NR_AUTO_K = 0.6, AUTO_LREF = 12, NR_FLARE_K = 1.0, NR_FLOOR = 60;
// NR 경고 띠(NR_HIGH 등)는 01-state.js — PFD 가 이 파일보다 먼저 그려질 수 있다
// ── 자동회전 비행 RPM 수정표(붙임 2) ── 컬렉티브 최하단 · 75KIAS 에서 자리 잡는 NR(%).
// 총중량(1,000lb) 12~20 · 밀도고도 −6,000~16,000ft. 표 그림에서 곡선을 읽은 값(−6~8,000ft · 2,000ft 마다),
// 그 위는 같은 그림에 맞춘 식 NR = e^3.6998 · GW^0.3311 · σ^−0.3384 (σ 밀도비 · 최대 오차 2%)를 표와 이어 쓴다.
const AUTO_NR_DA = [-6, -4, -2, 0, 2, 4, 6, 8];
const AUTO_NR_TBL = [            // 행: 밀도고도(1,000ft) · 열: GW 12,13,…,20
  [88.6, 90.3, 92.1, 93.8, 95.6, 97.3, 99.1, 100.9, 102.7],
  [89.7, 91.6, 93.4, 95.3, 97.1, 99.0, 100.8, 102.7, 104.6],
  [91.0, 93.0, 95.0, 97.0, 98.9, 100.9, 102.8, 104.8, 106.8],
  [92.5, 94.5, 96.6, 98.7, 100.8, 102.8, 104.9, 107.1, 109.1],
  [94.0, 96.2, 98.4, 100.6, 102.8, 105.0, 107.2, 109.5, 111.7],
  [95.6, 98.0, 100.3, 102.6, 105.0, 107.3, 109.7, 112.1, 114.4],
  [97.4, 99.8, 102.3, 104.8, 107.3, 109.8, 112.3, 114.8, null],
  [99.3, 101.9, 104.6, 107.2, 109.9, 112.5, 115.1, 117.9, null],
];
function _autoNrFit(gw, da) {          // gw: 1,000lb · da: 1,000ft
  const sig = Math.pow(Math.max(0.3, 1 - 6.8756e-3 * da), 4.2559);
  return Math.exp(3.6998) * Math.pow(gw, 0.3311) * Math.pow(sig, -0.3384);
}
function _autoNrTbl(gw, da) {
  const g = Math.max(12, Math.min(20, gw)), gi = Math.min(7, Math.floor(g - 12)), gf = g - 12 - gi;
  const di = Math.max(0, Math.min(AUTO_NR_DA.length - 2, Math.floor((da + 6) / 2))), df = Math.max(0, Math.min(1, (da - AUTO_NR_DA[di]) / 2));
  const v = (r, c) => { const x = AUTO_NR_TBL[r][c]; return x == null ? _autoNrFit(12 + c, AUTO_NR_DA[r]) : x; };
  const lo = v(di, gi) * (1 - gf) + v(di, gi + 1) * gf, hi = v(di + 1, gi) * (1 - gf) + v(di + 1, gi + 1) * gf;
  return lo * (1 - df) + hi * df;
}
// 지금의 밀도고도(ft) — TAS 와 같은 밀도(고도 · METAR 기온)에서 거꾸로 셈한다
function simDensityAltFt() {
  let r = 1;
  try { r = tasRatio(); } catch (e) { _swallow(e); }
  const sig = 1 / (r * r);
  return (1 - Math.pow(sig, 1 / 4.2559)) / 6.8756e-6;
}
// 표가 주는 자동회전 NR(%) — 컬렉티브 최하단. GW·밀도고도는 PERF 무게와 지금 공기에서
function autoNrChart(gwLb, daFt) {
  let w = gwLb, d = daFt;
  if (!Number.isFinite(w)) { w = 16000; try { if (typeof perfWeightLb === 'function') w = perfWeightLb(); } catch (e) { _swallow(e); } }
  if (!Number.isFinite(d)) d = simDensityAltFt();
  const gw = w / 1000, da = d / 1000;
  if (da <= 8) return _autoNrTbl(gw, Math.max(-6, da));
  // 8,000ft 위는 식으로 — 8,000ft 에서 표와 이어지게 비율을 맞춘다
  const k = _autoNrTbl(gw, 8) / _autoNrFit(Math.max(12, Math.min(20, gw)), 8);
  return _autoNrFit(Math.max(12, Math.min(20, gw)), Math.min(16, da)) * k;
}
const AUTO_ENG_TQ = 15, AUTO_NR_OK = 90, AUTO_NR_SINK = 8000, AUTO_NR_E = 1, AUTO_NR_TAU_DN = 2.5, AUTO_CUSH_TAU = 0.4;   // 오토로테이션에서 레버를 당기면 NR 이 처지는 시간(로터 관성)   // 오토로테이션: 엔진 가용 15% 미만 · NR 90% 부터 · 양력 손실 세기
const NR_E_K = 5;              // NR 이 1%/s 처질 때 내주는 동력(토크 %)
let simNrRel = 0;              // 지금 NR 이 내주는(+)·받아들이는(−) 동력(토크 %)
function simRotorHigh() { return simModeOn && simNr > NR_HIGH; }
// ── 꼬리로터 동력 ── 로터 반토크 쪽 페달(반토크를 더 거는 쪽)은 토크를 더 쓰고, 반대쪽은 덜 쓴다.
// 앞으로 날수록 수직안정판이 반토크를 맡아 줄어든다.
const TR_TQ_UP = 6, TR_TQ_DN = 3;
function simTrTq(a, V) {
  const anti = (a && a.yaw ? a.yaw : 0) * rotorSign();
  const fade = Math.max(0.3, 1 - Math.abs(V) / 60);
  if (simCoax()) return TR_TQ_DN * Math.abs(anti) * fade;   // 동축 반전 — 어느 쪽으로 돌든 차동 피치에 조금 더 쓴다
  return (anti > 0 ? TR_TQ_UP * anti : TR_TQ_DN * anti) * fade;
}
// ── VRS(정착 강하) ── 대기속도 15kt 아래에서 출력을 건 채(토크 25% 위) 700fpm 넘게 가라앉으면
// 자기 내리흐름 속으로 떨어진다 — 레버를 올려도 덜 오르고 더 가라앉는다. 앞으로 속도를 붙이거나(20kt)
// 레버를 내리면 빠져나온다.
const { kt: VRS_KT, outKt: VRS_OUT_KT, fpm: VRS_FPM, tq: VRS_TQ, sink: VRS_SINK, tauIn: VRS_TAU_IN, tauOut: VRS_TAU_OUT } = TUNE.vrs;   // 값은 00-params.js
// 기종마다 원판 하중이 달라 호버 유도속도(vi = √(T / 2ρA))가 다르다 — VRS 에 드는 강하율은 vi 에 비례한다.
// TUNE.vrs 는 흰수리 기준(vi 약 2,900fpm → 700fpm). Bell 206(약 1,600fpm) 0.55배 · R22(약 1,440fpm) 0.49배.
// 무게가 늘면 √ 로 는다(simWtK). 잠기는 강하(sink)와 빠져나오는 기준(−300fpm)도 같은 배율.
const VRS_VI_K = { kuh: 1, b206: 0.55, r22: 0.49, as565: 0.8, ka32: 1, s92: 1.05 };   // S-92(12t · 지름 17.2m — 원판 하중이 조금 크다)   // KA-32(11t · 지름 15.9m 두 겹 — 원판 하중이 흰수리와 비슷)   // 팬더(4.3t · 지름 11.94m) — 약 2,300fpm
function vrsK() {
  const ty = (typeof acR22 === 'function' && acR22()) ? 'r22' : (typeof acB206 === 'function' && acB206()) ? 'b206' : (typeof acIs === 'function' && acIs('as565')) ? 'as565' : (typeof acIs === 'function' && acIs('ka32')) ? 'ka32' : (typeof acIs === 'function' && acIs('s92')) ? 's92' : 'kuh';
  let w = 1; try { w = 1 / simWtK(); } catch (e) { _swallow(e); }
  return VRS_VI_K[ty] * Math.sqrt(Math.max(0.5, Math.min(2, w)));
}
let simVrs = 0;
function simVrsOn() { return simModeOn && simVrs > 0.3; }
// ── VNE · 후퇴익 실속 ── VNE 는 해면 160kt, 고도 1,000ft 마다 2kt 준다. 넘기면 후퇴익 쪽(CW 로터 → 오른쪽)
// 으로 구르고 기수가 든다 — 넘긴 1kt 당 초당 0.8°·0.5° 씩 쌓여 조종간 자세에 더해진다(VNE 아래로 줄이면 풀린다).
const VNE_SL = 160, VNE_PER_KFT = 2, RBS_ROLL = 0.8, RBS_PITCH = 0.5, RBS_MAX_ROLL = 30, RBS_MAX_PITCH = 15;
let simRbs = { r: 0, p: 0 };
function simVne(altFt = S.alt) {
  if (acB206()) return B206P.vne - B206P.vnePerKft * Math.max(0, altFt - B206P.vneAlt) / 1000;   // Bell 206 — 130kt, 3,000ft 위로 1,000ft 마다 3.5kt
  if (typeof acIs === 'function' && acIs('as565')) {   // 팬더 — 동력 175kt · 토크 20% 미만 135kt · 1,000ft 마다 3kt · 비상 플로트 ARMED 90kt(48-panther.js)
    const P = TUNE.as565Perf; let tq = 100; try { tq = simModeOn ? S.tq : tqShown(); } catch (e) { _swallow(e); }
    let v = (Number.isFinite(tq) && tq < P.offTq ? P.vneOff : P.vne) - P.vnePerKft * Math.max(0, altFt - P.vneAlt) / 1000;
    if (P.vnePlacard) v = Math.min(v, P.vnePlacard);                                  // 계기판 표지(VNE LIMITED TO 150 kt)
    try { if (typeof pano !== 'undefined' && pano.nr365) v = Math.min(v, P.vneNr365); } catch (e) { _swallow(e); }   // NR 365 모드
    try { if (typeof panr !== 'undefined' && panr.float === 'ARMED' && !(typeof plc !== 'undefined' && plc.fltMode === 'AUTO')) v = Math.min(v, P.vneFloat); } catch (e) { _swallow(e); }   // AUTO 는 80kt 넘어 무장하므로 VNE 제한은 MAN 일 때만
    return v;
  }
  if (typeof acIs === 'function' && acIs('s92')) { const P = TUNE.s92Perf; return P.vne - P.vnePerKft * Math.max(0, altFt - P.vneAlt) / 1000; }   // S-92 — 165kt
  if (typeof acIs === 'function' && acIs('ka32')) { const P = TUNE.ka32Perf; return P.vne - P.vnePerKft * Math.max(0, altFt - P.vneAlt) / 1000; }   // KA-32 — 140kt(260km/h)
  return VNE_SL - VNE_PER_KFT * Math.max(0, altFt) / 1000;
}
// AFCS FAIL 이면 130 KIAS 안으로(FLM 3.8 — 36-kuhsys.js · 23-afcs.js)
function simVneLim() { let v = simVne(); try { if (typeof afcsAxes === 'function' && !acB206() && afcsAxes().fail) v = Math.min(v, 130); } catch (e) { _swallow(e); } return v; }
function simOverVne() { return simModeOn && !_simOnGnd && simAirspeed() > simVneLim(); }
// 남은 차이(d)를 향해 '바뀌는 빠르기(acc)' 를 한 구간 옮긴다. acc 는 jerk 의 빠르기로
// 커진다(그래서 점점 빨라진다). 목표가 가까워지면 풀 수 있는 만큼(√(jb·|d|) — jb 는
// 푸는 빠르기, 주지 않으면 jerk)으로 줄여 넘치지 않고, 아주 가까우면 곧게(d 에 비례해)
// 붙어 떨지 않는다. jb 를 크게 주면 끝까지 키우다가 목표 가까이에서 짧게 푼다.
// 푸는 쪽(줄이거나 반대로 돌리는 쪽)은 세 배 빠르다 — 가속하다 조종간을 당기면 가속이
// 금방 풀리고 감속이 다시 점점 커진다(원판은 조종간을 곧바로 따른다).
const JERK_RELEASE = 3;
function simJerkStep(d, acc, dt, aMax, jerk, d0, jb) {
  const j = (jb || jerk) / 2, ad = Math.abs(d);
  const brake = ad < d0 ? ad * Math.sqrt(2 * j / d0) : Math.sqrt(2 * j * ad);
  const want = Math.sign(d) * Math.min(aMax, brake);
  const rel = want * acc < 0 || Math.abs(want) < Math.abs(acc);
  const r = (rel ? jerk * JERK_RELEASE : jerk) * dt;
  return acc + Math.max(-r, Math.min(r, want - acc));
}
// 지금 속도에서 낼 수 있는 가감속(max, kt/s)과 그것이 붙는 빠르기(jerk, kt/s²) —
// 줄이는 쪽(감속)인가, 늘리는 쪽(가속)인가
// 자세에 따른 가감속 배율 — 원판을 많이 기울일수록 앞뒤로 미는 힘이 커진다(S.pit: 기수 올림 +)
//   증속: 기수 내림 0° ×1.0 → 5° ×1.2 → 10° ×1.4(그 아래도 1.4) · 기수 올림 0~3° ×0.8 · 3~5° ×0.6 · 5~7.5°(그 위도) ×0.5
//   감속: 기수 올림 0~3° ×1.2 · 3~5° ×1.3 · 5~10° ×1.5 · 10° 초과 ×2.0 (기수를 숙인 채 줄 때는 ×1.0)
function simAccPitchK(decel, pit = S.pit) {
  if (decel) {
    if (pit <= 0) return 1;
    if (pit <= 3) return 1.2;
    if (pit <= 5) return 1.3;
    if (pit <= 10) return 1.5;
    return 2;
  }
  if (pit <= 0) return 1 + 0.4 * Math.min(1, -pit / 10);
  if (pit <= 3) return 0.8;
  if (pit <= 5) return 0.6;
  return 0.5;
}
function simAccLimit(ds, pit = S.pit) {
  const v = S.spd;
  if (v && Math.sign(ds) !== Math.sign(v)) {
    const k = simAccPitchK(true, pit);
    return { max: SPD_DEC_MAX * k * SIM_RATE_K / SIM_DEC_TIME, jerk: SPD_DEC_JERK * k * SIM_RATE_K / (SIM_DEC_TIME * SIM_DEC_TIME) };
  }
  const k = simAccPitchK(false, pit);
  return { max: (SPD_ACC_UP0 + (SPD_ACC_UP - SPD_ACC_UP0) * Math.min(1, Math.abs(v) / SPD_ETL_KT)) * k * SIM_RATE_K,
           jerk: SPD_JERK * k * SIM_RATE_K };
}
let simAcc = 0;               // 지금의 가감속(kt/s)
let simVsAcc = 0;             // 지금 상승률이 바뀌는 빠르기(fpm/s)
// ── 위치에너지 ↔ 운동에너지 ──
// 속도는 자세가 정한다 — 오르내리는 동안에도 같은 자세면 같은 속도다(수평 120kt 는
// 1,000ft 로 오르는 중에도 수평 자세). 실제로는 피토관 오차 등으로 조금 어긋나지만
// 시뮬에서는 그 어긋남을 두지 않는다.
// 거꾸로 속도를 줄이면(기수를 들어 감속) 줄어든 운동에너지가 고도로 돌아온다 —
// 같은 컬렉티브로도 떠오른다(줌·플레어). 속도를 늘리면 그만큼 고도로 치른다.
// ½v² 가 줄어든 만큼이 g·h 이므로 상승률 = −v·a/g. 주고받는 몫이 같아야
// 감속·가속을 되풀이해도 고도가 저절로 쌓이지 않는다.
// (감속이 빨라진 만큼 줄여, 동고도 감속에서 떠오르는 높이가 지나치지 않게 한다)
const CLIMB_PIT_OFF = 1;   // 상승 중 같은 속도에 드는 기수 들림(°) — 상승 80kt = 5°
const DESC_DEC_K = 0.375;   // 강하 파워 감속: 남은 속도(kt)당 감속(kt/s) — 50% 빠르게
const DESC_KE_K = 0.5;
const HOV_TO_MARGIN = 7;    // 호버 토크보다 이만큼(%) 더 쓰면 이륙 가속 중 침하가 없다
const TQ_KT  = 1;           // 남는(모자란) 토크 1% 당 같은 자세의 속도 차(kt) — 5% = 5kt(종전의 반)
const TQ_KT_MAX = 10;
const TQ_KT_VS0 = 500, TQ_KT_VS1 = 700;   // 오르내림이 500fpm 을 넘어야 속도차가 생기기 시작해 700fpm 에서 다 붙는다
const DESC_TQ = 5;          // 수평 비행 토크보다 이만큼(%) 모자라야 강하 파워로 본다(고도 유지 중 미세한 차는 빼고)      // 강하 파워에서 감속이 돌려주는 상승률 몫(반)
// 운동에너지 중 고도와 주고받는 몫 — 감속·가속에 같은 값을 써야 줄였다 늘려도 고도가 쌓이거나 빠지지 않는다
const SIM_KE_ETA = 0.10;   // 100kt 에서 기수로 10kt 바꾸면 약 350~400fpm
const SIM_KE_EFF = SIM_KE_ETA, SIM_KE_EFF_ACC = SIM_KE_ETA;
const SIM_KE_FPM = 0.514444 * 0.514444 / 9.80665 * 196.8504;   // kt × kt/s → fpm (≈5.31)
// 지금의 속도·가감속이 만드는 상승률(fpm). 땅 위에서는 미끄럼이 멈춰 세울 뿐이다.
let _simKePowered = false;     // 지금 가감속이 남는 출력의 속도차 몫인가(simFly 가 채운다)
// ── 자세(피치) 변화 ↔ 고도 ── 기수를 들어 10kt 줄이면 약 350fpm 오르고, 숙여 10kt 늘리면 약 350fpm 내려간다
// (100kt 언저리 · 최대치). 운동에너지 법칙 그대로라 줄였다 늘리면 고도가 제자리로 돌아온다.
// 가속은 감속보다 천천히 붙으므로 같은 상승·강하율이 나오게 몫을 조금 크게 둔다(SIM_KE_EFF_ACC).
// 조종사가 직접 몰 때(GSPD 밖)는 '자세가 정한 속도' 와 지금 속도의 차이가 오르내림이 된다 —
// 기수를 들어 줄일 속도가 10kt 면 약 350fpm 오르고, 숙여 늘릴 속도가 10kt 면 약 350fpm 내려간다.
// 그래서 퀵스톱(기수를 10~15° 들어 크게 줄이기)에서는 떠오르려는 몫이 커서, 컬렉티브를 크게 내려야
// 같은 고도로 감속한다. 속도가 맞춰지면 그 몫은 사라진다. 낮은 속도에서는 운동에너지가 작으므로 줄인다.
const KE_PWR_FREE = 5;   // 남는 토크가 이만큼(%)이면 가속을 고도로 치르지 않는다
const KE_FPM_PER_KT = 45, KE_FPM_PER_KT_ACC = 40, KE_DEV_MAX = 40, KE_FULL_KT = 60, KE_TAU = 0.3;
let _simKeVsF = 0;             // 그 몫(fpm) — simFly 가 매 구간 채운다
function simKeVs(onGnd, spd = S.spd, acc = simAcc) {
  if (onGnd) return 0;
  if (!gspdOn) return _simKeVsF;
  // GSPD(상위모드)가 가감속을 몰 때는 가감속 그대로의 운동에너지 교환
  if (_simKePowered) return 0;
  // 호버에서 기수를 숙여(5°) 이륙 가속할 때 — 호버 토크 + 7% 넘게 쓰면 가라앉지 않는다
  // (호버 이륙 가속에만 — 전이양력을 다 받기 전(SPD_ETL_KT) 까지. 순항에서 가속할 때는 운동에너지 법칙 그대로)
  if (acc > 0 && Math.abs(spd) < SPD_ETL_KT && S.tq >= hoverTqRef() + HOV_TO_MARGIN) return 0;   // 지금 높이의 호버 토크(공중)
  // 강하 파워에서 기수를 들어 줄어드는 강하율은 반만(DESC_KE_K)
  const k = (acc < 0 && !simAfcsVert() && S.tq < tqRequired() - DESC_TQ) ? DESC_KE_K : 1;
  return -(acc < 0 ? SIM_KE_EFF : SIM_KE_EFF_ACC) * k * SIM_KE_FPM * spd * acc;
}
// ── 오토로테이션 플레어 ──
// 레버를 내리고(출력 없이) 내려오는 중에 기수를 들면 원판이 뒤로 젖혀져, 앞에서 오던 바람이
// 원판 아래에서 위로 지난다 — 로터 추력이 커져 강하가 빠르게 멎는다(플레어).
// 그 몫은 '지금 속도의 자세보다 더 든 각' 에 비례하고, 속도²(동압)를 따라 줄어든다.
// 감속이 돌려주는 운동에너지 몫(simKeVs)과 함께, 80kt · 레버 끝까지 내림(약 3,000fpm)에서
// 100ft 쯤에 20° 로 들면 30ft 언저리에서 강하가 거의 멎는다(−200fpm 안팎). 그때 기수를 고르고
// 레버를 올려 받쳐 내려앉는다. 더 들면 더 빨리(높이서) 멎지만, 너무 높이서 멎으면 속도가 빠진 뒤 다시 떨어진다
// (충격 착륙) — 그 시점을 익히는 연습이다.
// 출력을 걸고 나는 동안(레버를 올려 둔 비행)은 고도를 출력이 정하므로 붙지 않는다 — 수평 비행에
// 드는 토크보다 레버가 FLARE_DEF0 넘게 모자랄 때부터 붙어 FLARE_DEF1 이면 다 붙는다(오토로테이션).
// 감속하며 레버를 조금(25% 까지) 내려 고도를 지키는 퀵스톱은 그대로다.
const FLARE_K    = 15;   // 강하율 감소를 종전의 반으로    // 기준 속도에서 1° 더 들 때 줄어드는 강하율(fpm)
const FLARE_VREF = 80;    // 기준 속도(kt)
const FLARE_DEF0 = 25;    // 출력이 이만큼(%) 넘게 모자라면 플레어 몫이 붙기 시작한다
const FLARE_DEF1 = 50;    // 이만큼(%) 모자라면 오토로테이션으로 보고 다 붙는다
const FLARE_TAU  = 1.5 * SIM_DEC_TIME;   // 로터 추력이 따라오는 시간(s) — 강하율이 줄어드는 시간 두 배
let simFlareVs = 0;       // 지금 플레어가 만든 상승률 몫(fpm)
// ── Vy 플레어 ── 기수를 그 속도의 자세보다 FLARE_EX_ON 넘게 들어 감속하면, Vy 에서 20kt 로 줄어드는
// 만큼에 비례해 강하율이 점점 줄어 20kt 에서 FLARE_VY_GAIN(1,700fpm) 줄어든다(레버는 그대로).
// 원판이 뒤로 젖혀져 아래에서 위로 흘러드는 바람이 로터를 받쳐 주는 동안이라, 속도가 줄며 늘어나는
// 필요 동력(U 자 곡선 — Vy 아래로 갈수록 많이 든다)은 플레어 중에는 치르지 않는다(그 몫을 메운다).
// 기수를 고르면(그 속도 자세 가까이) 사라지고, 출력이 정한 오르내림으로 돌아간다. AFCS 가 컬렉티브를
// 몰 때(ALT·CRHT·G/A·T/D)는 AFCS 가 고도를 잡으므로 붙지 않는다.
const FLARE_VY_GAIN = 1700, FLARE_V_END = 20, FLARE_EX_ON = 2, FLARE_EX_OFF = 0.5;
let _flareV0 = null, _flarePreq0 = 0, _flareVyTgt = 0, simFlareVyVs = 0;
// 출력 비행의 Vy 플레어가 기체를 '띄우는' 높이는 운동에너지 예산 안에서만 — 플레어를 시작한 속도의 ½V²/g 에 FLARE_PWR_ETA 를 곱한 높이까지
// (강하를 멈추는 몫은 세지 않는다 — Vy 에서 −500fpm 으로 내려가다 기수를 들면 그대로 1,700fpm 줄어든다).
// 종전에는 레버를 호버 −10% 로 내리고 80kt 에서 감속해도 플레어 몫만 160ft 남짓 더해 모두 230ft 가 떴다
// (80kt 운동에너지를 고도로 다 바꾸면 284ft — 로터 · 유도 손실을 빼면 그 3분의 1 언저리가 맞다).
// 오토로테이션 플레어는 이 예산을 쓰지 않는다(NR 과 맞바꾸는 셈은 따로).
const FLARE_PWR_ETA = 0.25, FLARE_DESC_FPM = -200;   // 이보다 빨리 내려가다 시작한 플레어(강하 플레어)는 예산을 두지 않는다
let _flareBudFt = 0, _flareUsedFt = 0;
// 강하 중에 시작한 플레어는 내려오던 흐름(아래에서 위로 드는 유입류)의 에너지도 쓰므로 예산을 두지 않는다(0 = 예산 없음) —
// 수평 · 상승 중에 기수를 들어 세우는(quick stop) 경우만 운동에너지 예산으로 묶는다
function _flareBudget(v) { if ((S.vs || 0) < FLARE_DESC_FPM) return 0; const ms = Math.max(0, v) * 0.514444; return FLARE_PWR_ETA * ms * ms / (2 * 9.80665) * 3.28084; }
const FLARE_VY_TAU = 0.6;   // 속도를 따라 곧 붙는다(줄어든 속도에 비례)
const FLARE_VY_TAU_OFF = 1.5;
const FLARE_VY_DEC = 1.5, FLARE_VY_LO0 = 3, FLARE_VY_LO1 = 10;   // 감속(kt/s) · 호버 가까이 사라지는 속도(kt)   // 기수를 고르면 유입류가 바뀌는 동안(1~2초) 서서히 사라진다
function simFlareVy(onGnd, ex) {
  if (onGnd || simAfcsVert() || !(S.spd > -5)) { _flareV0 = null; return 0; }
  const vy = simVyKt();
  if (_flareV0 === null) {
    if (!(ex > FLARE_EX_ON) || S.spd > vy + 40) return 0;
    _flareV0 = Math.min(vy, S.spd); _flarePreq0 = tqRequired(); _flareBudFt = _flareBudget(S.spd); _flareUsedFt = 0;
  } else if (!(ex > FLARE_EX_OFF)) { _flareV0 = null; return 0; }
  // 기준보다 빨라졌으면(새로 감속을 시작했다) 그 속도를 새 기준으로 — 지난 플레어의 낮은 기준을 이어 쓰지 않게
  if (S.spd > _flareV0 + 2) { _flareV0 = Math.min(vy, S.spd); _flarePreq0 = tqRequired(); _flareBudFt = _flareBudget(S.spd); _flareUsedFt = 0; }
  const L = Math.max(0, Math.min(1, (Math.min(vy, _flareV0) - S.spd) / Math.max(10, vy - FLARE_V_END)));
  if (S.spd > vy) _flarePreq0 = tqRequired();                    // Vy 위에서는 아직 시작하지 않았다
  const comp = Math.max(0, tqRequired() - _flarePreq0) * CLIMB_FPM_DN * simWtK();   // 늘어난 필요 동력 몫을 메운다
  // 플레어는 운동에너지를 쓰는 동안만 받쳐 준다 — 속도가 실제로 줄고 있을 때(감속 FLARE_VY_DEC kt/s 이면 다) ·
  // 호버 가까이(FLARE_VY_LO0 → LO1 kt)에서는 사라진다. 종전에는 기수를 든 채로만 있으면 0kt 에서도 1,700fpm 이
  // 끝없이 붙어, 레버가 호버 토크보다 낮은데도 계속 올라갔다
  const decK = Math.max(0, Math.min(1, -(simAcc || 0) / FLARE_VY_DEC));
  const loK = Math.max(0, Math.min(1, (S.spd - FLARE_VY_LO0) / (FLARE_VY_LO1 - FLARE_VY_LO0)));
  return (FLARE_VY_GAIN * L + comp) * decK * loK;
}
function simFlareTgt(onGnd) {
  const ex = S.pit - pitchFromSpd(Math.max(0, S.spd));   // 그 속도의 자세보다 더 든 각(°)
  _flareVyTgt = simFlareVy(onGnd, ex);
  if (onGnd || !(S.spd > 0)) return 0;
  if (!(ex > 0)) return 0;
  const auto = Math.max(0, Math.min(1, (tqRequired() - S.tq - FLARE_DEF0) / (FLARE_DEF1 - FLARE_DEF0)));
  return FLARE_K * (S.spd / FLARE_VREF) ** 2 * ex * auto;
}

// 토크(TQ) 상수와 tqRequired()·tqShown() 는 01-state.js 에 있다 —
// PFD 가 이 파일보다 먼저 그려질 수 있어 TDZ 를 피한다.

// simModeOn 은 01-state.js 에 둔다 — 시뮬 루프(07)가 이 파일보다 먼저 돌 수 있어서다.

// ── 사이클릭 비퍼 트림(4방향 햇) ──
// 실제 헬기의 사이클릭 햇은 '트림' 이다 — 조금씩 중립을 옮겨 두면 손을 놓아도
// 그 자세로 난다. SIM 모드에서 좌우는 롤, 전후는 피치 트림으로 쓴다.
// 한 번 누르면 뱅크 1° · 피치 0.5°(피치는 1° 가 속도 10kt 라 더 잘게 둔다).
// 0.5초 넘게 누르고 있으면 그때부터 0.1초마다 한 칸씩 이어 간다(조이스틱·
// 화면 버튼·방향키 모두 같다). GSPD 가 걸려 있으면 트림은 GSPD 기준속도를
// 옮긴다(01-state.js startTrimHold).
// 값은 '자세 각도(°)' 로 들고 있다가 조종간 몫으로 바꿔 더한다.
const SIM_TRIM_STEP_ROLL  = 0.5;     // 한 번에 옮기는 뱅크(°)
const SIM_TRIM_STEP_PITCH = 0.5;
const SIM_TRIM_CLICK_PITCH = 0.25; // 피치 4WAY 트림 첫 딸깍(°) — 이어 누르면 SIM_TRIM_STEP_PITCH 씩
const SIM_TRIM_MAX_ROLL  = 30;     // 트림만으로 갈 수 있는 뱅크(°)
const SIM_TRIM_MAX_PITCH = 20;     // 트림만으로 갈 수 있는 기수 자세(°)
let simTrim = { roll: 0, pitch: 0 };   // roll: 오른쪽 + · pitch: 기수 내림 +
function simTrimNudge(dir, rep) {
  // IAS 가 걸려 있으면 전후 트림은 기준 속도를 1kt 씩 옮긴다(앞 = 빠르게)
  if ((dir === 'F' || dir === 'A') && simAfcsPitch()) { simIasStep(dir === 'F' ? 1 : -1); return; }
  if (dir === 'R') simTrim.roll += SIM_TRIM_STEP_ROLL;
  else if (dir === 'L') simTrim.roll -= SIM_TRIM_STEP_ROLL;
  // 피치 한 번 딸깍은 그 반(SIM_TRIM_CLICK_PITCH) — 누르고 있어 이어 가는 몫(rep)은 종전대로
  else if (dir === 'F') simTrim.pitch += rep ? SIM_TRIM_STEP_PITCH : SIM_TRIM_CLICK_PITCH;      // 앞으로 = 기수 내림
  else if (dir === 'A') simTrim.pitch -= rep ? SIM_TRIM_STEP_PITCH : SIM_TRIM_CLICK_PITCH;
  simTrim.roll = Math.max(-SIM_TRIM_MAX_ROLL, Math.min(SIM_TRIM_MAX_ROLL, simTrim.roll));
  simTrim.pitch = Math.max(-SIM_TRIM_MAX_PITCH, Math.min(SIM_TRIM_MAX_PITCH, simTrim.pitch));
  // 자세는 3초에 15° 로 따라간다(simTrimSlew)
  if (dir === 'R' || dir === 'L') { _simTrimSlewing.roll = true; _simTrimFast.roll = 0; } else { _simTrimSlewing.pitch = true; _simTrimFast.pitch = 0; }
}
function simTrimReset() { simTrim = { roll: 0, pitch: 0 }; simTrimHeld = { roll: null, pitch: null }; _simTrimSlewing = { roll: false, pitch: false }; _simTrimFast = { roll: 0, pitch: 0 }; simTrimAct = { roll: 0, pitch: 0 }; }
// 4방향 트림은 한 번에 튀지 않고 3초에 15°(5°/s)로 옮겨 간다 — simTrim 은 기준(누른 만큼 곧바로),
// 자세에 쓰는 몫(simTrimAct)이 그 기준을 따라간다. 트림 버튼이 아닌 곳(GSPD·IAS 풀기 등)이
// 기준을 바꾸면 곧바로 맞춘다(자세가 튀지 않게 이미 맞춰 넣는 값이다).
const SIM_TRIM_RATE = 5;
let simTrimAct = { roll: 0, pitch: 0 };
let _simTrimSlewing = { roll: false, pitch: false };
// 트림을 놓으면 남은 몫을 0.3초 안에 마저 옮긴다(놓은 뒤 질질 끌며 멈추지 않게)
const SIM_TRIM_FINISH = 0.3;
let _simTrimFast = { roll: 0, pitch: 0 };
function simTrimRelease() {
  for (const k of ['roll', 'pitch']) {
    if (!_simTrimSlewing[k]) continue;
    _simTrimFast[k] = Math.abs(simTrim[k] - simTrimAct[k]) / SIM_TRIM_FINISH;
  }
}
function simTrimSlew(dt) {
  for (const k of ['roll', 'pitch']) {
    const d = simTrim[k] - simTrimAct[k];
    if (!_simTrimSlewing[k] || !d) { simTrimAct[k] = simTrim[k]; _simTrimSlewing[k] = false; continue; }
    simTrimAct[k] += Math.sign(d) * Math.min(Math.abs(d), Math.max(SIM_TRIM_RATE, _simTrimFast[k]) * dt);
    if (simTrimAct[k] === simTrim[k]) { _simTrimSlewing[k] = false; _simTrimFast[k] = 0; }
  }
}
// Against trim — 조종간을 중립 밖으로 쥐고 있는 동안은 그 순간의 트림을 붙잡아 둔다.
// 쥔 채로 트림을 넣으면 기준(트림)만 옮겨 가고 자세는 조종간이 정한다 — 놓으면 넣은 트림 자세만 남는다.
const SIM_TRIM_HOLD_DEAD = 0.03;
let simTrimHeld = { roll: null, pitch: null };
function simTrimEff(k, stick) {
  if (Math.abs(stick) > SIM_TRIM_HOLD_DEAD) {
    if (simTrimHeld[k] === null) simTrimHeld[k] = simTrimAct[k];
    // 쥐고 있는 동안 넣은 트림은 다 따라간 것으로 둔다 — 놓으면 그 자세로 조종간 빠르기대로 간다
    simTrimAct[k] = simTrim[k]; _simTrimSlewing[k] = false;
    return simTrimHeld[k];
  }
  simTrimHeld[k] = null;
  return simTrimAct[k];
}

// ── IAS 상위모드 ──
// 걸면 기수 자세를 '선택 속도(selSpd)를 내는 자세' 로 잡는다 — 자세 하나가 곧 속도이므로
// (PITCH_SPD) 그 자세로 두면 속도가 그 값에 선다. 오르내리는 동안 어긋나는 몫까지 메운다.
// 조종간을 밀고 당기면 그만큼 기수가 벗어나고(조작대로 속도도 바뀐다), 놓으면 IAS 자세로
// 천천히(SIM_IAS_RATE) 돌아와 속도도 선택 속도로 돌아간다.
//   켜기·끄기: FCP 의 IAS 라벨(켜면 지금 속도가 기준) · IAS ▲▼ 는 기준을 1kt 씩 옮기며 켠다
//   전후 트림: 기준 1kt 씩 · FORCE TRIM: 지금 속도를 새 기준으로
// 끄면 그 자세를 트림으로 잡아 두어 자세가 튀지 않는다.
const SIM_IAS_RATE = 5;        // 조종간을 놓았을 때 IAS 자세로 돌아오는 빠르기(°/s)
// Bell 206 은 VNE 130 KIAS(25-b206panel.js B206_LIM.vne) 를 넘겨 고르지 못한다
function simIasMax() { return (typeof acIs === 'function' && acIs('cn235')) ? 240 : (typeof acIs === 'function' && acIs('as565')) ? TUNE.as565Perf.vne + 5 : (typeof acIs === 'function' && acIs('ka32')) ? TUNE.ka32Perf.vne + 5 : (typeof acIs === 'function' && acIs('s92')) ? TUNE.s92Perf.vne + 5 : (typeof acIs === 'function' && acIs('b206')) ? B206P.vne : SIM_SPD_MAX; }   // R22 100
function simIasClamp(v) { return Math.max(0, Math.min(simIasMax(), Math.round(v))); }
function simIasEngage() {
  if (!simModeOn) return;
  // GSPD 도 기수 자세를 쓰는 모드다 — IAS 를 걸면 내려놓는다(풀면서 지금 속도를 이어 받는다)
  if (gspdOn) { try { toggleGspd(); } catch (e) { _swallow(e); } }
  simIasOn = true;
  selSpd = simIasClamp(S.spd);
}
function simIasRelease() {
  simIasOn = false;
  // 지금 자세를 트림으로 잡아 둔다(조종간이 가운데가 아니면 그 몫은 뺀다)
  const p = -S.pit - simModeAxes().pitch * SIM_PITCH_MAX;
  simTrim.pitch = Math.max(-SIM_TRIM_MAX_PITCH, Math.min(SIM_TRIM_MAX_PITCH, p));
}
function simIasToggle() { afcsCmd(); if (simIasOn) simIasRelease(); else simIasEngage(); }
// 기준 속도를 d(kt)만큼 옮긴다 — 꺼져 있으면 지금 속도에서 켜고 옮긴다
function simIasStep(d) {
  if (!simModeOn) return;
  if (!simIasOn) simIasEngage();
  selSpd = simIasClamp(selSpd + d);
}
// 선택 속도에 서는 자세 — 아래 simFly 의 '피치 → 속도' 식을 거꾸로 푼다
// (오르내리는 동안에도 같은 자세 — 상승·강하로 어긋나지 않는다).
function simIasPitch() {
  return pitchFromSpd(Math.max(0, Math.min(SIM_SPD_MAX, selSpd)));
}
// 지금 속도를 지키는 트림으로 맞춘다 — GSPD 를 풀었을 때 자세가 튀지 않게
// (조종간을 가운데 두면 그 속도로 계속 난다).
// FORCE TRIM 을 놓을 때 — 누르고 있는 동안 조종간으로 옮겨 놓은 지금 자세(피치·롤)를 새 트림으로 잡는다.
// 놓는 순간 조종간이 아직 밀려 있으면 그 축은 종전 트림을 붙잡아 두었다가(against trim 과 같다)
// 조종간이 가운데로 돌아오면 새 트림 — 곧 놓을 때의 자세 — 만 남는다.
function simFtrRelease() {
  if (!simModeOn || gspdOn || simAfcsPitch()) return;
  const a = simModeAxes();
  // 새 트림 = 놓는 순간의 자세 전체(조종간이 밀려 있는 동안은 종전 트림을 붙잡아 두므로 자세가 튀지 않는다)
  // 블로우 백으로 들린 몫(simBb)은 트림에 넣지 않는다 — 넣으면 놓은 뒤 블로우 백이 그 위에 또 얹혀 2.5° 더 든다
  const out = { roll: S.bnk - (simTf || 0), pitch: -(S.pit - rcPitchOff(rcAxes(a)) - (simBb || 0)) };
  for (const k of ['roll', 'pitch']) {
    const max = k === 'roll' ? SIM_TRIM_MAX_ROLL : SIM_TRIM_MAX_PITCH;
    const stick = k === 'roll' ? a.roll : a.pitch;
    if (k === 'roll' && simAfcsLat()) continue;
    const old = simTrimAct[k];
    simTrim[k] = Math.max(-max, Math.min(max, Math.round(out[k] * 10) / 10));
    simTrimAct[k] = simTrim[k]; _simTrimSlewing[k] = false;
    simTrimHeld[k] = Math.abs(stick) > SIM_TRIM_HOLD_DEAD ? old : null;
  }
}
function simTrimHoldSpeed() {
  const p = -pitchFromSpd(S.spd);
  simTrim = { roll: 0, pitch: Math.max(-SIM_TRIM_MAX_PITCH, Math.min(SIM_TRIM_MAX_PITCH, p)) };
  simTrimHeld = { roll: null, pitch: null };
}

// ── GSPD 중의 조종간(fly-through) ──
// GSPD 가 걸려 있으면 자세와 속도는 GSPD 가 맡는다. 조종간을 중립(데드존) 밖으로
// 밀고 있는 축만 조종사가 몬다 — 미는 쪽으로 지상속도가 붙고, 놓으면 GSPD 가
// 기준속도로 되돌린다. 새 속도를 지키려면 FORCE TRIM 을 누른다(그 순간의
// 지상속도가 새 기준이 된다 — forceTrim). 4방향 트림은 기준속도를 옮긴다.
const GSPD_FLY_ACC = 10.5;          // 조종간을 끝까지 밀었을 때의 가감속(kt/s) — 종전 3.5 의 세 배
let _simOnGnd = false;              // 마지막 적분 구간에 땅에 붙어 있었는가
// ── 접지 알림 ──
// 땅(갑판)에 닿는 순간의 강하율로 접지를 가른다 — 오토로테이션 플레어를 익히는 잣대.
// 360fpm(6ft/s) 까지 부드러운 접지 · 600fpm(10ft/s) 까지 단단한 접지 · 그 넘으면 충격 착륙.
const TD_SOFT = 360, TD_HARD = 600;
const TD_QUIET = 100;               // 이보다 살며시 내려앉으면(호버에서 내려놓기) 알리지 않는다
let simLastTouchdown = null;        // 마지막 접지 { vs(fpm, 양수), spd(kt), grade }
// ── 오토로테이션 착지 평가 — 동력 없이(엔진 고장 · IDLE · 고장 훈련) 내려앉으면 ──
// 플레어 시작 높이(전파고도 300ft 아래에서 기수를 5° 넘게 든 첫 순간) · 접지 강하율 · 접지 속도 · 접지 NR 로 판정한다.
//   좋음 — 300fpm 이하 · 15kt 이하 · NR 90% 이상 / 거침 — 600fpm · 25kt 이하 / 그 밖은 손상
const simAuto = { flareAgl: null, nrMin: 100, last: null };
function simAutoTrack(onGnd) {
  if (simEng !== 0 || onGnd) { if (simEng !== 0) { simAuto.flareAgl = null; simAuto.nrMin = 100; } return; }
  let agl = 1000; try { agl = radarAltFt(); } catch (e) { _swallow(e); }
  if (agl < 300) { simAuto.nrMin = Math.min(simAuto.nrMin, simNr); if (simAuto.flareAgl == null && S.pit > 5) simAuto.flareAgl = agl; }
}
function simAutoTouchdown(vs, spd) {
  const v = Math.max(0, -vs), g = Math.max(0, spd), nr = simNr;
  const A = TUNE.autoTd, grade = v <= A.goodFpm && g <= A.goodKt && nr >= A.goodNr ? '좋음' : v <= A.roughFpm && g <= A.roughKt ? '거침' : '손상';
  simAuto.last = { vs: v, spd: g, nr, flare: simAuto.flareAgl, nrMin: simAuto.nrMin, grade };
  const txt = `오토로테이션 착지 — ${grade} · 강하 ${Math.round(v)}fpm · ${Math.round(g)}kt · NR ${Math.round(nr)}% · 플레어 ${simAuto.flareAgl == null ? '없음' : Math.round(simAuto.flareAgl) + 'ft'}`;
  try { uiToast(txt, grade === '좋음' ? '' : 'err', 6000); } catch (e) { _swallow(e); }
  try { if (typeof fdrNote === 'function') fdrNote(txt, grade === '좋음' ? '' : grade === '거침' ? 'warn' : 'err'); } catch (e) { _swallow(e); }
  simAuto.flareAgl = null; simAuto.nrMin = 100;
}
function simTouchdown(vs, spd) {
  // 물 위(갑판 아님 · 땅 높이 0)에 내려앉으면 — 착수 평가(흰수리 비상 플로트)
  try { if (simDitchCheck(vs, spd)) return; } catch (e) { _swallow(e); }
  if (simEng === 0) { simAutoTouchdown(vs, spd); simLastTouchdown = { vs: Math.max(0, -vs), spd, grade: simAuto.last.grade }; return; }
  const v = Math.max(0, -vs);
  const grade = v <= TD_SOFT ? '부드러운 접지' : v <= TD_HARD ? '단단한 접지' : '충격 착륙';
  simLastTouchdown = { vs: v, spd, grade };
  if (v < TD_QUIET) return;
  try {
    uiToast(`접지 ${Math.round(v)}fpm · ${Math.round(Math.max(0, spd))}kt — ${grade}`,
            v > TD_HARD ? 'err' : v > TD_SOFT ? 'warn' : '', 4000);
  } catch (e) { _swallow(e); }
}
// 조종간 몫 — { lat: 좌우, fwd: 전후 } (-1…1, 중립이면 0). GSPD 가 아니면 null.
function simGspdStick() {
  if (!simModeOn || !gspdOn) return null;
  if (_simOnGnd) return { lat: 0, fwd: 0 };   // 땅 위에서는 미끄러지지 않는다
  const a = simModeAxes();
  return { lat: a.roll, fwd: a.pitch };
}
// 한 축을 조종간 몫만큼 가감속한다(SIM 모드가 낼 수 있는 속도 안에서)
function simGspdFly(v, k, dt, lo, hi) {
  return Math.max(lo, Math.min(hi, v + k * GSPD_FLY_ACC * simHand('acc') * dt));   // S-92 · KA-32 — 무거워 더디다
}
// GSPD 가 지상속도를 옮긴 뒤에 부른다(07-sim.js). 자세는 그 속도를 지키는
// 자세(SIM 자세-속도 식)에 가감속에 드는 기울기(atan a/g)를 얹은 것이다 —
// 앞으로 붙으면 기수가 숙고, 옆으로 붙으면 그쪽으로 기운다. 가감속은
// 운동에너지 ↔ 고도 교환(simKeVs)에도 그대로 쓰인다.
function simGspdAfter(dt, f0, l0, fly) {
  if (!simModeOn || !(dt > 0)) return;
  if (_simOnGnd) {
    // 땅 위에서는 스키드가 잡는다 — 금방 선다
    const k = Math.max(0, 1 - 1.2 * dt);
    gspdActFwd *= k; gspdActLat *= k;
  }
  // 자세를 기울이는 것은 조종사가 조종간으로 미는 몫(fly-through)뿐이다. 4방향 트림으로
  // 기준속도를 1kt 씩 옮길 때 GSPD 가 따라가는 가감속까지 자세에 실으면, 딸깍할
  // 때마다 PFD 와 3D 시점이 그 축으로 흔들린다(AFCS 가 알아서 하는 몫이다).
  const accF = (fly && fly.fwd) ? (gspdActFwd - f0) / dt : 0;
  const accL = (fly && fly.lat) ? (gspdActLat - l0) / dt : 0;
  // 속도가 바뀐 만큼 운동에너지 몫의 상승률도 바로 고친다. simFly 는 이 구간의
  // 속도가 바뀌기 전에 상승률을 써 두었으므로, 여기서 맞추지 않으면 다음 구간에
  // 그 차이가 출력 몫으로 섞여 1~2초 뒤 사라져 버린다.
  const ke0 = simKeVs(_simOnGnd);
  const spd = Math.hypot(gspdActFwd, gspdActLat);
  simAcc = (spd - Math.hypot(f0, l0)) / dt;
  S.spd = spd;                       // 07-sim.js 도 곧 같은 값을 넣는다
  S.vs = Math.max(-SIM_VS_DN_MAX, S.vs + simKeVs(_simOnGnd) - ke0);
  const tilt = a => Math.atan(a * 0.514444 / 9.80665) / D2R;   // kt/s → °
  const pTgt = Math.max(-SIM_PITCH_MAX, Math.min(SIM_PITCH_MAX, pitchFromSpd(gspdActFwd) - tilt(accF)));
  const bTgt = Math.max(-SIM_BANK_MAX, Math.min(SIM_BANK_MAX, tilt(accL)));
  const dP = pTgt - S.pit, dB = bTgt - S.bnk;
  S.pit += Math.sign(dP) * Math.min(Math.abs(dP), SIM_PITCH_RATE * simHand('pitch') * dt);
  S.bnk += Math.sign(dB) * Math.min(Math.abs(dB), SIM_ROLL_RATE * simHand('roll') * dt);
  bankTarget = S.bnk;
  simLat = gspdActLat;               // 풀었을 때 옆걸음을 그대로 이어 받는다
}
