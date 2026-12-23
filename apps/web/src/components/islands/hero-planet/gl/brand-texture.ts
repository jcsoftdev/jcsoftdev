const WIDTH = 1024;
const HEIGHT = 256;
const FONT = '700 208px "Schibsted Grotesk", system-ui, sans-serif';
const BASELINE = 178;
const LETTERING = '#ff0000';
const BEACON = '#00ff00';

function drawMark(context: CanvasRenderingContext2D): void {
  context.font = FONT;
  context.textBaseline = 'alphabetic';
  const letters = 'csoftdev';
  const stemWidth = 34;
  const markWidth = 74;
  const natural = markWidth + context.measureText(letters).width;
  context.setTransform(WIDTH / (natural + 24), 0, 0, 1, 12, 0);
  context.fillStyle = LETTERING;
  context.fillText(letters, markWidth, BASELINE);
  context.strokeStyle = LETTERING;
  context.lineWidth = stemWidth;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(46, 84);
  context.lineTo(46, 186);
  context.quadraticCurveTo(46, 222, 14, 222);
  context.stroke();
  context.fillStyle = BEACON;
  context.beginPath();
  context.arc(46, 32, 20, 0, Math.PI * 2);
  context.fill();
}

export async function createBrandTexture(
  gl: WebGL2RenderingContext,
  unit: number
): Promise<WebGLTexture> {
  await document.fonts.load(FONT, 'jcsoftdev');
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  if (context) drawMark(context);
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}
