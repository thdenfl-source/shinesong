# S-92A 소리 합성 — 4날개 주로터(258rpm → 17.17Hz 묵직한 'whop') · 4날개 꼬리로터(약 1,270rpm → 84.5Hz 'buzz') ·
# 주기어박스(MGB) 기어 울림(1.1 · 1.65kHz — S-92 실내의 높은 '윙' 소리) · CT7-8A 터빈 둘(2.9kHz 휘파람 — 살짝 어긋나 맥놀이) — 3.2kHz 위는 없다
# 6초 길이 · 모든 주파수가 1/6Hz 의 정수배 · 잡음은 주파수 영역에서 만들어 끝과 처음이 끊김 없이 이어진다.
import numpy as np, wave, sys
SR = 22050; T = 6.0; N = int(SR * T)
rng = np.random.default_rng(92)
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
    BPF = 103 / 6                                    # 주로터 4날개 × 258rpm/60 = 17.2Hz
    p = pulses(BPF, 0.09 if flight else 0.13, 2.2)  # 날개 지나감(무겁고 큰 로터 — 뜨면 더 날카롭다)
    whop = bandpass(pnoise(18, 500, 1.5), 18, 500) * (0.2 + 0.8 * p)
    rotor = sum(np.sin(2 * np.pi * BPF * k * t + 0.6 * k) / k ** 1.2 for k in range(1, 12))
    TR = 507 / 6                                     # 꼬리로터 4날개 — 84.5Hz
    tr = sum(np.sin(2 * np.pi * TR * k * t + 1.3 * k) / k ** 1.6 for k in range(1, 6))
    # MGB 기어 울림 — 1.1kHz · 1.65kHz 줄(기어 맞물림) + 그 둘레 띠 잡음 · 주로터에 살짝 흔들린다
    gear = (np.sin(2 * np.pi * 1100 * t) + 0.6 * np.sin(2 * np.pi * 1650 * t + 1) + 0.3 * np.sin(2 * np.pi * (6601 / 6) * t + 2)) * (0.9 + 0.1 * np.sin(2 * np.pi * BPF * t))
    gearN = bandpass(pnoise(900, 1900, 0.5), 900, 1900)
    wh = 0.5 * np.sin(2 * np.pi * 2900 * t) + 0.45 * np.sin(2 * np.pi * (17401 / 6) * t + 1)
    hiss = bandpass(pnoise(1200, 3200, 1.0), 1200, 3200)
    rum = bandpass(pnoise(15, 160, 1.6), 15, 160)
    wind = bandpass(pnoise(120, 1400, 0.8), 120, 1400)
    if flight:
        x = 0.40 * rotor / 3 + 1.0 * whop + 0.14 * tr / 2 + 0.10 * gear / 2 + 0.10 * gearN + 0.04 * wh + 0.12 * hiss + 0.55 * rum + 0.45 * wind
    else:
        x = 0.30 * rotor / 3 + 0.55 * whop + 0.20 * tr / 2 + 0.16 * gear / 2 + 0.14 * gearN + 0.10 * wh + 0.22 * hiss + 0.35 * rum + 0.05 * wind
    x = bandpass(x, 0, 3200)
    x = x / np.sqrt(np.mean(x ** 2)) * 0.158
    x = x / max(1.0, np.max(np.abs(x)) / 0.95)
    return x

for name, fl in (('s92-ground', False), ('s92-flight', True)):
    x = make(fl)
    # 되풀이 이음매를 조용하고 매끄러운 자리로(주기 신호라 굴려도 그대로 이어진다)
    k = int(np.argmin(np.abs(x) + np.abs(x - np.roll(x, 1))))
    x = np.roll(x, -k)
    pcm = (x * 32767).astype('<i2')
    with wave.open(f'{sys.argv[1]}/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(name, len(pcm) / SR, 's', 'rms', float(np.sqrt(np.mean(x ** 2))), 'edge', float(x[-1]), float(x[0]))
