// Aqui se maneja el teclado y el movimiento
import { ARENA_HALF, PITCH_MAX_DEG, PITCH_MIN_DEG, resetState, state } from '../state';
import { TANK_COLORS } from '../constants';
import { fireProjectile } from './physics';
import { moveTank } from './collision';

const DEG_TO_RAD = Math.PI / 180;

const TANK_MAX_SPEED = 5;
const TANK_ACCEL = 14;
const TANK_DECEL = 20;

const BASE_TURN_SPEED = 90;
const TURRET_TURN_SPEED = 80;

const PITCH_MAX_SPEED = 60;
const PITCH_ACCEL = 240;
const PITCH_DECEL = 360;

const AIM_SPEED_BY_POWER: readonly number[] = [1, 0.6, 0.35];

const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);

const ACTIONS = new Set(['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3', 'KeyF', 'Space', 'KeyR', 'KeyC', 'KeyV']);

const held = new Set<string>();
const pressed: string[] = [];

const pitchVel = { value: 0 };

// Activa la lectura del teclado
export function setupInput(): void {
  window.addEventListener('keydown', (e) => {
    if (ARROWS.has(e.code) || MOVE_KEYS.has(e.code)) {
      if (ARROWS.has(e.code)) e.preventDefault();
      if (!e.ctrlKey && !e.altKey && !e.metaKey) held.add(e.code);
      return;
    }
    if (!ACTIONS.has(e.code) || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    if (!e.repeat) pressed.push(e.code);
  });

  window.addEventListener('keyup', (e) => {
    held.delete(e.code);
  });

  window.addEventListener('blur', () => {
    held.clear();
  });
}

// Acerca un numero a otro poco a poco
function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

// Mueve un valor con aceleracion y con limites
function moveAxis(
  value: number,
  vel: { value: number },
  direction: number,
  maxSpeed: number,
  accel: number,
  decel: number,
  min: number,
  max: number,
  dt: number,
): number {
  const target = direction * maxSpeed;
  const braking = target === 0 || vel.value * target < 0;
  vel.value = approach(vel.value, target, (braking ? decel : accel) * dt);

  const next = value + vel.value * dt;
  if (next <= min || next >= max) {
    vel.value = 0;
    return Math.min(Math.max(next, min), max);
  }
  return next;
}

// Hace la accion de la tecla que se presiono
function handleAction(code: string): void {
  switch (code) {
    case 'Digit1':
    case 'Numpad1':
      state.power = 1;
      break;
    case 'Digit2':
    case 'Numpad2':
      state.power = 2;
      break;
    case 'Digit3':
    case 'Numpad3':
      state.power = 3;
      break;
    case 'KeyF':
      state.power = ((state.power % 3) + 1) as 1 | 2 | 3;
      break;
    case 'Space':
      fireProjectile();
      break;
    case 'KeyC':
      state.cameraMode = ((state.cameraMode + 1) % 3) as 0 | 1 | 2;
      break;
    case 'KeyV':
      state.colorIndex = (state.colorIndex + 1) % TANK_COLORS.length;
      break;
    case 'KeyR':
      resetState();
      pitchVel.value = 0;
      break;
  }
}

// Aplica las teclas en cada cuadro
export function processInput(dt: number): void {
  for (const code of pressed) handleAction(code);
  pressed.length = 0;

  const forward = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0);
  const turnBase = (held.has('KeyA') ? 1 : 0) - (held.has('KeyD') ? 1 : 0);
  const turnTurret = (held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0);
  const pitchDir = (held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0);

  const tank = state.tank;
  tank.yawDeg += turnBase * BASE_TURN_SPEED * dt;
  const aim = AIM_SPEED_BY_POWER[state.power - 1];
  tank.turretYawDeg += turnTurret * TURRET_TURN_SPEED * aim * dt;

  const target = forward * TANK_MAX_SPEED;
  const braking = target === 0 || tank.speed * target < 0;
  tank.speed = approach(tank.speed, target, (braking ? TANK_DECEL : TANK_ACCEL) * dt);

  const yaw = tank.yawDeg * DEG_TO_RAD;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const hit = moveTank(fx * tank.speed * dt, fz * tank.speed * dt);
  if (hit.x || hit.z) {
    const along = hit.x && hit.z ? 0 : Math.abs(hit.x ? fz : fx);
    const cap = TANK_MAX_SPEED * along;
    tank.speed = Math.sign(tank.speed) * Math.min(Math.abs(tank.speed), cap);
  }
  tank.x = Math.min(Math.max(tank.x, -ARENA_HALF), ARENA_HALF);
  tank.z = Math.min(Math.max(tank.z, -ARENA_HALF), ARENA_HALF);

  state.pitchDeg = moveAxis(
    state.pitchDeg, pitchVel, pitchDir,
    PITCH_MAX_SPEED * aim, PITCH_ACCEL * aim, PITCH_DECEL * aim,
    PITCH_MIN_DEG, PITCH_MAX_DEG, dt,
  );
}
