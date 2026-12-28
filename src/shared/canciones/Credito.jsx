// credito-1 (28-dic-2026) — de quién es la canción y de dónde sale, en ⚙ de Canciones. Un enlace escrito en el crédito (las clases de quien hizo el arreglo) se puede tocar.
// «Borrador a corregir» lo dicen sólo las que trae el sitio: lo que carga una persona es suyo.
export function Credito({ c }) {
  const partes = String(c.credito || "").split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:)])/);
  return <>
    {c.origen === "base" && c.autor ? <b data-no-traducir style={{ color: "#d6d6da" }}>{c.autor}. </b> : null}
    {partes.map((x, i) => (i % 2 ? <a key={i} data-no-traducir href={x} target="_blank" rel="noopener noreferrer" style={{ color: "#ececec" }}>{x.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a> : c.origen === "base" ? <span key={i} data-no-traducir>{x}</span> : x))}
    {c.nota ? ` ${c.nota}` : ""}{c.origen === "base" ? null : <> <span>Borrador a corregir por el profesor.</span></>}
  </>;
}
