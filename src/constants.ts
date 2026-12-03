// Aqui estan las constantes y los colores del juego
export const CLEAR_COLOR: readonly [number, number, number, number] = [0x87 / 255, 0xce / 255, 0xeb / 255, 1];

export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 768;

export const FLOATS_PER_VERTEX = 8;
export const STRIDE_BYTES = FLOATS_PER_VERTEX * 4;
export const NORMAL_OFFSET_BYTES = 3 * 4;
export const UV_OFFSET_BYTES = 6 * 4;

type RGBA = readonly [number, number, number, number];

export const COLOR_GROUND: RGBA = [0.42, 0.28, 0.16, 1];
export const COLOR_TURRET: RGBA = [0.22, 0.22, 0.24, 1];
export const COLOR_TARGET: RGBA = [0.85, 0.33, 0.13, 1];
export const COLOR_PROJECTILE: RGBA = [0.05, 0.05, 0.05, 1];
export const COLOR_POWER_ON: RGBA = [0.45, 0.95, 0.4, 1];
export const COLOR_POWER_OFF: RGBA = [0.1, 0.28, 0.1, 1];
export const COLOR_PREVIEW: RGBA = [1, 1, 1, 1];
export const COLOR_WHITE: RGBA = [1, 1, 1, 1];
export const COLOR_GROUND_MARK: RGBA = [0.56, 0.40, 0.24, 1];

export const COLOR_BLAST_FLASH: RGBA = [1, 0.95, 0.75, 1];
export const COLOR_BLAST_PARTICLES: readonly RGBA[] = [
  [1, 0.85, 0.3, 1],
  [1, 0.55, 0.12, 1],
  [0.85, 0.22, 0.08, 1],
  [0.35, 0.33, 0.33, 1],
];

export const TANK_COLORS: readonly RGBA[] = [
  [0.55, 0.75, 0.45, 1],
  [0.85, 0.7, 0.35, 1],
  [0.45, 0.6, 0.9, 1],
  [0.9, 0.4, 0.35, 1],
];
