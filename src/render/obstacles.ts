// Aqui se dibujan las cajas del escenario
import { mat4, vec3 } from 'gl-matrix';
import { COLOR_WHITE } from '../constants';
import { drawMesh } from '../geometry/mesh';
import type { Mesh } from '../geometry/mesh';
import { OBSTACLES } from '../state';
import type { FixedFunction } from '../vendor/ff/ff';

const model = mat4.create();
const v3 = vec3.create();

// Dibuja todas las cajas con textura
export function drawObstacles(gl: WebGL2RenderingContext, ff: FixedFunction, box: Mesh, texture: WebGLTexture): void {
  for (const o of OBSTACLES) {
    vec3.set(v3, o.x, o.sy / 2, o.z);
    mat4.fromTranslation(model, v3);
    vec3.set(v3, o.sx, o.sy, o.sz);
    mat4.scale(model, model, v3);
    drawMesh(gl, ff, box, model, COLOR_WHITE, texture);
  }
}
