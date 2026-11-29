// ─────────────────────────────────────────────────────────────
// 15-heli3d.js — 흰수리(해양경찰 헬기) 3D 모형 · SIM 외부 시점
//
// 3D 지도에 실제 크기로 그린다 — 전장 20m(주로터 앞 끝에서 꼬리로터 뒤 끝까지).
// 입면도·평면도·측면도의 비율을 따랐다(주로터 지름 14.1m · 꼬리로터 3m · 동체 18.8m).
// 도색: 흰 동체 · 위쪽 붉은 엔진 덮개 · 뒤로 노랑 → 파랑 띠(비스듬히) · 붉은 꼬리날개.
//
// 좌표(m): X 앞 + · Y 오른쪽 + · Z 위 +.
// 원점 = 전장의 한가운데 · 바퀴 바닥(지면). 함정 착함 판정(14-simmode.js 의
// SIM_AC_LEN 20m — 원점에서 앞뒤 10m)과 같은 원점이다.
//
// 그리기는 maplibre 의 사용자 레이어(WebGL)다. 지도 엔진이 그 프레임의 카메라
// 행렬(mainMatrix)을 넘겨 주면 그 위에 '자리 · 높이 · 기수 · 자세' 를 얹어 그린다.
// 동체 도색(띠·창)은 조각마다 모형 좌표로 셈해 경계가 번지지 않게 한다.
//
// 보이는 때:
//   · SIM 이 아닐 때 3D 지도 — 초록 삼각형 대신 이 모형(멀어서 너무 작으면 삼각형도 같이)
//   · SIM 외부 시점(EXT) — 뒤에서 따라가며 내 헬기를 본다. 1인칭에서는 그리지 않는다.
// ─────────────────────────────────────────────────────────────

// 기종(00-aircraft.js) — Bell 206B-3 은 따로 그린다: 전장 11.8m · 주로터 지름 10.16m(2날개) · 꼬리로터 1.65m(2날개 · 왼쪽) · 스키드
const H3_B206 = typeof acIs === 'function' && acIs('b206');
// 기종별 치수 — 내 기체와 교통(다른 흰수리 · Bell — 33-train4.js traffic)이 함께 쓴다
const H3_SPECS = {
  kuh:  { len: 20,   rotor: { x: 2.95, z: 5.45, r: 7.05, blades: 4 }, tail: { x: -8.55, y: 0.42, z: 4.35, r: 1.45, blades: 4 }, rps: 4.4 },   // 꼬리로터 오른쪽 · 265rpm
  b206: { len: 11.8, rotor: { x: 0.6, z: 2.86, r: 5.08, blades: 2 },  tail: { x: -5.22, y: -0.30, z: 1.78, r: 0.83, blades: 2 }, rps: 6.5 },  // 꼬리로터 왼쪽 · 394rpm
  // R22 — 전장 8.76m(28ft 9in) · 주로터 지름 7.67m(25ft 2in · 2날개 · 시위 18cm) · 꼬리로터 1.07m(3ft 6in · 왼쪽) · 높이 2.7m · 스키드 폭 1.93m · 530rpm
  r22:  { len: 8.76, rotor: { x: 0.54, z: 2.66, r: 3.84, blades: 2, hub: 0.22, chord: 0.09 }, tail: { x: -3.85, y: -0.24, z: 1.52, r: 0.53, blades: 2, hub: 0.09, chord: 0.05 }, rps: 8.8 },
  // CN-235-220(고정익 · 쌍발 터보프롭) — 길이 21.4m · 날개폭 25.81m · 높이 8.18m · 프로펠러 4날개 지름 3.35m(1,020rpm)
  //   rotor · tail 은 쓰지 않는다(프로펠러 props 로 그린다) — 치수를 읽는 곳이 있어 자리만 둔다
  cn235: { len: 21.4, fixed: true, rotor: { x: 4.75, z: 3.5, r: 1.675, blades: 4 }, tail: { x: -10.7, y: 0, z: 3.7, r: 0.01, blades: 2 }, rps: 17,
           props: [{ x: 4.75, y: -3.9, z: 3.5 }, { x: 4.75, y: 3.9, z: 3.5 }], pr: 1.675, pblades: 4 },
};
const H3_R22 = typeof acR22 === 'function' && acR22();
const H3_CN = typeof acIs === 'function' && acIs('cn235');
const H3_OWN = H3_CN ? 'cn235' : H3_R22 ? 'r22' : H3_B206 ? 'b206' : 'kuh';
const HELI3D_LEN = H3_SPECS[H3_OWN].len;      // 전장(m)
const HELI3D_ROTOR = H3_SPECS[H3_OWN].rotor;  // 주로터
const HELI3D_TAIL  = H3_SPECS[H3_OWN].tail;   // 꼬리로터(흰수리 오른쪽 · Bell 왼쪽)
const HELI3D_RPS   = H3_SPECS[H3_OWN].rps;    // 주로터 회전(초당)
const HELI3D_TAIL_RPS = 3.1;                 // 꼬리로터 — 눈에 도는 것이 보이게 늦춰 그린다
const HELI3D_MARKER_PX = 14;                 // 모형이 이보다 작게 보이면 삼각형 표식도 띄운다

// 도색
const H3C = {
  white:  [0.955, 0.958, 0.962],
  red:    [0.850, 0.150, 0.170],
  yellow: [0.950, 0.760, 0.110],
  blue:   [0.140, 0.250, 0.580],
  dark:   [0.230, 0.245, 0.270],
  black:  [0.105, 0.112, 0.125],
  gray:   [0.560, 0.575, 0.600],
  blade:  [0.290, 0.305, 0.330],
  glass:  [0.160, 0.215, 0.270],
};

// ── 모형 만들기 ──
// 꼭짓점 하나 = 자리(3) · 법선(3) · 색(3) · 재질(1: 0 = 그 색 · 1 = 동체 도색)
function _h3New() { return []; }
function _h3Put(m, p, n, c, mat) { m.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], mat); }
const _h3Sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const _h3Add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const _h3Mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const _h3Dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const _h3Cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function _h3Norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

// 격자(줄 i × 둘레 j, 둘레는 닫힘)로 매끈한 면을 만든다. 법선은 둘레 면들의 평균이고,
// 줄마다 준 가운데(ctr[i])에서 바깥을 보게 맞춘다. caps 면 양 끝을 막는다.
function _h3Grid(m, P, ctr, col, mat, caps) {
  const I = P.length, J = P[0].length;
  const N = P.map(row => row.map(() => [0, 0, 0]));
  for (let i = 0; i < I - 1; i++) {
    for (let j = 0; j < J; j++) {
      const j2 = (j + 1) % J;
      const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j2], d = P[i][j2];
      const n = _h3Cross(_h3Sub(c, a), _h3Sub(d, b));
      [[i, j], [i + 1, j], [i + 1, j2], [i, j2]].forEach(([u, v]) => { N[u][v] = _h3Add(N[u][v], n); });
    }
  }
  for (let i = 0; i < I; i++) {
    for (let j = 0; j < J; j++) {
      let n = N[i][j];
      if (Math.hypot(n[0], n[1], n[2]) < 1e-9) n = _h3Sub(P[i][j], ctr[i]);
      n = _h3Norm(n);
      if (_h3Dot(n, _h3Sub(P[i][j], ctr[i])) < 0) n = _h3Mul(n, -1);
      N[i][j] = n;
    }
  }
  for (let i = 0; i < I - 1; i++) {
    for (let j = 0; j < J; j++) {
      const j2 = (j + 1) % J;
      _h3Put(m, P[i][j], N[i][j], col, mat); _h3Put(m, P[i + 1][j], N[i + 1][j], col, mat); _h3Put(m, P[i + 1][j2], N[i + 1][j2], col, mat);
      _h3Put(m, P[i][j], N[i][j], col, mat); _h3Put(m, P[i + 1][j2], N[i + 1][j2], col, mat); _h3Put(m, P[i][j2], N[i][j2], col, mat);
    }
  }
  if (caps) {
    [[0, -1], [I - 1, 1]].forEach(([i, s]) => {
      const c = ctr[i];
      const ax = _h3Norm(_h3Sub(ctr[i === 0 ? 0 : I - 1], ctr[i === 0 ? 1 : I - 2]));
      for (let j = 0; j < J; j++) {
        _h3Put(m, c, ax, col, mat); _h3Put(m, P[i][j], ax, col, mat); _h3Put(m, P[i][(j + 1) % J], ax, col, mat);
      }
      void s;
    });
  }
}

// 단면을 이어 붙인 몸통(X 축을 따라). 단면 = 둥근 사각형(초타원)
//   st: [x, 반폭 w, 아래 zb, 위 zt, 모서리 지수 n(2 = 타원 · 클수록 각진다), 가운데 y(기본 0)]
const H3_SEG = 32;
function _h3Loft(m, st, col, mat, caps) {
  const P = [], C = [];
  st.forEach(([x, w, zb, zt, n, yc = 0]) => {
    const zc = (zt + zb) / 2, h = (zt - zb) / 2, e = 2 / n, row = [];
    for (let j = 0; j < H3_SEG; j++) {
      const t = j / H3_SEG * 2 * Math.PI, cy = Math.cos(t), sz = Math.sin(t);
      row.push([x, yc + w * Math.sign(cy) * Math.pow(Math.abs(cy), e), zc + h * Math.sign(sz) * Math.pow(Math.abs(sz), e)]);
    }
    P.push(row); C.push([x, yc, zc]);
  });
  _h3Grid(m, P, C, col, mat, caps);
}
// 앞뒤가 둥근 통(연료탱크·스폰슨·엔진 나셀) — 길이 x0..x1, 가운데 (y, z), 반폭·반높이
function _h3Pod(m, x0, x1, y, z, w, h, col, k = 3, n = 2.2) {
  const st = [], K = 14;
  for (let i = 0; i <= K; i++) {
    const u = -1 + 2 * i / K;                       // −1(뒤) … 1(앞)
    const s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), k)), 1 / k);
    const x = (x0 + x1) / 2 + u * (x1 - x0) / 2;
    st.push([x, Math.max(0.01, w * s), z - Math.max(0.01, h * s), z + Math.max(0.01, h * s), n, y]);
  }
  _h3Loft(m, st, col, 0, false);
}
// 축을 도는 회전체 — prof: [[반지름, 축 위 거리] …], 축 a(단위), 가운데 c
function _h3Lathe(m, c, a, prof, col, segs = 20) {
  a = _h3Norm(a);
  const ref = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const u = _h3Norm(_h3Cross(a, ref)), v = _h3Cross(a, u);
  const P = [], C = [];
  prof.forEach(([r, s]) => {
    const row = [], cc = _h3Add(c, _h3Mul(a, s));
    for (let j = 0; j < segs; j++) {
      const t = j / segs * 2 * Math.PI;
      row.push(_h3Add(cc, _h3Add(_h3Mul(u, r * Math.cos(t)), _h3Mul(v, r * Math.sin(t)))));
    }
    P.push(row); C.push(cc);
  });
  _h3Grid(m, P, C, col, 0, false);
}
// 두 점 사이의 둥근 막대(다리·버팀대)
function _h3Rod(m, p0, p1, r, col) {
  const d = _h3Sub(p1, p0), L = Math.hypot(d[0], d[1], d[2]);
  _h3Lathe(m, p0, d, [[0, 0], [r, 0], [r, L], [0, L]], col, 10);
}
// 볼록 다각형(평면 좌표 [s, t])을 두께 th 로 세운 판 — 평면 = o + s·U + t·V, 두께 방향 W
function _h3Plate(m, poly, o, U, V, W, th, col) {
  const pt = ([s, t], k) => _h3Add(_h3Add(o, _h3Add(_h3Mul(U, s), _h3Mul(V, t))), _h3Mul(W, k * th / 2));
  const n = poly.length;
  [1, -1].forEach(k => {
    const nn = _h3Mul(_h3Norm(W), k);
    for (let i = 1; i < n - 1; i++) {
      _h3Put(m, pt(poly[0], k), nn, col, 0); _h3Put(m, pt(poly[i], k), nn, col, 0); _h3Put(m, pt(poly[i + 1], k), nn, col, 0);
    }
  });
  let cx = 0, cy = 0; poly.forEach(([s, t]) => { cx += s / n; cy += t / n; });
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const e = _h3Sub(pt(b, 0), pt(a, 0));
    let nn = _h3Norm(_h3Cross(e, W));
    const mid = _h3Mul(_h3Add(pt(a, 0), pt(b, 0)), 0.5);
    if (_h3Dot(nn, _h3Sub(mid, pt([cx, cy], 0))) < 0) nn = _h3Mul(nn, -1);
    const a1 = pt(a, 1), a0 = pt(a, -1), b1 = pt(b, 1), b0 = pt(b, -1);
    _h3Put(m, a0, nn, col, 0); _h3Put(m, b0, nn, col, 0); _h3Put(m, b1, nn, col, 0);
    _h3Put(m, a0, nn, col, 0); _h3Put(m, b1, nn, col, 0); _h3Put(m, a1, nn, col, 0);
  }
}
const H3X = [1, 0, 0], H3Y = [0, 1, 0], H3Z = [0, 0, 1];

// 동체 — 측면도에서 잰 단면(전장 20m 기준)
const H3_FUSE = [
  //  X      반폭   아래    위    지수
  [ 9.52, 0.02, 1.58, 1.62, 2.0],      // 레이돔 끝
  [ 9.40, 0.30, 1.30, 1.90, 2.0],
  [ 9.15, 0.44, 1.16, 2.04, 2.0],
  [ 8.85, 0.56, 1.09, 2.13, 2.2],      // 레이돔 뿌리
  [ 8.40, 0.78, 1.00, 2.36, 2.4],
  [ 7.80, 1.00, 0.92, 2.66, 2.6],      // 앞유리 아래
  [ 7.20, 1.15, 0.89, 3.05, 2.8],
  [ 6.70, 1.25, 0.88, 3.35, 3.0],
  [ 6.20, 1.30, 0.88, 3.45, 3.0],
  [ 5.50, 1.32, 0.88, 3.50, 3.2],      // 객실
  [-0.40, 1.32, 0.88, 3.50, 3.2],
  [-1.20, 1.22, 1.05, 3.50, 3.0],
  [-2.00, 1.00, 1.35, 3.48, 2.6],
  [-2.80, 0.80, 1.63, 3.45, 2.4],      // 꼬리 붐
  [-4.00, 0.60, 1.90, 3.42, 2.2],
  [-5.50, 0.45, 2.15, 3.40, 2.2],
  [-7.00, 0.33, 2.40, 3.38, 2.2],
  [-8.40, 0.26, 2.60, 3.40, 2.2],
  [-9.10, 0.18, 2.75, 3.38, 2.2],
  [-9.25, 0.02, 2.95, 3.15, 2.0],      // 꼬리 끝
];
// 엔진 덮개(위쪽 붉은 부분) — 객실 지붕 위
const H3_COWL = [
  [ 6.60, 0.55, 3.30, 3.46, 3.0],
  [ 6.10, 0.78, 3.30, 3.85, 3.0],
  [ 5.40, 0.92, 3.30, 4.45, 3.2],
  [ 4.80, 0.95, 3.30, 4.85, 3.4],
  [ 4.00, 0.92, 3.30, 4.97, 3.4],
  [ 1.50, 0.85, 3.30, 4.97, 3.4],
  [ 0.20, 0.80, 3.30, 4.80, 3.2],
  [-0.80, 0.70, 3.30, 4.30, 3.0],
  [-1.60, 0.55, 3.30, 3.80, 2.8],
  [-2.30, 0.35, 3.30, 3.45, 2.5],
  [-2.60, 0.10, 3.30, 3.36, 2.0],
];

