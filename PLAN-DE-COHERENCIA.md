# Plan de coherencia de BandoMaps — 3-dic-2026

Pedido de Mauro: «establecé un plan de modificación general para que todo sea coherente». Qué es **coherente**: lo que dice el código, lo que dicen los
documentos, lo que dice el panel y la forma de trabajar cuentan **lo mismo**, y lo que pasó del 22 al 28-nov **no vuelve a pasar**.

## Por qué se desordenó (una sola causa)

Mariano sube **archivos completos** desde la copia con la que trabaja su chat. Cuando esa copia es **vieja**, pisa sin querer lo que se arregló después
(el 9-nov, la medición del avance; el 23, el 27 y el 28-nov, la clave de Ejecución). Cuando el archivo va a la **carpeta equivocada**, queda una copia que nadie
usa (`disposicion.jsx`, 26-nov) y su mejora no llega a la app. Y nada frena una subida mala: **la ronda la detecta al día siguiente**.

## Las cuatro capas, y quién dice la verdad en cada una

| Capa | Dónde | Quién la mantiene | La comprueba |
|---|---|---|---|
| Código | `src/`, `public/` | Mariano con su chat (y Claude en lo mecánico) | `pruebas/*.mjs`, `humo.mjs` |
| Documentación | `README`, `CLAUDE.md`, `ARQUITECTURA`, `HISTORIA`, `MUESTRAS`, `GUIA-PARA-TU-CHAT`, los `LEEME.md` de cada carpeta | **la ronda, cada vez que comprueba una subida de Mariano** | `arquitectura.mjs` (que cada carpeta tenga su `LEEME.md`) y la lectura de la ronda |
| Panel | pendientes `harmonia:*`, consultas a Mariano, `ESTADO-ACTUAL.md` de `datos` | Claude | el panel mismo («Lo primero») |
| Forma de trabajar | la guía de Mariano y la de su chat, `ronda/trabajos/130-…` | Claude, con OK de Mauro | que el mismo error no se repita |

**Regla para que no se vuelvan a separar:** *la ronda que comprueba una subida de Mariano deja, en la misma tanda, los documentos diciendo lo que el código hace*
(lo que se agregó, lo que se sacó, qué banco quedó en rojo). Un número que se repite en un documento (líneas de un archivo, casos de un banco, pestañas)
se actualiza o se saca: **ante una diferencia, manda el archivo**.

## Las fases

| # | Qué | Quién | Cómo se sabe que está hecho | Estado |
|---|---|---|---|---|
| **0** | **Lo mecánico**: `calcAnchos` ampliada pasa a `shared/bandoneon/disposicion.jsx` y se borra la copia; `EjecucionTab.jsx` vuelve a `CLAVES.ejecucion`; foto de humo al día | Claude | `arquitectura.mjs` 12 de 12; humo sin errores | **hecho (3-dic)** |
| **0** | **Documentación al día** con lo de Mariano (Ejecución, Bandoneón, muestras) y la guía **simplificada** (Parte 1: 4 pasos y una tabla; la historia, al final) | Claude | los documentos describen lo que hay | **hecho (3-dic)** |
| **0** | **Cómo se pregunta**: regla común (`PROTOCOLO-INTERFAZ` § 15, «Cómo preguntarle a Mariano» en la guía del chat, trabajo 130 e y f) | Claude | una pregunta = una oración + 2 o 3 botones | **hecho (3-dic)** |
| **1** | **Dos decisiones de Mariano**, en el panel, con botones: ¿sacó a propósito el «Mapa de alturas», el «Valores por defecto» y el interruptor «Sonido»? ¿Qué se hace con las muestras del 28-nov? | Mariano contesta; Claude registra | las dos consultas contestadas | **abierto** (`harmonia:C4`, `C5`) |
| **2** | **Las muestras** según lo que conteste: subir los originales que faltan y volver a coserlas, o volver al estado del 24-nov (`2a54ea1`) | Claude (con los originales de Mariano) | `muestras.mjs` en verde | espera la fase 1 |
| **3** | **Funciones sacadas**: si no fue a propósito, devolverlas; si fue a propósito, borrar lo que quedó sin uso (`MapaAlturas`, `clearBtns`) y dejarlo escrito | Mariano / Claude | los documentos y el código dicen lo mismo | espera la fase 1 |
| **4** | **Frenar la subida mala antes de que llegue a `main`** (decisión de Mauro, ver abajo) | Mauro decide; Claude arma | una subida con rojo no se mezcla, o se avisa en el momento | **para decidir** (`harmonia:C6`) |
| **5** | **Un documento que falta**: la cabecera de `disposicionReal.js` cita un `DISPOSICION-REAL.md` que no está en el repositorio: que Mariano lo suba, o se saca la mención | Mariano / Claude | la mención apunta a algo que existe | abierto |
| **6** | **Cierre**: todos los bancos en verde, `C2`, `C3` y `H12` cerrados, `ESTADO-ACTUAL.md` y `HISTORIA.md` al día | Claude | `node pruebas/…` todo verde, panel sin pendientes de esto | al final |

## Lo que le toca decidir a Mauro (fase 4), con recomendación

El problema de fondo es que **hoy una subida mala llega a `main` y se descubre al día siguiente**. Tres maneras de frenarlo, de menos a más cambio:

1. **Un aviso en el momento** *(recomendada)*: una comprobación automática en GitHub (un *workflow* sin claves) que corre los bancos en cada subida y deja la ✗ roja **en la misma subida**, con el nombre del banco. Mariano ya mira esa marca (la ✓/✗ de la guía). No frena nada, pero avisa en 2 minutos y no a las 24 horas. Cuesta minutos de GitHub Actions: hay que confirmar que entra en el cupo gratuito (`PROTOCOLO-DESARROLLO` § 13) antes de armarlo.
2. **Que la ronda corra más de una vez por día** cuando Mariano subió algo: se detecta antes, sin tocar GitHub.
3. **Que las subidas de Mariano pasen por una rama** y Claude las mezcle a `main` después de comprobarlas. Es lo más seguro y lo que más cambia cómo trabaja él (el 14-nov se decidió «directo a `main`»): sólo si las otras no alcanzan.

Mientras tanto sigue lo de siempre: la ronda comprueba cada subida, arregla **lo mecánico** y cuenta, y **pregunta con botones** lo que decide una persona
(`ronda/trabajos/130-bandomaps-commits.md`, e y f).

## Qué se considera «mecánico» y qué no

- **Se arregla y se cuenta** (sin preguntar): una clave `bandomaps_…` escrita a mano que ya está en `claves.js`; un archivo que es copia de otro de `shared/`; una foto de humo
  que cambió por lo que el commit quiso.
- **Se pregunta** (a Mariano, con botones): una función que desapareció de la pantalla; qué muestras valen.
- **Se le deja a Mauro**: reglas de Firestore, cuentas, plata, borrar algo, publicar.
