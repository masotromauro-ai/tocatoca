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
];
