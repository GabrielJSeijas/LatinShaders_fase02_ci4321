// Interfaz del juego (Angel): puntaje, camara activa, fuerza y la mira.
// Se dibuja al final del frame, encima de la escena, con proyeccion ortografica en
// pixeles del buffer: (0, 0) arriba a la izquierda, y hacia abajo.
//
// El texto sale de un atlas de letras (BoldPixels, del lab 06 del curso): una
// grilla de 16 columnas con un caracter ASCII por celda, empezando por el espacio
// (32). Las letras son blancas sobre fondo transparente, asi FF hace
// texel * color y el color de setColor pinta las letras.
//
// Todo se dibuja con quads de dos triangulos en un solo VBO dinamico (x, y, s, t).
// Los quads se juntan en un lote y cada lote se dibuja con un drawElements y un
// color: el panel, los cuadros de fuerza, la mira y el texto.
import { mat3, mat4 } from 'gl-matrix';
import { CANVAS_HEIGHT, CANVAS_WIDTH, COLOR_POWER_OFF, COLOR_POWER_ON } from '../constants';
import { CAMERA_NAMES, state } from '../state';
import { ATTRIB, FOG, LIGHTING, TEXTURE_2D } from '../vendor/ff/ff';
import type { Color, FixedFunction } from '../vendor/ff/ff';

// --- atlas BoldPixels-white.png (medido en el editor, coincide con la guia de FF)
const ATLAS_W = 145;
const ATLAS_H = 1412;
const CELL_W = 8; // ancho de una letra en pixeles del atlas
const CELL_H = 16;
const PITCH_X = 9; // de una celda a la siguiente: la letra + 1 pixel de linea de la grilla
const PITCH_Y = 17;
const BORDER = 1; // la linea de afuera de la grilla
const COLS = 16;
const FIRST_CODE = 32; // la primera celda es el espacio
const LAST_CODE = 126; // '~'. Lo que no este en ASCII imprimible se dibuja como '?'
const LETTER_SPACING = 0; // pixeles del atlas entre letras. Con 0 las minusculas quedan bien; las mayusculas llenan la celda y se pegan, por eso los textos no van en mayusculas

// escala entera para que cada pixel del atlas sea un cuadrado exacto en pantalla
const TEXT_SCALE = 2;

// --- colores
const COLOR_TEXT: Color = [1, 1, 1, 1];
const COLOR_SCORE: Color = [1, 0.85, 0.3, 1];
const COLOR_PANEL: Color = [0, 0, 0, 0.55];
const COLOR_CROSSHAIR: Color = [1, 1, 1, 0.9];
const COLOR_CROSSHAIR_OUTLINE: Color = [0, 0, 0, 0.6];

// --- layout, en pixeles del buffer (1024 x 768)
const MARGIN = 16;
const PADDING = 12;
const POWER_BOX = 22;
const POWER_GAP = 6;

// mira: 4 brazos alrededor del centro, con un hueco en el medio
const CROSS_GAP = 6;
const CROSS_LENGTH = 12;
const CROSS_THICKNESS = 2;
const CROSS_OUTLINE = 1;

// --- buffers. Se reservan una vez; cada frame solo se reescribe el VBO.
const MAX_QUADS = 256;
const FLOATS_PER_VERTEX = 4; // x, y, s, t
const FLOATS_PER_QUAD = 4 * FLOATS_PER_VERTEX;
const STRIDE_BYTES = FLOATS_PER_VERTEX * 4;
const UV_OFFSET_BYTES = 2 * 4;

export type Hud = {
  readonly vao: WebGLVertexArrayObject;
  readonly buffer: WebGLBuffer;
  readonly font: WebGLTexture;
};

const vertices = new Float32Array(MAX_QUADS * FLOATS_PER_QUAD);
let quadCount = 0;

const projection = mat4.ortho(mat4.create(), 0, CANVAS_WIDTH, CANVAS_HEIGHT, 0, -1, 1);
const identity4 = mat4.create();
const identity3 = mat3.create();
const savedTextureMatrix = mat3.create();

export function createHud(gl: WebGL2RenderingContext, font: WebGLTexture): Hud {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);

  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
  // la posicion va con 2 floats, WebGL completa z = 0
  gl.enableVertexAttribArray(ATTRIB.POSITION);
  gl.vertexAttribPointer(ATTRIB.POSITION, 2, gl.FLOAT, false, STRIDE_BYTES, 0);
  gl.enableVertexAttribArray(ATTRIB.UV);
  gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, STRIDE_BYTES, UV_OFFSET_BYTES);

  // Los indices siempre siguen el mismo patron (0 1 2, 0 2 3 por quad), asi que
  // se llenan una vez para el maximo y nunca cambian. Al dibujar solo cambia cuantos.
  const indices = new Uint16Array(MAX_QUADS * 6);
  for (let q = 0; q < MAX_QUADS; q++) {
    const v = q * 4;
    indices.set([v, v + 1, v + 2, v, v + 2, v + 3], q * 6);
  }
  const indexBuffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  gl.bindVertexArray(null);
  return { vao, buffer, font };
}

