// Clases y tareas: lo común a la pantalla del equipo y a la del alumno.

import { calcAcorde } from "../../shared/bandoneon/acorde.js";
import { CHROMATIC, buildScale, nombreLat, noteIdx } from "../../shared/teoria/notas.js";
import { inpS } from "../../shared/ui/tema.js";
import { ESC_ENT, rutaEscala } from "../../shared/bandoneon/camino.js";
import { ACORDE_INI } from "../../shared/bandoneon/acordes-base.js";
import { CROM_SIMPLE, GRADO_LABEL } from "../../shared/teoria/etiquetas.js";
import { CLAVES } from "../../shared/claves.js";

// Las clases viven en la base (`clases/`, public/cuenta/clases-datos.js) desde el 23-dic-2026: acá quedan las opciones del formulario, el camino de una escala y los rótulos.
export const idn = ()=>Math.random().toString(36).slice(2,8);

/** Las clases que este aparato guardó antes de la base (CLAVES.org): se ofrece traerlas UNA vez. null si no hay o si ya se decidió. No se borran. */
export const cargarOrg = ()=>{ try{ const j=JSON.parse(localStorage.getItem(CLAVES.org)||"null"); return j&&!j.pasado&&Array.isArray(j.clases)&&j.clases.length?j:null; }catch(e){ return null; } };
export const orgPasado = ()=>{ try{ localStorage.setItem(CLAVES.org,JSON.stringify({...JSON.parse(localStorage.getItem(CLAVES.org)),pasado:true})); }catch(e){} };

// mandos-1 (10-dic-2026, Mauro: «la mayoría de los profesores preferirán indicar ejercicios solo abriendo o solo cerrando»): la tarea de canción dice también el fuelle.
export const FUELLE_CANCION = [["auto","Abrir y cerrar"],["abre","Sólo abriendo"],["cierra","Sólo cerrando"]];
export const EJ_NUEVO = {cancion:"",modo:"espera",fuelleCancion:"auto",tipo:"escala",root:"C",escala:"mayor",mano:"der",dir:"sube",fuelle:"abre",inicio:-1,dedos:[],ac:ACORDE_INI,texto:"",indic:""};

export const Sel = ({v,set,opts,w,et})=>(<select aria-label={et} style={{...inpS,width:w,fontSize:16,minHeight:42}} value={v} onChange={e=>set(e.target.value)}>{opts.map(o=>(<option key={String(o[0])} value={o[0]}>{o[1]}</option>))}</select>);

export const OPT_MANO=[["der","Mano derecha"],["izq","Mano izquierda"]], OPT_DIR=[["sube","Sube"],["baja","Baja"]], OPT_FUELLE=[["abre","Abriendo"],["cierra","Cerrando"]];

export const DEDO_OPC=[["","—"],["1","1"],["2","2"],["3","3"],["4","4"],["1/2","1 o 2"],["2/3","2 o 3"],["3/4","3 o 4"]];

// Camino completo de una escala sobre el teclado del profesor: función, nota con octava y tecla.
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
    return {g:esOct?"8":GRADO_LABEL[ivs[st.deg]],pc:it.pc,n:nombreDe(it),b:it.b.id};
  });
  return {pasos,inicios:r.tonics.map(nombreDe),faltan:r.missing.map(pc=>nom[pc]||CROM_SIMPLE[CHROMATIC[pc]]),usado:r.startUsed};
}

export function descEj(e){
  if(e.tipo==="escala"){
    const esc=ESC_ENT.find(x=>x.id===e.escala)||ESC_ENT[0];
    const nom = esc.id==="crom" ? `Escala cromática desde ${nombreLat(e.root||"C")}` : `Escala de ${nombreLat(e.root||"C")} ${esc.nombre.toLowerCase()}`;
    const desde = e.ruta&&e.ruta[0] ? ` · desde ${e.ruta[0].n}` : "";
    return `${nom}${desde} · ${e.mano==="izq"?"mano izquierda":"mano derecha"} · ${e.dir==="baja"?"baja":"sube"} · ${e.fuelle==="cierra"?"cerrando":"abriendo"}`;
  }
  if(e.tipo==="acorde") return `Acorde ${calcAcorde({...ACORDE_INI,...(e.ac||{})},false).name} · ${e.fuelle==="cierra"?"cerrando":"abriendo"}`;
  if(e.tipo==="cancion") return `Canción «${e.cancionTitulo||e.cancion}» · ${({ver:"para escuchar",espera:"esperando cada nota",ritmo:"a tiempo"})[e.modo]||"esperando cada nota"}${e.fuelleCancion==="abre"?" · sólo abriendo":e.fuelleCancion==="cierra"?" · sólo cerrando":""}`;
  return e.texto||"Tarea";
}
