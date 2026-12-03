// Aqui esta la fisica de la bala
import { vec3 } from 'gl-matrix';
import { muzzleTransform } from '../render/turret';
import { PROJECTILE_RADIUS, state } from '../state';
import { hitTest } from './collision';

export const GRAVITY = 9.8;

export const POWER_SPEEDS: readonly [number, number, number] = [8, 12, 16];

export const FIXED_DT = 1 / 120;

// Avanza la bala un paso con la gravedad
export function stepProjectile(pos: vec3, vel: vec3, dt: number): void {
  vel[1] -= GRAVITY * dt;
  pos[0] += vel[0] * dt;
  pos[1] += vel[1] * dt;
  pos[2] += vel[2] * dt;
}

const MAX_STEPS_PER_FRAME = 15;

let accumulator = 0;

const muzzle = { pos: vec3.create(), dir: vec3.create() };

// Dispara la bala desde la punta del canon
export function fireProjectile(): boolean {
  const projectile = state.projectile;
  if (projectile.flying) return false;

  muzzleTransform(muzzle);
  vec3.copy(projectile.pos, muzzle.pos);
  vec3.scale(projectile.vel, muzzle.dir, POWER_SPEEDS[state.power - 1]);
  projectile.flying = true;
  accumulator = 0;
  return true;
}

// Mueve la bala y revisa si choco
export function updatePhysics(dt: number): void {
  const projectile = state.projectile;

  if (!projectile.flying) {
    accumulator = 0;
    muzzleTransform(muzzle);
    vec3.copy(projectile.pos, muzzle.pos);
    vec3.zero(projectile.vel);
    return;
  }

  accumulator += dt;
  let steps = 0;
  while (accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
    stepProjectile(projectile.pos, projectile.vel, FIXED_DT);
    accumulator -= FIXED_DT;
    steps++;

    if (hitTest()) break;
    if (projectile.pos[1] - PROJECTILE_RADIUS <= 0) {
      projectile.flying = false;
      break;
    }
  }
  if (accumulator >= FIXED_DT) accumulator = 0;
}
