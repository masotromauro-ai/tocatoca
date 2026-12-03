// El cuadro de formas y las líneas.

import { useRef } from "react";
import { BTN_SIZE } from "../../../shared/bandoneon/layouts.js";

// ─── EJERCICIOS: ARMAR EL TECLADO · PONER LAS NOTAS ───────────────────────────
export const FORMA_TOL = 46, FORMA_GRID = 14;   // 46 ≈ un botón de margen (ver FORMA_NIVELES)

export const FORMA_NIVELES = [[46,"Flexible"],[32,"Normal"],[20,"Exigente"]];

// Empareja cada botón real con el círculo puesto más cercano (a menos de `tol` unidades, medio botón aprox.).
// Lo que queda sin pareja son círculos que sobran y botones que faltan.
export function matchForma(real, pts, tol=FORMA_TOL){
  const pares=[];
  real.forEach(b=>pts.forEach(q=>{ const d=Math.hypot(b.x-q.x,b.y-q.y); if(d<=tol) pares.push({d,b:b.id,p:q.id}); }));
  pares.sort((a,c)=>a.d-c.d);
  const okB=new Set(), okP=new Set();
  pares.forEach(q=>{ if(okB.has(q.b)||okP.has(q.p)) return; okB.add(q.b); okP.add(q.p); });
  return {okB, okP, extra:pts.filter(q=>!okP.has(q.id)).length, falta:real.filter(b=>!okB.has(b.id))};
}

// Tablero vacío: se toca para poner círculos, se toca un círculo para sacarlo y se arrastra para acomodarlo.
export function FormaCanvas({ real, pts, onChange, checked, reveal, grid, tol=FORMA_TOL, maxWidth, maxScale=3 }){
  const W = Math.max(...real.map(b=>b.x)) + BTN_SIZE + 16;
  const H = Math.max(...real.map(b=>b.y)) + BTN_SIZE + 20;
  const scale = Math.min(maxScale, (maxWidth||W)/W);
  const scaledW = Math.ceil(W*scale), scaledH = Math.ceil(H*scale);
  const boardRef = useRef(null), drag = useRef(null), suppress = useRef(false);
  const R = BTN_SIZE/2;
  const snapC = v => grid ? Math.round(v/FORMA_GRID)*FORMA_GRID : v;          // el imán actúa sobre el centro del círculo
  const place = (cx,cy)=>({ x:Math.min(Math.max(snapC(cx)-R,0),W-BTN_SIZE-4), y:Math.min(Math.max(snapC(cy)-R,0),H-BTN_SIZE-4) });
  const m = (checked||reveal) ? matchForma(real, pts, tol) : null;

  const onBoardClick = (e)=>{
    if(e.target!==e.currentTarget) return;
    const r=e.currentTarget.getBoundingClientRect(), kk=r.width/W;
    const pos=place((e.clientX-r.left)/kk-2, (e.clientY-r.top)/kk-2);
    if(pts.some(q=>Math.hypot(q.x-pos.x,q.y-pos.y)<BTN_SIZE*0.8)) return;      // no se montan unos sobre otros
    onChange([...pts,{id:1+Math.max(0,...pts.map(q=>q.id)),...pos}]);
  };
  const down = (e,q)=>{ suppress.current=false; try{ e.currentTarget.setPointerCapture(e.pointerId); }catch(_){}
    drag.current={id:q.id,sx:e.clientX,sy:e.clientY,ox:q.x,oy:q.y,moved:false}; };
  const move = (e,q)=>{ const d=drag.current; if(!d||d.id!==q.id) return;
    if(!d.moved && Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6) return;
    d.moved=true;
    const kk=boardRef.current.getBoundingClientRect().width/W;
    const pos=place(d.ox+R+(e.clientX-d.sx)/kk, d.oy+R+(e.clientY-d.sy)/kk);
    onChange(pts.map(z=>z.id===q.id?{...z,...pos}:z)); };
  const up = ()=>{ if(drag.current){ if(drag.current.moved) suppress.current=true; drag.current=null; } };
  const tap = (e,q)=>{ e.stopPropagation(); if(suppress.current){ suppress.current=false; return; } onChange(pts.filter(z=>z.id!==q.id)); };

  const fondo = "linear-gradient(145deg,#1d1d1d,#101010)";
  return (
    <div style={{width:"100%",overflow:"hidden"}}>
    <div style={{width:scaledW,height:scaledH,overflow:"hidden",flexShrink:0,margin:"0 auto"}}>
      <div ref={boardRef} onClick={onBoardClick} style={{
        position:"relative",width:W,height:H,boxSizing:"border-box",transform:`scale(${scale})`,transformOrigin:"top left",
        background: grid ? `radial-gradient(circle, rgba(255,255,255,.17) 1.4px, transparent 1.9px) -${FORMA_GRID/2}px -${FORMA_GRID/2}px / ${FORMA_GRID}px ${FORMA_GRID}px, ${fondo}` : fondo,
        border:"2px solid #3a3a3a",borderRadius:16,boxShadow:"0 8px 24px rgba(0,0,0,.7)",cursor:"crosshair"}}>
        {reveal && m && m.falta.map(b=>(
          <div key={"g"+b.id} style={{position:"absolute",left:b.x,top:b.y,width:BTN_SIZE,height:BTN_SIZE,borderRadius:"50%",border:"3px dashed #ffffffcc",pointerEvents:"none",boxShadow:"0 0 10px #ffffff55"}}/>
        ))}
        {pts.map(q=>{
          const ok = m ? m.okP.has(q.id) : null;
          return (
            <button key={q.id} onPointerDown={e=>down(e,q)} onPointerMove={e=>move(e,q)} onPointerUp={up} onPointerCancel={up} onClick={e=>tap(e,q)}
              style={{position:"absolute",left:q.x,top:q.y,width:BTN_SIZE,height:BTN_SIZE,borderRadius:"50%",padding:0,touchAction:"none",cursor:"grab",
                background:"#2a2a2a",display:"flex",alignItems:"center",justifyContent:"center",
                border: checked ? `3px solid ${ok?"#6b9c7c":"#b5564f"}` : "3px solid rgba(255,255,255,.6)",
                boxShadow: checked ? (ok?"0 0 10px #6b9c7caa":"0 0 10px #b5564faa") : "none"}}>
              {checked && <span style={{fontSize:14,color:"#fff",fontWeight:800}}>{ok?"✓":"✕"}</span>}
            </button>
          );
        })}
      </div>
    </div>
    </div>
  );
}

// ─── UBICAR LÍNEAS: hileras, diagonales y otros patrones para entender dónde está cada botón ───

// Las líneas del teclado (filas, diagonales, octavas, misma nota) viven en shared/bandoneon/lineas.js (las usan el Entrenador y la Práctica guiada); acá se reexportan.
export { LIN_COLS, LIN_TIPOS, LIN_TEXTO, lineasDe } from "../../../shared/bandoneon/lineas.js";
