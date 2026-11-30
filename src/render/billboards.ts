// Billboards (Angel): arbustos que siempre le dan la cara a la camara.
// Cada arbusto es un quad con la textura bush.png que gira alrededor del eje Y
// (billboard cilindrico), asi se queda parado en el suelo. En la camara cenital
// ademas se inclina hacia el ojo, si no desde arriba se veria de canto.
// No colisionan con nada, son decorado.
//
// Transparencia: FF no tiene alpha test, asi que los texels transparentes tambien
// escriben profundidad. Por eso:
//   1. se dibujan despues de todo lo opaco
//   2. se ordenan del mas lejano al mas cercano a la camara
//   3. se dibujan con depthMask(false): prueban la profundidad pero no la escriben,
//      asi la parte transparente de uno no tapa al que esta detras
import { mat3, mat4, vec3 } from 'gl-matrix';
import { COLOR_WHITE } from '../constants';
import { createMesh } from '../geometry/mesh';
import type { Mesh } from '../geometry/mesh';
import { state } from '../state';
import { LIGHTING, TEXTURE_2D } from '../vendor/ff/ff';
import type { FixedFunction } from '../vendor/ff/ff';
import { cameraEye } from './camera';

// bush.png mide 53 x 42, el quad se estira a esa proporcion para no aplastarlo
const BUSH_ASPECT = 53 / 42;
// un poco hundido para que el borde de abajo no pelee con el suelo (z-fighting)
const SINK = 0.05;

// x, z en el plano y la altura. Lejos de los obstaculos, de los objetivos y de
// donde arranca el tanque.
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

// orden de dibujo, se reordena cada frame sin crear arreglos nuevos
const order: number[] = BUSHES.map((_, i) => i);
const distSq: number[] = BUSHES.map(() => 0);
const byFarthest = (a: number, b: number): number => distSq[b] - distSq[a];

const model = mat4.create();
const normalMatrix = mat3.create();
const position = vec3.create();
const scaling = vec3.create();

// Quad de 1 x 1 con la base en el origen, mirando a +Z. Mismo vertice que las
// otras mallas (x y z, normal, u v) para reusar createMesh.
export function createBillboardMesh(gl: WebGL2RenderingContext): Mesh {
  // prettier-ignore
  const vertices = new Float32Array([
    -0.5, 0, 0,  0, 0, 1,  0, 0, // abajo izquierda
     0.5, 0, 0,  0, 0, 1,  1, 0, // abajo derecha
     0.5, 1, 0,  0, 0, 1,  1, 1, // arriba derecha
    -0.5, 1, 0,  0, 0, 1,  0, 1, // arriba izquierda
  ]);
  // antihorario visto desde +Z, el lado que gira hacia la camara
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);
  return createMesh(gl, vertices, indices);
}

export function drawBillboards(gl: WebGL2RenderingContext, ff: FixedFunction, quad: Mesh, bush: WebGLTexture): void {
  const eye = cameraEye();

  for (let i = 0; i < BUSHES.length; i++) {
    const dx = eye[0] - BUSHES[i].x;
    const dz = eye[2] - BUSHES[i].z;
    distSq[i] = dx * dx + dz * dz;
  }
  order.sort(byFarthest);

  // sin luz: el arbusto se ve con sus colores tal cual, igual desde cualquier lado
  ff.disable(LIGHTING);
  ff.enable(TEXTURE_2D);
  ff.setColor(COLOR_WHITE);
  gl.bindTexture(gl.TEXTURE_2D, bush);
  gl.bindVertexArray(quad.vao);
  gl.depthMask(false);

  for (const i of order) {
    const b = BUSHES[i];
    // rotateY(a) lleva +Z a (sin a, 0, cos a). Queremos que apunte al ojo en el
    // plano XZ, o sea (dx, dz) normalizado, por eso a = atan2(dx, dz).
    const dx = eye[0] - b.x;
    const dz = eye[2] - b.z;
    vec3.set(position, b.x, -SINK, b.z);
    vec3.set(scaling, b.height * BUSH_ASPECT, b.height, 1);
    mat4.fromTranslation(model, position);
    mat4.rotateY(model, model, Math.atan2(dx, dz));
    if (state.cameraMode === 1) {
      // En la cenital el ojo esta casi encima y de canto el arbusto es una raya.
      // Lo inclinamos hacia atras sobre su base hasta mirar al ojo: rotateX(-e)
      // lleva +Z a (0, sin e, cos e), con e la elevacion del ojo vista desde la base.
      mat4.rotateX(model, model, -Math.atan2(eye[1], Math.hypot(dx, dz)));
    }
    mat4.scale(model, model, scaling);
    ff.setModelMatrix(model);
    // va sin luz, pero se pone igual para que FF no avise de una matriz normal
    // vieja cuando la luz se vuelva a prender
    mat3.normalFromMat4(normalMatrix, model);
    ff.setNormalMatrix(normalMatrix);
    ff.drawElements(gl.TRIANGLES, quad.indexCount, gl.UNSIGNED_SHORT, 0);
  }

  gl.depthMask(true);
  ff.disable(TEXTURE_2D); // main.ts ya lo tenia apagado en este punto
  ff.enable(LIGHTING);
}
