// Aqui se dibuja el suelo y se pone la luz
import { mat4, vec3 } from 'gl-matrix';
import { COLOR_GROUND, COLOR_GROUND_MARK } from '../constants';
import { drawMesh } from '../geometry/mesh';
import type { Mesh } from '../geometry/mesh';
import { LIGHTING } from '../vendor/ff/ff';
import type { FixedFunction } from '../vendor/ff/ff';

export const GLOBAL_AMBIENT = 0.25;
export const LIGHT_DIFFUSE = 0.75;
const LIGHT_POSITION: readonly [number, number, number, number] = [0.5, 1, 0.6, 0];

export const GROUND_SIZE = 900;
export const GROUND_THICKNESS = 0.2;
export const GROUND_CENTER_Z = 0;

export const DISTANCE_MARK_Z: readonly number[] = [-5, -10, -15, -20, -25, -30];
export const SHOW_DISTANCE_MARKS = true;
const MARK_WIDTH = 20;
const MARK_DEPTH = 0.3;
const MARK_HEIGHT = 0.06;

const model = mat4.create();
const translation = vec3.create();
const scaling = vec3.create();

// Pone la posicion y el tamano de una pieza
function placeScaled(tx: number, ty: number, tz: number, sx: number, sy: number, sz: number): void {
  vec3.set(translation, tx, ty, tz);
  vec3.set(scaling, sx, sy, sz);
  mat4.identity(model);
  mat4.translate(model, model, translation);
  mat4.scale(model, model, scaling);
}

// Prende la luz de la escena
export function setupScene(ff: FixedFunction): void {
  ff.enable(LIGHTING);
  ff.setGlobalAmbient([GLOBAL_AMBIENT, GLOBAL_AMBIENT, GLOBAL_AMBIENT, 1]);
  ff.setLight(0, {
    position: LIGHT_POSITION,
    diffuse: [LIGHT_DIFFUSE, LIGHT_DIFFUSE, LIGHT_DIFFUSE, 1],
  });
  ff.enableLight(0);

}

// Dibuja el suelo y las marcas
export function drawScene(gl: WebGL2RenderingContext, ff: FixedFunction, box: Mesh): void {
  placeScaled(0, -GROUND_THICKNESS / 2, GROUND_CENTER_Z, GROUND_SIZE, GROUND_THICKNESS, GROUND_SIZE);
  drawMesh(gl, ff, box, model, COLOR_GROUND);

  if (!SHOW_DISTANCE_MARKS) return;
  for (const z of DISTANCE_MARK_Z) {
    placeScaled(0, MARK_HEIGHT / 2, z, MARK_WIDTH, MARK_HEIGHT, MARK_DEPTH);
    drawMesh(gl, ff, box, model, COLOR_GROUND_MARK);
  }
}
