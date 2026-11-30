# AS565MB 팬더 소리 합성 — 4날개 주로터(350rpm → 23.33Hz 'whop') · 페네스트론(꼬리 덕트 팬 · 날개 11장 · 고르지 않은 간격 → 780Hz 언저리 '윙' 소리) ·
# 아리엘 2C 터빈 둘(1.6 · 2.4kHz 휘파람 — 살짝 어긋나 맥놀이) — 2.6kHz 위는 없다
# 6초 길이 · 모든 주파수가 1/6Hz 의 정수배 · 잡음은 주파수 영역에서 만들어 끝과 처음이 끊김 없이 이어진다.
import numpy as np, wave, sys
SR = 22050; T = 6.0; N = int(SR * T)
rng = np.random.default_rng(565)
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
    BPF = 140 / 6                                    # 주로터 4날개 × 350rpm/60 = 23.33Hz
    p = pulses(BPF, 0.10 if flight else 0.14, 2.0)  # 날개 지나감(뜨면 더 날카롭다 — 날개 하중)
    whop = bandpass(pnoise(25, 700, 1.4), 25, 700) * (0.25 + 0.75 * p)
    rotor = sum(np.sin(2 * np.pi * BPF * k * t + 0.7 * k) / k ** 1.3 for k in range(1, 10))
    # 페네스트론 — 11장 날개 · 간격이 고르지 않아 소리가 넓게 퍼진다(780Hz 둘레 몇 줄 + 띠 잡음)
    FEN = 4680 / 6
    fen = sum(a * np.sin(2 * np.pi * (FEN + d) * t + i) for i, (a, d) in enumerate(((1, 0), (0.6, -60), (0.55, 54), (0.35, -126), (0.3, 120))))
    fen = fen * (0.85 + 0.15 * np.sin(2 * np.pi * BPF * t))     # 주로터 날개 지나감에 살짝 흔들린다
    fenN = bandpass(pnoise(500, 1300, 0.6), 500, 1300)
    # 아리엘 2C 둘 — 1.6 · 2.4kHz 휘파람(엔진 둘이 1/6Hz 어긋나 6초에 한 번 맥놀이)
    wh = 0.5 * np.sin(2 * np.pi * 1600 * t) + 0.45 * np.sin(2 * np.pi * (9601 / 6) * t + 1) + 0.25 * np.sin(2 * np.pi * 2400 * t + 2)
    hiss = bandpass(pnoise(800, 2600, 1.0), 800, 2600)
    rum = bandpass(pnoise(20, 200, 1.5), 20, 180)
    wind = bandpass(pnoise(150, 1500, 0.8), 150, 1500)
    if flight:
        x = 0.35 * rotor / 3 + 0.95 * whop + 0.22 * fen / 2 + 0.25 * fenN + 0.06 * wh + 0.15 * hiss + 0.40 * rum + 0.45 * wind
    else:
        x = 0.30 * rotor / 3 + 0.55 * whop + 0.30 * fen / 2 + 0.20 * fenN + 0.12 * wh + 0.25 * hiss + 0.30 * rum + 0.05 * wind
    x = bandpass(x, 0, 2600)
    x = x / np.sqrt(np.mean(x ** 2)) * 0.158
    x = x / max(1.0, np.max(np.abs(x)) / 0.95)
    return x

for name, fl in (('as565-ground', False), ('as565-flight', True)):
    x = make(fl)
    # 되풀이 이음매를 조용하고 매끄러운 자리로(주기 신호라 굴려도 그대로 이어진다)
    k = int(np.argmin(np.abs(x) + np.abs(x - np.roll(x, 1))))
    x = np.roll(x, -k)
    pcm = (x * 32767).astype('<i2')
    with wave.open(f'{sys.argv[1]}/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(name, len(pcm) / SR, 's', 'rms', float(np.sqrt(np.mean(x ** 2))), 'edge', float(x[-1]), float(x[0]))
