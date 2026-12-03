// Aqui se crea la malla de la esfera
import { FLOATS_PER_VERTEX } from '../constants';
import { createMesh } from './mesh';
import type { Mesh } from './mesh';

export const SPHERE_LAT_BANDS = 16;
export const SPHERE_LON_BANDS = 24;

// Calcula los puntos de la esfera
export function sphereData(
  latBands: number = SPHERE_LAT_BANDS,
  lonBands: number = SPHERE_LON_BANDS,
): { vertices: Float32Array; indices: Uint16Array } {
  if (latBands < 2 || lonBands < 3) {
    throw new RangeError(`sphereData: hacen falta al menos 2 bandas de latitud y 3 de longitud (recibido ${latBands}, ${lonBands}).`);
  }

  const rings = latBands + 1;
  const columns = lonBands + 1;
  const vertexCount = rings * columns;
  if (vertexCount > 65536) {
    throw new RangeError(`sphereData: ${vertexCount} vertices no caben en indices Uint16.`);
  }

  const vertices = new Float32Array(vertexCount * FLOATS_PER_VERTEX);
  let v = 0;
  for (let i = 0; i < rings; i++) {
    const theta = (i * Math.PI) / latBands;
    const y = Math.cos(theta);
    const ringRadius = Math.sin(theta);
    for (let j = 0; j < columns; j++) {
      const phi = (j * 2 * Math.PI) / lonBands;
      const x = ringRadius * Math.sin(phi);
      const z = ringRadius * Math.cos(phi);
      vertices[v++] = x;
      vertices[v++] = y;
      vertices[v++] = z;
      vertices[v++] = x;
      vertices[v++] = y;
      vertices[v++] = z;
      vertices[v++] = j / lonBands;
      vertices[v++] = 1 - i / latBands;
    }
  }

  const triangleCount = lonBands * (2 * latBands - 2);
  const indices = new Uint16Array(triangleCount * 3);
  let t = 0;
  for (let i = 0; i < latBands; i++) {
    for (let j = 0; j < lonBands; j++) {
      const topLeft = i * columns + j;
      const topRight = topLeft + 1;
      const bottomLeft = (i + 1) * columns + j;
      const bottomRight = bottomLeft + 1;

      if (i !== latBands - 1) {
        indices[t++] = topLeft;
        indices[t++] = bottomLeft;
        indices[t++] = bottomRight;
      }
      if (i !== 0) {
        indices[t++] = topLeft;
        indices[t++] = bottomRight;
        indices[t++] = topRight;
      }
    }
  }

  return { vertices, indices };
}

// Crea la esfera en la tarjeta grafica
export function createSphereMesh(
  gl: WebGL2RenderingContext,
  latBands: number = SPHERE_LAT_BANDS,
  lonBands: number = SPHERE_LON_BANDS,
): Mesh {
  const { vertices, indices } = sphereData(latBands, lonBands);
  return createMesh(gl, vertices, indices);
}
