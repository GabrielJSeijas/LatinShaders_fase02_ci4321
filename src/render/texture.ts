// Aqui se cargan las imagenes como texturas
import { TEXTURE_UNIT } from '../vendor/ff/ff';

export type TextureOptions = {
  filter?: number;
  repeat?: boolean;
};

// Carga una imagen y la convierte en textura
export async function loadTexture(
  gl: WebGL2RenderingContext,
  url: string,
  options: TextureOptions = {},
): Promise<WebGLTexture> {
  const filter = options.filter ?? gl.LINEAR;
  const wrap = options.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;

  const image = new Image();
  image.src = url;
  await image.decode();

  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return texture;
}
