/* Dendis Capital – WebGL shader backgrounds
   teaser  -> underglow-teaser.glsl (procedural, follows the cursor)
   story   -> wave-breathe.glsl   + wave.png    (= assets/bg-story.png, 1710×1849)
   benefits-> wave-breathe-2.glsl + shader2.png (= assets/bg-benefits.png, 1710×1321)
   If WebGL is unavailable the CSS background images stay visible. */
(() => {
  'use strict';
  const GLSL = window.DENDIS_GLSL, TEX = window.DENDIS_TEX || {};
  if (!GLSL) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR_CAP = 2;

  const VERT = 'attribute vec2 a_pos; void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }';

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }

  function layer(host, frag, opts = {}) {
    const canvas = document.createElement('canvas');
    canvas.className = 'shader-canvas';
    host.appendChild(canvas);
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) { canvas.remove(); return; }
    const vs = compile(gl, gl.VERTEX_SHADER, VERT), fs = compile(gl, gl.FRAGMENT_SHADER, frag);
    if (!vs || !fs) { canvas.remove(); return; }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_resolution');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uImage = gl.getUniformLocation(prog, 'u_image');

    let ready = !opts.image;
    if (opts.image) {
      const img = new Image();
      img.onload = () => {
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.uniform1i(uImage, 0);
        ready = true;
        draw(performance.now());
        host.classList.add('has-shader');
      };
      img.src = opts.image;
    }

    function resize() {
      const dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(host.clientWidth * dpr));
      const h = Math.max(1, Math.round(host.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    // mouse (bottom-left origin, device px), eased like the shader notes suggest
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, has: false };
    if (opts.mouse) {
      addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = canvas.getBoundingClientRect();
        const dpr = canvas.width / Math.max(1, r.width);
        mouse.tx = (e.clientX - r.left) * dpr;
        mouse.ty = (r.bottom - e.clientY) * dpr;
        if (!mouse.has) { mouse.x = mouse.tx; mouse.y = mouse.ty; mouse.has = true; }
      }, { passive: true });
    }

    const t0 = performance.now();
    let visible = false, raf = 0;
    function draw(now) {
      if (!ready) return;
      resize();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduced ? 0 : (now - t0) / 1000);
      if (uMouse) {
        if (mouse.has) { mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05; }
        gl.uniform2f(uMouse, mouse.has ? Math.max(0.5, mouse.x) : 0, mouse.has ? Math.max(0.5, mouse.y) : 0);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    function loop(now) {
      draw(now);
      if (visible && !reduced) raf = requestAnimationFrame(loop);
    }
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(loop);
    }, { rootMargin: '200px 0px' }).observe(host);
    addEventListener('resize', () => draw(performance.now()));
    if (!opts.image) { draw(performance.now()); host.classList.add('has-shader'); }
  }

  const teaser = document.querySelector('.teaser__bg');
  const story = document.querySelector('.story__bg');
  const benefits = document.querySelector('.benefits__bg');
  if (teaser) layer(teaser, GLSL['underglow-teaser'], { mouse: true });
  if (story && TEX.wave) layer(story, GLSL['wave-breathe'], { image: TEX.wave });
  if (benefits && TEX.shader2) layer(benefits, GLSL['wave-breathe-2'], { image: TEX.shader2 });
})();
