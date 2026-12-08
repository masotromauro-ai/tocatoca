// pruebas/clase.mjs — la clase que va a la escuela (src/shared/clase.js, clase-1) y su contacto (public/cuenta/escuela.js). Sin navegador.
// Si `roli` está al lado, compara las propuestas con las de la escuela y lo que se usa con su OFRECE.musica, y que lo que se arma pase por su `docMusica`.
import fs from "node:fs";
import assert from "node:assert/strict";
const C = await import("../src/shared/clase.js");
let ok = 0, mal = 0;
const t = async (n, f) => { try { await f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✖ " + n + " — " + e.message); } };

await t("lo que no es práctica no se manda; los minutos se redondean", () => {
  const r = resumenDe({ min: { acordeon: 12.34, inicio: 3, escuela: 1, cancion: 4.01 }, ej: {} });
  assert.deepEqual(r.musica.herramientas, { acordeon: 12.3, cancion: 4 }); assert.equal(r.minutos, 16); assert.equal(r.musica.instrumento, "Acordeón");
});
await t("la propuesta sugerida: canción si se tocó una, entrenamiento si hubo ejercicios, si no libre", () => {
  assert.equal(resumenDe({ min: { acordeon: 5 } }, ["A"]).sugerida, "cancion");
  assert.equal(resumenDe({ min: { guiada: 5 }, ej: { "g-1": { a: 3, f: 1 } } }).sugerida, "entrenamiento");
  assert.equal(resumenDe({ min: { acordeon: 5 } }).sugerida, "libre");
  assert.equal(resumenDe({ min: { acordeon: 5 } }, [], "clase").musica.modalidad, "clase");
  assert.equal(resumenDe({ min: { acordeon: 5 } }, [], "inventada").musica.modalidad, "libre");
});
await t("el bandoneón se reconoce por sus pestañas; sin práctica, no hay nada para mandar", () => {
  assert.equal(resumenDe({ min: { guiada: 3, cancion: 2, acordeon: 1 } }).musica.instrumento, "Bandoneón");
  assert.equal(resumenDe({ min: { inicio: 9 } }).hayAlgo, false);
});
await t("canciones sin repetir y con tope de 8", () => assert.equal(resumenDe({ min: { cancion: 2 } }, ["a", "a", ...Array(12).fill(0).map((_, i) => "c" + i)]).musica.canciones.length, 8));
await t("la escuela se toca en UN lugar (public/cuenta/escuela.js) y la pantalla no importa el SDK", () => {
  const e = fs.readFileSync("public/cuenta/escuela.js", "utf8"), tab = fs.readFileSync("src/features/escuela/EscuelaTab.jsx", "utf8");
  assert.match(e, /maurogasta-crypto\.github\.io\/roli\/conector-1\.js/); assert.match(e, /cargar\(\{ sdk: fb\.SDK \}\)/);
  assert.ok(!/conector-1|gstatic|firebase/.test(tab), "la pantalla no nombra el contrato ni el SDK");
  const usados = [...tab.matchAll(/api\.(\w+)/g)].map((m) => m[1]);
  return import("../public/cuenta/escuela.js").then((E) => usados.forEach((u) => assert.ok(E.USA.includes(u), "api." + u + " no está en USA")));
});
await t("en el navegador no se guarda nada de la escuela", () => assert.ok(!/localStorage|sessionStorage/.test(fs.readFileSync("src/features/escuela/EscuelaTab.jsx", "utf8") + fs.readFileSync("src/shared/clase.js", "utf8"))));
// propuestas-1 (8-dic-2026): qué conviene proponerle a cada alumno («Mis alumnos» → Propuestas)
await t("una sola sesión de la escuela: viene elegido el chico que se llama como la cuenta de BandoMaps (sin tildes ni mayúsculas); si no, nadie", () => {
  const ch = [{ kidId: "k1", alias: "Ana" }, { kidId: "k2", alias: "Beto" }];
  assert.equal(C.chicoPorNombre(ch, "ana"), "k1"); assert.equal(C.chicoPorNombre(ch, " Bétó "), "k2"); assert.equal(C.chicoPorNombre(ch, "Beto Pérez"), "k2");
  assert.equal(C.chicoPorNombre(ch, "Mauro"), null); assert.equal(C.chicoPorNombre(ch, ""), null); assert.equal(C.chicoPorNombre([], "Ana"), null);
  const tab = fs.readFileSync("src/features/escuela/EscuelaTab.jsx", "utf8");
  assert.ok(/kidId: elegido/.test(tab) && /chicoPorNombre\(c\.chicos/.test(tab), "la pantalla manda el chico elegido");
});
const P = await import("../src/shared/propuestas.js");
await t("propuestas: sin práctica, empezar (por el Acordeón si lo tiene habilitado)", () => {
  const p = P.propuestas({ r: { ult: null }, hoy: "2026-12-08", extras: ["acordeon"] });
  assert.equal(p[0].id, "empezar"); assert.match(p[0].detalle, /Acordeón/); assert.ok(p.some((x) => x.id === "acordeon"));
});
await t("propuestas: el «para hoy» del Acordeón, las notas flojas primero y los ejercicios con más errores por su nombre", () => {
  const r = { ult: "2026-12-08", sinEntrar: 0, porHerr: [{ id: "guiada", min: 12 }], flojas: [{ nota: 2, a: 3, f: 4, prec: 0.43 }], ejercicios: [{ id: "acordeon-x-no-existe", a: 1, f: 3 }, { id: "g-serie-1", a: 0, f: 2 }] };
  const p = P.propuestas({ r, acordeon: { meta: 15, hechos: {} }, docs: [], hoy: "2026-12-08", extras: ["acordeon", "bandoneon", "escuela"] });
  assert.equal(p[0].id, "notas"); assert.match(p[0].texto, /Re/);
  assert.match(p.find((x) => x.id === "acordeon").texto, /para hoy: «/);
  assert.match(p.find((x) => x.id === "bandoneon").texto, /12 min/);
  assert.match(p.find((x) => x.id === "errores").texto, /g serie 1/);
  assert.ok(p.some((x) => x.id === "escuela"));
});
await t("propuestas: quien no practica hace días va arriba", () => assert.equal(P.propuestas({ r: { ult: "2026-12-01", sinEntrar: 7, porHerr: [], flojas: [], ejercicios: [] }, hoy: "2026-12-08" })[0].id, "volver"));
const roli = "../roli";
if (fs.existsSync(roli + "/conector-1.js")) {
  await t("con la escuela al lado: las propuestas y lo que se usa coinciden con su contrato, y lo armado pasa su docMusica", async () => {
    const E = await import("../" + roli + "/educacion.js"), M = await import("../" + roli + "/conector-1.js"), Es = await import("../public/cuenta/escuela.js");
    assert.ok(/async registrarClase\(\{[^}]*kidId/.test(fs.readFileSync(roli + "/conector-1.js", "utf8")), "el contrato de la escuela recibe el chico elegido (conector-1.9)");
    assert.deepEqual(C.MODALIDADES.map((m) => m.id), Object.keys(E.MUSICA.modalidades));
    Es.USA.forEach((u) => assert.ok(M.OFRECE.musica.includes(u), u + " no está en OFRECE.musica"));
    const r = resumenDe({ min: { acordeon: 12, cancion: 3 }, ej: { "acordeon-n1": { a: 4, f: 1 } } }, ["c1"]);
    assert.deepEqual(E.docMusica(r.musica), r.musica);
  });
} else console.log("  (no está roli al lado: no se compara con la escuela)");
console.log(`\n${ok} pasadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
function resumenDe(p, canciones = [], mod = "") { return C.resumenClase({ inicio: 1000, fin: 2000, p, canciones }, mod); }
