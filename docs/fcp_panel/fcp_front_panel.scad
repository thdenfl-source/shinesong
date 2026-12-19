// ================================================================
//  FCP 정면 패널 — 16자리 모두 로터리 엔코더(EC11) 자리
//  (예전의 사각 버튼 6개 자리도 엔코더 구멍 — 부품 · 구멍 · 노브 · 배선이 한 가지로 같아진다)
//
//  버튼 자리(ALT · FLY/PAUSE · NAVD CPL · G/A · T-DOWN · T.D.HOV)의 엔코더는 '누름'만 쓴다:
//    SW① → 메가 A0~A5,  C 와 SW② → GND 체인,  A · B 다리는 비워 둔다  → 아두이노 코드는 그대로.
//
//  배치는 시뮬레이터 FCP(흰수리 조종석 FCP · js/36c-kuhpanel.js KP_FCP)와 같다. 1 단위 = 1 mm.
//  앞면: 이름 음각 · 뒷면: 이름 + 핀 번호 음각(뒤에서 읽히게 — 배선할 때 좌우가 헷갈리지 않는다)
//
//  OpenSCAD 로 열어 F6 → File ▸ Export ▸ STL.  숫자만 바꾸면 크기 · 구멍이 따라 바뀐다.
// ================================================================

/* [패널] */
W        = 256;   // 가로(mm)
H        = 72;    // 세로(mm)
T        = 2.5;   // 두께(mm) — EC11 나사(M7) 길이가 보통 5mm: 두께 + 와셔 + 너트가 들어가야 한다(3mm 이하 권장)
R_CORNER = 4;     // 모서리 둥글기

/* [엔코더 구멍] */
HOLE_D     = 7.4;   // EC11 부싱 M7 → 7.4mm(3D 프린트 여유 0.4). 빡빡하면 7.6, 헐거우면 7.2
TAB_HOLE   = false; // 부싱 옆 회전 방지 돌기 구멍 — 돌기를 떼어 낼 거면 false
TAB_OFFSET = 7.0;   // 돌기 중심까지 거리(mm) — 실제 엔코더를 캘리퍼로 재어 넣는다
TAB_W      = 1.6;   // 돌기 구멍 폭
TAB_L      = 2.6;   // 돌기 구멍 길이
TAB_ANGLE  = 90;    // 돌기 방향(90 = 위쪽)

/* [고정 나사] */
SCREW_D   = 3.4;    // M3
SCREW_IN  = 5;      // 모서리에서 나사 중심까지

/* [글자] */
FONT      = "Liberation Sans:style=Bold";
TXT_FRONT = 3.6;    // 앞면 이름 크기
TXT_BACK  = 2.8;    // 뒷면 이름 · 핀 크기
ENGRAVE   = 0.6;    // 음각 깊이
LABEL_DY  = 13.5;   // 구멍 중심 → 앞면 이름(위쪽)
BACK_DY   = 9.5;    // 구멍 중심 → 뒷면 글자(아래쪽)
DIVIDER_X = 189;    // 왼쪽 묶음 · 오른쪽 묶음 사이 줄(0 이면 없음)

$fn = 64;

// [이름, x, y(위에서), 핀 글자]  — 위 줄 y=25 · 아래 줄 y=55
COL = [18, 48, 78, 108, 138, 168];
KNOBS = [
  ["IAS",       COL[0], 25, "22 23 / 42"],
  ["HDG",       COL[1], 25, "24 25 / 43"],
  ["VS",        COL[2], 25, "26 27 / 44"],
  ["ALT.A",     COL[3], 25, "28 29 / 45"],
  ["ALT",       COL[4], 25, "SW A0"],
  ["CR.HT",     COL[5], 25, "30 31 / 46"],
  ["FLY/PAUSE", COL[0], 55, "SW A1"],
  ["NAVD CPL",  COL[1], 55, "SW A2"],
  ["G/A",       COL[2], 55, "SW A3"],
  ["T-DOWN",    COL[3], 55, "SW A4"],
  ["T.D.HOV",   COL[4], 55, "SW A5"],
  ["H.HT",      COL[5], 55, "32 33 / 47"],
  ["BARO",      210,    25, "34 35 / 48"],
  ["UPLIM",     238,    25, "36 37 / 49"],
  ["CRS",       210,    55, "38 39 / 50"],
  ["DH",        238,    55, "40 41 / 51"],
];

// 위에서 잰 y → OpenSCAD y(아래에서)
function Y(y) = H - y;

module plate() {
  hull() for (x = [R_CORNER, W - R_CORNER], y = [R_CORNER, H - R_CORNER])
    translate([x, y, 0]) cylinder(r = R_CORNER, h = T);
}
module hole(x, y) {
  translate([x, Y(y), -1]) cylinder(d = HOLE_D, h = T + 2);
  if (TAB_HOLE)
    translate([x, Y(y), -1]) rotate([0, 0, TAB_ANGLE]) translate([TAB_OFFSET, 0, 0])
      linear_extrude(T + 2) square([TAB_L, TAB_W], center = true);
}
module front_text(s, x, y) {   // 앞면(z = T) — 위에서 보면 바로 읽힌다
  translate([x, Y(y) + LABEL_DY, T - ENGRAVE]) linear_extrude(ENGRAVE + 1)
    text(s, size = TXT_FRONT, font = FONT, halign = "center", valign = "center");
}
module back_text(s, x, y, size) {   // 뒷면(z = 0) — 뒤에서 보면 바로 읽힌다(좌우 뒤집어 새김)
  translate([x, Y(y), -1]) linear_extrude(ENGRAVE + 1)
    mirror([1, 0, 0]) text(s, size = size, font = FONT, halign = "center", valign = "center");
}

difference() {
  plate();
  for (k = KNOBS) {
    hole(k[1], k[2]);
    front_text(k[0], k[1], k[2]);
    back_text(k[0], k[1], k[2] + BACK_DY - 1.8, TXT_BACK);
    back_text(k[3], k[1], k[2] + BACK_DY + 1.8, TXT_BACK);
  }
  for (x = [SCREW_IN, W - SCREW_IN], y = [SCREW_IN, H - SCREW_IN])
    translate([x, y, -1]) cylinder(d = SCREW_D, h = T + 2);
  if (DIVIDER_X > 0)
    translate([DIVIDER_X - 0.4, 8, T - ENGRAVE]) cube([0.8, H - 16, ENGRAVE + 1]);
}
