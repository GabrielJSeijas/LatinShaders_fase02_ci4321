# Fase 2: Tanque (LatinShaders)

Juego 3D en WebGL2 y TypeScript. Un tanque se mueve por el escenario, apunta y dispara a
tres objetivos. Tiene tres cámaras, skybox, cajas texturizadas con colisión, arbustos como
billboards cilíndricos y una interfaz 2D con texto hecho con font mapping.

Todo se dibuja con **FixedFunction (FF) v1.2** de la materia, sin modificarlo. La interfaz
se dibuja con WebGL, sin HTML ni DOM.

CI4321 Computación Gráfica I, Universidad Simón Bolívar.

## Equipo

- Gabriel Seijas: árbol de escena y tanque, movimiento, cámaras, UVs y texturas, skybox,
  cambio de color, cajas y colisión AABB.
- Angel Valero: interfaz 2D con font mapping, mira, billboards, apuntado fino según la
  fuerza y deslizamiento del tanque contra las cajas.

## Requisitos

- Node.js 20.19 o superior (o 22.12 o superior)
- npm
- Un navegador con soporte de WebGL2

## Cómo ejecutarlo

```
npm install
npm run dev
```

Y abrir `http://localhost:5173` en el navegador.

## Controles

| Tecla | Acción |
| --- | --- |
| <kbd>W</kbd> <kbd>S</kbd> | Avanzar y retroceder (hacia donde apunta la base) |
| <kbd>A</kbd> <kbd>D</kbd> | Girar la base |
| <kbd>←</kbd> <kbd>→</kbd> | Girar la torreta |
| <kbd>↑</kbd> <kbd>↓</kbd> | Subir y bajar el cañón (de 5° a 90°) |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> | Elegir el nivel de fuerza |
| <kbd>F</kbd> | Pasar al siguiente nivel de fuerza |
| <kbd>Espacio</kbd> | Disparar (si no hay una bala en el aire) |
| <kbd>C</kbd> | Cambiar de cámara: tercera persona, cenital, primera persona |
| <kbd>V</kbd> | Cambiar el color del tanque |
| <kbd>R</kbd> | Reiniciar el juego |

En la interfaz se ve la cámara activa (arriba a la izquierda), el puntaje (arriba al
centro) y la fuerza (arriba a la derecha). En primera persona aparece la mira. La línea
blanca que sale del cañón es la vista previa de la trayectoria. Con más fuerza el cañón y
la torreta se mueven más lento, para apuntar con precisión.

## Otros comandos

| Comando | Acción |
| --- | --- |
| `npm run build` | Comprueba los tipos con `tsc` y compila a `dist/` |
| `npm run preview` | Sirve localmente el `dist/` ya compilado |
| `npx tsc --noEmit` | Solo la comprobación de tipos |

### Probar que la física no depende de los FPS

Con `?fps=` en la URL se limitan los FPS:

```
http://localhost:5173/?fps=30
```

Si se dispara con la misma fuerza y el mismo ángulo con distintos FPS, la bala cae en el
mismo punto, porque la física avanza en pasos fijos de 1/120 s con un acumulador. El
limitador solo puede bajar los FPS: `?fps=30` sirve en cualquier pantalla, pero para ver 144
FPS hace falta un monitor de 144 Hz. Además redondea a un divisor de los Hz de la pantalla,
porque se salta frames enteros (en 60 Hz, pedir 45 da 30).

También hay una prueba automática. Con `npm run dev` abierto, en la consola del navegador:

```js
(await import('/src/game/fps-check.ts')).fpsCheck()
```

Simula los mismos tiros a 30 y a 144 FPS y muestra una tabla comparando los resultados
(reinicia la partida al terminar).

## Estructura del proyecto

```
index.html                    página y canvas
src/main.ts                   arranque de WebGL, carga de texturas y game loop
src/constants.ts              tamaño del canvas, layout del vértice y paleta
src/state.ts                  estado del juego y posiciones de los obstáculos
src/scene/node.ts             árbol de escena (transformaciones jerárquicas)
src/geometry/                 mallas de esfera, caja y cilindro con normales y UVs
src/render/
  turret.ts                   tanque armado sobre el árbol y muzzleTransform
  camera.ts                   las tres cámaras
  skybox.ts                   cielo
  obstacles.ts                cajas y pared texturizadas
  billboards.ts               arbustos (billboards cilíndricos)
  hud.ts                      interfaz 2D, font mapping y mira
  texture.ts                  carga de texturas
  scene.ts                    iluminación y suelo
  targets.ts                  objetivos y bala
  preview.ts                  vista previa de trayectoria
  explosion.ts                easter egg: la bala te cae encima con un tiro vertical
src/game/
  input.ts                    teclado y movimiento
  physics.ts                  tiro parabólico con paso fijo
  collision.ts                bala-objetivo y tanque-obstáculo (AABB)
  fps-check.ts                prueba de 30 vs 144 FPS (no es parte del juego)
src/textures/                 imágenes
src/vendor/ff/                FF v1.2 (no se modifica)
docs/                         bitácoras y documentación de FF
```

## El game loop

Cada frame hace tres cosas en este orden:

1. `processInput(dt)` aplica lo que se apretó en el teclado.
2. `update(dt)` mueve la física y revisa las colisiones.
3. `render(...)` dibuja.

Las mantuvimos separadas: `render` no cambia el estado y `update` no llama a WebGL. El `dt`
tiene un tope de 0.1 s, porque `requestAnimationFrame` se pausa cuando la pestaña está
oculta y al volver la bala pegaba un salto. La física avanza en pasos fijos de 1/120 s con un
acumulador, así que la trayectoria sale igual a 30, 60 o 144 FPS.

## Notas de implementación

- Cada nodo del árbol de escena guarda su transformación local. La matriz de mundo es la
  del padre por la local, recorriendo el árbol: tanque → torreta → pivote del cañón. La
  escala va aparte y no se hereda.
- La bala, la vista previa y la cámara de primera persona salen de la matriz del pivote,
  así que siempre coinciden con la punta del cañón.
- La colisión usa cajas alineadas con los ejes (AABB). El tanque se mueve un eje a la vez,
  así se desliza por las paredes.
- El skybox es una esfera centrada en la cámara que se dibuja primero, sin escribir
  profundidad.
- Los arbustos giran en Y para mirar a la cámara. En la cenital además se inclinan hacia
  ella. No colisionan con nada.
- FF corre con `debug: true` y la consola tiene que quedar limpia.

## Problemas frecuentes

- **Página en blanco o "WebGL2 no está disponible."** Activar la aceleración por hardware en
  el navegador o probar con otro.
- **El puerto 5173 está ocupado.** Cerrar el otro proceso o usar `npx vite --port 3000`.

## Créditos de los recursos

- `camo.png`, `Wood_07-512x512.png` y `bush.png`: texturas del repositorio del curso
  ([jorge-codes/computer-graphics-usb](https://github.com/jorge-codes/computer-graphics-usb),
  `lab/05_texture_webgl`). El curso indica que sus autores no se conocen.
- `BoldPixels-white.png`: fuente BoldPixels, tomada del repositorio del curso.
- `sky.png`, `power-cell.png` y `crosshair.png`: texturas propias, generadas con un script.
- FixedFunction (FF) v1.2: módulo de la materia.
- [gl-matrix](https://glmatrix.net/): matrices y vectores.
