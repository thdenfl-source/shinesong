#!/usr/bin/env node
// 관리 2 — 되풀이 소리를 줄인다: tools/sounds/*.wav(원본 · 22.05kHz 16비트 모노 · 끊김 없이 되풀이되게 다듬은 것)
//   → sounds/*.mp3(64kbps · 한 바퀴를 두 번 이어 담는다) · 표본 수 표(js/00-ui.js SND_LOOP_N)
//   MP3 는 앞뒤에 빈 틈(인코더 지연 · 채움)이 붙을 수 있어 통째로 되풀이하면 '툭' 한다 —
//   두 바퀴를 담고 가운데서 꼭 한 바퀴(원본 표본 수)만 되풀이한다(00-ui.js sndLoopPts · 해독기가 틈을 떼든 안 떼든 맞다).
//   node tools/sounds/encode.mjs          → MP3 를 다시 만들고 표를 쓴다(ffmpeg 가 있어야 한다)
//   node tools/sounds/encode.mjs --check  → 원본마다 MP3 가 있고 표가 원본 표본 수와 같은지만 본다(npm run check · ffmpeg 없이)
//   원본을 다시 만들려면 같은 곳의 *.py(합성 · 녹음 다듬기)에 출력 폴더로 tools/sounds 를 준다.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SRC = path.join(ROOT, 'tools/sounds'), OUT = path.join(ROOT, 'sounds'), UI = path.join(ROOT, 'js/00-ui.js');
const CHECK = process.argv.includes('--check');
const RATE = 22050, KBPS = 64;

// WAV 머리 — 22.05kHz 16비트 모노 · data 덩이의 표본 수
function wavFrames(f) {
  const b = fs.readFileSync(f);
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WAVE') throw new Error(`${f} — WAV 가 아니다`);
  let off = 12, fmt = null;
  while (off + 8 <= b.length) {
    const id = b.toString('latin1', off, off + 4), len = b.readUInt32LE(off + 4);
    if (id === 'fmt ') fmt = { ch: b.readUInt16LE(off + 10), sr: b.readUInt32LE(off + 12), bits: b.readUInt16LE(off + 22) };
    if (id === 'data') {
      if (!fmt || fmt.ch !== 1 || fmt.bits !== 16 || fmt.sr !== RATE) throw new Error(`${f} — 22.05kHz 16비트 모노가 아니다`);
      return len / 2;
    }
    off += 8 + len + (len & 1);
  }
  throw new Error(`${f} — data 덩이가 없다`);
}

const names = fs.readdirSync(SRC).filter(f => f.endsWith('.wav')).map(f => f.slice(0, -4)).sort();
const table = Object.fromEntries(names.map(n => [n, wavFrames(path.join(SRC, n + '.wav'))]));
const line = `const SND_LOOP_N = { ${names.map(n => `'${n}': ${table[n]}`).join(', ')} };`;
const ui = fs.readFileSync(UI, 'utf8'), re = /const SND_LOOP_N = \{[^}]*\};/;
if (!re.test(ui)) { console.error('✗ js/00-ui.js 에서 const SND_LOOP_N = { … }; 를 찾지 못했다'); process.exit(1); }

if (CHECK) {
  const bad = [];
  if (ui.match(re)[0] !== line) bad.push('js/00-ui.js SND_LOOP_N 이 원본 표본 수와 다르다');
  for (const n of names) if (!fs.existsSync(path.join(OUT, n + '.mp3'))) bad.push(`sounds/${n}.mp3 가 없다`);
  for (const f of fs.readdirSync(OUT)) if (!names.includes(f.replace(/\.\w+$/, ''))) bad.push(`sounds/${f} — 원본(tools/sounds)이 없다`);
  if (bad.length) { bad.forEach(b => console.error('✗ ' + b)); console.error('  → node tools/sounds/encode.mjs 로 다시 만든다'); process.exit(1); }
  console.log(`✓ 소리 ${names.length}개 — MP3 · 되풀이 표 맞음`);
  process.exit(0);
}

fs.mkdirSync(OUT, { recursive: true });
let wav = 0, mp3 = 0;
for (const n of names) {
  const src = path.join(SRC, n + '.wav'), dst = path.join(OUT, n + '.mp3');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-i', src, '-filter_complex', '[0][1]concat=n=2:v=0:a=1',
    '-c:a', 'libmp3lame', '-b:a', KBPS + 'k', '-ar', String(RATE), '-ac', '1',
    '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', dst]);
  wav += fs.statSync(src).size; mp3 += fs.statSync(dst).size;
}
fs.writeFileSync(UI, ui.replace(re, line));
console.log(`소리 ${names.length}개 — WAV ${(wav / 1048576).toFixed(2)}MB → MP3 ${(mp3 / 1048576).toFixed(2)}MB (두 바퀴씩 · ${KBPS}kbps) · SND_LOOP_N 을 썼다`);
