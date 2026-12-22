import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/components/deckgames/motion';
import { cn } from '@/lib/utils';

/**
 * Two balls of packed beads, turning and jostling side by side: one for each
 * side of the line. While someone is being found they keep apart; once
 * `joined`, they roll together and their beads interlock.
 *
 * Each ball is a hollow shell of beads pressed against the inside of an
 * invisible sphere, which is what flattens the ones at the rim. The colour is
 * nothing but depth, in Deck's morph colours: the left runs from yellow at the
 * front through ember, pink and violet to blue, and the right the other way.
 *
 * The beads move on the CPU (a slow swirl, and a push apart where they touch)
 * and one fragment shader draws them, without a library. It draws only while
 * on screen, and shows a still frame to anyone who asked for reduced motion.
 */

/** Beads in each ball and their size, as a share of the ball's radius. */
const LEFT = { count: 40, bead: 0.245 };
const RIGHT = { count: 60, bead: 0.195 };
/** The balls' radius and distance from the middle, as a share of the width. */
const RADIUS = 0.22;
const APART = 0.25;
const JOINED = 0.17;

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

/** The front-most bead of one ball under a point, kept if nearer than the last. */
const ball = (name: string, { count, bead }: typeof LEFT) => `
uniform vec3 u${name}[${count}];
void ball${name}(vec2 p, inout float best, inout vec3 col) {
  float inside = 1.0 - dot(p, p);
  if (inside <= 0.0) return;
  float wall = sqrt(inside);
  bool hit = false;
  for (int i = 0; i < ${count}; i++) {
    vec3 b = u${name}[i];
    vec2 d = p - b.xy;
    float h = ${(bead * bead).toFixed(6)} - dot(d, d);
    if (h <= 0.0) continue;
    h = sqrt(h);
    float z = min(b.z + h, wall);
    float back = max(b.z - h, -wall);
    if (z <= back || z <= best) continue;
    /* From where the bead meets the wall, inwards to its rounded edge. */
    for (int s = 0; s < 14; s++) {
      float f = smax(length(vec3(d, z - b.z)) - ${bead.toFixed(4)}, length(vec3(p, z)) - 1.0);
      if (f < 0.004) {
        if (z > best) { best = z; hit = true; }
        break;
      }
      z -= max(f, 0.006);
      if (z < back) break;
    }
  }
  if (hit) col = ramp${name}(best);
  /* A gap right through shows the far wall's colour, not the page. */
  else if (best < -1.5 && inside > 0.4) { best = -wall; col = ramp${name}(best); }
}
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uApart;

/* The larger of two distances, with the crease between them rounded off. */
float smax(float a, float b) {
  float h = max(0.14 - abs(a - b), 0.0) / 0.14;
  return max(a, b) + h * h * 0.035;
}

/* Deck's five from the MorphShape money set, and one yellow for the light. */
const vec3 YELLOW = vec3(1.0, 0.88, 0.17);
const vec3 AMBER = vec3(0.99, 0.70, 0.36);
const vec3 EMBER = vec3(0.99, 0.45, 0.28);
const vec3 PINK = vec3(0.94, 0.32, 0.56);
const vec3 VIOLET = vec3(0.64, 0.40, 0.94);
const vec3 BLUE = vec3(0.34, 0.42, 0.97);

vec3 rampLeft(float z) {
  vec3 c = mix(BLUE, VIOLET, smoothstep(0.1, 0.35, z));
  c = mix(c, PINK, smoothstep(0.35, 0.58, z));
  c = mix(c, EMBER, smoothstep(0.58, 0.76, z));
  c = mix(c, AMBER, smoothstep(0.74, 0.88, z));
  return mix(c, YELLOW, smoothstep(0.86, 0.98, z));
}
vec3 rampRight(float z) {
  vec3 c = mix(YELLOW, AMBER, smoothstep(-0.85, -0.6, z));
  c = mix(c, EMBER, smoothstep(-0.6, -0.3, z));
  c = mix(c, PINK, smoothstep(-0.25, 0.15, z));
  c = mix(c, VIOLET, smoothstep(0.25, 0.6, z));
  return mix(c, BLUE, smoothstep(0.65, 0.92, z));
}
${ball('Left', LEFT)}
${ball('Right', RIGHT)}

vec4 at(vec2 frag) {
  vec2 p = (frag - 0.5 * uRes) / uRes.x;
  float best = -2.0;
  vec3 col = vec3(0.0);
  ballLeft((p + vec2(uApart, 0.0)) / ${RADIUS.toFixed(3)}, best, col);
  ballRight((p - vec2(uApart, 0.0)) / ${RADIUS.toFixed(3)}, best, col);
  return best > -2.0 ? vec4(col, 1.0) : vec4(0.0);
}

/* Four samples a pixel: the beads are flat colour, so their edges show. */
void main() {
  vec2 f = gl_FragCoord.xy;
  gl_FragColor = 0.25 * (
    at(f + vec2(0.125, 0.375)) + at(f + vec2(-0.375, 0.125)) +
    at(f + vec2(0.375, -0.125)) + at(f + vec2(-0.125, -0.375))
  );
}
`;

