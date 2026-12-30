// Puerta-13 (26-dic-2026): lo de la entrada se pide a la vez. Puerta-12 (26-dic-2026): quien llega sin cuenta ve la presentación y prueba el sitio; quien pidió ser alumno sigue probando y conversa con los administradores (features/entrada/). Puerta-11 (23-dic-2026): «Cargando…» tiene límite y «Reintentar» (shared/espera.js), y al volver después de un rato se busca una versión nueva. Puerta-10 (22-dic-2026): la cuenta y el idioma, en un solo botón para todos. Puerta-9 (11-dic-2026): sin la escuela —se sacó 🎓 Mi clase y la clase en curso que se le mandaba—. Puerta-8 (10-dic-2026): niveles (el paquete de cada nivel se suma a lo propio del alumno) y el límite del profesor. Puerta-7 (8-dic-2026, sacado el 11-dic): la clase en curso para la escuela. Puerta-6 (8-dic-2026): deja `window.__PROG` (el avance del acordeón en la cuenta). Puerta-5 (7-dic-2026): carga también las habilitaciones (etapa 3: window.__HAB / window.__EXTRAS), las estadísticas (etapa 4: window.__EST) y el contenido editable (etapa 5: window.__CONT).
// src/Puerta.jsx — la entrada a la app con la cuenta de BandoMaps (8-nov-2026).
// Cableado: lo que se decide está en public/cuenta/puerta.js (pruebas/puerta.mjs).
// El SDK de Firebase se pide a public/cuenta/firebase.js, el ÚNICO contacto con
// el SDK del proyecto: se importa en tiempo de ejecución (no lo empaqueta Vite),
// así la app y las páginas de public/ comparten una sola configuración y una
// sola sesión.
import { Fragment, lazy, Suspense, useEffect, useRef, useState } from "react";
import { Idioma } from "./shared/ui/Idioma.jsx";
import { ElegirSonido } from "./shared/ui/ElegirSonido.jsx";
import { conectar, desdeFirestore } from "./shared/audio/sonidos.js";
import { Espera } from "./shared/ui/Espera.jsx";
import { Presentacion } from "./features/entrada/Presentacion.jsx";
import { CuentaVisita, PEDIR } from "./features/entrada/Visita.jsx";
import { entrada } from "./shared/entrada.js";
import { CLAVES } from "./shared/claves.js";
import { miraAlVolver, recargarSiHayNueva } from "./shared/espera.js";

const Integrantes = lazy(() => import("./features/integrantes/Integrantes.jsx").then((x) => ({ default: x.Integrantes })));
const QuienToca = lazy(() => import("./features/integrantes/QuienToca.jsx").then((x) => ({ default: x.QuienToca })));
const RATO = 30 * 60 * 1000;   // integrantes-1: si la app quedó de fondo más que esto y está en el inicio, vuelve a preguntar quién toca
const cargar = (ruta) => import(/* @vite-ignore */ ruta);
const G = { bg: "#0a0a0b", card: "#131315", line: "#2a2a2e", tx: "#ececec", mu: "#8a8a90", mal: "#e08a84", ok: "#2dd4bf" };
const ui = "Inter,system-ui,sans-serif";
const inp = { width: "100%", padding: "10px 12px", borderRadius: 10, border: `1px solid ${G.line}`, background: "#0e0e10", color: G.tx, fontSize: 15, boxSizing: "border-box", margin: "4px 0 12px", fontFamily: ui };
const btn = (lleno) => ({ padding: "10px 14px", borderRadius: 10, border: `1px solid ${lleno ? G.tx : G.line}`, background: lleno ? G.tx : "transparent", color: lleno ? "#0a0a0b" : G.tx, fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: ui });

// iconos-1: si se entró por uno de los dos íconos del teléfono, la entrada dice cuál es
const ICONO_DE = { alumno: "/icono-alumno-180.png", administrador: "/icono-admin-180.png" };

