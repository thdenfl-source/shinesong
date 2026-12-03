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
function _seg7Units(s) { let u = 0; for (const ch of s) u += (ch === '.' || ch === ':') ? 7 : 16; return Math.max(12, u - 4); }
// 캔버스 — (x, y, w, h) 상자 안에 검은 유리 창과 숫자. o: { col, align('center'|'right'|'left'), glass(false 면 바탕 · 유리 빛 없이), bg(false 면 바탕 없이 유리 빛만), glare(false 면 유리 빛 없이), pad }
function seg7Draw(g, x, y, w, h, txt, o = {}) {
  const s = String(txt == null ? '' : txt), col = o.col || SEG7_COL;
  g.save();
  if (o.glass !== false && o.bg !== false) {
    g.fillStyle = '#0a0304'; g.fillRect(x, y, w, h);
    const gl = g.createLinearGradient(x, y, x + w, y + h); gl.addColorStop(0, 'rgba(255,255,255,0.09)'); gl.addColorStop(0.4, 'rgba(255,255,255,0.02)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(x, y, w, h);
    g.strokeStyle = '#2a2e32'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  // 덮개 유리의 빛 — 숫자 위에 얹는다(팬더 lc-acr: 비스듬한 두 줄기 · 위쪽 번쩍임)
  const glare = () => {
    if (o.glass === false || o.glare === false) return;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const ac = g.createLinearGradient(x, y, x + w, y + h);
    ac.addColorStop(0, 'rgba(233,236,255,0.16)'); ac.addColorStop(0.38, 'rgba(233,236,255,0.03)'); ac.addColorStop(0.6, 'rgba(233,236,255,0.11)'); ac.addColorStop(0.7, 'rgba(233,236,255,0.02)'); ac.addColorStop(1, 'rgba(233,236,255,0.04)');
    g.fillStyle = ac; g.fillRect(x, y, w, h);
    const tp = g.createLinearGradient(0, y, 0, y + h * 0.42); tp.addColorStop(0, 'rgba(255,255,255,0.13)'); tp.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = tp; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * 0.18); g.quadraticCurveTo(x + w * 0.5, y + h * 0.42, x, y + h * 0.3); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 1, y + 1.5); g.lineTo(x + w - 1, y + 1.5); g.stroke();
    g.restore();
  };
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
      if (ch === '.') { const [dx, dy] = P(1.2, 18.6); g.fillRect(dx, dy, 2.6 * k, 2.6 * k); }
      else [6, 14].forEach(yy => { const [dx, dy] = P(1.2, yy); g.fillRect(dx, dy, 2.4 * k, 2.4 * k); });
      px += 7 * k; continue;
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
  glare();
}
// HTML — 높이 h(px) 의 SVG(바탕 없음 — 창은 부르는 쪽 CSS 가 그린다)
function seg7Html(txt, h = 48, o = {}) {
  const s = String(txt == null ? '' : txt), col = o.col || SEG7_COL, U = _seg7Units(s), k = h / 22;
  let x = 0, body = '';
  const seg = (ax, ay, bx, by) => `M${ax} ${ay}L${bx} ${by}`;
  for (const ch of s) {
    if (ch === '.') { body += `<rect x="${x + 1.2}" y="18.6" width="2.6" height="2.6" fill="${col}"/>`; x += 7; continue; }
    if (ch === ':') { body += `<rect x="${x + 1.2}" y="6" width="2.4" height="2.4" fill="${col}"/><rect x="${x + 1.2}" y="14" width="2.4" height="2.4" fill="${col}"/>`; x += 7; continue; }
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
