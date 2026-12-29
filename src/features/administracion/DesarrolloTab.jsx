// DesarrolloTab-4 (29-dic-2026, Mauro: «Mariano no encuentra más la parte… donde descarga las partes»: bajar una parte va ARRIBA; con todas las preguntas adelante, no se veía) · DesarrolloTab-3 (26-dic-2026: si lo último que se subió se publicó o lo paró el freno) · DesarrolloTab-2 (26-dic-2026: un enlace de un mensaje contesta con un toque) · DesarrolloTab-1 (25-dic-2026, Mauro: «las funciones de preguntas y la parte del desarrollo bajando las partes del repositorio… podría tenerlo directamente desde la página de
// administrador»): lo que antes obligaba a entrar al panel de invitados. Arriba, bajar una parte para trabajarla con un chat de Claude; abajo, las preguntas por contestar (si se llega a contestar una desde un mensaje, van primero).
// Las preguntas: public/cuenta/preguntas.js (las trae y las contesta `window.__MSG.api`). El .zip: public/desarrollo/paquete.js, que se baja recién al abrir esta pantalla.
import { useEffect, useRef, useState } from "react";
import { UI_FONT, TONO, inpS } from "../../shared/ui/tema.js";

const carta = { background: TONO.carta, border: `1px solid ${TONO.linea}`, borderRadius: 14, padding: 14, marginBottom: 10 };
const texto = { fontSize: 14.5, color: TONO.suave, lineHeight: 1.55, margin: "0 0 12px", whiteSpace: "pre-line" }, h3 = { fontSize: 17, fontWeight: 700, margin: "28px 0 6px", color: TONO.texto };
const boton = (lleno, extra = {}) => ({ fontFamily: UI_FONT, fontSize: 14, fontWeight: 650, minHeight: 44, padding: "9px 15px", borderRadius: 11, cursor: "pointer", textDecoration: "none", display: "inline-flex", alignItems: "center",
  background: lleno ? TONO.texto : "transparent", color: lleno ? "#101012" : TONO.texto, border: `1px solid ${lleno ? TONO.texto : TONO.linea}`, ...extra });

const cargarPreguntas = () => import(/* @vite-ignore */ new URL("/cuenta/preguntas.js", location.href).href);

