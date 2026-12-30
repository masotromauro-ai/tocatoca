// usePiden.js (30-dic-2026) — ¿hay alguien esperando que lo aprueben? El administrador ya no entra por Personas, así que la navegación se lo avisa con un punto.
// Lee sólo las fichas sin activar (suelen ser unas pocas), al abrir la app y al volver de Personas.
import { useEffect, useState } from "react";
import { pideEntrar } from "./Pedidos.jsx";

export function usePiden(activo, enPersonas) {
  const [hay, setHay] = useState(false);
  useEffect(() => {
    if (!activo || enPersonas) return undefined;
    let vivo = true, mirado = false;
    // El acceso a la base puede llegar después que la pantalla: «bm-hab» (Puerta.jsx) avisa; se lee una sola vez.
    const mirar = () => {
      const api = window.__HAB && window.__HAB.api; if (mirado || !api || !api.inactivos) return;
      mirado = true; api.inactivos().then((l) => { if (vivo) setHay(l.some(pideEntrar)); }).catch(() => {});
    };
    mirar(); window.addEventListener("bm-hab", mirar);
    return () => { vivo = false; window.removeEventListener("bm-hab", mirar); };
  }, [activo, enPersonas]);
  return activo && hay;
}
