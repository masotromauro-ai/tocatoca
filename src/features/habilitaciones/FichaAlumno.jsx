// FichaAlumno-4 (26-dic-2026, Mauro: «cada alumno en particular, cuando lo abre, le tiene que poder complementar y tildar las partes ordenadas por sección»): su nivel y UNA lista para tildar
// (ListaAccesos.jsx), que arranca con lo que trae su nivel y dice qué se le agregó o se le quitó a él. Reemplaza los interruptores y a AjusteAlumno.jsx.
// Guarda sólo la diferencia con su nivel (shared/accesos.js → `habilitaciones/{uid}`). El administrador y el profesor del alumno guardan directo; una herramienta que el profesor no puede dar queda como
// pedido para el administrador. Quién puede qué: `comoActua` de public/cuenta/habilitaciones.js; las reglas lo exigen de verdad.
import { useEffect, useMemo, useState } from "react";
import { motivo, niveles } from "../../shared/useHabilitaciones.js";
import { SERIES, aAlumno, mismas, poner, secciones, tildadas } from "../../shared/accesos.js";
import { BarraGuardar, ListaAccesos } from "./ListaAccesos.jsx";
import { F, tarjeta, boton, nombreDe, Aviso } from "./habUi.jsx";

/** «Teoría, Modos y 3 más»: los nombres de lo que cambia. */
const nombres = (ids, de) => ids.slice(0, 3).map((i) => de.get(i)).map((t, k) => <span key={k}>{k ? ", " : " "}<span>{t}</span></span>);

