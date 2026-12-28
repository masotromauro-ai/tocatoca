/* ═══════════════════════════════════════════════════════════
   cuenta/integrantes.js — la CUENTA y sus INTEGRANTES. Sello: integrantes-1 (28-dic-2026, reglas v26).
   Mauro: «que siempre se mantenga la diferencia entre el integrante, el que va a tomar el curso… y el usuario, que es el que se loguea y guarda un registro de cada uno de los integrantes de ese grupo».

   · La CUENTA es un mail y una contraseña: con ella se entra. Hasta MAX_INTEGRANTES personas (una familia, un grupo de amigos).
   · El INTEGRANTE es quien toca: un ALUMNO COMPLETO, con su profesor (o ninguno), su nivel, sus clases y tareas, sus herramientas, su avance y su conversación.
   El primero es la cuenta misma: su id es el uid, así que en una cuenta de una sola persona nada cambia. Los demás tienen ficha propia, usuarios/{uid}~2 … ~9:
     { nombre, rol: "alumno", activo: true, cuenta: <uid>, nivel, creado, docente? (lo asigna el administrador), fuera? (se lo sacó; puede volver) }
   y TODO lo de un alumno va con ese mismo id: progreso/{id}, habilitaciones/{id}, chats/{id}, calibraciones/{id}, clases.alumnos, canciones.para. Por eso el resto de la app no distingue
   a un integrante de cualquier alumno: el que enseña ve a cada uno por su lado. Quién lee y escribe lo exige firestore.rules (`esMio`).

   Arriba, lo puro; abajo, la base (recibe `fb`, no importa el SDK). Banco: pruebas/integrantes.mjs.
   CUPO: al entrar, una lectura por integrante. Sumar, sacar o renombrar, una escritura. Para 10 cuentas de 5 personas: ~40 lecturas más por cada vez que entran todas.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "integrantes-1";
export const MAX_INTEGRANTES = 5;
const LUGARES = ["2", "3", "4", "5", "6", "7", "8", "9"];   // más que MAX: quien se va deja su lugar guardado, con su avance
const nom = (x) => String(x || "").trim().slice(0, 30), igual = (a, b) => nom(a).toLocaleLowerCase("es") === nom(b).toLocaleLowerCase("es");

/** La cuenta (uid) a la que pertenece un alumno. */
export const cuentaDe = (id) => String(id || "").split("~")[0];
export const esIntegrante = (p) => !!(p && p.cuenta);

/** Quiénes tocan con esta cuenta, con la cuenta primero. `fichas`: las de sus integrantes. */
export const grupoDe = (cuenta, fichas) => [cuenta, ...(fichas || []).filter((x) => x.fuera !== true).sort((a, b) => (a.id < b.id ? -1 : 1))];

/** Sumar a alguien: { id, ficha } para crear, { id, vuelve } si ya había estado con ese nombre, o { error: "vacio" | "repetido" | "lleno" | "lugares" }. */
export function alta(cuenta, fichas, nombre, nivel, ahora) {
  const n = nom(nombre), g = grupoDe(cuenta, fichas);
  if (!n) return { error: "vacio" };
  if (g.some((x) => igual(x.nombre, n))) return { error: "repetido" };
  if (g.length >= MAX_INTEGRANTES) return { error: "lleno" };
  const antes = (fichas || []).find((x) => x.fuera === true && igual(x.nombre, n));
  if (antes) return { id: antes.id, vuelve: true };
  const lugar = LUGARES.find((l) => !(fichas || []).some((x) => x.id === cuenta.id + "~" + l));
  if (!lugar) return { error: "lugares" };
  return { id: cuenta.id + "~" + lugar, ficha: { nombre: n, rol: "alumno", activo: true, cuenta: cuenta.id, nivel, creado: ahora } };
}
/** Por qué no se puede poner ese nombre ("" si se puede). */
export const problemaDeNombre = (cuenta, fichas, id, nombre) => (!nom(nombre) ? "vacio" : grupoDe(cuenta, fichas).some((x) => x.id !== id && igual(x.nombre, nombre)) ? "repetido" : "");
/** Quien no tiene profesor elige su nivel; con profesor, lo decide él (las reglas lo exigen). */
export const eligeNivel = (p) => !!p && !p.docente;

/** La lista de personas del equipo: sin los que se fueron, sin actividad si su cuenta está suspendida, y cada uno con con quién comparte la cuenta (`cuentaNombre`, `con`: los otros nombres). */
export function conCuentas(personas) {
  const de = new Map((personas || []).map((p) => [p.id, p])), dentro = (personas || []).filter((p) => !(p.cuenta && p.fuera === true)), grupos = new Map();
  dentro.forEach((p) => { const c = p.cuenta || p.id; grupos.set(c, [...(grupos.get(c) || []), p]); });
  return dentro.map((p) => {
    const c = de.get(p.cuenta || p.id), g = grupos.get(p.cuenta || p.id);
    if (g.length < 2 && !p.cuenta) return p;
    return { ...p, activo: p.activo === true && !!c && c.activo === true, cuentaNombre: (c && c.nombre) || "", con: g.filter((x) => x.id !== p.id).map((x) => x.nombre || "") };
  });
}

/** Lo que hace quien usa la cuenta. `cuenta`: su ficha con `id`. */
export function crearApi(fb, ahora = () => Date.now()) {
  const { F, db } = fb, ref = (id) => F.doc(db, "usuarios", id);
  return {
    /** Las fichas de los integrantes, cada vez que cambian (su profesor les cambia el nivel, se suma alguien…). */
    escuchar: (uid, ok, mal) => F.onSnapshot(F.query(F.collection(db, "usuarios"), F.where("cuenta", "==", uid)), (s) => ok(s.docs.map((d) => ({ id: d.id, ...d.data() }))), mal),
    async sumar(cuenta, fichas, nombre, nivel) {
      const a = alta(cuenta, fichas, nombre, nivel, ahora());
      if (a.vuelve) await F.updateDoc(ref(a.id), { fuera: false }); else if (a.ficha) await F.setDoc(ref(a.id), a.ficha);
      return a.error || "";
    },
    async renombrar(cuenta, fichas, id, nombre) { const e = problemaDeNombre(cuenta, fichas, id, nombre); if (!e) await F.updateDoc(ref(id), { nombre: nom(nombre) }); return e; },
    async sacar(cuenta, id) { if (id !== cuenta.id) await F.updateDoc(ref(id), { fuera: true }); return ""; },
    async nivel(id, nivel) { await F.updateDoc(ref(id), { nivel, nivelEn: ahora() }); return ""; },
  };
}