// ── Bell 206B-3 — 흰 동체 · 파란 띠 · 앞 거품 유리 · 스키드 · 꼬리 붐 · 위아래 꼬리날개 · 수평 안정판 ──
//   원점 = 전장(11.8m)의 가운데 · 스키드 바닥. 기수 +3.95m · 마스트 +0.6m · 꼬리 끝 −5.7m
const H3B_FUSE = [
  //  X      반폭   아래    위    지수
  [ 3.95, 0.02, 1.02, 1.12, 2.0],      // 기수 끝
  [ 3.85, 0.34, 0.74, 1.52, 2.0],
  [ 3.60, 0.54, 0.62, 1.78, 2.2],
  [ 3.20, 0.65, 0.56, 1.92, 2.4],
  [ 2.60, 0.70, 0.55, 1.98, 2.6],
  [ 1.00, 0.70, 0.55, 1.98, 2.8],      // 객실
  [ 0.00, 0.68, 0.58, 1.95, 2.8],
  [-0.80, 0.56, 0.74, 1.92, 2.6],
  [-1.40, 0.32, 1.30, 1.88, 2.2],      // 꼬리 붐
  [-3.00, 0.21, 1.44, 1.82, 2.0],
  [-4.80, 0.15, 1.52, 1.77, 2.0],
  [-5.60, 0.11, 1.55, 1.73, 2.0],
  [-5.70, 0.02, 1.62, 1.66, 2.0],
];
function _h3BuildBodyB206(SP = H3_SPECS.b206) {
  const m = _h3New(), R = SP.rotor, HELI3D_TAIL = SP.tail;
  _h3Loft(m, H3B_FUSE, H3C.white, 2, false);
  // 변속기 · 엔진 덮개(지붕 위)
  _h3Loft(m, [[1.65, 0.28, 1.90, 1.96, 2.4], [1.30, 0.48, 1.90, 2.20, 2.6], [0.60, 0.55, 1.90, 2.42, 2.8], [-0.40, 0.50, 1.90, 2.36, 2.8],
              [-1.20, 0.34, 1.86, 2.16, 2.6], [-1.65, 0.12, 1.86, 1.94, 2.2]], H3C.white, 0, false);
  _h3Lathe(m, [-0.95, 0, 2.30], H3Z, [[0.13, 0], [0.13, 0.22], [0, 0.22]], H3C.dark, 12);           // 배기구
  _h3Lathe(m, [R.x, 0, 2.38], H3Z, [[0.13, 0], [0.10, 0.10], [0.10, R.z - 2.38 - 0.04]], H3C.dark, 12); // 마스트
  // 스키드 — 좌우 관 · 앞쪽 들림 · 가로 관 둘
  [-1, 1].forEach(sd => {
    const y = sd * 0.95;
    _h3Rod(m, [-1.70, y, 0.06], [1.90, y, 0.06], 0.045, H3C.gray);
    _h3Rod(m, [1.90, y, 0.06], [2.25, y, 0.30], 0.045, H3C.gray);
    [1.00, -0.90].forEach(x => _h3Rod(m, [x, y, 0.06], [x, sd * 0.55, 0.62], 0.04, H3C.gray));
  });
  [1.00, -0.90].forEach(x => _h3Rod(m, [x, -0.55, 0.62], [x, 0.55, 0.62], 0.04, H3C.gray));
  // 꼬리날개 — 위(파랑) · 아래(파랑) · 수평 안정판(파랑)
  _h3Plate(m, [[-4.90, 1.74], [-5.50, 2.55], [-5.82, 2.55], [-5.62, 1.74]], [0, 0, 0], H3X, H3Z, H3Y, 0.08, H3C.blue);
  _h3Plate(m, [[-5.00, 1.56], [-5.48, 0.98], [-5.72, 0.98], [-5.58, 1.56]], [0, 0, 0], H3X, H3Z, H3Y, 0.08, H3C.blue);
  _h3Plate(m, [[-3.55, -0.98], [-3.55, 0.98], [-4.05, 0.98], [-4.05, -0.98]], [0, 0, 1.58], H3X, H3Y, H3Z, 0.06, H3C.blue);
  // 꼬리로터 기어 덮개
  _h3Pod(m, HELI3D_TAIL.x - 0.22, HELI3D_TAIL.x + 0.22, Math.sign(HELI3D_TAIL.y) * 0.10, HELI3D_TAIL.z, 0.11, 0.15, H3C.dark, 3, 2);
  // ── 세부(외부 시점에서 Bell 로 알아보게) ──
  // 앞 · 옆 유리창(짙은 유리) — 좌우 앞문 창 · 뒷문 창(동체 옆면에 얇게 붙인다)
  [-1, 1].forEach(sd => {
    const y = sd * 0.71;
    _h3Plate(m, [[3.05, 1.18], [3.40, 1.62], [2.60, 1.86], [2.10, 1.86], [2.10, 1.18]], [0, y, 0], H3X, H3Z, [0, sd, 0], 0.02, H3C.glass);   // 앞문 창
    _h3Plate(m, [[1.70, 1.25], [1.70, 1.82], [0.75, 1.82], [0.75, 1.25]], [0, y, 0], H3X, H3Z, [0, sd, 0], 0.02, H3C.glass);              // 뒷문 창
    // 문 틀 · 손잡이(짙은 선)
    _h3Plate(m, [[2.02, 0.68], [2.07, 0.68], [2.07, 1.90], [2.02, 1.90]], [0, sd * 0.712, 0], H3X, H3Z, [0, sd, 0], 0.015, H3C.dark);
    _h3Plate(m, [[0.68, 0.70], [0.73, 0.70], [0.73, 1.88], [0.68, 1.88]], [0, sd * 0.712, 0], H3X, H3Z, [0, sd, 0], 0.015, H3C.dark);
    _h3Plate(m, [[1.78, 1.10], [1.92, 1.10], [1.92, 1.14], [1.78, 1.14]], [0, sd * 0.715, 0], H3X, H3Z, [0, sd, 0], 0.02, H3C.black);
    // 스키드 발판(앞 가로관 위 · 스키드 폭 안)
    _h3Plate(m, [[1.20, sd * 0.62], [0.80, sd * 0.62], [0.80, sd * 0.90], [1.20, sd * 0.90]], [0, 0, 0.45], H3X, H3Y, H3Z, 0.03, H3C.gray);
  });
  _h3Plate(m, [[3.70, 0.32], [3.70, -0.32], [3.20, -0.50], [3.20, 0.50]], [0, 0, 1.70], H3X, H3Y, H3Z, 0.02, H3C.glass);   // 위 앞유리(천장 창)
  // 기수 피토관 · 기수 아래 착륙등
  _h3Rod(m, [3.60, 0, 1.55], [3.92, 0, 1.55], 0.02, H3C.gray);   // (기수 끝 안 — 전장 11.8m 를 넘지 않게)
  _h3Lathe(m, [3.55, 0, 0.70], H3Z, [[0, 0], [0.11, 0.01], [0.11, 0.05], [0, 0.06]], [0.98, 0.96, 0.80], 12);
  // 꼬리 스키드(수직 꼬리날개 아래) · 꼬리 끝 흰 등 · 좌우 날개 끝 위치등(왼쪽 빨강 · 오른쪽 초록)
  _h3Rod(m, [-5.10, 0, 1.00], [-5.55, 0, 0.75], 0.03, H3C.gray);
  _h3Lathe(m, [-5.74, 0, 1.64], H3X, [[0, 0], [0.05, 0], [0.05, 0.06], [0, 0.06]], [1, 1, 1], 8);
  _h3Lathe(m, [-3.80, -1.00, 1.58], H3Y, [[0, 0], [0.05, 0], [0.05, 0.05], [0, 0.05]], [0.95, 0.15, 0.15], 8);
  _h3Lathe(m, [-3.80, 1.00, 1.58], H3Y, [[0, -0.05], [0.05, -0.05], [0.05, 0], [0, 0]], [0.15, 0.90, 0.25], 8);
  // 지붕 · 배 안테나 · 빨간 충돌방지등(엔진 덮개 뒤)
  _h3Plate(m, [[-0.20, 0], [-0.55, 0], [-0.70, 0.40], [-0.40, 0.40]], [0, 0, 1.94], H3X, H3Z, H3Y, 0.02, H3C.dark);
  _h3Plate(m, [[1.50, 0], [1.15, 0], [1.05, -0.28], [1.30, -0.28]], [0, 0, 0.56], H3X, H3Z, H3Y, 0.02, H3C.dark);
  _h3Lathe(m, [-1.30, 0, 2.18], H3Z, [[0.07, 0], [0.07, 0.07], [0, 0.10]], H3C.red, 10);
  return m;
}
// ── R22 — 붉은 동체 · 짙은 거품 유리 · 드러난 엔진 · 가는 꼬리 붐 · 위아래 꼬리날개 · 스키드 ──
//   원점 = 전장(8.76m)의 가운데 · 스키드 바닥. 기수 +2.24m · 마스트 +0.54m · 꼬리로터 −3.85m(왼쪽)
//   그림(측면 · 평면 · 정면 · 아래 입면도)의 비율 — 기수가 마스트 앞 1.7m · 객실 폭 1.12m · 꼬리로터 가운데 높이 1.5m
const H3R_CABIN = [
  //  X      반폭   아래    위    지수
  [ 2.24, 0.02, 0.93, 1.03, 2.0],      // 기수 끝
  [ 2.18, 0.28, 0.70, 1.34, 2.0],
  [ 2.02, 0.44, 0.56, 1.60, 2.0],
  [ 1.75, 0.53, 0.49, 1.79, 2.2],
  [ 1.38, 0.57, 0.46, 1.90, 2.4],
  [ 0.95, 0.57, 0.46, 1.94, 2.6],      // 객실
  [ 0.62, 0.55, 0.48, 1.92, 2.6],
  [ 0.50, 0.46, 0.54, 1.86, 2.4],      // 뒷벽(좌석 뒤)
  [ 0.44, 0.02, 1.10, 1.20, 2.0],
];
// 엔진 · 변속기 덮개(지붕 뒤 · 연료탱크 둘) → 꼬리 원뿔
const H3R_COWL = [
  [ 0.80, 0.20, 1.82, 1.98, 2.2],
  [ 0.55, 0.42, 1.52, 2.12, 2.6],
  [ 0.10, 0.48, 1.46, 2.18, 2.8],
  [-0.40, 0.46, 1.42, 2.12, 2.8],
  [-0.85, 0.34, 1.34, 1.92, 2.6],
  [-1.20, 0.18, 1.28, 1.62, 2.4],
  [-1.40, 0.12, 1.30, 1.54, 2.2],
];
const H3R_BOOM = [
  [-1.38, 0.115, 1.31, 1.53, 2.0],
  [-2.40, 0.090, 1.38, 1.56, 2.0],
  [-3.40, 0.065, 1.45, 1.58, 2.0],
  [-3.70, 0.055, 1.47, 1.58, 2.0],
  [-3.78, 0.010, 1.51, 1.55, 2.0],
];
function _h3BuildBodyR22(SP = H3_SPECS.r22) {
  const m = _h3New(), R = SP.rotor, T = SP.tail;
  _h3Loft(m, H3R_CABIN, H3C.red, 3, false);
  _h3Loft(m, H3R_COWL, H3C.red, 0, false);
  _h3Loft(m, H3R_BOOM, H3C.red, 0, false);
  // 드러난 엔진(덮개 아래 · 은색) · 냉각 팬 통 · 배기관 · 아래 틀(관)
  _h3Lathe(m, [0.30, 0, 1.08], H3X, [[0, -0.02], [0.24, 0], [0.26, 0.10], [0.26, 0.38], [0.20, 0.42], [0, 0.42]].map(([r, t]) => [r, -t]), H3C.gray, 16);
  _h3Lathe(m, [-0.18, 0, 1.12], H3X, [[0, 0], [0.30, 0], [0.30, -0.22], [0, -0.22]], H3C.dark, 16);
  _h3Rod(m, [-0.20, 0.18, 0.92], [-0.95, 0.10, 1.12], 0.045, H3C.dark);
  [-1, 1].forEach(sd => {
    _h3Rod(m, [0.45, sd * 0.36, 0.62], [-0.70, sd * 0.24, 1.30], 0.025, H3C.gray);
    _h3Rod(m, [0.45, sd * 0.36, 1.60], [-0.70, sd * 0.24, 1.30], 0.025, H3C.gray);
    _h3Rod(m, [0.45, sd * 0.36, 0.62], [-0.40, sd * 0.30, 0.80], 0.025, H3C.gray);
  });
  // 마스트(덮개 위 · 꼭지 둥근 덮개) · 꼬리로터 기어
  _h3Lathe(m, [R.x, 0, 2.10], H3Z, [[0.16, 0], [0.09, 0.14], [0.065, 0.20], [0.065, R.z - 2.10 - 0.04]], H3C.dark, 12);
  _h3Pod(m, T.x - 0.12, T.x + 0.14, Math.sign(T.y) * 0.05, T.z, 0.07, 0.09, H3C.gray, 3, 2);
  // 꼬리날개 — 위(붉은) · 아래(붉은) · 수평 안정판 · 아래 날개 끝 꼬리 보호대(관)
  _h3Plate(m, [[-3.42, 1.56], [-3.78, 2.08], [-3.98, 2.10], [-3.84, 1.56]], [0, 0, 0], H3X, H3Z, H3Y, 0.05, H3C.red);
  _h3Plate(m, [[-3.40, 1.48], [-3.70, 0.98], [-3.90, 0.98], [-3.82, 1.48]], [0, 0, 0], H3X, H3Z, H3Y, 0.05, H3C.red);
  _h3Plate(m, [[-3.22, -0.37], [-3.22, 0.37], [-3.46, 0.37], [-3.46, -0.37]], [0, 0, 1.50], H3X, H3Y, H3Z, 0.035, H3C.red);
  _h3Rod(m, [-3.30, 0, 1.40], [-3.62, 0, 0.88], 0.02, H3C.gray);
  _h3Rod(m, [-3.62, 0, 0.88], [-3.84, 0, 0.92], 0.02, H3C.gray);
  // 스키드 — 좌우 관(앞 들림) · 가로관 둘(위로 휘어 동체에 붙는다) · 앞 지지 다리
  [-1, 1].forEach(sd => {
    const y = sd * 0.965;
    _h3Rod(m, [-1.15, y, 0.05], [1.40, y, 0.05], 0.032, H3C.gray);
    _h3Rod(m, [1.40, y, 0.05], [1.66, y, 0.22], 0.032, H3C.gray);
    _h3Rod(m, [-1.15, y, 0.05], [-1.22, y, 0.09], 0.03, H3C.gray);
    [1.02, -0.62].forEach(x => {
      _h3Rod(m, [x, y, 0.05], [x, sd * 0.88, 0.40], 0.03, H3C.gray);
      _h3Rod(m, [x, sd * 0.88, 0.40], [x, sd * 0.46, 0.52], 0.03, H3C.gray);
    });
  });
  [1.02, -0.62].forEach(x => _h3Rod(m, [x, -0.46, 0.52], [x, 0.46, 0.52], 0.03, H3C.gray));
  // 기수 아래 착륙등 · 꼬리 흰 등 · 지붕 빨간 충돌방지등(꼬리 원뿔 위)
  _h3Lathe(m, [2.10, 0, 0.66], H3X, [[0, 0], [0.06, 0], [0.06, 0.06], [0, 0.07]], [0.98, 0.96, 0.80], 12);
  _h3Lathe(m, [-3.78, 0, 1.54], H3X, [[0, 0], [0.03, 0], [0.03, -0.04], [0, -0.04]], [1, 1, 1], 8);
  _h3Lathe(m, [-1.05, 0, 1.80], H3Z, [[0.05, 0], [0.05, 0.05], [0, 0.07]], H3C.red, 10);
  return m;
}
// ── CN-235-220(해양경찰) — 흰 동체 · 붉은 나셀 · 뒤 동체 빨강 · 노랑 · 파랑 띠 · 파란 수직꼬리(뒷전 빨강) · 붉은 수평꼬리 ──
//   원점 = 길이(21.4m)의 가운데 · 바퀴 바닥. 기수 +10.7m · 꼬리 끝 −10.7m · 높은 날개(윗면 약 4.1m) · 날개폭 25.81m
//   그림(해양경찰 CN235-220 정사영 — 측면 · 위 · 정면 · 아래)의 비율
const H3C_FUSE = [
  //  X       반폭   아래    위    지수
  [ 10.70, 0.02, 2.02, 2.12, 2.0],      // 기수 끝(레이돔)
  [ 10.55, 0.42, 1.62, 2.55, 2.0],
  [ 10.20, 0.78, 1.32, 2.92, 2.0],
  [  9.60, 1.07, 1.08, 3.22, 2.1],      // 조종석 창
  [  8.80, 1.31, 0.94, 3.52, 2.2],
  [  7.80, 1.43, 0.90, 3.72, 2.3],
  [  6.00, 1.45, 0.88, 3.78, 2.4],      // 화물실
  [ -3.00, 1.45, 0.88, 3.78, 2.4],
  [ -4.50, 1.38, 1.30, 3.80, 2.3],      // 뒤 램프(위로 휜다)
  [ -6.00, 1.20, 1.90, 3.82, 2.2],
  [ -7.50, 0.95, 2.50, 3.85, 2.1],
  [ -9.00, 0.65, 3.00, 3.88, 2.0],
  [-10.20, 0.35, 3.40, 3.88, 2.0],
  [-10.70, 0.04, 3.62, 3.80, 2.0],      // 꼬리 끝
];
function _h3BuildBodyCN235(SP = H3_SPECS.cn235) {
  const m = _h3New();
  _h3Loft(m, H3C_FUSE, H3C.white, 4, false);
  // 날개 뿌리 덮개(동체 위 혹)
  _h3Loft(m, [[3.0, 0.30, 3.70, 3.84, 2.2], [2.4, 0.95, 3.70, 4.12, 2.4], [0.6, 1.00, 3.70, 4.18, 2.6], [-1.2, 0.85, 3.70, 4.04, 2.4], [-2.4, 0.30, 3.70, 3.84, 2.2]], H3C.white, 0, false);
  // 날개 — 안쪽(나셀까지 평평) · 바깥(쳐든각 3°) · 앞전 회색 띠
  const dih = 3 * D2R;
  [-1, 1].forEach(sd => {
    const Vin = [0, sd, 0], Wn = [0, 0, 1];
    _h3Plate(m, [[2.45, 0.6], [2.30, 3.9], [-0.55, 3.9], [-0.65, 0.6]], [0, 0, 4.02], H3X, Vin, Wn, 0.40, H3C.white);
    const Vo = [0, sd * Math.cos(dih), Math.sin(dih)], Wo = [0, -sd * Math.sin(dih), Math.cos(dih)];
    _h3Plate(m, [[2.30, 0], [1.55, 9.0], [0.25, 9.0], [-0.55, 0]], [0, sd * 3.9, 4.02], H3X, Vo, Wo, 0.30, H3C.white);
    _h3Plate(m, [[2.36, 0], [1.62, 9.0], [1.50, 9.0], [2.22, 0]], [0, sd * 3.9, 4.04], H3X, Vo, Wo, 0.31, H3C.gray);       // 앞전(제빙 부츠)
    // 날개 끝 등(왼쪽 빨강 · 오른쪽 초록)
    _h3Lathe(m, [0.9, sd * (3.9 + 9.0 * Math.cos(dih)), 4.02 + 9.0 * Math.sin(dih)], [0, sd, 0], [[0, 0], [0.08, 0], [0.08, 0.10], [0, 0.12]], sd < 0 ? [0.95, 0.15, 0.15] : [0.15, 0.9, 0.25], 8);
  });
  // 엔진 나셀(붉은색 · 날개 아래로 늘어진다) · 흡입구 · 배기
  SP.props.forEach(P => {
    _h3Pod(m, -2.7, P.x - 0.15, P.y, P.z, 0.60, 0.72, H3C.red, 3, 2.3);
    _h3Lathe(m, [P.x - 0.6, P.y, P.z - 0.55], H3X, [[0.20, 0], [0.24, 0.08], [0, 0.10]], H3C.black, 12);                  // 아래 흡입구
    _h3Lathe(m, [-1.2, P.y + Math.sign(P.y) * 0.55, P.z + 0.05], [0, Math.sign(P.y), 0], [[0.18, 0], [0.18, 0.12], [0, 0.12]], H3C.dark, 10);   // 옆 배기
  });
  // 주 착륙장치 덮개(스폰슨) — 바퀴는 따로(_h3BuildGearCN235 · 올리면 감춘다)
  [-1, 1].forEach(sd => _h3Pod(m, -1.4, 2.8, sd * 1.42, 1.18, 0.42, 0.42, H3C.white, 3, 2.4));
  // 수직 꼬리(파랑 · 뒷전 빨강) · 등 지느러미 · 수평 꼬리(빨강)
  const fin = [[-5.6, 3.80], [-9.0, 8.18], [-10.3, 8.18], [-10.65, 3.80]];
  _h3Plate(m, fin, [0, 0, 0], H3X, H3Z, H3Y, 0.26, H3C.blue);
  _h3Plate(m, [[-9.55, 6.10], [-9.95, 8.16], [-10.30, 8.16], [-10.62, 4.10], [-10.10, 4.10]], [0, 0, 0], H3X, H3Z, H3Y, 0.28, H3C.red);
  _h3Plate(m, [[-3.6, 3.80], [-5.7, 4.75], [-5.7, 3.80]], [0, 0, 0], H3X, H3Z, H3Y, 0.30, H3C.blue);
  [-1, 1].forEach(sd => _h3Plate(m, [[-8.0, 0.2], [-9.45, 5.1], [-10.55, 5.1], [-10.55, 0.2]], [0, 0, 3.98], H3X, [0, sd, 0], H3Z, 0.16, H3C.red));
  // 등 · 배 충돌방지등 · 꼬리 흰 등 · 안테나
  _h3Lathe(m, [1.2, 0, 4.18], H3Z, [[0.08, 0], [0.08, 0.06], [0, 0.10]], H3C.red, 10);
  _h3Lathe(m, [2.0, 0, 0.88], H3Z, [[0.08, 0], [0.08, -0.06], [0, -0.10]], H3C.red, 10);
  _h3Lathe(m, [-10.7, 0, 3.71], H3X, [[0, 0], [0.05, 0], [0.05, -0.06], [0, -0.06]], [1, 1, 1], 8);
  _h3Plate(m, [[4.6, 0], [4.2, 0], [4.0, 0.5], [4.25, 0.5]], [0, 0, 3.76], H3X, H3Z, H3Y, 0.03, H3C.dark);
  return m;
}
// 착륙장치(바퀴 · 다리) — 주바퀴 앞뒤 둘씩(스폰슨 아래) · 앞바퀴 둘
function _h3BuildGearCN235() {
  const m = _h3New();
  [-1, 1].forEach(sd => {
    [0.1, 1.25].forEach(x => {
      _h3Lathe(m, [x, sd * 1.62, 0.42], H3Y, [[0, -0.13], [0.30, -0.13], [0.42, -0.10], [0.42, 0.10], [0.30, 0.13], [0, 0.13]], H3C.black, 16);
      _h3Rod(m, [x, sd * 1.50, 0.42], [x, sd * 1.35, 0.95], 0.06, H3C.gray);
    });
  });
  [-1, 1].forEach(sd => _h3Lathe(m, [8.55, sd * 0.17, 0.33], H3Y, [[0, -0.08], [0.24, -0.08], [0.33, -0.05], [0.33, 0.05], [0.24, 0.08], [0, 0.08]], H3C.black, 14));
  _h3Rod(m, [8.55, 0, 1.0], [8.55, 0, 0.33], 0.07, H3C.gray);
  _h3Rod(m, [8.55, -0.2, 0.33], [8.55, 0.2, 0.33], 0.05, H3C.gray);
  return m;
}
// 프로펠러(허브 가운데가 원점 · X 축으로 돈다) — 붉은 스피너 · 검은 4날개(끝 노랑)
function _h3BuildProp(SP) {
  const m = _h3New(), R = SP.pr, n = SP.pblades || 4;
  _h3Lathe(m, [-0.35, 0, 0], H3X, [[0.40, 0], [0.38, 0.25], [0.28, 0.50], [0.12, 0.66], [0, 0.72]], H3C.red, 16);
  for (let k = 0; k < n; k++) {
    const a = k / n * 2 * Math.PI, U = [0, Math.cos(a), Math.sin(a)], V = [0, -Math.sin(a), Math.cos(a)];
    _h3Plate(m, [[0.30, -0.14], [0.9, -0.17], [R - 0.12, -0.10], [R - 0.12, 0.12], [0.9, 0.17], [0.30, 0.12]], [0, 0, 0], U, V, H3X, 0.06, H3C.black);
    _h3Plate(m, [[R - 0.12, -0.10], [R, -0.07], [R, 0.08], [R - 0.12, 0.12]], [0, 0, 0], U, V, H3X, 0.06, H3C.yellow);
  }
  return m;
}
function _h3BuildBody(ty = H3_OWN) {
  if (ty === 'b206') return _h3BuildBodyB206();
  if (ty === 'r22') return _h3BuildBodyR22();
  if (ty === 'cn235') return _h3BuildBodyCN235();
  const SP = H3_SPECS.kuh, HELI3D_ROTOR = SP.rotor, HELI3D_TAIL = SP.tail;
  const m = _h3New();
  _h3Loft(m, H3_FUSE, H3C.white, 1, false);
  _h3Loft(m, H3_COWL, H3C.white, 1, false);
  // 엔진 나셀(좌우, 짙은 회색) · 앞 흡입구 · 덮개 앞면의 흡입구 두 개
  [-1, 1].forEach(s => {
    _h3Pod(m, -0.9, 3.6, s * 0.95, 3.95, 0.38, 0.45, H3C.dark, 4, 2.4);
    _h3Lathe(m, [3.25, s * 0.95, 3.95], H3X, [[0, 0.42], [0.30, 0.42], [0.34, 0.36]], H3C.black, 16);
    _h3Lathe(m, [5.55, s * 0.38, 4.05], H3X, [[0.18, 0], [0.18, 0.42], [0, 0.42]], H3C.black, 14);
  });
  // 바깥 연료탱크(흰색, 좌우) · 아래 바퀴 스폰슨과 동체에 이어 붙이는 받침
  [-1, 1].forEach(s => {
    _h3Pod(m, -1.20, 1.80, s * 1.80, 2.40, 0.45, 0.70, H3C.white, 2.6, 2.1);
    _h3Pod(m, -1.70, 1.90, s * 1.72, 1.15, 0.30, 0.26, H3C.white, 3, 2.4);
    const y0 = s * 1.25, y1 = s * 1.55;
    _h3Plate(m, [[-0.6, y0], [0.9, y0], [0.7, y1], [-0.4, y1]], [0, 0, 1.05], H3X, H3Y, H3Z, 0.10, H3C.white);
  });
  // 주바퀴(좌우) · 다리
  [-1, 1].forEach(s => {
    const y = s * 1.82;
    _h3Lathe(m, [0.84, y, 0.38], H3Y, [[0, -0.12], [0.24, -0.12], [0.36, -0.11], [0.38, -0.06], [0.38, 0.06],
                                        [0.36, 0.11], [0.24, 0.12], [0, 0.12]], H3C.black, 18);
    _h3Lathe(m, [0.84, y, 0.38], H3Y, [[0, -0.135], [0.17, -0.135], [0.17, 0.135], [0, 0.135]], H3C.gray, 12);
    _h3Rod(m, [0.84, s * 1.72, 0.95], [0.84, y - s * 0.16, 0.38], 0.07, H3C.gray);
    _h3Rod(m, [1.45, s * 1.62, 0.95], [0.84, y - s * 0.16, 0.42], 0.05, H3C.gray);
  });
  // 앞바퀴(두 개) · 다리
  [-1, 1].forEach(s => {
    _h3Lathe(m, [6.29, s * 0.21, 0.30], H3Y, [[0, -0.09], [0.20, -0.09], [0.30, -0.06], [0.30, 0.06],
                                              [0.20, 0.09], [0, 0.09]], H3C.black, 16);
  });
  _h3Rod(m, [6.29, 0, 0.92], [6.29, 0, 0.30], 0.07, H3C.gray);
  _h3Rod(m, [6.29, -0.24, 0.30], [6.29, 0.24, 0.30], 0.05, H3C.gray);
  // 기수 아래 FLIR · 오른쪽 위 구조용 호이스트
  _h3Lathe(m, [7.70, 0, 0.62], H3Z, [[0, 0], [0.16, 0.02], [0.22, 0.14], [0.20, 0.28], [0.08, 0.34], [0, 0.34]], H3C.gray, 16);
  _h3Pod(m, 4.20, 5.20, 1.48, 3.78, 0.21, 0.21, H3C.dark, 3, 2);
  _h3Plate(m, [[4.4, 1.15], [5.0, 1.15], [5.0, 1.42], [4.4, 1.42]], [0, 0, 3.86], H3X, H3Y, H3Z, 0.10, H3C.dark);
  // 외장형 탐조등(HSL-1600) 받침 — 왼쪽 승무원 도어 바로 밑(검정). 램프 머리는 따로(_h3BuildHsl · 조이스틱대로 돈다)
  _h3Plate(m, [[H3_HSL.x - 0.28, H3_HSL.y - 0.16], [H3_HSL.x + 0.28, H3_HSL.y - 0.16], [H3_HSL.x + 0.28, H3_HSL.y + 0.16], [H3_HSL.x - 0.28, H3_HSL.y + 0.16]],
           [0, 0, 0.90], H3X, H3Y, H3Z, 0.05, H3C.black);
  _h3Lathe(m, [H3_HSL.x, H3_HSL.y, H3_HSL.z + 0.20], H3Z, [[0.09, 0], [0.09, 0.14], [0.13, 0.15], [0.13, 0.20], [0, 0.20]], H3C.black, 14);   // 방위 구동부
  _h3Rod(m, [H3_HSL.x, H3_HSL.y, H3_HSL.z + 0.22], [H3_HSL.x, H3_HSL.y, H3_HSL.z + 0.06], 0.06, H3C.black);
  // 마스트 · 꼬리로터 기어 덮개
  _h3Lathe(m, [HELI3D_ROTOR.x, 0, 4.85], H3Z, [[0.24, 0], [0.18, 0.12], [0.18, HELI3D_ROTOR.z - 4.85 - 0.05]], H3C.dark, 14);
  _h3Pod(m, HELI3D_TAIL.x - 0.35, HELI3D_TAIL.x + 0.35, Math.sign(HELI3D_TAIL.y) * 0.16, HELI3D_TAIL.z, 0.18, 0.24, H3C.blue, 3, 2);
  // 수직 꼬리날개(파랑) — 뒷전에 붉은 띠, 그 아래 붉은 꼬리 범퍼
  const fin = [[-6.40, 3.30], [-8.45, 4.70], [-9.30, 4.62], [-7.70, 2.10], [-7.00, 2.45]];
  _h3Plate(m, fin, [0, 0, 0], H3X, H3Z, H3Y, 0.24, H3C.blue);
  const C = [-9.30, 4.62], D = [-7.70, 2.10];
  const dir = _h3Norm([D[0] - C[0], D[1] - C[1], 0]), inn = [-dir[1], dir[0]];
  const w = 0.30;
  _h3Plate(m, [C, D, [D[0] + inn[0] * w, D[1] + inn[1] * w], [C[0] + inn[0] * w, C[1] + inn[1] * w]],
           [0, 0, 0], H3X, H3Z, H3Y, 0.27, H3C.red);
  _h3Rod(m, [-7.62, 0, 2.15], [-8.42, 0, 1.50], 0.06, H3C.red);
  _h3Rod(m, [-8.42, 0, 1.50], [-8.62, 0, 1.50], 0.05, H3C.red);
  // 수평 꼬리날개(붉은색) — 왼쪽에만 있다(꼬리로터는 오른쪽)
  _h3Plate(m, [[-7.00, -0.20], [-7.15, -2.25], [-7.90, -2.25], [-8.00, -0.20]], [0, 0, 3.05], H3X, H3Y, H3Z, 0.12, H3C.red);
  return m;
}
// 외장형 탐조등 머리(HSL-1600 · 검정) — 원점 = 고각 축(받침 아래). +X 가 빛 나가는 쪽. 렌즈는 따로(꺼짐 유리 · 켜짐 스스로 빛남)
const H3_HSL = { x: 6.45, y: -1.05, z: 0.50 };
function _h3BuildHsl() {
  const m = _h3New(), B = H3C.black;
  _h3Lathe(m, [-0.26, 0, 0], H3X, [[0, 0], [0.10, 0.01], [0.17, 0.10], [0.19, 0.30], [0.21, 0.44], [0.21, 0.50]], B, 18);   // 램프 몸통(뒤가 좁은 원통)
  _h3Lathe(m, [0.24, 0, 0], H3X, [[0.21, 0], [0.235, 0.01], [0.235, 0.06], [0.20, 0.07]], B, 18);                          // 앞 테
  [-1, 1].forEach(sd => {                                                                                                 // 멍에(좌우 팔) — 방위 축에서 내려와 고각 축을 잡는다
    _h3Plate(m, [[-0.06, 0.24], [0.06, 0.24], [0.06, -0.04], [-0.06, -0.04]], [0, sd * 0.235, 0], H3X, H3Z, H3Y, 0.04, B);
    _h3Lathe(m, [0, sd * 0.215, 0], H3Y, [[0.05, 0], [0.05, sd * 0.04], [0, sd * 0.04]], H3C.dark, 10);
  });
  _h3Plate(m, [[-0.06, -0.255], [0.06, -0.255], [0.06, 0.255], [-0.06, 0.255]], [0, 0, 0.26], H3X, H3Y, H3Z, 0.04, B);   // 멍에 위 가로대
  return m;
}
function _h3BuildHslLens(on) {
  const m = _h3New();
  _h3Lathe(m, [0.245, 0, 0], H3X, [[0, 0.03], [0.20, 0.03], [0.20, 0.035], [0, 0.04]], on ? [1, 0.98, 0.86] : H3C.glass, 18);
  if (on) for (let i = 9; i < m.length; i += 10) m[i] = -1;   // 스스로 빛난다
  return m;
}
// 탐조등 머리가 가리키는 곳 — 37-mission.js hsl(방위 −150~+30° · 고각 −90~−20°) · 없으면 접힘(아래)
function h3HslAim() {
  try { if (typeof hsl !== 'undefined') return { az: hsl.az, el: hsl.el, lit: !!(hsl.lit && !hsl.ir) }; } catch (e) { _swallow(e); }
  return { az: 0, el: -90, lit: false };
}
// 주로터(허브 가운데가 원점, Z 축으로 돈다)
function _h3BuildRotor(SP = H3_SPECS[H3_OWN]) {
  const HELI3D_ROTOR = SP.rotor, m = _h3New(), R = HELI3D_ROTOR.r;
  const hk = (HELI3D_ROTOR.hub || 0.55) / 0.55, ck = (HELI3D_ROTOR.chord || 0.27) / 0.27;   // 허브 크기 · 날개 시위(작은 기체는 작게)
  _h3Lathe(m, [0, 0, -0.10 * hk], H3Z, [[0, 0], [0.55 * hk, 0], [0.55 * hk, 0.14 * hk], [0, 0.14 * hk]], H3C.dark, 18);        // 허브 판
  _h3Lathe(m, [0, 0, 0.10 * hk], H3Z, [[0.56 * hk, 0], [0.50 * hk, 0.12 * hk], [0.34 * hk, 0.24 * hk], [0, 0.30 * hk]], H3C.dark, 18);   // 덮개
  for (let k = 0; k < HELI3D_ROTOR.blades; k++) {
    const a = k / HELI3D_ROTOR.blades * 2 * Math.PI;
    const U = [Math.cos(a), Math.sin(a), 0], V = [-Math.sin(a), Math.cos(a), 0];
    _h3Plate(m, [[0.45 * hk, -0.20 * ck], [1.10 * hk, -0.27 * ck], [R - 0.15, -0.24 * ck], [R, -0.12 * ck], [R, 0.18 * ck], [1.10 * hk, 0.27 * ck], [0.45 * hk, 0.20 * ck]],
             [0, 0, 0], U, V, H3Z, 0.08 * Math.min(1, ck * 1.5), H3C.blade);
  }
  return m;
}
// 꼬리로터(허브 가운데가 원점, Y 축으로 돈다). 꼬리날개 바깥쪽(s: 오른쪽 +1)에 붙는다.
function _h3BuildTail(SP = H3_SPECS[H3_OWN]) {
  const HELI3D_TAIL = SP.tail, m = _h3New(), R = HELI3D_TAIL.r, s = Math.sign(HELI3D_TAIL.y) || 1;
  const hb = HELI3D_TAIL.hub || 0.20, ch = HELI3D_TAIL.chord || 0.13;
  _h3Lathe(m, [0, -0.12 * s, 0], [0, s, 0], [[0, 0], [hb, 0], [hb, 0.16], [0, 0.20]], H3C.dark, 14);
  for (let k = 0; k < HELI3D_TAIL.blades; k++) {
    const a = k / HELI3D_TAIL.blades * 2 * Math.PI;
    const U = [Math.cos(a), 0, Math.sin(a)], V = [-Math.sin(a), 0, Math.cos(a)];
    _h3Plate(m, [[hb * 0.75, -ch], [R, -ch * 0.85], [R, ch * 0.85], [hb * 0.75, ch]], [0, 0.06 * s, 0], U, V, H3Y, 0.05, H3C.blade);
  }
  return m;
}
// 도는 로터의 흐린 원판(반투명) — 한 프레임에 크게 도는 날개 사이를 메워 '돌고 있음' 을 보인다
function _h3BuildDisc(r, axis) {
  const m = _h3New(), N = 48;
  for (let j = 0; j < N; j++) {
    const a0 = j / N * 2 * Math.PI, a1 = (j + 1) / N * 2 * Math.PI;
    const pt = a => axis === 'z' ? [r * Math.cos(a), r * Math.sin(a), 0] : axis === 'x' ? [0, r * Math.cos(a), r * Math.sin(a)] : [r * Math.cos(a), 0, r * Math.sin(a)];
    const n = axis === 'z' ? H3Z : axis === 'x' ? H3X : H3Y;
    _h3Put(m, [0, 0, 0], n, H3C.blade, 0); _h3Put(m, pt(a0), n, H3C.blade, 0); _h3Put(m, pt(a1), n, H3C.blade, 0);
  }
  return m;
}

