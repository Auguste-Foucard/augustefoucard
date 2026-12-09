#!/usr/bin/env python3
"""Le mini-jeu de la danse (chapitre douze) : l'extrait du morceau et la timeline d'événements musicaux.

    python3 scripts/gamemap.py public/play/petites-choses/audio/vinyle.json [--dry]

Lit la carte rythmique (scripts/beatmap.py : temps, grosse caisse, caisse claire, attaques) et le son, puis écrit dans le même .json :
  segs : l'extrait joué (des passages [début, fin] en s du fichier, coupés sur un premier temps et mis bout à bout) ;
  total, fade : sa durée (s) et le fondu de la dernière note ; gain : le niveau relatif du disque dans le jeu ;
  game : les événements, en temps du spectacle tau (s) = temps joué depuis le début de l'extrait :
    tap  [tau, force]            un coup franc (grosse caisse / temps fort) : un cercle qui se referme ;
    dbl  [tau1, tau2]            deux accents rapprochés de la batterie (un temps et son « et ») ;
    hold [tau0, tau1, kind]      une phrase de basse tenue (kind 'brk' : celle qui porte le break de la batterie) ;
    brk  [tau0, tau1]            le break : la batterie se tait, la basse continue, puis tout revient.
Dépendances : librosa, numpy, scipy."""
import json
import sys

import librosa
import numpy as np
import scipy.signal as ss

# ---- l'extrait (numéros de mesure : 0 = première mesure complète, voir beatmap.py) ----
# début original (mesures 0-19, l'intro et l'arrivée du groove) ; la montée qui mène au break (62-71, 72 exclue : la batterie
# revient avec le passage suivant) ; le final du morceau (105-fin, avec sa vraie dernière note et son écho)
BARS = [(0, 20), (62, 72), (105, None)]
GAIN = 0.55
FADE = 2.4
# ---- les moments du jeu (tau, s) ----
FIRST = 13.2      # rien avant : l'intro se savoure
LAST = 64.6       # après : la dernière phrase, plus aucune indication, il danse librement
HOLDS = [45.6, 62.2]  # les phrases de basse retenues (début approximatif, tau) : une dans la montée, une à la fin ; le break en porte une troisième
BOTH = 30.0       # avant : un coup par mesure (le premier temps) ; après : le 1 et le 3


