import { useEffect, useRef } from 'react';

// Soft mesh gradient in a thermal palette on near-black: large, very blurred
// blobs of deep and electric blue and cyan that drift and swirl into each
// other (domain-warped noise), with yellow, orange and a red-orange core only
// as small accents. The top edge stays dim so the header reads. Terminal
// pages are always dark, so there is no light variant. Generated entirely in
// a fragment shader, no image or video assets. Rendered into a buffer that
// starts small and grows while the GPU keeps up, capped at 30fps. Pauses in background tabs,
// draws one still frame under prefers-reduced-motion, and leaves the CSS
// gradient on html.term-view visible if WebGL is unavailable.

const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;   // time feeds the noise coordinates; mediump blocks up on phones
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.55;
  for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 1.9 + 13.7; a *= 0.45; }
  return s / 0.9;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / max(uRes.x, uRes.y) * 2.0;
  float t = uTime * 0.26;

  // Gentle domain warp: round, soft blobs that drift and push each other.
  vec2 q = vec2(fbm(p + t * 0.6), fbm(p + vec2(5.2, 1.3) - t * 0.5));
  vec2 w = p + 1.3 * (q - 0.5);
  float a = fbm(w * 0.9 + vec2(1.7, 9.2) + t * 0.40);
  float b = fbm(w * 0.9 + vec2(8.3, 2.8) - t * 0.35);
  float c = fbm(w * 1.1 + vec2(3.1, 4.7) + vec2(t * 0.30, -t * 0.20));
  float d = fbm(w * 0.8 + vec2(6.6, 0.4) - t * 0.25);

  // Thermal palette on near-black: deep and electric blue with cyan carry
  // the field; yellow, orange and a red-orange core appear only as small
  // accents where the warm field peaks, each ringed in cyan.
  vec3 deep   = vec3(0.020, 0.060, 0.420);
  vec3 blue   = vec3(0.000, 0.300, 1.000);
  vec3 cyan   = vec3(0.050, 0.800, 1.000);
  vec3 indigo = vec3(0.040, 0.100, 0.620);
  vec3 yellow = vec3(1.000, 0.880, 0.180);
  vec3 orange = vec3(1.000, 0.540, 0.060);
  vec3 red    = vec3(0.920, 0.220, 0.050);
  vec3 night  = vec3(0.004, 0.006, 0.030);

  vec3 col = deep;
  col = mix(col, blue,   smoothstep(0.30, 0.64, a));
  col = mix(col, cyan,   smoothstep(0.40, 0.70, c) * 0.95);
  col = mix(col, cyan,   smoothstep(0.60, 0.74, b) * 0.80);   // cyan rim around the warm accents
  col = mix(col, indigo, smoothstep(0.42, 0.72, d) * 0.60);
  col = mix(col, yellow, smoothstep(0.75, 0.84, b) * 0.90);
  col = mix(col, orange, smoothstep(0.81, 0.90, b) * 0.85);
  col = mix(col, red,    smoothstep(0.87, 0.95, b) * 0.75);

  // Let the deepest parts sink to near-black so the colour reads as glow,
  // and keep the top edge dim so the header text stays legible.
  float lum = dot(col, vec3(0.30, 0.59, 0.11));
  col = mix(night, col, smoothstep(0.08, 0.42, lum));
  col *= 0.85 * mix(1.0, 0.6, smoothstep(0.72, 1.0, uv.y));

  col += (hash(gl_FragCoord.xy + fract(uTime * 7.3) * 61.0) - 0.5) * 0.018;
  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
  return s;
}

export function AuroraBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const opts = { antialias: false, alpha: false, powerPreference: 'low-power' as const };
    // Without a real GPU (software rendering: SwiftShader, llvmpipe, some
    // headless and remote browsers) every frame costs the main thread tens of
    // milliseconds, so there we draw one still frame and never animate.
    let still = false;
    let gl = canvas.getContext('webgl', { ...opts, failIfMajorPerformanceCaveat: true });
    if (!gl) {
      still = true;
      gl = canvas.getContext('webgl', opts) as WebGLRenderingContext | null;
    }
    if (!gl) return;

    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    } catch {
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Adaptive buffer size. Every device starts small (the blobs upscale
    // well, but the grain does not, which shows on high-density screens),
    // then steps up a tier after each second that keeps to 30fps, up to the
    // screen's own pixels or 1920. A second with many late frames steps back
    // down one tier and stops there. A still frame (software rendering)
    // stays on the smallest tier; a reduced-motion frame, drawn once on a
    // real GPU, takes the largest.
    const TIERS = [480, 720, 1080, 1440, 1920];
    let tier = 0;
    let locked = false;
    let windowStart = 0, frames = 0, late = 0;
    const deviceSide = () =>
      Math.max(canvas.clientWidth, canvas.clientHeight, 1) * (window.devicePixelRatio || 1);
    const start = performance.now() - 40_000; // start mid-drift, not at the symmetric t=0 pose
    let raf = 0;
    let last = 0;

    const draw = (now: number) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      const side = still ? TIERS[0] : reduce.matches ? TIERS[TIERS.length - 1] : TIERS[tier];
      const scale = Math.min(side, deviceSide()) / Math.max(cw, ch, 1);
      const w = Math.max(1, Math.round(cw * scale));
      const h = Math.max(1, Math.round(ch * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw(performance.now());
    };

    const adapt = (now: number, gap: number) => {
      if (!windowStart) { windowStart = now; frames = late = 0; return; } // first frame: gap means nothing
      frames++;
      if (gap > 50) late++;
      if (now - windowStart < 1000) return;
      windowStart = 0;
      if (late > frames / 5) {
        if (tier > 0) { tier--; locked = true; resize(); }
      } else if (late <= 1 && TIERS[tier] < deviceSide() && tier < TIERS.length - 1) {
        tier++;
        resize();
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const gap = now - last;
      if (gap < 30) return; // ~30fps (30, not 33, so a 30Hz display isn't halved by jitter)
      last = now;
      draw(now);
      if (!locked) adapt(now, gap);
    };

    const play = () => {
      cancelAnimationFrame(raf);
      windowStart = 0; // don't count the time spent paused
      if (!still && !reduce.matches && !document.hidden) raf = requestAnimationFrame(loop);
      else resize();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    document.addEventListener('visibilitychange', play);
    reduce.addEventListener('change', play);
    resize();
    canvas.classList.add('is-ready');
    play();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', play);
      reduce.removeEventListener('change', play);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return <canvas ref={ref} className="about-aurora" aria-hidden="true" />;
}
