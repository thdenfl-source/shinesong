# PA(Technisonic A790) SIREN · TRILL — 사용자가 준 녹음(MP3)을 끊김 없이 되풀이되는 WAV(22.05kHz 모노)로 다듬는다.
#   python3 pa-loop.py <Siren.mp3> <Trill.mp3> <출력 폴더>
#   ① ffmpeg 로 22.05kHz 모노로 풀고 ② 고른 시작점 s 에서 한 바퀴(SIREN 은 오르내림 한 번 · TRILL 은 떨림 여러 번) 뒤의
#   파형이 가장 잘 맞는 길이 L 을 찾아 ③ 끝 C 초를 시작 앞부분과 겹쳐 섞는다(되풀이 이음매에 틱이 없게).
import sys, subprocess, wave, numpy as np
SR = 22050

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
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
    a = np.linspace(0, 1, C)                    # 끝 C 를 '시작 바로 앞' 소리로 넘긴다 → y[L-1] 다음이 x[s] 로 자연스럽게
    y[L - C:] = y[L - C:] * (1 - a) + x[s - C:s] * a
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

siren, trill, out = load(sys.argv[1]), load(sys.argv[2]), sys.argv[3]
# SIREN — 오르내림 한 바퀴 약 4.45초 · 가장 낮은 소리 언저리(0.30초)에서 시작
s = int(0.30 * SR); c, L = best_len(siren, s, int(4.2 * SR), int(4.7 * SR), 2048)
print('siren L=%.4fs corr=%.3f' % (L / SR, c))
save(out + '/pa-siren.wav', loop(siren, s, L, int(0.12 * SR)))
# TRILL — 앞뒤 2초는 커지고 잦아드는 부분이라 버리고 · 크기를 고르게 한 뒤 떨림(0.334초) 10번 ≈ 3.34초
tf = flatten(trill, int(0.6 * SR))
s = int(3.85 * SR); c, L = best_len(tf, s, int(3.25 * SR), int(3.45 * SR), 2048)
print('trill L=%.4fs corr=%.3f' % (L / SR, c))
save(out + '/pa-trill.wav', loop(tf, s, L, int(0.08 * SR)))
