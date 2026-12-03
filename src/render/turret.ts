// Aqui se arma y se dibuja el tanque
import { mat3, mat4, vec3 } from 'gl-matrix';
import { COLOR_POWER_OFF, COLOR_POWER_ON, COLOR_TURRET, TANK_COLORS } from '../constants';
import type { Mesh } from '../geometry/mesh';
import { SceneNode, drawNode, updateWorld } from '../scene/node';
import { state } from '../state';
import type { FixedFunction } from '../vendor/ff/ff';

const DEG_TO_RAD = Math.PI / 180;
const QUARTER_TURN = Math.PI / 2;

const CHASSIS_WIDTH = 2.4;
const CHASSIS_HEIGHT = 0.5;
const CHASSIS_DEPTH = 3.0;
const CHASSIS_Y = 0.55;

const WHEEL_RADIUS = 0.3;
const WHEEL_WIDTH = 0.18;
const WHEEL_X = 1.15;
const WHEEL_Z = 1.0;

export const PIVOT_HEIGHT = 1.0;

const HEAD_WIDTH = 1.3;
const HEAD_HEIGHT = 0.65;
const HEAD_DEPTH = 1.5;

export const BARREL_LENGTH = 1.9;
const BARREL_RADIUS = 0.1;

const MUZZLE_LENGTH = 0.24;
const MUZZLE_RADIUS = 0.15;

const BAR_COUNT = 3;
const BAR_WIDTH = 0.55;
const BAR_HEIGHT = 0.1;
const BAR_DEPTH = 0.06;
const BAR_BASE_Y = 0.4;
const BAR_SPACING = 0.15;
const BAR_Z = 1.5 + BAR_DEPTH / 2;

export type TankMeshes = { box: Mesh; cylinder: Mesh };

const tank = new SceneNode();
const turret = new SceneNode();
const pivot = new SceneNode();
const bars: SceneNode[] = [];
const bodyParts: SceneNode[] = [];

// Crea una pieza del tanque
function leaf(parent: SceneNode, mesh: Mesh, x: number, y: number, z: number, sx: number, sy: number, sz: number): SceneNode {
  const node = new SceneNode();
  node.mesh = mesh;
  node.setLocal(x, y, z);
  vec3.set(node.size, sx, sy, sz);
  node.color = COLOR_TURRET;
  parent.add(node);
  return node;
}

// Arma el arbol con todas las piezas del tanque
export function createTank(meshes: TankMeshes, camo: WebGLTexture): void {
  tank.add(turret);
  turret.add(pivot);

  const chassis = leaf(tank, meshes.box, 0, CHASSIS_Y, 0, CHASSIS_WIDTH, CHASSIS_HEIGHT, CHASSIS_DEPTH);
  bodyParts.push(chassis);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wheel = leaf(tank, meshes.cylinder, sx * WHEEL_X, WHEEL_RADIUS, sz * WHEEL_Z, WHEEL_RADIUS, WHEEL_WIDTH, WHEEL_RADIUS);
      mat4.rotateZ(wheel.local, wheel.local, QUARTER_TURN);
    }
  }

  for (let i = 0; i < BAR_COUNT; i++) {
    bars.push(leaf(tank, meshes.box, 0, BAR_BASE_Y + i * BAR_SPACING, BAR_Z, BAR_WIDTH, BAR_HEIGHT, BAR_DEPTH));
  }

  bodyParts.push(leaf(pivot, meshes.box, 0, 0, 0, HEAD_WIDTH, HEAD_HEIGHT, HEAD_DEPTH));

  const tube = leaf(pivot, meshes.cylinder, 0, 0, -BARREL_LENGTH / 2, BARREL_RADIUS, BARREL_LENGTH, BARREL_RADIUS);
  mat4.rotateX(tube.local, tube.local, -QUARTER_TURN);

  const tip = leaf(pivot, meshes.cylinder, 0, 0, -(BARREL_LENGTH - MUZZLE_LENGTH / 2), MUZZLE_RADIUS, MUZZLE_LENGTH, MUZZLE_RADIUS);
  mat4.rotateX(tip.local, tip.local, -QUARTER_TURN);

  for (const part of bodyParts) part.texture = camo;
}

// Actualiza las piezas segun el estado
export function updateTank(): void {
  tank.setLocal(state.tank.x, 0, state.tank.z, state.tank.yawDeg * DEG_TO_RAD);
  turret.setLocal(0, 0, 0, state.tank.turretYawDeg * DEG_TO_RAD);
  pivot.setLocal(0, PIVOT_HEIGHT, 0, 0, state.pitchDeg * DEG_TO_RAD);

  const color = TANK_COLORS[state.colorIndex];
  for (const part of bodyParts) part.color = color;
  for (let i = 0; i < BAR_COUNT; i++) bars[i].color = i < state.power ? COLOR_POWER_ON : COLOR_POWER_OFF;

  updateWorld(tank);
}

// Dibuja el tanque completo
export function drawTurret(gl: WebGL2RenderingContext, ff: FixedFunction): void {
  drawNode(gl, ff, tank);
}

const mRotation = mat3.create();
const v3 = vec3.create();

// Calcula donde esta la punta del canon y hacia donde mira
export function muzzleTransform(out: { pos: vec3; dir: vec3; up?: vec3 }): void {
  updateTank();

  vec3.set(v3, 0, 0, -BARREL_LENGTH);
  vec3.transformMat4(out.pos, v3, pivot.world);

  mat3.fromMat4(mRotation, pivot.world);
  vec3.set(v3, 0, 0, -1);
  vec3.transformMat3(out.dir, v3, mRotation);
  vec3.normalize(out.dir, out.dir);

  if (out.up) {
    vec3.set(v3, 0, 1, 0);
    vec3.transformMat3(out.up, v3, mRotation);
    vec3.normalize(out.up, out.up);
  }
}
