# Guía de los niveles, los profesores y los alumnos de prueba

> 10-dic-2026 (niveles-1). Para Mariano y para quien administre BandoMaps. Explica **qué ve cada persona y por qué**, sin código.
> Lo técnico está en `public/cuenta/niveles.js` (la cuenta) y en las reglas v17 (`firestore.rules`).

## 1. La idea en una frase

**Lo que ve un alumno se arma con tres capas que se suman, y nunca se restan:**

| Capa | Qué trae | Quién la decide | Dónde |
|---|---|---|---|
| 1. Lo básico | Práctica guiada, Canciones, Mis tareas, Colores y Quintas | nadie: lo tiene todo alumno | — |
| 2. El paquete de su nivel | herramientas y qué ejercicios de la Práctica guiada se le ofrecen | el **administrador**, una vez por nivel | Administración → **Niveles** |
| 3. Lo suyo | herramientas que se le suman a él solo, y las tareas que se le dejan | su **profesor** (o el administrador) | Mis alumnos → el alumno |

Si un alumno tiene algo por su nivel y algo por su profesor, ve las dos cosas. **Las tareas se abren siempre**, aunque el ejercicio no esté en su nivel.

## 2. Los niveles

Hay tres: **Principiante**, **Intermedio** y **Avanzado**. La persona elige el suyo **al registrarse** («¿Cómo tocás hoy?») y después lo pueden cambiar el administrador o su profesor, en la ficha del alumno.

El paquete de cada nivel lo arma el administrador en **Administración → Niveles**: se elige el nivel arriba, se prenden o apagan las herramientas y se eligen los ejercicios de la Práctica guiada (todos, o por grupo —escalas, grados, arpegios, acordes, líneas del teclado— o de a uno). Se toca **«Guardar los niveles»** y vale para todos los alumnos de ese nivel al instante. «Escala y acordes (avanzado)» no viene en ningún nivel, ni con «Todos los ejercicios»: se prende a propósito, a un nivel o a un alumno en su ficha.

Mientras nadie arme otro, cada nivel trae un **paquete de base** (para empezar a probar):

- **Principiante**: en la guiada, las líneas del teclado, la escala mayor, la cromática y los arpegios mayores.
- **Intermedio**: en la guiada, escalas, grados, arpegios y líneas.
- **Avanzado**: todos los ejercicios de la guiada.

**Ningún nivel trae de base una herramienta** (Teoría, El Código, el Entrenador, el Bandoneón, el Acordeón…): todas están **en desarrollo** (en el menú del profesor y del administrador llevan un punto dorado). Se suman a mano en Niveles, o el profesor a cada alumno, para quien las vaya a probar.

«Volver al paquete de base» deja un nivel como venía.

Un alumno **sin nivel** (las cuentas de antes del 10-dic) cuenta como **Principiante** (desde el 21-dic): todos los alumnos arrancan con la versión simple. Después, en la ficha de cada uno («Agregarle o quitarle ejercicios y herramientas»), el profesor o el administrador le **prende** un ejercicio que su nivel no trae o le **apaga** uno que sí trae; sólo cambia a ese alumno y queda anotado. Las tareas que deja el profesor se abren siempre.

## 3. Los profesores

El administrador decide **qué puede dar cada profesor**, en **Personas → Profesores**:

- **Sin límite** (lo normal al empezar): el profesor usa todo y puede darle cualquier herramienta a sus alumnos.
- **Con límite**: se eligen las herramientas que ese profesor usa y puede dar. Las que no están, tampoco las ve él.

Dentro de lo que puede dar, **el profesor habilita directo** y vale al instante (antes todo pasaba por la aprobación del administrador). Si pide algo fuera de lo suyo, queda como **pedido** y el administrador lo aprueba o lo rechaza en Habilitaciones. Todo queda anotado en el registro del alumno.

El profesor también puede **cambiar el nivel** de sus alumnos y dejarles **tareas** (Clases y tareas), que es lo que más va a usar: un ejercicio puntual, una canción, y ahora también **el fuelle** de esa canción («sólo abriendo», «sólo cerrando» o «abrir y cerrar»).

El administrador puede hacer todo lo que hace un profesor, con cualquier alumno.

