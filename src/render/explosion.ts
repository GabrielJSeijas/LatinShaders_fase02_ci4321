// Aqui esta la explosion cuando la bala cae sobre el tanque
import { mat3, mat4, vec3 } from 'gl-matrix';
import { COLOR_BLAST_FLASH, COLOR_BLAST_PARTICLES } from '../constants';
import type { Mesh } from '../geometry/mesh';
import { state } from '../state';
import { LIGHTING, TEXTURE_2D } from '../vendor/ff/ff';
import type { FixedFunction } from '../vendor/ff/ff';

const TRIGGER_PITCH_DEG = 85;

const TANK_TOP_Y = 1.35;
const TANK_HALF_X = 1.35;
const TANK_HALF_Z = 1.6;

const DURATION = 1.5;
const FLASH_DURATION = 0.22;
const FLASH_RADIUS = 0.85;

const PARTICLE_COUNT = 28;
const PARTICLE_RADIUS = 0.13;
const SPEED_MIN = 2.4;
const SPEED_MAX = 5.6;
const PARTICLE_GRAVITY = 9.8;
const BOUNCE = 0.35;
const FRICTION = 0.7;

type Particle = { pos: vec3; vel: vec3; colorIndex: number };

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const directions: vec3[] = [];
const speeds: number[] = [];
for (let i = 0; i < PARTICLE_COUNT; i++) {
  const y = (i + 0.5) / PARTICLE_COUNT;
  const ringRadius = Math.sqrt(1 - y * y);
  const theta = i * GOLDEN_ANGLE;
  directions.push(vec3.fromValues(ringRadius * Math.cos(theta), y, ringRadius * Math.sin(theta)));
  const t = (i * 0.6180339887) % 1;
  speeds.push(SPEED_MIN + (SPEED_MAX - SPEED_MIN) * t);
}

const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  pos: vec3.create(),
  vel: vec3.create(),
  colorIndex: i % COLOR_BLAST_PARTICLES.length,
}));

let elapsed = DURATION;
const flashCenter = vec3.create();
let wasFlying = false;
let launchPitchDeg = 0;
let alreadyBlown = false;
let turretDestroyed = false;
let lastResetCount = -1;

const model = mat4.create();
const normalIdentity = mat3.create();
const v3 = vec3.create();

// Empieza la explosion
function trigger(center: vec3): void {
  elapsed = 0;
  vec3.copy(flashCenter, center);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    vec3.copy(particles[i].pos, center);
    vec3.scale(particles[i].vel, directions[i], speeds[i]);
  }
}

// Dice si hay una explosion activa
export function isExploding(): boolean {
  return elapsed < DURATION;
}

// Dice si el tanque fue destruido
export function isTurretDestroyed(): boolean {
  return turretDestroyed;
}

// Actualiza la explosion y sus particulas
export function updateExplosion(dt: number): void {
  if (state.resetCount !== lastResetCount) {
    lastResetCount = state.resetCount;
    turretDestroyed = false;
    alreadyBlown = false;
    elapsed = DURATION;
  }

  const flying = state.projectile.flying;

  if (flying && !wasFlying) {
    launchPitchDeg = state.pitchDeg;
    alreadyBlown = false;
  } else if (flying && launchPitchDeg >= TRIGGER_PITCH_DEG && !alreadyBlown) {
    const pos = state.projectile.pos;
    const bajando = state.projectile.vel[1] < 0;
    const yaw = state.tank.yawDeg * (Math.PI / 180);
    const dx = pos[0] - state.tank.x;
    const dz = pos[2] - state.tank.z;
    const localX = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const localZ = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const sobreElTanque = Math.abs(localX) <= TANK_HALF_X && Math.abs(localZ) <= TANK_HALF_Z;
    if (bajando && sobreElTanque && pos[1] <= TANK_TOP_Y && !turretDestroyed) {
      trigger(pos);
      alreadyBlown = true;
      turretDestroyed = true;
    }
  }
  wasFlying = flying;

  if (elapsed >= DURATION) return;
  elapsed += dt;

  const floor = PARTICLE_RADIUS;
  for (const p of particles) {
    p.vel[1] -= PARTICLE_GRAVITY * dt;
    p.pos[0] += p.vel[0] * dt;
    p.pos[1] += p.vel[1] * dt;
    p.pos[2] += p.vel[2] * dt;
    if (p.pos[1] < floor) {
      p.pos[1] = floor;
      p.vel[1] = -p.vel[1] * BOUNCE;
      p.vel[0] *= FRICTION;
      p.vel[2] *= FRICTION;
    }
  }
}

// Dibuja una esfera de la explosion
function drawBall(
  gl: WebGL2RenderingContext,
  ff: FixedFunction,
  sphere: Mesh,
  center: vec3,
  radius: number,
): void {
  vec3.set(v3, center[0], center[1], center[2]);
  mat4.fromTranslation(model, v3);
  vec3.set(v3, radius, radius, radius);
  mat4.scale(model, model, v3);
  ff.setModelMatrix(model);
  gl.bindVertexArray(sphere.vao);
  ff.drawElements(gl.TRIANGLES, sphere.indexCount, gl.UNSIGNED_SHORT, 0);
}

// Dibuja la explosion
export function drawExplosion(gl: WebGL2RenderingContext, ff: FixedFunction, sphere: Mesh): void {
  if (elapsed >= DURATION) return;

  ff.disable(LIGHTING);
  ff.disable(TEXTURE_2D);
  ff.setNormalMatrix(normalIdentity);

  if (elapsed < FLASH_DURATION) {
    const t = elapsed / FLASH_DURATION;
    const curva = t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.6;
    ff.setColor(COLOR_BLAST_FLASH);
    drawBall(gl, ff, sphere, flashCenter, FLASH_RADIUS * curva);
  }

  const restante = 1 - elapsed / DURATION;
  const radio = PARTICLE_RADIUS * restante;
  if (radio > 0.001) {
    for (const p of particles) {
      ff.setColor(COLOR_BLAST_PARTICLES[p.colorIndex]);
      drawBall(gl, ff, sphere, p.pos, radio);
    }
  }

  ff.enable(LIGHTING);
}
