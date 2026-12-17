#!/usr/bin/env node
// FCP 패널(아두이노 메가) 코드 → 시뮬레이터가 바로 올릴 수 있는 HEX 로 굽는다.
//   node tools/build-fcp-fw.mjs          → docs/fcp_panel/fcp_panel.ino 를 컴파일해 js/13c-fcpfw.js 를 다시 쓴다
//   node tools/build-fcp-fw.mjs --check  → 컴파일 없이, js/13c-fcpfw.js 가 지금 .ino 로 구운 것인지만 본다
// 준비물(우분투): sudo apt-get install -y gcc-avr avr-libc arduino-core-avr
//   ARDUINO_AVR=<…/hardware/arduino/avr> 로 다른 아두이노 코어 자리를 줄 수 있다(기본 /usr/share/arduino/hardware/arduino/avr).
// .ino 를 고친 뒤에는 꼭 이것을 돌린다 — 검사(FCP SIMPLE)가 .ino 와 HEX 의 짝(sha256)을 맞춰 본다.
// 주의: 아두이노 IDE 와 달리 함수 머리(원형)를 만들어 주지 않는다 — .ino 안에서 함수는 부르기 전에 먼저 적는다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const INO = 'docs/fcp_panel/fcp_panel.ino', OUT = 'js/13c-fcpfw.js';
const MAX = 253952;   // 메가 2560 — 부트로더(8KB) 를 뺀 자리
const src = fs.readFileSync(INO, 'utf8');
const sha = crypto.createHash('sha256').update(src).digest('hex');

if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  const m = cur.match(/sha256: '([0-9a-f]{64})'/);
  if (m && m[1] === sha) { console.log('FCP 패널 HEX 가 .ino 와 짝이 맞습니다'); process.exit(0); }
  console.error(`${OUT} 가 ${INO} 와 짝이 맞지 않습니다 — node tools/build-fcp-fw.mjs 로 다시 구우세요`);
  process.exit(1);
}

const CORE = process.env.ARDUINO_AVR || '/usr/share/arduino/hardware/arduino/avr';
if (!fs.existsSync(path.join(CORE, 'cores/arduino/Arduino.h'))) {
  console.error(`아두이노 코어가 없습니다: ${CORE}\n  sudo apt-get install -y gcc-avr avr-libc arduino-core-avr`);
  process.exit(1);
}
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'] }).toString();
const ccVer = run('avr-gcc', ['-dumpversion']).trim();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fcpfw-'));
// platform.txt(arduino avr) 의 컴파일 깃발 — IDE 로 구운 것과 같은 크기 · 같은 동작이 되도록
const MCU = ['-mmcu=atmega2560', '-DF_CPU=16000000L', '-DARDUINO=10819', '-DARDUINO_AVR_MEGA2560', '-DARDUINO_ARCH_AVR'];
const INC = ['-I' + path.join(CORE, 'cores/arduino'), '-I' + path.join(CORE, 'variants/mega')];
const C = ['-c', '-Os', '-w', '-std=gnu11', '-ffunction-sections', '-fdata-sections', '-flto', '-fno-fat-lto-objects'];
const CPP = ['-c', '-Os', '-w', '-std=gnu++11', '-fpermissive', '-fno-exceptions', '-ffunction-sections', '-fdata-sections',
  '-fno-threadsafe-statics', '-Wno-error=narrowing', '-flto'];
const S = ['-c', '-x', 'assembler-with-cpp', '-flto'];
try {
  const coreDir = path.join(CORE, 'cores/arduino'), objs = [];
  for (const f of fs.readdirSync(coreDir).sort()) {
    const ext = path.extname(f), o = path.join(tmp, f + '.o'), inp = path.join(coreDir, f);
    if (ext === '.c') run('avr-gcc', [...C, ...MCU, ...INC, inp, '-o', o]);
    else if (ext === '.cpp') run('avr-g++', [...CPP, ...MCU, ...INC, inp, '-o', o]);
    else if (ext === '.S') run('avr-gcc', [...S, ...MCU, ...INC, inp, '-o', o]);
    else continue;
    objs.push(o);
  }
  const lib = path.join(tmp, 'core.a');
  run('avr-gcc-ar', ['rcs', lib, ...objs]);
  const cpp = path.join(tmp, 'fcp_panel.ino.cpp');
  fs.writeFileSync(cpp, '#include <Arduino.h>\n#line 1 "fcp_panel.ino"\n' + src);
  run('avr-g++', [...CPP, ...MCU, ...INC, cpp, '-o', cpp + '.o']);
  const elf = path.join(tmp, 'fcp_panel.elf'), hexF = path.join(tmp, 'fcp_panel.hex');
  run('avr-gcc', ['-w', '-Os', '-flto', '-fuse-linker-plugin', '-Wl,--gc-sections', '-mmcu=atmega2560', '-o', elf, cpp + '.o', lib, '-lm']);
  run('avr-objcopy', ['-O', 'ihex', '-R', '.eeprom', elf, hexF]);
  const hex = fs.readFileSync(hexF, 'utf8').trim().split(/\r?\n/);
  // 실제 바이트 수(자료 줄의 길이 합)
  const bytes = hex.reduce((n, l) => n + (l.slice(7, 9) === '00' ? parseInt(l.slice(1, 3), 16) : 0), 0);
  if (bytes > MAX) throw new Error(`코드가 너무 큽니다: ${bytes} > ${MAX}`);
  // 관리 10 — 이 파일 안의 이름은 묶어 두고 FCPFW 만 내놓는다(tools/scope-wrap.mjs 와 같은 꼴)
  const out = `// FCP 패널(아두이노 메가 2560) 코드 — tools/build-fcp-fw.mjs 가 ${INO} 를 컴파일해 만든 파일(손으로 고치지 않는다)
// 조종장치 화면의 '패널 코드 올리기'가 이 HEX 를 USB 로 메가에 올린다 · '코드 받기'는 src 를 .ino 로 내려준다.
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const FCPFW = {
    name: 'fcp_panel.ino', board: 'Arduino Mega 2560', cc: 'avr-gcc ${ccVer}',
    sha256: '${sha}', bytes: ${bytes},
    src: ${JSON.stringify(src)},
    hex: [
${hex.map(l => `      '${l}',`).join('\n')}
    ].join('\\n'),
  };
  Object.assign(self, { FCPFW });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
`;
  fs.writeFileSync(OUT, out);
  console.log(`${OUT} — ${bytes} 바이트 (메가 자리의 ${(bytes / MAX * 100).toFixed(1)}%) · avr-gcc ${ccVer}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