// ── 외부 등화(흰수리) — 위치표시등(왼쪽 빨강 · 오른쪽 초록 · 꼬리 흰색) · 충돌방지등(위 · 아래 빨강 번쩍) ──
//   상부 콘솔(17-upper.js): POSITION LTS 밝기 노브 1~5(posLts) · STEADY/OFF/FLASH(posMode) · NAV LTS NORM/IR(navLts)
//                         ANTI COLLISION LTS UPPER/BOTH/LOWER(acolSel) · DIM/OFF/BRT(acolMode) · NORM/IR(acolNorm)
//   밝기: DISPLAY 스위치 DAY 100% · NIGHT 50% · NVG 30% — 위치표시등은 노브(5칸 중 몇 칸 · 최대 50%),
//         충돌방지등 BRT 는 위치표시등의 2배(노브 5 · DAY 면 100%) · DIM 은 그 반
//   IR 은 맨눈에 보이지 않는다(ENV NVG 일 때만) · DC 전원이 없으면 꺼진다 · Bell 206 · R22 는 상부 콘솔이 없어 칠한 등 그대로
const H3_LT_POS = { L: [0.40, -2.30, 2.40], R: [0.40, 2.30, 2.40], T: [-9.30, 0, 3.05] };
const H3_LT_ACOL = { U: [-0.60, 0, 4.50], D: [1.50, 0, 0.80] };
const LT_DISP_K = { DAY: 1, NIGHT: 0.5, NVG: 0.3 };
const LT_POS_MAX = 0.5, LT_ACOL_K = 2, LT_ACOL_DIM = 0.5;
const LT_POS_FLASH = 1.5, LT_ACOL_PER = 1.1, LT_ACOL_ON = 0.15;   // 초 — 위치등 깜빡(반은 켜짐) · 충돌방지등 번쩍(분당 약 55번)
const LT_COL = { red: [1, 0.12, 0.10], green: [0.15, 1, 0.35], white: [1, 1, 0.95] };
function extLightState(tSec) {
  const ov = (id, d) => { try { const v = typeof ovhdGet === 'function' ? ovhdGet(id) : undefined; return v === undefined || v === null ? d : v; } catch (e) { return d; } };
  const t = Number.isFinite(tSec) ? tSec : performance.now() / 1000;
  if (H3_CN && typeof cnLightState === 'function') return cnLightState(t);   // CN-235 — 오버헤드 EXTERNAL LTG(44-cn235sys.js)
  const kuh = !H3_B206;
  let pwr = true; try { if (typeof pwrDc === 'function') pwr = !!pwrDc(); } catch (e) { _swallow(e); }
  let nvg = false; try { nvg = typeof env !== 'undefined' && !!env.nvg; } catch (e) { _swallow(e); }
  const disp = ov('display', 'DAY'), dk = LT_DISP_K[disp] ?? 1;
  const knob = Math.max(1, Math.min(5, +ov('posLts', 3) || 3));
  const posMode = ov('posMode', 'STEADY'), acolMode = ov('acolMode', 'OFF'), acolSel = ov('acolSel', 'BOTH');
  const posIr = ov('navLts', 'NORM') === 'IR', acolIr = ov('acolNorm', 'NORM') === 'IR';
  const posBase = LT_POS_MAX * dk * knob / 5;                                    // 위치표시등 밝기(0~1)
  const acolBase = acolMode === 'OFF' ? 0 : LT_ACOL_K * posBase * (acolMode === 'DIM' ? LT_ACOL_DIM : 1);
  const posOn = kuh && pwr && posMode !== 'OFF' && (!posIr || nvg);
  const posLit = posOn && (posMode !== 'FLASH' || (t % LT_POS_FLASH) < LT_POS_FLASH / 2);
  const acolOn = kuh && pwr && acolBase > 0 && (!acolIr || nvg);
  const acolLit = acolOn && (t % LT_ACOL_PER) < LT_ACOL_ON;
  const upper = acolSel !== 'LOWER', lower = acolSel !== 'UPPER';
  const pts = [];
  if (posLit) pts.push({ id: 'posL', p: H3_LT_POS.L, col: LT_COL.red, k: posBase }, { id: 'posR', p: H3_LT_POS.R, col: LT_COL.green, k: posBase }, { id: 'posT', p: H3_LT_POS.T, col: LT_COL.white, k: posBase });
  if (acolLit && upper) pts.push({ id: 'acolU', p: H3_LT_ACOL.U, col: LT_COL.red, k: acolBase });
  if (acolLit && lower) pts.push({ id: 'acolD', p: H3_LT_ACOL.D, col: LT_COL.red, k: acolBase });
  return {
    disp, dispK: dk, pwr, nvg,
    pos: { on: posOn, lit: posLit, k: posOn ? posBase : 0, base: posBase, knob, mode: posMode, ir: posIr },
    acol: { on: acolOn, lit: acolLit, k: acolOn ? acolBase : 0, base: acolBase, mode: acolMode, sel: acolSel, upper, lower, ir: acolIr },
    blink: (posOn && posMode === 'FLASH') || acolOn, pts,
  };
}
// 빛 덩이 — 스스로 빛나는 공(재질 −1 · 해의 그늘을 받지 않는다) · 색마다 하나씩 올려 두고 크기만 바꿔 그린다
function _h3BuildGlow(col) {
  const m = _h3New(), prof = [];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; prof.push([Math.cos(a), Math.sin(a)]); }
  _h3Lathe(m, [0, 0, 0], H3Z, prof, col, 12);
  for (let i = 9; i < m.length; i += 10) m[i] = -1;
  return m;
}
function _h3GlowPart(h, key) {
  h.glow = h.glow || {};
  if (h.glow[key]) return h.glow[key];
  const gl = h.gl, loc = h.loc, p = _h3Upload(gl, _h3BuildGlow(LT_COL[key]));
  if (h.vao) {
    p.vao = h.vao.create(); h.vao.bind(p.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, p.buf);
    [[loc.pos, 3, 0], [loc.nrm, 3, 12], [loc.col, 3, 24], [loc.mat, 1, 36]].forEach(([l, n, o]) => {
      if (l < 0) return;
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o);
    });
    h.vao.bind(null);
  }
  h.glow[key] = p;
  return p;
}
// 내 기체의 등 — 가운데 밝은 알(작게) + 둘레 빛 무리(밝기만큼 크고 진하게 · 멀리서도 몇 픽셀은 보이게)
function _h3DrawLights(h, main, pose, mpp, st) {
  if (!st || !st.pts.length) return;
  const gl = h.gl;
  const mc = maplibregl.MercatorCoordinate.fromLngLat([pose.lon, pose.lat], pose.alt);
  const s = mc.meterInMercatorCoordinateUnits();
  const R = heli3dRot(pose.hdg, pose.pit, pose.bnk);
  const base = _m4Mul(main, _m4From(_m3Mul([[s, 0, 0], [0, -s, 0], [0, 0, s]], R), [mc.x, mc.y, mc.z]));
  const rot3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  // 색 이름 — 같은 배열이 아니어도 값으로 가린다(초록이 가장 큰 것 · 셋 다 밝으면 흰색 · 그 밖은 빨강)
  const keyOf = c => c === LT_COL.green || (c[1] > 0.8 && c[0] < 0.5) ? 'green' : c === LT_COL.white || (c[0] > 0.8 && c[1] > 0.8 && c[2] > 0.8) ? 'white' : 'red';
  mpp = Number.isFinite(mpp) && mpp > 0 ? mpp : 0.05;
  // 어두울 때(황혼 · 밤 · NVG)는 3D 지도 그림 전체를 CSS 로 어둡게 깎는다(index.html html.env-night .maplibregl-canvas —
  // brightness 0.22). 같은 그림에 그린 불빛도 함께 22% 로 꺼져 보이지 않았다 — 그래서 어두울 때는 빛 무리를 지도 위 겹
  // (29-env.js envFxFrame — 어둡게 깎지 않는다)에 그리도록 화면 자리만 넘기고, 여기서는 등 알맹이만 그린다
  const dark = !!(typeof env !== 'undefined' && (env.tod !== 'DAY' || env.nvg));
  const cw = gl.canvas.clientWidth || gl.canvas.width, ch = gl.canvas.clientHeight || gl.canvas.height, scr = [];
  gl.useProgram(h.prog);
  gl.depthMask(false);
  for (const L of st.pts) {
    const part = _h3GlowPart(h, keyOf(L.col)), k = Math.max(0, Math.min(1, L.k));
    const at = r => new Float32Array(_m4Mul(base, _m4From([[r, 0, 0], [0, r, 0], [0, 0, r]], L.p)));
    const halo = Math.max(0.25, (3 + 14 * k) * mpp) * (st.nvg ? 1.8 : 1);   // NVG — 고글이 빛을 번지게 한다
    if (dark) {
      const [x, y, z] = L.p, b = base, w = b[3] * x + b[7] * y + b[11] * z + b[15];
      if (w > 0) scr.push({ id: L.id, x: (1 + (b[0] * x + b[4] * y + b[8] * z + b[12]) / w) / 2 * cw, y: (1 - (b[1] * x + b[5] * y + b[9] * z + b[13]) / w) / 2 * ch,
                            r: halo / mpp, col: L.col, k });
    } else {
      [[1, 0.18], [0.6, 0.28], [0.32, 0.45]].forEach(([f, a]) => _h3Draw(h, part, at(halo * f), rot3, Math.min(1, a * (0.35 + 0.65 * k) * 1.4)));
    }
    _h3Draw(h, part, at(Math.max(0.08, 1.4 * mpp)), rot3, Math.min(1, 0.45 + 0.55 * k));
  }
  gl.depthMask(true);
  _h3LtScr = dark ? { t: performance.now(), w: cw, h: ch, pts: scr } : null;
}
// 어두울 때 빛 무리를 그릴 화면 자리(CSS px · 3D 지도 그림 기준) — 29-env.js envFxFrame 이 지도 위 겹에 그린다
let _h3LtScr = null;
let _h3HslScr = null;   // 외장형 탐조등 렌즈의 화면 자리(빛줄기 시작점)

