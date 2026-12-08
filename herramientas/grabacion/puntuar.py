#!/usr/bin/env python3
"""puntuar.py — ¿este tramo de la grabación es este tramo de la partitura? (0 a 1; el tramo bueno saca bastante más que uno equivocado: en Sunbeam 0.4 a 0.9 contra menos de 0.2. Se compara entre candidatos, no contra un número fijo)
Uso:  python3 puntuar.py <cancion.json> <voz.wav> <rejilla.npy> <semitonos> b0:b1:h0 [b0:b1:h0 …]
  semitonos : cuánto está la VOZ de la grabación por debajo de la partitura (4 si la grabación está 4 semitonos más abajo)
  b0:b1:h0  : los tiempos b0 a b1 de la partitura caen en la grabación desde el medio tiempo h0 de la rejilla
Compara las notas de la partitura con las notas que canta la voz (pyin sobre la voz separada), medio tiempo por medio tiempo, ignorando la octava."""
import sys, json, numpy as np, librosa
cancion, voz, rej, st = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
c = json.load(open(cancion)); h = np.load(rej)
y, sr = librosa.load(voz, sr=22050)
f0, ok, _ = librosa.pyin(y, fmin=80, fmax=1000, sr=sr, hop_length=512)
tt = librosa.times_like(f0, sr=sr, hop_length=512)
pc = np.where(ok & ~np.isnan(f0), np.round(12 * np.log2(np.nan_to_num(f0, nan=440) / 440) + 69).astype(int) % 12, -1)
H = np.zeros((len(h) - 1, 12))
for i in range(len(h) - 1):
    m = (tt >= h[i]) & (tt < h[i + 1]) & (pc >= 0)
    for p in pc[m]: H[i, p] += 1
N = np.zeros((int(max(n["t"] + n["d"] for n in c["notas"]) * 2) + 2, 12))
for n in c["notas"]:
    for i in range(int(round(n["t"] * 2)), max(int(round(n["t"] * 2)) + 1, int(round((n["t"] + n["d"]) * 2)))):
        N[i, (n["midi"] - st) % 12] += 1
for a in sys.argv[5:]:
    b0, b1, h0 = (int(x) for x in a.split(":"))
    A = N[b0 * 2:b1 * 2]; B = H[h0:h0 + len(A)]; m = (A.sum(1) > 0) & (B.sum(1) > 0)
    A = A / np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-9)
    print(a, round(float((A[m] * B[m] / np.linalg.norm(B[m], axis=1, keepdims=True)).sum() / max(1, m.sum())), 3))
