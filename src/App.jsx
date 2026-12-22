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
import { MisTareasTab } from "./features/clases/MisTareasTab.jsx";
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
import { Franja } from "./features/administracion/Franja.jsx";
import { BannerVerComo } from "./features/habilitaciones/BannerVerComo.jsx";
import { CLAVES } from "./shared/claves.js";
// pestanas-1 (11-dic-2026): lo que no es del alumno de todos los días se baja a pedido (src/pestanas.js) y se dibuja dentro de <Diferida>.
import { ElCodigoTab, TeoriaTab, OrganizadorTab, ModosTab, AcordeTab, ProgresionTab, BibliotecaTab, BandoneonTab, CalibrarTab, AfinadorTab, MensajesTab, EjecucionTab, AcordeonTab, EntrenadorTab, AdministracionTab, AvanzadoTab, MisAlumnosTab, HabilitacionesTab, ProfesoresTab, NivelesTab, EstadisticasTab, ContenidoTab } from "./pestanas.js";
import { Diferida } from "./shared/ui/Diferida.jsx";
import { BotonesVerComo } from "./features/habilitaciones/BotonesVerComo.jsx";
import { useExtras, useLimite, useNivel, niveles, herramientasDelInicio } from "./shared/useHabilitaciones.js";
import { useSinLeer } from "./features/mensajes/useMensajes.js";
import { vistaDe, tabSegura, salaDe, SALAS, SALAS_DE, TAB_DE_SALA, FRANJA, INICIO_ALUMNO, CONSULTA_ALUMNO, modosDelEntrenador, puedeVerTab, EN_DESARROLLO } from "./shared/roles.js";

