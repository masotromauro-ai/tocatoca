# features/administracion — la franja de rol, la Administración y Avanzado

Etapa 2 de `PROPUESTA-ALUMNO-ADMIN.md` (6-dic-2026). Sólo se ve cuando entra un **profesor** o un **administrador**; el alumno no pasa por acá.

| Archivo | Qué es |
|---|---|
| `Franja.jsx` | la franja de arriba: dice quién mira (**Profesor** en verde, **Administrador** en dorado) y ofrece sus salas: *Practicar* (la app de siempre), *Mis alumnos* (el Organizador) y, sólo el administrador, *Administración* |
| `AdministracionTab.jsx` | el inicio de la Administración: siete puertas que funcionan (Cuentas → `usuarios.html`, Habilitaciones —con el aviso «N por aprobar»—, Profesores, Estadísticas, Contenido —canciones y digitaciones, etapa 5; `features/contenido/`—, Alumnos y clases, Avanzado); ya no queda nada «próximamente». Habilitaciones y Profesores viven en `features/habilitaciones/` |
| `AvanzadoTab.jsx` | «Avanzado»: un índice de lo técnico que ya existe (Ejecución, editor del bandoneón, retraso de Canciones, series de la guiada, Manual completo); no copia nada |

Qué sala le toca a cada pestaña, qué ve cada vista y los colores de la franja viven en `shared/roles.js` (`SALAS_DE`, `salaDe`, `SOLO_ADMIN`, `FRANJA`); `App.jsx` sólo las ejecuta. En la sala Administración se esconde el menú lateral de la práctica; en Mis alumnos y Practicar se ve como siempre.

**Lo que NO está:** el «Mapa de alturas», «Valores por defecto» y el interruptor «Sonido» del Bandoneón, que Mariano sacó el 27 y 28-nov: el lugar donde volverían es «Avanzado», pero devolverlos es una decisión de Mariano (pregunta `C4`, `src/features/bandoneon/LEEME.md`).

Cómo se prueba: `node pruebas/alumno.mjs` (profesor y administrador de mentira: franja, salas, puertas y volver) y `node pruebas/humo.mjs`.
