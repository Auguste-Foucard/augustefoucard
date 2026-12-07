#!/usr/bin/env python3
"""Carte rythmique d'un morceau pour « Les petites choses » (la danse du chapitre douze).

    python3 scripts/beatmap.py chemin/du/morceau.mp3 --title "…" --artist "…" [--bpm 120]

Écrit, à côté du fichier audio, un .json lu par js/track.js :
  beats   : l'instant de chaque temps (s), dans l'ordre ;
  bar0    : l'indice du premier temps fort (1er temps d'une mesure à 4 temps) dans beats ;
  kick    : les coups de grosse caisse (s) ; snare : caisse claire / claquements ; accent : les gros accents (cuivres, tutti) ;
  energy  : l'énergie de chaque temps (0..1, lissée) ; start : où poser l'aiguille (s) ;
  loop    : [premier temps, temps de fin] d'un passage qui boucle proprement si la scène dure plus que le morceau.
Dépendances : librosa, numpy (pip install librosa)."""
import argparse
import json
import os

import librosa
import numpy as np


def band_onsets(S_db, freqs, lo, hi, sr, hop):
    """Flux spectral (montées d'énergie) dans une bande de fréquences."""
    sel = (freqs >= lo) & (freqs < hi)
    env = np.maximum(0, np.diff(S_db[sel], axis=1)).mean(axis=0)
    env = np.concatenate([[0], env])
    return env / (env.max() + 1e-9)