def main():
    path = sys.argv[1]
    m = json.load(open(path))
    B = np.array(m['beats'])
    b0 = m['bar0']
    per = float(np.median(np.diff(B)))
    bar = lambda j: float(B[b0 + 4 * j])
    segs = []
    for a, b in BARS:
        t0 = 0.0 if a == 0 else bar(a)
        t1 = m['dur'] if b is None else bar(b)
        segs.append([round(t0, 3), round(t1, 3)])
    taus = []
    tau = 0.0
    for a, b in segs:
        taus.append(tau)
        tau += b - a
    total = tau

    def to_tau(t):
        for (a, b), t0 in zip(segs, taus):
            if a - 1e-6 <= t <= b + 1e-6:
                return t0 + (t - a)
        return None

    # ---- le son : la basse (bande 35-170 Hz de la partie harmonique), niveau par temps ----
    y, sr = librosa.load(path.replace('.json', '.mp3'), sr=22050, mono=True)
    yh, _ = librosa.effects.hpss(y, margin=3.0)
    yb = ss.sosfiltfilt(ss.butter(6, [35, 170], 'band', fs=sr, output='sos'), yh)
    hop = 256
    rms = librosa.feature.rms(y=yb, frame_length=1024, hop_length=hop)[0]
    tt = librosa.times_like(rms, sr=sr, hop_length=hop)
    db = np.convolve(20 * np.log10(rms + 1e-6), np.ones(8) / 8, 'same')
    lv = np.array([db[(tt >= B[i]) & (tt < B[i] + per)].mean() if i < len(B) - 1 else -99 for i in range(len(B))])
    ons = np.array([o[0] for o in m['onsets']])
    ost = np.array([o[1] for o in m['onsets']])
    drums = np.sort(np.concatenate([m['kick'], m['snare']]))

    def hit(t, tol=0.045):  # l'attaque réelle la plus proche d'un temps de la grille (sinon None)
        d = np.abs(ons - t)
        i = int(np.argmin(d))
        return (float(ons[i]), float(ost[i])) if d[i] < tol else None

    def drum_near(t, tol=0.09):
        return len(drums) and float(np.min(np.abs(drums - t))) < tol

    taps, dbls, holds = [], [], []
    inseg = lambda t: any(a - 1e-6 <= t < b - 1e-6 for a, b in segs)
    # les accents rapprochés : deux coups de batterie isolés à 0,13-0,30 s l'un de l'autre (ni roulement, ni coup simple)
    pairs = []
    for i in range(1, len(drums) - 2):
        d0, d1 = float(drums[i]), float(drums[i + 1])
        if 0.13 <= d1 - d0 <= 0.30 and d0 - float(drums[i - 1]) > 0.33 and float(drums[i + 2]) - d1 > 0.33 and inseg(d0) and inseg(d1):
            T0, T1 = to_tau(d0), to_tau(d1)
            if T0 is not None and T1 is not None and abs(T1 - T0 - (d1 - d0)) < 1e-3 and BOTH - 4 <= T0 <= LAST:
                pairs.append([round(T0, 3), round(T1, 3)])
    brk = None
    for j in range(60, 75):
        t0_, t1_ = bar(j), bar(j + 1)
        n = int(((drums >= t0_) & (drums < t1_)).sum())
        n0 = int(((drums >= bar(j - 1)) & (drums < t0_)).sum())
        if n == 0 and n0 >= 3 and to_tau(t0_) is not None:
            brk = [round(to_tau(t0_), 3), round(to_tau(t1_), 3)]
    for (a, b), t0 in zip(segs, taus):
        for i in range(len(B) - 1):
            if not (a - 1e-6 <= B[i] < b - 1e-6):
                continue
            q = (i - b0) % 4
            T = to_tau(float(B[i]))
            if T is None or T < FIRST or T > LAST or (brk and brk[0] - 0.3 <= T < brk[1] - 0.5):
                continue
            if q == 0 or (q == 2 and T >= BOTH and drum_near(float(B[i]), 0.1)):
                h = hit(float(B[i]))
                taps.append([round(to_tau(h[0] if h else float(B[i])), 3), round(h[1] if h else 0.6, 2)])
    # les doubles remplacent le coup simple tout proche ; un par mesure au plus, jamais deux de suite
    lastb = -9
    for T0, T1 in pairs:
        bi = int(T0 // (4 * per))
        if bi - lastb < 2 or (brk and brk[0] - 1.0 <= T0 < brk[1]):
            continue
        near = [t for t in taps if abs(t[0] - T0) < 0.4 or abs(t[0] - T1) < 0.4]
        if any(abs(t[0] - T0) < 0.4 for t in near) or not near:
            for t in near:
                taps.remove(t)
            dbls.append([T0, T1])
            lastb = bi
    # les phrases de basse : des passages tenus (au moins 4 temps de suite au-dessus d'un seuil), calés sur un temps ; on garde celles de HOLDS
    for (a, b), thr in zip(segs[1:], (-28, -26)):
        run = []
        for i in range(len(B)):
            ok = i < len(B) - 1 and a - 1e-6 <= B[i] < b - 1e-6 and lv[i] > thr
            if ok:
                run.append(i)
                continue
            if len(run) >= 4:
                h0, h1 = to_tau(float(B[run[0]])), to_tau(float(B[run[-1] + 1]))
                if any(abs(h0 - w) < 0.6 for w in HOLDS):
                    holds.append([round(h0, 3), round(min(h1, h0 + 3.4), 3), 'bass'])
            run = []
    if brk:
        holds.append([brk[0], brk[1], 'brk'])
    holds.sort()
    # pas de coup ni de double pendant une tenue (on a le doigt posé)
    for h0, h1, _ in holds:
        taps[:] = [t for t in taps if not (h0 - 0.5 <= t[0] <= h1 + 0.5)]
        dbls[:] = [d for d in dbls if not (h0 - 0.5 <= d[0] <= h1 + 0.5)]
    out = {'taps': taps, 'dbl': dbls, 'hold': holds, 'brk': brk}
    if '--dry' in sys.argv:
        print(json.dumps({"segs": segs, "total": total, **out}))
        return
    m.update({'segs': segs, 'total': round(total, 3), 'fade': FADE, 'gain': GAIN, 'game': out})
    with open(path, 'w') as f:
        json.dump(m, f, separators=(',', ':'))
    print(f'segs {segs} total {total:.1f}s ; {len(taps)} taps, {len(dbls)} doubles, {len(holds)} tenues, break {brk}')
    print('tenues', holds)


if __name__ == '__main__':
    main()