export default function BandoMapsApp(){
  // Aviso inicial (solo en la versión de alumnos): se cuenta cada ingreso; desde el cuarto se puede ocultar
  const avisoN = useRef((()=>{ try{ const n=parseInt(localStorage.getItem("bandomaps_aviso_vistas")||"0",10)||0; return n+1; }catch(e){ return 1; } })());
  const [aviso,setAviso]=useState(()=>{ if(!window.__ALUMNO) return false; try{ if(localStorage.getItem("bandomaps_aviso_no")==="1") return false; }catch(e){} return true; });
  const [avisoManual,setAvisoManual]=useState(false);
  useEffect(()=>{ if(aviso&&!avisoManual){ try{ localStorage.setItem("bandomaps_aviso_vistas",String(avisoN.current)); }catch(e){} } },[]);

  // Vista según el rol (shared/roles.js): el alumno ve el inicio simple; profesor y administrador, la app completa.
  // «Ver como este alumno» (etapa 3): la vista de un profesor o administrador pasa a ser la de ese alumno, con lo que tiene habilitado.
  const [verComo,setVerComo]=useState(null);
  window.__CAL_PREVIA=!!verComo;   // en «Ver como» la calibración no se manda a la base
  const vista=verComo?(verComo.vista||"alumno"):vistaDe(window.__ROL||(window.__ALUMNO?"alumno":"admin"));
  const esAlumno=vista==="alumno";
  const sinLeerMsg=useSinLeer(esAlumno&&!verComo);   // chat-1: ¿le escribió su profesor?
  const misExtras=useExtras(), extras=verComo?verComo.extras:(esAlumno?misExtras:[]);
  // niveles-1 (10-dic-2026): el profesor ve sólo lo de su límite (si el administrador le puso uno); el alumno, las series de la Práctica guiada de su nivel.
  const miLimite=useLimite(), miNivel=useNivel();
  const limite=verComo?(verComo.limite||null):(vista==="profesor"?miLimite:null);
  const seriesNivel=verComo?(verComo.series||null):(esAlumno&&miNivel?miNivel.series:null);
  const [preset,setPreset]=useState(null);
  const[tabPedida,setTab]=useState(esAlumno?"inicio":"codigo");
  const tab=tabSegura(vista,tabPedida,{desdeTarea:!!preset,extras,limite});   // un alumno nunca llega a una pestaña que no le toca
  // Profesor y administrador: la franja de arriba ofrece sus salas (Practicar · Mis alumnos · Administración); «Practicar» vuelve a donde se estaba.
  const ultimaPractica=useRef("codigo");
  useEffect(()=>{ if(salaDe(tab)==="practicar"&&tab!=="inicio") ultimaPractica.current=tab; },[tab]);
  const irASala=(sala)=>setTab(sala==="practicar"?ultimaPractica.current:TAB_DE_SALA[sala]);
  const verComoAlumno=(a)=>{ setVerComo({...a,vista:"alumno",volverA:"alumnos"}); setPreset(null); setTab("inicio"); };
  // Los botones grandes del administrador: ver todo como un alumno cualquiera (con el perfil que se elija) o como un profesor (vista previa: nada se guarda).
  // niveles-1: «como alumno» arranca en Principiante y la franja deja pasar a Intermedio o Avanzado (lo que ve con el paquete de cada nivel); «como profesor», sin límite
  // o con el de un profesor puntual (Administración → Profesores).
  const comoNivel=(n,volverA)=>{ const N=niveles(), c=window.__NIVELES_CFG||null; return {vista:"alumno",nombre:"un alumno",nivel:n,perfil:N?N.etiquetaNivel(n):n,extras:N?N.extrasDe(n,[],c):[],series:N?N.seriesDe(n,c):null,generico:true,volverA}; };
  const verComoRol=(r,extra={})=>{ setVerComo(r==="alumno"?comoNivel(extra.nivel||"inicial",extra.volverA||"admin"):{vista:"profesor",nombre:extra.nombre||"un profesor",perfil:extra.limite?"con límite":"",limite:extra.limite||null,previa:true,volverA:extra.volverA||"admin"}); setPreset(null); setTab(r==="alumno"?"inicio":ultimaPractica.current); };
  const salirDeVerComo=()=>{ setTab(verComo.volverA||"alumnos"); setVerComo(null); };
  const botonesVerComo=(g)=><BotonesVerComo grande={g} alumno={()=>verComoRol("alumno")} profesor={()=>verComoRol("profesor")}/>;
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

  const ESTUDIO=[
    {id:"codigo",label:"El Código",icon:"◐"},
    {id:"teoria",label:"Teoría",icon:"♩"},
    {id:"bandoneon",label:"Bandoneón",icon:"♬"},
    {id:"ejecucion",label:"Ejecución",icon:"▣"},
    {id:"guiada",label:"Práctica guiada",icon:"◉"},
    {id:"cancion",label:"Canciones",icon:"♫"},
    {id:"calibrar",label:"Calibrar bandoneón",icon:"🎛"},
    {id:"afinador",label:"Afinar lengüetas",icon:"🎯"},
    {id:"mensajes",label:"Mensajes",icon:"💬"},
    {id:"entrenador",label:"Entrenador",icon:"◎"},
    {id:"acordeon",label:"Acordeón",icon:"▥"},
    window.__ALUMNO ? {id:"tareas",label:"Mis tareas",icon:"✎"} : {id:"organizador",label:"Organizador",icon:"▦"},
  ];
  const HERRAMIENTAS=[
    {id:"chord",label:"Acorde",icon:"♪"},
    {id:"prog",label:"Progresión",icon:"→"},
    {id:"biblioteca",label:"Biblioteca",icon:"▤"},
    {id:"circle",label:"Quintas",icon:"○"},
    {id:"colors",label:"Colores",icon:"●"},
    {id:"modos",label:"Modos",icon:"≋"},
  ];
  const TABS=[...ESTUDIO.map(t=>({...t,grupo:"estudio"})),...HERRAMIENTAS.map(t=>({...t,grupo:"herr"}))];
  // Etapa 6: una tarea abre ESE ejercicio (Práctica guiada) o ESA canción; al terminarla se marca hecha en Mis tareas
  const [pedidoGuiada,setPedidoGuiada]=useState(null), [pedidoCancion,setPedidoCancion]=useState(null), [pedidoAcordeon,setPedidoAcordeon]=useState(null);
  // acordeon-4: de Canciones al acordeón con la misma canción y parte (sólo si puede ver la pestaña Acordeón)
  const alAcordeon=puedeVerTab(vista,"acordeon",{extras,limite})?(p)=>{ setPedidoAcordeon({...p,nonce:Date.now()}); setTab("acordeon"); }:null;
  const [calDesde,setCalDesde]=useState(null);   // calib-6: de dónde se abrió «Calibrar mi bandoneón» (volver ahí)
  const practicarGuiada=(p)=>{ setPedidoGuiada({...p,nonce:Date.now()}); setTab("guiada"); };
  const practicarCancion=(p)=>{ setPedidoCancion({...p,nonce:Date.now()}); setTab("cancion"); };
  const marcarHecha=(id)=>{ if(!id) return; try{ const k=CLAVES.hechas+(window.__USUARIO||""), h=JSON.parse(localStorage.getItem(k)||"{}"); if(!h[id]){ h[id]=true; localStorage.setItem(k,JSON.stringify(h)); } }catch(e){} };
  const practicar=(e)=>{ if(e.tipo==="cancion"){ practicarCancion({cancion:e.cancion,modo:e.modo,fuelle:e.fuelleCancion}); return; } setPreset({...e,nonce:Date.now()}); setTab("entrenador"); };

  const organizadorEl=<>
    <OrganizadorTab onProbar={practicar}/>
    <details style={{marginTop:22,background:"#101012",border:"1px solid #26262a",borderRadius:12,padding:"10px 14px"}}>
      <summary style={{cursor:"pointer",fontFamily:UI_FONT,fontSize:12,fontWeight:600,color:"#cfcfd4"}}>📚 Manual completo (solo para vos)</summary>
      <div style={{marginTop:14}}><ElCodigoTab completo/></div>
    </details>
  </>;

  return(
    <div className="min-h-screen text-gray-100 flex flex-col" style={{
      background:"linear-gradient(160deg,#09090a 0%,#0f0f10 55%,#111113 100%)",
      fontFamily:"'Crimson Text',Georgia,serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,400;0,600;1,400&family=Libre+Baskerville:wght@400;700&family=Inter:wght@400;500;600;700&display=swap');
        .glow-input:focus{outline:none;box-shadow:0 0 0 2px #e6e6e655}
        button{transition:background-color .15s,border-color .15s,color .15s,transform .12s,opacity .2s,box-shadow .15s,filter .15s}
        button:not(:disabled):hover{filter:brightness(1.14)}
        button:not(:disabled):active{transform:scale(.97)}
        button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #ececec;outline-offset:2px}
        button:disabled{opacity:.4;cursor:default}
        .nav-item{position:relative}
        .nav-item:hover{background:#141416}
        ::selection{background:#ececec;color:#0d0d0e}
        .stagger>*{animation:fadeUp 0.3s ease both}
        .stagger>*:nth-child(1){animation-delay:.03s}.stagger>*:nth-child(2){animation-delay:.08s}
        .stagger>*:nth-child(3){animation-delay:.13s}.stagger>*:nth-child(4){animation-delay:.18s}
        @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        ::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#2c2c30;border-radius:3px}::-webkit-scrollbar-thumb:hover{background:#3d3d42}
      `}</style>

      {verComo&&<BannerVerComo verComo={verComo} salir={salirDeVerComo} cambiarNivel={(n)=>setVerComo(v=>({...comoNivel(n,v.volverA)}))}/>}
      <Franja franja={FRANJA[vista]} salas={SALAS_DE[vista]} defs={SALAS} sala={salaDe(tab)} irASala={irASala} acciones={vista==="admin"&&botonesVerComo(false)}/>

      {/* ── HEADER ── */}
      <div className="px-4 md:px-6 py-3 flex items-center gap-4 flex-shrink-0"
        style={{borderBottom:"1px solid #1f1f22",background:"rgba(10,10,11,.88)",backdropFilter:"blur(10px)",position:"sticky",top:0,zIndex:30}}>
        {!esAlumno&&salaDe(tab)!=="admin"&&<button onClick={()=>setNavOpen(o=>!o)} aria-label="Menú"
          className={`${(tab==="bandoneon"||tab==="entrenador")?"":"md:hidden"} flex flex-col gap-1 p-2.5 rounded-lg flex-shrink-0`}
          style={{background:"#121214",border:"1px solid #2a2a2e"}}>
          <span className="block w-4 h-px" style={{background:"#a0a0a6"}}/>
          <span className="block w-4 h-px" style={{background:"#a0a0a6"}}/>
          <span className="block w-4 h-px" style={{background:"#a0a0a6"}}/>
        </button>}
        {esAlumno&&tab!=="inicio"&&<button onClick={()=>{setPreset(null);setTab("inicio");}} aria-label="Volver al inicio"
          style={{background:"#121214",border:"1px solid #2a2a2e",borderRadius:10,padding:"7px 12px",color:"#cfcfd4",fontFamily:UI_FONT,fontSize:12.5,fontWeight:600,cursor:"pointer"}}>‹ Inicio</button>}
        <div style={{lineHeight:1.15}}>
          <h1 style={{fontFamily:"'Libre Baskerville',serif",fontSize:19,fontWeight:700,letterSpacing:"0.2em",textTransform:"uppercase",color:"#ececec"}}>BandoMaps</h1>
        </div>
        <div className="ml-auto flex items-center gap-2" style={{fontFamily:UI_FONT,fontSize:12,color:"#9a9aa0",letterSpacing:"0.04em"}}>
          <span style={{opacity:.6}}>{TABS.find(t=>t.id===tab)?.icon}</span>
          <span style={{fontWeight:600,color:"#d6d6da"}}>{TABS.find(t=>t.id===tab)?.label||({admin:"Administración",avanzado:"Avanzado",alumnos:"Mis alumnos",habilitaciones:"Habilitaciones",profesores:"Profesores",niveles:"Niveles",estadisticas:"Estadísticas",contenido:"Contenido"}[tab]||"")}</span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">

        {/* ── SIDEBAR VERTICAL ── */}
        {!esAlumno&&salaDe(tab)!=="admin"&&<div className={`flex-shrink-0 transition-all duration-200 ${navOpen?"w-52":((tab==="bandoneon"||tab==="entrenador")?"w-0 overflow-hidden":"w-0 overflow-hidden md:w-52")}`}
          style={{background:"#0b0b0c",borderRight:"1px solid #1f1f22"}}>
          <nav className="py-4 px-3 w-52">
            {[["estudio","Estudio","empezá por acá"],["herr","Herramientas","consulta y práctica libre"]].map(([g,tit,sub],gi)=>(
              <div key={g} style={{marginTop:gi?18:0,paddingTop:gi?14:0,borderTop:gi?"1px solid #1f1f22":"none"}}>
                <p style={{...uiLabel,padding:"0 10px",fontSize:9.5,color:g==="estudio"?"#cfcfd4":"#6a6a70"}}>{tit}</p>
                <p style={{fontFamily:UI_FONT,fontSize:10,color:"#5a5a60",padding:"0 10px 8px",margin:0}}>{sub}</p>
                <div className="space-y-0.5">
                  {TABS.filter(t=>t.grupo===g&&puedeVerTab(vista,t.id,{extras,limite})).map((t,k)=>{
                    const act=tab===t.id;
                    return(
                      <button key={t.id}
                        onClick={()=>{setTab(t.id);setNavOpen(false);}}
                        className="nav-item w-full text-left px-3 py-2.5 rounded-lg flex items-center gap-3"
                        style={{
                          fontFamily:UI_FONT,fontSize:g==="estudio"?14:13,letterSpacing:"0.01em",
                          background:act?"#17171a":"transparent",
                          color:act?"#f0f0f2":(g==="estudio"?"#a8a8ae":"#7d7d84"),
                          fontWeight:act||g==="estudio"?600:500,
                          boxShadow:act?"inset 2px 0 0 #ececec":"none",
                        }}>
                        {g==="estudio"
                          ? <span style={{width:20,height:20,borderRadius:"50%",border:`1.5px solid ${act?"#ececec":"#4a4a50"}`,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:10.5,fontWeight:800,flexShrink:0}}>{k+1}</span>
                          : <span style={{width:20,textAlign:"center",fontSize:14,opacity:act?1:.55,flexShrink:0}}>{t.icon}</span>}
                        <span>{t.label}</span>
                        {EN_DESARROLLO.includes(t.id)&&<span className="en-desarrollo" role="img" aria-label="en desarrollo" title="En desarrollo: un alumno no la ve si no se la habilitan" style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:"#c9a227",flexShrink:0}}/>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="leyenda-desarrollo" style={{fontFamily:UI_FONT,fontSize:11,color:"#6a6a70",margin:"10px 12px 4px",lineHeight:1.4}}><span style={{display:"inline-block",width:6,height:6,borderRadius:"50%",background:"#c9a227",marginRight:6}}/>en desarrollo: el alumno no lo ve si no se lo habilitan</p>
          </nav>
        </div>}

        {/* ── CONTENIDO PRINCIPAL ── */}
        <div className="flex-1 overflow-y-auto">
          <div className={`${(tab==="bandoneon"||tab==="entrenador")?"max-w-[1700px]":tab==="codigo"?"max-w-3xl":(tab==="organizador"||tab==="tareas"||tab==="alumnos"||tab==="habilitaciones"||tab==="profesores"||tab==="niveles"||tab==="estadisticas"||tab==="contenido")?"max-w-4xl":"max-w-2xl"} mx-auto ${(tab==="bandoneon"||tab==="entrenador")?"px-2 py-4 md:px-5 md:py-6":"px-3 py-4 md:px-8 md:py-8"}`}>

            <Diferida key={tab}>
            {/* ══ INICIO DEL ALUMNO (lanzamiento básico) ══ */}
            {tab==="inicio"&&<InicioAlumno irA={setTab} sinLeer={sinLeerMsg} principales={INICIO_ALUMNO} consulta={CONSULTA_ALUMNO} extras={herramientasDelInicio(extras)} nombre={verComo?"":(window.__USUARIO||"")} nivel={verComo?(verComo.nivel?verComo.perfil:""):(miNivel&&niveles()&&niveles().nivelValido(miNivel.id)?niveles().etiquetaNivel(miNivel.id):"")}/>}

            {/* ══ ADMINISTRACIÓN (sólo administrador) ══ */}
            {tab==="admin"&&<AdministracionTab irA={setTab} acciones={botonesVerComo(true)}/>}
            {tab==="avanzado"&&<AvanzadoTab irA={setTab}/>}
            {tab==="habilitaciones"&&<HabilitacionesTab/>}
            {tab==="profesores"&&<ProfesoresTab verComoProfesor={(p)=>verComoRol("profesor",{...p,volverA:"profesores"})}/>}
            {tab==="niveles"&&<NivelesTab verComoNivel={(n)=>verComoRol("alumno",{nivel:n,volverA:"niveles"})}/>}
            {tab==="estadisticas"&&<EstadisticasTab alcance="todos"/>}
            {tab==="contenido"&&<ContenidoTab/>}
            {tab==="alumnos"&&!window.__ALUMNO&&<MisAlumnosTab verComo={verComoAlumno} verComoNivel={(n)=>verComoRol("alumno",{nivel:n,volverA:"alumnos"})} organizador={organizadorEl} avance={<EstadisticasTab alcance={vistaDe(window.__ROL)==="admin"?"todos":"mios"}/>} previa={!!(verComo&&verComo.previa)}/>}

            {/* ══ EL CÓDIGO ══ */}
            {tab==="codigo"&&<ElCodigoTab irA={setTab}/>}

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
                  <h2 className="text-xl font-bold mb-1" style={{fontFamily:"'Libre Baskerville',serif"}}>
                    <span style={{color:"#e6e6e6"}}>🎵 Bandoneón</span>
                    <span className="text-gray-500 text-sm font-normal ml-2 italic">Rheinische · 71 botones</span>
                  </h2>
                  <p className="text-xs text-gray-500">Tocá los botones para escuchar. Con Marcar elegís notas sobre el teclado para armar un acorde y oírlo completo.</p>
                </div>
                <BandoneonTab/>
              </div>
            )}

            {/* ══ EJECUCIÓN (pantalla completa) ══ */}
            {tab==="ejecucion"&&<EjecucionTab onSalir={()=>setTab("bandoneon")}/>}

            {/* ══ PRÁCTICA GUIADA (experimental, pantalla completa) ══ */}
            {tab==="guiada"&&<PracticaGuiadaTab seriesNivel={seriesNivel} pedido={pedidoGuiada} onTerminada={marcarHecha} onVolverTareas={()=>{ setPedidoGuiada(null); setTab("tareas"); }} onSalir={()=>{ const v=!!pedidoGuiada; setPedidoGuiada(null); setTab(v?"tareas":(esAlumno?"inicio":"bandoneon")); }}/>}
            {tab==="cancion"&&<PracticaCancionTab onAcordeon={alAcordeon} onCalibrar={()=>{ setCalDesde("cancion"); setTab("calibrar"); }} pedido={pedidoCancion} onTerminada={marcarHecha} onVolverTareas={()=>{ setPedidoCancion(null); setTab("tareas"); }} onSalir={()=>{ const v=!!pedidoCancion; setPedidoCancion(null); setTab(v?"tareas":(esAlumno?"inicio":"bandoneon")); }}/>}
            {tab==="afinador"&&<AfinadorTab/>}
            {tab==="mensajes"&&<MensajesTab previa={!!verComo} comoAlumno={!!verComo&&esAlumno} onSalir={()=>setTab(esAlumno?"inicio":"cancion")}/>}
            {tab==="calibrar"&&<CalibrarTab onSalir={()=>{ const d=calDesde; setCalDesde(null); setTab(d==="cancion"?"cancion":(esAlumno?"inicio":"bandoneon")); }}/>}
            {tab==="acordeon"&&<AcordeonTab previa={!!verComo} pedido={pedidoAcordeon} onBandoneon={pedidoAcordeon?(()=>{ setPedidoAcordeon(null); setTab("cancion"); }):null}/>}

            {/* ══ ENTRENADOR ══ */}
            {tab==="entrenador"&&<EntrenadorTab preset={preset} modos={modosDelEntrenador(vista,extras,preset&&preset.tipo,limite)}/>}
            {tab==="organizador"&&!window.__ALUMNO&&organizadorEl}
            {tab==="tareas"&&<MisTareasTab onPracticar={practicar} onGuiada={practicarGuiada} onCancion={practicarCancion}/>}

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
      <div className="border-t border-gray-800 px-4 py-2 text-center flex-shrink-0">
        <p className="text-xs text-gray-700 italic">
          BandoMaps · Sistema de color tonal ·{" "}
          <button onClick={()=>{setAvisoManual(true);setAviso(true);}} style={{background:"none",border:"none",padding:0,color:"#8a8a90",textDecoration:"underline",cursor:"pointer",fontStyle:"italic",fontSize:"inherit",fontFamily:"inherit"}}>Importante: antes de empezar</button>
        </p>
      </div>
    </div>
  );
}
