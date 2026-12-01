'use strict';
// ══════════════════════════════════════════════════════
// 팬더 무전기 숫자창(Collins CTL 주황 필라멘트) — 모든 기종이 함께 쓰는 그리기
//   48d-panther-lowcon.js _lc7 과 같은 조각 모양(12×20 칸 · 한 자 16) · 주황 #ff7a33 · 꺼진 조각이 엷게 비친다 · 5° 기울임
//   seg7Draw  — 캔버스(CN-235 판 그림 · RTU · 페데스탈)
//   seg7Html  — HTML 안(Bell 206 · R22 무전 · 항법 스택) — 글은 숨은 글자로도 넣어 읽을 수 있게(검사 · 화면 읽기)
//   pnlPlate · pnlKnob · pnlConc · pnlTag — 팬더 판(회색 판 · 나사 · 검은 노브 · 흰 테 이름표)
// ══════════════════════════════════════════════════════
const SEG7_COL = '#ff7a33';
const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
  A: 'abcefg', F: 'aefg', L: 'def', b: 'cdefg', t: 'defg', n: 'ceg', o: 'cdeg', P: 'abefg', d: 'bcdeg', E: 'adefg', C: 'adef', H: 'bcefg', U: 'bcdef', r: 'eg',
  S: 'afgcd', c: 'deg', '°': 'abfg', '-': 'g', '_': 'd', ' ': '' };
