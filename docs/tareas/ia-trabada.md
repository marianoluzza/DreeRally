# IA trabada o perdida

## Pedido

> vamos con lo de ia trabada y fijate que también me pasó una sola vez pero veamos si hay algo que
> lo pueda prevenir, en un pista la ia se sale y al intentar volver queda dando vueltas en círculo,
> fue una única vez en muchisimas carreras pero miremoslo por las dudas

Punto del ROADMAP (sección 3, mejoras propias):

> **IA trabada contra una pared.** De frente a un borde sigue acelerando hasta que otro coche la
> empuja; el modo de retroceso (`dword_4A7E80`) nunca se activa, tampoco en `dr.exe`. Por ejemplo,
> marcha atrás girando tras unos segundos sin avanzar.

## Reglas

- **R1.** Un rival trabado de frente contra un borde sale solo: "marcha atrás girando tras unos
  segundos sin avanzar".
- **R2.** Un rival que se sale de la pista y "al intentar volver queda dando vueltas en círculo"
  vuelve a la pista.
- **R3.** Es una mejora propia: commit aparte, no va al PR de upstream. Mientras el rival avanza, la
  IA hace exactamente lo mismo que el `dr.exe`.

## Lo que muestra el código

- La IA (`calculateIAMovements_40AFC0`, `dr.c`) dobla según dos sensores a 40 px adelante, a ±26°,
  que leen el mapa `TRn-LR1` (valores 0 a 15). Dobla a la derecha si el sensor izquierdo lee menos
  de 7 y a la izquierda si el derecho lee 10 o más. Coincide con el ensamblador (0x40B3C8..0x40B3F3);
  el `abs()` de la traducción no cambia nada porque los valores nunca pasan de 15.
- No sabe hacia dónde queda la pista: no mira las zonas. Fuera de la pista los dos sensores leen
  valores bajos, dobla siempre a la derecha y da vueltas (R2).
- Contra una pared, el choque frontal (`dword_4A7E94`) solo le corta el acelerador 100 cuadros
  (`dword_4A7E84`); mientras choca no puede doblar (`dword_4A7D18/1C`), y vuelve a acelerar contra la
  pared (R1). El modo de retroceso `dword_4A7E80` nunca recibe un valor, tampoco en `dr.exe`.
- El avance en la carrera es `currentLap * circuitVaiZones + actualVaiZone`: el mapa `TRn-VAI` numera
  las zonas de 1 a N (17 a 31 según la pista) y la zona sube cuando una esquina delantera toca la
  siguiente. Una vuelta tarda unos 13 s, así que se pasa de zona más o menos cada medio segundo.

## Diseño

`race/aiRecovery.c`, llamado al final de la IA de cada rival:

- Si la zona no avanza en 5 s (350 cuadros de 14 ms), el rival entra en rescate y se loguea
  `ia: rescate inicio`.
- En el rescate apunta a un punto unos 40 px adelante en el camino más corto, sin paredes, hasta la zona siguiente. Los primeros 45 cuadros, si
  está casi quieto, va marcha atrás girando hacia ella. Después gira (también parado) y acelera
  cuando apunta a menos de 45°.
- Sale del rescate apenas avanza de zona (`ia: rescate fin motivo=avanzo`) o a los 5 s
  (`motivo=tiempo`). Si sigue sin avanzar, vuelve a entrar.
- Prueba: `DREERALLY_FORCE_AI_BACKWARDS=1` larga al primer rival dado vuelta.

## Tareas

- [x] Módulo de rescate y llamada desde la IA.
- [x] Variable de prueba y documentación (`doc/DEVELOPMENT.md`, ROADMAP).
- [x] Prueba en el juego: rival dado vuelta, que vuelva a la pista.
- [x] Carreras normales: ver en el log que el rescate no salta de más.
- [x] Release.

## Registro
- 28/11, rival dado vuelta en 6 pistas: volvió solo o con el rescate en 5 de 6. En TR3 (Utopia/Complex)
  quedó encerrado en el rincón al sur del edificio (capturas de Mariano): apuntaba en línea recta a la
  zona siguiente y el edificio estaba en el medio. El log mostró choque frontal y velocidad 0 al acelerar.
- Cambios: marcha atrás cada vez que queda casi quieto 45 cuadros; el objetivo sale de un camino
  (búsqueda en anchura sobre celdas de 4 px) que esquiva las paredes del mapa `TRn-MAS` (nibble bajo
  < 4, la regla de `calculateUserMovements`), hasta la zona siguiente del mapa `TRn-VAI`. Simulado
  con los mapas de TR3: desde (430,323) el camino va al este y sube por el carril de x≈474.
- Más margen (el camino busca 12 px libres de pared y se va pegando si no hay paso) y, a los 5 s sin
  avanzar, reintento en vez de volver a la IA del original (fuera de la pista da vueltas en círculo).
  Tres intentos como mucho.
- Prueba en TR3 con el rival dado vuelta, 7 carreras: en 6 entró en rescate y avanzó de zona en un solo
  intento, en 205 a 275 cuadros (3 a 4 s); en la otra volvió solo. Sin reintentos ni errores. Mariano:
  "mucho mejor".
- Release sin variables de prueba, 20 carreras en 9 pistas (TR2, TR3, TR4, TR6, TR7, TR9, con
  invertidas): un solo rescate, el piloto 3 en TR9 vuelta 4, que iba a velocidad 4,27 pero llevaba 5 s
  en la zona 6; llegó a la 7 en 15 cuadros. Sin errores, ProcDump sin avisos, salida con código 0.
