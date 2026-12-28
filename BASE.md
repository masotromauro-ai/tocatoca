# La base de BandoMaps

Firebase **`tocatoca-621a5`** (Firestore + Authentication por mail y contraseña),
creada por Mauro el 7-nov-2026. Plan **Spark** (gratis): nada de lo de acá puede
pedir facturación. Las reglas están en `firestore.rules` (v1, plantilla con el
UID del agente como marcador) y se prueban con `pruebas/reglas.mjs` en el emulador.

## Qué guarda

| Colección | Qué es | Quién escribe |
|---|---|---|
| `usuarios/{uid}` | la ficha: `nombre`, `mail`, `rol` (admin · docente · alumno), `activo`, `usuario` (el de la planilla vieja), `prefs`, y desde v2 `docente` (el uid de su docente); desde **v3** (20-nov, Mariano) `pidio` (alumno · docente: lo que pidió por el link abierto `registro.html?rol=…`) y `rechazado` | el admin; cada uno sólo su `nombre` y sus `prefs`. **Nadie se cambia su propio rol**. **v3:** sin invitación, quien confirmó su mail deja una SOLICITUD (inactiva, rol alumno, con `pidio`) que sólo un admin aprueba o rechaza; mientras tanto sólo lee su ficha y, desde **v23**, su propia conversación. **v23:** `acepto` (cuándo aceptó qué datos se guardan) y `docente` al registrarse, sólo si es el de su invitación |
| `usuarios/{uid}~2` … `~9` | (**v26**, 28-dic-2026) un **integrante** de la cuenta `{uid}` (hasta cinco personas por cuenta): `nombre`, `rol` (alumno), `activo`, `cuenta`, `nivel`, `creado`, `nivelEn`, `docente` y `fuera`. Es un alumno completo: `progreso`, `habilitaciones`, `chats`, `calibraciones`, `clases.alumnos` y `canciones.para` usan ese mismo id | lo suma, renombra y saca quien usa la cuenta (`esMio`); el nivel, ella mientras no tenga profesor; el profesor, el admin |
| `codigo/{id}` y `partes/{v}` (**v24**, prueba) | un pedazo de código que se entrega desde la base: `v`, `bytes`, `sha`, `para` (quiénes lo reciben), `en`; en la parte, `js` | sólo el agente; lo lee sólo quien está en `para` |
| `invitaciones/{mail}` | el alta: `rol` | admin (cualquier rol) · docente (sólo alumnos) · agente (migración) |
| `config/{doc}` | parámetros del sitio (`config/sitio`: registro, aviso inicial, `esquema`) | admin |
| `clases/{id}` | una clase: `docente`, `alumnos` (uids), ejercicios | el docente que la creó |
| `progreso/{uid}` | lo de cada alumno: lo que trajo de su teléfono (`hechas`, `misAcordesJson`, `traido`) y, desde el 8-dic-2026, `acordeon` (`{meta, hechos, cancion, en}`: la meta de minutos, los ejercicios y «mi canción» del Acordeón; sin regla nueva) | el alumno. Lo leen él, **su** docente, los admin y el agente (v2) |
| `progreso/{uid}/dias/{AAAA-MM-DD}` | el resumen de cada día (v2, 8-nov-2026): `min` (minutos por herramienta), `ingresos`, `ej` y `notas` (`{a, f}`: aciertos y fallos), `en` | sólo el alumno, con esa forma y nada más. Lo LEEN las estadísticas (etapa 4: ≤ 56 días por alumno, nada se escribe ni se copia) |
| `calibraciones/{uid}` y `calibraciones/{uid}/eventos/{id}` | (v18, 14-dic-2026) lo que detectó el micrófono al calibrar el teclado del bandoneón, para estadística: `reg` (por tecla `{midi, cents}`, hasta 200), `modo`, `origen` (calibrar · probar · registrar · modo · borrar), `aparato` (clase gruesa: `ipad`, `android-telefono`…), `en`, `n`, `flojas`. **Sólo números: nunca audio.** `calibraciones/{uid}` es lo vigente y `eventos/` cada vez que se guardó | sólo la persona, con esa forma y nada más. Lo leen ella, **su** docente, los admin y el agente (`veAvance`); borra el admin |
| `chats/{uid del alumno}` y `chats/{uid}/mensajes/{id}` | (v20, 22-dic-2026) el chat de un alumno con su equipo (v21: texto, fotos y notas de voz): el resumen (`alumno`, `nombre`, `docente` —el de su ficha—, `ultimo`, `ultimoDe`, `ultimoEn`, `leidoAlumno`, `leidoEquipo`) y cada mensaje (`de`, `deNombre`, `texto` de 1 a 1000, `en`, y `adj` {tipo, id, mime, dur} si trae foto o nota de voz). Un mensaje no se edita |  el alumno, **su** docente y los admin leen y escriben (`de` = quien escribe); el profesor lista con `where("docente","==",su uid)`; borra el admin. **El agente NO participa** (conversaciones privadas) |
| `chats/{uid}/adjuntos/{id}` | (v21, 22-dic-2026) el contenido de una foto o nota de voz: `de`, `tipo` (imagen · audio), `mime`, `datos` (base64, 1 a 300.000 caracteres), `en`. Se crea en el mismo lote que su mensaje (`existsAfter`) y se baja sólo al tocarlo | los mismos que la conversación (el alumno, su docente, los admin); no se edita; borra el admin. **El agente no lo lee** |
| `soporte/{id}` y `soporte/{id}/fotos/f` | (v22, 22-dic-2026) lo que el administrador y los profesores le dejan al **chat de programación**, **solo de ida**: `de`, `deNombre`, `app` ("bandomaps"), `tipo` (consulta · pedido · reclamo), `texto` (1 a 2000), `en` y `foto` (true si hay). La foto: `mime`, `datos` (base64 ≤ 300.000), en el mismo lote | lo escribe quien lo deja (administrador o profesor); lo leen sólo los admin y **el agente** (la ronda lo lista en el panel); nadie lo edita; borra el admin |
| `habilitaciones/{uid}` | **v4** (6-dic-2026): qué herramientas extra tiene cada alumno. Lo vigente: `perfil`, `extras` (ids de pestaña: teoria, codigo, bandoneon, entrenador, chord, prog, biblioteca, modos; y, desde la **v6**, los modos del Entrenador por separado: `entrenador:forma|lineas|notas|colores|escalas|acordes`; hasta 16), `aprobadoPor`, `aprobadoEn`; y el `pedido` de su profesor `{perfil, extras, por, en, estado}` (`pendiente`, o `rechazado` con `nota`) | lo vigente, **sólo un admin**; el `pedido`, el docente del alumno (`usuarios/{uid}.docente`), siempre pendiente y a su nombre. Lo leen el alumno (lo suyo), su docente, los admin (todos) y el agente |
| `habilitaciones/{uid}/registro/{id}` | quién, cuándo y qué cambió (`tipo`: habilito · propuso · aprobo · rechazo · retiro; `por`, `en`, `perfil`, `extras`, `de`, `nota`): se crea y no se toca más | admin; el docente sólo `propuso` y `retiro` de su alumno |
| `canciones/{id}` | **v5** (7-dic-2026): canciones cargadas desde la app: `titulo`, `autor`, `credito`, `tonalidad`, `tempo` (20–300), `compas`, `mano`, `notas` (texto `Re4:1 Fa#4:0.5@2 R:1`, 1–400), `publicada`, `dueno`, `duenoNombre`, `creada`, `editada` | las publicadas las leen todos los activos; el dueño lee, crea, edita y borra las suyas (siempre `publicada: false`); el admin todo; el agente lee |
| `canciones/{id}/acompanamiento/{meta, 0, 1…}` | **v15** (8-dic-2026): la GRABACIÓN de la canción para tocar encima (🎧): `meta` = `tipo`, `partes`, `desde`, `marcas` (segundo del audio en cada tiempo), `semitonos`, `nota`, `mime`, `dur`, `por`, `en`; los trozos = `{ i, datos }` (base64, ≤ 900.000 caracteres) | la lee quien lee la canción; la escriben el admin, el agente o el dueño de la canción. Audio con derechos: sólo acá |
| `contenido/digitaciones` | **v5**: `mapa` {id de ejercicio → «2 1 2 3 - …»}, `por`, `en` | lo lee todo activo y el agente; lo escribe sólo un admin |
| `historico/{usuario}` | lo que trae la migración de la planilla vieja, por usuario viejo | agente · admin |
| `ingresos/{id}` | cada ingreso o práctica (`uid`, `tipo`, `en`, `app`) — reemplaza la hoja «Ingresos». Desde v2 los lista sólo el admin: el docente ve los ingresos de sus alumnos en `dias` | el alumno, sólo los suyos, sin campos de más |
| `reportes/`, `avisos/`, `_historial/` | lo común del ecosistema: fallas y pedidos, el buzón de la Pizarra, la copia antes de cada cambio del agente | — |

