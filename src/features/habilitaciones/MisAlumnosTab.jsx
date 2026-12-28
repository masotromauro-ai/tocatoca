// MisAlumnosTab-5 (26-dic-2026): arriba, quién pide entrar (Pedidos.jsx); el profesor invita a los suyos · MisAlumnosTab-4 (22-dic-2026, interfaz-1, Mauro: «una visualización clara de cada uno de los alumnos que tiene a cargo, y el administrador lo mismo con los alumnos y los
// profesores, pudiendo diferenciarlo»): la entrada del equipo. Una tarjeta por persona con lo que hay que saber de un vistazo (cuándo practicó, cuánto, qué mirar, si escribió, si hay
// un pedido) y UNA página por persona con todo lo suyo (PersonaAlumno.jsx). El administrador tiene además «Profesores» (ProfesoresTab.jsx); sus alumnos van agrupados por profesor.
// El profesor ve sólo a SUS alumnos (`usuarios/{uid}.docente`). «Clases y tareas», la conversación y el avance llegan de App.jsx: un feature no importa de otro.
import { useState } from "react";
import { useGente, niveles } from "../../shared/useHabilitaciones.js";
import { useAvanceDe } from "../../shared/useAvance.js";
import { propuestas } from "../../shared/propuestas.js";
import { COLOR_ROL, TONO } from "../../shared/ui/tema.js";
import { Instalar } from "../../shared/ui/Instalar.jsx";
import { PersonaAlumno } from "./PersonaAlumno.jsx";
import { Pedidos } from "./Pedidos.jsx";
import { ProfesoresTab } from "./ProfesoresTab.jsx";
import { F, tarjeta, boton, nombreDe, Titulo, Chip, Aviso, Cara, Segmentos, ConQuien } from "./habUi.jsx";

/** Lo primero que hay que mirar de un alumno, en una línea (o null): sale de shared/propuestas.js. */
const loPrimero = (fila, extras, hoy) => (fila ? propuestas({ r: fila.r, docs: fila.docs, hoy, extras }).find((p) => p.importante) || null : null);

function TarjetaAlumno({ a, fila, mira, chat, pedido, nivel, abrir }) {
  const E = window.__EST && window.__EST.E;
  return (
    <button className="fila-alumno" data-alumno={a.id} onClick={abrir} style={{ ...tarjeta, textAlign: "left", cursor: "pointer", display: "flex", gap: 12, alignItems: "center", width: "100%" }}>
      <Cara nombre={nombreDe(a)} rol="alumno" />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "flex", gap: 8, alignItems: "baseline" }}><b data-nombre style={{ fontSize: 15.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nombreDe(a)}</b>{nivel && <span style={{ fontSize: 12, color: TONO.tenue }}>{nivel}</span>}</span>
        {a.con && a.con.length > 0 && <span style={{ display: "block", fontSize: 12.5, color: TONO.tenue, marginTop: 2 }}><ConQuien p={a} /></span>}
        <span data-ultima style={{ display: "block", fontSize: 13, color: TONO.suave, marginTop: 2 }}>{fila && fila.r.ult && E ? <><span>{E.hace(fila.r.sinEntrar)}</span> · <span>{Math.round(fila.r.min7)} min esta semana</span></> : ""}</span>
        {mira && <span data-mira style={{ display: "block", fontSize: 13, color: TONO.aviso, marginTop: 2, lineHeight: 1.4 }}>{mira.texto}</span>}
        {(pedido || (chat && chat.sin)) && <span style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 7 }}>{chat && chat.sin && <Chip color={TONO.acento}>Te escribió</Chip>}{pedido && <Chip color={TONO.aviso}>Por aprobar</Chip>}</span>}
      </span>
      <span aria-hidden style={{ color: TONO.tenue }}>›</span>
    </button>
  );
}

