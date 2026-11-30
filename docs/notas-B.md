# Notas - Persona B (entrada, fisica, colision)

Lo que fuimos decidiendo y los problemas que salieron, para el video y el PDF.

## Checkpoint 1 - juego jugable (2026-10-31)

### Objetivo
Hacer todo lo de `src/game/`: flechas con limites y movimiento suave, fuerza con 1/2/3/F,
disparo con Espacio, R para reiniciar, el vuelo parabolico y la colision con los objetivos.
Sin tocar `state.ts` ni `main.ts`, y sin cambiar las firmas de `stepProjectile` y
`muzzleTransform` porque la parte de render las usa.

### Decisiones

- **Paso fijo con acumulador.** El dt del frame no se usa para integrar, solo se suma a
  un acumulador y la bala avanza de a `FIXED_DT = 1/120 s`. A 30 FPS salen unos 4 pasos
  por frame y a 144 salen 0 o 1, pero las posiciones son las mismas (paso 1, paso 2...).
  Lo unico que cambia es cuantas se alcanzan a dibujar.
- **Colision y suelo en cada paso, no una vez por frame.** Si se revisa por frame, a 30 FPS
  la bala avanza como 0.5 unidades entre revisiones y puede atravesar un objetivo que a
  144 FPS si golpea. Por eso `updatePhysics` llama a `hitTest()` dentro del while.
  `checkCollisions()` quedo solo porque `main.ts` la llama.
- **Maximo 15 pasos por frame**, por si algun frame tarda demasiado. Con el `MAX_DT = 0.1`
  de `main.ts` nunca pasa de 12, asi que en la practica no se activa.
- **Esfera contra esfera** comparando al cuadrado:
  `|bala - objetivo|^2 <= (r_bala + r_objetivo)^2`, asi no hace falta sacar raiz.
- **La bala termina cuando el borde de abajo toca el suelo** (`y - r <= 0`), no el centro.
  Si le pega a un objetivo tambien se para, o sea un tiro tumba uno solo.
- **Bala en reposo pegada a la punta**: mientras no vuela, `updatePhysics` copia la
  posicion de `muzzleTransform`.
- **Disparo**: `vel = dir * POWER_SPEEDS[power - 1]`. `dir` ya viene normalizado, asi que la
  rapidez es justo la de la fuerza elegida. El acumulador se pone en 0 al disparar.
- **Dos tipos de tecla.** Para las flechas importa si estan apretadas (un `Set`); las demas
  se guardan en una cola y `processInput` las procesa una vez por frame. El auto-repeat se
  ignora (`e.repeat`), asi mantener Espacio no dispara varias veces.
- **Movimiento suave (el extra).** La flecha no mueve la posicion, dice a que velocidad
  queremos ir (+max, -max o 0). La velocidad real se acerca a esa con una aceleracion
  (0.25 s hasta la maxima) y frena mas rapido al soltar o al cambiar de sentido. Todo con
  dt. Torreta a 4 u/s, canon a 60 grados/s.
- **Limites inclusivos.** Si se pasa, se recorta al valor del limite y la velocidad queda en
  0, asi 5 y 90 grados (y x = -4 / 4) se pueden alcanzar de verdad.
- **Con la bala en el aire se puede mover, apuntar y cambiar la fuerza**, solo cuenta para el
  siguiente tiro. Espacio no hace nada hasta que la bala termine.
- **Detalles del teclado**: `preventDefault` en flechas y Espacio porque si no la pagina hace
  scroll. Con Ctrl/Alt/Cmd la tecla se le deja al navegador (Ctrl+R recarga, no reinicia el
  juego). Si se pierde el foco de la ventana se sueltan las flechas, porque el `keyup` nunca
  llega y la torreta seguia moviendose sola.

### Prueba de 30 vs 144 FPS (`src/game/fps-check.ts`)

Con `npm run dev` abierto, en la consola del navegador:

```js
(await import('/src/game/fps-check.ts')).fpsCheck()
```

Le pasa al `updatePhysics` real frames de 1/30 y de 1/144 y compara cada posicion con una
corrida de referencia de un paso por frame. Prueba las 3 fuerzas con 5, 30, 45, 60 y 90
grados y ademas busca un tiro que le pegue a cada objetivo. Ojo que al final reinicia la
partida.

