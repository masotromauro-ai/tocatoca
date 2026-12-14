// El Organizador: guardado y rótulos de los ejercicios. (restos-1, 14-dic-2026: se sacó el registro de ingresos por Apps Script, de antes de Firebase.)

import { calcAcorde } from "../../shared/bandoneon/acorde.js";
import { CHROMATIC, buildScale, nombreLat, noteIdx } from "../../shared/teoria/notas.js";
import { inpS } from "../../shared/ui/tema.js";
import { ESC_ENT, rutaEscala } from "../../shared/bandoneon/camino.js";
import { ACORDE_INI } from "../../shared/bandoneon/acordes-base.js";
import { CROM_SIMPLE, GRADO_LABEL } from "../../shared/teoria/etiquetas.js";
import { CLAVES } from "../../shared/claves.js";

// ═══════════════════════════════════════════════════════════════════════════
// ─── ORGANIZADOR DE CLASES (solo profesor) y MIS TAREAS (alumnos) ────────────
// Cada ejercicio de escala viaja COMPLETO: camino, octavas, frecuencias y digitación.
// Los datos se descargan como "clases.json" (Mis tareas los lee de la raíz del sitio) hasta que las tareas pasen a la base (`clases/`, BASE.md).
// ═══════════════════════════════════════════════════════════════════════════
export const ORG_KEY = CLAVES.org;

export const idn = ()=>Math.random().toString(36).slice(2,8);

export const cargarOrg = ()=>{ try{ const j=JSON.parse(localStorage.getItem(ORG_KEY)||"null"); if(j&&Array.isArray(j.clases)) return {alumnos:j.alumnos||[],clases:j.clases,asign:j.asign||{},usuarios:j.usuarios||[]}; }catch(e){} return {alumnos:[],clases:[],asign:{},usuarios:[]}; };

// mandos-1 (10-dic-2026, Mauro: «la mayoría de los profesores preferirán indicar ejercicios solo abriendo o solo cerrando»): la tarea de canción dice también el fuelle.
export const FUELLE_CANCION = [["auto","Fuelle: abrir y cerrar (automático)"],["abre","Fuelle: sólo abriendo"],["cierra","Fuelle: sólo cerrando"]];
export const EJ_NUEVO = {cancion:"",modo:"espera",fuelleCancion:"auto",tipo:"escala",root:"C",escala:"mayor",mano:"der",dir:"sube",fuelle:"abre",modoEj:"ver",inicio:-1,dedos:[],ac:ACORDE_INI,texto:"",indic:""};

export const Sel = ({v,set,opts,w})=>(<select style={{...inpS,width:w}} value={v} onChange={e=>set(e.target.value)}>{opts.map(o=>(<option key={String(o[0])} value={o[0]}>{o[1]}</option>))}</select>);

export const OPT_MANO=[["der","Mano derecha"],["izq","Mano izquierda"]], OPT_DIR=[["sube","Sube"],["baja","Baja"]], OPT_FUELLE=[["abre","Abriendo"],["cierra","Cerrando"]], OPT_MODO=[["ver","Ver la escala"],["practica","Practicar"]];

export const DEDO_OPC=[["","—"],["1","1"],["2","2"],["3","3"],["4","4"],["1/2","1 o 2"],["2/3","2 o 3"],["3/4","3 o 4"]];

export const fmtHz = (h)=>h.toFixed(2).replace(".",",");

// Camino completo de una escala sobre el teclado del profesor: función, nota con octava, frecuencia y tecla.
export function rutaDeEjercicio(e, btns){
  const esc=ESC_ENT.find(x=>x.id===e.escala)||ESC_ENT[0];
  const ivs=(e.escala==="menorM"&&e.dir==="baja")?ESC_ENT[1].ivs:esc.ivs;
  const root=e.root||"C", rootPc=noteIdx(root), dir=e.dir==="baja"?"baja":"sube";
  const manoBtns=e.mano==="izq"?btns.left:btns.right;
  const r=rutaEscala(manoBtns,e.fuelle==="cierra"?"cierra":"abre",rootPc,ivs,dir,e.inicio===undefined?-1:e.inicio);
  const nom={}; buildScale(root,ivs).forEach(n=>{ nom[noteIdx(n)]=nombreLat(n); });
  const nombreDe=(it)=>(nom[it.pc]||CROM_SIMPLE[CHROMATIC[it.pc]])+it.oct;
  const n=ivs.length;
  const pasos=r.route.map((st,i)=>{
    const esOct=r.route.length===n+1&&(dir!=="baja"?i===n:i===0);
    const it=st.item;
    return {g:esOct?"8":GRADO_LABEL[ivs[st.deg]],pc:it.pc,n:nombreDe(it),hz:Math.round(440*Math.pow(2,(it.midi-69)/12)*100)/100,b:it.b.id};
  });
  return {pasos,inicios:r.tonics.map(nombreDe),faltan:r.missing.map(pc=>nom[pc]||CROM_SIMPLE[CHROMATIC[pc]]),usado:r.startUsed};
}

export function descEj(e){
  if(e.tipo==="escala"){
    const esc=ESC_ENT.find(x=>x.id===e.escala)||ESC_ENT[0];
    const nom = esc.id==="crom" ? `Escala cromática desde ${nombreLat(e.root||"C")}` : `Escala de ${nombreLat(e.root||"C")} ${esc.nombre.toLowerCase()}`;
    const desde = e.ruta&&e.ruta[0] ? ` · desde ${e.ruta[0].n}` : "";
    return `${nom}${desde} · ${e.mano==="izq"?"mano izquierda":"mano derecha"} · ${e.dir==="baja"?"baja":"sube"} · ${e.fuelle==="cierra"?"cerrando":"abriendo"}${e.modoEj==="practica"?" · practicar":""}`;
  }
  if(e.tipo==="acorde") return `Acorde ${calcAcorde({...ACORDE_INI,...(e.ac||{})},false).name} · ${e.fuelle==="cierra"?"cerrando":"abriendo"}`;
  if(e.tipo==="cancion") return `Canción «${e.cancionTitulo||e.cancion}» · ${({ver:"para escuchar",espera:"esperando cada nota",ritmo:"a tiempo"})[e.modo]||"esperando cada nota"}${e.fuelleCancion==="abre"?" · sólo abriendo":e.fuelleCancion==="cierra"?" · sólo cerrando":""}`;
  return e.texto||"Tarea";
}
