// Aqui se dibuja la interfaz con el texto y la mira
import { mat3, mat4 } from 'gl-matrix';
import { CANVAS_HEIGHT, CANVAS_WIDTH, COLOR_POWER_OFF, COLOR_POWER_ON } from '../constants';
import { CAMERA_NAMES, state } from '../state';
import { ATTRIB, FOG, LIGHTING, TEXTURE_2D } from '../vendor/ff/ff';
import type { Color, FixedFunction } from '../vendor/ff/ff';

const ATLAS_W = 145;
const ATLAS_H = 1412;
const CELL_W = 8;
const CELL_H = 16;
const PITCH_X = 9;
const PITCH_Y = 17;
const BORDER = 1;
const COLS = 16;
const FIRST_CODE = 32;
const LAST_CODE = 126;
const LETTER_SPACING = 0;

const TEXT_SCALE = 2;

const COLOR_TEXT: Color = [1, 1, 1, 1];
const COLOR_SCORE: Color = [1, 0.85, 0.3, 1];
const COLOR_PANEL: Color = [0, 0, 0, 0.55];
const COLOR_IMAGE: Color = [1, 1, 1, 1];

const MARGIN = 16;
const PADDING = 12;
const POWER_BOX = 22;
const POWER_GAP = 6;

const CROSS_SIZE = 19 * TEXT_SCALE;

const MAX_QUADS = 256;
const FLOATS_PER_VERTEX = 4;
const FLOATS_PER_QUAD = 4 * FLOATS_PER_VERTEX;
const STRIDE_BYTES = FLOATS_PER_VERTEX * 4;
const UV_OFFSET_BYTES = 2 * 4;

export type Hud = {
  readonly vao: WebGLVertexArrayObject;
  readonly buffer: WebGLBuffer;
  readonly textures: HudTextures;
};

export type HudTextures = {
  readonly font: WebGLTexture;
  readonly powerCell: WebGLTexture;
  readonly crosshair: WebGLTexture;
};

const vertices = new Float32Array(MAX_QUADS * FLOATS_PER_QUAD);
let quadCount = 0;

const projection = mat4.ortho(mat4.create(), 0, CANVAS_WIDTH, CANVAS_HEIGHT, 0, -1, 1);
const identity4 = mat4.create();
const identity3 = mat3.create();
const savedTextureMatrix = mat3.create();

// Prepara la memoria para la interfaz
export function createHud(gl: WebGL2RenderingContext, textures: HudTextures): Hud {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);

  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(ATTRIB.POSITION);
  gl.vertexAttribPointer(ATTRIB.POSITION, 2, gl.FLOAT, false, STRIDE_BYTES, 0);
  gl.enableVertexAttribArray(ATTRIB.UV);
  gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, STRIDE_BYTES, UV_OFFSET_BYTES);

  const indices = new Uint16Array(MAX_QUADS * 6);
  for (let q = 0; q < MAX_QUADS; q++) {
    const v = q * 4;
    indices.set([v, v + 1, v + 2, v, v + 2, v + 3], q * 6);
  }
  const indexBuffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  gl.bindVertexArray(null);
  return { vao, buffer, textures };
}

// Agrega un cuadrado a la lista
function pushQuad(
  left: number, top: number, right: number, bottom: number,
  s0: number, t0: number, s1: number, t1: number,
): void {
  if (quadCount >= MAX_QUADS) return;
  let o = quadCount * FLOATS_PER_QUAD;
  vertices[o++] = left; vertices[o++] = bottom; vertices[o++] = s0; vertices[o++] = t0;
  vertices[o++] = right; vertices[o++] = bottom; vertices[o++] = s1; vertices[o++] = t0;
  vertices[o++] = right; vertices[o++] = top; vertices[o++] = s1; vertices[o++] = t1;
  vertices[o++] = left; vertices[o++] = top; vertices[o++] = s0; vertices[o] = t1;
  quadCount++;
}

// Agrega un rectangulo de color
function pushRect(x: number, y: number, w: number, h: number): void {
  pushQuad(x, y, x + w, y + h, 0, 0, 0, 0);
}

// Agrega un rectangulo con una imagen completa
function pushImage(x: number, y: number, w: number, h: number): void {
  pushQuad(x, y, x + w, y + h, 0, 0, 1, 1);
}

// Agrega un cuadrado por cada letra del texto
function pushText(text: string, x: number, y: number): void {
  const w = CELL_W * TEXT_SCALE;
  const h = CELL_H * TEXT_SCALE;
  const advance = (CELL_W + LETTER_SPACING) * TEXT_SCALE;
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code < FIRST_CODE || code > LAST_CODE) code = 63;
    const index = code - FIRST_CODE;
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    const px = BORDER + col * PITCH_X;
    const py = BORDER + row * PITCH_Y;
    const s0 = px / ATLAS_W;
    const s1 = (px + CELL_W) / ATLAS_W;
    const t1 = 1 - py / ATLAS_H;
    const t0 = 1 - (py + CELL_H) / ATLAS_H;
    const left = x + i * advance;
    pushQuad(left, y, left + w, y + h, s0, t0, s1, t1);
  }
}