function Caja({ children }) {
  const por = entrada();
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: G.bg, fontFamily: ui }}>
      <div style={{ width: "100%", maxWidth: 380, background: G.card, border: `1px solid ${G.line}`, borderRadius: 16, padding: "26px 22px", color: G.tx }}>
        <img src={ICONO_DE[por] || "/fuelle-192.png"} alt="" width="84" height="84" style={{ display: "block", margin: "0 auto 14px", borderRadius: por ? 19 : 0 }} />
        <h1 style={{ fontFamily: "'Libre Baskerville',Georgia,serif", fontSize: 22, letterSpacing: "0.2em", textTransform: "uppercase", margin: 0, textAlign: "center" }}>BandoMaps</h1>
        <p style={{ fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase", color: G.mu, textAlign: "center", margin: "6px 0 22px" }}>{por === "alumno" ? "Alumno" : por ? "Administrador" : "Bandoneón · Tango · Jazz"}</p>
        {children}
      </div>
    </div>
  );
}
const Nota = ({ children, color }) => <p style={{ fontSize: 13, color: color || G.mu, lineHeight: 1.5, margin: "12px 0 0" }}>{children}</p>;
const Enlace = ({ href, children }) => <a href={href} style={{ color: G.tx }}>{children}</a>;

/** Lo que dejó en este aparato quien prueba sin cuenta ({nivel}), o null. */
const visitaGuardada = () => { try { return JSON.parse(localStorage.getItem(CLAVES.visita) || "null"); } catch (e) { return null; } };
/** ¿En este aparato esa cuenta ya entró siendo de varias personas? */
const deGrupo = (uid) => { try { return JSON.parse(localStorage.getItem(CLAVES.grupo) || "null") === uid; } catch (e) { return false; } };
const anotar = (clave, v) => { try { if (v) localStorage.setItem(clave, JSON.stringify(v)); else localStorage.removeItem(clave); } catch (e) {} };
/** Acá ya entró alguien con su cuenta (o el link pide entrar): se abre directo en el formulario. */
const directoAEntrar = () => { try { return !!entrada() || !!localStorage.getItem(CLAVES.conCuenta) || /[?&](entrar|responder)\b/.test(location.search); } catch (e) { return false; } };

