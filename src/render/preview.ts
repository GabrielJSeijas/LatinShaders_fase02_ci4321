// Aqui se dibuja la linea que muestra por donde ira la bala
import { mat3, mat4, vec3 } from 'gl-matrix';
import { COLOR_PREVIEW } from '../constants';
import { FIXED_DT, POWER_SPEEDS, stepProjectile } from '../game/physics';
import { PROJECTILE_RADIUS, state } from '../state';
import { ATTRIB, LIGHTING, TEXTURE_2D } from '../vendor/ff/ff';
import type { FixedFunction } from '../vendor/ff/ff';
import { muzzleTransform } from './turret';

export const PREVIEW_MAX_POINTS = 400;
const SAMPLE_EVERY = 2;
const MAX_SECONDS = 8;

export type Preview = {
  readonly vao: WebGLVertexArrayObject;
  readonly buffer: WebGLBuffer;
};

const points = new Float32Array(PREVIEW_MAX_POINTS * 3);
const simPos = vec3.create();
const simVel = vec3.create();
const prevPos = vec3.create();
const muzzle = { pos: vec3.create(), dir: vec3.create() };
const identity4 = mat4.create();
const identity3 = mat3.create();

// Prepara la memoria para la linea
export function createPreview(gl: WebGL2RenderingContext): Preview {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);

  const buffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, points.byteLength, gl.DYNAMIC_DRAW);

  gl.enableVertexAttribArray(ATTRIB.POSITION);
  gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, 3 * 4, 0);

  gl.bindVertexArray(null);
  return { vao, buffer };
}

// Calcula los puntos de la trayectoria
function buildTrajectory(): number {
  muzzleTransform(muzzle);
  vec3.copy(simPos, muzzle.pos);
  vec3.scale(simVel, muzzle.dir, POWER_SPEEDS[state.power - 1]);

  let count = 0;
  // Guarda un punto de la linea
  const write = (p: vec3): void => {
    points[count * 3] = p[0];
    points[count * 3 + 1] = p[1];
    points[count * 3 + 2] = p[2];
    count++;
  };
  write(simPos);

  const maxSteps = Math.ceil(MAX_SECONDS / FIXED_DT);
  for (let step = 1; step <= maxSteps && count < PREVIEW_MAX_POINTS; step++) {
    vec3.copy(prevPos, simPos);
    stepProjectile(simPos, simVel, FIXED_DT);

    if (simPos[1] <= PROJECTILE_RADIUS) {
      const t = (prevPos[1] - PROJECTILE_RADIUS) / (prevPos[1] - simPos[1]);
      vec3.lerp(simPos, prevPos, simPos, t);
      write(simPos);
      break;
    }
    if (step % SAMPLE_EVERY === 0) write(simPos);
  }
  return count;
}

// Dibuja la linea
export function drawPreview(gl: WebGL2RenderingContext, ff: FixedFunction, preview: Preview): void {
  if (state.projectile.flying) return;

  const count = buildTrajectory();
  if (count < 2) return;

  gl.bindVertexArray(preview.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, preview.buffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, points, 0, count * 3);

  ff.disable(LIGHTING);
  ff.disable(TEXTURE_2D);
  ff.setColor(COLOR_PREVIEW);
  ff.setModelMatrix(identity4);
  ff.setNormalMatrix(identity3);
  ff.drawArrays(gl.LINE_STRIP, 0, count);
  ff.enable(LIGHTING);
}
