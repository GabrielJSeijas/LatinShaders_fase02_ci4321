// Aqui estan los arbustos que miran a la camara
import { mat3, mat4, vec3 } from 'gl-matrix';
import { COLOR_WHITE } from '../constants';
import { createMesh } from '../geometry/mesh';
import type { Mesh } from '../geometry/mesh';
import { state } from '../state';
import { LIGHTING, TEXTURE_2D } from '../vendor/ff/ff';
import type { FixedFunction } from '../vendor/ff/ff';
import { cameraEye } from './camera';

const BUSH_ASPECT = 53 / 42;
const SINK = 0.05;

type Bush = { x: number; z: number; height: number };
const BUSHES: readonly Bush[] = [
  { x: -9, z: -2, height: 1.6 },
  { x: 11, z: -7, height: 2.0 },
  { x: -12, z: -16, height: 1.8 },
  { x: 6, z: -21, height: 1.4 },
  { x: -9, z: -24, height: 2.2 },
  { x: 12, z: 5, height: 1.7 },
  { x: -15, z: 9, height: 2.0 },
  { x: 4, z: 11, height: 1.5 },
  { x: 16, z: -20, height: 1.9 },
  { x: -2, z: -33, height: 2.4 },
  { x: 20, z: -30, height: 2.1 },
  { x: -22, z: -5, height: 1.8 },
];

const order: number[] = BUSHES.map((_, i) => i);
const distSq: number[] = BUSHES.map(() => 0);
// Ordena los arbustos del mas lejos al mas cerca
const byFarthest = (a: number, b: number): number => distSq[b] - distSq[a];

const model = mat4.create();
const normalMatrix = mat3.create();
const position = vec3.create();
const scaling = vec3.create();

// Crea el cuadrado donde va el arbusto
export function createBillboardMesh(gl: WebGL2RenderingContext): Mesh {
  const vertices = new Float32Array([
    -0.5, 0, 0,  0, 0, 1,  0, 0,
     0.5, 0, 0,  0, 0, 1,  1, 0,
     0.5, 1, 0,  0, 0, 1,  1, 1,
    -0.5, 1, 0,  0, 0, 1,  0, 1,
  ]);
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  return createMesh(gl, vertices, indices);
}

// Gira los arbustos hacia la camara y los dibuja
export function drawBillboards(gl: WebGL2RenderingContext, ff: FixedFunction, quad: Mesh, bush: WebGLTexture): void {
  const eye = cameraEye();

  for (let i = 0; i < BUSHES.length; i++) {
    const dx = eye[0] - BUSHES[i].x;
    const dz = eye[2] - BUSHES[i].z;
    distSq[i] = dx * dx + dz * dz;
  }
  order.sort(byFarthest);

  ff.disable(LIGHTING);
  ff.enable(TEXTURE_2D);
  ff.setColor(COLOR_WHITE);
  gl.bindTexture(gl.TEXTURE_2D, bush);
  gl.bindVertexArray(quad.vao);
  gl.depthMask(false);

  for (const i of order) {
    const b = BUSHES[i];
    const dx = eye[0] - b.x;
    const dz = eye[2] - b.z;
    vec3.set(position, b.x, -SINK, b.z);
    vec3.set(scaling, b.height * BUSH_ASPECT, b.height, 1);
    mat4.fromTranslation(model, position);
    mat4.rotateY(model, model, Math.atan2(dx, dz));
    if (state.cameraMode === 1) {
      mat4.rotateX(model, model, -Math.atan2(eye[1], Math.hypot(dx, dz)));
    }
    mat4.scale(model, model, scaling);
    ff.setModelMatrix(model);
    mat3.normalFromMat4(normalMatrix, model);
    ff.setNormalMatrix(normalMatrix);
    ff.drawElements(gl.TRIANGLES, quad.indexCount, gl.UNSIGNED_SHORT, 0);
  }

  gl.depthMask(true);
  ff.disable(TEXTURE_2D);
  ff.enable(LIGHTING);
}
