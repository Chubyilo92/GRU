"""Small game sounds for Grumani (M4b polish), synthesised here so they are ours to use. Writes 16-bit mono WAVs.
Run:  python3 apps/mobile/scripts/make-sounds.py apps/mobile/assets/sounds   (needs numpy)"""
import numpy as np, wave, sys, os
SR = 44100
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

def env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * np.exp(-t / d)
    return e

def save(name, x, vol=0.8):
    x = x / (np.max(np.abs(x)) + 1e-9) * vol
    y = (x * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())

def tone(f, dur, d=0.2, a=0.003, harm=((1, 1),)):
    n = int(SR * dur); t = np.arange(n) / SR
    x = sum(g * np.sin(2 * np.pi * f * h * t) for h, g in harm)
    return x * env(n, a, d)

def cat(*xs, gap=0.0):
    out = []
    for x in xs:
        out.append(x)
        if gap: out.append(np.zeros(int(SR * gap)))
    return np.concatenate(out)

def mix(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o

def shift(x, s):
    return np.concatenate([np.zeros(int(SR * s)), x])

# coin: two bright metallic partials, a quick second strike (the classic "ka-ching" clink)
metal = ((1, 1), (2.76, 0.5), (5.4, 0.25), (8.9, 0.12))
coin = mix(tone(1980, 0.35, 0.09, harm=metal), shift(tone(2640, 0.4, 0.12, harm=metal), 0.055))
save('coin.wav', coin, 0.55)
# pop: a short pitch drop with a soft click
n = int(SR * 0.12); t = np.arange(n) / SR
pop = np.sin(2 * np.pi * (900 - 5000 * t) * t) * env(n, 0.001, 0.03)
save('pop.wav', pop, 0.7)
# whoosh: filtered noise swelling then fading
n = int(SR * 0.35); t = np.arange(n) / SR
rng = np.random.default_rng(3)
nz = rng.standard_normal(n)
k = np.ones(40) / 40
wh = np.convolve(nz, k, 'same') * np.sin(np.pi * t / t[-1]) ** 2
save('whoosh.wav', wh, 0.5)
# correct: a rising major third + fifth "ding-ding"
correct = cat(tone(880, 0.13, 0.12, harm=((1, 1), (2, 0.3))), tone(1318.5, 0.35, 0.22, harm=((1, 1), (2, 0.3), (3, 0.1))))
save('correct.wav', correct, 0.6)
# wrong: a low falling buzz "bwomp"
n = int(SR * 0.42); t = np.arange(n) / SR
f = 220 - 90 * t / t[-1]
ph = 2 * np.pi * np.cumsum(f) / SR
wrong = (np.sign(np.sin(ph)) * 0.35 + np.sin(ph)) * env(n, 0.005, 0.25)
save('wrong.wav', np.convolve(wrong, np.ones(6) / 6, 'same'), 0.45)
# swish: into the bin, a soft noise sweep then a hollow thunk
n = int(SR * 0.25); t = np.arange(n) / SR
sw = np.convolve(rng.standard_normal(n), np.ones(12) / 12, 'same') * np.exp(-((t - 0.08) / 0.05) ** 2)
thunk = tone(140, 0.25, 0.08, harm=((1, 1), (2.3, 0.4)))
save('swish.wav', mix(sw * 0.6, shift(thunk, 0.12)), 0.7)
# rim: a short metallic clang for a miss off the bin
save('rim.wav', tone(620, 0.3, 0.07, harm=((1, 1), (2.4, 0.6), (4.1, 0.3))), 0.5)
# chomp: two quick crunchy bites
def bite():
    n = int(SR * 0.07); t = np.arange(n) / SR
    return np.convolve(rng.standard_normal(n), np.ones(4) / 4, 'same') * env(n, 0.001, 0.02) + tone(180, 0.07, 0.03) * 0.6
save('chomp.wav', cat(bite(), bite(), gap=0.06), 0.7)
# squeak: a wet scrub squeak (shower)
n = int(SR * 0.16); t = np.arange(n) / SR
f = 1500 + 600 * np.sin(2 * np.pi * 9 * t)
sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.01, 0.08)
save('squeak.wav', sq, 0.35)
# tick: a light UI tick
save('tick.wav', tone(2400, 0.05, 0.012), 0.4)
# fanfare: a short bright arpeggio for big moments (level, all done)
notes = [523.25, 659.25, 783.99, 1046.5]
fan = cat(*[tone(f, 0.11, 0.1, harm=((1, 1), (2, 0.4), (3, 0.15))) for f in notes[:-1]], tone(notes[-1], 0.6, 0.35, harm=((1, 1), (2, 0.4), (3, 0.15))))
save('fanfare.wav', fan, 0.6)
print('ok')

# giggle: four quick "hee" bursts (a pulse train through two vowel resonances), each a little lower, for the caress
def hee(f0, dur):
    n = int(SR * dur); t = np.arange(n) / SR
    f = f0 * (1 + 0.08 * np.sin(np.pi * t / dur))
    ph = np.cumsum(f) / SR
    src = np.zeros(n)
    idx = np.where(np.diff(np.floor(ph)) > 0)[0]
    src[idx] = 1.0
    out = np.zeros(n)
    for fc, bw, g in ((330, 80, 1.0), (2400, 200, 0.5), (3100, 260, 0.25)):
        r = np.exp(-np.pi * bw / SR); th = 2 * np.pi * fc / SR
        a1, a2 = 2 * r * np.cos(th), -r * r
        y = np.zeros(n)
        for i in range(n):
            y[i] = src[i] + a1 * (y[i-1] if i > 0 else 0) + a2 * (y[i-2] if i > 1 else 0)
        out += g * y
    return out * env(n, 0.01, dur / 2.2)
gig = cat(*[hee(f, 0.085) for f in (520, 560, 500, 460)], gap=0.045)
save('giggle.wav', gig, 0.55)
print('giggle ok')