**Nadie es administrador por su UID.** Lo es quien tiene ficha activa con rol
`admin`. La primera vez, el agente deja las invitaciones de administrador (Mauro y
Mariano, 7-nov-2026) y cada uno crea su ficha al entrar con su mail
**verificado**: sin esa condición, cualquiera que se registrara primero con un
mail ajeno se quedaba con su invitación. Los roles se leen de `usuarios/` y no de
*custom claims*: los claims sólo se ponen desde un servidor (Cloud Functions),
que pide el plan pago.

## El plan macro

Los planes grandes se discuten con Mariano en una página aparte (ficha «Plan macro
de BandoMaps» del panel): cada punto con su estado y avance, y debajo las
opiniones de Mariano y las respuestas de Claude. Cuando algo de acá avanza, se
pone al día ahí en la misma tanda.

## Un sitio estable y uno de desarrollo, con UNA sola base

Mauro, 7-nov-2026: este repositorio es donde Claude desarrolla a partir de lo que
pide Mariano; cuando algo está estable pasa al sitio que usan los alumnos. Para
el alumno tiene que haber **una sola base** donde se acumulan siempre su registro
y su avance, sin migrar cada vez que cambia la app.

**Se puede, y es más seguro que tener dos bases**, siempre que se cumplan cinco
condiciones. Lo que se arriesga es concreto: una versión en desarrollo con un
error podría escribir mal datos reales. Lo que lo contiene:

