# Alumno, profesor y administrador: qué ve y qué puede cada uno

> 5-dic-2026, reformulado el 6-dic-2026 · **Etapas 1 a 7 HECHAS** (la vista del alumno, `roles-1`; las vistas de profesor y administrador, `roles-2`; las habilitaciones y su aprobación, `roles-3`, **con reglas nuevas**; las estadísticas, `estadisticas-1`, sin reglas nuevas; el contenido editable, `contenido-datos-1`, **con reglas v5**; las tareas con ejercicio puntual, sin reglas; el Entrenador modo por modo, `habilitaciones-2`, **con reglas v6**): **hay que publicar `firestore.rules`** (la v6 incluye lo anterior; la v4 y la v5 ya están publicadas); lo que queda es **propuesta** a la espera de las respuestas de Mariano (`harmonia:C7`–`C24`).
> Boceto para mirar: `public/propuesta-interfaz.html` (se abre desde el sitio; es sólo dibujo).

## 1 · La idea

BandoMaps tiene **tres vistas**, según el rol de la ficha (`usuarios/{uid}.rol`: `alumno`, `docente`, `admin`):

| Vista | Para qué | Qué ve |
|---|---|---|
| **Alumno** | Practicar | Lo que se le habilita. Por defecto, **dos cosas**: Práctica guiada (escalas con guía de colores) y Canciones (el piano bar). Más «Mis tareas» y, de consulta, Colores y Quintas. |
| **Profesor** | Acompañar a SUS alumnos | La app completa, más **Mis alumnos** (quién tiene qué, su avance) y el Organizador de clases y tareas. **Habilita herramientas a sus alumnos.** |
| **Administrador** | Gestionar el sitio | Todo lo del profesor, sobre **todos** los alumnos, más un **modo Administración** diferenciado: cuentas, asignar profesor a cada alumno, estadísticas, edición de contenido y lo técnico («Avanzado»). Puede ser también profesor, o no. |

Lo avanzado de un alumno **no es un nivel fijo: es la cantidad de herramientas que se le habilitan**. Las propone su profesor o las habilita directamente el administrador, y **lo que propone un profesor sólo vale cuando el administrador lo aprueba** (Mauro, 6-dic-2026). El administrador ve todas las habilitaciones de todos los profesores. **La edición la hace el administrador.**

Sale de lo que dijo Mariano: quiere un **lanzamiento básico** y después ir sumando (C21); las dos cosas del corazón son Práctica guiada y Canciones (C7); lo técnico va a una sección de administrador (C13, C16).

## 2 · Quién puede qué

| Se puede… | Alumno | Profesor | Administrador |
|---|---|---|---|
| Practicar (escalas guiadas, canciones) | sí | sí | sí |
| Ver sus tareas | sí | — | — |
| Armar clases y tareas; ver el avance | no | **de SUS alumnos** | de todos |
| Habilitar herramientas a un alumno | no | **propone** para SUS alumnos; **vale cuando el administrador aprueba** | **a cualquiera, directo** |
| Ver todas las habilitaciones y quién las pidió | no | las suyas | **todas, con su historial** |
| Aprobar o rechazar lo que propone un profesor | no | no | **sí** |
| Asignar profesor a un alumno | no | no | **sí** |
| Crear y dar de baja cuentas | no | sólo invita alumnos | **sí** |
| Estadísticas | no | las de sus alumnos | todas |
| Editar contenido (canciones, ejercicios, digitaciones) y lo técnico | no | no | **sí** |

(«SUS alumnos» = los que tienen su uid en `usuarios/{uid}.docente` —el campo que ya existía desde las reglas v2 y que el administrador asigna en Administración → Profesores—, no los de las clases.)

## 3 · Cómo se ordena (patrón de plataformas de clases)

Las plataformas de clases (Google Classroom, Moodle, y las apps de música con aula, por ejemplo) separan los roles igual: el alumno ve **una sola pantalla de práctica**; el profesor tiene **un lugar propio para sus alumnos** (lista, avance, tareas); el administrador tiene **un panel aparte** (cuentas, asignaciones, estadísticas, contenido). Lo que adoptamos de ese patrón:

1. **Una pantalla por rol, con su identidad visible** (franja dorada = administración, verde = profesor, sin franja = alumno) para no confundir nunca dónde se está.
2. **El menú del alumno no tiene menú**: dos tarjetas y tres enlaces chicos.
3. **El profesor ve sólo lo suyo** (sus alumnos); el administrador ve todo.
4. **La edición y lo técnico, juntos y aparte** («Contenido» y «Avanzado» del administrador), no mezclados con la práctica.
5. **Lo no habilitado no aparece** (sin candados; C19).