// ── 그리기(WebGL) ──
const H3_VS = `
attribute vec3 a_pos; attribute vec3 a_nrm; attribute vec3 a_col; attribute float a_mat;
uniform mat4 u_mvp; uniform mat3 u_rot;
varying vec3 v_pos; varying vec3 v_nm; varying vec3 v_nw; varying vec3 v_col; varying float v_mat;
void main() {
  v_pos = a_pos; v_nm = a_nrm; v_nw = u_rot * a_nrm; v_col = a_col; v_mat = a_mat;
  gl_Position = u_mvp * vec4(a_pos, 1.0);
}`;
// 동체 도색 — 측면도의 띠·창 자리(모형 좌표 m)
const H3_FS = `
precision mediump float;
varying vec3 v_pos; varying vec3 v_nm; varying vec3 v_nw; varying vec3 v_col; varying float v_mat;
uniform vec3 u_light; uniform float u_alpha;
const vec3 WHITE  = vec3(${H3C.white.join(',')});
const vec3 RED    = vec3(${H3C.red.join(',')});
const vec3 YELLOW = vec3(${H3C.yellow.join(',')});
const vec3 BLUE   = vec3(${H3C.blue.join(',')});
const vec3 GLASS  = vec3(${H3C.glass.join(',')});
const vec3 RADOME = vec3(0.20, 0.215, 0.235);
bool inR(vec3 p, float x0, float x1, float z0, float z1) { return p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1; }
vec3 livery(vec3 p, vec3 n) {
  if (p.x > 8.86) return RADOME;                                   // 기수 레이돔
  if (abs(n.y) > 0.5) {                                            // 옆 창
    if (inR(p, 6.80, 7.70, 2.32, 3.18) || inR(p, 5.92, 6.72, 2.26, 3.14) ||
        inR(p, 5.06, 5.70, 2.06, 3.18) || inR(p, 7.08, 7.86, 1.32, 1.90)) return GLASS;
    if (inR(p, 2.22, 4.10, 2.08, 3.08)) {                          // 객실 큰 창 둘 — 파란 테
      if (inR(p, 2.30, 3.08, 2.16, 3.00) || inR(p, 3.24, 4.02, 2.16, 3.00)) return GLASS;
      return BLUE;
    }
  }
  if (n.x > 0.3 && p.x > 7.15 && p.z > 2.42 && p.z < 3.42 && abs(p.y) < 1.05) {   // 앞유리
    return abs(p.y) < 0.045 ? WHITE : GLASS;
  }
  float b1 = -1.6 + (3.45 - p.z) * 0.922;                          // 노랑 띠 앞 경계(비스듬히)
  float b2 = -3.73 + (3.45 - p.z) * 0.5;                           // 파랑 띠 앞 경계
  if (p.x < b2) return BLUE;
  if (p.x < b1) return YELLOW;
  if (p.z > 3.47 && p.x < 6.62) return RED;                        // 지붕 위 엔진 덮개
  return WHITE;
}
// Bell 206 — 흰 동체 · 앞 거품 유리 · 옆 문 창 · 파란 띠(창 아래)
vec3 bell(vec3 p, vec3 n) {
  if (p.x > 2.35 && p.z > 1.05) return GLASS;                                       // 앞 거품 유리
  if (abs(n.y) > 0.5 && p.x > 0.35 && p.x < 2.30 && p.z > 1.12 && p.z < 1.80) return GLASS;   // 옆 문 창
  if (p.z > 0.84 && p.z < 1.00 && p.x > -5.3) return BLUE;                           // 파란 띠
  return WHITE;
}
// R22 — 붉은 동체 · 짙은 거품 유리(앞 · 지붕 앞 · 문 창) · 문 기둥 · 옆 흰 줄
vec3 r22(vec3 p, vec3 n) {
  const vec3 TINT = vec3(0.34, 0.43, 0.52);                                                 // 옅은 청회색 유리
  bool side = abs(n.y) > 0.45;
  if (n.x > 0.25 && abs(p.y) < 0.022 && p.z > 0.88 && p.x > 1.30) return RED;              // 앞유리 가운데 기둥
  if (side && p.x > 1.02 && p.x < 1.09 && p.z > 0.80) return RED;                           // 문 앞 기둥
  if (p.x > 1.05 && p.z > 0.88) return TINT;                                                // 앞 거품 유리 · 지붕 앞
  if (side && p.x > 0.60 && p.x < 1.02 && p.z > 0.80 && p.z < 1.80) return TINT;            // 문 창(바닥 가까이까지)
  if (side && p.z > 0.68 && p.z < 0.73 && p.x > 0.50) return WHITE;                         // 옆 흰 줄
  return RED;
}
// CN-235(해양경찰) — 흰 동체 · 조종석 창 · 객실 창 줄 · 뒤 동체 빨강 · 노랑 · 파랑 띠(비스듬히) · 검은 레이돔 끝
vec3 cnLiv(vec3 p, vec3 n) {
  if (p.x > 10.45) return vec3(0.12, 0.13, 0.15);
  if (p.x > 8.65 && p.x < 9.95 && p.z > 2.88 && p.z < 3.38) return GLASS;                              // 조종석 창
  if (abs(n.y) > 0.6 && p.z > 2.30 && p.z < 2.72 && p.x > -2.6 && p.x < 5.6 && fract((p.x + 10.0) / 0.85) < 0.48) return GLASS;   // 객실 창
  float d = p.x - (p.z - 0.9) * 0.35;
  if (d < -5.35) return BLUE;
  if (d < -4.85) return YELLOW;
  if (d < -4.35) return RED;
  return WHITE;
}
void main() {
  if (v_mat < -0.5) { gl_FragColor = vec4(v_col * u_alpha, u_alpha); return; }   // 스스로 빛나는 등(함정 수평 지시등)
  vec3 c = v_mat > 3.5 ? cnLiv(v_pos, normalize(v_nm)) : v_mat > 2.5 ? r22(v_pos, normalize(v_nm)) : v_mat > 1.5 ? bell(v_pos, normalize(v_nm)) : v_mat > 0.5 ? livery(v_pos, normalize(v_nm)) : v_col;
  vec3 nw = normalize(v_nw);
  float d = max(dot(nw, u_light), 0.0);
  float sky = 0.5 + 0.5 * nw.z;
  vec3 lit = c * (0.36 + 0.22 * sky + 0.52 * d);
  gl_FragColor = vec4(lit * u_alpha, u_alpha);
}`;
const H3_LIGHT = _h3Norm([0.32, -0.56, 0.77]);   // 해(남남동 · 높이 50°) — 동·북·위

let _h3 = null;          // { gl, prog, loc, parts: { body, rotor, tail, disc, tdisc }, vao }
let _h3Phase = 0, _h3TPhase = 0, _h3T = 0;
function _h3Upload(gl, arr) {
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
  return { buf, n: arr.length / 10 };
}
function _h3Shader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('heli3d shader: ' + gl.getShaderInfoLog(s));
  return s;
}
function _h3Init(gl) {
  if (_h3 && _h3.gl === gl) return _h3;
  const prog = gl.createProgram();
  gl.attachShader(prog, _h3Shader(gl, gl.VERTEX_SHADER, H3_VS));
  gl.attachShader(prog, _h3Shader(gl, gl.FRAGMENT_SHADER, H3_FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('heli3d link: ' + gl.getProgramInfoLog(prog));
  const loc = {
    pos: gl.getAttribLocation(prog, 'a_pos'), nrm: gl.getAttribLocation(prog, 'a_nrm'),
    col: gl.getAttribLocation(prog, 'a_col'), mat: gl.getAttribLocation(prog, 'a_mat'),
    mvp: gl.getUniformLocation(prog, 'u_mvp'), rot: gl.getUniformLocation(prog, 'u_rot'),
    light: gl.getUniformLocation(prog, 'u_light'), alpha: gl.getUniformLocation(prog, 'u_alpha'),
  };
  // 지도 엔진은 제 VAO 로 그린다 — 우리 것은 따로 두어 그 상태를 건드리지 않는다
  let vao = null;
  if (typeof gl.createVertexArray === 'function') {
    vao = { create: () => gl.createVertexArray(), bind: v => gl.bindVertexArray(v) };
  } else {
    const ext = gl.getExtension('OES_vertex_array_object');
    if (ext) vao = { create: () => ext.createVertexArrayOES(), bind: v => ext.bindVertexArrayOES(v) };
  }
  _h3 = { gl, prog, loc, vao, sets: {} };
  _h3.parts = _h3Set(_h3, H3_OWN);
  return _h3;
}
// 기종 하나의 부품(몸통 · 주로터 · 꼬리로터 · 도는 원판 둘)을 올려 둔다 — 처음 쓸 때 한 번
function _h3Set(h, ty) {
  if (h.sets[ty]) return h.sets[ty];
  const gl = h.gl, loc = h.loc, vao = h.vao, SP = H3_SPECS[ty];
  const parts = SP.props ? {   // 고정익 — 몸통 · 프로펠러 · 도는 원판(X 축)
    body: _h3Upload(gl, _h3BuildBody(ty)), gear: _h3Upload(gl, _h3BuildGearCN235()), prop: _h3Upload(gl, _h3BuildProp(SP)), pdisc: _h3Upload(gl, _h3BuildDisc(SP.pr, 'x')),
  } : {
    body: _h3Upload(gl, _h3BuildBody(ty)), rotor: _h3Upload(gl, _h3BuildRotor(SP)), tail: _h3Upload(gl, _h3BuildTail(SP)),
    disc: _h3Upload(gl, _h3BuildDisc(SP.rotor.r, 'z')), tdisc: _h3Upload(gl, _h3BuildDisc(SP.tail.r, 'y')),
  };
  if (ty === 'kuh') { parts.hsl = _h3Upload(gl, _h3BuildHsl()); parts.hslOff = _h3Upload(gl, _h3BuildHslLens(false)); parts.hslOn = _h3Upload(gl, _h3BuildHslLens(true)); }
  Object.values(parts).forEach(p => {
    if (vao) { p.vao = vao.create(); vao.bind(p.vao); }
    gl.bindBuffer(gl.ARRAY_BUFFER, p.buf);
    const S4 = 40;
    [[loc.pos, 3, 0], [loc.nrm, 3, 12], [loc.col, 3, 24], [loc.mat, 1, 36]].forEach(([l, n, o]) => {
      if (l < 0) return;
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, S4, o);
    });
    if (vao) vao.bind(null);
  });
  h.sets[ty] = parts;
  return parts;
}
function _h3Draw(h, part, mvp, rot, alpha) {
  const gl = h.gl, loc = h.loc;
  if (h.vao) h.vao.bind(part.vao);
  else {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buf);
    [[loc.pos, 3, 0], [loc.nrm, 3, 12], [loc.col, 3, 24], [loc.mat, 1, 36]].forEach(([l, n, o]) => {
      if (l < 0) return;
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o);
    });
  }
  gl.uniformMatrix4fv(loc.mvp, false, mvp);
  gl.uniformMatrix3fv(loc.rot, false, rot);
  gl.uniform1f(loc.alpha, alpha);
  gl.drawArrays(gl.TRIANGLES, 0, part.n);
  if (h.vao) h.vao.bind(null);
  else [loc.pos, loc.nrm, loc.col, loc.mat].forEach(l => { if (l >= 0) gl.disableVertexAttribArray(l); });
}

// 4×4 행렬(열 우선 — WebGL 과 같다)
function _m4Mul(a, b) {
  const o = new Float64Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
// 3×3(행 우선 배열 [[..],[..],[..]]) + 이동 → 4×4
function _m4From(R, t) {
  return Float64Array.from([R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0,
                            R[0][2], R[1][2], R[2][2], 0, t[0], t[1], t[2], 1]);
}
function _m3Mul(A, B) {
  return [0, 1, 2].map(r => [0, 1, 2].map(c => A[r][0] * B[0][c] + A[r][1] * B[1][c] + A[r][2] * B[2][c]));
}
// 모형(X 앞 · Y 오른쪽 · Z 위) → 동·북·위. 롤(오른쪽 날개 내림 +) → 피치(기수 듦 +) → 기수(북에서 시계)
function heli3dRot(hdg, pit, bnk) {
  const p = hdg * D2R, t = pit * D2R, f = bnk * D2R;
  const cp = Math.cos(p), sp = Math.sin(p), ct = Math.cos(t), st = Math.sin(t), cf = Math.cos(f), sf = Math.sin(f);
  const Rz = [[cp, sp, 0], [-sp, cp, 0], [0, 0, 1]];
  const Rx = [[1, 0, 0], [0, ct, -st], [0, st, ct]];
  const Ry = [[cf, 0, sf], [0, 1, 0], [-sf, 0, cf]];
  const P  = [[0, 1, 0], [1, 0, 0], [0, 0, 1]];   // (X, Y, Z) → (동 = Y, 북 = X, 위 = Z)
  return _m3Mul(_m3Mul(_m3Mul(Rz, Rx), Ry), P);
}

// 지금 그릴 자리 — 화면 속 기체 높이(05-gps.js simVisAlt: 그려진 땅 + AGL, 공중에서는
// 지형의 기복·타일 바뀜을 걸러서). SIM 1인칭 카메라와 같은 셈이라 함정 갑판·지면에 그대로
// 앉고, 산 위를 지나도 튀지 않는다.
// 외부 시점은 카메라를 잡을 때 잰 값을 그 프레임의 그림에도 그대로 쓴다(_h3PoseNow) —
// 둘을 따로 재면 그 사이 지형 타일이 바뀐 프레임에서 모형만 홀로 튄다.
let _h3PoseNow = null;      // { t, pose } — 외부 시점 카메라가 이번 프레임에 쓴 자리
function heli3dPose(map) {
  const v = simVisAlt(map);
  return { lon: S.lon, lat: S.lat, alt: v.alt, agl: v.agl, hdg: S.hdg, pit: S.pit || 0, bnk: S.bnk || 0 };
}

// 지금 이 모형을 그리는가 — SIM 1인칭에서는 눈이 기체 안에 있으므로 그리지 않는다
function heli3dShown() {
  if (typeof _ml3d === 'undefined' || !_ml3d || !_ml3dReady) return false;
  if (typeof simModeOn !== 'undefined' && simModeOn) return !!simExtView || !!simCamTx;   // 시점이 바뀌는 동안에도 보인다
  if (simExtView || simCamTx) return true;                                               // SIM 밖(절차 훈련판 · AFCS 비행)의 외부 시점
  if (ckCamOn()) return false;                                                           // Cockpit Mode 조종석 시야 — 제 몸 안이다
  return true;
}
// ── 기체 진동 — 1인칭 조종석 시야에 얹는 작은 흔들림(05-gps.js _ml3dSimCamera) ──
// 로터가 돌면(NR 40% 넘게) 늘 조금 떨리고, 전이 양력 구간(약 20kt)과 고속(110kt 넘게)에서 커진다.
// Bell 206 모드에서는 진동을 그리지 않는다.
// 하부 콘솔 AVCS(19-lower.js avcsActive — POWER ON · 공중)면 진동을 감지해 맞진동으로 거의 없앤다 · 땅 위(WOW)에서는 AVCS 와 상관없이 진동이 없다(눈 피로).
const VIB_BASE = 0.06, VIB_ETL = 0.22, VIB_HI = 0.006, AVCS_K = 0.04;   // AVCS 가 돌면 4% 만 남는다(느껴지지 않을 만큼)
function ckVibAmp() {
  if (typeof acIs === 'function' && acIs('b206')) return 0;             // Bell 206 — 진동 묘사 없음
  let nr = 100;
  try { nr = engParams().nr; } catch (e) { _swallow(e); }
  if (!(nr > 40)) return 0;
  // 땅 위(WOW — 전파고도 5ft 아래)에서는 AVCS 와 상관없이 떨지 않는다 — 눈이 피로하다
  try { if (typeof fuelWow === 'function' && fuelWow()) return 0; } catch (e) { _swallow(e); }
  const spd = Math.abs(S.spd || 0);
  let a = VIB_BASE + VIB_ETL * Math.exp(-Math.pow((spd - 20) / 8, 2)) + Math.max(0, spd - 110) * VIB_HI;
  a *= Math.min(1, nr / 100);
  try { if (typeof avcsActive === 'function' && avcsActive()) a *= AVCS_K; } catch (e) { _swallow(e); }   // 공중(WOW 아님)에서만
  return a;
}
function ckVib() {
  if (!S.running) return { p: 0, y: 0 };            // 멈춰 있으면(PAUSE) 떨리지 않는다
  const a = ckVibAmp();
  if (!a) return { p: 0, y: 0 };
  const t = performance.now() / 1000;
  return { p: a * (Math.sin(2 * Math.PI * 7.3 * t) + 0.4 * Math.sin(2 * Math.PI * 11.9 * t)), y: a * 0.5 * Math.sin(2 * Math.PI * 5.1 * t + 1) };
}
// Cockpit Mode(07-sim.js cockpitStart) — SIM 이 꺼져 있어도 3D 단독 화면에서 1인칭 조종석 시야(05-gps.js _follow3d)
function ckCamOn() {
  return !!window._cockpitOn && !(typeof simModeOn !== 'undefined' && simModeOn) &&
         typeof _soloActive !== 'undefined' && _soloActive && _soloCurrent === 'm3d';
}
// 지금 1인칭 조종석 시야인가 — SIM 1인칭(외부 시점 · 전환 중 빼고) 또는 Cockpit Mode
function _ckFirst() {
  if (typeof simModeOn !== 'undefined' && simModeOn) return !simExtView && !simCamTx;
  return ckCamOn() && !simExtView && !simCamTx;
}

const HELI3D_LAYER = {
  id: 'heli-3d', type: 'custom', renderingMode: '3d',
  onAdd(map, gl) { this.map = map; try { _h3Init(gl); } catch (e) { console.warn('[3D] heli model:', e); } },
  render(gl, args) {
    if (!heli3dShown()) return;
    let h;
    try { h = _h3Init(gl); } catch (e) { _swallow(e); return; }
    const main = (args && args.defaultProjectionData && args.defaultProjectionData.mainMatrix)
              || (args && args.modelViewProjectionMatrix) || args;
    if (!main || main.length !== 16) return;
    // 로터는 시뮬 시간으로 돈다(멈추면 멈춘다 · 배속이면 빨리). GPS·리플레이는 실제 시간.
    const now = performance.now();
    const dt = _h3T ? Math.min(0.25, (now - _h3T) / 1000) : 0;
    _h3T = now;
    let k = 0;
    try {
      if (gpsMode || _fdrPlaying) k = 1;
      else if (S.running) k = simSpeed * ((typeof simModeOn !== 'undefined' && simModeOn) ? Math.max(0, simNr) / 100 : 1);
    } catch (e) { k = S.running ? 1 : 0; }
    _h3Phase  = (_h3Phase  + dt * k * HELI3D_RPS * 2 * Math.PI) % (2 * Math.PI);
    _h3TPhase = (_h3TPhase + dt * k * HELI3D_TAIL_RPS * 2 * Math.PI) % (2 * Math.PI);

    const pc = _h3PoseNow;
    const pose = Object.assign({}, (pc && simExtView && now - pc.t < 60) ? pc.pose : heli3dPose(this.map));
    if (H3_CN) { try { pose.gear = cn.gearPos > 0.5; } catch (e) { _swallow(e); } }   // CN-235 — 착륙장치를 올렸으면 바퀴를 감춘다
    _h3DrawHeli(h, h.parts, H3_SPECS[H3_OWN], main, pose, _h3Phase, _h3TPhase, k > 0, h3HslAim());
    // 외부 등화(상부 콘솔 POSITION · ANTI COLLISION LTS)
    try {
      const st = extLightState(now / 1000);
      if (st.pts.length) _h3DrawLights(h, main, pose, HELI3D_LEN / Math.max(1, heli3dScreenLen(this.map)), st); else _h3LtScr = null;
    } catch (e) { _swallow(e); }
  },
};

// 헬기 한 대 그리기 — 부품(parts) · 치수(SP) · 자리(pose: lon · lat · alt(m, 화면 속) · hdg · pit · bnk) · 로터 위상
function _h3DrawHeli(h, parts, SP, main, pose, ph, tph, spin, aim) {
  const gl = h.gl, RO = SP.rotor, TA = SP.tail;
  const mc = maplibregl.MercatorCoordinate.fromLngLat([pose.lon, pose.lat], pose.alt);
  const s = mc.meterInMercatorCoordinateUnits();
  const R = heli3dRot(pose.hdg, pose.pit, pose.bnk);
  const toMerc = [[s, 0, 0], [0, -s, 0], [0, 0, s]];
  const base = _m4Mul(main, _m4From(_m3Mul(toMerc, R), [mc.x, mc.y, mc.z]));
  const rot3 = new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]);
  const ca = Math.cos(-ph), sa = Math.sin(-ph);   // 위에서 볼 때 시계 방향
  const rotorM = _m4Mul(base, _m4From([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]], [RO.x, 0, RO.z]));
  const discM  = _m4Mul(base, _m4From([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [RO.x, 0, RO.z + 0.01]));
  const cb = Math.cos(tph), sb = Math.sin(tph);
  const tailM  = _m4Mul(base, _m4From([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]], [TA.x, TA.y, TA.z]));
  const tdiscM = _m4Mul(base, _m4From([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [TA.x, TA.y + 0.06 * Math.sign(TA.y), TA.z]));
  const rotR = (Rm) => {   // 부품의 회전까지 얹은 법선 회전
    const M = _m3Mul(R, Rm);
    return new Float32Array([M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]]);
  };
  gl.useProgram(h.prog);
  gl.uniform3fv(h.loc.light, H3_LIGHT);
  const f32 = a => new Float32Array(a);
  _h3Draw(h, parts.body, f32(base), rot3, 1);
  if (SP.props && parts.gear && pose.gear !== false) _h3Draw(h, parts.gear, f32(base), rot3, 1);   // 착륙장치(올리면 감춘다)
  if (SP.props) {   // 고정익 — 프로펠러 둘(앞에서 볼 때 시계 방향) · 돌면 흐린 원판
    const cp = Math.cos(ph * 2), sp = Math.sin(ph * 2), Rp = [[1, 0, 0], [0, cp, -sp], [0, sp, cp]];
    SP.props.forEach(P => {
      _h3Draw(h, parts.prop, f32(_m4Mul(base, _m4From(Rp, [P.x, P.y, P.z]))), rotR(Rp), 1);
      if (spin) { gl.depthMask(false); _h3Draw(h, parts.pdisc, f32(_m4Mul(base, _m4From([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [P.x + 0.02, P.y, P.z]))), rot3, 0.12); gl.depthMask(true); }
    });
    return;
  }
  _h3Draw(h, parts.rotor, f32(rotorM), rotR([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]]), 1);
  _h3Draw(h, parts.tail, f32(tailM), rotR([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]), 1);
  // 외장형 탐조등 머리 — 방위(Z 축 · +오른쪽) 다음 고각(Y 축 · −아래)
  if (parts.hsl) {
    const A = aim || { az: 0, el: -90, lit: false }, za = A.az * Math.PI / 180, ze = A.el * Math.PI / 180;
    const cz = Math.cos(za), sz = Math.sin(za), ce = Math.cos(ze), se = Math.sin(ze);
    const Rh = _m3Mul([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]], [[ce, 0, -se], [0, 1, 0], [se, 0, ce]]);
    const hM = _m4Mul(base, _m4From(Rh, [H3_HSL.x, H3_HSL.y, H3_HSL.z])), hr = rotR(Rh);
    _h3Draw(h, parts.hsl, f32(hM), hr, 1);
    _h3Draw(h, A.lit ? parts.hslOn : parts.hslOff, f32(hM), hr, 1);
    // 렌즈의 화면 자리 — 29-env.js 빛줄기가 여기서 나간다(내 기체만 · aim 을 넘긴 것)
    if (aim) {
      const L = [H3_HSL.x + Rh[0][0] * 0.27, H3_HSL.y + Rh[1][0] * 0.27, H3_HSL.z + Rh[2][0] * 0.27], b = base, cv = gl.canvas;
      const w = b[3] * L[0] + b[7] * L[1] + b[11] * L[2] + b[15];
      _h3HslScr = w > 0 ? { t: performance.now(), x: (1 + (b[0] * L[0] + b[4] * L[1] + b[8] * L[2] + b[12]) / w) / 2 * (cv.clientWidth || cv.width),
                                                  y: (1 - (b[1] * L[0] + b[5] * L[1] + b[9] * L[2] + b[13]) / w) / 2 * (cv.clientHeight || cv.height) } : null;
    }
  }
  // 도는 원판은 흐리게 — 깊이는 쓰지 않는다(뒤의 것을 가리지 않게)
  if (spin) {
    gl.depthMask(false);
    _h3Draw(h, parts.disc, f32(discM), rot3, 0.08);
    _h3Draw(h, parts.tdisc, f32(tdiscM), rot3, 0.16);
    gl.depthMask(true);
  }
}

