// Las canciones de la pestaña Canciones. Cada una lleva su crédito: lo que se transcribe de una partitura abierta cita a quien la hizo.
// Forma de una canción y cómo se prepara: `cancion.js`. Una canción nueva se agrega acá (o la carga el profesor cuando esté el editor).
// Notas: [t, d, midi, nombre?] con t y d en tiempos (negra = 1) y el nombre sólo si lleva alteración (como está escrita en la partitura). Las ligaduras de la partitura ya están sumadas.

const n = (lista) => lista.map(([t, d, midi, nom]) => (nom ? { t, d, midi, nom } : { t, d, midi }));

export const CANCIONES = [
  {
    id: "cumparsita-a",
    titulo: "La Cumparsita · primera parte",
    autor: "Gerardo Matos Rodríguez (1897–1948)",
    // Borrador leído a mano de la partitura (compases 1 a 15, mano derecha / violín, Sol menor, 2/4): el profesor tiene que escucharlo y corregirlo.
    credito: "Melodía transcrita de «La Cumparsita» (violín y piano) de Tony Wilkinson, 2010, licencia CC BY 3.0, publicada en IMSLP (archivo n.º 83914). Transcripción a botones de BandoMaps.",
    tempo: 66, compas: [2, 4], mano: "R", tonalidad: "Sol menor",
    notas: n([
      [0, 3, 62], [3, 1, 66, "Fa#"], [4, 3, 67], [7, 1, 63, "Mib"], [8, 3, 62], [11, 1, 66, "Fa#"], [12, 3, 67],                       // compases 1 a 7: Re (3 tiempos) Fa# · Sol (3) Mib · Re (3) Fa# · Sol (3); el compás 8 termina en silencio
      [16, 2, 72],                                                                                              // 9: Do
      [18.25, 0.25, 74], [18.5, 0.25, 75, "Mib"], [18.75, 0.25, 74], [19, 0.5, 75, "Mib"], [19.5, 0.5, 77],                    // 10: Re Mib Re · Mib Fa
      [20, 0.5, 74], [20.5, 1.5, 70, "Sib"],                                                                           // 11: Re · Sib
      [22.25, 0.25, 73, "Do#"], [22.5, 0.25, 74], [22.75, 0.25, 72], [23, 0.5, 74], [23.5, 0.5, 75, "Mib"],                    // 12: Do# Re Do · Re Mib
      [24, 0.5, 72], [24.5, 1.5, 69],                                                                           // 13: Do · La
      [26.25, 0.25, 72], [26.5, 0.25, 70, "Sib"], [26.75, 0.25, 69], [27, 0.5, 67], [27.5, 0.5, 66, "Fa#"],                    // 14: Do Sib La · Sol Fa#
      [28, 1, 67],                                                                                              // 15: Sol
    ]),
  },
  {
    // dosmanos-1 (27-dic-2026): un estudio propio, para practicar una mano mientras suena la otra. Es de BandoMaps (no sale de ninguna partitura); borrador a corregir por el profesor.
    id: "estudio-dos-manos",
    titulo: "Estudio a dos manos",
    autor: "BandoMaps",
    credito: "Estudio propio de BandoMaps para practicar las manos por separado y después juntas.",
    tempo: 84, compas: [3, 4], mano: "R", tonalidad: "La menor",
    partes: [{ nombre: "Primera parte", t: 0 }, { nombre: "Segunda parte", t: 24 }],
    notas: n([
      [0, 2, 69], [2, 1, 71], [3, 3, 72], [6, 2, 71], [8, 1, 69], [9, 3, 71], [12, 2, 72], [14, 1, 74], [15, 3, 76], [18, 2, 74], [20, 1, 72], [21, 3, 71],
      [24, 2, 76], [26, 1, 74], [27, 3, 72], [30, 2, 74], [32, 1, 72], [33, 3, 71], [36, 2, 72], [38, 1, 69], [39, 2, 71], [41, 1, 68, "Sol#"], [42, 3, 69], [45, 3, 69],
    ]),
    izq: n([   // vals: el bajo en el primer tiempo y el acorde en los otros dos
      ["Am"], ["Am"], ["E7"], ["E7"], ["Am"], ["Am"], ["E7"], ["E7"], ["Am"], ["Am"], ["E7"], ["E7"], ["Am"], ["E7"], ["Am"], ["fin"],
    ].flatMap(([a], c) => {
      const t = c * 3, B = a === "E7" ? 40 : 45, ac = a === "E7" ? [[50], [56, "Sol#"]] : [[48], [52]];
      if (a === "fin") return [[t, 3, 45], [t, 3, 52]];
      return [[t, 1, B], ...[1, 2].flatMap((k) => ac.map(([m, nom]) => [t + k, 1, m, nom]))];
    })),
  },
];