export function DesarrolloTab({ onPedido }) {
  const [contesta] = useState(() => /[?&]responder=/.test(location.search));
  return (
    <div data-desarrollo style={{ fontFamily: UI_FONT, color: TONO.texto }}>
      <h2 style={{ fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", margin: "4px 0 4px" }}>Desarrollo</h2>
      {contesta ? <><Preguntas /><Partes /></> : <><Partes /><Preguntas /></>}
      <h3 style={h3}>¿Otra cosa?</h3>
      <p style={texto}>Si algo no anda o querés un cambio, contalo y lo resuelve el chat de programación.</p>
      <button data-dejar-pedido onClick={onPedido} style={boton(false)}>Dejar un pedido</button>
    </div>
  );
}

function Preguntas() {
  const api = window.__MSG ? window.__MSG.api : null;
  const [lista, setLista] = useState(null), [mal, setMal] = useState(!api), [abierta, setAbierta] = useState(""), [toque, setToque] = useState(null);   // toque: lo contestado desde un mensaje {clave, i, estado}
  const enlace = useRef(location.search);
  const traer = () => { if (!api) return; setMal(false); api.preguntas().then((l) => { setLista(l); return contestar(l); }).catch(() => setMal(true)); };
  // El enlace de un mensaje: registra esa opción, una sola vez (recargar no la repite), y deja la pregunta abierta para agregar algo o cambiarla
  const contestar = async (l) => {
    const busqueda = enlace.current; if (!/[?&]responder=/.test(busqueda)) return;
    enlace.current = "";
    const { leerEnlace, resolver, textoDeRespuesta } = await cargarPreguntas(), e = leerEnlace(busqueda), r = resolver(l, e);
    const limpiar = () => { const u = new URL(location.href); u.searchParams.delete("responder"); history.replaceState(null, "", u.pathname + u.search + u.hash); };
    if (!r) { limpiar(); setToque({ estado: "cambio" }); setAbierta(e && l.some((p) => p.clave === e.clave) ? e.clave : ""); return; }
    const t = r.p.opciones[r.i].t, hecho = { clave: r.p.clave, i: r.i, titulo: r.p.titulo, opcion: t };
    setToque({ ...hecho, estado: "va" });
    try {
      if (!r.ya) await api.soporte.enviar("consulta", textoDeRespuesta(r.p.clave, t, ""));
      limpiar(); setToque({ ...hecho, estado: "ok" }); setAbierta(r.p.clave);
      if (!r.ya) setLista((x) => x.map((q) => (q.clave === r.p.clave ? { ...q, respuesta: { clave: q.clave, opcion: t, texto: "", deNombre: api.yo.nombre || "" } } : q)));
    } catch (x) { enlace.current = busqueda; setToque({ ...hecho, estado: "mal" }); }
  };
  useEffect(traer, [api]);
  const faltan = (lista || []).filter((p) => !p.respuesta), hechas = (lista || []).filter((p) => p.respuesta);
  const lista1 = (l) => l.map((p) => <Pregunta key={p.clave + (toque && toque.clave === p.clave ? toque.estado : "")} p={p} elegida={toque && toque.clave === p.clave ? toque.i : null} abierta={abierta === p.clave} abrir={() => setAbierta(abierta === p.clave ? "" : p.clave)}
    onLista={(r) => { setLista((x) => x.map((q) => (q.clave === p.clave ? { ...q, respuesta: r } : q))); setAbierta(""); }} api={api} />);
  return (
    <section data-preguntas>
      <h3 style={{ ...h3, marginTop: 18 }}>Preguntas</h3>
      {toque && <div data-toque={toque.estado} role={toque.estado === "mal" ? "alert" : "status"} style={{ ...carta, borderColor: toque.estado === "ok" ? TONO.acento : TONO.linea }}>
        {toque.titulo && <b data-no-traducir style={{ display: "block", fontSize: 15, lineHeight: 1.35, marginBottom: 6 }}>{toque.titulo}</b>}
        {toque.estado === "va" ? <p style={{ ...texto, margin: 0 }}>Registrando tu respuesta…</p>
          : toque.estado === "ok" ? <><p style={{ ...texto, margin: "0 0 4px", color: TONO.acento, fontWeight: 650 }}>✓ <span>Tu respuesta quedó registrada:</span> <span data-no-traducir>{toque.opcion}</span></p><p style={{ ...texto, margin: 0 }}>Si querés agregar algo o cambiarla, está abierta acá abajo.</p></>
            : toque.estado === "mal" ? <p style={{ ...texto, margin: 0, color: TONO.mal }}>No se pudo registrar. Revisá la conexión. <button onClick={traer} style={boton(false)}>Reintentar</button></p>
              : <p style={{ ...texto, margin: 0 }}>Esa pregunta cambió o ya se cerró, así que no se registró nada.</p>}
      </div>}
      {mal ? <p role="alert" style={{ ...texto, color: TONO.mal }}>No se pudieron traer las preguntas. Revisá la conexión. <button onClick={traer} style={boton(false)}>Reintentar</button></p>
        : !lista ? <p style={texto}>Cargando…</p>
          : <p style={texto}>{faltan.length ? "Con tu respuesta seguimos. Podés elegir una opción o escribir." : "No hay preguntas esperando respuesta."}</p>}
      {lista1(faltan)}
      {hechas.length > 0 && <details data-contestadas open={!!(toque && toque.estado === "ok") || undefined}><summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 600, color: TONO.suave, padding: "10px 0" }}>Contestadas</summary>{lista1(hechas)}</details>}
    </section>
  );
}

