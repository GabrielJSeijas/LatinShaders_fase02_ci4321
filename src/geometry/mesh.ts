// Aqui se crean y se dibujan las mallas
import { mat3 } from 'gl-matrix';
import type { ReadonlyMat4 } from 'gl-matrix';
import { ATTRIB, TEXTURE_2D } from '../vendor/ff/ff';
import type { Color, FixedFunction } from '../vendor/ff/ff';
import { NORMAL_OFFSET_BYTES, STRIDE_BYTES, UV_OFFSET_BYTES } from '../constants';

export type Mesh = {
  readonly vao: WebGLVertexArrayObject;
  readonly indexCount: number;
};

// Sube los puntos de una malla a la tarjeta grafica
export function createMesh(gl: WebGL2RenderingContext, vertices: Float32Array, indices: Uint16Array): Mesh {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);

  const vertexBuffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

  gl.enableVertexAttribArray(ATTRIB.POSITION);
  gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
  gl.enableVertexAttribArray(ATTRIB.NORMAL);
  gl.vertexAttribPointer(ATTRIB.NORMAL, 3, gl.FLOAT, false, STRIDE_BYTES, NORMAL_OFFSET_BYTES);

  gl.enableVertexAttribArray(ATTRIB.UV);
  gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, STRIDE_BYTES, UV_OFFSET_BYTES);

  const indexBuffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  gl.bindVertexArray(null);
  return { vao, indexCount: indices.length };
}

const normalMatrix = mat3.create();

// Dibuja una malla con su color y textura
export function drawMesh(
  gl: WebGL2RenderingContext,
  ff: FixedFunction,
  mesh: Mesh,
  model: ReadonlyMat4,
  color: Color,
  texture: WebGLTexture | null = null,
): void {
  ff.setMaterial({ ambient: color, diffuse: color, emissive: [0, 0, 0, 1] });
  if (texture) {
    ff.enable(TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  } else {
    ff.disable(TEXTURE_2D);
  }
  ff.setModelMatrix(model);
  mat3.normalFromMat4(normalMatrix, model);
  ff.setNormalMatrix(normalMatrix);

  gl.bindVertexArray(mesh.vao);
  ff.drawElements(gl.TRIANGLES, mesh.indexCount, gl.UNSIGNED_SHORT, 0);
}