// --- armar quads

// Los vertices van antihorarios vistos en pantalla (abajo izq, abajo der, arriba der,
// arriba izq). La proyeccion pone la y grande abajo, asi que el CULL_FACE no los bota.
function pushQuad(
  left: number, top: number, right: number, bottom: number,
  s0: number, t0: number, s1: number, t1: number,
): void {
  if (quadCount >= MAX_QUADS) return; // no deberia pasar, pero mejor cortar que escribir fuera
  let o = quadCount * FLOATS_PER_QUAD;
  // se escribe directo en el arreglo para no crear uno nuevo por quad
  vertices[o++] = left; vertices[o++] = bottom; vertices[o++] = s0; vertices[o++] = t0;
  vertices[o++] = right; vertices[o++] = bottom; vertices[o++] = s1; vertices[o++] = t0;
  vertices[o++] = right; vertices[o++] = top; vertices[o++] = s1; vertices[o++] = t1;
  vertices[o++] = left; vertices[o++] = top; vertices[o++] = s0; vertices[o] = t1;
  quadCount++;
}

// rectangulo sin textura (las UV no importan)
function pushRect(x: number, y: number, w: number, h: number): void {
  pushQuad(x, y, x + w, y + h, 0, 0, 0, 0);
}

// Texto con la esquina de arriba a la izquierda en (x, y), en pixeles enteros.
function pushText(text: string, x: number, y: number): void {
  const w = CELL_W * TEXT_SCALE;
  const h = CELL_H * TEXT_SCALE;
  const advance = (CELL_W + LETTER_SPACING) * TEXT_SCALE;
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code < FIRST_CODE || code > LAST_CODE) code = 63; // '?'
    const index = code - FIRST_CODE;
    const col = index % COLS;
    const row = Math.floor(index / COLS); // la fila 0 es la de arriba de la imagen
    const px = BORDER + col * PITCH_X;
    const py = BORDER + row * PITCH_Y;
    // loadTexture prende UNPACK_FLIP_Y, asi que la fila de arriba de la imagen queda en t = 1
    const s0 = px / ATLAS_W;
    const s1 = (px + CELL_W) / ATLAS_W;
    const t1 = 1 - py / ATLAS_H;
    const t0 = 1 - (py + CELL_H) / ATLAS_H;
    const left = x + i * advance;
    pushQuad(left, y, left + w, y + h, s0, t0, s1, t1);
  }
}

function textWidth(text: string): number {
  return text.length * (CELL_W + LETTER_SPACING) * TEXT_SCALE - LETTER_SPACING * TEXT_SCALE;
}

// Sube los quads acumulados, los dibuja con un color y vacia el lote.
function drawBatch(gl: WebGL2RenderingContext, ff: FixedFunction, hud: Hud, color: Color, textured: boolean): void {
  if (quadCount === 0) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, hud.buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices, 0, quadCount * FLOATS_PER_QUAD);
  if (textured) {
    ff.enable(TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, hud.font);
  } else {
    ff.disable(TEXTURE_2D);
  }
  ff.setColor(color);
  ff.drawElements(gl.TRIANGLES, quadCount * 6, gl.UNSIGNED_SHORT, 0);
  quadCount = 0;
}

// --- mira (solo en primera persona)
function pushCrosshair(extra: number): void {
  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT / 2;
  const half = CROSS_THICKNESS / 2 + extra;
  const near = CROSS_GAP - extra;
  const len = CROSS_LENGTH + 2 * extra;
  pushRect(cx - near - len, cy - half, len, 2 * half); // izquierda
  pushRect(cx + near, cy - half, len, 2 * half); // derecha
  pushRect(cx - half, cy - near - len, 2 * half, len); // arriba
  pushRect(cx - half, cy + near, 2 * half, len); // abajo
  pushRect(cx - half, cy - half, 2 * half, 2 * half); // punto del centro
}