// ── 교통(33-train4.js traffic) — 다른 흰수리 · Bell 을 실제 모형으로 그린다(장주비행 · 항로비행) ──
//   위치는 250ms 마다 나아가므로(trafficStep) 그 사이는 속도 · 기수로 앞질러 그려 매끄럽게 한다.
//   높이는 내 기체와 같은 셈 — 그려진 땅(과장 배율) + 그 자리의 AGL. 15km 밖은 그리지 않는다(밤 불빛 · 점은 29-env.js).
const TFC3D_MAX_M = 15000;
function tfc3dActive() { return typeof traffic !== 'undefined' && traffic.length > 0; }
// ── 공항 주기 기체 — 가까운 공항(내 기체 12km 안)의 활주로마다 옆 주기장에 고를 수 있는 기종을 차례로 세워 둔다
//   흰수리(KUH-1CG) · Bell 206 · R22 · CN-235 (로터 · 프로펠러 멈춤 · TCAS 에는 없다)
//   활주로 가운데에서 왼쪽으로(활주로 폭 반 + 110m) · 활주로를 따라 기체 크기만큼 띄워 넷 · 기수는 활주로 쪽
//   ENV '공항 주기 기체'(env.parked)로 끄고 켠다 · 내 기체가 서 있는 자리(40m 안)에는 두지 않는다
const PARKED_KM = 12, PARKED_OFF = 110;
// [기종, 활주로를 따라 가운데에서(m)] — 흰수리(로터 지름 14m) · Bell 206(10m) · R22(7.7m) · CN-235(날개폭 25.8m · 기수가 활주로 쪽이라 날개가 활주로를 따라 놓인다)
const PARKED_SLOTS = [['kuh', -70], ['b206', -30], ['r22', -2], ['cn235', 45]];
let _parkedKey = '', _parkedList = [];
function tfcParkedList() {
  if (typeof env !== 'undefined' && env.parked === false) return [];
  if (typeof RUNWAYS === 'undefined') return [];
  const near = [];
  for (const ap of RUNWAYS) {
    const r = ap.rwys && ap.rwys[0]; if (!r) continue;
    const la = (r.a[0] + r.b[0]) / 2, lo = (r.a[1] + r.b[1]) / 2;
    if (Math.hypot((la - S.lat) * 110.54, (lo - S.lon) * 111.32 * Math.cos(S.lat * D2R)) < PARKED_KM) near.push(ap);
  }
  const key = near.map(a => a.apt).join(',');
  if (key !== _parkedKey) {
    _parkedKey = key; _parkedList = [];
    near.forEach((ap, ai) => {
      const r = ap.rwys[0], kx = 111320 * Math.cos(r.a[0] * D2R), ky = 110540;
      const n = (r.b[0] - r.a[0]) * ky, e = (r.b[1] - r.a[1]) * kx, L = Math.hypot(n, e) || 1, u = { n: n / L, e: e / L }, lf = { n: u.e, e: -u.n };
      const off = (r.w || 45) / 2 + PARKED_OFF, la0 = (r.a[0] + r.b[0]) / 2, lo0 = (r.a[1] + r.b[1]) / 2;
      const hdgRwy = (Math.atan2(-lf.e, -lf.n) / D2R + 360) % 360;      // 활주로 쪽을 본다
      PARKED_SLOTS.forEach(([ac, along], j) => {
        const dn = lf.n * off + u.n * along, de = lf.e * off + u.e * along;
        _parkedList.push({ id: `${ap.apt}-${j}`, apt: ap.apt, ac, lat: la0 + dn / ky, lon: lo0 + de / kx, hdg: hdgRwy });
      });
    });
  }
  // 내 기체가 그 자리에 서 있으면(주기장에서 시작) 그 칸은 비운다
  return _parkedList.filter(p => Math.hypot((p.lat - S.lat) * 110540, (p.lon - S.lon) * 111320 * Math.cos(S.lat * D2R)) > 40);
}
const TFC3D_LAYER = {
  id: 'traffic-3d', type: 'custom', renderingMode: '3d',
  onAdd(map) { this.map = map; },
  render(gl, args) {
    const parked = (() => { try { return tfcParkedList(); } catch (e) { return []; } })();
    if (!tfc3dActive() && !parked.length) return;
    let h;
    try { h = _h3Init(gl); } catch (e) { _swallow(e); return; }
    const main = (args && args.defaultProjectionData && args.defaultProjectionData.mainMatrix)
              || (args && args.modelViewProjectionMatrix) || args;
    if (!main || main.length !== 16) return;
    // 주기 기체 — 그려진 땅 위(활주로 표고로 편 자리)에 · 로터 · 프로펠러는 멈춘 채(날개 자리만 조금씩 다르게)
    for (const p of parked) {
      let drawn = null; try { drawn = this.map.queryTerrainElevation([p.lon, p.lat]); } catch (e) { drawn = null; }
      const ty = H3_SPECS[p.ac] ? p.ac : 'kuh', SP = H3_SPECS[ty];
      try { _h3DrawHeli(h, _h3Set(h, ty), SP, main, { lon: p.lon, lat: p.lat, alt: Number.isFinite(drawn) ? Math.max(0, drawn) : 0, hdg: p.hdg, pit: 0, bnk: 0 }, (p.id.length * 0.7) % 1.5, 0, false); } catch (e) { _swallow(e); }
    }
    if (!tfc3dActive()) return;
    const now = performance.now();
    let k = 0; try { k = S.running ? (typeof simSpeed === 'number' ? simSpeed : 1) : 0; } catch (e) { k = 0; }
    const ahead = (typeof _tfcT !== 'undefined' && _tfcT) ? Math.min(1, (now - _tfcT) / 1000) * k : 0;   // 지난 걸음 뒤로 흐른 시뮬 초
    const sec = now / 1000, ex = (typeof MAP3D_EXAG === 'number' && MAP3D_EXAG > 0) ? MAP3D_EXAG : 1;
    for (const t of traffic) {
      const d = ahead * t.spd / 3600, hr = t.hdg * D2R;                // NM
      const lat = t.lat + d * Math.cos(hr) / 60, lon = t.lon + d * Math.sin(hr) / 60 / Math.cos(t.lat * D2R);
      const dn = (lat - S.lat) * 110540, de = (lon - S.lon) * 111320 * Math.cos(S.lat * D2R);
      if (Math.hypot(dn, de) > TFC3D_MAX_M) continue;
      let drawn = null; try { drawn = this.map.queryTerrainElevation([lon, lat]); } catch (e) { drawn = null; }
      if (!Number.isFinite(drawn)) drawn = 0;
      const phys = Math.max(0, drawn / ex), altM = (t.alt + (t.vs || 0) * ahead / 60) * 0.3048;
      const alt = Math.max(drawn, drawn + (altM - phys));
      const ty = H3_SPECS[t.ac] ? t.ac : 'kuh', SP = H3_SPECS[ty];
      const ph = (sec * SP.rps * 2 * Math.PI + t.id) % (2 * Math.PI), tph = (sec * HELI3D_TAIL_RPS * 2 * Math.PI) % (2 * Math.PI);
      try { _h3DrawHeli(h, _h3Set(h, ty), SP, main, { lon, lat, alt, hdg: t.hdg, pit: t.pit || 0, bnk: t.bnk || 0 }, ph, tph, true); } catch (e) { _swallow(e); }
    }
  },
};
// 3D 지도가 뜨면(04-map.js 의 load) 한 번 얹는다
function heli3dAddTo(map) {
  if (!map) return;
  if (!map.getLayer('heli-3d')) try { map.addLayer(Object.assign({}, HELI3D_LAYER)); } catch (e) { console.warn('[3D] heli layer:', e); }
  if (!map.getLayer('traffic-3d')) try { map.addLayer(Object.assign({}, TFC3D_LAYER)); } catch (e) { console.warn('[3D] traffic layer:', e); }
}
// 화면에 보이는 모형의 길이(px) — 너무 작으면 삼각형 표식을 같이 띄운다
function heli3dScreenLen(map) {
  map = map || _ml3d;
  try {
    const h = S.hdg * D2R, half = HELI3D_LEN / 2, cl = Math.cos(S.lat * D2R);
    const at = d => [S.lon + d * Math.sin(h) / (111320 * cl), S.lat + d * Math.cos(h) / 111320];
    const a = map.project(at(half)), b = map.project(at(-half));
    return Math.hypot(a.x - b.x, a.y - b.y);
  } catch (e) { return 0; }
}
// 매 프레임(04-map.js _update3dMarker) — 모형이 화면에 있으면 다시 그리게 한다
// (기체가 움직이거나 로터가 도는 동안 지도 카메라가 가만히 있어도 그림이 따라오게)
function heli3dTick() {
  // 교통 모형이 날고 있으면 매 프레임 다시 그린다(내 모형이 안 보이는 1인칭 · 조종석에서도)
  try { if (tfc3dActive() && S.running && _map3dShown()) { _ml3d.triggerRepaint(); return; } } catch (e) { _swallow(e); }
  if (!heli3dShown() || !_map3dShown()) return;
  const sim = ((typeof simModeOn !== 'undefined') && simModeOn) || simExtView;
  let blink = false; try { blink = extLightState().blink; } catch (e) { _swallow(e); }   // 멈춰 있어도 깜빡이는 등은 그린다
  if (!(S.running || gpsMode || _fdrPlaying || sim || blink)) return;
  // 화면 밖에 있으면 다시 그릴 까닭이 없다(지도를 손으로 옮겨 다른 곳을 볼 때)
  if (!sim) {
    try {
      const p = _ml3d.project([S.lon, S.lat]), c = _ml3d.getContainer();
      if (p.x < -200 || p.y < -200 || p.x > c.clientWidth + 200 || p.y > c.clientHeight + 200) return;
    } catch (e) { _swallow(e); }
  }
  try { _ml3d.triggerRepaint(); } catch (e) { _swallow(e); }
}