// Calcula el ancho de un texto
function textWidth(text: string): number {
  return text.length * (CELL_W + LETTER_SPACING) * TEXT_SCALE - LETTER_SPACING * TEXT_SCALE;
}

// Dibuja los cuadrados guardados y vacia la lista
function drawBatch(gl: WebGL2RenderingContext, ff: FixedFunction, hud: Hud, color: Color, texture: WebGLTexture | null): void {
  if (quadCount === 0) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, hud.buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices, 0, quadCount * FLOATS_PER_QUAD);
  if (texture) {
    ff.enable(TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  } else {
    ff.disable(TEXTURE_2D);
  }
  ff.setColor(color);
  ff.drawElements(gl.TRIANGLES, quadCount * 6, gl.UNSIGNED_SHORT, 0);
  quadCount = 0;
}

// Dibuja toda la interfaz encima del juego
export function drawHud(gl: WebGL2RenderingContext, ff: FixedFunction, hud: Hud): void {
  const scoreText = `Puntos: ${state.score}`;
  const cameraText = `Camara: ${CAMERA_NAMES[state.cameraMode]}`;
  const powerText = 'Fuerza:';
  const allDown = state.targets.length > 0 && state.targets.every((t) => !t.alive);
  const winText = 'Todos los objetivos destruidos! R para reiniciar';

  const saved = ff.getState();
  for (let i = 0; i < 9; i++) savedTextureMatrix[i] = saved.matrices.texture[i];

  gl.disable(gl.DEPTH_TEST);
  ff.disable(LIGHTING);
  ff.disable(FOG);
  ff.setProjectionMatrix(projection);
  ff.setViewMatrix(identity4);
  ff.setModelMatrix(identity4);
  ff.setNormalMatrix(identity3);
  ff.setTextureMatrix(identity3);
  gl.bindVertexArray(hud.vao);

  const textY = MARGIN + PADDING;
  const panelH = CELL_H * TEXT_SCALE + 2 * PADDING;

  const cameraPanelW = textWidth(cameraText) + 2 * PADDING;
  const scorePanelW = textWidth(scoreText) + 2 * PADDING;
  const scorePanelX = Math.round((CANVAS_WIDTH - scorePanelW) / 2);

  const boxesW = 3 * POWER_BOX + 2 * POWER_GAP;
  const powerPanelW = textWidth(powerText) + CELL_W * TEXT_SCALE + boxesW + 2 * PADDING;
  const powerPanelX = CANVAS_WIDTH - MARGIN - powerPanelW;
  const powerX = powerPanelX + powerPanelW - PADDING - boxesW;

  pushRect(MARGIN, MARGIN, cameraPanelW, panelH);
  pushRect(scorePanelX, MARGIN, scorePanelW, panelH);
  pushRect(powerPanelX, MARGIN, powerPanelW, panelH);
  drawBatch(gl, ff, hud, COLOR_PANEL, null);

  const boxY = textY + (CELL_H * TEXT_SCALE - POWER_BOX) / 2;
  for (let level = 1; level <= 3; level++) {
    if (level > state.power) pushImage(powerX + (level - 1) * (POWER_BOX + POWER_GAP), boxY, POWER_BOX, POWER_BOX);
  }
  drawBatch(gl, ff, hud, COLOR_POWER_OFF, hud.textures.powerCell);
  for (let level = 1; level <= state.power; level++) {
    pushImage(powerX + (level - 1) * (POWER_BOX + POWER_GAP), boxY, POWER_BOX, POWER_BOX);
  }
  drawBatch(gl, ff, hud, COLOR_POWER_ON, hud.textures.powerCell);

  if (state.cameraMode === 2) {
    pushImage((CANVAS_WIDTH - CROSS_SIZE) / 2, (CANVAS_HEIGHT - CROSS_SIZE) / 2, CROSS_SIZE, CROSS_SIZE);
    drawBatch(gl, ff, hud, COLOR_IMAGE, hud.textures.crosshair);
  }

  if (allDown) {
    const w = textWidth(winText);
    const x = Math.round((CANVAS_WIDTH - w) / 2);
    const y = CANVAS_HEIGHT - MARGIN - PADDING - CELL_H * TEXT_SCALE;
    pushRect(x - PADDING, y - PADDING, w + 2 * PADDING, CELL_H * TEXT_SCALE + 2 * PADDING);
    drawBatch(gl, ff, hud, COLOR_PANEL, null);
    pushText(winText, x, y);
    drawBatch(gl, ff, hud, COLOR_SCORE, hud.textures.font);
  }

  pushText(scoreText, scorePanelX + PADDING, textY);
  drawBatch(gl, ff, hud, COLOR_SCORE, hud.textures.font);
  pushText(cameraText, MARGIN + PADDING, textY);
  pushText(powerText, powerPanelX + PADDING, textY);
  drawBatch(gl, ff, hud, COLOR_TEXT, hud.textures.font);

  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);
  ff.setTextureMatrix(savedTextureMatrix);
  if (saved.capabilities[TEXTURE_2D]) ff.enable(TEXTURE_2D);
  else ff.disable(TEXTURE_2D);
  if (saved.capabilities[LIGHTING]) ff.enable(LIGHTING);
  if (saved.capabilities[FOG]) ff.enable(FOG);
  ff.setColor([1, 1, 1, 1]);
}
