// pruebas/acordeon.mjs — la lógica del acordeón a piano (shared/acordeon/acordeon.js, acordeon-1). Sin npm ni red:  node pruebas/acordeon.mjs
// Lo que importa: que el teclado y los bajos de cada modelo sean los de un acordeón de verdad, que cada ejercicio que se ofrece se pueda tocar
// entero en ese instrumento (no se inventa una tecla), que un toque equivocado no avance, que los niveles se abran sólo con vueltas limpias,
// que una canción entre en el teclado corrida de octava sin cambiar la melodía, y que esté habilitable igual en los tres lugares.
import assert from "node:assert/strict";
import fs from "node:fs";
import * as A from "../src/shared/acordeon/acordeon.js";
import { CANCIONES } from "../src/shared/bandoneon/canciones.js";
import { HABILITABLES } from "../src/shared/roles.js";
import { IDS } from "../public/cuenta/habilitaciones.js";
import { NC } from "../src/shared/teoria/color.js";

let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };

t("cada modelo tiene sus teclas, de la más grave a la más aguda, y las negras donde van", () => {
  for (const [id, m] of Object.entries(A.MODELOS)) {
    const tec = A.teclado(id);
    assert.equal(tec.length, m.teclas, id);
    tec.forEach((x, i) => assert.equal(x.midi, m.desde + i));
    assert.deepEqual(tec.filter((x) => x.negra).map((x) => x.pc % 12).every((pc) => [1, 3, 6, 8, 10].includes(pc)), true);
  }
  assert.equal(A.teclado("25-12")[0].nombre, "Sol3"); assert.equal(A.teclado("25-12").at(-1).nombre, "Sol5");
});
t("los bajos: tantos botones como dice el modelo, columnas por quintas con Do en el medio, y el acorde mayor es raíz, tercera y quinta", () => {
  for (const [id, m] of Object.entries(A.MODELOS)) {
    const b = A.bajos(id);
    assert.equal(b.botones.length, m.bajos, id);
    assert.ok(b.raices.includes(0), id + ": tiene Do");
    for (let i = 1; i < b.raices.length; i++) assert.equal((b.raices[i] - b.raices[i - 1] + 12) % 12, 7, id + ": van por quintas");
  }
  const b = A.bajos("25-12");
  assert.deepEqual(b.raices, [10, 5, 0, 7, 2, 9]);   // Sib Fa Do Sol Re La
  assert.deepEqual(b.botones.find((x) => x.id === "M:7").pcs, [7, 11, 2]);   // Sol mayor = Sol Si Re
  assert.deepEqual(A.bajos("26-48").botones.find((x) => x.id === "7:7").pcs, [7, 11, 5]);   // Sol7
});
t("cada ejercicio que se ofrece se puede tocar entero en ese instrumento (si hace falta, corrido de octava)", () => {
  for (const id of Object.keys(A.MODELOS)) {
    const ej = A.ejerciciosPara(id);
    assert.ok(ej.length >= 8, id + ": muy pocos ejercicios (" + ej.length + ")");
    for (const e of ej) for (const p of e.pasos) assert.ok(A.tienePaso(p, A.modeloDe(id)), id + " · " + e.id);
  }
  const cinco = A.ejerciciosPara("25-12").find((e) => e.id === "cinco-do");
  assert.deepEqual(cinco.pasos.map((p) => p.midi), [60, 62, 64, 65, 67, 65, 64, 62, 60]);
  assert.deepEqual(cinco.pasos.map((p) => p.dedo).join(""), "123454321");
  const esc = A.ejerciciosPara("25-12").find((e) => e.id === "escala-do");
  assert.deepEqual(esc.pasos.slice(0, 8).map((p) => p.midi % 12), [0, 2, 4, 5, 7, 9, 11, 0]);
});
t("un toque equivocado no avanza: la derecha pide la tecla exacta y la izquierda el botón exacto", () => {
  assert.ok(A.juzgar({ mano: "R", midi: 60 }, { mano: "R", midi: 60 }));
  assert.ok(!A.juzgar({ mano: "R", midi: 60 }, { mano: "R", midi: 72 }));
  assert.ok(!A.juzgar({ mano: "R", midi: 60 }, { mano: "L", bajo: "bajo:0" }));
  assert.ok(A.juzgar({ mano: "L", bajo: "M:0" }, { mano: "L", bajo: "M:0" }));
  assert.ok(!A.juzgar({ mano: "L", bajo: "M:0" }, { mano: "L", bajo: "bajo:0" }));
  assert.equal(A.pcDePaso({ mano: "L", bajo: "M:7" }), 7);
});
t("se abre según su evolución: un nivel nuevo sólo con una vuelta limpia (≤ 1 error) de cada ejercicio del anterior", () => {
  const ej = A.ejerciciosPara("25-12"), n1 = ej.filter((e) => e.nivel === 1).map((e) => e.id);
  let h = {};
  assert.equal(A.nivelAbierto(ej, h), 1); assert.equal(A.siguiente(ej, h).id, n1[0]);
  for (const id of n1) h = A.anotarVuelta(h, id, 3);           // con muchos errores no abre nada
  assert.equal(A.nivelAbierto(ej, h), 1);
  for (const id of n1) h = A.anotarVuelta(h, id, 1);
  assert.equal(A.nivelAbierto(ej, h), 2);
  assert.deepEqual(h[n1[0]], { limpias: 1, vueltas: 2 });
  for (let k = 0; k < 2; k++) for (const id of n1) h = A.anotarVuelta(h, id, 0);
  assert.equal(A.siguiente(ej, h).nivel, 2);                    // lo dominado ya no se sugiere
});
t("una canción entra en el teclado corrida de octava, sin cambiar la melodía", () => {
  const c = { tempo: 90, notas: [{ t: 0, d: 1, midi: 84 }, { t: 1, d: 1, midi: 86, dedo: "2" }, { t: 2, d: 2, midi: 88 }] };   // Do6 Re6 Mi6: muy agudas
  const r = A.cancionEnAcordeon(c, A.modeloDe("25-12"));
  assert.equal(r.corrimiento, -12); assert.equal(r.faltan, 0);
  assert.deepEqual(r.pasos.map((p) => p.midi), [72, 74, 76]); assert.equal(r.pasos[1].dedo, "2");
  for (const can of CANCIONES) { const x = A.cancionEnAcordeon(can, A.modeloDe("26-48")); assert.ok(x.pasos.length > 0, can.id); }
});
t("los colores son los del manual (la paleta NC) para las doce notas", () => {
  for (let pc = 0; pc < 12; pc++) assert.ok(NC[A.ingles(pc)], "falta el color de " + A.ingles(pc));
});
t("el Acordeón se habilita igual en roles.js, en habilitaciones.js y en las reglas, y entra en la app", () => {
  assert.ok(HABILITABLES.includes("acordeon") && IDS.includes("acordeon"));
  assert.match(fs.readFileSync("firestore.rules", "utf8"), /hasOnly\(\[[^\]]*"acordeon"/);
  const app = fs.readFileSync("src/App.jsx", "utf8");
  assert.match(app, /id:"acordeon"/); assert.match(app, /tab==="acordeon"&&<AcordeonTab/);
  for (const f of ["src/features/acordeon/AcordeonTab.jsx", "src/features/acordeon/Instrumento.jsx", "src/shared/acordeon/acordeon.js"])
    assert.ok(fs.readFileSync(f, "utf8").split("\n").length <= 400, f + " pasa de 400 líneas");
});
t("en el código no hay nombres de personas: el instrumento se habilita en la base, a quien lo usa", () => {
  for (const f of ["src/features/acordeon/AcordeonTab.jsx", "src/features/acordeon/Instrumento.jsx", "src/shared/acordeon/acordeon.js"])
    assert.ok(!/\b(kala|yacko)\b/i.test(fs.readFileSync(f, "utf8")), f);
});

console.log(`\n  ${ok} pasadas, ${mal} fallidas\n`);
process.exit(mal ? 1 : 0);