## 4 · Cómo se aprueba una habilitación

1. El **profesor** abre la ficha de uno de SUS alumnos y marca lo que quiere habilitar (perfil e interruptores). Al guardar, queda **«pendiente de aprobación»**: el alumno **sigue viendo lo de antes**.
2. El **administrador** ve en Administración → «Habilitaciones» la lista de **pedidos pendientes** (quién los pide, para qué alumno, qué cambia respecto de lo vigente) y, aparte, **todo lo vigente por profesor** con su historial. **Aprueba** (pasa a valer, el alumno ve lo nuevo) o **rechaza** (con una nota corta que ve el profesor). Puede aprobar uno por uno o varios juntos.
3. Si es el **administrador** quien habilita, vale al instante (no se aprueba a sí mismo).
4. Cada pedido, aprobación y rechazo **deja registro** (quién, cuándo, qué cambió); sin registro no hay cambio. El profesor ve el estado en la ficha de su alumno («pendiente», o «rechazado» con la nota). El aviso en el buzón (`avisos/`) lo escribe sólo el agente: lo hará la ronda (la app no puede escribir ahí).
5. Sacar una herramienta (volver atrás) **también** se propone y se aprueba, salvo que el administrador lo haga directo.

**En los datos** (etapa 3): `habilitaciones/{uid}` = `{ perfil, extras: […], profesor, aprobadoPor, aprobadoEn }` (lo vigente: lo único que lee la app del alumno) y `pedido: { perfil, extras, por, en, estado: «pendiente» | «rechazado», nota }` (lo propuesto). Reglas: el alumno lee lo suyo; el profesor escribe **sólo `pedido`** y sólo de sus alumnos (`usuarios/{uid}.docente`), **nunca** lo vigente; el administrador escribe todo y es el único que puede pasar un pedido a vigente. Eso se prueba con sus casos en `pruebas/reglas.mjs` (profesor que intenta escribir lo vigente: no; alumno que intenta escribirse: no).

## 5 · Etapas

| Etapa | Qué | Base | Estado |
|---|---|---|---|
| **1** | Vista del alumno: dos tarjetas + enlaces chicos; sin menú ni pestañas de más; `‹ Inicio`; el Entrenador sólo desde una tarea. Profesor y administrador, igual que antes. | no | **HECHA** (`shared/roles.js`, `features/alumno/`, `pruebas/alumno.mjs`) |
| **2** | Vistas diferenciadas de profesor y administrador: **franja de rol** (verde / dorada) con sus salas (*Practicar*, *Mis alumnos*, *Administración*), **Administración** (puertas: Cuentas, Alumnos y clases, Avanzado; en gris lo que viene) y **Avanzado** (índice de lo técnico que existe). | no | **HECHA** (`features/administracion/`, `shared/roles.js`, banco `alumno.mjs` 59 casos) |
| **3** | `habilitaciones/{uid}` (lo vigente + el pedido del profesor) y el profesor de cada alumno; «Mis alumnos» con ficha e interruptores, «Ver como este alumno»; asignar profesor; **pedidos del profesor y su aprobación por el administrador** (§ 4). | **sí: regla nueva** (hay que publicar `firestore.rules`, con sus casos en `reglas.mjs`) | **HECHA** (`public/cuenta/habilitaciones*.js`, `features/habilitaciones/`, reglas v4, bancos `habilitaciones.mjs` y `alumno.mjs`) |
| **4** | Estadísticas (el tablero del administrador y el de cada profesor; ya se guarda `progreso/{uid}/dias`). | no | **HECHA** (`public/cuenta/estadisticas.js`, `features/estadisticas/`, bancos `estadisticas.mjs` y `alumno.mjs`) |
| **5** | Edición de contenido por el administrador: canciones publicadas, series, **digitaciones (qué dedo en cada botón)**; que cada alumno pueda subir sus canciones (C9). | sí: regla nueva (v5) | **HECHA** (`public/cuenta/contenido-datos.js`, `shared/canciones/`, `features/contenido/`, bancos `contenido.mjs`, `reglas.mjs` y `alumno.mjs`); las series se siguen cambiando en el código |
| **6** | Tareas que abren un ejercicio puntual desde «Mis tareas». | no | **HECHA** (`App.jsx`, `features/clases/`, `useGuiada`, `useCancion`; banco `alumno.mjs`) |
| **7** | El Entrenador **modo por modo** (C14): el administrador (o el profesor, que propone) habilita sólo algunos de sus seis modos; desde una tarea, sólo el modo de la tarea. | sí: regla v6 (sólo más ids en `extras`) | **HECHA** (`habilitaciones-2`, `roles-5`, `FichaAlumno-2`, `EntrenadorTab`; bancos `habilitaciones.mjs`, `reglas.mjs`, `alumno.mjs`) |

