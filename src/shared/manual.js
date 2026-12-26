// manual-1 (26-dic-2026, Mauro: «un breve manual de explicación de cómo se pretende que funcione cada parte de la aplicación y cómo se gestionan los alumnos»): el texto del manual de
// Administración → Manual. Datos puros; lo dibuja features/administracion/ManualTab.jsx.
// Qué hace cada parte de la app NO se escribe acá: sale de explicaciones.js (la misma «i» de cada botón), para que no haya dos versiones.
// Si cambia cómo se hace algo de esto, cambia el manual (y su línea en public/idioma/en.js) en la misma tanda. `ir`: [pestaña o dirección, rótulo del botón].
export const MANUAL = [
  { id: "idea", titulo: "La idea", parrafos: [
    "El alumno entra y practica con un solo toque. Lo demás está en «Explorar», para cuando tenga curiosidad.",
    "El equipo decide qué ve cada uno: se empieza con poco y se le suma a medida que avanza.",
    "El profesor acompaña: deja tareas, mira cuánto practica y conversa con su alumno.",
  ] },
  { id: "nuevo", titulo: "Recibir a un alumno nuevo", pasos: [
    "Puede llegar solo: prueba el sitio sin cuenta y pide ser alumno. Aparece en Personas, en «Piden entrar».",
    "Ahí podés escribirle, elegirle un profesor y aprobarlo. Mientras espera, puede seguir probando.",
    "O lo invitás vos o su profesor, con «Invitar a un alumno». Hay que avisarle: la invitación no manda ningún mensaje.",
    "Abrí al alumno y revisá su nivel: Principiante, Intermedio o Avanzado. Sin nivel, ve lo de Principiante.",
  ], ir: ["alumnos", "Ir a Personas"] },
  { id: "lista", titulo: "Elegir qué puede usar", pasos: [
    "En Niveles se tilda lo que viene de entrada, para todos los alumnos o para un nivel.",
    "En la página del alumno, en «Herramientas», está la misma lista ya tildada. Ahí le agregás o le quitás cosas a él solo.",
    "Tocá «Guardar». El cambio vale al instante.",
    "Con «Ver como este alumno» mirás el sitio como lo ve él. Mirando así no se guarda nada.",
  ], ir: ["niveles", "Ir a Niveles"] },
  { id: "clases", titulo: "Dejar tareas", pasos: [
    "En Personas, «Clases y tareas», creá una clase, elegí para quién es y agregale ejercicios o canciones.",
    "Se guarda sola. El alumno la encuentra en «Mis tareas».",
    "Una tarea se abre siempre, aunque ese ejercicio no esté tildado en su lista.",
    "Cuando la termina queda marcada, y lo ves en la misma clase.",
  ], ir: ["clases", "Ir a Clases y tareas"] },
  { id: "seguir", titulo: "Seguir a cada alumno", pasos: [
    "En Personas, cada tarjeta dice cuándo practicó, cuánto esta semana y si hay algo para mirar.",
    "Al abrirlo, «Cómo viene» muestra su avance y qué conviene proponerle.",
    "«Conversación» es el chat con él. Lo leen el alumno, su profesor y los administradores.",
    "Si deja de venir, se puede suspender su cuenta en Cuentas. No se borra nada y se puede reactivar.",
  ], ir: ["estadisticas", "Ver las estadísticas"] },
  { id: "profesores", titulo: "Los profesores", pasos: [
    "Cada profesor ve sólo a sus alumnos. El profesor de cada uno se elige arriba, en la página del alumno.",
    "En Personas, «Profesores», podés ponerle un límite: qué herramientas usa y puede dar. Sin límite, puede dar todas.",
    "Si quiere dar algo fuera de su límite, te llega un pedido a Habilitaciones. Hasta que lo apruebes, el alumno no lo ve.",
  ], ir: ["habilitaciones", "Ver los pedidos"] },
  { id: "iconos", titulo: "Los dos íconos en tu teléfono", pasos: [
    "Podés tener dos íconos: uno rojo que abre como alumno y uno azul que abre como administrador.",
    "En Safari, abrí la dirección de BandoMaps terminada en /alumno.html. Ahí están los pasos para agregarlo.",
    "Hacé lo mismo con /administrador.html para el otro.",
    "En los dos entrás con tu misma cuenta, la primera vez. Después abren solos.",
  ] },
  { id: "canciones", titulo: "Las canciones", pasos: [
    "Una canción nueva es privada: la ven quien la cargó y los administradores.",
    "En Contenido decidís con qué personas se comparte, o si la ven todos.",
    "Antes de compartirla o publicarla, comprobá que haya permiso para usarla.",
  ], ir: ["contenido", "Ir a Contenido"] },
];

/** Quién puede hacer qué: [qué, administrador, profesor]. */
export const QUIEN = [
  ["Aprobar a quien pide entrar", "Sí", "No"],
  ["Invitar alumnos", "Sí", "Sí, los suyos"],
  ["Elegir el profesor de un alumno", "Sí", "No"],
  ["Cambiar el nivel de un alumno", "Sí", "A los suyos"],
  ["Tildar lo que viene en cada nivel", "Sí", "No"],
  ["Tildar lo que usa un alumno", "Sí", "A los suyos"],
  ["Dejar tareas y ver el avance", "A todos", "A los suyos"],
  ["Compartir o publicar canciones", "Sí", "No"],
  ["Suspender una cuenta", "Sí", "No"],
];
