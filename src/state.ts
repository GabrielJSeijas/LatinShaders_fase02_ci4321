// Aqui se guarda el estado del juego
import { vec3 } from 'gl-matrix';

export const ARENA_HALF = 60;

export const CAMERA_NAMES = ['Tercera persona', 'Cenital', 'Primera persona'] as const;
export type CameraMode = 0 | 1 | 2;

export type Obstacle = { x: number; z: number; sx: number; sy: number; sz: number };
export const OBSTACLES: readonly Obstacle[] = [
  { x: 6, z: -3, sx: 2, sy: 2, sz: 2 },
  { x: -7, z: -9, sx: 3, sy: 2, sz: 3 },
  { x: 9, z: -15, sx: 2, sy: 3, sz: 2 },
  { x: -4, z: 6, sx: 2, sy: 1.5, sz: 2 },
  { x: -3, z: -26, sx: 2, sy: 2.5, sz: 1 },
  { x: -1, z: -26, sx: 2, sy: 2.5, sz: 1 },
  { x: 1, z: -26, sx: 2, sy: 2.5, sz: 1 },
  { x: 3, z: -26, sx: 2, sy: 2.5, sz: 1 },
];

export const PITCH_MIN_DEG = 5;
export const PITCH_MAX_DEG = 90;

export const PROJECTILE_RADIUS = 0.15;
export const TARGET_RADIUS = 0.8;

export type Target = { pos: vec3; radius: number; alive: boolean };

const INITIAL_TARGETS: readonly (readonly [number, number, number])[] = [
  [-2.0, 1.2, -6.0],
  [1.5, 2.4, -12.0],
  [-0.5, 1.6, -19.0],
];

const INITIAL_PITCH_DEG = 30;

export const state = {
  tank: { x: 0, z: 0, yawDeg: 0, turretYawDeg: 0, speed: 0 },
  pitchDeg: INITIAL_PITCH_DEG,
  power: 1 as 1 | 2 | 3,
  projectile: { flying: false, pos: vec3.create(), vel: vec3.create() },
  targets: [] as Target[],
  cameraMode: 0 as CameraMode,
  score: 0,
  colorIndex: 0,
  resetCount: 0,
};

// Devuelve todo al inicio
export function resetState(): void {
  state.resetCount++;
  state.tank.x = 0;
  state.tank.z = 0;
  state.tank.yawDeg = 0;
  state.tank.turretYawDeg = 0;
  state.tank.speed = 0;
  state.pitchDeg = INITIAL_PITCH_DEG;
  state.power = 1;
  state.cameraMode = 0;
  state.score = 0;
  state.colorIndex = 0;

  state.projectile.flying = false;
  vec3.zero(state.projectile.pos);
  vec3.zero(state.projectile.vel);

  if (state.targets.length !== INITIAL_TARGETS.length) {
    state.targets = INITIAL_TARGETS.map(([x, y, z]) => ({
      pos: vec3.fromValues(x, y, z),
      radius: TARGET_RADIUS,
      alive: true,
    }));
    return;
  }

  for (let i = 0; i < state.targets.length; i++) {
    const target = state.targets[i];
    const [x, y, z] = INITIAL_TARGETS[i];
    vec3.set(target.pos, x, y, z);
    target.radius = TARGET_RADIUS;
    target.alive = true;
  }
}
