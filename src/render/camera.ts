// Aqui estan las tres camaras
import { mat4, vec3 } from 'gl-matrix';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../constants';
import { state } from '../state';
import type { FixedFunction } from '../vendor/ff/ff';
import { muzzleTransform } from './turret';

const FOVY = Math.PI / 4;
const NEAR = 0.5;
const FAR = 1200;

const FOLLOW_DISTANCE = 9;
const FOLLOW_HEIGHT = 5;
const FOLLOW_LOOK_AHEAD = 4;

const TOP_HEIGHT = 35;

const view = mat4.create();
const projection = mat4.create();
const eye = vec3.create();
const target = vec3.create();
const up = vec3.fromValues(0, 1, 0);
const muzzle = { pos: vec3.create(), dir: vec3.create(), up: vec3.create() };

// Devuelve la posicion de la camara
export function cameraEye(): vec3 {
  return eye;
}

// Coloca la camara que esta activa
export function applyCamera(ff: FixedFunction): void {
  const { x, z, yawDeg } = state.tank;

  if (state.cameraMode === 0) {
    const yaw = (yawDeg * Math.PI) / 180;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    vec3.set(eye, x - fx * FOLLOW_DISTANCE, FOLLOW_HEIGHT, z - fz * FOLLOW_DISTANCE);
    vec3.set(target, x + fx * FOLLOW_LOOK_AHEAD, 1, z + fz * FOLLOW_LOOK_AHEAD);
    vec3.set(up, 0, 1, 0);
  } else if (state.cameraMode === 1) {
    vec3.set(eye, x, TOP_HEIGHT, z);
    vec3.set(target, x, 0, z);
    vec3.set(up, 0, 0, -1);
  } else {
    muzzleTransform(muzzle);
    vec3.copy(eye, muzzle.pos);
    vec3.add(target, muzzle.pos, muzzle.dir);
    vec3.copy(up, muzzle.up);
  }

  mat4.lookAt(view, eye, target, up);
  ff.setViewMatrix(view);
  mat4.perspective(projection, FOVY, CANVAS_WIDTH / CANVAS_HEIGHT, NEAR, FAR);
  ff.setProjectionMatrix(projection);
}