export function MisAlumnosTab({ organizador, verComo, verComoNivel, verComoProfesor, hilo, avance, chats, inicial = "", previa = false }) {
  const N = niveles();
  const [sec, setSec] = useState(inicial || "alumnos"), [soloMios, setSoloMios] = useState(false), [busca, setBusca] = useState(""), [abierto, setAbierto] = useState(null);
  const g = useGente();
  const hab = window.__HAB, H = hab && hab.H, yo = hab && hab.api.yo, admin = !!yo && yo.rol === "admin";
  const av = useAvanceDe(g, admin ? "todos" : "mios");
  const activos = !H ? [] : g.personas.filter((p) => p.rol === "alumno" && p.activo === true).sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), "es"));
  const mios = activos.filter((p) => yo && p.docente === yo.id);
  const conMios = admin && mios.length > 0 && mios.length < activos.length && !previa;   // el administrador que también da clase
  const alumnos = admin && !(conMios && soloMios) ? activos : mios;
  const filaDe = (id) => av.filas.find((f) => f.alumno.id === id), chatDe = (id) => (chats || []).find((c) => c.alumno === id);
  const profes = H ? H.posiblesProfesores(g.personas) : [];
  const sel = activos.find((a) => a.id === abierto);
  const listo = !g.cargando && !g.error;
  const tituloAdmin = admin && !previa;

  if (listo && sel) return (
    <PersonaAlumno key={sel.id} alumno={sel} doc={g.hab[sel.id]} fila={filaDe(sel.id)} cargandoFila={av.cargando} hoy={av.hoy} profes={profes} esAdmin={tituloAdmin} chat={chatDe(sel.id)}
      hilo={hilo} avance={avance} volver={() => setAbierto(null)} verComo={verComo} recargar={g.recargar} previa={previa} />
  );
  const q = busca.trim().toLowerCase();
  const visibles = alumnos.filter((a) => !q || nombreDe(a).toLowerCase().includes(q));
  const datos = visibles.map((a) => { const fila = filaDe(a.id); return { a, fila, mira: loPrimero(fila, H ? H.vigente(g.hab[a.id]).extras : [], av.hoy), chat: chatDe(a.id), pedido: !!(H && H.pendiente(g.hab[a.id])) }; });
  const practicaron = av.filas.filter((f) => alumnos.some((a) => a.id === f.alumno.id) && f.r.min7 > 0).length;
  const grupos = tituloAdmin && !soloMios ? [...profes.map((p) => ({ id: p.id, p })), { id: "", p: null }].map((x) => ({ ...x, filas: datos.filter((d) => (profes.some((p) => p.id === d.a.docente) ? d.a.docente : "") === x.id) })).filter((x) => x.filas.length) : [{ id: "todos", p: undefined, filas: datos }];
  return (
    <div style={{ fontFamily: F }}>
      <Titulo sub={previa ? "Vista previa de lo que ve un profesor (acá aparecen todos los alumnos). Nada se guarda." : ""}>{tituloAdmin ? "Personas" : "Mis alumnos"}</Titulo>
      <Segmentos valor={sec} elegir={(id) => { setSec(id); setAbierto(null); }} opciones={[["alumnos", "Alumnos"], ...(tituloAdmin ? [["profesores", "Profesores"]] : []), ["clases", "Clases y tareas"]]} />

      {g.cargando ? <Aviso>Cargando…</Aviso>
        : g.error ? <Aviso mal>{g.error}</Aviso>
        : sec === "clases" ? organizador(admin ? activos : mios)
        : sec === "profesores" ? <ProfesoresTab g={g} filas={av.filas} chats={chats} hilo={hilo} verComoProfesor={verComoProfesor} abrirAlumno={(id) => { setSec("alumnos"); setAbierto(id); }} />
        : (<>
          {tituloAdmin && <Pedidos personas={g.personas} profes={profes} chats={chats} hilo={hilo} recargar={g.recargar} />}
          {!alumnos.length ? <Aviso>{admin ? "Todavía no hay alumnos activos." : "Todavía no tenés alumnos."}</Aviso> : <>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", margin: "0 0 12px" }}>
            <p data-resumen-alumnos style={{ margin: 0, fontSize: 13.5, color: TONO.suave, flex: "1 1 180px" }}>{av.cargando ? "Cargando…" : av.error ? av.error : `Practicaron esta semana: ${practicaron} de ${alumnos.length}`}</p>
            {conMios && <button className="mios-todos" aria-pressed={soloMios} onClick={() => setSoloMios((x) => !x)} style={{ ...boton(), ...(soloMios ? { borderColor: "#ececec", color: "#ececec" } : {}) }}>Sólo los míos</button>}
            {activos.length > 8 && <input aria-label="Buscar un alumno" placeholder="Buscar" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ padding: "9px 12px", borderRadius: 10, border: `1px solid ${TONO.linea}`, background: "#0e0e10", color: TONO.texto, fontSize: 14, fontFamily: F, width: 150 }} />}
          </div>
          {grupos.map((gr) => (
            <section key={gr.id || "sin"} data-grupo-profesor={gr.id} style={{ marginBottom: 20 }}>
              {gr.p !== undefined && <h3 style={{ margin: "0 0 8px", fontSize: 13.5, fontWeight: 650, color: gr.p ? COLOR_ROL.docente : TONO.aviso }}>{gr.p ? <><span>Con</span> <span data-nombre>{nombreDe(gr.p)}</span></> : <span>Sin profesor</span>}</h3>}
              <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 8 }}>
                {gr.filas.map((d) => <TarjetaAlumno key={d.a.id} {...d} nivel={N && N.nivelValido(d.a.nivel) ? N.etiquetaNivel(d.a.nivel) : ""} abrir={() => setAbierto(d.a.id)} />)}
              </div>
            </section>
          ))}
          {!visibles.length && <Aviso>Ningún alumno con ese nombre.</Aviso>}
          {av.fallaron.length > 0 && <Aviso mal>No se pudo leer el avance de {av.fallaron.length} {av.fallaron.length === 1 ? "alumno" : "alumnos"}.</Aviso>}
          </>}
          {!previa && <p style={{ margin: "18px 0 0" }}><a data-invitar href="/usuarios.html" style={{ ...boton(), display: "inline-block", textDecoration: "none" }}>＋ Invitar a un alumno</a></p>}
          {!tituloAdmin && <details data-instalar-app style={{ ...tarjeta, marginTop: 14 }}><summary style={{ cursor: "pointer", fontSize: 15, fontWeight: 650, minHeight: 28 }}>Instalar la app en el teléfono o la tablet</summary><Instalar profesor /></details>}
          {N && verComoNivel && !previa && !admin && (
            <div data-ver-niveles style={{ display: "flex", gap: 6, marginTop: 24, flexWrap: "wrap", alignItems: "center", fontSize: 13, color: TONO.suave }}>
              <span>Ver el sitio como un alumno:</span>
              {N.NIVELES.map((n) => <button key={n.id} className="ver-como-nivel" data-ver-nivel={n.id} onClick={() => verComoNivel(n.id)} style={boton()}>{n.etiqueta}</button>)}
            </div>
          )}
        </>)}
    </div>
  );
}
