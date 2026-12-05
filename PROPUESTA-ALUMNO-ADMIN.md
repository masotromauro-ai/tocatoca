# Propuesta: qué ve el alumno y qué queda para el administrador

> 5-dic-2026 · **PROPUESTA, no está hecha.** Nada de esto cambia la app hasta que Mariano conteste el cuestionario del panel (grupo «Alumnos y administrador», `harmonia:C7` a `C22`) y Mauro dé el OK.
> Boceto para mirar: `public/propuesta-interfaz.html` (se abre desde el sitio, es sólo dibujo).

## 1 · La idea en una línea

**El alumno ve dos cosas grandes —las escalas con la guía de colores (Práctica guiada) y las Canciones (el piano bar)— y nada más.** Todo lo demás pasa al administrador, que además puede abrirle a cada alumno, uno por uno, ejercicios o herramientas especiales.

Sale de lo que Mariano ya dijo (comentario de `C4`, 2-dic: sacar de la vista de los alumnos las extensiones, el «Mapa de alturas», «Sonido» y «Valores por defecto», y dejarlos en una sección propia de su vista) y de lo que se presentó el 3-dic: Práctica guiada y Canciones son lo que le interesa que sea **el funcionamiento principal** del sitio.

## 2 · Lo que existe hoy (inventario)

| Pieza | Qué es | Hoy lo ve |
|---|---|---|
| **Práctica guiada** (experimental) | Botones del bandoneón que se iluminan de a un paso con su color; espera el toque | todos |
| **Canciones** (experimental) | Barras de color que caen sobre el bandoneón; modos Ver, Espera y Ritmo; «Ajustar el retraso» | todos |
| El Código | Curso paralelo (color, notas, cents) | todos |
| Teoría | 6 lecciones | todos |
| Bandoneón | El instrumento con sus extensiones, mapa de alturas, sonido y valores por defecto | todos |
| Ejecución | Medidas reales de los agujeros y sus ajustes | todos |
| Entrenador | Modos: escalas, camino, arpegio, voz, construir, líneas | todos |
| Mis tareas / Organizador | Tareas del alumno / clases y tareas del docente | alumno / docente y admin |
| Herramientas | Acorde, Progresión, Biblioteca, Quintas, Colores, Modos | todos |

Roles que ya existen (`usuarios/{uid}.rol`): `admin`, `docente`, `alumno`. Quien entra lo decide `Puerta.jsx` (`window.__ALUMNO`).

## 3 · Lo que queda publicado para un alumno normal (perfil «Básico»)

1. **Escalas** (Práctica guiada), con su guía de colores.
2. **Canciones** (las cargadas), con «Ajustar el retraso» chiquito si la pregunta `C10` lo confirma.
3. **Mis tareas**, **sólo si el docente le dejó alguna**.
4. **Mi avance**: una línea (días practicados). Si Mariano quiere más o nada, `C11`.

Nada de menús largos, ajustes técnicos ni «Herramientas». Un alumno nuevo arranca así.

## 4 · Lo que se reserva para el administrador

- Todo lo que hoy tiene la app, **como está**, más:
  - **Alumnos** (nueva): la lista de quién tiene qué, la ficha de cada uno y «Ver como este alumno».
  - **Avanzado** (nueva): extensiones, mapa de alturas, sonido, valores por defecto, Ejecución y el ajuste del retraso. Hoy están dentro de las pantallas de los alumnos; se mudan acá.
- Las piezas que se pueden **abrir a un alumno puntual** (los «extras»): Teoría, El Código, Bandoneón completo, los modos del Entrenador, y las Herramientas **una por una**. Lo técnico de «Avanzado» **no se abre a alumnos** (salvo que Mariano diga otra cosa en `C13` o `C16`).

## 5 · Casos especiales: cómo se habilita

Dos capas, para que sea simple:

1. **Perfil de partida** (un toque): *Básico* (las dos cosas principales) · *Con teoría* (+ Teoría y El Código) · *Completo* (como la app de hoy, sin lo técnico).
2. **Extras uno por uno** (interruptores): se suman o se sacan sobre el perfil. Si se mueve uno, el perfil pasa a decir *Personalizado*.

Lo que no está habilitado **no aparece** (sin candados), salvo que `C19` diga otra cosa. «Ver como este alumno» deja comprobar el resultado antes de avisarle.

También hay un «Habilitar a varios a la vez» (varios alumnos, o toda una clase) para no tocar uno por uno.

## 6 · Cómo se guarda (técnico, para la implementación)

- **Colección nueva `habilitaciones/{uid}`**: `{ perfil, extras: [ids], por, actualizado }`. La lee el propio alumno, su docente y el agente; **la escribe sólo un admin** (en una segunda etapa, el docente sobre sus alumnos, `C18`). Sin documento = perfil Básico para un alumno; admin y docente ven todo.
- Una clave por pieza, **escrita una sola vez** en un archivo (`shared/habilitaciones.js`, lógica pura con su banco `pruebas/habilitaciones.mjs`): `escalas`, `canciones` (siempre) y los extras `teoria`, `codigo`, `bandoneon`, `entrenador:<modo>`, `herr:<id>`. `App.jsx` sólo pregunta `habilitado(id)` al armar `ESTUDIO`/`HERRAMIENTAS`.
- Regla nueva en `firestore.rules` **con sus casos en `pruebas/reglas.mjs`**: **hay que publicar `firestore.rules`**. Rige el deny por defecto.
- Esto ordena lo que se **ve**; no es una barrera de seguridad (la app corre en el teléfono). Lo protegido de verdad es quién puede *cambiar* las habilitaciones.
- `registrar()` y `medir()`/`medirLote()` no se tocan. Cada archivo nuevo, menos de 400 líneas, con su `LEEME.md`.
- Uso contra el cupo gratuito: una lectura más (`habilitaciones/{uid}`) por sesión de alumno, que Firestore deja en la caché del aparato; para 10 personas, del orden de 10 a 30 lecturas por día.

## 7 · Cómo se hace, por etapas (cada una se puede subir sola)

| Etapa | Qué | Toca la base |
|---|---|---|
| **1** | La vista del alumno limpia (perfil Básico fijo para todos los alumnos): dos tarjetas, barra de tres, lo técnico fuera de sus pantallas | no |
| **2** | «Avanzado» para el admin (adonde se mudan los ajustes) | no |
| **3** | `habilitaciones/` + solapa «Alumnos» (perfil, extras, «Ver como») | **sí: regla nueva** |
| **4** | El docente habilita a sus alumnos; habilitar por clase | sí: regla ampliada |
| **5** | Tareas que abren un ejercicio puntual (una escala, una canción) directamente desde «Mis tareas» | no |

Recomendación: arrancar por 1 y 2 (se ve el cambio enseguida y no hay riesgo en la base) y recién después 3.

## 8 · Pendiente de decisión

Las 16 preguntas del panel (`harmonia:C7` a `C22`) cubren cada pieza del inventario, lo que queda para el administrador, cómo se habilita, quién puede, qué se ve de lo no habilitado, qué pasa con los alumnos de hoy y cómo se navega. Con las respuestas se cierra esta propuesta y se pasa a hacer la etapa 1.
