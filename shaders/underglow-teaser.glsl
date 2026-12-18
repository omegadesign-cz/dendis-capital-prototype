// Underglow – Dendis teaser background
// WebGL 1 fragment shader (GLSL ES 1.00). Values below are the final tuned settings.
//
// Uniforms to bind from JS:
//   u_resolution  vec2   canvas size in device pixels (canvas.width, canvas.height)
//   u_time        float  seconds since start
//   u_mouse       vec2   pointer in device pixels, ORIGIN BOTTOM-LEFT:
//                          x = (clientX - rect.left) * devicePixelRatio
//                          y = (rect.bottom - clientY) * devicePixelRatio
//                        send (0, 0) when there is no pointer (touch / before first move)
//                        -> the glow rests in its neutral, centred position.
// Draw a full-screen quad; no textures needed.
// Optional: ease u_mouse toward the real pointer in JS (e.g. lerp 0.05/frame) for extra softness.

precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;

// ---- tuned values (interaction strengthened per Ivo: AIM 8.85, SLIDE .224, REACH .036, CURSOR_LIGHT .29, CURSOR_SIZE .316 originally) ----
const float AIM          = 16.0;    // max tilt toward cursor, degrees
const float AIM_DIR      = 1.0;    // 1 = follows cursor, -1 = opposite
const float AIM_CURVE    = 0.34;   // 0 linear, 1 eased toward edges
const float SLIDE        = 0.45;   // glow source slides sideways toward cursor
const float REACH        = 0.09;   // cursor height raises / lowers the glow
const float CURSOR_LIGHT = 0.6;    // extra light around the cursor
const float CURSOR_SIZE  = 0.36;   // size of that light
const float EXPOSURE     = 0.678;  // overall brightness
const float HEIGHT       = 0.874;  // how high the glow reaches
const float BREATHE      = 1.0;    // slow idle breathing
const float GRAIN        = 0.0;    // film grain (anti-banding), e.g. 0.01
const vec3  DEEP         = vec3(0.0392, 0.0196, 0.0627); // #0A0510
const vec3  TINT         = vec3(0.4941, 0.2118, 1.0);    // #7E36FF

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }

void main(){
  float asp = u_resolution.x / u_resolution.y;
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 q = vec2(uv.x * asp, uv.y);
  vec2 m = u_mouse / u_resolution;
  if (u_mouse.x <= 0.0 && u_mouse.y <= 0.0) m = vec2(0.5, 0.6);
  m = clamp(m, 0.0, 1.0);
  float mx = m.x - 0.5;
  float my = m.y - 0.5;
  float t = u_time;
  float shaped = 2.0 * mx * (1.0 - AIM_CURVE * abs(mx));
  float ang = -AIM_DIR * radians(AIM) * shaped;
  vec2 src = vec2((0.5 + SLIDE * shaped * 0.5) * asp, -0.35);
  ang += radians(0.4) * sin(t * 0.21);

  float ca = cos(ang), sa = sin(ang);
  vec2 p = q - src;
  p = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);

  float breathe = 1.0 + BREATHE * 0.03 * sin(t * 0.45) + BREATHE * 0.015 * sin(t * 0.83 + 1.7);
  float r = length(vec2(p.x * 0.46, p.y / (HEIGHT * breathe * (1.0 + REACH * my * 2.0))));
  r += 0.006 * sin(p.x * 2.3 + t * 0.3) * smoothstep(0.4, 1.2, r);

  float d = max(r - 0.35, 0.0);
  float E = EXPOSURE * (4.4 * exp(-d * 3.4) + 22.0 * exp(-d * 11.0));
  float cl = length((q - vec2(m.x * asp, m.y)) / CURSOR_SIZE);
  E *= 1.0 + CURSOR_LIGHT * 0.6 * exp(-cl * cl);
  float side = abs(uv.x - 0.5) * 2.0;
  E *= 1.0 - 0.35 * side * side * smoothstep(0.15, 1.0, uv.y);

  vec3 w = TINT / max(max(TINT.r, TINT.g), TINT.b);
  vec3 light = 1.0 - exp(-E * w);
  light = mix(light, vec3(1.0), (1.0 - exp(-E * 0.07)) * smoothstep(0.0, 1.0, light.b));
  light.r = mix(light.r, light.r * 0.9, smoothstep(0.3, 0.9, light.b) * (1.0 - light.g));
  vec3 col = DEEP + (1.0 - DEEP) * light;
  col += (hash(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * GRAIN;
  gl_FragColor = vec4(col, 1.0);
}
