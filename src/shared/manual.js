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
  { id: "instalar", titulo: "Instalar la app en el teléfono o la tablet", instalar: true },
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
    "Al abrirlo, «Cómo viene» muestra su avance, los compases que le cuestan y qué conviene proponerle.",
    "«Conversación» es el chat con él. Lo leen el alumno, su profesor y los administradores.",
    "Una cuenta puede tener hasta cinco integrantes, por ejemplo una familia. Los suma quien usa la cuenta, desde el botón redondo de arriba, y al abrir la app pregunta quién toca.",
    "Cada integrante es un alumno más: tiene su profesor, sus clases, su nivel y su avance. En Personas aparece por separado.",
    "Quien no tiene profesor elige su propio nivel. Con profesor, lo decide el profesor.",
    "Si deja de venir, se puede suspender su cuenta en Cuentas. No se borra nada y se puede reactivar.",
  ], ir: ["estadisticas", "Ver las estadísticas"] },
  { id: "profesores", titulo: "Los profesores", pasos: [
    "Cada profesor ve sólo a sus alumnos. El profesor de cada uno se elige arriba, en la página del alumno.",
    "En Personas, «Profesores», podés ponerle un límite: qué herramientas usa y puede dar. Sin límite, puede dar todas.",
    "Si quiere dar algo fuera de su límite, te llega un pedido a Habilitaciones. Hasta que lo apruebes, el alumno no lo ve.",
  ], ir: ["habilitaciones", "Ver los pedidos"] },
  { id: "canciones", titulo: "Las canciones", pasos: [
    "Una canción nueva es privada: la ven quien la cargó y los administradores.",
    "En Contenido decidís con qué personas se comparte, o si la ven todos.",
    "Si tenés la partitura en MuseScore, en «Nueva canción» tocá «Abrir una partitura»: llena las notas sola. Revisalas antes de guardar.",
    "Si es a dos manos, elegí «Las dos manos» al cargarla. El alumno practica una mano mientras suena la otra, y después las dos juntas.",
    "Antes de compartirla o publicarla, comprobá que haya permiso para usarla.",
  ], ir: ["contenido", "Ir a Contenido"] },
];

const APK_ALUMNO = "https://github.com/maurogasta-crypto/bandomaps-alumno-apk/releases/download/ultimo/BandoMaps.apk";
const APK_PROFESOR = "https://github.com/maurogasta-crypto/bandomaps-docente-apk/releases/download/ultimo/BandoMapsProfesor.apk";

/** Cómo se instala en cada aparato (lo dibuja shared/ui/Instalar.jsx). Un enlace que empieza con «/» es de este mismo sitio. */
export const INSTALAR = [
  { id: "android", titulo: "Android (teléfono o tablet)", enlaces: [["Descargar la de alumno", APK_ALUMNO], ["Descargar la de profesor y administrador", APK_PROFESOR]], pasos: [
    "Tocá el enlace desde el teléfono o la tablet.",
    "Abrí el archivo que se bajó.",
    "Aceptá el permiso para instalar.",
  ] },
  { id: "apple", titulo: "iPhone y iPad", enlaces: [["Ícono rojo: abre como alumno", "/alumno.html"], ["Ícono azul: abre como administrador", "/administrador.html"]], pasos: [
    "Abrí el enlace en Safari.",
    "Tocá Compartir (el cuadrado con la flecha).",
    "Tocá «Agregar a inicio» y después «Agregar».",
    "Cerrá Safari y entrá desde el ícono.",
  ], nota: "Podés tener los dos íconos, con tu misma cuenta. Desde el ícono no se ven las barras del navegador." },
];

/** El ícono azul, dicho para un profesor: es el mismo, y con su cuenta abre en sus alumnos. */
export const AZUL_PROFESOR = "Ícono azul (dice «Admin»): abre con tu cuenta de profesor";

const CUENTA = ["Si no tenés cuenta, creala acá:", "/registro.html"], ENTRAR = "Abrí BandoMaps desde su ícono y entrá con tu mail y tu contraseña.";
/** El mensaje listo para un alumno: pasos [texto, enlace]. */
export const MENSAJES_INSTALAR = [
  { id: "android", boton: "Copiar el mensaje para Android", titulo: "Instalar BandoMaps en Android", pasos: [CUENTA, ["Tocá este enlace:", APK_ALUMNO], ["Abrí el archivo que se bajó y aceptá el permiso para instalar."], [ENTRAR]] },
  { id: "apple", boton: "Copiar el mensaje para iPhone o iPad", titulo: "Instalar BandoMaps en iPhone o iPad", pasos: [CUENTA, ["Abrí este enlace en Safari:", "/alumno.html"], ["Tocá Compartir (el cuadrado con la flecha)."], ["Tocá «Agregar a inicio» y después «Agregar»."], [ENTRAR]] },
];

/** Quién puede hacer qué: [qué, administrador, profesor]. */
export const QUIEN = [
  ["Aprobar a quien pide entrar", "Sí", "No"],
  ["Invitar alumnos", "Sí", "Sí, los suyos"],
  ["Ver cómo se instala la app", "Sí", "Sí"],
  ["Elegir el profesor de un alumno", "Sí", "No"],
  ["Cambiar el nivel de un alumno", "Sí", "A los suyos"],
  ["Tildar lo que viene en cada nivel", "Sí", "No"],
  ["Tildar lo que usa un alumno", "Sí", "A los suyos"],
  ["Dejar tareas y ver el avance", "A todos", "A los suyos"],
  ["Compartir o publicar canciones", "Sí", "No"],
  ["Suspender una cuenta", "Sí", "No"],
];