## 6 · Lo que decidió Mariano (resumen del cuestionario)

Alumno: Práctica guiada y Canciones (C7); todas las canciones publicadas, y que cada alumno pueda subir las suyas (C9); tempo, volumen y retraso en un botón «Ajustar» (C10); sólo sus tareas (C11); Bandoneón simple, lo técnico y Ejecución a Avanzado (C13); Entrenador reservado, modo por modo (C14); Colores y Quintas visibles, el resto de las Herramientas reservadas (C15); lo técnico sólo del administrador (C16); perfiles + interruptores (C17); primero habilita el administrador, después el docente (C18); lo no habilitado no aparece (C19); inicio simple, sin barra (C21); administrador con solapas «Alumnos» y «Avanzado» y «Ver como» (C22). **Sin contestar:** C8 (una entrada «Escalas» o dos), C12 (Teoría y El Código), C20 (alumnos de hoy, reformulada).

**Cambios de hoy a lo que se le había mostrado:** el profesor habilita ya desde el diseño (Mauro lo pidió así); el administrador queda con una vista bien diferenciada (franja dorada, Administración), y se suman las preguntas C23 (confirmar los tres roles) y C24 (cómo cargar las digitaciones).

## 7 · Lo hecho en la etapa 1

- `src/shared/roles.js` (lógica pura): `vistaDe(rol)`, `puedeVerTab(vista, tab, {desdeTarea})`, `tabSegura`. Las pestañas del alumno son `INICIO_ALUMNO` (`guiada`, `cancion`) y `CONSULTA_ALUMNO` (`tareas`, `colors`, `circle`).
- `src/features/alumno/InicioAlumno.jsx`: las dos tarjetas y los enlaces.
- `App.jsx`: para el alumno no hay botón de menú ni barra lateral; la pestaña que no le toca cae en el inicio; «‹ Inicio» arriba; «✕ Salir» de la práctica y de canciones vuelve al inicio. El aviso inicial (sólo de alumnos) sigue igual.
- Banco `pruebas/alumno.mjs` (38 casos: la lógica de roles y, con un navegador, un alumno, un profesor y un administrador de mentira). `humo.mjs` sigue en 14 pestañas iguales: la app completa no cambió.
- **Esto ordena lo que se VE, no es una barrera de seguridad** (la app corre en el teléfono): lo protegido de verdad es quién puede cambiar roles y habilitaciones (las reglas).
- No toca la base ni las reglas; no hay uso nuevo de Firestore.
- Queda para la etapa 6: cuando un alumno abre el Entrenador desde una tarea ve todos los modos, no sólo el de la tarea.
- **Los 4 alumnos de hoy:** este sitio es el de desarrollo (el estable de los alumnos sigue con su acceso viejo hasta que pase, `CLAUDE.md`), así que nadie pierde nada ahora. Cuando se pase el estable, C20 decide si ellos entran a la versión simple (recomendado) o siguen viendo todo.

## 8 · Lo hecho en la etapa 2

- `shared/roles.js` (roles-2): `SOLO_ADMIN` (Administración y Avanzado: ni el profesor ni el alumno las abren), `SALAS_DE` (alumno ninguna, profesor 2, administrador 3), `salaDe`, `FRANJA`.
- `features/administracion/`: `Franja.jsx`, `AdministracionTab.jsx`, `AvanzadoTab.jsx` (ver su `LEEME.md`). En la Administración no se ve el menú de la práctica: es otra sala.
- **Para el profesor** «Mis alumnos» es el Organizador que ya había (clases, tareas, avance); la lista de «quién tiene qué» y las habilitaciones llegan en la etapa 3.
- **Para el administrador** «Alumnos y clases» abre el mismo Organizador y «Cuentas» la pantalla de Usuarios. Lo que no existe todavía (profesor de cada alumno, habilitaciones y su aprobación, estadísticas, edición de contenido) aparece en gris con su etapa y no se puede tocar.
- **Avanzado no mudó nada** (no había qué mudar): el «Mapa de alturas», «Valores por defecto» y el «Sonido» de Bandoneón ya los había sacado Mariano. Avanzado es un índice a lo técnico que existe (Ejecución, editor del bandoneón, retraso de Canciones, series, Manual completo). Si Mariano decide devolver aquellas opciones, su lugar es ése (`C4`).
- La prueba de humo cambia sus 14 fotos **sólo por la franja** (comprobado: sacada la franja, son idénticas a las de antes); la app de la práctica no cambió.
- Sigue siendo lo que SE VE, no seguridad.