1. **Las reglas mandan, no la pantalla.** Las dos apps pasan por las mismas
   reglas, que validan la forma de lo que se escribe (`hasOnly`, el `uid` de
   quien escribe, los roles válidos). Un error del sitio de desarrollo no puede
   escribir algo que el estable no podría escribir.
2. **Los cambios de datos sólo SUMAN** (*expandir, después contraer*): un campo
   nuevo se agrega y las dos versiones lo toleran; nunca se renombra ni se borra
   un campo mientras la versión estable lo use. Se saca recién cuando el
   estable ya no lo lee. Así no hay migraciones obligatorias.
3. **`config/sitio.esquema`** dice qué versión de los datos hay. Una app que
   encuentra un esquema más nuevo del que entiende **sólo lee**: no escribe.
4. **En desarrollo se prueba con cuentas de prueba** (`probador: true` en la
   ficha, la pone el admin) y clases de prueba. Los alumnos reales usan sólo el
   sitio estable. Un docente que prueba en desarrollo lo hace sobre una clase
   marcada de prueba.
5. **Las reglas son una sola para las dos apps**: un cambio de reglas se piensa
   para las dos versiones a la vez, se prueba en el emulador
   (`pruebas/reglas.mjs`) y lo publica Mauro.

**Y la red de seguridad**: copia diaria de toda la base en la bodega privada (la
ronda), y copia en `_historial/` antes de cada cambio del agente. Spark no tiene
restauración a un punto en el tiempo (PITR): la copia diaria es la que hay.

Lo que NO conviene: dos bases (una de prueba y una real) obligan a copiar datos
cada vez que algo pasa a estable, que es justo lo que se quiere evitar.

## El registro

