# features/administracion — la franja de rol, la Administración y Avanzado

Etapa 2 de `PROPUESTA-ALUMNO-ADMIN.md` (6-dic-2026). Sólo se ve cuando entra un **profesor** o un **administrador**; el alumno no pasa por acá.

| Archivo | Qué es |
|---|---|
| `Franja.jsx` | la navegación del equipo, en una fila (en el teléfono, abajo): *Mis alumnos* / *Personas*, *Mensajes*, *Practicar* y, sólo el administrador, *Administración*. Un punto avisa si hay mensajes nuevos |
| `AdministracionTab.jsx` | ocho puertas: Manual, Cuentas, Niveles, Habilitaciones (con «N por aprobar»), Estadísticas, Contenido, Desarrollo y Avanzado; abajo, «Ver el sitio como…». Las personas (alumnos, profesores, clases) están en su sala |
| `ManualTab.jsx` | «Manual» (26-dic-2026): cómo se gestionan los alumnos y para qué sirve cada parte. El texto está en `shared/manual.js`; lo de cada pantalla sale de `shared/explicaciones.js` |
| `DesarrolloTab.jsx` | «Desarrollo» (25-dic-2026): las preguntas del desarrollo, para contestarlas acá (`public/cuenta/preguntas.js`), y bajar una parte en .zip para trabajarla con un chat (`public/desarrollo/paquete.js`, que lee `areas.json`). Banco `pruebas/desarrollo.mjs` |
| `AvanzadoTab.jsx` | «Avanzado»: un índice de lo técnico que ya existe (Ejecución, editor del bandoneón, retraso de Canciones, series de la guiada, Manual completo); no copia nada |

Qué sala le toca a cada pestaña, qué ve cada vista y los colores de la franja viven en `shared/roles.js` (`SALAS_DE`, `salaDe`, `SOLO_ADMIN`, `FRANJA`); `App.jsx` sólo las ejecuta. El menú lateral de pestañas se ve sólo en Practicar.

**Lo que NO está:** el «Mapa de alturas», «Valores por defecto» y el interruptor «Sonido» del Bandoneón, que Mariano sacó el 27 y 28-nov: el lugar donde volverían es «Avanzado», pero devolverlos es una decisión de Mariano (pregunta `C4`, `src/features/bandoneon/LEEME.md`).

Cómo se prueba: `node pruebas/alumno.mjs` (profesor y administrador de mentira: franja, salas, puertas y volver) y `node pruebas/humo.mjs`.
