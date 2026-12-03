// Aqui se revisan los choques del juego
import { vec3 } from 'gl-matrix';
import { OBSTACLES, PROJECTILE_RADIUS, state } from '../state';
import type { Obstacle } from '../state';

// Revisa si la bala toco un objetivo
export function hitTest(): boolean {
  const projectile = state.projectile;
  if (!projectile.flying) return false;

  for (const target of state.targets) {
    if (!target.alive) continue;
    const reach = PROJECTILE_RADIUS + target.radius;
    if (vec3.squaredDistance(projectile.pos, target.pos) <= reach * reach) {
      target.alive = false;
      projectile.flying = false;
      state.score += 1;
      return true;
    }
  }
  return false;
}

export type AABB = { cx: number; cy: number; cz: number; hx: number; hy: number; hz: number };

const push = vec3.create();

// Revisa si dos cajas se chocan y dice hacia donde empujar
export function aabbCollision(a: AABB, b: AABB): [boolean, vec3] {
  vec3.zero(push);
  const dx = a.cx - b.cx;
  const dy = a.cy - b.cy;
  const dz = a.cz - b.cz;
  const overlapX = a.hx + b.hx - Math.abs(dx);
  const overlapY = a.hy + b.hy - Math.abs(dy);
  const overlapZ = a.hz + b.hz - Math.abs(dz);

  if (overlapX <= 0 || overlapY <= 0 || overlapZ <= 0) return [false, push];

  if (overlapX < overlapZ) push[0] = dx >= 0 ? overlapX : -overlapX;
  else push[2] = dz >= 0 ? overlapZ : -overlapZ;
  return [true, push];
}

const TANK_HALF_SIZE = 1.5;
const TANK_HEIGHT = 1.4;
const tankBox: AABB = { cx: 0, cy: TANK_HEIGHT / 2, cz: 0, hx: TANK_HALF_SIZE, hy: TANK_HEIGHT / 2, hz: TANK_HALF_SIZE };
const obstacleBox: AABB = { cx: 0, cy: 0, cz: 0, hx: 0, hy: 0, hz: 0 };

// Convierte un obstaculo en una caja para chocar
export function obstacleToAABB(o: Obstacle, out: AABB): AABB {
  out.cx = o.x;
  out.cy = o.sy / 2;
  out.cz = o.z;
  out.hx = o.sx / 2;
  out.hy = o.sy / 2;
  out.hz = o.sz / 2;
  return out;
}

const blocked = { x: false, z: false };

// Mueve el tanque primero en x y despues en z
export function moveTank(dx: number, dz: number): { readonly x: boolean; readonly z: boolean } {
  blocked.x = moveTankAxis('x', dx);
  blocked.z = moveTankAxis('z', dz);
  return blocked;
}

// Mueve el tanque en un eje y lo frena si choca
function moveTankAxis(axis: 'x' | 'z', delta: number): boolean {
  if (delta === 0) return false;
  state.tank[axis] += delta;
  let hit = false;
  for (const obstacle of OBSTACLES) {
    tankBox.cx = state.tank.x;
    tankBox.cz = state.tank.z;
    const box = obstacleToAABB(obstacle, obstacleBox);
    if (!aabbCollision(tankBox, box)[0]) continue;
    const center = axis === 'x' ? box.cx : box.cz;
    const half = axis === 'x' ? box.hx : box.hz;
    state.tank[axis] = delta > 0 ? center - half - TANK_HALF_SIZE : center + half + TANK_HALF_SIZE;
    hit = true;
  }
  return hit;
}

// Saca el tanque si quedo metido en una caja
function collideTank(): void {
  for (const obstacle of OBSTACLES) {
    tankBox.cx = state.tank.x;
    tankBox.cz = state.tank.z;
    const [hit, out] = aabbCollision(tankBox, obstacleToAABB(obstacle, obstacleBox));
    if (hit) {
      state.tank.x += out[0];
      state.tank.z += out[2];
      state.tank.speed = 0;
    }
  }
}

// Revisa todos los choques
export function checkCollisions(): void {
  hitTest();
  collideTank();
}
