// Wave breathe 2 – Dendis violet wave (shader2)
// WebGL 1 fragment shader (GLSL ES 1.00). Values below are the final tuned settings.
//
// Gently warps shader2.png (shipped alongside) and turns its white background
// transparent, keeping the violet exactly as in the image.
//
// Uniforms to bind from JS:
//   u_resolution  vec2       canvas size in device pixels (canvas.width, canvas.height)
//   u_time        float      seconds since start
//   u_image       sampler2D  shader2.png, uploaded with
//                              gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
//                            and CLAMP_TO_EDGE + LINEAR filtering (works with non-power-of-two size).
// Output is PREMULTIPLIED alpha. Create the context with { premultipliedAlpha: true } (default)
// and, if blending over other GL content, use gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA).
// The canvas itself needs a transparent CSS background so the page shows through.
// The image is cover-fitted to the canvas, like CSS background-size: cover.

precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform sampler2D u_image;

// ---- tuned values ----
const float AMP   = 30.0;    // warp amplitude, px (was 11.6 – stronger per Ivo)
const float SPEED = 0.5;     // warp speed (was 0.34)
const float SCALE = 1.165;   // warp pattern scale (lower = broader waves)
const float KEY   = 1.0;     // white removal strength (raise if white haze remains)
const vec2  IMAGE_SIZE = vec2(1710.0, 1321.0); // shader2.png pixel size

vec2 field(vec2 p, float t) {
  vec2 d = vec2(0.0);
  d.x += sin(p.y * 1.7 + 1.3) * sin(t * 0.9 + p.x * 0.6);
  d.y += sin(p.x * 1.3 + 0.7) * sin(t * 0.7 + p.y * 0.8 + 2.0);
  d.x += 0.5 * sin(p.y * 3.1 - p.x * 1.2 + 4.0) * sin(t * 1.3 + 1.0);
  d.y += 0.5 * sin(p.x * 2.7 + p.y * 1.4 + 2.5) * sin(t * 1.1 + 3.0);
  return d / 1.5;
}

vec2 cover(vec2 uv) {
  float ca = u_resolution.x / u_resolution.y;
  float ia = IMAGE_SIZE.x / IMAGE_SIZE.y;
  vec2 s = ca > ia ? vec2(1.0, ia / ca) : vec2(ca / ia, 1.0);
  return (uv - 0.5) * s + 0.5;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 p = uv * SCALE * vec2(u_resolution.x / u_resolution.y, 1.0);
  float t = u_time * SPEED * 6.2831;
  vec2 off = field(p, t) * AMP / u_resolution;
  vec2 m = smoothstep(0.0, 0.02, uv) * smoothstep(0.0, 0.02, 1.0 - uv);
  off *= m.x * m.y;
  vec4 c = texture2D(u_image, clamp(cover(clamp(uv + off, 0.0, 1.0)), 0.0, 1.0));
  vec3 rgb = c.a > 0.0 ? c.rgb / c.a : vec3(1.0);
  float a = clamp((1.0 - min(rgb.r, min(rgb.g, rgb.b))) * KEY, 0.0, 1.0);
  vec3 col = a > 0.001 ? clamp((rgb - (1.0 - a)) / a, 0.0, 1.0) : vec3(0.0);
  a *= c.a;
  gl_FragColor = vec4(col * a, a);
}
