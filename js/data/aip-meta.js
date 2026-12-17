// ─────────────────────────────────────────────────────────────
// data/aip-meta.js — 항공 자료 출처 · 개정판 · 확인일 (관리 7 · 8)
// js/data 의 자료 파일마다 한 줄씩 둔다 — 자료 파일을 고치면 여기 amdt · checked 도 함께 고친다.
//   src     : 어디서 옮겼나(AIP 장 · 공개 자료 이름)
//   amdt    : 옮긴 개정판(AIP AMDT 번호 · 알 수 있는 만큼) — 모르면 ''
//   checked : AIP 와 마지막으로 맞춰 본 날(YYYY-MM-DD) — 모르면 '' (⚙ 설정 → 항공 자료 에서 '기록 없음'으로 보인다)
//             일부만 맞춰 봤으면 맞춘 날을 적고 amdt 에 '무엇을 · 몇 곳'을 밝힌다(맞추지 못한 것도)
//   aip     : false 면 AIP 자료가 아니다(공개 지도 · 언론 · OurAirports) — AIRAC 주기 알림 · 건강검진에서 빼고 '공개 자료'로 보인다
// tests/cases/admin.mjs 가 js/data 의 파일마다 이 표에 줄이 있는지 본다(새 자료 파일을 넣으면 줄도 넣는다).
// ─────────────────────────────────────────────────────────────
const AIP_META = [
  { file: 'airfield-info.js',  name: '비행장 주파수 · VOR · ILS · 활주로 · 표고', src: 'AIP AD 2 (각 비행장)',                       amdt: 'VOR · ILS 주파수 48/54 는 AIRAC 2026-11-25 차트와 맞춤(무안 ILS 둘 — 절차 철회 · 광주 04R · 김해 36R · 사천 24R — 차트에 ILS 절차 없음) · 관제 주파수 · 활주로 · 표고는 2022.1 자료', checked: '2026-12-17' },
  { file: 'airspace.js',       name: '공역(TMA · 관제권 · 제한/금지/위험 · FIR · KADIZ)', src: 'AIP ENR 2.1 · ENR 5.1~5.2',       amdt: '자료끼리 대조(airdataCheck — 경유점 좌표 · 공역 다각형) 통과 2026-12-17 · AIP ENR 원문 대조는 아직',                          checked: '' },
  { file: 'enr-routes.js',     name: '항로(경유점 이름만 — 좌표는 ifr-fixes.js · enr-vors.js)', src: 'AIP ENR 3.1 · 3.2',           amdt: '자료끼리 대조(airdataCheck — 경유점 좌표 · 공역 다각형) 통과 2026-12-17 · AIP ENR 원문 대조는 아직',                          checked: '' },
  { file: 'enr-vors.js',       name: '무선표지(VOR · VORTAC · TACAN)',              src: 'AIP ENR 4.1 · AD 2.24 차트',                  amdt: '공항 VOR 7개는 AIRAC 2026-11-25 차트 · 나머지는 옛 자료', checked: '2026-12-12' },
  { file: 'ifr-fixes.js',      name: 'IFR 픽스(항로 픽스 ENR_FIX_RAW — 한 곳 · 절차 전용 픽스)', src: 'AIP ENR 4.4 · AD 2 코딩 테이블', amdt: '김해 접근 픽스 · 군산 PORIX 는 AIRAC 2026-11-25 차트 · 나머지는 옛 자료', checked: '2026-12-12' },
  { file: 'helipads.js',       name: '병원 헬기장(권역외상센터 · 거점 병원 — 연습용 대략 자리)', src: '공개 지도(병원 건물 가운데 · 대략 값 · 확인 필요)', amdt: '',              checked: '', aip: false },
  { file: 'ifr-approaches.js', name: '계기 접근 절차(AIP 차트 · 표 없는 것은 DME 로 셈)',  src: 'AIP AD 2.24 INSTR APCH CHART(코딩 표 · Fix/Point 표)', amdt: 'AIRAC 2026-11-25 발효', checked: '2026-12-12' },
  { file: 'ifr-procedures.js', name: 'SID · STAR · 접근절차',                        src: 'AIP AD 2 코딩 테이블 · 차트',                amdt: 'SID 는 AIRAC 2026-11-25 차트(AD 2.22 · 2.24) · STAR 는 2025~2026 AMDT(공항마다 다름 · 광주는 AIRAC 2026-11-25 코딩 표)', checked: '2026-12-12' },
  { file: 'loc-stations.js',   name: '로컬라이저(ILS LOC) 표지소',                    src: 'AIP AD 2.19',                               amdt: 'LOC 주파수 36/42 곳은 AIRAC 2026-11-25 접근 차트와 맞춤(식별까지 33곳 · 원주 둘 · 포항 10 은 주파수만) · 나머지 6곳(무안 01/19 — ILS 절차 철회 · 광주 04R · 김해 36R · 사천 24R · 청주 24L — RNP · VOR 만)은 차트에 ILS · LOC 절차가 없어 apch:false 로 표시(접근 자동 튜닝에서 뺌) · 좌표 · GP · DME 는 AMDT 6/22 ~ 3/26(파일 안 주석)', checked: '2026-12-17' },
  { file: 'obstacles.js',      name: '바다 · 해안 장애물(풍력 단지 · 다리 주탑 · 항만 크레인 — 연습용 대략 값)', src: '공개 자료(언론 · 지도 — 대략 자리 · 높이 · 확인 필요 · ENR 5.4 아님)', amdt: '', checked: '', aip: false },
  { file: 'runways.js',        name: '활주로 양끝 · 폭 · 공항표고',                     src: 'OurAirports runways.csv(공개 자료)',         amdt: '',                          checked: '', aip: false },
  { file: 'terminal-fixes.js', name: 'SID 터미널 픽스',                              src: 'AIP AD 2 코딩 테이블',                        amdt: '울산 PU8xx · 울진 TLxxx · 인천 EKITO 는 AIRAC 2026-11-25 · 나머지는 옛 자료', checked: '2026-12-12' },
];