## 4. Mirar como lo ve otro (👁)

Nada de esto guarda nada: es para mirar y arreglar.

| Botón | Dónde | Lo usa |
|---|---|---|
| «Ver el sitio como alumno / como profesor» | al final de Administración | administrador |
| Principiante · Intermedio · Avanzado | en la franja de aviso, mientras se mira como alumno | administrador |
| «👁 Ver el sitio como un alumno ‹nivel›» | Administración → Niveles (después de guardar) | administrador |
| «👁 Ver el sitio como un alumno: Principiante · Intermedio · Avanzado» | al final de Mis alumnos | profesor |
| «👁 Ver como este alumno» y «Ver cómo quedaría» | la ficha de un alumno | su profesor y el administrador |
| «👁 Ver como este profesor» | Personas → Profesores | administrador |

«Salir de esta vista» vuelve adonde estaba.

## 5. Los alumnos de prueba (amigos y conocidos)

1. En **Cuentas** (usuarios.html) está el link de alumnos (`/registro.html?rol=alumno`) con un mensaje listo para mandar.
2. La persona entra, pone nombre, mail, contraseña y **elige su nivel**, y confirma el mail (puede caer en Spam).
3. Aparece en Personas → «Piden entrar» con el nivel que eligió. El administrador puede escribirle, le elige profesor y la aprueba. Mientras espera, puede seguir probando el sitio.
4. Si la invita su profesor (Mis alumnos → «＋ Invitar a un alumno»), entra directo y queda como alumno suyo.
5. Desde ese momento lo que practica se guarda solo (minutos, notas, ejercicios) y se ve en **Estadísticas**.
6. Si se le asigna un profesor (Personas → el alumno, arriba de todo), él la ve en **Mis alumnos**.

## 6. La pantalla de práctica de Canciones

Para que el teclado quede limpio, los mandos están escondidos en las esquinas, en gris:

- **Arriba a la izquierda**: **←** salir y **⚙** configuración (canción, parte, **fuelle**, escuchar el bandoneón, nombres de los botones).
- **Arriba a la derecha**: **⏱** tiempo y reproducción (modo, velocidad, grabación, ajustar el retraso) y **▶ / ⏸**.
- En el medio, cuando está parada, un **▶ grande** para empezar o seguir.

El fuelle se elige con tres botones grandes: **⟵ Sólo abriendo**, **Sólo cerrando ⟶** y **⟷ Abrir y cerrar** (automático). Si la canción no se puede tocar entera en una dirección con esa mano, ese botón aparece apagado y dice cuántas notas faltan.

## 7. En el iPad (para que Safari no interrumpa)

Safari no deja que una página bloquee sus propios carteles. Lo que sí funciona, en este orden:

1. **Abrirla como app**: en Safari, Compartir → «Agregar a pantalla de inicio», y entrar siempre desde ese ícono (sin barra ni carteles del navegador).
2. **Apagar los gestos de multitarea**: Ajustes → Pantalla de inicio y multitarea → apagar «Gestos» / «Mostrar el Dock».
3. **Acceso guiado** (lo más firme, para la clase): Ajustes → Accesibilidad → Acceso guiado; en la app, triple clic al botón de arriba. El iPad queda trabado en BandoMaps hasta salir con el código.
4. **Dejar libres los bordes**: no apoyar la mano en el borde de abajo ni en las esquinas de arriba.

La página, por su lado, ya frena el zoom, la selección de texto, el globo de «copiar» y el arrastre con varios dedos sobre el instrumento. Los mismos pasos están en Canciones → ⚙ Configuración → «📱 Tocar sin interrupciones en el iPad».

## 8. El micrófono (tocar con el bandoneón de verdad)

Desde el 10-dic la escucha tiene **dos oídos**: uno rápido, que confirma la nota esperada en unos **60 a 75 milésimos** (antes, unos 400), y el de siempre, más lento y seguro, que se encarga de las equivocaciones. El rápido sólo da por buena la nota que se esperaba: nunca inventa un acierto. Medido con las muestras grabadas del bandoneón (`pruebas/escucha.mjs`); **falta probarlo con un bandoneón real** en una clase.