// ── SIM 외부 시점 ──
// 뒤에서 따라가며 내 헬기를 본다. 시야 둘러보기(B0 + 햇)는 헬기를 축으로 카메라를 돌린다
// — ◀▶ 로 둘레를 돌고 ▲▼ 로 위아래로 오르내린다. 놓으면 다시 뒤로 돌아온다.
let simExtView = false;
const EXT_DIST = HELI3D_LEN * 2;     // 헬기 가운데까지의 거리(m) — 전장의 두 배(가로로 넓은 창)
const EXT_SPAN = HELI3D_LEN * 2.2;     // 화면 가로에 들어올 폭(m) — 좁은(세로로 긴) 창이면 그만큼 물러선다
const EXT_ELEV = 12;     // 내려다보는 각(°)
const EXT_TGT_Z = H3_B206 ? 1.4 : 2.5;   // 바라보는 곳 — 바닥에서 2.5m(동체 가운데)
let _extFloor = null, _extFloorT = 0;
// 외부 시점 카메라 조작(3D 창 EXT 아래 버튼) — 헬기를 축으로 1° 씩 돌고(◀▶), 위아래(▲▼),
// 거리(− 가까이 · + 멀리), DEFAULT(뒤에서 기본 거리·각). 누르고 있으면 이어 간다.
const EXT_ZOOM_STEP = 1.1, EXT_ZOOM_MIN = 0.5, EXT_ZOOM_MAX = 25;
let extCam = { yaw: 0, elev: 0, zoom: 1 };
// 둘레 · 높이 · 거리를 기억한다 — 다음에 EXT 를 켜도 그 자리에서(DEFAULT 로 지운다)
try { const v = JSON.parse(localStorage.getItem('extCam') || 'null'); if (v && [v.yaw, v.elev, v.zoom].every(Number.isFinite)) extCam = { yaw: v.yaw, elev: v.elev, zoom: Math.max(0.5, Math.min(25, v.zoom)) }; } catch (e) { _swallow(e); }
function _extCamSave() { try { localStorage.setItem('extCam', JSON.stringify(extCam)); } catch (e) { _swallow(e); } }
function extCamStep(dir) {
  if (dir === 'L') extCam.yaw = normAS(extCam.yaw - 1);
  else if (dir === 'R') extCam.yaw = normAS(extCam.yaw + 1);
  else if (dir === 'U') extCam.elev = Math.min(85 - EXT_ELEV, extCam.elev + 1);
  else if (dir === 'D') extCam.elev = Math.max(-5 - EXT_ELEV, extCam.elev - 1);
  else if (dir === 'IN') extCam.zoom = Math.max(EXT_ZOOM_MIN, extCam.zoom / EXT_ZOOM_STEP);
  else if (dir === 'OUT') extCam.zoom = Math.min(EXT_ZOOM_MAX, extCam.zoom * EXT_ZOOM_STEP);
  try { if (_ml3d) _applyFollow(); } catch (e) { _swallow(e); }
  updateExtCamInfo();
}
function extCamDefault() { extCam = { yaw: 0, elev: 0, zoom: 1 }; _extCamSave(); try { if (_ml3d) _applyFollow(); } catch (e) { _swallow(e); } updateExtCamInfo(); }
let _extHoldT = null, _extHoldI = null;
function extCamHold(dir) {
  extCamStop();
  extCamStep(dir);
  _extHoldT = setTimeout(() => { _extHoldI = setInterval(() => extCamStep(dir), 50); }, 350);
}
function extCamStop() {
  if (_extHoldT) { clearTimeout(_extHoldT); _extHoldT = null; }
  if (_extHoldI) { clearInterval(_extHoldI); _extHoldI = null; }
}
function updateExtCamInfo() {
  _extCamSave();
  const el = document.getElementById('extcam-info');
  if (el) el.textContent = `${Math.round((extCam.yaw + 360) % 360)}° · ${EXT_ELEV + extCam.elev}° · ×${extCam.zoom.toFixed(1)}`;
}
document.addEventListener('pointerup', extCamStop);
document.addEventListener('pointercancel', extCamStop);   // 외부 시점 카메라의 바닥(그려진 땅 + 3m, 걸러서)
// ── 1인칭 ⇄ 외부 시점 전환 효과 ── 같은 시선에서 뒤로 쑥 물러나며 헬기가 앞으로 나오고(→ EXT),
// 거꾸로 헬기 조종석으로 쑥 빨려 들어간다(→ 1인칭). 시점(simExtView)은 곧바로 바뀌고, 카메라만
// SIM_CAM_TX_MS 동안 두 자리 사이를 부드럽게 옮긴다(05-gps.js _ml3dSimCamera).
const SIM_CAM_TX_MS = 900;
let simCamTx = null;            // { toExt, t0 }
function simCamTxK() {
  if (!simCamTx) return 1;
  const x = Math.min(1, (performance.now() - simCamTx.t0) / SIM_CAM_TX_MS);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;   // 천천히 시작해 천천히 멎는다
}
function _simCamTxStart(toExt) {
  if (!(((typeof simModeOn !== 'undefined' && simModeOn) || ckCamOn()) && _ml3d && (typeof _map3dShown !== 'function' || _map3dShown()))) { simCamTx = null; return; }
  simCamTx = { toExt, t0: performance.now() };
  const tick = () => {
    if (!simCamTx) return;
    try { _applyFollow(); } catch (e) { _swallow(e); }
    if (performance.now() - simCamTx.t0 >= SIM_CAM_TX_MS) {
      simCamTx = null;
      try { syncChinView(); } catch (e) { _swallow(e); }          // 조종석에 들어선 뒤에 기수
      try { _applyFollow(); } catch (e) { _swallow(e); }
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function toggleExtView(on) {
  const was = simExtView;
  simExtView = (typeof on === 'boolean') ? on : !simExtView;
  if (simExtView !== was) _simCamTxStart(simExtView);
  // SIM 밖에서도 쓴다(절차 훈련판 · AFCS 로 나는 비행) — 카메라가 헬기를 따라가야 하므로 추종을 켠다
  try { if (simExtView && typeof followMode !== 'undefined' && !followMode && typeof toggleFollow === 'function') toggleFollow(); } catch (e) { _swallow(e); }
  try { if (typeof simLookReset === 'function') simLookReset(); } catch (e) { _swallow(e); }
  try { syncChinView(); } catch (e) { _swallow(e); }
  try { if (typeof pfdOverlaySync === 'function') pfdOverlaySync(); } catch (e) { _swallow(e); }
  try { if (_ml3d) _ml3d.triggerRepaint(); } catch (e) { _swallow(e); }
  requestAnimationFrame(() => { try { if (_ml3d) _applyFollow(); } catch (e) { _swallow(e); } });
}
function heli3dExtCamera() {
  if (!_ml3d) return;
  try { if (_ml3d.getCenterClampedToGround && _ml3d.getCenterClampedToGround()) _ml3d.setCenterClampedToGround(false); }
  catch (e) { _swallow(e); }
  const p = heli3dExtPose();
  if (!p) return;
  try { _ml3d.jumpTo(_ml3dCamOptions(p.lon, p.lat, p.alt, p.bearing, p.pitch, p.roll, p.dist)); }
  catch (e) { _swallow(e); }
}
// 외부 시점 카메라 자리·방향(헬기 뒤 조금 위에서 헬기를 겨눈다) — 시점 전환 효과도 쓴다
function heli3dExtPose() {
  if (!_ml3d) return null;
  const pose = heli3dPose();
  _h3PoseNow = { t: performance.now(), pose };
  let look = { yaw: 0, pitch: 0 };
  try { if (typeof simLookStep === 'function') look = simLookStep(); } catch (e) { _swallow(e); }
  const az = normA(pose.hdg + look.yaw + extCam.yaw);
  let el = Math.max(-5, Math.min(85, EXT_ELEV + extCam.elev - look.pitch));   // 햇 ▲ = 올려다본다(카메라가 내려간다)
  const tgtAlt = pose.alt + EXT_TGT_Z;
  // 창의 가로 시야각으로 거리를 정한다 — 헬기 전체(와 앞뒤 여유)가 가로에 들어오게
  const box = _ml3d.getContainer();
  let fov = 36.87;
  try { if (Number.isFinite(_ml3d.transform.fov)) fov = _ml3d.transform.fov; } catch (e) { _swallow(e); }
  const hHalf = Math.atan(Math.tan(fov / 2 * D2R) * (box.clientWidth || 1) / (box.clientHeight || 1));
  const R = Math.max(EXT_DIST, EXT_SPAN / 2 / Math.tan(hHalf)) * extCam.zoom;
  let horiz = R * Math.cos(el * D2R), up = R * Math.sin(el * D2R);
  const cl = Math.cos(pose.lat * D2R);
  const camLon = pose.lon - horiz * Math.sin(az * D2R) / (111320 * cl);
  const camLat = pose.lat - horiz * Math.cos(az * D2R) / 111320;
  // 카메라가 땅(그려진 지형) 아래로 들어가지 않게 — 그만큼 들어 올리고 다시 헬기를 겨눈다.
  // 그 바닥은 부드럽게 따라간다(능선을 넘는 순간 카메라가 덜컥 뛰지 않게 — 오를 때는
  // 빨리, 내릴 때는 천천히).
  let gnd = null;
  try { gnd = _ml3d.queryTerrainElevation([camLon, camLat]); } catch (e) { gnd = null; }
  const now = performance.now();
  const dt = _extFloorT ? Math.min(0.25, (now - _extFloorT) / 1000) : 0;
  _extFloorT = now;
  const fTgt = Number.isFinite(gnd) ? gnd + 3 : -Infinity;
  if (_extFloor === null || !Number.isFinite(_extFloor) || !(dt > 0) || !Number.isFinite(fTgt)) _extFloor = fTgt;
  else _extFloor += (fTgt - _extFloor) * Math.min(1, dt / (fTgt > _extFloor ? 0.25 : 1.0));
  let camAlt = tgtAlt + up;
  if (Number.isFinite(_extFloor) && camAlt < _extFloor) {
    camAlt = _extFloor;
    el = Math.atan2(camAlt - tgtAlt, horiz) / D2R;
  }
  const dist = Math.hypot(horiz, camAlt - tgtAlt);
  const pitch = Math.max(0, Math.min(180, 90 - el));
  return { lon: camLon, lat: camLat, alt: camAlt, bearing: az, pitch, roll: 0, dist };
}

// ── 1인칭의 기수(nose) ──
// 조종석에서 앞을 보면 앞유리 아래 가운데로 내 헬기의 기수가 보인다. 1인칭 화면 아래
// 가운데에 높이 1/10 만큼 그린다(index.html #sim-nose). 기수는 기체에 붙어 있으므로
// 자세·뱅크가 바뀌어도 화면에서 그 자리 그대로다(카메라가 기체와 함께 기운다).
// 둘러보기(B0 + 햇)로 고개를 돌리면 그만큼 화면 밖으로 비켜 간다.
function heli3dNoseSync(look) {
  const el = document.getElementById('sim-nose');
  if (!el) return;
  const want = _ckFirst() && !!_ml3d && (typeof _map3dShown !== 'function' || _map3dShown());
  const ck = want && ckpitWanted();                       // 조종석 패널이 덮으면 기수는 감춘다(패널 아래에 가려 보이지 않는다)
  const showNose = want && !ck;
  if (el.classList.contains('show') !== showNose) el.classList.toggle('show', showNose);
  if (!want) { ckpitSync(null); return; }
  const H = (_ml3d && _ml3d.getContainer().clientHeight) || 600;
  let fov = 36.87;
  try { if (Number.isFinite(_ml3d.transform.fov)) fov = _ml3d.transform.fov; } catch (e) { _swallow(e); }
  const ppd = H / fov;                                    // 1° 가 화면에서 몇 px
  const dx = -((look && look.yaw) || 0) * ppd, dy = ((look && look.pitch) || 0) * ppd;
  const tf = `translate(calc(-50% + ${dx.toFixed(1)}px), ${dy.toFixed(1)}px)`;
  if (el.style.transform !== tf) el.style.transform = tf;
  ckpitSync(`translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`);
}

// ── 조종석 패널(1인칭 · SIM) ── 3D 화면 아래쪽에 흰수리 조종석(차양 · MFD 넷 · 가운데 콘솔 · 사이클릭 ·
// 앞유리 틀)을 겹쳐 그린다. 3D 창의 '조종석' 버튼으로 켜고 끈다(이 기기에 적어 둔다). 외부 시점(EXT)·시점이
// 바뀌는 동안은 숨기고, 시야를 둘러보면(B0 + 햇) 기수처럼 함께 움직인다(heli3dNoseSync).
// 바닥 쪽은 비워 두어 땅이 보이고, CHIN 창은 패널 아래(발밑) 좌·우로 줄여 내린다. MFD 넷은 살아 있는 화면이다 —
// 왼쪽부터 PFD(03-pfd.js drawPfdTo) · CDU Aircraft Systems 에서 고른 SYSTEM 화면(18-system.js sysDrawTo ·
// sysPage — Map 이면 그 큰 칸에 지도) · 움직이는 지도(기수 위 · ckMapDraw) · 부조종사 PFD.
// 스크린을 뺀 틀·구조는 반투명이라 그 너머 바깥이 비쳐 보인다(index.html #sim-ckpit svg).
// 그림 좌표는 1600×900(화면을 가득 채워 늘린다).
const CKPIT_PREF = 'ckpitOv';
let ckpitOn = false;
try { ckpitOn = localStorage.getItem(CKPIT_PREF) === '1'; } catch (e) { _swallow(e); }
// MFD 화면 자리(그림 좌표) — 테두리 안쪽
// Bell 206(00-aircraft.js) — 화면 넷 대신 가운데 아날로그 계기판 하나(25-b206panel.js · 1000×600 비율)
// CN-235(43-cn235panel.js) — 글레어실드(경고 · 오토파일럿) · LH 계기판 · 가운데 계기판 · 지도(오른쪽 — 부조종사 MFD 자리)
const CKPIT_SCR = (typeof acIs === 'function' && acIs('cn235')) ? [
  // AOM 조종석 전체 그림 배치 — 위 C/B 판 · 오버헤드 · 글레어실드(경고판) · LH · 가운데 · RH 계기판 · 페데스탈 · 좌우 콘솔
  { k: 'cnG', x: 260, y: 412, w: 1080, h: 80 },
  { k: 'cnB', x: 500, y: 0, w: 600, h: 66 },        // 위 차단기 판
  { k: 'cnO', x: 590, y: 66, w: 420, h: 100 },       // 오버헤드
  { k: 'cnL', x: 260, y: 494, w: 386, h: 196 },      // LH 계기판
  { k: 'cnC', x: 650, y: 494, w: 300, h: 196 },      // 가운데 계기판
  { k: 'cnRH', x: 954, y: 494, w: 386, h: 196 },     // RH 계기판(부조종사)
  { k: 'cnP', x: 652, y: 694, w: 296, h: 206 },      // 페데스탈
  { k: 'cnSL', x: 110, y: 706, w: 220, h: 150 },     // LH 콘솔
  { k: 'cnSR', x: 1272, y: 706, w: 200, h: 150 },    // RH 콘솔
  // 작은 칸(오른쪽 위) — FMS · RTU · W&B · 누르면 크게(43-cn235panel.js CN_SCREENS) · CDU 는 그 옆(CKPIT_CDU)
  { k: 'cnF', x: 1110, y: 8, w: 44, h: 80 }, { k: 'cnR', x: 1158, y: 8, w: 44, h: 80 }, { k: 'cnW', x: 1206, y: 8, w: 44, h: 80 },
] : (typeof acIs === 'function' && acIs('b206')) ? [
  { k: 'b206', x: 550, y: 492, w: 500, h: 300 },
] : [
  { k: 'pfd', x: 229, y: 580, w: 242, h: 146 },    // PFD
  { k: 'sys', x: 527, y: 580, w: 242, h: 146 },    // CDU 가 고른 SYSTEM 화면
  { k: 'map', x: 831, y: 580, w: 242, h: 146 },    // 지도
  { k: 'pfd', x: 1129, y: 580, w: 242, h: 146 },   // 부조종사 PFD
];
// 조종석 안의 작은 콘솔 자리(그림 좌표) — 상부(위 가운데 · 앞유리 기둥 위) · 하부(아래 가운데 · 화면 아래로 넘친다)
const CKPIT_CON = {
  ovhd: { x: 700, y: 10, w: 200, h: 250, name: 'UPPER CONSOLE' },
  lcon: { x: 708, y: 798, w: 184, h: 258, name: 'LOWER CONSOLE' },
};
if (typeof acScrOk === 'function' && !acScrOk('ovhd')) delete CKPIT_CON.ovhd;   // Bell 206 — 상부 콘솔이 없다
if (typeof acIs === 'function' && acIs('cn235')) delete CKPIT_CON.lcon;            // CN-235 — 흰수리 하부 콘솔 대신 페데스탈 창(43-cn235panel.js)
// CDU — 하부 콘솔 오른쪽 칸(3D 단독 화면에서 07-sim.js syncCduOverlay 가 CDU 를 넣는다).
// 다른 화면처럼 누르면 크게 띄워(팝아웃 — 오른쪽 버튼 줄 바로 옆) 조작한다.
const CKPIT_CDU = (typeof acIs === 'function' && acIs('cn235')) ? { x: 1254, y: 8, w: 48, h: 80 } : { x: 888, y: 798, w: 90, h: 146 };
function ckpitCduSlot() {
  if (typeof acScrOk === 'function' && !acScrOk('cdu')) return null;            // Bell 206 — CDU 가 없다
  if (ckConPop === 'cdu' && _ck3dVisible()) return _ckPopEl('cdu');
  return ckpitWanted() ? (_ckpitEl(), document.getElementById('ck-mini-cdu')) : null;
}
// 팝아웃 층 — 3D 지도(#map3d) 안이 아니라 그 바로 뒤에 3D 지도 칸에 꼭 맞춘 층(#ck-layer)에 둔다.
// 3D 지도 안에서는 브라우저가 누른 자리를 엉뚱한 요소로 잡는 일이 있다(작게 줄인 화면의 버튼이 바뀌어 눌림).
function _ckLayer() {
  const d3 = document.getElementById('map3d');
  if (!d3) return null;
  let L = document.getElementById('ck-layer');
  if (!L) { L = document.createElement('div'); L.id = 'ck-layer'; }
  if (L.parentElement !== d3.parentElement) d3.after(L);
  const st = { left: d3.offsetLeft + 'px', top: d3.offsetTop + 'px', width: d3.offsetWidth + 'px', height: d3.offsetHeight + 'px' };
  for (const k in st) if (L.style[k] !== st[k]) L.style[k] = st[k];
  return L;
}
// 화면마다 가로/세로 비율 — 팝아웃 칸을 그 비율로 3D 화면 안에 가득(오른쪽 버튼 줄은 비켜) 맞춘다
const CKPIT_POP_AR = { ovhd: 1000 / 1240, lcon: 1000 / 1400, pfd: 1.2, sysp: 1000 / 630, map: 1.3, cdu: 354 / 567 };
// 팝아웃 크기 — 창 막대의 − · + 로 10% 씩(50~100% · 오른쪽 버튼 줄에 붙은 채) · 컬렉티브 · 사이클릭 창도 함께(35-kuhgrip.js)
let ckPopK = 1;
try { const v = parseFloat(localStorage.getItem('ckPopK')); if (v >= 0.5 && v <= 1) ckPopK = v; } catch (e) { _swallow(e); }
function ckPopScale(d) {
  ckPopK = Math.max(0.5, Math.min(1, Math.round((ckPopK + 0.1 * (Number(d) || 0)) * 10) / 10));
  try { localStorage.setItem('ckPopK', String(ckPopK)); } catch (e) { _swallow(e); }
  try { _ckPopFit(); } catch (e) { _swallow(e); }
  try { if (typeof _kgPopSync === 'function') _kgPopSync(); } catch (e) { _swallow(e); }
}
function _ckPopFit() {
  const p = document.getElementById('ck-pop'), L = document.getElementById('ck-layer');
  if (!p || !L || !p.classList.contains('show')) return;
  const W = L.clientWidth, H = L.clientHeight, bar = 28, a = CKPIT_POP_AR[p.dataset.k] || 0.75;
  if (!(W > 0 && H > 0)) return;
  // 오른쪽 3D 버튼 줄(#ctl3d) 바로 왼쪽에 바짝 붙인다(틈 4px) — 줄이 안 보이면 오른쪽 130px 을 비킨다
  const lr = L.getBoundingClientRect(), btn = document.getElementById('ctl3d');
  const br = btn && btn.offsetWidth > 0 ? btn.getBoundingClientRect() : null;
  const room = br ? Math.min(W - 4, br.left - lr.left - 4) : W - 130;
  const w = Math.max(160, Math.min(room - 6, (H * 0.96 - bar) * a * ckPopK)), h = w / a + bar;
  const st = { width: Math.round(w) + 'px', height: Math.round(h) + 'px',
               left: Math.round(Math.max(6, room - w)) + 'px', top: Math.round(Math.max(4, (H - h) / 2)) + 'px' };
  for (const k in st) if (p.style[k] !== st[k]) p.style[k] = st[k];
}
// 콘솔 팝아웃 — LowerC · UpperC 버튼(또는 작은 콘솔을 누르면)으로 3D 화면 가운데에 크게 띄워 조작한다
let ckConPop = null;          // 'lcon' | 'ovhd' | null
function _ck3dVisible() {
  return (((typeof simModeOn !== 'undefined') && simModeOn) || ckCamOn()) && !!_ml3d && (typeof _map3dShown !== 'function' || _map3dShown());
}
// 팝아웃으로 띄울 수 있는 화면 — 콘솔 둘 + MFD 를 누르면 그 화면(PFD · SYSTEM · 2D 지도)을 크게(실제 창 그대로라 조작된다)
const CKPIT_POP = { ovhd: 'UPPER CONSOLE', lcon: 'LOWER CONSOLE', pfd: 'PFD', sysp: 'SYSTEM', map: 'MAP', cdu: 'CDU' };
// 2D 지도는 3D 지도가 그 안에 겹쳐 있지 않을 때만(3D 를 제 창으로 쓸 때) 옮길 수 있다
function _ckPopOk(k) {
  if (k === 'cdu') { try { return cduOvAvail(); } catch (e) { return false; } }   // CDU 는 3D 단독 화면에서(07-sim.js)
  if (k !== 'map') return true;
  const mw = document.getElementById('map-wrap'), d3 = document.getElementById('map3d');
  return !!mw && !!d3 && !mw.contains(d3);
}
// 07-sim.js applyPanels 가 화면(#ovhd-wrap · #lcon-wrap · #pfd-wrap · #sysp-wrap · #map-wrap)을 둘 그릇을 물을 때
//   ph: 'pop'(팝아웃) · 'mini'(조종석 안 — 콘솔만)
function ckpitConsoleHost(k, ph) {
  if (k === 'cdu') return null;                           // CDU 는 07-sim.js syncCduOverlay 가 ckpitCduSlot 으로 옮긴다
  // PFD 팝아웃 — FCP 아래 칸에 2D 지도(MAP 창 그대로 · 타일 그림이라 캔버스를 더 만들지 않는다)
  if (ph === 'pop') return ckConPop === k && CKPIT_POP[k] && _ck3dVisible() && _ckPopOk(k) ? _ckPopEl(k) : null;
  if (!CKPIT_CON[k]) return null;
  if (ph === 'mini') return ckpitWanted() ? document.getElementById('ck-mini-' + k) : null;
  return null;
}
function _ckPopEl(k) {
  const Ly = _ckLayer();
  if (!Ly) return null;
  let p = document.getElementById('ck-pop');
  if (!p) {
    p = document.createElement('div');
    p.id = 'ck-pop';
    p.innerHTML = '<div class="ck-pop-bar"><span id="ck-pop-title"></span>' +
      '<span class="ck-pop-sz"><button class="sim-btn" data-act="ckPopScale" data-arg="[-1]" title="창 줄이기">−</button><button class="sim-btn" data-act="ckPopScale" data-arg="[1]" title="창 키우기">+</button></span>' +
      '<button class="sim-btn" data-act="toggleConsolePop" data-arg="[null]" title="닫기">✕</button></div><div id="ck-pop-host"></div>';
  }
  if (p.parentElement !== Ly) Ly.appendChild(p);
  if (!document.getElementById('ck-pop-mapslot')) {
    const m = document.createElement('div'); m.id = 'ck-pop-mapslot';
    document.getElementById('ck-pop-host').appendChild(m);
  }
  const t = document.getElementById('ck-pop-title');
  if (t && t.textContent !== CKPIT_POP[k]) t.textContent = CKPIT_POP[k];
  p.dataset.k = k;
  return document.getElementById('ck-pop-host');
}
function _ckPopSync() {
  const p = document.getElementById('ck-pop');
  const on = !!ckConPop && _ck3dVisible();
  // PFD 팝아웃은 PFD 창 그대로(계기 위 · 소프트키 · FCP 아래) — 종전의 옆으로 편 배치(fcp-side)와 지도 칸은 쓰지 않는다
  const pw = document.getElementById('pfd-wrap'), side = false;
  if (pw && pw.classList.contains('fcp-side') !== side) { pw.classList.toggle('fcp-side', side); try { resizePFD(); } catch (e) { _swallow(e); } }
  if (p) { p.classList.toggle('show', on); if (on) { _ckLayer(); _ckPopFit(); } }
  const sim = ((typeof simModeOn !== 'undefined') && simModeOn) || ckCamOn();
  for (const [k, id] of [['lcon', 'lconc-btn'], ['ovhd', 'upperc-btn']]) {
    const b = document.getElementById(id);
    if (!b) continue;
    if (b.classList.contains('show') !== sim) b.classList.toggle('show', sim);
    if (b.classList.contains('on') !== (on && ckConPop === k)) b.classList.toggle('on', on && ckConPop === k);
  }
}
function toggleConsolePop(k) {
  if (k && !_ckPopOk(k)) {
    try { uiToast(k === 'cdu' ? 'CDU 팝아웃은 Cockpit Mode 화면에서 됩니다' : '지도 팝아웃은 3D 를 제 창(3D 탭 · Cockpit Mode)으로 쓸 때 됩니다', '', 2500); } catch (e) { _swallow(e); }
    return;
  }
  ckConPop = (k && ckConPop !== k && CKPIT_POP[k]) ? k : null;
  // 2D 지도를 3D 화면에 겹쳐 둔 것(MAP ON · 07-sim.js)은 끄고 지도를 팝아웃으로 옮긴다
  if (ckConPop === 'map' || ckConPop === 'pfd') { try { if (typeof mapOvOn !== 'undefined' && mapOvOn) { mapOvOn = false; syncMapOverlay(); } } catch (e) { _swallow(e); } }
  if (ckConPop) _ckPopEl(ckConPop);
  _ckPopSync();
  try { applyPanels(); } catch (e) { _swallow(e); }
  try { syncCduOverlay(); } catch (e) { _swallow(e); }   // CDU — 팝아웃 ↔ 하부 콘솔 오른쪽 칸
  setTimeout(() => { try { leafMap.invalidateSize(); } catch (e) { _swallow(e); } }, 60);
}
// MFD 를 누르면 띄울 화면
const CKPIT_SCR_POP = { pfd: 'pfd', sys: 'sysp', map: 'map', b206: 'pfd', cnG: 'cnglr', cnL: 'pfd', cnRH: 'pfd', cnC: 'cnctr', cnO: 'cnovhd',
  cnF: 'cnfms', cnR: 'cnrtu', cnP: 'cnped', cnSL: 'cncons', cnSR: 'cncons', cnB: 'cncb', cnW: 'cnwb' };
const CKPIT_CN_PAGE = { cnG: 'GLR', cnL: 'LH', cnRH: 'LH', cnC: 'CTR', cnO: 'OVHD', cnF: 'FMS', cnR: 'RTU', cnP: 'PED', cnSL: 'CONSL', cnSR: 'CONSR', cnB: 'CB', cnW: 'PERF' };
// Bell 206 조종석 틀 — 가운데 앞유리 기둥 · 좌우 문 기둥 · 계기판 덮개(검은 테) · 가운데 받침(페데스탈) · 사이클릭(오른쪽 = 기장석)
function _ckpitSvgB206() {
  const s = CKPIT_SCR[0], x = s.x - 18, y = s.y - 18, w = s.w + 36, h = s.h + 30;
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ck-post" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0f1012"/><stop offset="0.5" stop-color="#2b2e32"/><stop offset="1" stop-color="#0f1012"/></linearGradient>
    <linearGradient id="ck-grip" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#16181a"/><stop offset="0.45" stop-color="#3b3f44"/><stop offset="1" stop-color="#121315"/></linearGradient>
    <linearGradient id="ck-floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a2c2f"/><stop offset="1" stop-color="#151617"/></linearGradient>
  </defs>
  <path d="M0 0 H1600 V18 Q800 30 0 18 Z" fill="#141518"/>
  <path d="M788 0 H812 L816 ${y} H784 Z" fill="url(#ck-post)"/>
  <path d="M0 120 L0 230 L250 640 L300 610 Z" fill="url(#ck-post)"/>
  <path d="M1600 120 L1600 230 L1350 640 L1300 610 Z" fill="url(#ck-post)"/>
  <!-- 계기판 덮개(검은 테 · 위가 둥글다) -->
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#0d0e10" stroke="#000" stroke-width="3"/>
  <!-- 가운데 받침(페데스탈) — 아래 콘솔 · CDU 자리로 이어진다 -->
  <path d="M700 ${y + h} H900 L912 900 H688 Z" fill="url(#ck-floor)" stroke="#0a0b0c" stroke-width="2"/>
  <!-- 사이클릭(왼쪽 · 오른쪽) -->
  <g><path d="M418 900 C418 868 400 852 404 826" stroke="url(#ck-grip)" stroke-width="26" fill="none" stroke-linecap="round"/>
     <path d="M372 808 C372 788 440 784 446 806 C450 822 436 834 404 834 C380 834 372 824 372 808 Z" fill="url(#ck-grip)" stroke="#0a0b0c" stroke-width="2"/>
     <circle cx="430" cy="800" r="5" fill="#b01818"/></g>
  <g><path d="M1182 900 C1182 868 1200 852 1196 826" stroke="url(#ck-grip)" stroke-width="26" fill="none" stroke-linecap="round"/>
     <path d="M1228 808 C1228 788 1160 784 1154 806 C1150 822 1164 834 1196 834 C1220 834 1228 824 1228 808 Z" fill="url(#ck-grip)" stroke="#0a0b0c" stroke-width="2"/>
     <circle cx="1170" cy="800" r="5" fill="#b01818"/></g>
</svg>`;
}
// CN-235 조종석 틀(AOM 그림 1-1-7) — 앞유리 일곱 장 · 기둥 · 글레어실드 · 페데스탈 · 조종간(양쪽 요크 · CN235 표)
function _ckpitSvgCN235() {
  const yoke = (cx, flip) => `<g transform="translate(${cx} 842) scale(${flip ? -1 : 1} 1)">
    <path d="M-120 -40 C-130 -90 -96 -110 -78 -84 L-66 -30 C-40 -6 40 -6 66 -30 L78 -84 C96 -110 130 -90 120 -40 C112 10 60 40 0 42 C-60 40 -112 10 -120 -40 Z" fill="url(#ck-yoke)" stroke="#555b60" stroke-width="2"/>
    <rect x="-44" y="-24" width="88" height="70" rx="12" fill="#a9aeb2" stroke="#666" stroke-width="2"/>
    <circle cx="-14" cy="-4" r="9" fill="#ddd" stroke="#777"/><circle cx="14" cy="-4" r="9" fill="#ddd" stroke="#777"/>
    <text x="0" y="30" font-size="16" font-weight="bold" font-style="italic" text-anchor="middle" fill="#fff" ${flip ? 'transform="scale(-1 1)"' : ''}>CN235</text>
    <circle cx="-92" cy="-70" r="6" fill="#c81c1c"/><circle cx="-80" cy="-58" r="6" fill="#c81c1c"/><rect x="-108" y="-92" width="22" height="12" rx="3" fill="#444"/></g>`;
  // AOM 조종석 그림 — 앞유리 기둥 · 글레어실드 · 계기판 바탕(하늘빛 회색) · 페데스탈 · 좌우 콘솔(비스듬한 판)
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ck-post" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#d9dcde"/><stop offset="0.5" stop-color="#f2f3f4"/><stop offset="1" stop-color="#c9ccce"/></linearGradient>
    <linearGradient id="ck-glare" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6c7176"/><stop offset="1" stop-color="#3e4246"/></linearGradient>
    <linearGradient id="ck-yoke" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c3c7ca"/><stop offset="1" stop-color="#7d8287"/></linearGradient>
  </defs>
  <path d="M0 0 H1600 V30 Q800 54 0 30 Z" fill="#e4e6e8"/>
  <path d="M480 0 H1120 L1020 172 H580 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="3"/>
  <path d="M572 160 H598 L640 412 H604 Z" fill="url(#ck-post)"/><path d="M1028 160 H1002 L960 412 H996 Z" fill="url(#ck-post)"/>
  <path d="M300 30 L330 30 L366 412 L328 412 Z" fill="url(#ck-post)"/><path d="M1300 30 L1270 30 L1234 412 L1272 412 Z" fill="url(#ck-post)"/>
  <path d="M0 150 L0 250 L170 560 L214 540 L110 220 Z" fill="url(#ck-post)"/><path d="M1600 150 L1600 250 L1430 560 L1386 540 L1490 220 Z" fill="url(#ck-post)"/>
  <path d="M240 420 Q300 400 360 398 H1240 Q1300 400 1360 420 V496 H240 Z" fill="url(#ck-glare)" stroke="#2a2d30" stroke-width="2"/>
  <path d="M250 492 H1350 V694 H250 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="2"/>
  <path d="M640 690 H960 V900 H640 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="2"/>
  <path d="M60 760 L210 692 H350 L340 866 L96 870 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="2"/>
  <path d="M1540 760 L1420 692 H1262 L1272 866 L1500 870 Z" fill="#97aab1" stroke="#6d7f86" stroke-width="2"/>

</svg>`;
}
function _ckpitSvg() {
  if (CKPIT_SCR[0].k === 'cnG') return _ckpitSvgCN235();
  if (CKPIT_SCR[0].k === 'b206') return _ckpitSvgB206();
  const bez = CKPIT_SCR.map(s => {
    const x = s.x - 14, y = s.y - 12, w = s.w + 28, h = s.h + 40;
    let keys = '';
    for (let i = 0; i < 7; i++) keys += `<rect x="${(x + 22 + i * 34).toFixed(0)}" y="${y + h - 19}" width="22" height="9" rx="2" fill="#3a3e43"/>`;
    for (let i = 0; i < 4; i++) keys += `<rect x="${x + 4}" y="${y + 22 + i * 30}" width="6" height="16" rx="1.5" fill="#33373c"/><rect x="${x + w - 10}" y="${y + 22 + i * 30}" width="6" height="16" rx="1.5" fill="#33373c"/>`;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="url(#ck-bez)" stroke="#0c0d0f" stroke-width="2"/>
      <rect x="${s.x - 2}" y="${s.y - 2}" width="${s.w + 4}" height="${s.h + 4}" fill="#050607"/>${keys}`;
  }).join('');
  let knobs = '';
  for (const x0 of [222, 1124]) for (let i = 0; i < 8; i++) {
    const cx = x0 + 18 + i * 33;
    knobs += `<circle cx="${cx}" cy="772" r="9" fill="#2c3035" stroke="#0e0f11" stroke-width="2"/><circle cx="${cx}" cy="772" r="3.5" fill="#55595e"/>`;
  }
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ck-hood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3d42"/><stop offset="0.35" stop-color="#202226"/><stop offset="1" stop-color="#121315"/></linearGradient>
    <linearGradient id="ck-face" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1a1c1f"/><stop offset="1" stop-color="#25282c"/></linearGradient>
    <linearGradient id="ck-bez" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f3337"/><stop offset="1" stop-color="#1d2023"/></linearGradient>
    <linearGradient id="ck-post" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0f1012"/><stop offset="0.5" stop-color="#2b2e32"/><stop offset="1" stop-color="#0f1012"/></linearGradient>
    <linearGradient id="ck-grip" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#16181a"/><stop offset="0.45" stop-color="#3b3f44"/><stop offset="1" stop-color="#121315"/></linearGradient>
  </defs>
  <!-- 앞유리 틀 — 위 띠 · 가운데 기둥 · 좌우 문 기둥 · 와이퍼 -->
  <path d="M0 0 H1600 V20 Q800 36 0 20 Z" fill="#141518"/>
  <path d="M786 0 H814 L820 520 H780 Z" fill="url(#ck-post)"/>
  <path d="M0 150 L0 250 L196 600 L246 570 Z" fill="url(#ck-post)"/>
  <path d="M1600 150 L1600 250 L1404 600 L1354 570 Z" fill="url(#ck-post)"/>
  <!-- 와이퍼 — 선(stroke)이 아니라 채운 도형(팔 + 블레이드)으로 그린다. 반투명 SVG 위의 가는 사선은 일부 브라우저(iPad Safari)에서
       가운데가 끊겨 보였다. 상부 콘솔 WINDSLD WIPER 스위치(LOW · HI · WASH)를 따라 밑동을 축으로 쓸어 움직인다(index.html ckWipe*).
       WASH 는 와이퍼 전체(팔 · 블레이드)에서 물이 나온다(.ck-water) -->
  <g id="ck-wipe-l" class="ck-wipe">
    <g class="ck-water"><path class="ck-jet" d="M742 512 L700 300"/><circle class="ck-drop" cx="731.8" cy="490.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="727.6" cy="469.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="723.4" cy="448.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="719.2" cy="427.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="715.0" cy="406.0" r="3.2" style="animation-delay:0.00s"/><circle class="ck-drop" cx="710.8" cy="384.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="706.6" cy="363.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="702.4" cy="342.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="698.2" cy="321.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="743.8" cy="490.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="739.6" cy="469.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="735.4" cy="448.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="731.2" cy="427.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="727.0" cy="406.0" r="3.2" style="animation-delay:0.00s"/><circle class="ck-drop" cx="722.8" cy="384.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="718.6" cy="363.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="714.4" cy="342.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="710.2" cy="321.2" r="3.2" style="animation-delay:0.48s"/></g>
    <path d="M745.4 511.3 L703.4 299.3 L696.6 300.7 L738.6 512.7 Z" fill="#16181a"/>
    <path d="M732.2 436.8 L704.9 299.0 L695.1 301.0 L722.4 438.8 Z" fill="#0d0e10"/>
    <circle cx="742" cy="512" r="7" fill="#16181a"/>
  </g>
  <g id="ck-wipe-r" class="ck-wipe">
    <g class="ck-water"><path class="ck-jet" d="M858 512 L900 300"/><circle class="ck-drop" cx="856.2" cy="490.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="860.4" cy="469.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="864.6" cy="448.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="868.8" cy="427.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="873.0" cy="406.0" r="3.2" style="animation-delay:0.00s"/><circle class="ck-drop" cx="877.2" cy="384.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="881.4" cy="363.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="885.6" cy="342.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="889.8" cy="321.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="868.2" cy="490.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="872.4" cy="469.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="876.6" cy="448.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="880.8" cy="427.2" r="3.2" style="animation-delay:0.48s"/><circle class="ck-drop" cx="885.0" cy="406.0" r="3.2" style="animation-delay:0.00s"/><circle class="ck-drop" cx="889.2" cy="384.8" r="3.2" style="animation-delay:0.12s"/><circle class="ck-drop" cx="893.4" cy="363.6" r="3.2" style="animation-delay:0.24s"/><circle class="ck-drop" cx="897.6" cy="342.4" r="3.2" style="animation-delay:0.36s"/><circle class="ck-drop" cx="901.8" cy="321.2" r="3.2" style="animation-delay:0.48s"/></g>
    <path d="M861.4 512.7 L903.4 300.7 L896.6 299.3 L854.6 511.3 Z" fill="#16181a"/>
    <path d="M877.6 438.8 L904.9 301.0 L895.1 299.0 L867.8 436.8 Z" fill="#0d0e10"/>
    <circle cx="858" cy="512" r="7" fill="#16181a"/>
  </g>
  <!-- 계기판 앞면 -->
  <path d="M168 556 H1432 L1446 792 Q800 812 154 792 Z" fill="url(#ck-face)" stroke="#0b0c0e" stroke-width="2"/>
  ${bez}
  ${knobs}
  <!-- 차양(glareshield) — 가운데가 조금 솟은 덮개 -->
  <path d="M140 618 C150 548 214 520 300 516 L690 512 C736 492 864 492 910 512 L1300 516 C1386 520 1450 548 1460 618 L1432 566 C1400 560 1340 562 1300 562 L300 562 C260 562 200 560 168 566 Z" fill="url(#ck-hood)" stroke="#0a0b0c" stroke-width="2"/>
  <path d="M300 516 L690 512 C736 492 864 492 910 512 L1300 516" fill="none" stroke="#4a4e54" stroke-width="1.5" opacity="0.7"/>
  <!-- 주의·경고등 · 대기 계기 -->
  <rect x="566" y="530" width="64" height="20" rx="3" fill="#3a2a06" stroke="#0a0b0c"/><text x="598" y="544" font-size="10" font-family="Arial" font-weight="bold" fill="#8a6a1a" text-anchor="middle">CAUTION</text>
  <rect x="970" y="530" width="64" height="20" rx="3" fill="#3a0c0c" stroke="#0a0b0c"/><text x="1002" y="544" font-size="10" font-family="Arial" font-weight="bold" fill="#8a2a2a" text-anchor="middle">WARNING</text>
  <rect x="756" y="522" width="88" height="36" rx="4" fill="#0d0f11" stroke="#3a3e43" stroke-width="2"/>
  <rect x="764" y="528" width="72" height="24" fill="#123a5a"/><rect x="764" y="540" width="72" height="12" fill="#5a3a1a"/><line x1="764" y1="540" x2="836" y2="540" stroke="#fff" stroke-width="1.2"/>
  <!-- 사이클릭(좌 · 우) — 실기 그립 모양으로 35-kuhgrip.js 가 그 자리에 그린다(누르면 크게) -->
</svg>`;
}
function _ckpitEl() {
  let el = document.getElementById('sim-ckpit');
  if (el) return el;
  const d3 = document.getElementById('map3d');
  if (!d3) return null;
  el = document.createElement('div');
  el.id = 'sim-ckpit'; el.setAttribute('aria-hidden', 'true');
  const pct = (x, y, w, h) => `left:${(x / 16).toFixed(3)}%;top:${(y / 9).toFixed(3)}%;width:${(w / 16).toFixed(3)}%;height:${(h / 9).toFixed(3)}%`;
  el.innerHTML = _ckpitSvg() + _ckHeelsSvg() + CKPIT_SCR.map((s, i) =>
    `<canvas class="ck-scr" data-i="${i}" data-no-fcp="1" data-act="toggleConsolePop" data-arg='["${CKPIT_SCR_POP[s.k]}"]' title="${CKPIT_POP[CKPIT_SCR_POP[s.k]]} — 눌러 크게(팝아웃)" style="${pct(s.x, s.y, s.w, s.h)}"></canvas>`).join('') +
    Object.entries(CKPIT_CON).map(([k, c]) =>
      `<div class="ck-con" id="ck-mini-${k}" data-act="toggleConsolePop" data-arg='["${k}"]' title="${c.name} — 눌러 크게(팝아웃)" style="${pct(c.x, c.y, c.w, c.h)}"></div>`).join('') +
    ((typeof acScrOk === 'function' && !acScrOk('cdu')) ? '' :
    `<div class="ck-con" id="ck-mini-cdu" data-act="toggleConsolePop" data-arg='["cdu"]' title="CDU — 눌러 크게(팝아웃)" style="${pct(CKPIT_CDU.x, CKPIT_CDU.y, CKPIT_CDU.w, CKPIT_CDU.h)}"></div>`) +
    ((CKPIT_SCR[0].k === 'cnG' && typeof cnYokeSvgCk === 'function') ? cnYokeSvgCk() : '');
  d3.appendChild(el);
  return el;
}
// 지금 보여야 하나 — 기수와 같은 조건(SIM 1인칭 · 3D 가 떠 있음) + 버튼
function ckpitWanted() {
  return ckpitOn && _ckFirst() && !!_ml3d && (typeof _map3dShown !== 'function' || _map3dShown());
}
// 보이기·감추기와 시야 둘러보기 이동(heli3dNoseSync 가 매 프레임 부른다)
function ckpitSync(tf) {
  const want = ckpitWanted();
  if (ckConPop && !_ck3dVisible()) { ckConPop = null; _ckPopSync(); try { applyPanels(); syncCduOverlay(); } catch (e) { _swallow(e); } }
  _ckPopSync();
  const el = want ? _ckpitEl() : document.getElementById('sim-ckpit');
  const b = document.getElementById('ckpit-btn');
  if (b) {
    const sim = ((typeof simModeOn !== 'undefined') && simModeOn) || ckCamOn();
    if (b.classList.contains('show') !== sim) b.classList.toggle('show', sim);
    if (b.classList.contains('on') !== ckpitOn) { b.classList.toggle('on', ckpitOn); }
    const t = ckpitOn ? '조종석 ON' : '조종석 OFF';
    if (b.textContent !== t) b.textContent = t;
    const op = document.getElementById('ckpit-op');               // 투명도 −/+ — 조종석이 켜져 있을 때
    if (op && op.classList.contains('show') !== (sim && ckpitOn)) op.classList.toggle('show', sim && ckpitOn);
  }
  const d3 = document.getElementById('map3d');
  if (d3 && d3.classList.contains('ckpit-on') !== want) d3.classList.toggle('ckpit-on', want);
  if (!el) return;
  if (el.classList.contains('show') !== want) {
    el.classList.toggle('show', want);
    if (want) { ckpitDraw(); _ckOpApply(); }
    try { applyPanels(); } catch (e) { _swallow(e); }    // 작은 콘솔을 조종석에 들이고 내보낸다(07-sim.js hostOf)
    try { syncCduOverlay(); } catch (e) { _swallow(e); } // CDU 도 하부 콘솔 오른쪽으로(3D 단독에서)
  }
  if (want && tf != null && el.style.transform !== tf) el.style.transform = tf;
  if (want) { _ckWipeSync(); _ckHeelsSync(); }
  // 작은 CDU 를 줄이는 배율(index.html .ck-con > #cdu-ov.ck-in) — 칸 너비 / CDU 제 너비(354)
  if (want) {
    const m = document.getElementById('ck-mini-cdu');
    if (m && m.clientWidth > 0) { const k = (m.clientWidth / 354).toFixed(4); if (m.style.getPropertyValue('--ckk') !== k) { m.style.setProperty('--ckk', k); try { scaleCdu(); } catch (e) { _swallow(e); } } }
  }
  if (ckConPop) { _ckLayer(); _ckPopFit(); }               // 창 크기가 바뀌어도 팝아웃을 3D 화면에 맞춘다
}
// MFD 화면 그리기 — 1초에 열 번(PFD 창·계통 창과 따로 그린다)
function ckpitDraw() {
  const el = document.getElementById('sim-ckpit');
  if (!el || !el.classList.contains('show')) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  el.querySelectorAll('canvas.ck-scr').forEach(c => {
    const s = CKPIT_SCR[+c.dataset.i];
    const cw = c.clientWidth, ch = c.clientHeight;
    if (!(cw > 4 && ch > 4)) return;
    // 칸이 작으면 큰 크기로 그려 줄여 보인다(글자가 겹치지 않게 · 07-sim.js PFD_OV_MINW 와 같은 생각)
    const k = Math.max(dpr, (s.k === 'pfd' ? 420 : s.k === 'b206' ? 1000 : s.k === 'cnG' ? 1600 : CKPIT_CN_PAGE[s.k] ? (s.w < 100 ? 400 : 1000) : 520) / cw);
    const W = Math.round(cw * k), H = Math.round(ch * k);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    try {
      if (s.k === 'b206') { if (typeof b206DrawTo === 'function') b206DrawTo(c); }
      else if (CKPIT_CN_PAGE[s.k]) { if (typeof cnDrawTo === 'function') cnDrawTo(c, CKPIT_CN_PAGE[s.k], s.k !== 'cnP' && s.w >= 100); }   // 판 칸은 칸에 꽉 차게(늘여) · 페데스탈 · 작은 칸은 비율대로
      else if (s.k === 'pfd') { if (typeof drawPfdTo === 'function') drawPfdTo(c); }
      else if (s.k === 'map') { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); ckMapDraw(g, 0, 0, W, H); }
      else if (s.k === 'sys') {
        const pg = typeof sysPage !== 'undefined' ? sysPage : 'asys_fuel';
        if (typeof sysDrawTo === 'function') sysDrawTo(c, pg);
        const full = typeof sysLayout === 'undefined' || sysLayout !== 'HALF';   // HALF(반쪽 둘)에는 큰 칸 지도 · 영상을 얹지 않는다
        if (pg === 'map' && full) {                         // SYSTEM 창과 같은 자리(큰 칸 안쪽 227,49 · 766×574)
          const g = c.getContext('2d'), kk = Math.min(W / SYS_W, H / SYS_H);
          const ox = (W - SYS_W * kk) / 2, oy = (H - SYS_H * kk) / 2;
          g.setTransform(1, 0, 0, 1, 0, 0);
          ckMapDraw(g, ox + 227 * kk, oy + 49 * kk, 766 * kk, 574 * kk);
        }
        // HOIST CAM(24-sar.js) — Video 의 Channel HOIST 면 같은 큰 칸에 호이스트 붐 아래 영상
        if (full && pg === 'asys_video' && typeof videoCfg !== 'undefined' && videoCfg.ch === 'HOIST' && typeof sarHoistCamDrawTo === 'function') {
          const g = c.getContext('2d'), kk = Math.min(W / SYS_W, H / SYS_H);
          const ox = (W - SYS_W * kk) / 2, oy = (H - SYS_H * kk) / 2;
          g.setTransform(1, 0, 0, 1, 0, 0);
          sarHoistCamDrawTo(g, ox + 227 * kk, oy + 49 * kk, 766 * kk, 574 * kk);
        }
      }
      else if (typeof sysDrawTo === 'function') sysDrawTo(c, s.k);
    } catch (e) { _swallow(e); }
  });
}
// ── MFD 움직이는 지도(기수 위) ── 2D 지도에서 쓰는 바탕(위성 · OSM)을 그대로 받아(같은 타일 주소) 캔버스에 돌려 그린다.
// 축척은 2D 지도 확대 단계보다 한 단계 넓게(7~14). 비행계획(마젠타 · 활성 구간 굵게) · 거리 고리 · 내 헬기.
// (MFD 지도가 초록 · 검은 단색으로만 보이던 것 —
//  ① 2D 지도(Leaflet)가 받은 타일은 서비스 워커(sw.js)에 '불투명(opaque)' 응답으로 남는데, 여기서 crossOrigin 으로
//     같은 주소를 부르면 그 불투명 응답을 받아 그림이 실패했다. 픽셀을 읽지 않으므로 crossOrigin 을 쓰지 않는다.
//  ② 한 번 실패한 타일은 다시 받지 않아 그 칸이 영영 비었다 — 실패하면 잠시 뒤 다시 받는다.
//  ③ 받는 동안은 한 단계 넓은(이미 받은) 타일을 늘려 메운다 — 단색 바탕만 보이지 않게)
const _ckTiles = new Map();
const CK_TILE_RETRY_MS = 4000;
function _ckTileUrl(sat, z, x, y) {
  return sat ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
             : `https://${'abc'[(x + y) % 3]}.tile.openstreetmap.org/${z}/${x}/${y}.png`;
}
function _ckTileSat() { return !(typeof osmLayer !== 'undefined' && typeof leafMap !== 'undefined' && leafMap && leafMap.hasLayer(osmLayer)); }
// 받아 둔 그림만(새로 부르지 않는다) — 넓은 단계로 메울 때
function _ckTileHave(z, x, y) {
  const n = 1 << z; x = ((x % n) + n) % n;
  const im = _ckTiles.get(`${_ckTileSat() ? 's' : 'o'}/${z}/${x}/${y}`);
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}
function _ckTile(z, x, y) {
  const n = 1 << z; x = ((x % n) + n) % n;
  if (y < 0 || y >= n) return null;
  const sat = _ckTileSat();
  const key = `${sat ? 's' : 'o'}/${z}/${x}/${y}`;
  let im = _ckTiles.get(key);
  if (im && im._ckFail && performance.now() - im._ckFail > CK_TILE_RETRY_MS) { _ckTiles.delete(key); im = null; }   // 실패 — 잠시 뒤 다시
  if (!im) {
    im = new Image();
    im.onerror = () => { im._ckFail = performance.now(); };
    im.src = _ckTileUrl(sat, z, x, y);
    _ckTiles.set(key, im);
    if (_ckTiles.size > 400) _ckTiles.delete(_ckTiles.keys().next().value);
  } else { _ckTiles.delete(key); _ckTiles.set(key, im); }   // 쓰는 타일은 뒤로(먼저 지워지지 않게)
  return im.complete && im.naturalWidth > 0 ? im : null;
}
function _ckWorld(lat, lon, z) {
  const s = 256 * Math.pow(2, z), r = lat * Math.PI / 180;
  return [(lon + 180) / 360 * s, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s];
}
function ckMapDraw(g, x, y, w, h) {
  if (!(w > 4 && h > 4)) return;
  let z = 11;
  try { const z0 = Math.round(leafMap.getZoom()) - 1; if (Number.isFinite(z0)) z = Math.max(7, Math.min(14, z0)); } catch (e) { _swallow(e); }   // 지도가 아직 없으면 11
  if (!Number.isFinite(S.lat) || !Number.isFinite(S.lon)) return;
  const hdg = (Number(S.hdg) || 0) * Math.PI / 180, ca = Math.cos(-hdg), sa = Math.sin(-hdg);
  const cx = x + w / 2, cy = y + h * 0.66;
  const [ax, ay] = _ckWorld(S.lat, S.lon, z);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = '#0b1f14'; g.fillRect(x, y, w, h);
  // 바탕 타일 — 내 자리를 축으로 기수 방향이 위로 오게 돌린다
  g.save(); g.translate(cx, cy); g.rotate(-hdg);
  const R = Math.hypot(w, h), t0x = Math.floor((ax - R) / 256), t1x = Math.floor((ax + R) / 256);
  const t0y = Math.floor((ay - R) / 256), t1y = Math.floor((ay + R) / 256);
  for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) {
    const im = _ckTile(z, tx, ty);
    if (im) { g.drawImage(im, tx * 256 - ax, ty * 256 - ay, 256.5, 256.5); continue; }
    // 아직 없으면 — 받아 둔 넓은 단계(1~3 단계 위)의 그 자리를 늘려 메운다
    for (let d = 1; d <= 3 && z - d >= 0; d++) {
      const f = 1 << d, px = Math.floor(tx / f), py = Math.floor(ty / f), pim = _ckTileHave(z - d, px, py);
      if (!pim) continue;
      const s = 256 / f, sx = (tx - px * f) * s, sy = (ty - py * f) * s;
      g.drawImage(pim, sx, sy, s, s, tx * 256 - ax, ty * 256 - ay, 256.5, 256.5);
      break;
    }
  }
  g.restore();
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, y, w, h);
  const P = (lat, lon) => { const [px, py] = _ckWorld(lat, lon, z), dx = px - ax, dy = py - ay; return [cx + dx * ca - dy * sa, cy + dx * sa + dy * ca]; };
  // 거리 고리 — 화면 높이의 절반쯤에 맞춘 둥근 NM
  const mpp = 156543.03 * Math.cos(S.lat * Math.PI / 180) / Math.pow(2, z), pxNm = 1852 / mpp;
  const want = h * 0.5 / pxNm, nm = [0.5, 1, 2, 5, 10, 20, 40, 80].find(v => v >= want * 0.7) || 80, rr = nm * pxNm;
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.2; g.setLineDash([5, 5]);
  g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  const fs = Math.max(10, h * 0.045);
  g.font = `bold ${fs}px Arial`; g.fillStyle = '#fff'; g.textAlign = 'left';
  g.fillText(`${nm} NM`, cx + rr * 0.72 + 4, cy - rr * 0.72);
  // 고리 위 방위 눈금(30° 마다 · N 은 노랑)
  for (let b = 0; b < 360; b += 30) {
    const a = (b * Math.PI / 180) - hdg, ex = cx + Math.sin(a) * rr, ey = cy - Math.cos(a) * rr;
    g.fillStyle = b === 0 ? '#ffe14a' : '#cfe'; g.textAlign = 'center';
    g.fillText(b === 0 ? 'N' : String(b / 10), ex, ey - 4);
  }
  // 비행계획
  const wps = (S.wps || []).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (wps.length) {
    const pts = wps.map(p => P(p.lat, p.lon));
    g.strokeStyle = '#ff40ff'; g.lineWidth = 2; g.beginPath();
    pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
    const ai = S.awp;
    if (ai > 0 && ai < pts.length) { g.lineWidth = 4; g.beginPath(); g.moveTo(...pts[ai - 1]); g.lineTo(...pts[ai]); g.stroke(); }
    g.font = `bold ${fs * 0.9}px Arial`; g.textAlign = 'left';
    pts.forEach(([px, py], i) => {
      g.fillStyle = i === ai ? '#ff40ff' : '#fff';
      g.beginPath(); g.moveTo(px, py - 5); g.lineTo(px + 5, py); g.lineTo(px, py + 5); g.lineTo(px - 5, py); g.closePath(); g.fill();
      const id = wps[i].ident || wps[i].name || '';
      if (id) g.fillText(String(id).slice(0, 7), px + 7, py - 6);
    });
  }
  // 내 기체(가운데 · 기수 위) — 고정익(CN-235)은 비행기 모양 · 헬기는 화살촉 + 로터 원
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
  if (typeof acFixedWing === 'function' && acFixedWing()) {
    g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 1.6, cy - 4); g.lineTo(cx + 11, cy - 1); g.lineTo(cx + 11, cy + 1.5); g.lineTo(cx + 1.6, cy + 1);
    g.lineTo(cx + 1.2, cy + 7); g.lineTo(cx + 5, cy + 9); g.lineTo(cx + 5, cy + 11); g.lineTo(cx, cy + 10); g.lineTo(cx - 5, cy + 11); g.lineTo(cx - 5, cy + 9);
    g.lineTo(cx - 1.2, cy + 7); g.lineTo(cx - 1.6, cy + 1); g.lineTo(cx - 11, cy + 1.5); g.lineTo(cx - 11, cy - 1); g.lineTo(cx - 1.6, cy - 4); g.closePath(); g.fill(); g.stroke();
  } else {
    g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 7, cy + 8); g.lineTo(cx, cy + 4); g.lineTo(cx - 7, cy + 8); g.closePath(); g.fill(); g.stroke();
    g.save(); g.setLineDash([2, 2]); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(cx, cy - 1, 10, 0, Math.PI * 2); g.stroke(); g.restore();
  }
  // 위 가운데 방위 상자
  const ht = `${String(Math.round(((Number(S.hdg) || 0) % 360 + 360) % 360) || 360).padStart(3, '0')}°`;
  g.font = `bold ${fs * 1.1}px Arial`; g.textAlign = 'center';
  const bw = g.measureText(ht).width + 12;
  g.fillStyle = '#000'; g.fillRect(cx - bw / 2, y + 4, bw, fs * 1.5);
  g.strokeStyle = '#fff'; g.strokeRect(cx - bw / 2 + 0.5, y + 4.5, bw - 1, fs * 1.5 - 1);
  g.fillStyle = '#fff'; g.fillText(ht, cx, y + 4 + fs * 1.15);
  g.font = `bold ${fs * 0.85}px Arial`; g.textAlign = 'left'; g.fillStyle = '#2fe0e0';
  g.fillText('MAP', x + 6, y + fs * 1.2);
  g.restore();
}
// PFD 팝아웃 — FCP(오른쪽 칸) 아래 남는 자리에 2D 지도(MAP 창 · 07-sim.js applyPanels 가 #map-wrap 을 이 칸에 넣는다).
// 비행 중 내 위치 · 방향을 한눈에. (캔버스로 그리면 iPad Safari 의 캔버스 메모리 한도에 걸려 검게 비는 일이 있어 지도 창을 쓴다)
let _ckMapSz = '', _ckMwSz = '';
function ckPopMapSync() {
  // 지도 창(#map-wrap)이 팝아웃 · FCP 아래 칸으로 옮겨져 크기가 바뀌면 지도를 다시 맞춘다(안 하면 타일이 비어 검게 남는다)
  try {
    const mw = document.getElementById('map-wrap');
    if (mw && ckConPop && mw.closest('#ck-pop-host')) {
      const z = `${mw.clientWidth}x${mw.clientHeight}`;
      if (z !== _ckMwSz && mw.clientWidth > 0) { _ckMwSz = z; leafMap.invalidateSize(); }
    } else _ckMwSz = '';
  } catch (e) { _swallow(e); }
  const m = document.getElementById('ck-pop-mapslot');
  if (!m) return;
  const host = document.getElementById('ck-pop-host'), pw = document.getElementById('pfd-wrap');
  const bar = pw && pw.querySelector('.ctrl-bar');
  const on = ckConPop === 'pfd' && _ck3dVisible() && !!host && !!bar && pw.parentElement === host && pw.classList.contains('fcp-side');
  let st = null;
  if (on) {
    const top = bar.offsetHeight + 2, h = host.clientHeight - top;
    if (h > 80) st = { left: bar.offsetLeft, top, width: bar.offsetWidth, height: h };
  }
  if (m.classList.contains('show') !== !!st) m.classList.toggle('show', !!st);
  if (!st) { _ckMapSz = ''; return; }
  for (const k of ['left', 'top', 'width', 'height']) { const v = st[k] + 'px'; if (m.style[k] !== v) m.style[k] = v; }
  const sz = `${st.width}x${st.height}`;
  if (sz !== _ckMapSz && m.querySelector('#map-wrap')) { _ckMapSz = sz; try { leafMap.invalidateSize(); } catch (e) { _swallow(e); } }
}
setInterval(() => {
  try { ckpitDraw(); _ckWipeSync(); } catch (e) { _swallow(e); }
  try { ckPopMapSync(); } catch (e) { _swallow(e); }
  // PFD 팝아웃 — 창으로 옮겨진 뒤 크기가 바뀌면 계기 캔버스를 다시 맞춘다(안 하면 옛 크기로 그려 HSI 아래가 잘린다)
  try {
    const pw = document.getElementById('pfd-wrap');
    if (pw && pw.closest('#ck-pop-host') && pw.clientHeight > 40) {
      const c = document.getElementById('pfd');
      if (c && (c.height !== pw.clientHeight || c.width !== pfdCanvasW())) { resizePFD(); drawPFD(); }
    }
  } catch (e) { _swallow(e); }
  // Cockpit Mode — 비행이 멈춰 있으면 지도가 카메라를 다시 놓지 않는다(updateAcOnMap 이 안 불린다). 여기서 조종석 시야를 붙든다
  try { if (ckCamOn() && !S.running && typeof _follow3d === 'function' && _ml3d) _follow3d(); } catch (e) { _swallow(e); }
}, 100);
// 3D 화면이 사라졌는데(SIM 끔 · 다른 창으로) 팝아웃이 남아 있으면 닫는다 — 빈 팝아웃 칸이 다른 창 위를 덮어
// 검게 보이고 누를 수 없던 일을 막는다(1인칭 카메라가 멈추면 ckpitSync 가 불리지 않는다)
setInterval(() => {
  try {
    const L = document.getElementById('ck-layer');
    const vis = _ck3dVisible();
    if (L && L.classList.contains('ck-off') !== !vis) L.classList.toggle('ck-off', !vis);
    if (ckConPop && !vis) { ckConPop = null; _ckPopSync(); applyPanels(); try { syncCduOverlay(); } catch (e) { _swallow(e); } }
  } catch (e) { _swallow(e); }
}, 500);
// 와이퍼 — 상부 콘솔 WINDSLD WIPER(17-upper.js 'wiper': WASH · OFF · LOW · HI)를 따라 움직인다.
// 스위치를 돌리는 즉시(ovhdOn) · 조종석이 보일 때마다(ckpitSync) 맞춘다 — 시뮬이 멈춰 1인칭 카메라가 서 있어도 듣는다
function _ckWipeSync() {
  const el = document.getElementById('sim-ckpit');
  if (!el) return;
  let wp = 'OFF';
  try { if (typeof ovhdGet === 'function') wp = ovhdGet('wiper') || 'OFF'; } catch (e) { _swallow(e); }
  try { if (H3_CN && typeof cn !== 'undefined' && cn.ov) wp = { LOW: 'LOW', HIGH: 'HI' }[cn.ov.wiper] || 'OFF'; } catch (e) { _swallow(e); }   // CN-235 — 콘솔 WIPER
  const cls = { LOW: 'wipe-low', HI: 'wipe-hi', WASH: 'wipe-wash' }[wp] || '';
  if ((el.dataset.wipe || '') !== cls) {
    ['wipe-low', 'wipe-hi', 'wipe-wash'].forEach(c => el.classList.toggle(c, c === cls));
    el.dataset.wipe = cls;
  }
}
// HEELS 등 — 문이 있는 곳을 알리는 등: 좌우 문 기둥을 따라 길게 녹색으로 켜진다(앞쪽은 없다)(18-system.js heelsLit).
//   반투명 틀(#sim-ckpit > svg)과 따로 두어 투명도와 상관없이 또렷하다. 흰수리 조종석만(Bell 은 HEELS 스위치가 없다)
function _ckHeelsSvg() {
  if (CKPIT_SCR[0].k === 'b206' || CKPIT_SCR[0].k === 'cnG') return '';
  return `<div id="ck-heels"><svg viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 160 L6 246 L200 594" /><path d="M1594 160 L1594 246 L1400 594" /></svg></div>`;
}
function _ckHeelsSync() {
  const h = document.getElementById('ck-heels'); if (!h) return;
  let on = false;
  try { on = typeof heelsLit === 'function' && heelsLit(); } catch (e) { _swallow(e); }
  if (h.classList.contains('on') !== on) h.classList.toggle('on', on);
}
window.addEventListener('ovhd', () => { try { _ckHeelsSync(); } catch (er) { _swallow(er); } });
setInterval(() => { try { _ckHeelsSync(); } catch (e) { _swallow(e); } }, 500);   // 발전기 · NR 은 스위치 없이도 바뀐다
// (17-upper.js 가 이 파일보다 늦게 읽혀 ovhdOn 은 아직 없다 — ovhdSet 이 내는 'ovhd' 알림을 듣는다)
window.addEventListener('ovhd', e => { try { if (e.detail && e.detail.id === 'wiper') _ckWipeSync(); } catch (er) { _swallow(er); } });
// 조종석 투명도(틀 · 구조 — 스크린 · 콘솔은 그대로) — 3D 버튼 줄의 −/+ 로 10% 씩(0 = 불투명 · 100 = 투명 · 처음 50%)
let ckTransp = 50;
try { const v = parseInt(localStorage.getItem('ckTransp'), 10); if (v >= 0 && v <= 100) ckTransp = v; } catch (e) { _swallow(e); }
function _ckOpApply() {
  const svg = document.querySelector('#sim-ckpit > svg');
  const op = String(((100 - ckTransp) / 100).toFixed(2));
  if (svg && svg.style.opacity !== op) svg.style.opacity = op;
  const lb = document.getElementById('ckpit-op-pct');
  if (lb && lb.textContent !== ckTransp + '%') lb.textContent = ckTransp + '%';
}
function ckpitOpacity(d) {
  ckTransp = Math.max(0, Math.min(100, Math.round((ckTransp + 10 * (Number(d) || 0)) / 10) * 10));
  try { localStorage.setItem('ckTransp', String(ckTransp)); } catch (e) { _swallow(e); }
  _ckOpApply();
}
function ckpitSet(on) {
  if (!!on === ckpitOn) { try { heli3dNoseSync(null); } catch (e) { _swallow(e); } ckpitSync(null); return; }
  toggleCockpitView();
}
function toggleCockpitView() {
  ckpitOn = !ckpitOn;
  try { localStorage.setItem(CKPIT_PREF, ckpitOn ? '1' : '0'); } catch (e) { _swallow(e); }
  try { heli3dNoseSync(null); } catch (e) { _swallow(e); }
  ckpitSync(null);
}
// ── 3D 버튼 줄(#ctl3d) 아래 고정 단추 — 분할화면(Cockpit Mode) · 🎯 탑재장비(전탐석) · ATC · ✈ 시작 위치 · ⌂ 처음 화면 차례 ──
//   분할화면은 07a-panels.js(3D 단독일 때) · 탑재장비는 37b-msnview.js(Cockpit Mode 에서) 가 넣고, 나머지 셋은 여기서 늘 둔다
const CK_FIXED = [
  ['ck-atc-btn', 'ckAtcOpen', '📡 ATC', 'ATC 관제석 — Cockpit Mode 면 크게(팝아웃) · 분할 창이면 오른쪽 창에'],
  ['startpos3d-btn', 'startPosOpen', '✈ 시작 위치', '시작 위치 — 공항을 고르고 활주로 위 · 5NM 공중 자리 가운데에서 고른다'],
  ['ck-home-btn', 'goStartScreen', '⌂ 처음 화면', '처음 화면 — 화면(PC · Cockpit · Simple) · 기종 고르기로 돌아간다(확인 뒤)'],
  ['ck-god-btn', 'godToggle', '⚡ GOD OFF', 'GOD 모드 — 지형 살피기: 컬렉티브(스로틀)로 곧바로 오르내림 · 사이클릭(요크)으로 곧바로 이동 · 페달 2배(14-simmode.js)'],
];
function ckFixedBtnsOrder() {
  const ctl = document.getElementById('ctl3d'); if (!ctl) return;
  CK_FIXED.forEach(([id, act, txt, title]) => {
    if (document.getElementById(id)) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'sim-btn ck-fixed'; b.dataset.act = act; b.textContent = txt; b.title = title; ctl.appendChild(b);
  });
  const gb = document.getElementById('ck-god-btn');
  if (gb) { const on = typeof godOn !== 'undefined' && godOn, t = on ? '⚡ GOD ON' : '⚡ GOD OFF'; if (gb.textContent !== t) gb.textContent = t; if (gb.classList.contains('on') !== on) gb.classList.toggle('on', on); }
  const order = ['solo-half-btn', 'msn-open-btn', ...CK_FIXED.map(x => x[0])].map(id => document.getElementById(id)).filter(b => b && b.parentElement === ctl);
  // 차례가 어긋났을 때만 옮긴다(매번 옮기면 누르는 사이 단추가 다시 그려진다)
  const tail = [...ctl.children].slice(-order.length);
  if (order.some((b, i) => tail[i] !== b)) order.forEach(b => ctl.appendChild(b));
}
// Cockpit Mode(3D 단독)면 크게 — 조종석 그림이 꺼졌거나(조종석 OFF) 바깥 시점(EXT)이어도. 종전에는 조종석 그림이 보일 때만
//   팝아웃을 띄우고 그 밖에는 숨은 오른쪽 창에 열어 ATC 가 안 열린 것처럼 보였다
// 🪟 패널 — 누르면 펼쳐(다시 누르면 접어) PFD(계기) · LowerC · UpperC · CDU · MAP · FCP 를 고른다 · 펼침은 이 기기에 적어 둔다
let panelGrpOpen = (() => { try { return localStorage.getItem('panelGrpOpen') === '1'; } catch (e) { return false; } })();
function togglePanelGroup(on) {
  panelGrpOpen = on === undefined ? !panelGrpOpen : !!on;
  try { localStorage.setItem('panelGrpOpen', panelGrpOpen ? '1' : '0'); } catch (e) { _swallow(e); }
  _panelGrpSync();
}
function _panelGrpSync() {
  const g = document.getElementById('panel-grp'), b = document.getElementById('panelgrp-btn'); if (!g) return;
  if (g.classList.contains('open') !== panelGrpOpen) g.classList.toggle('open', panelGrpOpen);
  const t = panelGrpOpen ? '🪟 패널 ▾' : '🪟 패널 ▸'; if (b && b.textContent !== t) b.textContent = t;
}
try { _panelGrpSync(); } catch (e) { _swallow(e); }
function ckAtcOpen() {
  try { if (_ck3dVisible() && _ckPopOk('atc')) { toggleConsolePop(ckConPop === 'atc' ? null : 'atc'); return; } } catch (e) { _swallow(e); }
  try { if (typeof openAtc === 'function') openAtc(); } catch (e) { _swallow(e); }
}
setInterval(() => { try { ckFixedBtnsOrder(); } catch (e) { _swallow(e); } }, 500);
try { ckFixedBtnsOrder(); } catch (e) { _swallow(e); }
try { CKPIT_POP.atc = 'ATC'; CKPIT_POP_AR.atc = 1.6; } catch (e) { _swallow(e); }   // ATC 관제석도 크게(팝아웃) 띄울 수 있다
try { appRegister({ toggleCockpitView, toggleConsolePop, ckpitOpacity, ckPopScale, ckAtcOpen, togglePanelGroup }); } catch (e) { _swallow(e); }

// 화면 버튼(data-act) 연결 — 11-charts.js 보다 나중에 로드되므로 여기서 직접 등록한다
try { appRegister({ toggleExtView, extCamHold, extCamDefault }); } catch (e) { _swallow(e); }