Resultados:

- En los 18 casos: 0 puntos fuera de la curva, mismo punto final y mismo objetivo tumbado.
- La ultima columna es para comparar: integrando directo con el dt del frame (sin paso fijo)
  el mismo tiro cae hasta ~0.3 unidades mas lejos o mas cerca segun los FPS. Ese es el error
  que nos evita el acumulador.
- Tiros que aciertan con la torreta real (pivote a 1.0, tubo de 1.9), con la torreta en la x
  del objetivo: objetivo 0 con fuerza 1 a 5 grados, objetivo 1 con fuerza 2 a 20.5 y objetivo
  2 con fuerza 3 a 17. Cada fuerza le pega al menos a uno. (Con la torreta provisional eran
  10.5, 24.5 y 19.5.)

### Limitador de FPS

Para grabar la comparacion hacia falta poder bajar los FPS. Yo propuse una version con
`setTimeout`, pero A lo hizo saltando frames de `requestAnimationFrame` con `?fps=N` en la
URL, que es mas simple. La diferencia es que asi solo se pueden bajar los FPS: para mostrar
144 hay que grabar en un monitor de 144 Hz. Esta explicado en `main.ts` y en las notas de A.

### Dificultades

- **Probar sin navegador.** El proyecto no tiene test runner y Node no entiende los imports
  sin extension que usa Vite. Lo resolvimos compilando con `vite build --ssr` y corriendo eso
  con Node. Para el teclado usamos un `window` falso (un `EventTarget`) y le mandamos eventos.
- **Al arrancar desde quieto frenaba en vez de acelerar.** La primera version decidia frenar
  cuando los signos de la velocidad y del objetivo no coincidian, pero `Math.sign(0)` es 0,
  entonces al arrancar usaba la desaceleracion. Lo cambiamos a `vel * target < 0`, que solo
  se cumple cuando cambia de sentido.
- **A 144 FPS el primer frame no da ningun paso** (1/144 es menos que 1/120) y la bala sigue
  en la punta. En la prueba contamos la punta como primer punto de la curva.

### Integracion con la torreta real (2026-10-31)

Se mezclo `main` (torreta, objetivos, bala, barras de fuerza y vista previa) en `juego` sin
conflictos, porque A no toco `src/game/` ni `state.ts` y `muzzleTransform` quedo con la misma
firma. Pasaron el build, `fpsCheck()` (tambien desde el navegador) y las pruebas del teclado.
Tambien lo probamos jugando: la torreta llega a los dos limites, el canon sube a 90 y con
fuerza 3 se tumba el objetivo del fondo.

Habia una diferencia con la vista previa: la linea terminaba cuando el centro llegaba a
y = 0 y la bala real cuando el borde toca el suelo, asi que la linea quedaba 0.15 mas
larga. Se lo dijimos a A y ya lo corrigio.

### Pendientes

- Si en el checkpoint 2 cambian `POWER_SPEEDS` o los objetivos, correr `fpsCheck()` de nuevo
  para ver que cada fuerza siga acertando alguno.
- A 144 Hz con `FIXED_DT = 1/120` hay frames sin paso y la bala se puede ver un poco a
  saltos. Se arreglaria interpolando entre los dos ultimos pasos al dibujar, pero habria que
  agregar un campo a `state.ts`. Lo dejamos como mejora opcional.

## Fase 2 - interfaz y billboards (2026-11-30)

### Interfaz (`src/render/hud.ts`)

- **Proyeccion ortografica en pixeles del buffer** (1024 x 768, y hacia abajo). Se dibuja
  al final de `render()`. `applyCamera` vuelve a poner la proyeccion 3D al empezar el
  frame siguiente, asi que no hace falta restaurarla.
- **Fuente BoldPixels** (atlas del lab 06 del curso, la version blanca sobre fondo
  transparente). Grilla de 16 columnas, celdas de 8 x 16 con una linea de 1 pixel entre
  ellas, empezando por el espacio (ASCII 32). Se carga con `NEAREST` y se dibuja a escala
  2 para que cada pixel del atlas sea un cuadrado exacto.