function Pregunta({ p, elegida, abierta, abrir, onLista, api }) {
  const [op, setOp] = useState(elegida), [nota, setNota] = useState(""), [estado, setEstado] = useState("");
  const r = p.respuesta;
  const mandar = async () => {
    setEstado("va");
    try {
      const { textoDeRespuesta } = await cargarPreguntas();
      const opcion = op === null ? "" : p.opciones[op].t;
      await api.soporte.enviar("consulta", textoDeRespuesta(p.clave, opcion, nota)); setEstado(""); setOp(null); setNota("");
      onLista({ clave: p.clave, opcion, texto: nota.trim(), deNombre: api.yo.nombre || "" });
    } catch (e) { setEstado("mal"); }
  };
  return (
    <article data-pregunta={p.clave} style={carta}>
      <button aria-expanded={abierta} onClick={abrir} style={{ display: "flex", gap: 10, width: "100%", minHeight: 40, alignItems: "center", textAlign: "left", background: "none", border: 0, padding: 0, color: TONO.texto, cursor: "pointer", fontFamily: UI_FONT }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <b data-no-traducir style={{ display: "block", fontSize: 15.5, lineHeight: 1.35 }}>{p.titulo}</b>
          {r && <span data-respuesta style={{ display: "block", fontSize: 13.5, color: TONO.acento, marginTop: 4 }}>✓ <span data-nombre>{[r.deNombre, r.opcion || r.texto].filter(Boolean).join(": ")}</span></span>}
        </span>
        <span aria-hidden style={{ color: TONO.tenue }}>{abierta ? "▾" : "▸"}</span>
      </button>
      {abierta && <div style={{ marginTop: 10 }}>
        <p data-no-traducir style={texto}>{p.texto}</p>
        {p.mas && <details style={{ marginBottom: 12 }}><summary style={{ cursor: "pointer", fontSize: 14, color: TONO.acento, padding: "4px 0" }}>Más detalle</summary><p data-no-traducir style={{ ...texto, marginTop: 8 }}>{p.mas}</p></details>}
        <div role="radiogroup" aria-label="Opciones" style={{ display: "grid", gap: 8, marginBottom: 12 }}>
          {(p.opciones || []).map((o, i) => (
            <button key={o.t} role="radio" aria-checked={op === i} data-opcion={i} onClick={() => setOp(op === i ? null : i)}
              style={{ textAlign: "left", fontFamily: UI_FONT, background: op === i ? "#10262a" : "transparent", border: `1px solid ${op === i ? TONO.acento : TONO.linea}`, borderRadius: 11, padding: "11px 13px", color: TONO.texto, cursor: "pointer" }}>
              <span data-no-traducir style={{ fontSize: 14.5, fontWeight: 600 }}>{o.t}</span>{o.r && <span style={{ fontSize: 12.5, color: TONO.acento }}> · <span>recomendada</span></span>}
              {op === i && o.efecto && <span data-no-traducir style={{ display: "block", fontSize: 13, color: TONO.suave, lineHeight: 1.45, marginTop: 4 }}>{o.efecto}</span>}
            </button>
          ))}
        </div>
        <textarea aria-label="Tu respuesta" rows={3} maxLength={1600} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Si querés, contá más" style={{ ...inpS, width: "100%", fontSize: 16, marginBottom: 10 }} />
        {estado === "mal" && <p role="alert" style={{ ...texto, color: TONO.mal }}>No se pudo mandar. Revisá la conexión y probá de nuevo.</p>}
        <button data-responder disabled={estado === "va" || (op === null && !nota.trim())} onClick={mandar} style={boton(true, { opacity: estado === "va" || (op === null && !nota.trim()) ? .45 : 1 })}>{estado === "va" ? "Mandando…" : "Responder"}</button>
      </div>}
    </article>
  );
}

function Partes() {
  const [P, setP] = useState(null), [partes, setPartes] = useState(null), [id, setId] = useState(""), [estado, setEstado] = useState(""), [subida, setSubida] = useState("");
  const traer = async () => {
    setEstado("");
    try { const m = await import(/* @vite-ignore */ new URL("/desarrollo/paquete.js", location.href).href); setP(m); setPartes(await m.leerPartes()); m.ultimaSubida().then(setSubida).catch(() => {}); } catch (e) { setEstado("mal"); }
  };
  useEffect(() => { traer(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const parte = (partes || []).find((x) => x.id === id);
  const bajar = async () => {
    setEstado("va");
    try {
      const d = new Date(), hoy = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, "0")).join("-");
      const z = await P.bajar(parte, hoy), a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([z.datos], { type: "application/zip" })); a.download = z.nombre; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); setEstado("ok");
    } catch (e) { setEstado("mal"); }
  };
  const paso = (n, t, hijo) => <li style={{ display: "flex", gap: 12, marginBottom: 16 }}><b aria-hidden style={{ width: 26, height: 26, flexShrink: 0, borderRadius: "50%", background: TONO.acento + "22", color: TONO.acento, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13.5 }}>{n}</b>
    <div style={{ flex: 1, minWidth: 0 }}><p style={{ ...texto, color: TONO.texto, marginBottom: hijo ? 9 : 0 }}>{t}</p>{hijo}</div></li>;
  return (
    <section data-partes>
      <h3 style={h3}>Bajar una parte y cambiarla con tu chat</h3>
      <a data-manual href="/manual-desarrollo.html" target="_blank" rel="noopener noreferrer" style={boton(false, { borderColor: TONO.acento, color: TONO.acento, marginTop: 6 })}>📖 Cómo se hace, paso a paso y con fotos</a>
      <ol style={{ listStyle: "none", padding: 0, margin: "12px 0 0" }}>
        {paso(1, "Elegí la parte y bajala. Bajala de nuevo antes de cada cambio.", <>
          {partes && <select aria-label="Parte" value={id} onChange={(e) => { setId(e.target.value); setEstado(""); }} style={{ ...inpS, width: "100%", fontSize: 16, minHeight: 44 }}>
            <option value="">Elegí una parte</option>{partes.map((x) => <option key={x.id} value={x.id} data-no-traducir>{x.titulo}</option>)}</select>}
          {!partes && !estado && <p style={{ ...texto, margin: 0 }}>Cargando…</p>}
          {parte && <p data-no-traducir style={{ ...texto, margin: "8px 0 0", fontSize: 13.5 }}>{parte.que}</p>}
          {parte && <button data-bajar disabled={estado === "va"} onClick={bajar} style={boton(true, { marginTop: 10 })}>{estado === "va" ? "Preparando…" : "⬇ Bajar esta parte"}</button>}
          {estado === "ok" && <p role="status" style={{ ...texto, color: TONO.acento, margin: "8px 0 0" }}>Bajada ✓</p>}
          {estado === "mal" && <p role="alert" style={{ ...texto, color: TONO.mal, margin: "8px 0 0" }}>No se pudo bajar. Revisá la conexión. <button onClick={partes ? bajar : traer} style={boton(false)}>Reintentar</button></p>}
        </>)}
        {paso(2, "Abrí un chat nuevo de Claude, dale ese archivo y contale qué querés cambiar.", <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer" style={boton(false)}>Abrir Claude</a>)}
        {paso(3, "Subí juntos sólo los archivos que te devolvió: arrastrá la carpeta «src» con ellos adentro.", P && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a data-subir href={P.SUBIR} target="_blank" rel="noopener noreferrer" style={boton(false)}>Subir los archivos</a><a href={P.GUIA} target="_blank" rel="noopener noreferrer" style={boton(false, { border: 0, color: TONO.acento })}>Ver la guía</a>
          {parte && <details data-destinos style={{ flexBasis: "100%" }}><summary style={{ cursor: "pointer", fontSize: 14, color: TONO.acento, padding: "8px 0" }}>¿Dónde va cada archivo? (para subirlos desde una tablet)</summary>
            <p style={{ ...texto, margin: "0 0 8px", fontSize: 13.5 }}>Tocá la carpeta y subí ahí sólo los que cambiaron.</p>
            {P.destinos(parte).map((d) => <p key={d.carpeta} data-no-traducir style={{ ...texto, margin: "0 0 10px", fontSize: 13.5, overflowWrap: "anywhere" }}><a href={d.url} target="_blank" rel="noopener noreferrer" style={{ color: TONO.acento, fontWeight: 650, display: "inline-block", padding: "6px 0" }}>📁 {d.carpeta || "/"}</a><br />{d.archivos.join(" · ")}</p>)}</details>}
          {subida && <p data-subida={subida} role="status" style={{ ...texto, flexBasis: "100%", margin: "4px 0 0", fontSize: 13.5 }}><b style={{ color: TONO.texto }}>Última subida:</b> {subida === "publicada" ? <span style={{ color: TONO.acento }}>publicada ✓</span> : subida === "revisando" ? <span>se está revisando…</span>
            : <span style={{ color: TONO.mal }}>no se publicó: algo falló en la revisión. El sitio sigue con la versión anterior, que anda bien. Avisá abajo en «Dejar un pedido».</span>}</p>}</div>)}
      </ol>
    </section>
  );
}
