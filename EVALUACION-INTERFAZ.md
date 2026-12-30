# Evaluación de la interfaz (interfaz-1 / idioma-1, 22-dic-2026)

Pedido de Mauro: el sitio en inglés, también en las APK; que un alumno empiece a practicar tocando pocos botones y encuentre los fundamentos detrás de un solo botón; que el profesor y el administrador vean con claridad a cada persona, sus conversaciones y sus herramientas; y coherencia entre todas las pantallas.

## Lo que se encontró y lo que quedó

| | Antes | Ahora |
|---|---|---|
| **Alumno: empezar** | Elegir una tarjeta, llegar a la práctica y tocar «Empezar» | **Practicar**: un toque y ya hay un botón encendido, en el ejercicio donde quedó |
| **Alumno: entender** | Colores, Quintas y las herramientas mezcladas con la práctica | **Explorar**: los fundamentos y todo lo que tiene habilitado, por grupos; también qué más puede pedirle a su profesor |
| **Equipo: entrar** | Caía en El Código, con 12 o más pestañas a la izquierda | El profesor entra a **sus alumnos**; el administrador, desde el 30-dic, otra vez al menú con El Código |
| **Equipo: navegar** | Tres filas de botones arriba (en el teléfono, un sexto de la pantalla) y botones flotantes que tapaban contenido | Una fila de salas, abajo en el teléfono: Mis alumnos / Personas · Mensajes · Practicar · Administración |
| **Un alumno** | Sus datos en siete lugares distintos | Una página con tres solapas: Cómo viene · Conversación · Herramientas |
| **Administrador** | Alumnos y profesores en listas separadas, sin relación | Personas: alumnos agrupados por profesor; cada profesor con sus alumnos, lo que puede dar y su conversación |
| **Colores y letra** | Cada pantalla con los suyos; títulos con serifa | Una letra y una paleta (`shared/ui/tema.js`): verde = alumno, violeta = profesor, dorado = administrador; ámbar = mirar esto |
| **Idioma** | Sólo castellano | Español o English, en la cuenta y al entrar |

## Cómo se reconoce a cada uno

Un alumno lleva un círculo verde; un profesor, un cuadrado violeta; un administrador, un cuadrado dorado. Vale igual en Personas y en Mensajes, así que se distinguen aunque no se vea bien el color.

## Lo que queda por mirar

1. **Probarlo en un teléfono y un iPad de verdad**: se verificó en un navegador, a tamaño de teléfono y de computadora.
2. **Que un hablante nativo lea el inglés**, sobre todo Teoría y El Código. Está traducido entero, pero nadie de afuera lo revisó.
3. Las pantallas en desarrollo (Entrenador, Teoría, Modos…) comparten la letra y los colores; su contenido por dentro no se rediseñó.
4. Lo que escribe la gente (mensajes, nombres, títulos de canciones) no se traduce, a propósito.
