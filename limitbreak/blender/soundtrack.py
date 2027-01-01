# LIMIT BREAK 1화 장면 10 — 배경음악 · 효과음 합성 (프레임 타임라인에 맞춤, 24fps)
# 실행: python3 soundtrack.py 출력.wav
import sys, wave, numpy as np

SR = 44100; FPS = 24; FRAMES = 350
T = FRAMES / FPS + 1.0
n = int(SR * T); t = np.arange(n) / SR
out = np.zeros((n, 2))
rng = np.random.default_rng(3)
fs = lambda f: int((f - 1) / FPS * SR)          # 프레임 → 샘플 위치

def env(a, d, length, sus=1.0):
    e = np.ones(length) * sus
    ai = min(length, int(a * SR)); e[:ai] = np.linspace(0, sus, ai)
    di = min(length, int(d * SR)); e[length - di:] *= np.linspace(1, 0, di)
    return e
def add(sig, f0, pan=0.0, gain=1.0):
    i = fs(f0); j = min(n, i + len(sig)); s = sig[:j - i] * gain
    out[i:j, 0] += s * (1 - max(0, pan)); out[i:j, 1] += s * (1 + min(0, pan))
def lowpass(x, a):                                 # 한 극 저역 통과(a 작을수록 먹먹)
    y = np.zeros_like(x); acc = 0.0
    for k in range(len(x)): acc += a * (x[k] - acc); y[k] = acc
    return y
def noise(sec): return rng.standard_normal(int(sec * SR))
def sine(freq, sec, glide=None):
    m = int(sec * SR); f = np.full(m, float(freq)) if glide is None else np.geomspace(freq, glide, m)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)
def saw(freq, sec):
    m = int(sec * SR); ph = (np.arange(m) * freq / SR) % 1.0; return 2 * ph - 1
def boom(sec=1.6, f=55, g=1.0):                    # 저음 충격(타이코·착지)
    s = sine(f * 2.2, sec, f * 0.6) * np.exp(-np.linspace(0, 6, int(sec * SR)))
    return (s + lowpass(noise(sec), 0.05) * np.exp(-np.linspace(0, 9, int(sec * SR))) * 0.6) * g

# ① 저음 드론 + 현악 트레몰로(긴장) — 전체
dr = (sine(43.65, T) * 0.35 + sine(65.4, T) * 0.18) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t))
out[:, 0] += dr * 0.5; out[:, 1] += dr * 0.5
for note, f0, f1 in [(110.0, 1, 100), (116.5, 100, 186), (130.8, 151, 186)]:     # A2 → B♭2 → C3 (상승하는 불안)
    sec = (f1 - f0) / FPS; trem = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 7 * np.arange(int(sec * SR)) / SR))
    s = lowpass(saw(note, sec) + saw(note * 1.5, sec) * 0.5, 0.08) * trem * env(0.6, 0.4, int(sec * SR))
    add(s, f0, 0.3, 0.14); add(s, f0, -0.3, 0.14)
