// Aqui esta el arbol de escena
import { mat4, vec3 } from 'gl-matrix';
import type { Mesh } from '../geometry/mesh';
import { drawMesh } from '../geometry/mesh';
import type { Color, FixedFunction } from '../vendor/ff/ff';

export class SceneNode {
  readonly local = mat4.create();
  readonly world = mat4.create();
  readonly children: SceneNode[] = [];
  mesh: Mesh | null = null;
  size = vec3.fromValues(1, 1, 1);
  color: Color = [1, 1, 1, 1];
  texture: WebGLTexture | null = null;

  // Agrega un hijo al nodo
  add(child: SceneNode): SceneNode {
    this.children.push(child);
    return child;
  }

  // Pone la posicion y el giro del nodo
  setLocal(x: number, y: number, z: number, yaw = 0, pitch = 0): void {
    mat4.fromTranslation(this.local, [x, y, z]);
    mat4.rotateY(this.local, this.local, yaw);
    mat4.rotateX(this.local, this.local, pitch);
  }
}

// Calcula la posicion final del nodo y de sus hijos
export function updateWorld(node: SceneNode, parentWorld?: mat4): void {
  if (parentWorld) mat4.multiply(node.world, parentWorld, node.local);
  else mat4.copy(node.world, node.local);
  for (const child of node.children) updateWorld(child, node.world);
}

const model = mat4.create();

// Dibuja el nodo y sus hijos
export function drawNode(gl: WebGL2RenderingContext, ff: FixedFunction, node: SceneNode): void {
  if (node.mesh) {
    mat4.scale(model, node.world, node.size);
    drawMesh(gl, ff, node.mesh, model, node.color, node.texture);
  }
  for (const child of node.children) drawNode(gl, ff, child);
}