export function drawHud(gl: WebGL2RenderingContext, ff: FixedFunction, hud: Hud): void {
  // --- textos de este frame
  const scoreText = `Puntos: ${state.score}`;
  const cameraText = `Camara: ${CAMERA_NAMES[state.cameraMode]}`;
  const powerText = 'Fuerza:';
  const allDown = state.targets.length > 0 && state.targets.every((t) => !t.alive);
  const winText = 'Todos los objetivos destruidos! R para reiniciar';

  // --- guardar lo que vamos a cambiar. getState crea arreglos nuevos, pero es
  // una vez por frame (la guia de FF dice que eso esta bien).
  const saved = ff.getState();
  for (let i = 0; i < 9; i++) savedTextureMatrix[i] = saved.matrices.texture[i];

  // --- estado para 2D
  gl.disable(gl.DEPTH_TEST); // la interfaz siempre va encima
  ff.disable(LIGHTING);
  ff.disable(FOG);
  // La proyeccion y la vista 3D las vuelve a poner applyCamera al empezar el
  // proximo frame, por eso aqui no se restauran.
  ff.setProjectionMatrix(projection);
  ff.setViewMatrix(identity4);
  ff.setModelMatrix(identity4);
  ff.setNormalMatrix(identity3);
  ff.setTextureMatrix(identity3); // las UV de cada vertice ya eligen la letra
  gl.bindVertexArray(hud.vao);

  // --- layout de arriba (lo pide el enunciado): camara a la izquierda, puntaje al
  // centro y fuerza a la derecha. Cada uno con su panel, todos a la misma altura.
  const textY = MARGIN + PADDING;
  const panelH = CELL_H * TEXT_SCALE + 2 * PADDING;

  const cameraPanelW = textWidth(cameraText) + 2 * PADDING;
  const scorePanelW = textWidth(scoreText) + 2 * PADDING;
  const scorePanelX = Math.round((CANVAS_WIDTH - scorePanelW) / 2);

  // fuerza: "Fuerza:", un espacio y los tres cuadros
  const boxesW = 3 * POWER_BOX + 2 * POWER_GAP;
  const powerPanelW = textWidth(powerText) + CELL_W * TEXT_SCALE + boxesW + 2 * PADDING;
  const powerPanelX = CANVAS_WIDTH - MARGIN - powerPanelW;
  const powerX = powerPanelX + powerPanelW - PADDING - boxesW;

  pushRect(MARGIN, MARGIN, cameraPanelW, panelH);
  pushRect(scorePanelX, MARGIN, scorePanelW, panelH);
  pushRect(powerPanelX, MARGIN, powerPanelW, panelH);
  drawBatch(gl, ff, hud, COLOR_PANEL, false);

  // --- fuerza: tres cuadros, prendidos hasta state.power
  const boxY = textY + (CELL_H * TEXT_SCALE - POWER_BOX) / 2;
  for (let level = 1; level <= 3; level++) {
    if (level > state.power) pushRect(powerX + (level - 1) * (POWER_BOX + POWER_GAP), boxY, POWER_BOX, POWER_BOX);
  }
  drawBatch(gl, ff, hud, COLOR_POWER_OFF, false);
  for (let level = 1; level <= state.power; level++) {
    pushRect(powerX + (level - 1) * (POWER_BOX + POWER_GAP), boxY, POWER_BOX, POWER_BOX);
  }
  drawBatch(gl, ff, hud, COLOR_POWER_ON, false);

  // --- mira: primero un borde oscuro un poco mas grande, asi se ve sobre el cielo
  if (state.cameraMode === 2) {
    pushCrosshair(CROSS_OUTLINE);
    drawBatch(gl, ff, hud, COLOR_CROSSHAIR_OUTLINE, false);
    pushCrosshair(0);
    drawBatch(gl, ff, hud, COLOR_CROSSHAIR, false);
  }

  // --- mensaje al tumbar todos los objetivos, centrado abajo
  if (allDown) {
    const w = textWidth(winText);
    const x = Math.round((CANVAS_WIDTH - w) / 2);
    const y = CANVAS_HEIGHT - MARGIN - PADDING - CELL_H * TEXT_SCALE;
    pushRect(x - PADDING, y - PADDING, w + 2 * PADDING, CELL_H * TEXT_SCALE + 2 * PADDING);
    drawBatch(gl, ff, hud, COLOR_PANEL, false);
    pushText(winText, x, y);
    drawBatch(gl, ff, hud, COLOR_SCORE, true);
  }

  // --- textos
  pushText(scoreText, scorePanelX + PADDING, textY);
  drawBatch(gl, ff, hud, COLOR_SCORE, true);
  pushText(cameraText, MARGIN + PADDING, textY);
  pushText(powerText, powerPanelX + PADDING, textY);
  drawBatch(gl, ff, hud, COLOR_TEXT, true);

  // --- dejar todo como estaba
  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);
  ff.setTextureMatrix(savedTextureMatrix);
  if (saved.capabilities[TEXTURE_2D]) ff.enable(TEXTURE_2D);
  else ff.disable(TEXTURE_2D);
  if (saved.capabilities[LIGHTING]) ff.enable(LIGHTING);
  if (saved.capabilities[FOG]) ff.enable(FOG);
  ff.setColor([1, 1, 1, 1]); // el color inicial de FF
}
