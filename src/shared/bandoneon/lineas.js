// Las líneas del teclado: filas (arcos), diagonales, octavas y «misma nota». Lógica pura.
// La usan el Entrenador (panel Líneas) y la Práctica guiada.

import { CHROMATIC, nombreLat } from "../teoria/notas.js";
import { itemsMano } from "./tablas.js";

export const LIN_COLS=["#f2f2f2","#7fb3d5","#e6b17e","#a3d9a5","#d7a3d9","#e3dc7a","#f08a8a","#8fd9d2","#aab0ff"];

const LIN_FILAS={L:[[1,5],[6,12],[13,18],[19,25],[26,33]],R:[[1,4],[5,9],[10,15],[16,22],[23,30],[31,38]]};

export const LIN_TIPOS=[["filas","Filas (arcos)"],["diagAbj","Diagonales ↘"],["diagArr","Diagonales ↙"],["octavas","Por octava"],["nombre","Misma nota"]];

export const LIN_TEXTO={
  filas:"Las filas son los arcos de botones: seis en la mano derecha y cinco en la izquierda. Cada fila se cuenta de izquierda a derecha.",
  diagAbj:"Cada botón tiene un vecino abajo y a la derecha: seguirlo arma una diagonal ↘. Se cuenta de arriba hacia abajo.",
  diagArr:"Cada botón tiene un vecino abajo y a la izquierda: seguirlo arma una diagonal ↙. Se cuenta de arriba hacia abajo.",
  octavas:"Agrupa los botones por octava, según el fuelle elegido. Se cuenta de la nota más grave a la más aguda.",
  nombre:"Junta todos los botones que dan la misma nota, según el fuelle elegido. Se cuenta del más grave al más agudo.",
};

export function lineasDe(h,btns,tipo,bellows){
  if(!btns.length) return [];
  const by=Object.fromEntries(btns.map(b=>[b.id,b]));
  const filas=(LIN_FILAS[h]||[]).map(([a,b])=>{ const ids=[]; for(let n=a;n<=b;n++){ const id=h+String(n).padStart(2,"0"); if(by[id]) ids.push(id); } return ids.sort((p,q)=>by[p].x-by[q].x); }).filter(r=>r.length);
  if(tipo==="filas") return filas.map((ids,i)=>({nombre:"Fila "+(i+1),ids}));
  if(tipo==="diagAbj"||tipo==="diagArr"){
    const sg=tipo==="diagAbj"?1:-1, nxt={};
    for(let r=0;r<filas.length-1;r++) for(const a of filas[r]){
      const c=filas[r+1].filter(b=>{ const dx=sg*(by[b].x-by[a].x); return dx>=10&&dx<=85&&by[b].y>by[a].y; });
      if(c.length) nxt[a]=c.reduce((m,b)=>Math.abs(by[b].x-by[a].x)<Math.abs(by[m].x-by[a].x)?b:m);
    }
    const tiene=new Set(Object.values(nxt)), out=[];
    filas.flat().forEach(a=>{ if(!tiene.has(a)){ const l=[a]; while(nxt[l[l.length-1]]) l.push(nxt[l[l.length-1]]); out.push(l); } });
    const mx=l=>l.reduce((t,id)=>t+by[id].x,0)/l.length;
    return out.sort((p,q)=>mx(p)-mx(q)).map((ids,i)=>({nombre:"Diagonal "+(i+1),ids}));
  }
  const its=itemsMano(btns,bellows).sort((p,q)=>p.midi-q.midi||p.b.x-q.b.x), g={};
  its.forEach(it=>{ const k=tipo==="octavas"?it.oct:it.pc; (g[k]=g[k]||[]).push(it.b.id); });
  return Object.keys(g).map(Number).sort((a,b)=>a-b).map(k=>({nombre:tipo==="octavas"?"Octava "+k:nombreLat(CHROMATIC[k]),ids:g[k]}));
}
