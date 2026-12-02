"""
TOUT CE QUE J'AVAIS — préparation des banques de sons.

Sources (licences compatibles avec une exploitation commerciale) :
  * Piano : Salamander Grand Piano V3, Alexander Holm — CC BY 3.0 (crédit obligatoire).
            Paquets npm @audio-samples/piano-mp3-velocity{4,6,8} et piano-mp3-release.
  * Violoncelles et violons : VSCO-2 Community Edition, Sam Gossner — CC0 1.0.
            Paquet npm @minicut/music-samples-2 (dossier VSCO-2-CE/Strings).

Usage :
  python3 -I scripts/tcja/prepare_samples.py <dossier_téléchargements> public/play/tout-ce-que-jai-donne/audio

Le dossier de téléchargements contient les paquets npm décompressés :
  <dl>/music-samples-2/package/VSCO-2-CE/...
  <dl>/sal/piano-mp3-velocity4/package/audio/*.mp3   (idem velocity6, velocity8, release)

Ce script : détecte la hauteur réelle de chaque échantillon de cordes, coupe les silences,
mesure les volumes pour équilibrer les notes entre elles, ajoute des fondus naturels,
encode en MP3 (lisible partout, y compris Safari iOS) et écrit audio/manifest.json.
"""
import json, os, re, subprocess, sys
import numpy as np

SR = 44100
NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}


def name_to_midi(n):
    m = re.match(r'([A-G]#?)(-?\d)', n)
    return 12 * (int(m.group(2)) + 1) + NOTE[m.group(1)]


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def save_mp3(x, path, kbps):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = np.clip(x, -1, 1).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-',
                    '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', path], input=x.tobytes(), check=True)


def detect_f0(mono, lo=40.0, hi=1500.0):
    """Hauteur fondamentale par spectre de produit harmonique sur la partie tenue."""
    n = len(mono)
    seg = mono[int(n * 0.25): int(n * 0.25) + SR * 2]
    seg = seg * np.hanning(len(seg))
    N = 1 << 19
    spec = np.abs(np.fft.rfft(seg, N))
    freqs = np.fft.rfftfreq(N, 1 / SR)
    hps = np.log(spec + 1e-9)
    for h in (2, 3, 4):
        dec = spec[::h]
        hps[:len(dec)] += np.log(dec + 1e-9)
    band = (freqs > lo) & (freqs < hi)
    idx = np.argmax(np.where(band, hps, -np.inf))
    # affinage par interpolation parabolique sur le spectre brut
    a, b, c = np.log(spec[idx - 1:idx + 2] + 1e-9)
    p = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) != 0 else 0
    return (idx + p) * SR / N


def trim_start(x, thresh_db=-48):
    env = np.abs(x).max(axis=1)
    peak = env.max()
    th = peak * 10 ** (thresh_db / 20)
    i = int(np.argmax(env > th))
    return x[max(0, i - int(0.008 * SR)):]


def fade_tail(x, max_s, fade_s):
    x = x[:int(max_s * SR)].copy()
    f = int(fade_s * SR)
    if len(x) > f:
        x[-f:] *= (np.cos(np.linspace(0, np.pi / 2, f)) ** 2)[:, None]
    return x


def rms_db(x, a=0.05, b=0.6):
    s = x[int(a * SR):int(b * SR)]
    return float(20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-9))


def main(dl, out):
    manifest = {'credits': [
        'Piano : Salamander Grand Piano V3 — Alexander Holm (CC BY 3.0)',
        'Cordes : VSCO-2 Community Edition — Sam Gossner / Versilian Studios (CC0 1.0)'],
        'instruments': {}}

    # ---------- PIANO (Salamander) ----------
    piano = {'layers': [], 'release': []}
    layers = [('pp', 4), ('p', 6), ('mf', 8)]
    lo_midi, hi_midi = name_to_midi('A1'), name_to_midi('C7')
    for lname, v in layers:
        d = f'{dl}/sal/piano-mp3-velocity{v}/package/audio'
        zones = []
        for f in sorted(os.listdir(d)):
            nm = f.split('v')[0]
            midi = name_to_midi(nm)
            if midi < lo_midi or midi > hi_midi:
                continue
            x = trim_start(load(f'{d}/{f}'))
            dur = 11 if midi < 48 else 9 if midi < 72 else 6
            x = fade_tail(x, dur, 2.5)
            rel = f'piano/{lname}_{midi}.mp3'
            save_mp3(x, f'{out}/{rel}', 128)
            zones.append({'midi': midi, 'file': rel, 'db': round(rms_db(x, 0.0, 0.4), 2)})
        piano['layers'].append({'name': lname, 'zones': zones})
    d = f'{dl}/sal/piano-mp3-release/package/audio'
    for k in (30, 40, 50, 60, 70):  # quelques bruits d'étouffoirs suffisent
        x = load(f'{d}/rel{k}.mp3')
        rel = f'piano/release_{k}.mp3'
        save_mp3(fade_tail(x, 0.5, 0.15), f'{out}/{rel}', 96)
        piano['release'].append({'midi': 20 + k, 'file': rel})
    manifest['instruments']['piano'] = piano

    # ---------- CORDES (VSCO-2 CE) ----------
    def strings(key, folder, pat, layer_map, expect_lo, expect_hi):
        zones_by_layer = {}
        for f in sorted(os.listdir(folder)):
            m = re.match(pat, f)
            if not m:
                continue
            nm, lay = m.group(1), int(m.group(2))
            if lay not in layer_map:
                continue
            x = trim_start(load(f'{folder}/{f}'), -42)
            f0 = detect_f0(x.mean(axis=1))
            true_midi = 69 + 12 * np.log2(f0 / 440)
            base = name_to_midi(nm)
            cand = min((base, base + 12, base - 12), key=lambda c: abs(c - true_midi))
            cents = round(float((true_midi - cand) * 100), 1)
            if abs(cents) > 60 or not (expect_lo <= cand <= expect_hi):
                print('  ignoré', f, f0, cand, cents)
                continue
            x = fade_tail(x, 8.0, 0.35)
            lname = layer_map[lay]
            rel = f'{key}/{lname}_{cand}.mp3'
            save_mp3(x * 0.9, f'{out}/{rel}', 112)
            zones_by_layer.setdefault(lname, []).append(
                {'midi': int(cand), 'file': rel, 'cents': cents, 'len': round(len(x) / SR, 2),
                 'db': round(rms_db(x, 0.5, 2.5), 2)})
            print(f'  {key} {f}: {f0:.1f} Hz -> midi {cand} ({cents:+.0f} c)')
        out_layers = []
        for lname in [v for v in layer_map.values()]:
            if lname in zones_by_layer and not any(l['name'] == lname for l in out_layers):
                out_layers.append({'name': lname, 'zones': sorted(zones_by_layer[lname], key=lambda z: z['midi'])})
        manifest['instruments'][key] = {'layers': out_layers}

    vs = f'{dl}/music-samples-2/package/VSCO-2-CE/Strings'
    strings('cello', f'{vs}/Cello Section/susvib', r'susvib_([A-G]#?\d)_v(\d)_1\.wav', {1: 'p', 3: 'f'}, 36, 80)
    strings('violin', f'{vs}/Violin Section/susVib', r'VlnEns_susVib_([A-G]#?\d)_v(\d)\.wav', {1: 'p', 2: 'f'}, 55, 100)

    with open(f'{out}/manifest.json', 'w') as fh:
        json.dump(manifest, fh, indent=1, ensure_ascii=False)
    print('ok')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
