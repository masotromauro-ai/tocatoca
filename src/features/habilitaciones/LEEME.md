# features/habilitaciones — qué herramientas tiene cada alumno (etapa 3)

Etapa 3 de `PROPUESTA-ALUMNO-ADMIN.md` (6-dic-2026). **Lo avanzado de un alumno es la cantidad de herramientas que se le habilitan.** El administrador habilita directo; el profesor del alumno (`usuarios/{uid}.docente`) **propone** y vale cuando el administrador **aprueba**; mientras tanto el alumno sigue viendo lo vigente.

| Archivo | Qué es |
|---|---|
| `MisAlumnosTab.jsx` | la sala «Mis alumnos»: lista de quién tiene qué (el profesor ve sólo a los suyos, el administrador a todos) y, al lado, el **Avance** (las estadísticas de sus alumnos, que llegan por la propiedad `avance`: `features/estadisticas/`) y las clases y tareas del Organizador (propiedad `organizador`) |
| `PropuestasAlumnos.jsx` | (8-dic-2026, Mauro: «la visualización de propuestas de ejercicios para los alumnos que dependen de él») el segmento **Propuestas**, con el que abre «Mis alumnos»: una tarjeta por alumno con qué proponerle (el «para hoy» del Acordeón, su canción, el bandoneón, las notas y los ejercicios que le cuestan, si dejó de practicar). La cuenta es `shared/propuestas.js` (pura, banco `pruebas/propuestas.mjs`); lee sus días y su avance por `window.__EST`, sin reglas nuevas. Un administrador que también es profesor de alguien ve primero **Los míos** (con «Todos» al lado) |
| `FichaAlumno.jsx` | la ficha de uno: perfil (Básico · Con teoría · Completo) e interruptores por herramienta; «Guardar» (administrador) o «Proponer al administrador» (profesor); «Ver como este alumno» |
| `HabilitacionesTab.jsx` | Administración → Habilitaciones: pedidos pendientes (aprobar, rechazar con nota, aprobar todos) y lo vigente por profesor con su historial |
| `ProfesoresTab.jsx` | Administración → Profesores: **qué puede dar cada profesor** (su límite, niveles-1) y «👁 Ver como este profesor»; y el profesor de cada alumno |
| `NivelesTab.jsx` | (niveles-1, 10-dic) Administración → **Niveles**: el paquete de cada nivel (herramientas y series de la Práctica guiada), «Volver al paquete de base» y «👁 Ver el sitio como un alumno ‹nivel›» |
| `BotonesVerComo.jsx` | los dos botones del administrador «Ver el sitio como alumno / como profesor» (grandes en Administración, chicos en su franja) |
| `BannerVerComo.jsx` | la franja «Estás viendo la app como …» (sólo vista previa, no cambia nada; con un alumno cualquiera deja elegir el NIVEL: Principiante · Intermedio · Avanzado) |
| `habUi.jsx` | piezas visuales comunes (también `Interruptor` y `listaHerramientas`, desde habUi-2) |

**Dónde vive la lógica:** `public/cuenta/habilitaciones.js` (pura: catálogo, perfiles, diferencia, quién puede qué, forma de cada documento) y `habilitaciones-datos.js` (el acceso a la base, sin importar el SDK). `Puerta.jsx` los carga y deja `window.__HAB` (`{ api, H }`) y, para un alumno, `window.__EXTRAS` (sus herramientas vigentes; evento `bm-hab`). Las pantallas sólo los leen (`shared/useHabilitaciones.js`). **Una herramienta es el id de su pestaña**, así `extras` dice directamente qué pestañas se abren (`roles.puedeVerTab`).

**Datos y reglas** (`firestore.rules` v4: **hay que publicarlas**): `habilitaciones/{uid}` = `{ perfil, extras, aprobadoPor, aprobadoEn }` (lo vigente, sólo lo escribe un administrador) + `pedido` `{ perfil, extras, por, en, estado }` (lo escribe el profesor del alumno, siempre «pendiente»); `habilitaciones/{uid}/registro/{id}` (quién, cuándo y qué cambió: se crea y no se toca más). El profesor de cada alumno es el campo `docente` de su ficha (ya existía desde las reglas v2; lo asigna el administrador).

**Cómo se prueba:** `node pruebas/habilitaciones.mjs` (lógica y acceso a una base de mentira), `pruebas/reglas.mjs` (emulador; los casos «v4»), `node pruebas/alumno.mjs` (las pantallas de un profesor, un administrador y un alumno de mentira).

**Lo que NO está (todavía):** habilitar el Entrenador *modo por modo* (hoy es la herramienta entera; C14), Ejecución como herramienta habilitable (es de «Avanzado», sólo administrador), y el aviso al buzón `avisos/` cuando se resuelve un pedido (ese buzón lo escribe sólo el agente: lo hace la ronda; mientras tanto el profesor ve el estado en la ficha).

**Etapa 7 (7-dic-2026):** `FichaAlumno.jsx` muestra, bajo «Entrenador», los seis modos como interruptores (`H.alternar`, `H.estaOn`); el Entrenador entero y sus seis modos son lo mismo (`H.limpiar`). Qué ve cada vista lo decide `modosDelEntrenador` de `shared/roles.js`.

**Niveles (niveles-1, 10-dic-2026; reglas v17: hay que publicarlas).** Lo que ve un alumno son tres capas que se suman: lo básico, el **paquete de su nivel** (`usuarios/{uid}.nivel` ∈ inicial | intermedio | avanzado; los paquetes en `config/niveles`, o `PAQUETES_BASE`) y **lo suyo** (`habilitaciones/{uid}`). El **límite de un profesor** es `habilitaciones/{uid del profesor}` (sin documento = sin límite); dentro de él, y de lo que el alumno ya tenía, el profesor **habilita directo** (`api.comoGuarda` → «directo»); fuera, propone. La lógica es `public/cuenta/niveles.js` (banco `pruebas/niveles.mjs`); `Puerta.jsx` deja `window.__NIVEL`, `__LIMITE` y `__NIVELES_CFG`. El criterio, explicado para Mariano: `GUIA-NIVELES.md`.

**11-dic-2026 (pestanas-1 / niveles-2):** estas pantallas se bajan a pedido (`src/pestanas.js`). Las herramientas del catálogo están todas en desarrollo: Niveles y la ficha lo avisan, y los paquetes de base de los niveles no traen ninguna. 🎓 Mi clase (la escuela) se sacó.

**simple-1 (21-dic-2026, reglas v19):** `AjusteAlumno.jsx` (en la ficha): agregar o quitar ejercicios y herramientas de un alumno sobre lo que trae su nivel; guarda `series` y `sacar` en `habilitaciones/{uid}` por `guardarAjuste`. Un alumno sin nivel cuenta como Principiante.
