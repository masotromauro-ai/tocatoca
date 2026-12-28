// integrante-1 (28-dic-2026): quién toca ahora en este aparato, si la cuenta la usan varias personas (public/cuenta/integrantes.js). Lo deja Puerta.jsx en window.__INTEGRANTE = { id, nombre, lugar, cambiar() };
// en una cuenta de una sola persona no existe y nada cambia. La app se vuelve a montar al cambiar de persona.
export const integrante = () => (typeof window !== "undefined" && window.__INTEGRANTE) || null;
/** Lo que queda en el teléfono (ajustes, por dónde iba, grabaciones) se guarda aparte para cada uno; el primero sigue con lo de siempre. */
export function sufijo() { const i = integrante(); return i && i.lugar ? "_" + i.lugar : ""; }
