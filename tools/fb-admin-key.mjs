// 💡 건의사항(js/73-feedback.js) 관리자 열쇠 — 비밀번호 글자는 어디에도 적지 않는다(코드 · 검사 · 문서 · 커밋)
//   의견은 관리자 공개 열쇠(ECDH P-256)로 암호화해 보내고, 관리자는 비밀번호로 잠근 개인 열쇠를 풀어 읽는다.
//   상태(읽음 · 반영 · 정리)는 관리자 서명 열쇠(ECDSA P-256)로 서명한다 — 보낸 기기가 가짜 상태에 속지 않게.
//   잠금: PBKDF2-SHA-256(비밀번호 — 한글 자판으로 친 것도 영문 글쇠로 바꿔서) → AES-256-GCM 으로 두 개인 열쇠를 감싼다.
//
//   새 열쇠(지금 받은 의견은 못 읽게 된다):   node tools/fb-admin-key.mjs --new      (표준 입력 첫 줄 = 비밀번호)
//   비밀번호만 바꾸기(열쇠는 그대로):         node tools/fb-admin-key.mjs --rewrap   (첫 줄 = 지금 비밀번호 · 둘째 줄 = 새 비밀번호)
//   맞는지 보기:                              node tools/fb-admin-key.mjs --check    (첫 줄 = 비밀번호)
//   찍어 준 FB_KEYS 를 js/73-feedback.js 에 그대로 넣는다. 비밀번호는 명령줄 인자로 넘기지 않는다(셸 기록에 남는다).
import fs from 'node:fs';
import path from 'node:path';
import { webcrypto as C } from 'node:crypto';

const S = C.subtle, ITER = 310000;
const b64 = u => Buffer.from(u).toString('base64'), u8 = s => new Uint8Array(Buffer.from(s, 'base64'));
// 한글 자판으로 친 글 → 같은 글쇠의 영문(73-feedback.js fbQwerty 와 같다)
const KEYS = { 'ㄱ': 'r', 'ㄲ': 'R', 'ㄴ': 's', 'ㄷ': 'e', 'ㄸ': 'E', 'ㄹ': 'f', 'ㅁ': 'a', 'ㅂ': 'q', 'ㅃ': 'Q', 'ㅅ': 't', 'ㅆ': 'T', 'ㅇ': 'd', 'ㅈ': 'w', 'ㅉ': 'W', 'ㅊ': 'c', 'ㅋ': 'z', 'ㅌ': 'x', 'ㅍ': 'v', 'ㅎ': 'g',
  'ㅏ': 'k', 'ㅐ': 'o', 'ㅑ': 'i', 'ㅒ': 'O', 'ㅓ': 'j', 'ㅔ': 'p', 'ㅕ': 'u', 'ㅖ': 'P', 'ㅗ': 'h', 'ㅘ': 'hk', 'ㅙ': 'ho', 'ㅚ': 'hl', 'ㅛ': 'y', 'ㅜ': 'n', 'ㅝ': 'nj', 'ㅞ': 'np', 'ㅟ': 'nl', 'ㅠ': 'b', 'ㅡ': 'm', 'ㅢ': 'ml', 'ㅣ': 'l',
  'ㄳ': 'rt', 'ㄵ': 'sw', 'ㄶ': 'sg', 'ㄺ': 'fr', 'ㄻ': 'fa', 'ㄼ': 'fq', 'ㄽ': 'ft', 'ㄾ': 'fx', 'ㄿ': 'fv', 'ㅀ': 'fg', 'ㅄ': 'qt' };
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
function qwerty(s) {
  let o = ''; s = String(s).normalize('NFC');
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c >= 0xac00 && c <= 0xd7a3) { const n = c - 0xac00; o += KEYS[CHO[Math.floor(n / 588)]] + KEYS[JUNG[Math.floor((n % 588) / 28)]] + (n % 28 ? KEYS[JONG[n % 28]] : ''); }
    else o += KEYS[ch] || ch;
  }
  return o;
}
async function lockKey(pw, salt, n) {
  const base = await S.importKey('raw', new TextEncoder().encode(qwerty(pw)), 'PBKDF2', false, ['deriveKey']);
  return S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: n }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function wrap(pw, priv) {
  const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12));
  const k = await lockKey(pw, salt, ITER);
  const c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(priv))));
  return { s: b64(salt), i: b64(iv), n: ITER, c: b64(c) };
}
async function unwrap(pw, L) {
  const k = await lockKey(pw, u8(L.s), L.n);
  return JSON.parse(new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv: u8(L.i) }, k, u8(L.c))));
}
function current() {   // js/73-feedback.js 의 FB_KEYS
  const src = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../js/73-feedback.js'), 'utf8');
  const m = src.match(/const FB_KEYS = (\{[\s\S]*?\n\});/); if (!m) throw new Error('FB_KEYS 를 찾지 못했다');
  return Function(`return ${m[1]}`)();
}
const show = K => console.log(`const FB_KEYS = {\n  pub: '${K.pub}',\n  sig: '${K.sig}',\n  lock: { s: '${K.lock.s}', i: '${K.lock.i}', n: ${K.lock.n}, c: '${K.lock.c}' },\n};`);

const lines = fs.readFileSync(0, 'utf8').split(/\r?\n/);
const mode = process.argv[2];
if (mode === '--new') {
  if (!lines[0]) throw new Error('표준 입력 첫 줄에 비밀번호');
  const e = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const g = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const priv = { e: b64(await S.exportKey('pkcs8', e.privateKey)), g: b64(await S.exportKey('pkcs8', g.privateKey)) };
  show({ pub: b64(await S.exportKey('raw', e.publicKey)), sig: b64(await S.exportKey('raw', g.publicKey)), lock: await wrap(lines[0], priv) });
} else if (mode === '--rewrap') {
  if (!lines[0] || !lines[1]) throw new Error('첫 줄 = 지금 비밀번호 · 둘째 줄 = 새 비밀번호');
  const K = current(), priv = await unwrap(lines[0], K.lock);
  show({ pub: K.pub, sig: K.sig, lock: await wrap(lines[1], priv) });
} else if (mode === '--check') {
  const K = current();
  try { await unwrap(lines[0] || '', K.lock); console.log('✓ 이 비밀번호로 관리자 열쇠가 풀린다'); }
  catch (e) { console.log('✗ 풀리지 않는다(비밀번호가 다르다)'); process.exitCode = 1; }
} else {
  console.log('node tools/fb-admin-key.mjs --new | --rewrap | --check   (비밀번호는 표준 입력으로)');
}
