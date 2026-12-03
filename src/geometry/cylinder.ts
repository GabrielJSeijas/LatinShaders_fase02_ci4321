// Aqui se crea la malla del cilindro
import { FLOATS_PER_VERTEX } from '../constants';
import { createMesh } from './mesh';
import type { Mesh } from './mesh';

export const CYLINDER_SEGMENTS = 24;

// Calcula los puntos del cilindro
export function cylinderData(segments: number = CYLINDER_SEGMENTS): {
  vertices: Float32Array;
  indices: Uint16Array;
} {
  if (segments < 3) {
    throw new RangeError(`cylinderData: hacen falta al menos 3 divisiones (recibido ${segments}).`);
  }

  const columns = segments + 1;
  const TOP = 0.5;
  const BOTTOM = -0.5;

  const vertexCount = 2 * columns + 2 * (1 + columns);
  const triangleCount = 2 * segments + 2 * segments;

  const vertices = new Float32Array(vertexCount * FLOATS_PER_VERTEX);
  const indices = new Uint16Array(triangleCount * 3);
  let v = 0;
  let t = 0;

  // Agrega un punto a la lista
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number): void => {
    vertices[v++] = x;
    vertices[v++] = y;
    vertices[v++] = z;
    vertices[v++] = nx;
    vertices[v++] = ny;
    vertices[v++] = nz;
    vertices[v++] = u;
    vertices[v++] = w;
  };

  const lateralTop = 0;
  const lateralBottom = columns;
  for (const y of [TOP, BOTTOM]) {
    for (let j = 0; j < columns; j++) {
      const phi = (j * 2 * Math.PI) / segments;
      const x = Math.sin(phi);
      const z = Math.cos(phi);
      push(x, y, z, x, 0, z, j / segments, y === TOP ? 1 : 0);
    }
  }
  for (let j = 0; j < segments; j++) {
    const topLeft = lateralTop + j;
    const topRight = topLeft + 1;
    const bottomLeft = lateralBottom + j;
    const bottomRight = bottomLeft + 1;
    indices[t++] = topLeft;
    indices[t++] = bottomLeft;
    indices[t++] = bottomRight;
    indices[t++] = topLeft;
    indices[t++] = bottomRight;
    indices[t++] = topRight;
  }

  for (const [y, ny] of [
    [TOP, 1],
    [BOTTOM, -1],
  ] as const) {
    const center = v / FLOATS_PER_VERTEX;
    push(0, y, 0, 0, ny, 0, 0.5, 0.5);
    for (let j = 0; j < columns; j++) {
      const phi = (j * 2 * Math.PI) / segments;
      const sx = Math.sin(phi);
      const cz = Math.cos(phi);
      push(sx, y, cz, 0, ny, 0, 0.5 + 0.5 * sx, 0.5 + 0.5 * cz);
    }
    const ring = center + 1;
    for (let j = 0; j < segments; j++) {
      indices[t++] = center;
      if (ny > 0) {
        indices[t++] = ring + j;
        indices[t++] = ring + j + 1;
      } else {
        indices[t++] = ring + j + 1;
        indices[t++] = ring + j;
      }
    }
  }

  return { vertices, indices };
}

// Crea el cilindro en la tarjeta grafica
export function createCylinderMesh(gl: WebGL2RenderingContext, segments: number = CYLINDER_SEGMENTS): Mesh {
  const { vertices, indices } = cylinderData(segments);
  return createMesh(gl, vertices, indices);
}