- **Un solo VBO dinamico** (`x y s t`) para todos los quads. Los indices siguen siempre el
  mismo patron, asi que se llenan una vez para 256 quads y no cambian. Cada frame solo se
  reescribe el VBO con `bufferSubData`. Los quads se juntan en lotes por color: panel,
  cuadros de fuerza, mira y texto.
- **Estado**: se apagan luz, niebla y depth test mientras se dibuja. Con `ff.getState()`
  (una vez por frame) se guardan `TEXTURE_2D`, la luz y la matriz de textura, y al final
  se dejan como estaban.
- La mira sale solo en primera persona. Tiene un borde oscuro un poco mas grande debajo,
  porque en esa camara casi siempre se ve cielo y una mira blanca sola no se notaba.

### Billboards (`src/render/billboards.ts`)

- 12 arbustos con `bush.png`. Cada uno es un quad que gira en Y para mirar a
  `cameraEye()` (billboard cilindrico): angulo = `atan2(dx, dz)`.
- **Cenital**: desde arriba un billboard cilindrico se ve de canto, como una raya. En esa
  camara ademas se inclina hacia atras sobre su base hasta mirar al ojo.
- **Transparencia**: FF no tiene alpha test y los texels transparentes escriben
  profundidad. Por eso van despues de todo lo opaco, ordenados del mas lejano al mas
  cercano, y con `depthMask(false)`.
- Sin luz, asi el arbusto se ve igual desde cualquier lado.

### Apuntado fino segun la fuerza (`src/game/input.ts`)

- A fuerza 3 un grado de canon mueve mucho el punto de caida y costaba corregir. Ahora
  la velocidad, la aceleracion y el freno del canon, y el giro de la torreta, se
  multiplican por 1, 0.6 o 0.35 segun la fuerza. Se escalan juntos para que siga
  tardando 0.25 s en arrancar y en frenar.
- Medido en el navegador con la flecha arriba: mantenerla 0.5 s sube 29, 18 y 10 grados
  con fuerza 1, 2 y 3. Un toque de 0.1 s mueve 2.4, 1.4 y 0.9 grados.

### Tanque que se atascaba en las cajas (`collision.ts` e `input.ts`)

- **El problema.** Al chocar con una caja en diagonal el tanque casi no avanzaba: se
  arrastraba a 0.5 u/s en vez de deslizarse por la cara. `collideTank` ponia la velocidad
  en 0 en cada frame que tocaba la caja, y la aceleracion solo alcanzaba a subirla a
  0.23 u/s antes del siguiente frame.
- **Problema escondido.** El empuje elegia el eje de menor solapamiento. En la pared de
  bloques, al pasar de un bloque al siguiente, el solapamiento con el bloque nuevo en X
  podia ser mas chico que el de Z y lo empujaba hacia atras (se trababa en las uniones).
- **Arreglo.** `moveTank(dx, dz)` mueve un eje a la vez: primero X, despues Z. Si un eje
  queda dentro de una caja, el tanque se deja justo en esa cara y el otro eje sigue
  libre, asi se desliza. La velocidad ya no va a 0: se topa a la parte del avance que
  va a lo largo de la pared (`TANK_MAX_SPEED * |componente libre|`). De frente da 0 y se
  para; a 45 grados se desliza a 3.5. Es un tope y no un factor, porque multiplicar la
  velocidad en cada frame la llevaria a 0 otra vez.
- **Medido en el navegador.** A 45 grados contra la caja de (6, -3) se desliza a 3.54
  (antes 0). A lo largo de la pared cruza las tres uniones a 4.92 sin frenar, en los dos
  sentidos. De frente se para y con S sale de inmediato.

### Dificultades

- **Letras muy separadas.** Con 1 pixel de espacio entre letras (lo que trae la guia de
  FF) las minusculas quedaban como "T e r c e r a". Con 0 se ven bien, pero las mayusculas
  llenan la celda y se pegan. Los textos quedaron con mayuscula solo al principio.

### Prueba

Chrome headless por el protocolo de DevTools: cambiar las tres camaras con la C, subir la
fuerza, tumbar los objetivos desde la consola y girar el tanque. En cada caso se tomo una
captura y la consola quedo sin avisos de FF.