## 9 · Lo hecho en la etapa 3

- **Datos** (`firestore.rules` v4, **hay que publicarla**): `habilitaciones/{uid}` (lo vigente: `perfil`, `extras`, `aprobadoPor`, `aprobadoEn`; y el `pedido` del profesor) y `habilitaciones/{uid}/registro/{id}` (quién, cuándo y qué cambió; se crea y no se toca más). El **profesor de cada alumno** es el campo `docente` de su ficha, que ya existía (v2). 35 casos nuevos en `pruebas/reglas.mjs` (116 en total): el profesor no escribe lo vigente, no pide a nombre de otro ni para un alumno ajeno; el alumno no se habilita nada; el registro no se edita ni se borra; nadie inventa una herramienta.
- **Herramientas habilitables** (`CATALOGO`): Teoría, El Código, Bandoneón, Entrenador, Acorde, Progresión, Biblioteca y Modos. Cada una es el **id de su pestaña**. Perfiles de atajo: Básico, Con teoría (Teoría + El Código) y Completo. Lo no habilitado no aparece (C19). Lo del administrador (Administración, Avanzado, Ejecución) **no se puede habilitar**: lo comprueba el banco.
- **Lógica** en `public/cuenta/habilitaciones.js` (pura) y `habilitaciones-datos.js` (la base, sin importar el SDK): qué cambia (`diferencia`), quién puede actuar (`comoActua`: «directo» o «propone»), la forma de cada documento. `Puerta.jsx` deja `window.__HAB` y, para un alumno, `window.__EXTRAS` (su documento se escucha: si el administrador aprueba, aparece solo).
- **Pantallas**: *Mis alumnos* (quién tiene qué; la ficha con perfil e interruptores; «Guardar» para el administrador, «Proponer al administrador» para el profesor; las clases y tareas del Organizador al lado), *Administración → Habilitaciones* (pedidos pendientes con aprobar / rechazar con nota / aprobar todos, el aviso «N por aprobar» en la puerta, lo vigente por profesor y el historial de cada alumno), *Administración → Profesores* (a quién acompaña cada profesor) **dos botones grandes «👁 Ver el sitio como alumno / como profesor»** (6-dic, pedido de Mauro: arriba de Administración y chicos en la franja del administrador; sirven para arreglar el sitio desde la vista de cada rol; como alumno se elige el perfil Básico, Con teoría o Completo; como profesor es vista previa y no guarda nada) y **«👁 Ver como este alumno»** (una franja avisa y la app se ve como la ve ese alumno, con lo vigente o con lo marcado; no cambia nada).
- **El alumno** ve, bajo «Más herramientas», lo que se le habilitó; lo que su profesor pidió y no se aprobó todavía **no** se ve.
- **Lo que no está todavía:** habilitar el Entrenador **modo por modo** (C14: hoy es la herramienta entera); el aviso al buzón `avisos/` cuando se resuelve un pedido (lo escribe sólo el agente: queda para la ronda); y un alumno sin profesor sólo puede ser habilitado por el administrador.
- **Antes de usarlo en vivo:** publicar `firestore.rules` (si no, las pantallas dicen «La base no lo permitió… falta publicar las reglas nuevas»). Uso nuevo de Firestore para 10 personas: unas decenas de lecturas por sesión (un documento por alumno que escucha cada alumno; el administrador lista la colección una vez por pantalla): lejos del cupo gratuito.

## 10 · Lo hecho en la etapa 4

- **Sin datos nuevos ni reglas nuevas**: se lee lo que cada alumno ya guarda por día (`progreso/{uid}/dias/{AAAA-MM-DD}`: minutos por herramienta, ingresos, aciertos y fallos por ejercicio y por nota). La regla que ya existía deja leerlo al alumno, a su profesor, a los administradores y al agente.
- **El administrador** (Administración → Estadísticas) ve el tablero de **todos**: cuántos practicaron esta semana, minutos, porcentaje de aciertos, quiénes llevan una semana o más sin practicar, lo más usado y la lista de alumnos (se ordena por práctica, por quién entró hace más o por nombre; se puede filtrar por profesor). **El profesor** (Mis alumnos → Avance) ve lo mismo, sólo de sus alumnos.
- **El detalle de un alumno**: minutos y días de práctica de la semana y de 30 días, racha, porcentaje de aciertos, minutos por semana (8 semanas), qué herramientas usa, cómo le va con cada una de las 12 notas, cuáles le cuestan (menos del 80 % con al menos 5 respuestas) y los ejercicios con más errores.
- **Cuentas** en `public/cuenta/estadisticas.js` (pura; 36 casos en `pruebas/estadisticas.mjs`); `Puerta.jsx` deja `window.__EST` para el administrador y el profesor; la pantalla es `features/estadisticas/`. **Nada se guarda**: los derivados se calculan al leer.
- **Uso de Firestore**: ventana de 56 días, un documento por día de práctica: ≤ 56 lecturas por alumno cada vez que se abre o se toca «Actualizar» (unas 560 para 10 alumnos; el cupo gratuito es de 50 000 al día). Un alumno que la base no deja leer no rompe a los demás: se avisa cuántos faltaron.
- **Lo que no está**: avance por tarea con meta (etapa 6) y gráficos de más de 8 semanas.
- **Antes de usarlo en vivo**: nada que publicar por esta etapa (las reglas v4 de la etapa 3 siguen pendientes).

