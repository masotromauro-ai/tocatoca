/* ═══════════════════════════════════════════════════════════
   cuenta/escuela.js — el ÚNICO contacto de BandoMaps con la escuela de los chicos.
   Sello: escuela-2 (8-dic-2026: una sola sesión de la escuela para los dos chicos, conector-1.9) · escuela-1 (8-dic-2026)

   Mauro, 8-dic-2026: la clase que se toma en BandoMaps (tiempo, qué se trabajó, con qué propuesta) se guarda «como evolución
   dentro de la escuela, para dejar registro sellado del proceso». La escuela vive en otra base (`roli-467a4`, repo
   maurogasta-crypto/roli) y se usa SÓLO por su contrato, `conector-1.js` (lo que lista `OFRECE.musica`: estado, entrar,
   salir, miChico, musicaDeHoy, registrarClase, modalidades). El contrato abre su propia app de Firebase («escuela») con el
   SDK de BandoMaps (`SDK` de cuenta/firebase.js), así la sesión de la escuela no pisa la de BandoMaps. En el aparato de los
   chicos se entra con la cuenta de la CASA de la escuela (una sola sesión; la pantalla elige el chico y lo manda como `kidId`);
   con la cuenta de un chico (rol «nino») sólo puede crear su clase. Nada de la escuela se guarda acá.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "escuela-2";
export const CONECTOR = "https://maurogasta-crypto.github.io/roli/conector-1.js";
/** Lo que se usa del contrato (el banco lo compara con su OFRECE.musica si `roli` está al lado). */
export const USA = ["estado", "entrar", "salir", "miChico", "musicaDeHoy", "registrarClase", "modalidades"];

let abierta = null;
/** El contrato de la escuela, abierto una vez. */
export function abrir() {
  if (!abierta) abierta = (async () => {
    const fb = await import("./firebase.js");
    const m = await import(/* @vite-ignore */ CONECTOR);
    if (!m.OFRECE || !m.OFRECE.musica) throw new Error("La escuela todavía no ofrece guardar la clase de música.");
    return m.cargar({ sdk: fb.SDK });
  })().catch((e) => { abierta = null; throw e; });
  return abierta;
}
