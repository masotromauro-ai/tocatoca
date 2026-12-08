#!/usr/bin/env python3
"""cortar.py — arma la grabación recortada y alineada con la partitura, y las marcas.
Uso:  python3 cortar.py <mezcla.wav> <rejilla.npy> <plan.json> <salida_carpeta>
plan.json: { "segmentos": [[b0, b1, h0], …], "cola": 2.5 }
  cada segmento: los tiempos b0 a b1 de la partitura (b0 puede ser negativo: la cuenta de entrada) salen de la grabación desde el medio tiempo h0 de la rejilla
  "cola": segundos que se dejan sonar después del último tiempo
Escribe corte.wav y marcas.json ({desde, marcas, dur}: marcas[i] = el segundo del audio en el tiempo desde+i). Cortes con fundido de 30 ms."""
import sys, json, numpy as np, soundfile as sf
mezcla, rej, plan, sal = sys.argv[1:5]
h = np.load(rej); y, sr = sf.read(mezcla); P = json.load(open(plan)); segs = P["segmentos"]; cola = P.get("cola", 2.5)
T = lambda i: float(np.interp(i, np.arange(len(h)), h))
xf = int(0.03 * sr); out = []; marcas = {}; pos = xf / 2 / sr
for k, (b0, b1, h0) in enumerate(segs):
    ult = k == len(segs) - 1
    t0 = T(h0); t1 = T(h0 + 2 * (b1 - b0)) + (cola if ult else 0)
    out.append(y[int(t0 * sr) - xf // 2:int(t1 * sr) + xf // 2].copy())
    for b in range(b0, b1 + (1 if ult else 0)): marcas[b] = round(pos + T(h0 + 2 * (b - b0)) - t0, 3)
    pos += t1 - t0
res = out[0]; f = np.linspace(0, 1, xf)[:, None] if res.ndim > 1 else np.linspace(0, 1, xf)
for s in out[1:]: res = np.concatenate([res[:-xf], res[-xf:] * (1 - f) + s[:xf] * f, s[xf:]])
fi = int(0.05 * sr); fo = int(2.0 * sr)
res[:fi] *= (np.linspace(0, 1, fi)[:, None] if res.ndim > 1 else np.linspace(0, 1, fi))
res[-fo:] *= (np.linspace(1, 0, fo)[:, None] if res.ndim > 1 else np.linspace(1, 0, fo))
sf.write(sal + "/corte.wav", res, sr)
d = min(marcas); json.dump({"desde": d, "marcas": [marcas[b] for b in range(d, max(marcas) + 1)], "dur": len(res) / sr}, open(sal + "/marcas.json", "w"))
print("duración", round(len(res) / sr, 1), "s · marcas", len(marcas), "· desde", d)