`/registro.html` (7-nov-2026): la persona crea su cuenta con su mail y una
contraseña que elige ella, confirma el mail con el enlace que manda Firebase, y
al volver se crea su ficha con el rol de su invitación. Si la invitó un
profesor, queda como alumno suyo (v23). Sin invitación queda un **pedido de alumno**:
una ficha inactiva con `pidio`, que un administrador aprueba. Mientras espera sigue
probando y puede escribirles a los administradores, sólo texto (v23). La casilla de
`privacidad.html` es obligatoria; `acepto` guarda cuándo la marcó.

Quien prueba **sin cuenta** no deja nada en la base: su nivel vive en el aparato.

## Usuarios

`/usuarios.html` (7-nov-2026): administradores y docentes. El admin invita con
cualquier rol, cambia roles, suspende y marca «probador»; el docente invita sólo
alumnos. La invitación no manda mails: «Copiar mensaje» arma el texto con el link
de registro y lo manda una persona.

## La puerta

Desde el 8-nov-2026 la app (el sitio de desarrollo) **no se abre sin cuenta**:
`src/Puerta.jsx` pide el mail y la contraseña, lee la ficha `usuarios/{uid}` y la
sigue escuchando. Sin ficha manda al registro; con la ficha suspendida no deja
entrar (y si la suspenden con la app abierta, la cierra). El rol decide qué se
ve: «Mis tareas» para el alumno; Clases y tareas y Usuarios para docente y admin.
No hizo falta tocar las reglas: la ficha ya la puede leer su dueño.

## La migración, en partes

1. **Reglas v1 publicadas** y la base en el respaldo diario.
2. **Las personas**: la planilla de Mariano (hoja Alumnos) pasa a
   `invitaciones/` con su `usuario` viejo; cada alumno, al entrar la primera vez
   con su mail, crea su ficha y queda enlazado a su historia.
3. **La historia**: la hoja Ingresos pasa a `historico/{usuario}`; las clases y
   asignaciones de `clases.json`, a `clases/`.
4. **El avance de cada alumno vive hoy en SU teléfono** (`localStorage`: acordes,
   tareas hechas, ajustes), no en la planilla. Por eso la app, la primera vez
   que el alumno entra con su cuenta, ofrece **«Traer lo de este teléfono»** y
   lo sube a `progreso/{uid}`. Sin ese paso, el avance se perdería al cambiar de
   teléfono o de navegador.
5. **La app**: una sola versión con login; el rol decide qué se ve (Usuarios
   para el admin, Organizador para el docente, Mis tareas para el alumno).
   **Hecho en el sitio de desarrollo el 8-nov-2026** (ver «La puerta»). Los
   alumnos de la planilla se invitan de a muchos con «Invitar varios» en
   Usuarios, cada uno con su usuario viejo, antes de llevarlo al estable.
   **`clases.json` se retiró el 23-dic-2026**: las clases viven en `clases/` (`public/cuenta/clases-datos.js`) y lo hecho, en `progreso/{uid}.hechas`. (`config.json`, el
   `index.html` viejo y la copia de `clases.json` de `src/` salieron el
   14-dic-2026 —restos-1—: no los servía el build ni los leía nadie; el panel
   «Ingresos» del Organizador, que leía la planilla por Apps Script, también.) (`src/usuarios.json` salió antes, el 9-nov-2026:
   tenía el salt y el hash de cada usuario viejo en un repo público y no lo
   usaba nada —el login de la planilla va por Apps Script, y el Organizador
   importa ese archivo desde el teléfono—. Sigue en la historia de git: esas
   contraseñas se dan por expuestas.)

## Cupo

**El avance por día (v2):** cada alumno escribe su día cada 2 minutos mientras
practica, y al irse: con 50 alumnos de una hora diaria, unas 1.500 escrituras
por día contra 20.000 gratis; leer la pestaña «Alumnos» son unas decenas de
lecturas por alumno y por mes que se mira.


Con decenas de alumnos: unos cientos de lecturas y escrituras por día, contra
50.000 lecturas y 20.000 escrituras gratis. Cada regla que mira la ficha
(`get`) cuenta una lectura más por pedido; con este tamaño no se nota.