const SEG7S = { a: [[2, 0], [10, 0]], b: [[11, 1], [11, 9]], c: [[11, 11], [11, 19]], d: [[2, 20], [10, 20]], e: [[1, 11], [1, 19]], f: [[1, 1], [1, 9]], g: [[2, 10], [10, 10]] };
// 글자 하나의 꼴 — 아는 글자가 아니면 대문자로 · 그래도 없으면 빈칸
function _seg7Of(ch) { return SEG7[ch] !== undefined ? SEG7[ch] : SEG7[String(ch).toUpperCase()] !== undefined ? SEG7[String(ch).toUpperCase()] : ''; }
// 글의 너비(칸 단위) — 점 · 쌍점은 좁게
function _seg7Units(s) { let u = 0; for (const ch of s) u += (ch === '.' || ch === ':') ? 6 : 16; return Math.max(12, u - 4); }
// 캔버스 — (x, y, w, h) 상자 안에 검은 유리 창과 숫자. o: { col, align('center'|'right'|'left'), glass(false 면 바탕 없이), pad }
function seg7Draw(g, x, y, w, h, txt, o = {}) {
  const s = String(txt == null ? '' : txt), col = o.col || SEG7_COL;
  g.save();
  if (o.glass !== false) {
    g.fillStyle = '#0a0304'; g.fillRect(x, y, w, h);
    const gl = g.createLinearGradient(x, y, x + w, y + h); gl.addColorStop(0, 'rgba(255,255,255,0.09)'); gl.addColorStop(0.4, 'rgba(255,255,255,0.02)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(x, y, w, h);
    g.strokeStyle = '#2a2e32'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  const pad = o.pad != null ? o.pad : Math.min(h * 0.18, w * 0.06), U = _seg7Units(s);
  const k = Math.max(0.05, Math.min((h - pad * 2) / 21, (w - pad * 2) / (U + 2)));      // 칸 → 화소
  const tw = U * k, sk = Math.tan(5 * Math.PI / 180);
  let px = o.align === 'right' ? x + w - pad - tw : o.align === 'left' ? x + pad : x + (w - tw) / 2;
  const py = y + (h - 20 * k) / 2;
  g.lineCap = 'round'; g.lineWidth = Math.max(1, 2.3 * k); g.strokeStyle = col; g.fillStyle = col;
  const P = (ax, ay) => [px + ax * k + (20 - ay) * k * sk, py + ay * k];
  for (const ch of s) {
    if (ch === '.' || ch === ':') {
      g.globalAlpha = 1;
      if (ch === '.') { const [dx, dy] = P(-0.4, 18.6); g.fillRect(dx, dy, 2.6 * k, 2.6 * k); }
      else [6, 14].forEach(yy => { const [dx, dy] = P(-0.4, yy); g.fillRect(dx, dy, 2.4 * k, 2.4 * k); });
      px += 6 * k; continue;
    }
    const on = _seg7Of(ch);
    for (const [key, [[ax, ay], [bx, by]]] of Object.entries(SEG7S)) {
      g.globalAlpha = on.includes(key) ? 1 : 0.07;
      const a = P(ax, ay), b = P(bx, by);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    px += 16 * k;
  }
  g.restore();
}
// HTML — 높이 h(px) 의 SVG(바탕 없음 — 창은 부르는 쪽 CSS 가 그린다)
function seg7Html(txt, h = 48, o = {}) {
  const s = String(txt == null ? '' : txt), col = o.col || SEG7_COL, U = _seg7Units(s), k = h / 22;
  let x = 0, body = '';
  const seg = (ax, ay, bx, by) => `M${ax} ${ay}L${bx} ${by}`;
  for (const ch of s) {
    if (ch === '.') { body += `<rect x="${x - 0.4}" y="18.6" width="2.6" height="2.6" fill="${col}"/>`; x += 6; continue; }
    if (ch === ':') { body += `<rect x="${x - 0.4}" y="6" width="2.4" height="2.4" fill="${col}"/><rect x="${x - 0.4}" y="14" width="2.4" height="2.4" fill="${col}"/>`; x += 6; continue; }
    const on = _seg7Of(ch), all = Object.values(SEG7S).map(([[a, b], [c, d]]) => seg(a + x, b, c + x, d)).join('');
    const lit = on.split('').map(q => { const [[a, b], [c, d]] = SEG7S[q]; return seg(a + x, b, c + x, d); }).join('');
    body += `<path d="${all}" stroke-opacity=".07"/>` + (lit ? `<path d="${lit}"/>` : '');
    x += 16;
  }
  const W = (U + 4) * k;
  return `<span class="seg7"><svg width="${W.toFixed(1)}" height="${h}" viewBox="-2 -1 ${U + 4} 22" aria-hidden="true"><g transform="skewX(-5)" fill="none" stroke="${col}" stroke-width="2.3" stroke-linecap="round" style="filter:drop-shadow(0 0 1.2px ${col})">${body}</g></svg><span class="seg7-txt">${s.replace(/[&<>]/g, '')}</span></span>`;
}
// ── 팬더 판 조각(캔버스) ──
// 회색 판 — 위가 밝은 결 · 검은 테 · 네 귀 나사
function pnlPlate(g, x, y, w, h, o = {}) {
  g.save();
  g.fillStyle = '#0b0b0c'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
  const gr = g.createLinearGradient(x, y, x, y + h);
  if (o.dark) { gr.addColorStop(0, '#26262a'); gr.addColorStop(0.5, '#1c1c1f'); gr.addColorStop(1, '#151517'); }
  else { gr.addColorStop(0, '#57555a'); gr.addColorStop(0.5, '#4b4a4e'); gr.addColorStop(1, '#424145'); }
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 1, y + 1.5); g.lineTo(x + w - 1, y + 1.5); g.stroke();
  if (o.screws !== false) { const r = o.sr || Math.max(3, Math.min(6, Math.min(w, h) * 0.04)), m = r + 4; [[x + m, y + m], [x + w - m, y + m], [x + m, y + h - m], [x + w - m, y + h - m]].forEach(([sx, sy]) => pnlScrew(g, sx, sy, r)); }
  g.restore();
}
function pnlScrew(g, cx, cy, r) {
  g.save();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  gr.addColorStop(0, '#c9c5c2'); gr.addColorStop(0.6, '#827e7c'); gr.addColorStop(1, '#484543');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#2a2827'; g.lineWidth = Math.max(1, r * 0.28); g.beginPath(); g.moveTo(cx - r * 0.65, cy - r * 0.25); g.lineTo(cx + r * 0.65, cy + r * 0.25); g.stroke();
  g.restore();
}
// 검은 노브(흰 금) — ang: 금의 각도(도 · 12시 = 0)
function pnlKnob(g, cx, cy, r, ang = 0, o = {}) {
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(cx + r * 0.08, cy + r * 0.14, r * 1.02, 0, 7); g.fill();
  if (o.ring !== false) { g.fillStyle = '#1a1a1b'; g.beginPath(); g.arc(cx, cy, r * 1.18, 0, 7); g.fill(); g.strokeStyle = '#aaa6a6'; g.lineWidth = Math.max(1, r * 0.08); g.stroke(); }
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  if (o.grey) { gr.addColorStop(0, '#a7a3a4'); gr.addColorStop(0.6, '#757173'); gr.addColorStop(1, '#4a4749'); }
  else { gr.addColorStop(0, '#58585d'); gr.addColorStop(0.5, '#222225'); gr.addColorStop(1, '#0a0a0b'); }
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#3c3c40'; g.lineWidth = 1; g.stroke();
  const a = ang * Math.PI / 180;
  g.strokeStyle = '#f4f2f0'; g.lineWidth = Math.max(1.4, r * 0.14); g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx + Math.sin(a) * r * 0.25, cy - Math.cos(a) * r * 0.25); g.lineTo(cx + Math.sin(a) * r * 0.88, cy - Math.cos(a) * r * 0.88); g.stroke();
  g.restore();
}
// 겹노브(바깥 MHz 회색 · 안 kHz 검정)
function pnlConc(g, cx, cy, r) {
  pnlKnob(g, cx, cy, r, 0, { grey: true });
  pnlKnob(g, cx, cy, r * 0.58, 30, { ring: false });
}
// 흰 테 이름표(VHF · NAV) — vert 면 세로 글
function pnlTag(g, x, y, w, h, txt, vert) {
  g.save();
  g.fillStyle = '#0c0c0d'; g.fillRect(x, y, w, h); g.strokeStyle = '#e6e2e2'; g.lineWidth = 1.5; g.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
  g.fillStyle = '#f2efed'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = Math.min(vert ? w * 0.72 : h * 0.62, 14); g.font = `bold ${fs}px Arial, sans-serif`;
  g.translate(x + w / 2, y + h / 2); if (vert) g.rotate(-Math.PI / 2); g.fillText(txt, 0, 0.5);
  g.restore();
}
// 판 위 흰 글자
function pnlText(g, txt, x, y, fs, o = {}) {
  g.save(); g.fillStyle = o.col || '#f2efed'; g.font = `bold ${fs}px Arial, sans-serif`; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.restore();
}
// 큰 겹노브(팬더 ADF · CTL — 톱니 바깥 고리 · 흰 테 · 검은 안 노브)
function pnlBigKnob(g, cx, cy, R) {
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(cx + R * 0.05, cy + R * 0.1, R * 1.02, 0, 7); g.fill();
  const o = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
  o.addColorStop(0, '#3a3a3e'); o.addColorStop(0.7, '#1a1a1c'); o.addColorStop(1, '#0a0a0b');
  g.fillStyle = o; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.strokeStyle = '#4a4a4f'; g.lineWidth = Math.max(1, R * 0.05);                      // 톱니
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); g.lineTo(cx + Math.cos(a) * R * 0.97, cy + Math.sin(a) * R * 0.97); g.stroke(); }
  g.strokeStyle = '#f2efed'; g.lineWidth = Math.max(1.5, R * 0.07); g.beginPath(); g.arc(cx, cy, R * 0.64, 0, 7); g.stroke();   // 흰 테
  const n = g.createRadialGradient(cx - R * 0.15, cy - R * 0.2, R * 0.05, cx, cy, R * 0.56);
  n.addColorStop(0, '#2c2c30'); n.addColorStop(0.7, '#121214'); n.addColorStop(1, '#060607');
  g.fillStyle = n; g.beginPath(); g.arc(cx, cy, R * 0.56, 0, 7); g.fill();
  const c = g.createRadialGradient(cx - R * 0.08, cy - R * 0.1, R * 0.02, cx, cy, R * 0.3);
  c.addColorStop(0, '#8a8582'); c.addColorStop(0.6, '#55504e'); c.addColorStop(1, '#2a2827');
  g.fillStyle = c; g.beginPath(); g.arc(cx, cy, R * 0.3, 0, 7); g.fill();
  g.restore();
}
// 흰 사각 누름 단추(STO · TEST) — on 이면 안쪽이 주황으로 밝다
function pnlPush(g, cx, cy, sz, on) {
  g.save();
  g.fillStyle = '#060607'; g.fillRect(cx - sz / 2 - 2, cy - sz / 2 - 2, sz + 4, sz + 4);
  const gr = g.createLinearGradient(0, cy - sz / 2, 0, cy + sz / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#c9c4c2');
  g.fillStyle = on ? '#ffb45a' : gr; g.fillRect(cx - sz / 2, cy - sz / 2, sz, sz);
  if (on) { g.shadowColor = '#ff8a2a'; g.shadowBlur = sz * 0.6; g.fillRect(cx - sz / 2, cy - sz / 2, sz, sz); }
  g.restore();
}
// 팬더 하부 콘솔 무전 · 항법 제어기(Collins CTL — 사진 B: ADF) 한 대 — 240×182 칸을 (x, y, w, h) 에 맞춰 그린다
//   o: { act, pre, preHi(기억 채널 · 밝게), name, unit('MHz'), ann: [[글, 켜짐, 색]], xfr, btns: [[글, 켜짐]], hit(i|'xfr'|'kO-'|'kO+'|'kI-'|'kI+', x, y, w, h) }
function pnlCtl(g, x, y, w, h, o) {
  const s = Math.min(w / 240, h / 182), X = x + (w - 240 * s) / 2, Y = y + (h - 182 * s) / 2;
  const P = (a, b) => [X + a * s, Y + b * s];
  g.save();
  pnlPlate(g, X, Y, 240 * s, 182 * s, { sr: Math.max(2, 4 * s) });
  g.fillStyle = '#0a0a0b'; g.fillRect(...P(12, 8), 216 * s, 166 * s);
  // 위 — 검은 유리(사용 · 예비 주파수 · 알림 글)
  g.fillStyle = '#0a0406'; g.fillRect(...P(14, 10), 212 * s, 74 * s);
  g.fillStyle = 'rgba(233,229,229,0.85)'; g.fillRect(...P(34, 11), 30 * s, 3.4 * s);
  seg7Draw(g, ...P(16, 16), 168 * s, 36 * s, o.act, { glass: false, align: 'left' });
  seg7Draw(g, ...P(16, 52), 150 * s, 26 * s, o.pre, { glass: false, align: 'left', col: o.preHi ? '#ffb43a' : undefined });
  (o.ann || []).forEach(([t, on, col], i) => {
    const [ax, ay] = P(224, 79 - (o.ann.length - 1 - i) * 10);
    g.save(); g.font = `bold ${Math.max(5, 8 * s)}px Arial, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.fillStyle = on ? (col || '#ff7a33') : 'rgba(255,122,51,0.12)'; if (on) { g.shadowColor = col || '#ff7a33'; g.shadowBlur = 6 * s; }
    g.fillText(t, ax, ay); g.restore();
  });
  // XFR 레버(흰 사다리꼴 · 은빛 머리)
  if (o.xfr !== false) {
    const [lx, ly] = P(204, 38);
    g.fillStyle = '#f4f1ef'; g.beginPath(); g.moveTo(lx - 7 * s, ly - 22 * s); g.lineTo(lx + 7 * s, ly - 22 * s); g.lineTo(lx + 5 * s, ly - 4 * s); g.lineTo(lx - 5 * s, ly - 4 * s); g.closePath(); g.fill();
    pnlScrew(g, lx, ly + 4 * s, 9 * s);
    if (o.hit) o.hit('xfr', lx - 14 * s, ly - 26 * s, 28 * s, 44 * s);
  }
  // 갈라진 금 · 아래 회색 판
  const gr = g.createLinearGradient(0, Y + 86 * s, 0, Y + 172 * s); gr.addColorStop(0, '#4a4a52'); gr.addColorStop(1, '#36363c');
  g.fillStyle = gr; g.fillRect(...P(14, 86), 212 * s, 86 * s);
  g.strokeStyle = 'rgba(232,228,230,0.75)'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(...P(14, 85)); g.lineTo(...P(226, 85)); g.stroke();
  // 누름 단추 — 두 줄(글은 위)
  (o.btns || []).forEach(([t, on], i) => {
    const [bx, by] = P(34 + (i % 3) * 40, 116 + (i / 3 | 0) * 40);
    pnlText(g, t, bx, by - 15 * s, Math.max(6, 8.6 * s));
    pnlPush(g, bx, by, 15 * s, on);
    if (o.hit) o.hit(i, bx - 16 * s, by - 22 * s, 32 * s, 34 * s);
  });
  // 큰 겹노브 — 바깥 고리 = MHz · 안 = kHz(왼쪽 −, 오른쪽 +)
  const [kx, ky] = P(186, 132), R = 34 * s;
  pnlBigKnob(g, kx, ky, R);
  pnlText(g, o.name || '', ...P(224, 96), Math.max(6, 10 * s), { align: 'right' });
  if (o.hit) {
    o.hit('kO-', kx - R, ky - R, R * 0.45, R * 2); o.hit('kO+', kx + R * 0.55, ky - R, R * 0.45, R * 2);
    o.hit('kI-', kx - R * 0.55, ky - R * 0.55, R * 0.55, R * 1.1); o.hit('kI+', kx, ky - R * 0.55, R * 0.55, R * 1.1);
  }
  // 투명 덮개 — 비스듬한 빛
  const ac = g.createLinearGradient(...P(12, 8), ...P(228, 174));
  ac.addColorStop(0, 'rgba(233,236,255,0.13)'); ac.addColorStop(0.4, 'rgba(233,236,255,0.03)'); ac.addColorStop(0.62, 'rgba(233,236,255,0.09)'); ac.addColorStop(1, 'rgba(233,236,255,0.02)');
  g.fillStyle = ac; g.fillRect(...P(12, 8), 216 * s, 166 * s);
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1.4 * s; g.strokeRect(...P(12, 8), 216 * s, 166 * s);
  g.restore();
}
