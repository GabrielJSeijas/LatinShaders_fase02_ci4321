// Aqui se crea la malla de la caja
import { FLOATS_PER_VERTEX } from '../constants';
import { createMesh } from './mesh';
import type { Mesh } from './mesh';

const HALF = 0.5;

type Axis3 = readonly [number, number, number];
const FACES: readonly { readonly normal: Axis3; readonly u: Axis3; readonly v: Axis3 }[] = [
  { normal: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { normal: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { normal: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { normal: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];

const CORNER_SIGNS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

// Calcula los puntos de la caja
export function boxData(): { vertices: Float32Array; indices: Uint16Array } {
  const vertices = new Float32Array(FACES.length * 4 * FLOATS_PER_VERTEX);
  const indices = new Uint16Array(FACES.length * 2 * 3);

  let v = 0;
  let t = 0;
  for (let f = 0; f < FACES.length; f++) {
    const { normal, u, v: w } = FACES[f];
    for (const [su, sv] of CORNER_SIGNS) {
      for (let k = 0; k < 3; k++) {
        vertices[v++] = normal[k] * HALF + u[k] * su * HALF + w[k] * sv * HALF;
      }
      for (let k = 0; k < 3; k++) {
        vertices[v++] = normal[k];
      }
      vertices[v++] = (su + 1) / 2;
      vertices[v++] = (sv + 1) / 2;
    }

    const base = f * 4;
    indices[t++] = base;
    indices[t++] = base + 1;
    indices[t++] = base + 2;
    indices[t++] = base;
    indices[t++] = base + 2;
    indices[t++] = base + 3;
  }

  return { vertices, indices };
}

// Crea la caja en la tarjeta grafica
export function createBoxMesh(gl: WebGL2RenderingContext): Mesh {
  const { vertices, indices } = boxData();
  return createMesh(gl, vertices, indices);
}
