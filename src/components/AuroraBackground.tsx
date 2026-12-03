import { useEffect, useRef } from 'react';

// Soft holographic mesh gradient: large, very blurred blobs of cyan, aqua
// mint, sky and periwinkle blue, lilac, blush and a touch of magenta that
// drift and swirl into each other (domain-warped noise). Generated entirely
// in a fragment shader, no image or video assets. Light theme uses the pastel
// palette; dark theme uses the same hues glowing on night blue. Rendered at
// half resolution (the field is soft anyway) and capped at 30fps. Pauses in
// background tabs, draws one still frame under prefers-reduced-motion, and
// leaves the CSS gradient on html.term-view visible if WebGL is unavailable.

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
uniform float uDim;
uniform float uLight;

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

  // Palettes: pastel holographic (light) and the same hues glowing on night blue (dark).
  vec3 sky    = mix(vec3(0.070, 0.200, 0.560), vec3(0.360, 0.690, 0.970), uLight);
  vec3 cyan   = mix(vec3(0.040, 0.620, 0.840), vec3(0.200, 0.880, 0.980), uLight);
  vec3 mint   = mix(vec3(0.100, 0.620, 0.640), vec3(0.680, 0.950, 0.930), uLight);
  vec3 peri   = mix(vec3(0.180, 0.260, 0.780), vec3(0.430, 0.560, 0.970), uLight);
  vec3 lilac  = mix(vec3(0.480, 0.240, 0.880), vec3(0.760, 0.520, 0.980), uLight);
  vec3 blush  = mix(vec3(0.560, 0.340, 0.780), vec3(0.930, 0.810, 0.980), uLight);
  vec3 magent = mix(vec3(0.780, 0.180, 0.780), vec3(0.900, 0.300, 0.930), uLight);
  vec3 night  = vec3(0.035, 0.045, 0.130);

  vec3 col = sky;
  col = mix(col, cyan,   smoothstep(0.30, 0.64, a));
  col = mix(col, mint,   smoothstep(0.38, 0.70, c) * 0.95);
  col = mix(col, peri,   smoothstep(0.42, 0.72, d) * 0.60);
  col = mix(col, lilac,  smoothstep(0.36, 0.66, b) * 0.95);
  col = mix(col, blush,  smoothstep(0.40, 0.72, b + c * 0.4 - 0.2) * 0.80);
  col = mix(col, magent, smoothstep(0.58, 0.80, b) * smoothstep(0.40, 0.66, d) * 0.70);

  // Dark theme: let the deepest parts sink into night blue so the colour reads as glow.
  float lum = dot(col, vec3(0.30, 0.59, 0.11));
  col = mix(mix(night, col, smoothstep(0.08, 0.42, lum)), col, uLight);

  col += (hash(gl_FragCoord.xy + fract(uTime * 7.3) * 61.0) - 0.5) * 0.018;
  gl_FragColor = vec4(col * uDim, 1.0);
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
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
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
    const uDim = gl.getUniformLocation(prog, 'uDim');
    const uLight = gl.getUniformLocation(prog, 'uLight');

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scale = Math.min(window.devicePixelRatio || 1, 2) * 0.5;
    const start = performance.now() - 40_000; // start mid-drift, not at the symmetric t=0 pose
    let raf = 0;
    let last = 0;

    const draw = (now: number) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) / 1000);
      const dark = document.documentElement.classList.contains('dark');
      gl.uniform1f(uDim, dark ? 0.85 : 1.0);
      gl.uniform1f(uLight, dark ? 0.0 : 1.0);   // light theme: ribbons on pale silk
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw(performance.now());
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; // ~30fps
      last = now;
      draw(now);
    };

    const play = () => {
      cancelAnimationFrame(raf);
      if (!reduce.matches && !document.hidden) raf = requestAnimationFrame(loop);
      else draw(performance.now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const themeObs = new MutationObserver(() => draw(performance.now()));
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', play);
    reduce.addEventListener('change', play);
    resize();
    canvas.classList.add('is-ready');
    play();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeObs.disconnect();
      document.removeEventListener('visibilitychange', play);
      reduce.removeEventListener('change', play);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return <canvas ref={ref} className="about-aurora" aria-hidden="true" />;
}
