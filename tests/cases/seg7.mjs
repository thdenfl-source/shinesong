// 팬더 무전기 숫자창(60-seg7.js) — CN-235 숫자창 · 페데스탈 무전기 판 · Bell 206 무전 · 항법 스택이 같은 주황 일곱 조각으로
import { reopenApp } from '../lib/env.mjs';
export const name = '필라멘트 숫자창';
export const ac = 'cn235';   // 처음부터 이 기종으로 연다(tests/run.mjs)

// 기종을 바꿔 새 탭으로 연다(다시 불러오지 않는다 — tests/lib/env.mjs reopenApp) · 새 탭을 돌려준다: page = await open(page, 'b206')
async function open(page, ac) {
  if (new URL(page.url()).searchParams.get('ac') !== ac) page = await reopenApp(page, { ac });   // 새 탭으로(다시 불러오지 않는다)
  await page.waitForFunction(() => typeof selectPanel === 'function' && typeof seg7Draw === 'function' && typeof S === 'object', null, { timeout: 30000 });
  await page.getByText('시작하기').click().catch(() => {});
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
}