def pick(env, sr, hop, thr, wait_s):
    w = max(1, int(wait_s * sr / hop))
    pk = librosa.util.peak_pick(env, pre_max=3, post_max=3, pre_avg=12, post_avg=6, delta=thr, wait=w)
    return pk


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('audio')
    ap.add_argument('--title', default='')
    ap.add_argument('--artist', default='')
    ap.add_argument('--bpm', type=float, default=0, help='tempo attendu (aide le suivi des temps)')
    ap.add_argument('--bar0', type=int, default=-1, help='forcer le 1er temps fort (0..3) si l’analyse se trompe d’un demi-mesure')
    ap.add_argument('--out', default='')
    a = ap.parse_args()

    sr = 22050
    hop = 256
    y, sr = librosa.load(a.audio, sr=sr, mono=True)
    dur = len(y) / sr
    y_h, y_p = librosa.effects.hpss(y, margin=2.0)

    # --- les temps ---
    oenv = librosa.onset.onset_strength(y=y_p, sr=sr, hop_length=hop, aggregate=np.median)
    kw = dict(onset_envelope=oenv, sr=sr, hop_length=hop, tightness=400, trim=False)
    if a.bpm:
        kw['start_bpm'] = a.bpm
    tempo, bf = librosa.beat.beat_track(**kw)
    tempo = float(np.atleast_1d(tempo)[0])
    if a.bpm and abs(tempo / a.bpm - 2) < 0.15:  # pris au double : un temps sur deux
        bf = bf[::2]
    elif a.bpm and abs(tempo / a.bpm - 0.5) < 0.08:  # pris à la moitié : on intercale
        bf = np.sort(np.concatenate([bf, ((bf[:-1] + bf[1:]) / 2).astype(int)]))
    beats = librosa.frames_to_time(bf, sr=sr, hop_length=hop)
    # régularise un peu (les temps d'un musicien bougent, mais pas d'une image à l'autre) : médiane glissante des écarts
    if len(beats) > 8:
        d = np.diff(beats)
        dm = np.array([np.median(d[max(0, i - 4):i + 5]) for i in range(len(d))])
        ok = np.abs(d - dm) < 0.25 * dm
        fixed = [beats[0]]
        for i in range(len(d)):
            fixed.append(fixed[-1] + (d[i] if ok[i] else dm[i]))
        # recale doucement sur les vrais temps pour ne pas dériver
        fixed = np.array(fixed)
        beats = fixed + np.convolve(beats - fixed, np.ones(9) / 9, mode='same')
    # recale la grille sur l'attaque des coups (le suivi des temps tombe un peu après) : décalage médian, constant
    ons = librosa.onset.onset_detect(y=y_p, sr=sr, hop_length=128, units='time', backtrack=True)
    if len(ons):
        dd = np.array([ons[np.argmin(np.abs(ons - t))] - t for t in beats])
        dd = dd[np.abs(dd) < 0.07]
        if len(dd) > 8:
            beats = beats + float(np.median(dd))
    period = float(np.median(np.diff(beats)))

    # --- la batterie, par bandes (petite fenêtre : l'attaque tombe au bon endroit) ---
    H = 128
    S_db = librosa.amplitude_to_db(np.abs(librosa.stft(y_p, n_fft=512, hop_length=H)), ref=np.max)
    freqs = librosa.fft_frequencies(sr=sr, n_fft=512)
    low = band_onsets(S_db, freqs, 30, 160, sr, H)
    hi = band_onsets(S_db, freqs, 1800, 9000, sr, H)
    full = librosa.onset.onset_strength(y=y, sr=sr, hop_length=H)
    full = full / (full.max() + 1e-9)
    ft = lambda f: librosa.frames_to_time(f, sr=sr, hop_length=H)
    tf = lambda t: int(round(t * sr / H))

    def at(env, t, w=0.05):  # l'attaque la plus forte autour de t
        i0, i1 = max(0, tf(t - w)), min(len(env), tf(t + w) + 1)
        return float(env[i0:i1].max()) if i1 > i0 else 0.0
    lowB = np.array([at(low, t) for t in beats])
    hiB = np.array([at(hi, t) for t in beats])

    # --- le premier temps de la mesure : grosse caisse sur 1 et 3, caisse claire sur 2 et 4, les accords qui changent ---
    chroma = librosa.feature.chroma_cqt(y=y_h, sr=sr, hop_length=hop)
    cb = librosa.util.sync(chroma, librosa.time_to_frames(beats, sr=sr, hop_length=hop), aggregate=np.median)[:, 1:len(beats) + 1]
    # l'harmonie qui change : les deux temps qui viennent comparés aux deux temps passés (un pic au début des mesures)
    chg = np.zeros(len(beats))
    for i in range(2, cb.shape[1] - 2):
        chg[i] = np.linalg.norm(cb[:, i:i + 2].mean(axis=1) - cb[:, i - 2:i].mean(axis=1))
    chg = chg / (chg.max() + 1e-9)
    n = len(beats)
    def score(p, per):
        q = (np.arange(n) - p) % per
        back = (q % 2 == 1)
        one = np.array([np.min(np.abs(accT - beats[i])) < 0.08 for i in range(n)]) if len(accT) else np.zeros(n, bool)
        return ((hiB[back].mean() - hiB[~back].mean()) + (lowB[~back].mean() - lowB[back].mean())
                + 1.5 * (chg[q == 0].mean() - chg[q != 0].mean())  # l'harmonie change sur le 1
                + 0.5 * (lowB[q == 0].mean() - lowB[q == 2].mean())  # la grosse caisse du 1, un peu plus appuyée que celle du 3
                + 0.5 * (one[q == 0].mean() - one[q != 0].mean()))  # les gros accents tombent sur le 1
    full0 = librosa.onset.onset_strength(y=y, sr=sr, hop_length=128)
    full0 = full0 / (full0.max() + 1e-9)
    a0 = pick(full0, sr, 128, 0.12, period * 1.5)
    accT = ft(a0[full0[a0] > np.percentile(full0[a0], 80)]) if len(a0) else np.array([])
    bar0 = int(np.argmax([score(p, 4) for p in range(4)])) if a.bar0 < 0 else a.bar0 % 4
    q = (np.arange(n) - bar0) % 4

    # grosse caisse : sur le 1 et le 3 quand elle y est, et les coups syncopés bien francs ; caisse claire : le 2 et le 4
    thrL = np.percentile(lowB, 30)
    thrH = np.percentile(hiB, 30)
    kick = [beats[i] for i in range(n) if q[i] % 2 == 0 and lowB[i] >= thrL]
    snare = [beats[i] for i in range(n) if q[i] % 2 == 1 and hiB[i] >= thrH]
    lp = pick(low, sr, H, 0.1, period * 0.3)
    for f in lp:
        t = ft(f)
        if low[f] > np.percentile(low[lp], 75) and np.min(np.abs(beats - t)) > period * 0.25:
            kick.append(float(t))
    kt, st = np.sort(np.array(kick)), np.sort(np.array(snare))
    acc = pick(full, sr, H, 0.12, period * 1.5)
    acc = acc[full[acc] > np.percentile(full[acc], 80)] if len(acc) else acc
    # toutes les attaques (notes, coups), avec leur force 0..1 : pour caler des éclats de lumière sur la musique
    allo = pick(full, sr, H, 0.04, 0.09)
    onsets = [[round(float(ft(f)), 3), round(float(min(1, full[f] / (np.percentile(full[allo], 95) + 1e-9))), 2)] for f in allo] if len(allo) else []

    # --- l'énergie, temps par temps ---
    rms = librosa.feature.rms(y=y, hop_length=hop)[0]
    rb = librosa.util.sync(rms[None], librosa.time_to_frames(beats, sr=sr, hop_length=hop), aggregate=np.mean)[0][:len(beats)]
    rb = np.convolve(rb, np.ones(8) / 8, mode='same')
    lo_, hi_ = np.percentile(rb, 5), np.percentile(rb, 98)
    energy = np.clip((rb - lo_) / (hi_ - lo_ + 1e-9), 0, 1)

    # --- où poser l'aiguille : juste avant le premier son ---
    nz = np.nonzero(np.abs(y) > 0.02 * np.abs(y).max())[0]
    start = max(0.0, nz[0] / sr - 0.15) if len(nz) else 0.0

    # --- la boucle : 8 ou 16 mesures entières, les plus vivantes, avant la fin (on évite le dernier accord) ---
    bars = [i for i in range(bar0, len(beats), 4)]
    loop = None
    for nb in (16, 8):
        best = None
        for j in range(len(bars) - nb - 1):
            i0, i1 = bars[j], bars[j + nb]
            if beats[i1] > dur - 4 * period or beats[i0] < start + 4 * period:
                continue
            e = energy[i0:i1].mean()
            if best is None or e > best[0]:
                best = (e, i0, i1)
        if best:
            loop = [int(best[1]), int(best[2])]
            break

    # le niveau (dB RMS des passages joués) : le jeu l'utilise pour poser le disque au bon volume dans son mixage
    yl, _ = librosa.load(a.audio, sr=sr, mono=False)
    yl = np.atleast_2d(yl)
    fr = librosa.feature.rms(y=yl.mean(axis=0), frame_length=4096, hop_length=2048)[0]
    loud = float(20 * np.log10(np.sqrt(np.mean(fr[fr > np.percentile(fr, 30)] ** 2)) + 1e-9))

    r = lambda v: [round(float(x), 3) for x in v]
    out = {
        'title': a.title, 'artist': a.artist, 'file': os.path.basename(a.audio), 'dur': round(dur, 3),
        'bpm': round(60 / period, 2), 'loud': round(loud, 1), 'start': round(start, 3), 'bar0': bar0, 'loop': loop,
        'beats': r(beats), 'kick': r(kt), 'snare': r(st), 'accent': r(ft(acc)), 'energy': [round(float(e), 2) for e in energy], 'onsets': onsets,
    }
    path = a.out or os.path.splitext(a.audio)[0] + '.json'
    with open(path, 'w') as f:
        json.dump(out, f, separators=(',', ':'))
    print(f'{path}: {len(beats)} temps, {out["bpm"]} BPM, 1er temps fort #{bar0}, {len(kt)} grosses caisses, '
          f'{len(st)} caisses claires, {len(out["accent"])} accents, boucle {loop}, aiguille à {out["start"]} s')


if __name__ == '__main__':
    main()
