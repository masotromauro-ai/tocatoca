import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { CHROMATIC, nombreLat } from "./shared/teoria/notas.js";
import { nc } from "./shared/teoria/color.js";
import { UI_FONT, uiGhost, uiLabel, uiPill, uiPlay, uiVista } from "./shared/ui/tema.js";
import { playChord } from "./shared/audio/audio.js";
import { QUAL_TXT, getFns, parseChord } from "./shared/teoria/acordes.js";
import { computeProg } from "./shared/teoria/progresiones.js";
import { BIBLIOTECA } from "./features/herramientas/biblioteca/datos.js";
import { Nota } from "./shared/ui/teoria/notas.jsx";
import { ESC_ENT } from "./shared/bandoneon/camino.js";
import { PaintCanvas } from "./features/entrenador/ayudas/lienzo.jsx";
import { NotaPicker } from "./shared/ui/ayudas.jsx";
import { FORMA_NIVELES, FormaCanvas, LIN_TIPOS } from "./features/entrenador/ayudas/formas.jsx";
import { PopoverAnclado } from "./shared/ui/Popover.jsx";
import { HojaDeColor } from "./shared/ui/hoja-de-color.jsx";
import { CirculoQuintas } from "./features/herramientas/quintas/CirculoQuintas.jsx";
import { medirLote } from "./shared/medicion.js";
import { nomDedo } from "./shared/ui/dedos.js";
import { MisTareasTab, abrirEjercicio } from "./features/clases/MisTareasTab.jsx";
import { ColoresTab } from "./features/herramientas/colores/ColoresTab.jsx";
import { ArmadorAcordes } from "./shared/bandoneon/armador.jsx";
import { ControlesDisposicion } from "./shared/bandoneon/disposicion.jsx";
import { AvisoInicial } from "./features/aviso/AvisoInicial.jsx";
import { PracticaGuiadaTab } from "./features/bandoneon/PracticaGuiadaTab.jsx";
import { PracticaCancionTab } from "./features/bandoneon/PracticaCancionTab.jsx";
import { useEntrenador, useEscalasEntrenador, useLineasEntrenador, usePracticaEscalas, useNotasYForma } from "./features/entrenador/hooks.jsx";
import { useAcordesEntrenador } from "./features/entrenador/acordes.jsx";
import { useCaminoEntrenador } from "./features/entrenador/camino.jsx";
import { PanelEscalas } from "./features/entrenador/paneles/escalas.jsx";
import { PanelCamino } from "./features/entrenador/paneles/camino.jsx";
import { PanelArpegio } from "./features/entrenador/paneles/arpegio.jsx";
import { PanelVoz } from "./features/entrenador/paneles/voz.jsx";
import { PanelConstruir } from "./features/entrenador/paneles/construir.jsx";
import { PanelLineas } from "./features/entrenador/paneles/lineas.jsx";
import { usePiezasEntrenador, usePanelesAcordes } from "./features/entrenador/piezas.jsx";
import { InicioAlumno } from "./features/alumno/InicioAlumno.jsx";
import { Invitacion, PEDIR } from "./features/entrada/Visita.jsx";
import { Explorar } from "./features/alumno/Explorar.jsx";
import { Franja, ESTILO_FRANJA } from "./features/administracion/Franja.jsx";
import { BannerVerComo } from "./features/habilitaciones/BannerVerComo.jsx";
import { Explica } from "./shared/ui/Explica.jsx";
import { PESTANAS, GRUPOS, gruposPara } from "./shared/catalogo.js";
// pestanas-1 (11-dic-2026): lo que no es del alumno de todos los días se baja a pedido (src/pestanas.js) y se dibuja dentro de <Diferida>.
import { ElCodigoTab, TeoriaTab, OrganizadorTab, ModosTab, AcordeTab, ProgresionTab, BibliotecaTab, BandoneonTab, CalibrarTab, AfinadorTab, MensajesTab, EjecucionTab, DosManosTabletTab, AcordeonTab, QueInstrumento, CambiarToca, EntrenadorTab, AdministracionTab, AvanzadoTab, DesarrolloTab, ManualTab, MisAlumnosTab, HabilitacionesTab, NivelesTab, EstadisticasTab, ContenidoTab, Hilo, AvanceAlumno } from "./pestanas.js";
import { integrante } from "./shared/integrante.js";
import { Diferida } from "./shared/ui/Diferida.jsx";
import { BotonesVerComo } from "./features/habilitaciones/BotonesVerComo.jsx";
import { useExtras, useLimite, useNivelesCfg, useNivel, niveles, herramientasDelInicio } from "./shared/useHabilitaciones.js";
import { usePiden } from "./features/habilitaciones/usePiden.js";
import { useSinLeer, useChats, useMsg } from "./features/mensajes/useMensajes.js";
import { entrada, nivelDelIcono, guardarNivelDelIcono } from "./shared/entrada.js";
import { vistaDe, tabSegura, salaDe, SALAS, SALAS_DE, TAB_DE_SALA, FRANJA, ENTRADA, accesosDe, ACCESOS_EQUIPO, HABILITABLES, modosDelEntrenador, puedeVerTab, EN_DESARROLLO, ICONO } from "./shared/roles.js";

