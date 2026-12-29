// catalogo-1 (interfaz-1, 22-dic-2026, Mauro: «una armonización de los contenidos y las presentaciones… para que tengan coherencia»): cómo se llama, qué ícono
// lleva y qué hace cada pestaña, UNA sola vez, y en qué grupo va. Lo usan el menú lateral, «Explorar» (el del alumno y el del equipo) y el título de arriba.
// Quién VE cada una lo sigue diciendo shared/roles.js. Datos puros, sin React.
export const PESTANAS = {
  inicio: { label: "Inicio", icon: "⌂" },
  explorar: { label: "Explorar", icon: "✦" },
  guiada: { label: "Práctica guiada", icon: "◉", texto: "Los botones se iluminan y los seguís de a uno." },
  cancion: { label: "Canciones", icon: "♫", texto: "Las notas caen hasta el botón que hay que tocar." },
  tareas: { label: "Mis tareas", icon: "✎", texto: "Lo que te dejó tu profesor." },
  mensajes: { label: "Mensajes", icon: "💬", texto: "Escribile a tu profesor." },
  entrenador: { label: "Entrenador", icon: "◎", texto: "Escalas, notas y acordes, con respuesta al instante." },
  acordeon: { label: "Acordeón", icon: "▥", texto: "Las mismas prácticas, en un acordeón a piano." },
  bandoneon: { label: "Bandoneón", icon: "♬", texto: "El teclado entero, para tocar y marcar acordes." },
  ejecucion: { label: "Ejecución", icon: "▣", texto: "El teclado a tamaño real, para apoyar los dedos." },
  inclinado: { label: "Dos manos en tablet", icon: "👐", texto: "Los dos teclados inclinados, para tocar con las dos manos." },
  colors: { label: "Colores", icon: "●", texto: "Cada nota tiene su color: el mapa completo." },
  circle: { label: "Quintas", icon: "○", texto: "El círculo de quintas y las tonalidades." },
  codigo: { label: "El Código", icon: "◐", texto: "De dónde salen los doce colores y cómo se usan." },
  teoria: { label: "Teoría", icon: "♩", texto: "Lo básico de la música, paso a paso." },
  modos: { label: "Modos", icon: "≋", texto: "Los modos de la escala, comparados." },
  chord: { label: "Acorde", icon: "♪", texto: "Qué notas lleva un acorde y qué función cumple." },
  prog: { label: "Progresión", icon: "→", texto: "Analizar una secuencia de acordes." },
  biblioteca: { label: "Biblioteca", icon: "▤", texto: "Progresiones de tango y de jazz." },
  calibrar: { label: "Calibrar mi bandoneón", icon: "🎛", texto: "Para que el micrófono reconozca tu instrumento." },
  afinador: { label: "Afinar lengüetas", icon: "🎯", texto: "Escucha las dos lengüetas y dice cuál corregir." },
  alumnos: { label: "Mis alumnos", icon: "☰" }, clases: { label: "Clases y tareas", icon: "▦" },
  admin: { label: "Administración", icon: "★" }, manual: { label: "Manual", icon: "📖" }, avanzado: { label: "Avanzado", icon: "⚙" }, habilitaciones: { label: "Habilitaciones", icon: "✔" },
  desarrollo: { label: "Desarrollo", icon: "🛠" }, profesores: { label: "Profesores", icon: "🎓" }, niveles: { label: "Niveles", icon: "🪜" }, estadisticas: { label: "Estadísticas", icon: "📈" }, contenido: { label: "Contenido", icon: "♫" },
};
/** Los cuatro grupos, en el orden en que se aprende: primero se toca, después se entiende. */
export const GRUPOS = [
  { id: "practicar", titulo: "Practicar", texto: "Tocar, desde el primer minuto.", color: "#2dd4bf", tabs: ["guiada", "cancion", "entrenador", "acordeon", "bandoneon", "ejecucion", "inclinado"] },
  { id: "fundamentos", titulo: "Entender la música", texto: "Los fundamentos: colores, escalas y tonalidades.", color: "#a78bfa", tabs: ["colors", "circle", "codigo", "teoria", "modos"] },
  { id: "armonia", titulo: "Acordes y armonía", texto: "Para acompañar, analizar e improvisar.", color: "#f2b56b", tabs: ["chord", "prog", "biblioteca"] },
  { id: "instrumento", titulo: "Mi instrumento", texto: "Ajustar la app a tu bandoneón.", color: "#4dd0e1", tabs: ["calibrar", "afinador"] },
];
/** Los grupos con las pestañas que pasan `ve(id)`; un grupo vacío no se muestra. */
export const gruposPara = (ve) => GRUPOS.map((g) => ({ ...g, tabs: g.tabs.filter(ve) })).filter((g) => g.tabs.length);
