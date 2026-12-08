// 팬더 무전기 숫자창(02b-gauges.js seg7Draw · seg7Html · seg7Path) — CN-235 숫자창 · 페데스탈 무전기 판 · Bell 206 무전 · 항법 스택이 같은 주황 일곱 조각으로
import fs from 'node:fs';
import path from 'node:path';
import { reopenApp, appStarted, ROOT } from '../lib/env.mjs';
export const name = '필라멘트 숫자창';
export const ac = 'cn235';   // 처음부터 이 기종으로 연다(tests/run.mjs)

// 기종을 바꿔 새 탭으로 연다(다시 불러오지 않는다 — tests/lib/env.mjs reopenApp) · 새 탭을 돌려준다: page = await open(page, 'b206')
async function open(page, ac) {
  if (new URL(page.url()).searchParams.get('ac') !== ac) page = await reopenApp(page, { ac });   // 새 탭으로(다시 불러오지 않는다)
  await page.waitForFunction(() => typeof selectPanel === 'function' && typeof seg7Draw === 'function' && typeof S === 'object', null, { timeout: 30000 });
  await appStarted(page);
  await page.waitForTimeout(800);
  return page;
}
export async function run(page, t) {
  page = await open(page, 'cn235');
  const cn = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = {};
    const h = seg7Html('118.85', 40); o.html = /<svg/.test(h) && /seg7-txt">118\.85</.test(h);
    // 숫자 조각을 그리는지(꺼진 조각까지 7 획 × 글자 수)
    const c = document.createElement('canvas'); c.width = 200; c.height = 60; const g = c.getContext('2d');
    let n = 0; const st = g.stroke.bind(g); g.stroke = () => { n++; st(); };
    seg7Draw(g, 0, 0, 200, 60, '7000', { glare: false }); o.strokes = n;
    o.lit = (() => { const d = g.getImageData(0, 0, 200, 60).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 80 && d[i + 1] < 160 && d[i + 2] < 90) k++; return k; })();
    // 페데스탈 그림 — 무전기 넷 · 토크 · ATC 를 일곱 조각으로(seg7Draw) · RTU 와 같은 그림(cnRtuDraw)
    const seen = [], o7 = window.seg7Draw, oc = window.cnRtuDraw;
    let conc = 0; window.seg7Draw = function (g2, x, y, ww, hh, s, op) { seen.push(String(s)); return o7.apply(this, arguments); };
    window.cnRtuDraw = function () { conc++; return oc.apply(this, arguments); };
    try { const cv = document.createElement('canvas'); cv.width = 700; cv.height = 1000; cnPedDraw(cv.getContext('2d')); } finally { window.seg7Draw = o7; window.cnRtuDraw = oc; }
    o.ped = seen; o.conc = conc;
    return o;
  });
  t.ok(cn.html && cn.strokes === 28 && cn.lit > 80, `일곱 조각 — 글자마다 7 획(꺼진 조각은 엷게 · ${cn.strokes}) · 주황으로 켜진다 · HTML 판은 숨은 글자를 함께`);
  t.ok(cn.ped.length >= 10 && cn.ped.some(s => /^\d{3}\.\d{2,3}$/.test(s)) && cn.conc === 4, `CN-235 페데스탈 — NAV · COM 넷(사용 · 예비) · 토크 · ATC 가 팬더 숫자창 · NAV · COM 넷이 RTU 와 같은 팬더 제어기 (${cn.ped.slice(0, 6).join(' / ')})`);

  page = await open(page, 'b206');
  const bb = await page.evaluate(async () => {
    selectPanel('right', 'lcon', true); await new Promise(r => setTimeout(r, 900));
    b206r.com.on = true; b206rRender();
    const d = document.querySelector('#b206rad [data-b2r="com"]');
    return { svg: d ? d.querySelectorAll('.seg7 svg').length : -1, txt: d ? d.textContent : '' };
  });
  t.ok(bb.svg === 2 && /\d{3}\.\d{2}/.test(bb.txt), `Bell 206 COMM — 사용 · 예비 주파수가 팬더 숫자창(${bb.svg}개 · ${bb.txt})`);

  // CN-235 RTU 창 — 네 대가 팬더 제어기 · 누를 자리(XFR · MEM · STO · TEST · ACT · GUARD · 겹노브 넷)가 그대로
  page = await open(page, 'cn235');
  const rtu = await page.evaluate(() => {
    let n = 0; const oc = window.pnlBigKnob; window.pnlBigKnob = function () { n++; return oc.apply(this, arguments); };
    const c = document.createElement('canvas'); c.width = 1000; c.height = 640;
    _cnHits = []; _cnOX = 0; _cnOY = 0;
    try { cnRtuPage(c.getContext('2d')); } finally { window.pnlBigKnob = oc; }
    const hits = _cnHits.length; _cnHits = null;
    const a0 = cn.rtu.com1.act, p0 = cn.rtu.com1.pre; rtuXfr('com1'); const sw = cn.rtu.com1.act === p0 && cn.rtu.com1.pre === a0; rtuXfr('com1');
    return { n, hits, sw };
  });
  t.ok(rtu.n === 4 && rtu.hits >= 4 * 9 + 2 + 7 && rtu.sw, `CN-235 RTU — 배치(XFR · MEM · STO · TEST · ACT · GUARD)는 그대로 · 겹노브 넷이 팬더 톱니 노브(${rtu.n}) · 누를 자리 ${rtu.hits} · XFR 로 사용 ⇄ 예비`);

  // 단순화 13 — 일곱 조각 꼴(어느 조각이 켜지나 · 조각 자리)은 02b-gauges.js 한 곳 · SVG 숫자(Bell 무전 · 팬더 하부 콘솔 · KA-32 · S-92)는 seg7Path 로 조각을 고른다
  const one = await page.evaluate(async () => {
    const o = {};
    const [off, on] = seg7Path('7'); o.p7 = [off.split('M').length - 1, on.split('M').length - 1].join(',');   // 7 = 켜진 a b c · 꺼진 넷
    let n = 0; const p0 = seg7Path; seg7Path = function () { n++; return p0.apply(this, arguments); };
    try { seg7Html('118.85', 40); } finally { seg7Path = p0; }
    o.html = n;
    return o;
  });
  // 앱 파일을 읽어 본다(기종 전용 파일까지) — 조각 표 · 조각 자리는 한 곳 · 없을 때 대신 그리던 사본은 없다
  { const js = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')), src = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'), nm = f => f.replace(/\.js$/, '');
    one.table = js.filter(f => /'abcdefg'|SEG7S\s*=/.test(src(f))).map(nm);
    one.use = js.filter(f => /\bseg7Path\(/.test(src(f))).map(nm);
    one.fallback = js.filter(f => /typeof (seg7Draw|seg7Html|seg7Path|SEG7S|_seg7Of|_seg7Units|pnlPlate|pnlScrew|pnlKnob|pnlBigKnob|glassDial|glassBar)\b/.test(src(f))).map(nm); }
  t.ok(one.p7 === '4,3' && one.html === 5, `seg7Path — 글자 하나의 꺼진 · 켜진 조각(7 → ${one.p7}) · seg7Html 도 이것으로(${one.html}번 — 점 빼고 다섯 글자)`);
  t.ok(one.table.join() === '02b-gauges' && ['02b-gauges', '48d-panther-lowcon', '62b-ka32con', '63f-s92con-ped'].every(f => one.use.includes(f)) && one.fallback.length === 0,
    `일곱 조각 표는 02b-gauges.js 한 곳(${one.table.join(' ')}) · 쓰는 곳 ${one.use.join(' · ')} · 없을 때 대신 그리던 사본 ${one.fallback.length}곳`);
}