export default function BandoMapsApp(){
  // Aviso inicial (solo en la versión de alumnos): se cuenta cada ingreso; desde el cuarto se puede ocultar
  const avisoN = useRef((()=>{ try{ const n=parseInt(localStorage.getItem("bandomaps_aviso_vistas")||"0",10)||0; return n+1; }catch(e){ return 1; } })());
  const [aviso,setAviso]=useState(()=>{ if(!window.__ALUMNO||window.__VISITA||window.__AVISO_VISTO) return false; try{ if(localStorage.getItem("bandomaps_aviso_no")==="1") return false; }catch(e){} return true; });
  const [avisoManual,setAvisoManual]=useState(false);
  useEffect(()=>{ window.__AVISO_VISTO=true; if(aviso&&!avisoManual){ try{ localStorage.setItem("bandomaps_aviso_vistas",String(avisoN.current)); }catch(e){} } },[]);

  // Vista según el rol (shared/roles.js): el alumno ve el inicio simple; profesor y administrador, la app completa.
  // «Ver como este alumno» (etapa 3): la vista de un profesor o administrador pasa a ser la de ese alumno, con lo que tiene habilitado.
  // Desde el ícono de alumno (iconos-1, shared/entrada.js) el equipo entra directo a esa vista, y ahí se queda: para lo demás está el otro ícono.
  const nivelesCfg=useNivelesCfg();
  const comoNivel=(n,volverA)=>{ const N=niveles(), c=nivelesCfg; return {vista:"alumno",nombre:"un alumno",nivel:n,perfil:N?N.etiquetaNivel(n):n,extras:N?N.extrasDe(n,[],c):[],series:N?N.seriesDe(n,c):null,ocultas:N?N.ocultasDe(n,c):[],generico:true,volverA}; };
  const [verComoPedido,setVerComo]=useState(null), [nivelIcono,setNivelIcono]=useState(nivelDelIcono);
  const porIcono=entrada()==="alumno"&&vistaDe(window.__ROL||(window.__ALUMNO?"alumno":"admin"))!=="alumno";
  const verComo=verComoPedido||(porIcono?{...comoNivel(nivelIcono,""),fijo:true}:null);
  window.__CAL_PREVIA=!!verComo;   // en «Ver como» la calibración no se manda a la base
  const vista=verComo?(verComo.vista||"alumno"):vistaDe(window.__ROL||(window.__ALUMNO?"alumno":"admin"));
  const esAlumno=vista==="alumno";
  const visita=window.__VISITA||null, recorre=visita?visita.recorre:"";   // entrada-1: quien prueba sin ser alumno todavía (Puerta.jsx)
  const toca=esAlumno&&!verComo&&!recorre?integrante():null;   // integrantes-1: null salvo en una cuenta de varias personas
  const [instrumento,setInstrumento]=useState("");
  const sinLeerMsg=useSinLeer(esAlumno&&!verComo);   // chat-1: ¿le escribió su profesor?
  const misExtras=useExtras(), extras=verComo?verComo.extras:(esAlumno?misExtras:[]);
  // niveles-1 (10-dic-2026): el profesor ve sólo lo de su límite (si el administrador le puso uno); el alumno, las series de la Práctica guiada de su nivel.
  const miLimite=useLimite(), miNivel=useNivel();
  const limite=verComo?(verComo.limite||null):(vista==="profesor"?miLimite:null);
  const seriesNivel=verComo?(verComo.series||null):(esAlumno&&miNivel?miNivel.series:null);
  const [preset,setPreset]=useState(null);
  const[tabPedida,setTab]=useState(vista!=="admin"?ENTRADA[vista]:/[?&](responder=|ir=desarrollo\b)/.test(location.search)?"desarrollo":/[?&]ir=dosmanos\b/.test(location.search)?"inclinado":ENTRADA[vista]);   // «responder»: contestar una pregunta con un toque desde un mensaje (cuenta/preguntas.js)
  const msg=useMsg(), chats=useChats(!esAlumno&&!verComo);   // interfaz-1: las conversaciones del equipo (una sola escucha), para marcar lo no leído en la navegación y en cada persona
  const [pedidoCancion,setPedidoCancion]=useState(null);   // una tarea con una canción se abre siempre
  const ocultas=verComo?(verComo.ocultas||[]):((esAlumno&&miNivel&&miNivel.ocultas)||[]);   // niveles-6: lo básico que le destildaron
  const tab=tabSegura(vista,tabPedida,{desdeTarea:!!preset,extras,limite,ocultas:pedidoCancion?ocultas.filter(x=>x!=="cancion"):ocultas});   // un alumno nunca llega a una pestaña que no le toca
  const piden=usePiden(vista==="admin"&&!verComo,salaDe(tab)==="alumnos");   // alguien espera que lo aprueben
  // Profesor y administrador: la navegación ofrece sus salas; «Practicar» vuelve a donde se estaba (la primera vez, al mismo inicio que ve el alumno).
  const ultimaPractica=useRef("inicio");
  useEffect(()=>{ if(salaDe(tab)==="practicar"&&!["guiada","cancion","ejecucion","calibrar","inclinado"].includes(tab)) ultimaPractica.current=tab; },[tab]);
  const irASala=(sala)=>setTab(sala==="practicar"?(salaDe(tab)==="practicar"?"inicio":ultimaPractica.current):TAB_DE_SALA[sala]);   // tocar «Practicar» estando ahí lleva al inicio
  const [desdeExplorar,setDesdeExplorar]=useState(false);   // si se entró por «Explorar», «‹» vuelve a Explorar
  const abrirDesde=(id,exp)=>{ setDesdeExplorar(!!exp); setTab(id); };
  const alInicio=()=>{ setPreset(null); setTab(desdeExplorar&&tab!=="explorar"?"explorar":"inicio"); };
  const [salaMsg,setSalaMsg]=useState("chats");   // «Dejar un pedido» de Desarrollo abre Mensajes en «Programación»
  useEffect(()=>{ if(tab!=="mensajes"&&salaMsg!=="chats") setSalaMsg("chats"); },[tab]);
  const [arranque,setArranque]=useState(0);   // «Practicar» del inicio: abre la Práctica guiada ya andando, en el ejercicio donde se había dejado
  const practicarYa=()=>{ setDesdeExplorar(false); setArranque(Date.now()); setTab("guiada"); };
  const verComoAlumno=(a)=>{ setVerComo({...a,vista:"alumno",volverA:"alumnos"}); setPreset(null); setTab("inicio"); };
  // Los botones grandes del administrador: ver todo como un alumno cualquiera (con el perfil que se elija) o como un profesor (vista previa: nada se guarda).
  // niveles-1: «como alumno» arranca en Principiante y la franja deja pasar a Intermedio o Avanzado (lo que ve con el paquete de cada nivel); «como profesor», sin límite
  // o con el de un profesor puntual (Administración → Profesores).
  const verComoRol=(r,extra={})=>{ ultimaPractica.current="inicio"; setVerComo(r==="alumno"?comoNivel(extra.nivel||"inicial",extra.volverA||"admin"):{vista:"profesor",nombre:extra.nombre||"un profesor",perfil:extra.limite?"con límite":"",limite:extra.limite||null,previa:true,volverA:extra.volverA||"admin"}); setPreset(null); setTab(ENTRADA[r==="alumno"?"alumno":"profesor"]); };
  const salirDeVerComo=()=>{ setTab(verComo.volverA||"alumnos"); setVerComo(null); };
  const botonesVerComo=<BotonesVerComo grande alumno={()=>verComoRol("alumno")} profesor={()=>verComoRol("profesor")}/>;
  useEffect(()=>{ window.__tab=tab; },[tab]);   // medir-1: qué herramienta se está usando (src/Puerta.jsx)
  const[navOpen,setNavOpen]=useState(false);
  const[chordInput,setChordInput]=useState("Dm7");
  const[pickRoot,setPickRoot]=useState("D");
  const[pickQ,setPickQ]=useState("min7");
  const[chord,setChord]=useState(null);
  const[openFns,setOpenFns]=useState([0]);
  const[showTable,setShowTable]=useState(false);
  const[progInput,setProgInput]=useState("Dm7 – G7 – Cmaj7");
  const[progression,setProgression]=useState(null);
  const[selectedKey,setSelectedKey]=useState(null);
  const[bibGenero,setBibGenero]=useState("Tango");

  const analyzeChord=useCallback(()=>{
    const c=parseChord(chordInput);
    setChord(c);setOpenFns([0]);setShowTable(false);
    if(c)playChord(c.notes);
  },[chordInput]);

  const elegirAcorde=(r,q)=>{
    const txt=r+(QUAL_TXT[q]||""); setPickRoot(r); setPickQ(q); setChordInput(txt);
    const c=parseChord(txt); setChord(c); setOpenFns([0]); setShowTable(false); if(c) playChord(c.notes);
  };

  const analyzeProg=useCallback(()=>{
    try{
      const parts=progInput.split(/[\s–\-,|]+/).filter(Boolean);
      const parsed=parts.map(p=>parseChord(p)).filter(Boolean);
      if(parsed.length>0)setProgression(computeProg(parsed));
    }catch(e){}
  },[progInput]);

  useEffect(()=>{const c=parseChord("Dm7");setChord(c);},[]);

  const fns=useMemo(()=>chord?getFns(chord.quality):[],[chord]);
  const toggleFn=useCallback(i=>setOpenFns(p=>p.includes(i)?p.filter(x=>x!==i):[...p,i]),[]);

  // Qué pestañas hay, cómo se llaman y en qué grupo van: shared/catalogo.js. Qué ve cada vista: shared/roles.js.
  const ve=(id)=>puedeVerTab(vista,id,{extras,limite,ocultas});
  const eligeInstrumento=!!toca&&ve("acordeon")&&!instrumento;   // se pregunta sólo a quien tiene los dos
  const grupos=gruposPara(ve);
  const enPractica=salaDe(tab)==="practicar", anchas=tab==="bandoneon"||tab==="entrenador";
  // Etapa 6: una tarea abre ESE ejercicio (Práctica guiada) o ESA canción; al terminarla se marca hecha en Mis tareas
  const [pedidoGuiada,setPedidoGuiada]=useState(null), [pedidoAcordeon,setPedidoAcordeon]=useState(null);
  // acordeon-4: de Canciones al acordeón con la misma canción y parte (sólo si puede ver la pestaña Acordeón)
  const alAcordeon=puedeVerTab(vista,"acordeon",{extras,limite})?(p)=>{ setPedidoAcordeon({...p,nonce:Date.now()}); setTab("acordeon"); }:null;
  const [calDesde,setCalDesde]=useState(null);   // calib-6: de dónde se abrió «Calibrar mi bandoneón» (volver ahí)
  const practicarGuiada=(p)=>{ setPedidoGuiada({...p,nonce:Date.now()}); setTab("guiada"); };
  const practicarCancion=(p)=>{ setPedidoCancion({...p,nonce:Date.now()}); setTab("cancion"); };
  // Las clases y sus tareas viven en la base (public/cuenta/clases-datos.js). En «Ver como» se miran las de ese alumno (o ninguna) y no se marca nada.
  const tareasDe=verComo&&esAlumno?(verComo.id||""):undefined, volverTareas=esAlumno?"tareas":"clases";
  const marcarHecha=(id)=>{ if(id&&esAlumno&&!verComo&&window.__CLA) window.__CLA.api.marcar(id,true).catch(()=>{}); };
  const practicar=(e)=>{ setPreset({...e,nonce:Date.now()}); setTab("entrenador"); };

  return(
    <div className="min-h-screen text-gray-100 flex flex-col" style={{
      background:"linear-gradient(160deg,#09090a 0%,#0f0f10 55%,#111113 100%)",
      fontFamily:"'Inter',system-ui,sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        ${ESTILO_FRANJA}
        .glow-input:focus{outline:none;box-shadow:0 0 0 2px #e6e6e655}
        button{transition:background-color .15s,border-color .15s,color .15s,transform .12s,opacity .2s,box-shadow .15s,filter .15s}
        button:not(:disabled):hover{filter:brightness(1.14)}
        button:not(:disabled):active{transform:scale(.97)}
        button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #ececec;outline-offset:2px}
        button:disabled{opacity:.4;cursor:default}
        .nav-item{position:relative}
        .nav-item:hover{background:#141416}
        ::selection{background:#ececec;color:#0d0d0e}
        @media(prefers-reduced-motion:reduce){button{transition:none}}
        ::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#2c2c30;border-radius:3px}::-webkit-scrollbar-thumb:hover{background:#3d3d42}
      `}</style>

      {verComo&&<BannerVerComo verComo={verComo} salir={salirDeVerComo} cambiarNivel={(n)=>verComo.fijo?(guardarNivelDelIcono(n),setNivelIcono(n)):setVerComo(v=>({...comoNivel(n,v.volverA)}))}/>}
      {/* ── ENCABEZADO: una sola fila (interfaz-1). El hueco de la derecha es del botón de la cuenta (Puerta.jsx). ── */}
      <header className="px-4 md:px-6 flex items-center gap-3 flex-shrink-0"
        style={{borderBottom:"1px solid #1c1c1f",background:"#0b0b0c",position:"sticky",top:verComo?undefined:0,zIndex:30,minHeight:52,paddingRight:58,fontFamily:UI_FONT}}>
        {!esAlumno&&enPractica&&<button onClick={()=>setNavOpen(o=>!o)} aria-label="Menú" aria-expanded={navOpen}
          className={`${anchas?"":"md:hidden"} rounded-lg flex-shrink-0`} style={{background:"transparent",border:"1px solid #2a2a2e",color:"#cfcfd4",fontFamily:UI_FONT,fontSize:14,fontWeight:600,padding:"8px 11px",cursor:"pointer",whiteSpace:"nowrap"}}>
          ☰ <span>Menú</span>
        </button>}
        {enPractica&&tab!=="inicio"&&<button onClick={alInicio} aria-label={desdeExplorar&&tab!=="explorar"?"Volver a Explorar":"Volver al inicio"}
          style={{background:"transparent",border:0,padding:"9px 8px 9px 0",color:"#cfcfd4",fontFamily:UI_FONT,fontSize:14,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}>‹ {desdeExplorar&&tab!=="explorar"?"Explorar":"Inicio"}</button>}
        <img src={ICONO[vista]} data-icono={vista} alt="" width="30" height="30" className={enPractica&&tab!=="inicio"?"hidden md:block":""} style={{flexShrink:0}}/>
        <h1 className={enPractica&&tab!=="inicio"?"hidden lg:block":""} style={{fontSize:16,fontWeight:700,letterSpacing:"0.16em",textTransform:"uppercase",color:"#ececec",margin:0}}>BandoMaps</h1>
        {enPractica&&tab!=="inicio"&&<span data-titulo-tab style={{fontSize:14,fontWeight:600,color:"#d6d6da",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{(PESTANAS[tab]||{}).label||""}</span>}
        {enPractica&&tab!=="inicio"&&<Explica id={tab} style={{marginLeft:-14}}/>}
        <div style={{marginLeft:"auto"}}><Franja franja={FRANJA[vista]} vista={vista} salas={SALAS_DE[vista]} defs={SALAS} sala={salaDe(tab)} irASala={irASala} avisos={{mensajes:chats.sinLeer>0,alumnos:piden}}/></div>
      </header>

      <div className="flex flex-1 overflow-hidden">

        {/* ── SIDEBAR VERTICAL ── */}
        {!esAlumno&&enPractica&&<div className={`flex-shrink-0 transition-all duration-200 ${navOpen?"w-52":(anchas?"w-0 overflow-hidden":"w-0 overflow-hidden md:w-52")}`}
          style={{background:"#0b0b0c",borderRight:"1px solid #1f1f22"}}>
          <nav className="py-4 px-3 w-52">
            {grupos.map((g,gi)=>(
              <div key={g.id} style={{marginTop:gi?16:0}}>
                <p style={{...uiLabel,letterSpacing:0,textTransform:"none",fontSize:12,padding:"0 10px 5px",margin:0,color:"#7d7d84"}}>{g.titulo}</p>
                {g.tabs.map(id=>{ const act=tab===id; return(
                  <div key={id} style={{display:"flex",alignItems:"center"}}>
                  <button onClick={()=>{abrirDesde(id,false);setNavOpen(false);}} aria-current={act?"page":undefined}
                    className="nav-item flex-1 min-w-0 text-left pl-3 pr-1 rounded-lg flex items-center gap-3"
                    style={{fontFamily:UI_FONT,fontSize:14,paddingTop:8,paddingBottom:8,background:act?"#1c1c20":"transparent",color:act?"#f0f0f2":"#a8a8ae",fontWeight:act?650:500}}>
                    <span aria-hidden style={{width:18,textAlign:"center",fontSize:13,color:act?g.color:"#6a6a70",flexShrink:0}}>{PESTANAS[id].icon}</span>
                    <span>{PESTANAS[id].label}</span>
                    {EN_DESARROLLO.includes(id)&&<span className="en-desarrollo" role="img" aria-label="en desarrollo" title="En desarrollo: un alumno no la ve si no se la habilitan" style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:"#c9a227",flexShrink:0}}/>}
                  </button><Explica id={id} color="#5f5f66" style={{width:30,height:36}}/></div>); })}
              </div>
            ))}
            <p className="leyenda-desarrollo" style={{fontFamily:UI_FONT,fontSize:11.5,color:"#7d7d84",margin:"16px 12px 4px",lineHeight:1.4}}><span style={{display:"inline-block",width:6,height:6,borderRadius:"50%",background:"#c9a227",marginRight:6}}/>en desarrollo: el alumno no lo ve si no se lo habilitan</p>
          </nav>
        </div>}

        {/* ── CONTENIDO PRINCIPAL ── */}
        <div className="flex-1 overflow-y-auto">
          <div className={`${anchas?"max-w-[1700px]":tab==="codigo"?"max-w-3xl":(!enPractica||tab==="tareas"||tab==="explorar")?"max-w-4xl":"max-w-2xl"} mx-auto ${esAlumno?"":"con-franja"} ${anchas?"px-2 py-4 md:px-5 md:py-6":"px-3 py-4 md:px-8 md:py-8"}`}>

            <Diferida key={tab}>
            {/* ══ INICIO DEL ALUMNO (lanzamiento básico) ══ */}
            {tab==="inicio"&&eligeInstrumento&&<QueInstrumento nombre={toca.nombre} acordeon={()=>abrirDesde("acordeon",false)} bandoneon={()=>setInstrumento("bandoneon")} otra={toca.cambiar}/>}
            {tab==="inicio"&&!eligeInstrumento&&<InicioAlumno canciones={ve("cancion")} irA={(id)=>abrirDesde(id,false)} practicar={practicarYa} sinLeer={sinLeerMsg} accesos={esAlumno?accesosDe(recorre,!!msg):ACCESOS_EQUIPO.filter(ve)} pie={visita&&<Invitacion visita={visita} charla={!!msg} escribir={()=>setTab("mensajes")}/>||(toca&&<CambiarToca otra={toca.cambiar} instrumento={ve("acordeon")?()=>setInstrumento(""):null}/>)} nombre={verComo?"":(window.__USUARIO||"")} nivel={verComo?(verComo.nivel?verComo.perfil:""):(miNivel&&niveles()&&niveles().nivelValido(miNivel.id)?niveles().etiquetaNivel(miNivel.id):"")}/>}
            {tab==="explorar"&&<Explorar grupos={gruposPara(id=>ve(id)&&id!=="guiada"&&id!=="cancion")} irA={(id)=>abrirDesde(id,true)} textos={esAlumno?Object.fromEntries(herramientasDelInicio(extras).map(h=>[h.id,h.texto])):{}} enDesarrollo={esAlumno?[]:EN_DESARROLLO}
              faltan={esAlumno?GRUPOS.flatMap(g=>g.tabs).filter(id=>HABILITABLES.includes(id)&&!ve(id)):[]} escribir={esAlumno&&!recorre?()=>setTab("mensajes"):null} pedir={recorre==="visita"?PEDIR:""}/>}

            {/* ══ ADMINISTRACIÓN (sólo administrador) ══ */}
            {tab==="admin"&&<AdministracionTab irA={setTab} acciones={botonesVerComo}/>}
            {tab==="manual"&&<ManualTab irA={setTab}/>}
            {tab==="desarrollo"&&<DesarrolloTab onPedido={()=>{ setSalaMsg("soporte"); setTab("mensajes"); }}/>}
            {tab==="avanzado"&&<AvanzadoTab irA={setTab}/>}
            {tab==="habilitaciones"&&<HabilitacionesTab/>}
            {tab==="niveles"&&<NivelesTab verComoNivel={(n)=>verComoRol("alumno",{nivel:n,volverA:"niveles"})}/>}
            {tab==="estadisticas"&&<EstadisticasTab alcance="todos"/>}
            {tab==="contenido"&&<ContenidoTab/>}
            {(tab==="alumnos"||tab==="profesores"||tab==="clases")&&!window.__ALUMNO&&<MisAlumnosTab key={vista+(tab==="clases"?"-clases":"")} inicial={tab==="alumnos"?"":tab} verComo={verComoAlumno} verComoNivel={(n)=>verComoRol("alumno",{nivel:n,volverA:"alumnos"})} verComoProfesor={(p)=>verComoRol("profesor",{...p,volverA:"profesores"})}
              organizador={(alumnos)=><Diferida><OrganizadorTab alumnos={alumnos} previa={!!verComo} onProbar={(c,e,k)=>abrirEjercicio(c,e,k,{onGuiada:practicarGuiada,onCancion:practicarCancion})}/></Diferida>} chats={chats.lista} previa={!!(verComo&&verComo.previa)}
              hilo={msg?(a)=><Diferida><Hilo key={a.id} msg={msg} alumno={a} previa={!!verComo} soloTexto={!!a.pendiente} aviso={a.pendiente?"La ven quien pidió entrar, los administradores y el profesor que le asignes.":a.equipo?"La ven el profesor y los administradores.":"La ven el alumno, su profesor y los administradores."}/></Diferida>:null}
              avance={(fila)=><Diferida><AvanceAlumno fila={fila}/></Diferida>}/>}

            {/* ══ EL CÓDIGO ══ */}
            {tab==="codigo"&&<ElCodigoTab irA={setTab} equipo={!esAlumno}/>}

            {/* ══ TEORÍA BÁSICA ══ */}
            {tab==="teoria"&&<TeoriaTab irA={setTab}/>}

            {/* ══ ACORDE ══ */}
            {tab==="chord"&&(
              <AcordeTab analyzeChord={analyzeChord} chord={chord} chordInput={chordInput} elegirAcorde={elegirAcorde} fns={fns} openFns={openFns} pickQ={pickQ} pickRoot={pickRoot} setChordInput={setChordInput} setShowTable={setShowTable} showTable={showTable} toggleFn={toggleFn}/>
            )}

            {/* ══ PROGRESIÓN ══ */}
            {tab==="prog"&&(
              <ProgresionTab analyzeProg={analyzeProg} progInput={progInput} progression={progression} setProgInput={setProgInput}/>
            )}

            {/* ══ BIBLIOTECA ══ */}
            {tab==="biblioteca"&&(
              <BibliotecaTab bibGenero={bibGenero} setBibGenero={setBibGenero} setProgInput={setProgInput} setProgression={setProgression} setTab={setTab}/>
            )}

            {/* ══ BANDONEÓN ══ */}
            {tab==="bandoneon"&&(
              <div className="stagger">
                <div className="mb-4">
                  <h2 className="text-xl font-bold mb-1" style={{fontFamily:"'Inter',system-ui,sans-serif"}}>
                    <span style={{color:"#e6e6e6"}}>🎵 Bandoneón</span>
                    <span className="text-gray-500 text-sm font-normal ml-2 italic">Rheinische · 71 botones</span>
                  </h2>
                  <p className="text-xs text-gray-500">Tocá los botones para escuchar. Con Marcar elegís notas sobre el teclado para armar un acorde y oírlo completo.</p>
                </div>
                <BandoneonTab/>
              </div>
            )}

            {/* ══ EJECUCIÓN (pantalla completa) ══ */}
            {tab==="inclinado"&&<DosManosTabletTab onSalir={()=>setTab(desdeExplorar?"explorar":"inicio")}/>}
            {tab==="ejecucion"&&<EjecucionTab conCapas={vista==="admin"} onSalir={()=>setTab(desdeExplorar?"explorar":"bandoneon")}/>}

            {/* ══ PRÁCTICA GUIADA (experimental, pantalla completa) ══ */}
            {tab==="guiada"&&<PracticaGuiadaTab tareasDe={tareasDe} arrancar={arranque} seriesNivel={seriesNivel} pedido={pedidoGuiada} onTerminada={marcarHecha} onVolverTareas={()=>{ setPedidoGuiada(null); setTab(volverTareas); }} onSalir={()=>{ const v=!!pedidoGuiada; setPedidoGuiada(null); setArranque(0); setTab(v?volverTareas:(desdeExplorar?"explorar":"inicio")); }}/>}
            {tab==="cancion"&&<PracticaCancionTab onAcordeon={alAcordeon} onCalibrar={()=>{ setCalDesde("cancion"); setTab("calibrar"); }} pedido={pedidoCancion} onTerminada={marcarHecha} onVolverTareas={()=>{ setPedidoCancion(null); setTab(volverTareas); }} onSalir={()=>{ const v=!!pedidoCancion; setPedidoCancion(null); setTab(v?volverTareas:(desdeExplorar?"explorar":"inicio")); }}/>}
            {tab==="afinador"&&<AfinadorTab/>}
            {tab==="mensajes"&&<MensajesTab sala0={salaMsg} previa={!!verComo} comoAlumno={!!verComo&&esAlumno} espera={recorre==="pendiente"} chats={chats} onSalir={()=>setTab("inicio")}/>}
            {tab==="calibrar"&&<CalibrarTab onSalir={()=>{ const d=calDesde; setCalDesde(null); setTab(d==="cancion"?"cancion":(desdeExplorar?"explorar":"inicio")); }}/>}
            {tab==="acordeon"&&<AcordeonTab previa={!!verComo} pedido={pedidoAcordeon} onBandoneon={pedidoAcordeon?(()=>{ setPedidoAcordeon(null); setTab("cancion"); }):null}/>}

            {/* ══ ENTRENADOR ══ */}
            {tab==="entrenador"&&<EntrenadorTab preset={preset} modos={modosDelEntrenador(vista,extras,preset&&preset.tipo,limite)}/>}
            {tab==="tareas"&&<MisTareasTab alumno={tareasDe} onEntrenador={ve("entrenador")?practicar:null} onGuiada={practicarGuiada} onCancion={practicarCancion}/>}

            {/* ══ QUINTAS ══ */}
            {tab==="circle"&&<CirculoQuintas/>}

            {/* ══ MODOS ══ */}
            {tab==="modos"&&<ModosTab/>}

            {/* ══ COLORES ══ */}
            {tab==="colors"&&<ColoresTab/>}
            </Diferida>
          </div>
        </div>
      </div>

      {aviso && <AvisoInicial n={avisoN.current} manual={avisoManual} onClose={()=>{setAviso(false);setAvisoManual(false);}} onNunca={()=>{ try{localStorage.setItem("bandomaps_aviso_no","1");}catch(e){} setAviso(false); }}/>}

      {/* Footer */}
      {tab==="inicio"&&<div className={`px-4 py-3 text-center flex-shrink-0 ${esAlumno?"":"con-franja"}`}>
        <p className="text-xs">
          <button onClick={()=>{setAvisoManual(true);setAviso(true);}} style={{background:"none",border:"none",padding:0,color:"#7d7d84",textDecoration:"underline",cursor:"pointer",fontSize:"inherit",fontFamily:"inherit"}}>Importante: antes de empezar</button>
        </p>
      </div>}
    </div>
  );
}