/** One ball's beads, as directions from its centre. */
function createShell({ count, bead }: typeof LEFT, seed: number) {
  const reach = 1 - bead * 0.62;
  const gap = (bead * 2) / reach;
  const at = new Float32Array(count * 3);
  const out = new Float32Array(count * 3);
  /* Evenly spread to begin with, on a spiral from pole to pole. */
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996 + seed;
    at.set([r * Math.cos(a), y, r * Math.sin(a)], i * 3);
  }

  const step = (dt: number, t: number) => {
    /* The axis the whole ball turns about wanders. */
    const wx = 0.16 * Math.sin(t * 0.31 + seed);
    const wy = 0.2 * Math.cos(t * 0.23 + seed * 2);
    const wz = 0.14 * Math.sin(t * 0.19 + seed * 3);
    for (let i = 0; i < at.length; i += 3) {
      const x = at[i];
      const y = at[i + 1];
      const z = at[i + 2];
      /* The turn, plus currents that differ from place to place. */
      at[i] += dt * (wy * z - wz * y + 0.1 * Math.sin(y * 2.6 + t * 0.7 + seed));
      at[i + 1] += dt * (wz * x - wx * z + 0.1 * Math.sin(z * 2.9 - t * 0.6 + seed));
      at[i + 2] += dt * (wx * y - wy * x + 0.1 * Math.sin(x * 2.7 + t * 0.5 - seed));
    }
    /* Beads that overlap push each other apart. */
    const push = Math.min(0.5, dt * 16);
    for (let i = 0; i < at.length; i += 3) {
      for (let j = i + 3; j < at.length; j += 3) {
        const dx = at[i] - at[j];
        const dy = at[i + 1] - at[j + 1];
        const dz = at[i + 2] - at[j + 2];
        const d = Math.hypot(dx, dy, dz);
        if (d >= gap || d < 1e-5) continue;
        const k = ((gap - d) / d) * 0.5 * push;
        at[i] += dx * k;
        at[i + 1] += dy * k;
        at[i + 2] += dz * k;
        at[j] -= dx * k;
        at[j + 1] -= dy * k;
        at[j + 2] -= dz * k;
      }
    }
    for (let i = 0; i < at.length; i += 3) {
      const n = Math.hypot(at[i], at[i + 1], at[i + 2]) || 1;
      for (let c = 0; c < 3; c++) {
        at[i + c] /= n;
        out[i + c] = at[i + c] * reach;
      }
    }
  };
  /* Settled before anyone sees it. */
  for (let i = 0; i < 120; i++) step(1 / 30, i / 30 - 4);
  return { step, out };
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

export function TwoOrbs({ joined = false, className }: { joined?: boolean; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);
  /* Read by the frame loop, so joining never restarts the beads. */
  const joinedRef = useRef(joined);
  const redraw = useRef<(() => void) | null>(null);
  useEffect(() => {
    joinedRef.current = joined;
    redraw.current?.();
  }, [joined]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    const vs = gl && compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = gl && compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl?.createProgram();
    if (!canvas || !gl || !vs || !fs || !program) {
      setFailed(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFailed(true);
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(program, 'uRes');
    const uApart = gl.getUniformLocation(program, 'uApart');
    const uLeft = gl.getUniformLocation(program, 'uLeft');
    const uRight = gl.getUniformLocation(program, 'uRight');

    const left = createShell(LEFT, 0.6);
    const right = createShell(RIGHT, 2.1);
    let apart = joinedRef.current && reduced ? JOINED : APART;
    let drift = 0;
    let clock = 0;
    let last = 0;
    let frame = 0;
    let visible = true;

    const draw = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const target = joinedRef.current ? JOINED : APART;
      if (reduced) apart = target;
      else {
        /* A soft spring: they roll together and settle. */
        drift += ((target - apart) * 26 - drift * 7) * dt;
        apart += drift * dt;
        clock += dt;
        left.step(dt, clock);
        right.step(dt, clock);
      }
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uApart, apart);
      gl.uniform3fv(uLeft, left.out);
      gl.uniform3fv(uRight, right.out);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced && visible) frame = requestAnimationFrame(draw);
    };
    redraw.current = reduced ? () => draw(performance.now()) : null;

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const sizeObserver = new ResizeObserver(() => {
      /* Resizing wipes the canvas, so draw at once rather than next frame. */
      cancelAnimationFrame(frame);
      resize();
      draw(performance.now());
    });
    sizeObserver.observe(canvas);
    resize();

    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      last = 0;
      if (visible) frame = requestAnimationFrame(draw);
    });
    viewObserver.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      redraw.current = null;
      sizeObserver.disconnect();
      viewObserver.disconnect();
      /* The context itself stays: StrictMode remounts on the same canvas. */
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [reduced]);

  return (
    <div aria-hidden="true" className={cn('relative aspect-[2/1]', className)}>
      {failed ? (
        <div className="flex size-full items-center justify-center">
          {[
            'radial-gradient(circle,#ffe02b,#f0528f 45%,#5769f7 75%)',
            'radial-gradient(circle,#5769f7,#a366f0 45%,#f0528f 85%)',
          ].map((backgroundImage) => (
            <span
              key={backgroundImage}
              className={cn(
                'aspect-square w-[44%] rounded-full transition-[margin] duration-700',
                joined ? '-mx-[5%]' : 'mx-[3%]',
              )}
              style={{ backgroundImage }}
            />
          ))}
        </div>
      ) : (
        <canvas ref={canvasRef} className="block size-full" />
      )}
    </div>
  );
}