## 11 · Lo hecho en la etapa 5 (contenido editable)

- **Reglas v5** (`firestore.rules`, 37 casos nuevos en `reglas.mjs`): `canciones/{id}` y `contenido/digitaciones`. Las canciones publicadas las leen todos los activos; cada alumno lee, crea, edita y borra las suyas **y siempre sin publicar** (si edita una ya publicada, vuelve a esperar al administrador); el administrador publica, corrige y borra todo. Las digitaciones las lee todo activo y las escribe sólo el administrador.
- **Administrador**: Administración → **Contenido** (siete puertas): las canciones de los alumnos «por revisar», las suyas, publicar / sacar de publicadas / corregir / borrar, y las digitaciones cargadas. Los dedos se cargan desde la Práctica guiada con el ejercicio a la vista («✎ Dedos»; se avisa si hay un dedo que no existe) y se muestran sobre el botón pedido. En Canciones, la nota puede llevar su dedo (`@2`).
- **Alumno**: «Mis canciones» dentro de Canciones: escribe la suya como texto (con ayuda de «¿Cómo se escribe?» y la cuenta de tiempos), la prueba y espera a que el administrador la publique.
- **Uso de Firestore**: una lectura de `canciones` (dos consultas) al abrir Canciones y una de `digitaciones` por ejercicio abierto; unas decenas por alumno y día contra 50 000.
- **Lo que no está**: editar desde la app las canciones y series que vienen en el código; la pregunta `C24` (digitaciones) sigue sin respuesta de Mariano: la carga es del administrador hasta que conteste.

## 12 · Lo hecho en la etapa 6 (tareas con ejercicio puntual)

- «Practicar» en «Mis tareas» ya no abre la pestaña en general: abre la Práctica guiada **en el ejercicio de la tarea** (el 2 de 2, por ejemplo) o Canciones con **esa canción y ese modo**. Al terminar, la tarea queda hecha y «Salir» vuelve a «Mis tareas».
- Una tarea con un botón que el teclado no tiene no se inventa: se arma con la escala o se saltea. Sin reglas ni datos nuevos.

## 13 · Lo hecho en la etapa 7 (el Entrenador modo por modo)

- **Respuesta de Mariano (C14):** «Reservados; se habilitan modo por modo para cada alumno». Los modos son los **seis** del menú del Entrenador (Armar el teclado, Ubicar líneas, Poner las notas, Pintar colores, Escalas, Acordes); los de adentro (camino, arpegio, voz, construir, armonizar) van con su grupo.
- **Datos**: los mismos `habilitaciones/{uid}.extras`, con ids nuevos `entrenador:<modo>`. `entrenador` a secas sigue valiendo por los seis (los alumnos ya habilitados no cambian). **Reglas v6**: sólo se amplió la lista permitida y el tope pasó de 12 a 16 (6 casos nuevos en `reglas.mjs`).
- **Ficha del alumno**: bajo «Entrenador» aparecen seis interruptores chicos; marcar el Entrenador marca los seis, sacar uno deja los otros cinco, y marcar los seis juntos vuelve al Entrenador entero. El profesor propone igual que antes y el administrador aprueba.
- **Alumno**: en «Más herramientas» el Entrenador aparece diciendo cuáles modos tiene («Para practicar: Armar el teclado, Escalas»); adentro sólo se ven esos modos en el menú. **Desde una tarea, el Entrenador trae sólo el modo de la tarea** (escala → Escalas, acorde → Acordes): queda resuelto el pendiente de la etapa 1.
- **Uso de Firestore**: ninguno nuevo.
- **Lo que no está**: habilitar de a un submodo (por ejemplo sólo «camino» sin «escalas»); la pregunta de Mariano era por los modos del menú.