export default function Puerta({ children }) {
  const [m, setM] = useState(null);            // los módulos: { fb, pu }
  const [est, setEst] = useState({ listo: false });
  const [mail, setMail] = useState("");
  const [clave, setClave] = useState("");
  const [cuenta, setCuenta] = useState(false);   // Puerta-9: el menú de la cuenta del alumno (arriba a la derecha)
  const [msg, setMsg] = useState({ t: "", ok: false });
  const [ocupado, setOcupado] = useState(false);
  const [visita, setVisita] = useState(visitaGuardada), [formulario, setFormulario] = useState(directoAEntrar);   // Puerta-12
  const vaciarRef = useRef(null);   // manda lo medido ANTES de cerrar la sesión (después la base ya no deja)

  useEffect(() => {
    let vivo = true, desFicha = () => {}, desAuth = () => {};
    (async () => {
      // Puerta-13 (26-dic-2026): todo se pide A LA VEZ (antes, en cinco tandas, una detrás de otra: con internet lento pasaba los 10 s). Lo que no es la cuenta va aparte: si no baja, la app anda igual.
      const aparte = (rutas, armar) => Promise.all(rutas.map((r) => cargar("/cuenta/" + r + ".js"))).then((l) => armar(...l)).catch(() => null);
      const [base, hab, msg, cla, cal, ing] = await Promise.all([
        Promise.all([cargar("/cuenta/firebase.js").then((fb) => fb.cargarFirebase().then((ok) => [fb, ok])), cargar("/cuenta/puerta.js"), cargar("/cuenta/medir.js")]).catch(() => null),
        aparte(["habilitaciones", "habilitaciones-datos", "estadisticas", "contenido-datos", "niveles"], (H, D, E, C, N) => ({ H, D, E, C, N })),
        aparte(["mensajes", "mensajes-datos", "soporte"], (M, D, S) => ({ M, D, S })),
        aparte(["clases-datos"], (c) => c),
        aparte(["calibraciones"], (c) => c),
        aparte(["integrantes"], (i) => i),
      ]);
      const [[fb, ok], pu, me] = base || [[null, false], null, null];
      if (!vivo) return;
      if (fb && pu) setM({ fb, pu, me, hab, cal, msg, cla, ing });
      if (!ok) { setEst({ listo: true, firebase: false }); return; }
      import("https://maurogasta-crypto.github.io/datos/ojos.js").catch(() => {});
      desAuth = fb.A.onAuthStateChanged(fb.auth, (u) => {
        desFicha();
        if (!u) { setEst({ listo: true, firebase: true }); return; }
        setEst({ listo: false, firebase: true });
        // La ficha se ESCUCHA: si el admin suspende o cambia el rol, la app se entera sola.
        desFicha = fb.F.onSnapshot(fb.F.doc(fb.db, "usuarios", u.uid),
          (d) => setEst({ listo: true, firebase: true, usuario: u, verificado: u.emailVerified, ficha: d.exists() ? { id: u.uid, ...d.data() } : null }),
          (e) => { setEst({ listo: true, firebase: true, usuario: u, verificado: u.emailVerified, ficha: null }); setMsg({ t: pu.causa(e), ok: false }); });
      });
    })();
    return () => { vivo = false; desFicha(); desAuth(); };
  }, []);

  const faseCuenta = m ? m.pu.fase({ ...est, visita }) : (est.listo ? "sin-firebase" : "cargando");
  const uid = faseCuenta === "app" && est.usuario ? est.usuario.uid : null;
  // integrantes-1 (28-dic-2026, public/cuenta/integrantes.js): `uid` es la CUENTA; `iid`, el INTEGRANTE que toca (su id de alumno; null mientras no se eligió). Todo lo de quien aprende va con `iid`.
  const [fichas, setFichas] = useState(null), [quien, setQuien] = useState(""), [administra, setAdministra] = useState(false);   // fichas: null = todavía no se sabe · false = la base no lo permite (faltan las reglas v26)
  const conGrupo = !!uid && !!m.ing && est.ficha.rol === "alumno";
  useEffect(() => {
    setFichas(null); setQuien(""); setAdministra(false);
    if (!conGrupo) return undefined;
    return m.ing.crearApi(m.fb).escuchar(uid, (l) => { setFichas(l); anotar(CLAVES.grupo, l.some((x) => x.fuera !== true) ? uid : null); }, () => setFichas(false));
  }, [uid, conGrupo]);   // eslint-disable-line react-hooks/exhaustive-deps
  const grupo = conGrupo ? m.ing.grupoDe(est.ficha, fichas || []) : [], varios = grupo.length > 1;
  const esperaGrupo = conGrupo && fichas === null && deGrupo(uid);   // sólo se espera donde ya se sabe que son varios: así nadie más entra más lento ni se anota la práctica a otro
  const fase = esperaGrupo ? "cargando" : faseCuenta;
  const iid = !uid || esperaGrupo ? null : !varios ? uid : (grupo.find((p) => p.id === quien) || {}).id || null;
  const ficha = !iid || iid === uid ? est.ficha : { ...grupo.find((p) => p.id === iid), rol: "alumno", activo: true };
  useEffect(() => {
    if (!varios) return undefined;
    let desde = 0;
    const f = () => { if (document.visibilityState !== "visible") { desde = Date.now(); return; } if (desde && Date.now() - desde > RATO && window.__tab === "inicio") setQuien(""); desde = 0; };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [varios]);

  // Puerta-12: quien recorre el sitio sin ser alumno todavía ("visita" | "pendiente"). Nada se mide ni se guarda en la base; lo que ve sale del paquete de base de su nivel.
  const recorre = m ? m.pu.recorre(fase) : "", nivelVisita = (visita && visita.nivel) || (est.ficha && est.ficha.nivel) || "inicial";
  const elegirNivel = (nivel) => { const v = { nivel }; if (recorre === "visita") anotar(CLAVES.visita, v); setVisita(v); };
  useEffect(() => { if (uid) { anotar(CLAVES.conCuenta, 1); anotar(CLAVES.visita, null); setVisita(null); setFormulario(true); } }, [uid]);
  useEffect(() => {
    if (!recorre || !m || !m.hab) return undefined;
    const { H, N } = m.hab;
    window.__HAB = { api: null, H, N }; window.__EXTRAS = N.extrasDe(nivelVisita, [], null); window.__NIVEL = { id: nivelVisita, series: N.seriesDe(nivelVisita, null) };
    window.dispatchEvent(new Event("bm-hab"));
    return () => { delete window.__HAB; delete window.__EXTRAS; delete window.__NIVEL; };
  }, [recorre, m, nivelVisita]);

  // espera-1: una app que quedó abierta de fondo no sigue con la versión vieja. Al volver, si pasó un rato y no se corta nada, se mira si hay otra publicada.
  const dentro = !!uid;
  useEffect(() => {
    let desde = 0;
    const f = () => {
      if (document.visibilityState !== "visible") { desde = Date.now(); return; }
      const ausente = desde ? Date.now() - desde : 0; desde = 0;
      const puede = () => miraAlVolver({ ausente, dentro, tab: window.__tab });
      if (puede()) recargarSiHayNueva(puede);
    };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [dentro]);

  // ── Medir (medir-1): minutos por herramienta, ingresos y aciertos, un resumen por día.
  useEffect(() => {
    if (!iid || !m) return;
    const { fb, me } = m, acc = me.crearAcumulador();
    const mandar = () => {
      if (!acc.hayAlgo()) return Promise.resolve();
      const p = acc.vaciar();
      return fb.F.setDoc(fb.F.doc(fb.db, "progreso", iid, "dias", me.dia()), me.aDocumento(p, fb.F.increment), { merge: true })
        .catch(() => acc.devolver(p));
    };
    const visible = () => document.visibilityState === "visible";
    const tic = () => { const t = window.__tab || "codigo", ms = Date.now(), v = visible(); acc.tic(t, ms, v); };
    const toque = () => { acc.actividad(); };
    vaciarRef.current = () => { tic(); return mandar(); };
    window.__medir = (ej, bien, pc) => { try { acc.resultado(ej, bien, pc); acc.actividad(); } catch (e) {} };
    window.__medirLote = (ej, a, f) => { try { acc.lote(ej, a, f); acc.actividad(); } catch (e) {} };
    try { const k = "bandomaps_ingreso_" + iid; if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, "1"); acc.ingreso(); } } catch (e) { acc.ingreso(); }
    acc.actividad(); tic();
    const evs = ["pointerdown", "keydown", "wheel", "touchstart"];
    evs.forEach((e) => window.addEventListener(e, toque, { passive: true }));
    const cambio = () => { tic(); if (!visible()) mandar(); };
    document.addEventListener("visibilitychange", cambio);
    window.addEventListener("pagehide", cambio);
    const t1 = setInterval(tic, 15000), t2 = setInterval(() => { tic(); mandar(); }, me.CADA_MS);
    // Acordeón (acordeon-2, 8-dic-2026): su avance en la cuenta (progreso/{uid}.acordeon) y los minutos de los últimos días; lo usa features/acordeon/.
    window.__PROG = {
      leer: () => fb.F.getDoc(fb.F.doc(fb.db, "progreso", iid)).then((d) => (d.exists() ? d.data() : {})),
      guardar: (campos) => fb.F.setDoc(fb.F.doc(fb.db, "progreso", iid), campos, { merge: true }),
      dias: (desde) => mandar().then(() => fb.F.getDocs(fb.F.query(fb.F.collection(fb.db, "progreso", iid, "dias"), fb.F.where(fb.F.documentId(), ">=", desde)))).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    };
    // calibracion-nube-1 (14-dic-2026, reglas v18): lo que detectó el micrófono al calibrar queda en la cuenta (calibraciones/{uid} y su historia en /eventos), para estadística. Nunca audio.
    window.__CAL = { guardar: (afin, origen, antes) => {
      const c = m.cal; if (!c) return Promise.resolve();
      const b = c.cuerpoCalibracion(afin, origen, c.aparatoDe(navigator.userAgent), Date.now());
      if (antes && !c.cambio(b, c.cuerpoCalibracion(antes, origen, "", 0))) return Promise.resolve();
      const F = fb.F;
      return F.setDoc(F.doc(fb.db, "calibraciones", iid), b).then(() => F.addDoc(F.collection(fb.db, "calibraciones", iid, "eventos"), b)).catch(() => {});
    } };
    return () => { tic(); mandar(); clearInterval(t1); clearInterval(t2); evs.forEach((e) => window.removeEventListener(e, toque));
      document.removeEventListener("visibilitychange", cambio); window.removeEventListener("pagehide", cambio);
      delete window.__medir; delete window.__medirLote; delete window.__PROG; delete window.__CAL; vaciarRef.current = null; };
  }, [iid, m]);

  // chat-1 (22-dic-2026, reglas v20): el chat de un alumno con su profesor y los administradores. `window.__MSG` = { M (las cuentas), api (la base), alumno (si quien mira es alumno) }.
  useEffect(() => {
    const pide = recorre === "pendiente" && est.usuario ? est.usuario.uid : null, id = iid || pide;
    if (!id || !m || !m.msg || !est.ficha || (est.ficha.activo !== true && !pide)) return undefined;
    const f = ficha, yo = { id, rol: f.rol, nombre: f.nombre || "", docente: f.docente || "" };
    let vivo = true;
    const poner = () => { if (!vivo) return; window.__MSG = { M: m.msg.M, S: m.msg.S, api: m.msg.D.crearApi(m.fb, yo), alumno: f.rol === "alumno" ? { id, nombre: f.nombre || "", docente: f.docente || "" } : null };
      window.dispatchEvent(new Event("bm-msg")); };
    if (pide) m.fb.F.getDoc(m.fb.F.doc(m.fb.db, "chats", id)).then(poner).catch(() => {});   // quien espera: la charla se ofrece sólo si la base ya se la permite (reglas v23)
    else poner();
    return () => { vivo = false; delete window.__MSG; window.dispatchEvent(new Event("bm-msg")); };
  }, [iid, recorre, m, ficha && ficha.rol, ficha && ficha.nombre, ficha && ficha.docente, ficha && ficha.activo]);   // eslint-disable-line react-hooks/exhaustive-deps
  // ── Habilitaciones (etapa 3): el acceso a la base de quien mira (`window.__HAB`) y, si es alumno, sus herramientas vigentes (`window.__EXTRAS`).
  // niveles-1 (10-dic-2026, reglas v17): el alumno ve lo de su NIVEL (el paquete de `config/niveles`, una lectura al entrar) + lo suyo; `window.__NIVEL`
  // dice su nivel y qué series de la Práctica guiada se le ofrecen. El profesor escucha su LÍMITE (`window.__LIMITE`: null = sin límite).
  useEffect(() => {
    if (!iid || !m || !m.hab || !ficha) return;
    const { H, D, E, C, N } = m.hab, yo = { id: iid, rol: ficha.rol, activo: ficha.activo === true, nombre: ficha.nombre };
    window.__HAB = { api: D.crearApi(m.fb, yo), H, N };
    // Contenido editable (etapa 5): canciones (las publicadas y las propias) y digitaciones de la Práctica guiada.
    window.__CONT = { api: C.crearApi(m.fb, { ...yo, id: uid, soy: iid, nombre: est.ficha.nombre }) };   // las canciones que se cargan son de la cuenta
    if (m.cla) window.__CLA = { C: m.cla, api: m.cla.crearApi(m.fb, yo) };
    // Estadísticas (etapa 4): sólo para quien enseña o administra; lee lo que cada alumno ya guarda por día.
    if (ficha.rol === "admin" || ficha.rol === "docente") window.__EST = { E, leer: E.crearLector(m.fb) };
    let des = () => {}, vivo = true, cfg = null, propias = [], ajuste = { series: [], sacar: [] };   // simple-1: ajuste = lo que su profesor o el administrador le agregó o le quitó
    const avisar = () => window.dispatchEvent(new Event("bm-hab"));
    const nivel = ficha.nivel || "";
    const ponerAlumno = () => { window.__EXTRAS = N.extrasDe(nivel, propias, cfg, ajuste.sacar); window.__NIVEL = { id: nivel, series: N.seriesDe(nivel, cfg, ajuste.series, ajuste.sacar), ocultas: N.ocultasDe(nivel, cfg, ajuste.series, ajuste.sacar) }; avisar(); };
    window.__HAB.api.niveles().then((c) => { if (!vivo) return; cfg = c; window.__NIVELES_CFG = c; if (ficha.rol === "alumno") ponerAlumno(); else avisar(); }).catch(() => {});
    if (ficha.rol === "admin") { window.__EXTRAS = H.IDS; window.__LIMITE = null; avisar(); }
    else if (ficha.rol === "docente") des = window.__HAB.api.escuchar(iid, (d) => { window.__LIMITE = N.limiteDe(d); window.__EXTRAS = window.__LIMITE || H.IDS; avisar(); },
      () => { window.__LIMITE = null; window.__EXTRAS = H.IDS; avisar(); });
    else des = window.__HAB.api.escuchar(iid, (d) => { propias = H.vigente(d).extras; ajuste = N.ajusteDe(d); ponerAlumno(); }, () => { propias = []; ajuste = { series: [], sacar: [] }; ponerAlumno(); });
    return () => { vivo = false; des(); delete window.__HAB; delete window.__EXTRAS; delete window.__EST; delete window.__CONT; delete window.__CLA; delete window.__NIVEL; delete window.__LIMITE; delete window.__NIVELES_CFG; };
  }, [iid, m, ficha && ficha.rol, ficha && ficha.activo, ficha && ficha.nivel]);

  // sonidos-1: el segundo bandoneón, para quien lo tiene en su cuenta.
  const conSonido = !!(uid && m && m.fb && est.ficha && est.ficha.activo === true);
  useEffect(() => (conSonido ? conectar(desdeFirestore(m.fb)) : undefined), [conSonido, uid, m]);

  // ── «Traer lo de este teléfono»: una vez, lo que la app vieja guardaba en el navegador.
  const [traer, setTraer] = useState(null);   // null | { datos } | "listo"
  useEffect(() => {
    if (!uid || !m || !est.ficha) return;
    const datos = m.me.loDelTelefono((k) => localStorage.getItem(k), m.pu.usuarioDe(est.ficha));
    if (!datos) return;
    try { if (localStorage.getItem("bandomaps_traido_" + uid)) return; } catch (e) {}
    m.fb.F.getDoc(m.fb.F.doc(m.fb.db, "progreso", uid)).then((d) => { if (!(d.exists() && d.data().traido)) setTraer({ datos }); }).catch(() => {});
  }, [uid, m]);
  const noTraer = () => { try { localStorage.setItem("bandomaps_traido_" + uid, "no"); } catch (e) {} setTraer(null); };
  const siTraer = () => conEspera(async () => {
    await m.fb.F.setDoc(m.fb.F.doc(m.fb.db, "progreso", uid), { ...traer.datos, traido: Date.now() }, { merge: true });
    try { localStorage.setItem("bandomaps_traido_" + uid, "1"); } catch (e) {}
    setTraer("listo"); setTimeout(() => setTraer(null), 5000);
  });
  const per = m && est.ficha ? m.pu.permisos(est.ficha) : null;

  // Si es alumno, y el nombre con que se guardaba lo suyo en el aparato antes de la base (medir.js lo trae).
  if (fase === "app" && per) {
    window.__ALUMNO = per.alumno;
    window.__USUARIO = m.pu.nombreDe(ficha);
    window.__ROL = per.rol;
    window.__INTEGRANTE = varios && iid ? { id: iid, nombre: ficha.nombre, lugar: iid.split("~")[1] || "", cambiar: () => setQuien("") } : null;
  }

  if (recorre) { window.__ALUMNO = true; window.__USUARIO = recorre === "pendiente" ? m.pu.nombreDe(est.ficha) : ""; window.__ROL = "alumno"; }
  window.__VISITA = recorre ? { recorre, nivel: nivelVisita, elegir: elegirNivel, niveles: m.hab ? m.hab.N.NIVELES : [] } : null;

  const conEspera = async (f) => {
    if (ocupado) return; setOcupado(true); setMsg({ t: "", ok: false });
    try { await f(); } catch (e) { setMsg({ t: m.pu.causa(e), ok: false }); } finally { setOcupado(false); }
  };
  const entrar = (e) => { e.preventDefault(); conEspera(async () => {
    const ml = mail.trim().toLowerCase();
    if (!ml || !clave) { setMsg({ t: "Escribí tu mail y tu contraseña.", ok: false }); return; }
    await m.fb.A.signInWithEmailAndPassword(m.fb.auth, ml, clave); setClave("");
  }); };
  const olvide = () => conEspera(async () => {
    const ml = mail.trim().toLowerCase();
    if (!ml) { setMsg({ t: "Escribí tu mail arriba y volvé a tocar «Olvidé la contraseña».", ok: false }); return; }
    await m.fb.A.sendPasswordResetEmail(m.fb.auth, ml);
    setMsg({ t: "Listo: te mandamos un mail para elegir otra contraseña. Si no lo ves, buscalo en Spam.", ok: true });
  });
  const salir = async () => {
    try { if (vaciarRef.current) await vaciarRef.current(); } catch (e) {}
    delete window.__ALUMNO; delete window.__USUARIO; delete window.__ROL; delete window.__INTEGRANTE; m && m.fb.A.signOut(m.fb.auth);
  };

  if (fase === "cargando") return <Caja><Espera key="carga" boton={btn(true)} /></Caja>;
  if (fase === "sin-firebase") return <Caja><Espera key="fallo" fallo boton={btn(true)} /></Caja>;

  if (fase === "entrar" && !formulario) return <Presentacion probar={() => { const v = { nivel: "inicial" }; anotar(CLAVES.visita, v); setVisita(v); }} entrar={() => setFormulario(true)} />;

  if (fase === "entrar") return (
    <Caja>
      <form onSubmit={entrar}>
        <label style={{ fontSize: 12, color: G.mu }} htmlFor="pMail">Mail</label>
        <input id="pMail" style={inp} type="email" value={mail} onChange={(e) => setMail(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="email" />
        <label style={{ fontSize: 12, color: G.mu }} htmlFor="pClave">Contraseña</label>
        <input id="pClave" style={inp} type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" />
        <button id="pEntrar" type="submit" style={{ ...btn(true), width: "100%" }} disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar"}</button>
        <button type="button" onClick={olvide} style={{ background: "none", border: "none", color: G.mu, fontSize: 13, textDecoration: "underline", cursor: "pointer", padding: "12px 0 0", fontFamily: ui }}>Olvidé la contraseña</button>
        {msg.t && <Nota color={msg.ok ? G.ok : G.mal}>{msg.t}</Nota>}
        <Nota>¿Todavía no tenés cuenta? <button type="button" data-volver-presentacion onClick={() => { setMsg({ t: "", ok: false }); setFormulario(false); }} style={{ background: "none", border: 0, padding: 0, color: G.tx, font: "inherit", textDecoration: "underline", cursor: "pointer" }}>Probá el sitio</button> o <Enlace href={PEDIR}>pedí ser alumno</Enlace>. Si te invitó tu profesor, <Enlace href="/registro.html">registrate con ese mail</Enlace>.</Nota>
        <div style={{ marginTop: 18 }}><Idioma /></div>
      </form>
    </Caja>
  );

  if (fase === "verificar" || fase === "sin-ficha") return (
    <Caja>
      <Nota color={G.tx}>{fase === "verificar" ? "Te falta confirmar tu mail." : "Tu cuenta todavía no terminó el registro."}</Nota>
      <Nota>Seguí en la página de registro: ahí se confirma el mail y se termina de crear tu cuenta.</Nota>
      <p style={{ margin: "16px 0 0", display: "flex", gap: 8 }}>
        <a href="/registro.html" style={{ ...btn(true), textDecoration: "none", flex: 1, textAlign: "center" }}>Ir al registro</a>
        <button type="button" style={btn(false)} onClick={salir}>Salir</button>
      </p>
    </Caja>
  );

  if (recorre) return (
    <>
      <Fragment key={recorre}>{children}</Fragment>
      <CuentaVisita recorre={recorre} entrar={() => { anotar(CLAVES.visita, null); setVisita(null); setFormulario(true); }}
        salir={() => { anotar(CLAVES.visita, null); setVisita(null); setFormulario(false); if (est.usuario) salir(); }} />
    </>
  );

  if (fase === "suspendido") return (
    <Caja>
      <Nota color={G.mal}>Tu cuenta está suspendida.</Nota>
      <Nota>Si creés que es un error, hablalo con tu profesor o con la administración.</Nota>
      <p style={{ margin: "16px 0 0" }}><button type="button" style={btn(false)} onClick={salir}>Salir</button></p>
    </Caja>
  );

  return (
    <>
      {iid ? <Fragment key={iid}>{children}</Fragment> : <Suspense fallback={<Caja><Espera boton={btn(true)} /></Caja>}><QuienToca grupo={grupo} elegir={setQuien} administrar={() => setAdministra(true)} /></Suspense>}
      {administra && m.hab && <Suspense fallback={null}><Integrantes I={m.ing} N={m.hab.N} api={m.ing.crearApi(m.fb)} cuenta={est.ficha} fichas={fichas || []} cerrar={() => setAdministra(false)} /></Suspense>}
      {traer && iid === uid && (
        <div id="pTraer" style={{ position: "fixed", left: 10, right: 10, top: "calc(64px + env(safe-area-inset-top,0px))", zIndex: 1100, maxWidth: 420, margin: "0 auto", background: "#131315", border: `1px solid ${G.line}`, borderRadius: 12, padding: 14, color: G.tx, fontFamily: ui, fontSize: 14, boxShadow: "0 8px 24px rgba(0,0,0,.6)" }}>
          {traer === "listo"
            ? <><b>Listo.</b> Lo que tenías en este teléfono ya quedó guardado en tu cuenta. <button type="button" onClick={() => setTraer(null)} style={{ ...btn(false), padding: "5px 10px", fontSize: 12, marginLeft: 6 }}>Cerrar</button></>
            : <><b>Este teléfono tiene cosas tuyas</b> de antes de la cuenta (tareas marcadas o acordes guardados). ¿Las traemos a tu cuenta, así no se pierden al cambiar de teléfono?
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button id="pTraerSi" type="button" onClick={siTraer} disabled={ocupado} style={btn(true)}>Traer lo de este teléfono</button>
                <button type="button" onClick={noTraer} style={btn(false)}>Ahora no</button>
              </div>{msg.t && <Nota color={G.mal}>{msg.t}</Nota>}</>}
        </div>
      )}
      {/* Puerta-10 (22-dic-2026, interfaz-1): la cuenta es UN botón redondo arriba a la derecha para todos (antes el equipo tenía dos botones flotando sobre el contenido):
          el idioma, las cuentas (quien las maneja) y Salir. Las pantallas de práctica lo tapan: ahí no molesta. */}
      <div data-cuenta-alumno style={{ position: "fixed", right: 12, top: "calc(8px + env(safe-area-inset-top,0px))", zIndex: 60, fontFamily: ui }}>
        <button type="button" data-no-traducir aria-expanded={cuenta} aria-label={"Tu cuenta: " + (ficha.nombre || est.ficha.mail)} onClick={() => setCuenta((c) => !c)}
          style={{ width: 36, height: 36, borderRadius: "50%", border: `1px solid ${G.line}`, background: cuenta ? "#ececec" : "#1b1b1e", color: cuenta ? "#0b0b0c" : "#ececec", fontFamily: ui, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
          {String(ficha.nombre || est.ficha.mail || "?").trim().charAt(0).toUpperCase()}</button>
        {cuenta && (
          <div role="dialog" aria-label="Tu cuenta" style={{ position: "absolute", right: 0, top: 44, width: 262, background: "#131315", border: `1px solid ${G.line}`, borderRadius: 16, padding: 16, boxShadow: "0 12px 32px rgba(0,0,0,.6)", fontSize: 13, color: "#ececec", display: "grid", gap: 12 }}>
            <div><b data-no-traducir style={{ display: "block", fontSize: 15 }}>{ficha.nombre || est.ficha.mail}</b><span style={{ color: G.mu }}>{{ admin: "Administrador", docente: "Profesor" }[per.rol] || "Alumno"}</span></div>
            <Idioma />
            <ElegirSonido />
            {per.alumno && <p style={{ margin: 0, color: G.mu, fontSize: 12.5, lineHeight: 1.45 }}>Se guarda cuánto practicás y tus aciertos, para que tu profesor acompañe tu avance.</p>}
            {conGrupo && Array.isArray(fichas) && <button type="button" data-abre-integrantes onClick={() => { setCuenta(false); setAdministra(true); }} style={{ ...btn(false), padding: "10px 12px", fontSize: 13.5 }}>Administrar integrantes</button>}
            {varios && iid && <button type="button" onClick={() => { setCuenta(false); setQuien(""); }} style={{ ...btn(false), padding: "10px 12px", fontSize: 13.5 }}>Toca otra persona</button>}
            {per.usuarios && <a href="/usuarios.html" style={{ ...btn(false), padding: "10px 12px", fontSize: 13.5, textDecoration: "none", textAlign: "center" }}>Cuentas e invitaciones</a>}
            <button type="button" onClick={salir} style={{ ...btn(false), padding: "10px 12px", fontSize: 13.5 }}>Salir</button>
          </div>
        )}
      </div>
    </>
  );
}
