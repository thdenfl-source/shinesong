# APU 작동 소리 — 사용자가 준 UH-60 시동 녹음(MP3)에서 APU 만 돌고 있는 첫 부분(0~4.6초 · 사람 목소리 · 엔진 소리 없음)을
#   끊김 없이 되풀이되는 WAV(22.05kHz 모노)로 다듬는다.
#   python3 apu-loop.py <녹음.mp3> <출력 폴더>
#   녹음은 APU 가 이미 돌고 있는 데서 시작한다(1040Hz 축 회전음과 그 8배 8320Hz) — 4.7초에 공기 흐름이 바뀌고(블리드) 6.3초에 딸깍,
#   8초부터는 주 엔진 시동(시동기 → 점화 → IDLE) · 100초 뒤는 로터 · 끝부분은 사람 목소리라 쓰지 않는다.
#   APU 시동은 녹음에 없어 앱이 이 소리를 느리게 → 제 속도로 올려 낸다(16-sound.js).
#   ① ffmpeg 로 22.05kHz 모노로 풀고 ② 크기를 고르게 한 뒤 ③ 시작점 s 에서 한 바퀴 뒤 파형이 가장 잘 맞는 길이 L 을 찾아
#   ④ 끝 C 초를 시작 바로 앞 소리와 겹쳐 섞는다(되풀이 이음매에 틱이 없게 — pa-loop.py 와 같은 방법).
import sys, subprocess, wave, numpy as np
SR = 22050

def load(p, t0, t1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-t', str(t1 - t0), '-i', p, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(float) / 32768

def best_len(x, s, lo, hi, W):
    ref = x[s:s + W]; ref = (ref - ref.mean()) / (np.linalg.norm(ref - ref.mean()) + 1e-12)
    best = (-2, lo)
    for L in range(lo, hi):
        seg = x[s + L:s + L + W]
        if len(seg) < W: break
        seg = seg - seg.mean(); c = float(np.dot(ref, seg) / (np.linalg.norm(seg) + 1e-12))
        if c > best[0]: best = (c, L)
    return best

def loop(x, s, L, C):
    y = x[s:s + L].copy()
    a = np.linspace(0, 1, C)
    a = np.sin(a * np.pi / 2) ** 2                # 부드러운 겹침(잡음이 많아 곧은 겹침보다 가운데가 덜 꺼진다)
    y[L - C:] = y[L - C:] * np.sqrt(1 - a) + x[s - C:s] * np.sqrt(a)
    return y

def flatten(x, win):
    k = np.ones(win) / win
    env = np.sqrt(np.convolve(x * x, k, 'same')) + 1e-6
    return x / env * np.median(env)

def save(p, y):
    y = y / np.max(np.abs(y)) * 0.89
    with wave.open(p, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype(np.int16).tobytes())

x = load(sys.argv[1], 0.0, 4.6)
# 낮은 웅웅거림(40Hz 아래 — 마이크 바람 · 기체 떨림)을 덜고 · 크기를 고르게(1초 창)
F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); F[f < 40] *= (f[f < 40] / 40) ** 2; x = np.fft.irfft(F, len(x))
x = flatten(x, SR)
s = int(0.45 * SR); c, L = best_len(x, s, int(3.6 * SR), int(4.0 * SR), 2048)
print('apu-run L=%.4fs corr=%.3f' % (L / SR, c))
save(sys.argv[2] + '/apu-run.wav', loop(x, s, L, int(0.3 * SR)))