# ② 바다가 솟구침: 점점 커지는 파도 굉음 + 합창 느낌의 화음
roar = lowpass(noise(2.4), 0.04) * np.linspace(0.1, 1, int(2.4 * SR)) ** 2
add(roar, 6, 0, 1.6)
choir = sum(lowpass(saw(f, 3.0), 0.03) for f in (220, 261.6, 329.6, 440)) * env(1.2, 1.0, int(3.0 * SR))
add(choir, 20, 0.2, 0.22); add(choir, 20, -0.2, 0.22)
# ③ 물기둥 붕괴 · 착지
for k in range(10): add(lowpass(noise(0.35), 0.25) * np.exp(-np.linspace(0, 7, int(0.35 * SR))), 66 + k * 3, rng.uniform(-0.6, 0.6), 0.5)
add(boom(1.2, 70, 0.9), 86)
# ④ 모으기: 물이 빨려 드는 "쉬이이익" 상승음 + 심장 박동
sec = 50 / FPS; sw = noise(sec); m = len(sw)
cut = np.linspace(0.01, 0.35, m); acc = 0.0; y = np.zeros(m)
for k in range(m): acc += cut[k] * (sw[k] - acc); y[k] = acc
add(y * np.linspace(0.2, 1, m) * 0.9 + sine(300, sec, 1400) * 0.05 * np.linspace(0, 1, m), 101, 0, 0.9)
for f in (104, 128, 150, 200, 232): add(boom(0.5, 48, 0.9), f); add(boom(0.4, 48, 0.6), f + 6)
# ⑤ 하운드 돌진: 타이코 + 으르렁
for f in range(151, 186, 6): add(boom(0.6, 60, 0.75), f, 0.0)
growl = lowpass(noise(1.6), 0.02) * (0.5 + 0.5 * np.sin(2 * np.pi * 28 * np.arange(int(1.6 * SR)) / SR)) * env(0.1, 0.4, int(1.6 * SR))
add(growl, 152, -0.5, 1.4)
# ⑥ 슬로모션: 한 음을 길게(세상이 멈춘 느낌)
sec = 60 / FPS; held = (sine(164.8, sec) + sine(246.9, sec) * 0.6 + sine(329.6, sec) * 0.3) * env(0.3, 0.8, int(sec * SR))
add(held, 186, 0, 0.16)
# ⑦ 워터 샷: 맑고 날카로운 "퓩!" + 저음 "쿵" → 관통 "파삭" + 충격파 "우웅"
add(sine(1800, 0.25, 420) * np.exp(-np.linspace(0, 5, int(0.25 * SR))), 247, 0, 0.5)
add(boom(1.0, 80, 0.9), 247)
add(boom(2.4, 40, 1.6), 252)
crack = noise(0.5) * np.exp(-np.linspace(0, 10, int(0.5 * SR))); add(crack - lowpass(crack, 0.2), 252, 0, 1.0)
whoosh = lowpass(noise(1.2), 0.06) * np.sin(np.linspace(0, np.pi, int(1.2 * SR)))
add(whoosh, 253, 0.6, 1.2); add(whoosh, 253, -0.6, 1.2)
# ⑧ 하운드 붕괴: 유리 수백 조각 + 역재생처럼 사라지는 보이드 음
for k in range(40):
    g = noise(0.12); g = (g - lowpass(g, 0.3)) * np.exp(-np.linspace(0, 8, len(g)))
    add(g, 254 + int(rng.uniform(0, 30)), rng.uniform(-0.8, 0.8), rng.uniform(0.15, 0.4))
rev = (sine(55, 2.2, 110) * np.linspace(0, 1, int(2.2 * SR)) ** 3)[::-1] * 0.5
add(rev, 262, 0, 0.6)
# ⑨ 고요: 준치의 테마 4음(미–솔–라–시), 피아노처럼 느리게 — 마지막 음은 반음 내려 불안하게
for k, freq in enumerate([329.6, 392.0, 440.0, 466.2]):
    sec = 1.6; p = (sine(freq, sec) + sine(freq * 2, sec) * 0.3 + sine(freq * 3, sec) * 0.1) * np.exp(-np.linspace(0, 4, int(sec * SR)))
    add(p, 285 + k * 14, 0.2 * (k - 1.5), 0.32)
waves = lowpass(noise(T), 0.01) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.2 * t))
ws = fs(270); out[ws:, 0] += waves[ws:] * 0.7; out[ws:, 1] += waves[ws:] * 0.7

# 장면 전체 마스터: 슬로모션 구간은 먹먹하게, 끝은 페이드아웃
a, b = fs(186), fs(246)
for ch in range(2): out[a:b, ch] = lowpass(out[a:b, ch], 0.12) * 1.4
fade = int(1.2 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]
out /= np.max(np.abs(out)) * 1.08
pcm = (out * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'limitbreak_ep01_scene10.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