export function FichaAlumno({ alumno, doc, verComo, recargar, previa = false }) {
  const { api, H } = window.__HAB, N = niveles(), cfg = window.__NIVELES_CFG || null, nivel = alumno.nivel || "";
  const como = previa ? "propone" : H.comoActua(api.yo, alumno);   // «directo» | «propone» | null
  const vig = H.vigente(doc).extras, ped = H.pendiente(doc), rech = H.rechazado(doc), aj = N.ajusteDe(doc);
  const lista = useMemo(() => secciones(H, N), [H, N]);
  const titulos = useMemo(() => new Map(lista.flatMap((s) => s.filas.flatMap((f) => (f.hojas ? f.hojas.map((h) => [h.id, f.titulo === "Entrenador" ? "Entrenador · " + h.titulo : h.titulo]) : [[f.id, f.titulo]])))), [lista]);
  const base = tildadas(H, N, nivel, cfg), hoy = tildadas(H, N, nivel, cfg, { extras: vig, ...aj }), partida = ped ? tildadas(H, N, nivel, cfg, { extras: ped.extras, ...aj }) : hoy;
  const [v, setV] = useState(partida), [nivelNuevo, setNivelNuevo] = useState(nivel);
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const nuevo = aAlumno(H, N, nivel, cfg, v, vig), clave = nuevo.extras.join();
  const suma = [...v].filter((x) => !hoy.has(x)), quita = [...hoy].filter((x) => !v.has(x)), sinEjercicios = !SERIES.some((s) => v.has(s.id));
  // v17: el profesor deja directo lo que está dentro de su límite; una herramienta de afuera queda como pedido. Los ejercicios valen siempre al instante
  const [guarda, setGuarda] = useState(como);
  const pideHerramientas = clave !== vig.join();
  useEffect(() => { let vivo = true; if (como === "propone" && !previa) api.comoGuarda(alumno, doc, nuevo.extras).then((c) => vivo && setGuarda(c)).catch(() => {}); else setGuarda(como); return () => { vivo = false; }; }, [clave, como]);   // eslint-disable-line react-hooks/exhaustive-deps
  const propone = guarda === "propone" && pideHerramientas;
  const PREVIA = { t: "Es una vista previa: no se guarda nada.", mal: false };
  const correr = async (f, bien) => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try { const r = await f(); await recargar(); setMsg({ t: typeof bien === "function" ? bien(r) : bien, mal: false }); } catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  const guardar = () => (previa ? setMsg(PREVIA) : correr(() => api.guardarAcceso(alumno, doc, nuevo), (r) => (r === "propone" ? "Pedido enviado: queda pendiente hasta que el administrador lo apruebe. El alumno sigue viendo lo de ahora." : "Listo: el alumno ya ve lo nuevo.")));
  const guardarNivel = () => (previa ? setMsg(PREVIA) : correr(async () => { await api.guardarNivel(alumno, nivelNuevo); }, "Listo: " + nombreDe(alumno) + " ahora es " + N.etiquetaNivel(nivelNuevo) + "."));
  // Si cambió su nivel, o llegó otra cosa de la base, la lista arranca de nuevo desde lo que tiene
  const deBase = nivel + JSON.stringify([doc || null, cfg]);
  useEffect(() => { setV(partida); }, [deBase]);   // eslint-disable-line react-hooks/exhaustive-deps
  const enEspera = (id) => !!ped && H.estaOn(H.limpiar(ped.extras), id) && !hoy.has(id);
  const nota = (id) => (enEspera(id) && v.has(id) ? "Espera al administrador" : v.has(id) && !base.has(id) ? "Agregado a este alumno" : !v.has(id) && base.has(id) ? "Quitado a este alumno" : "");
  const mirar = (extras, { series, sacar }) => verComo({ id: alumno.id, nombre: nombreDe(alumno), extras: N.extrasDe(nivel, extras, cfg, sacar), series: N.seriesDe(nivel, cfg, series, sacar), ocultas: N.ocultasDe(nivel, cfg, series, sacar),
    perfil: N.etiquetaNivel(N.nivelEfectivo(nivel)) + (extras.length || series.length || sacar.length ? " + lo suyo" : "") });
  const sinTocar = mismas(v, partida) && !(ped && como === "directo");

  return (
    <div style={{ fontFamily: F }}>
      <div style={tarjeta} data-nivel-alumno={nivel || "ninguno"}>
        <p style={{ margin: "0 0 8px", fontSize: 14, color: "#cfcfd4" }}>Nivel: <b>{N.etiquetaNivel(nivel)}</b>{!N.nivelValido(nivel) && <span> · ve lo de Principiante hasta que le elijas uno</span>}</p>
        {como && (
          <div role="radiogroup" aria-label="Nivel del alumno" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {N.NIVELES.map((n) => <button key={n.id} role="radio" aria-checked={nivelNuevo === n.id} data-elige-nivel={n.id} onClick={() => setNivelNuevo(n.id)} style={{ ...boton(), ...(nivelNuevo === n.id ? { borderColor: "#ececec", color: "#ececec", background: "#17171a" } : {}) }}>{n.etiqueta}</button>)}
            {nivelNuevo && nivelNuevo !== nivel && <button className="guardar-nivel" disabled={ocupado} onClick={guardarNivel} style={boton("ok")}>Guardar el nivel</button>}
          </div>
        )}
      </div>

      {ped && <Aviso>⏳ Hay un pedido pendiente del administrador: {H.resumen(H.diferencia(vig, ped.extras))}. Mientras tanto, el alumno no lo ve.</Aviso>}
      {rech && <Aviso mal>El administrador rechazó el último pedido{rech.nota ? ": «" + rech.nota + "»" : "."}</Aviso>}

      {como ? (
        <div data-acceso-alumno style={{ ...tarjeta, marginTop: 12 }}>
          <p style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: "#ececec" }}>Qué puede usar</p>
          <p style={{ margin: 0, fontSize: 13, color: "#a8a8ae", lineHeight: 1.5 }}>Viene tildado lo de su nivel. Tildá o destildá lo que quieras: sólo cambia a este alumno.</p>
          <ListaAccesos secciones={lista} on={(id) => v.has(id)} nota={nota} poner={(ids, si) => { setMsg({ t: "", mal: false }); setV((x) => poner(x, ids, si)); }} />
          <p style={{ margin: "12px 0 0", fontSize: 12.5, color: "#a8a8ae", lineHeight: 1.5 }}>Mis tareas, Mensajes y Calibrar los tienen todos. Las tareas que deja el profesor se abren siempre, aunque el ejercicio no esté tildado.</p>
          <p style={{ margin: "10px 0 0" }}>{!mismas(v, base) && <button className="como-su-nivel" disabled={ocupado} onClick={() => setV(base)} style={boton()}>Dejar sólo lo de su nivel</button>}</p>
          <BarraGuardar flota={!mismas(v, partida)}>
            {(suma.length > 0 || quita.length > 0) && <p data-cambios style={{ margin: "0 0 8px", fontSize: 13, color: "#cfcfd4", lineHeight: 1.5 }}>
              {suma.length > 0 && <><b>Suma:</b>{nombres(suma, titulos)}{suma.length > 3 && <span> y {suma.length - 3} más</span>}. </>}{quita.length > 0 && <><b>Quita:</b>{nombres(quita, titulos)}{quita.length > 3 && <span> y {quita.length - 3} más</span>}.</>}</p>}
            {sinEjercicios && <Aviso mal>Dejale al menos un ejercicio de la Práctica guiada.</Aviso>}
            {como === "propone" && propone && <Aviso>Hay una herramienta que no está entre las que podés dar: la aprueba el administrador. Lo demás vale al instante.</Aviso>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="guardar-habilitacion" disabled={ocupado || sinTocar || sinEjercicios} onClick={guardar} style={{ ...boton("ok"), opacity: sinTocar || sinEjercicios ? 0.45 : 1 }}>{propone ? "Proponer al administrador" : "Guardar"}</button>
              {!mismas(v, partida) && <button disabled={ocupado} onClick={() => setV(partida)} style={boton()}>Descartar</button>}
              {como === "propone" && ped && <button disabled={ocupado || previa} onClick={() => correr(() => api.retirar(alumno, doc), "Pedido retirado.")} style={boton()}>Retirar mi pedido</button>}
            </div>
          </BarraGuardar>
        </div>
      ) : <Aviso>Este alumno no es tuyo: sólo podés mirarlo.</Aviso>}

      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className="ver-como" onClick={() => mirar(vig, aj)} style={boton()}>👁 Ver como este alumno</button>
        {!mismas(v, hoy) && como && <button className="ver-como-marcado" onClick={() => mirar(nuevo.extras, nuevo)} style={boton()}>👁 Ver cómo quedaría</button>}
      </div>
    </div>
  );
}