// ── 기능 10 — 공역 · 항로 자료끼리 대조(AIP ENR 원문과 맞춰 보기 전에, 자료 안에서 어긋난 것을 찾는다) ──
//   항로(ENR_ROUTES): 경유점마다 좌표가 있는가(VOR · ENR 픽스 · 터미널 픽스) · 같은 점이 잇달아 겹치지 않는가 · 한 구간이 400NM 을 넘지 않는가
//   공역(AIRSPACE_DB): id 가 겹치지 않는가 · 다각형은 점 셋 이상 · 원은 반지름 · 모든 점이 한반도 둘레(북위 28~44 · 동경 118~136) 안인가
//   📚 항공 자료 창(61-admin.js)과 tools/check-airdata.mjs(npm run check)가 이 셈 하나를 쓴다 — 자료만 읽는 순수 함수
function airdataCheck() {
  const bad = [], inBox = (la, lo) => la >= 28 && la <= 44 && lo >= 118 && lo <= 136;
  const pos = {};
  (typeof ENR_VORS !== 'undefined' ? ENR_VORS : []).forEach(v => { pos[v.id] = [v.lat, v.lon]; });
  const raw = typeof ENR_FIX_RAW !== 'undefined' ? ENR_FIX_RAW : '';
  raw.split(',').forEach(s => {
    const m = /^([A-Z0-9]+) (\d{2})(\d{2})(\d{2}) (\d{3})(\d{2})(\d{2})$/.exec(s.trim()); if (!m) return;
    pos[m[1]] = [+m[2] + m[3] / 60 + m[4] / 3600, +m[5] + m[6] / 60 + m[7] / 3600];
  });
  const tf = typeof TERMINAL_FIXES !== 'undefined' ? TERMINAL_FIXES : {};
  Object.keys(tf).forEach(k => { if (!pos[k]) pos[k] = tf[k]; });
  const nm = (a, b) => { const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 3440.065 * 2 * Math.asin(Math.sqrt(h)); };
  const routes = typeof ENR_ROUTES !== 'undefined' ? ENR_ROUTES : [];
  let wps = 0;
  routes.forEach(r => {
    const L = typeof r.wps === 'string' ? r.wps.split(' ') : (r.wps || []).map(w => w.n);
    wps += L.length;
    L.forEach((n, i) => {
      if (!pos[n]) bad.push(`항로 ${r.route} — 경유점 ${n} 의 좌표가 없다(enr-vors · ifr-fixes · terminal-fixes)`);
      else if (!inBox(pos[n][0], pos[n][1])) bad.push(`항로 ${r.route} — 경유점 ${n} 이 한반도 둘레 밖`);
      if (i && n === L[i - 1]) bad.push(`항로 ${r.route} — ${n} 이 잇달아 두 번`);
      if (i && pos[n] && pos[L[i - 1]] && nm(pos[L[i - 1]], pos[n]) > 400) bad.push(`항로 ${r.route} — ${L[i - 1]}→${n} 구간 ${Math.round(nm(pos[L[i - 1]], pos[n]))}NM(400 넘음)`);
    });
  });
  const zones = typeof AIRSPACE_DB !== 'undefined' ? AIRSPACE_DB : [], ids = new Set();
  zones.forEach(z => {
    if (ids.has(z.id)) bad.push(`공역 ${z.id} — id 가 겹친다`); ids.add(z.id);
    if (z.circle) {
      if (!(z.circle.r > 0) || !z.circle.c || !inBox(z.circle.c[0], z.circle.c[1])) bad.push(`공역 ${z.id} — 원의 가운데 · 반지름이 잘못`);
    } else if (!Array.isArray(z.poly) || z.poly.length < 3) bad.push(`공역 ${z.id} — 다각형 점이 셋보다 적다`);
    else if (z.poly.some(p => !inBox(p[0], p[1]))) bad.push(`공역 ${z.id} — 한반도 둘레 밖의 점`);
  });
  return { routes: routes.length, wps, zones: zones.length, bad };
}
