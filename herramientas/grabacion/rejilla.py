#!/usr/bin/env python3
"""rejilla.py — la rejilla de MEDIOS TIEMPOS de una grabación (segundos de cada medio tiempo).
Uso:  python3 rejilla.py <sin_voz.wav> <tempo_aprox> <salida.npy>
Se pasa la pista SIN VOZ (demucs: no_vocals.wav): el pulso de la banda es mucho más claro que el de la mezcla. Cada pulso se parte al medio."""
import sys, numpy as np, librosa, scipy.stats
y, sr = librosa.load(sys.argv[1], sr=22050)
tempo = float(sys.argv[2])
# Sin el «prior» el seguidor suele agarrar 2/3 o el doble del tempo (en Sunbeam daba 76 en vez de 115): se le dice cuál es el tempo aproximado.
pr = scipy.stats.lognorm(loc=np.log(tempo), scale=tempo, s=0.1)
t, b = librosa.beat.beat_track(onset_envelope=librosa.onset.onset_strength(y=y, sr=sr), sr=sr, tightness=100, prior=pr, units="time")
mitad = np.sort(np.concatenate([b, (b[:-1] + b[1:]) / 2]))
np.save(sys.argv[3], mitad)
print("tempo detectado", float(np.atleast_1d(t)[0]), "· medios tiempos:", len(mitad), "· de", round(mitad[0], 1), "a", round(mitad[-1], 1), "s")
