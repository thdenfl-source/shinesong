# Ka-32 소리 합성 — 동축 반전 로터(위아래 3날개씩 · 272rpm): 한 로터 13.67Hz · 위아래 날개가 엇갈리는 27.3Hz 의 두툼한 '쿵쿵'
# (동축 반전 특유의 날개 엇갈림 소리) · 꼬리로터 없음 · TV3-117 터빈 둘(1.9 · 3.0kHz 휘파람 — 살짝 어긋나 맥놀이) — 3.2kHz 위는 없다
# 6초 길이 · 모든 주파수가 1/6Hz 의 정수배 · 잡음은 주파수 영역에서 만들어 끝과 처음이 끊김 없이 이어진다.
import numpy as np, wave, sys
SR = 22050; T = 6.0; N = int(SR * T)
rng = np.random.default_rng(32)
t = np.arange(N) / SR

def pnoise(lo, hi, tilt=1.0):
    """주기적 잡음(띠 lo~hi Hz, 1/f^tilt)"""
    F = np.fft.rfftfreq(N, 1 / SR)
    mag = np.where((F >= lo) & (F <= hi), 1.0 / np.maximum(F, 1) ** (tilt / 2), 0)
    ph = rng.uniform(0, 2 * np.pi, len(F))
    x = np.fft.irfft(mag * np.exp(1j * ph), N)
    return x / np.max(np.abs(x))

def bandpass(x, lo, hi):
    F = np.fft.rfftfreq(N, 1 / SR); X = np.fft.rfft(x)
    X[(F < lo) | (F > hi)] = 0
    return np.fft.irfft(X, N)

def pulses(rate, width, sharp):
    """원형(끝과 처음이 이어지는) 날개 지나감 펄스 — 날카로울수록 'whop'"""
    ph = (t * rate) % 1.0
    d = np.minimum(ph, 1 - ph)                       # 펄스 가운데로부터의 거리(주기의 몫)
    return np.exp(-(d / width) ** sharp)

def make(flight):
    BPF = 82 / 6                                     # 한 로터 3날개 × 272rpm/60 = 13.67Hz
    CROSS = 164 / 6                                  # 위아래 날개 엇갈림 — 2 × 13.67 = 27.3Hz
    p = pulses(CROSS, 0.08 if flight else 0.11, 2.4)  # 엇갈릴 때 나는 '쿵'(뜨면 더 세다)
    q = pulses(BPF, 0.12, 2.0)
    whop = bandpass(pnoise(20, 600, 1.4), 20, 600) * (0.15 + 0.6 * p + 0.25 * q)
    rotor = sum(np.sin(2 * np.pi * BPF * k * t + 0.5 * k) / k ** 1.2 for k in range(1, 14))
    wh = 0.5 * np.sin(2 * np.pi * 1900 * t) + 0.45 * np.sin(2 * np.pi * (11401 / 6) * t + 1) + 0.3 * np.sin(2 * np.pi * 3000 * t + 2)
    hiss = bandpass(pnoise(900, 3200, 1.0), 900, 3200)
    gearN = bandpass(pnoise(600, 1400, 0.6), 600, 1400)
    rum = bandpass(pnoise(15, 180, 1.5), 15, 180)
    wind = bandpass(pnoise(140, 1500, 0.8), 140, 1500)
    if flight:
        x = 0.45 * rotor / 3 + 1.0 * whop + 0.06 * wh + 0.14 * hiss + 0.10 * gearN + 0.50 * rum + 0.45 * wind
    else:
        x = 0.35 * rotor / 3 + 0.60 * whop + 0.14 * wh + 0.26 * hiss + 0.12 * gearN + 0.32 * rum + 0.05 * wind
    x = bandpass(x, 0, 3200)
    x = x / np.sqrt(np.mean(x ** 2)) * 0.158
    x = x / max(1.0, np.max(np.abs(x)) / 0.95)
    return x

for name, fl in (('ka32-ground', False), ('ka32-flight', True)):
    x = make(fl)
    # 되풀이 이음매를 조용하고 매끄러운 자리로(주기 신호라 굴려도 그대로 이어진다)
    k = int(np.argmin(np.abs(x) + np.abs(x - np.roll(x, 1))))
    x = np.roll(x, -k)
    pcm = (x * 32767).astype('<i2')
    with wave.open(f'{sys.argv[1]}/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(name, len(pcm) / SR, 's', 'rms', float(np.sqrt(np.mean(x ** 2))), 'edge', float(x[-1]), float(x[0]))
