import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/components/deckgames/motion';
import { cn } from '@/lib/utils';

/**
 * The moving artwork in the lobby's tiles: a folded ribbon, a glass drop on
 * rippling water, satin in two colourways, and falling naira coins.
 *
 * All of it is drawn by one WebGL context and copied into each tile's own 2D
 * canvas, so five tiles cost one context rather than five. One loop drives
 * them at thirty frames a second, skipping any tile that is off screen, and
 * stops when none are showing. Anyone who has asked for reduced motion gets a
 * single still frame; without WebGL 2 a tile keeps its colour as a gradient.
 *
 * The ribbon is real geometry: a meandering line, integrated on the CPU each
 * frame, pushed back along one slanted axis. Everything else is worked out per
 * pixel, with exact intersections rather than marched rays, to stay cheap on
 * a phone.
 */

export type TileScene = 'ribbon' | 'drop' | 'satin-rose' | 'satin-mint' | 'coins';

const FALLBACK: Record<TileScene, string> = {
  ribbon: 'linear-gradient(135deg,#ffb454,#ff5c8a 45%,#7a4dff)',
  drop: 'linear-gradient(160deg,#cbbcff,#6a4fd0)',
  'satin-rose': 'linear-gradient(160deg,#ffb3a8,#e8386f)',
  'satin-mint': 'linear-gradient(160deg,#a9f2d2,#178a68)',
  coins: 'linear-gradient(160deg,#ffe09a,#e08a2c)',
};

const QUAD_VERTEX = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
out vec4 outColor;
`;

/* ---------------------------------------------------------------- ribbon --- */

const RIBBON_VERTEX = `#version 300 es
in vec4 a; /* x, y along the line; its heading; distance along it */
in float b; /* 0 at the front edge, 1 at the back */
uniform vec2 uRes;
uniform vec2 uAxis;
out float vAlong;
out float vBack;
out float vHeading;
void main() {
  vec2 p = a.xy + uAxis * b;
  vAlong = a.w;
  vBack = b;
  vHeading = a.z;
  gl_Position = vec4(p.x * uRes.y / uRes.x, p.y, b * 1.8 - 0.9, 1.0);
}`;

const RIBBON_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uAxis;
uniform float uTime;
in float vAlong;
in float vBack;
in float vHeading;
out vec4 outColor;

vec3 ramp(float x) {
  x = clamp(x, 0.0, 1.0) * 5.0;
  vec3 c = mix(vec3(1.00, 0.70, 0.26), vec3(1.00, 0.42, 0.38), smoothstep(0.0, 1.0, x));
  c = mix(c, vec3(1.00, 0.27, 0.55), smoothstep(1.0, 2.0, x));
  c = mix(c, vec3(0.86, 0.27, 0.93), smoothstep(2.0, 3.0, x));
  c = mix(c, vec3(0.48, 0.30, 1.00), smoothstep(3.0, 4.0, x));
  return mix(c, vec3(0.20, 0.24, 0.98), smoothstep(4.0, 5.0, x));
}

void main() {
  vec3 along = vec3(cos(vHeading), sin(vHeading), 0.0);
  vec3 n = normalize(cross(along, normalize(vec3(uAxis, -0.95))));
  float side = n.z < 0.0 ? 1.0 : 0.0;
  if (side > 0.5) n = -n;

  /* Colour drifts along the ribbon and across it, and the underside is a
     different part of the same ramp, so each fold shows two colours. */
  float hue = vAlong * 0.80 + vBack * 0.27 + side * 0.17
            + 0.05 * sin(vAlong * 11.0 + vBack * 3.0 + uTime * 0.35);
  vec3 base = ramp(hue);

  vec3 light = normalize(vec3(-0.55, 0.65, 0.62));
  float diffuse = 0.5 + 0.5 * dot(n, light);
  float rim = pow(max(1.0 - n.z, 0.0), 2.2);
  vec3 color = base * (0.46 + 0.72 * diffuse * diffuse);

  /* Light coming through the sheet: stronger where it turns away. */
  color += ramp(hue - 0.22) * rim * 0.42;
  vec3 h = normalize(light + vec3(0.0, 0.0, 1.0));
  color += vec3(1.0, 0.93, 0.96) * pow(max(dot(n, h), 0.0), 26.0) * 0.40;

  /* Deeper in the fold is darker; the front lip catches a hairline of light. */
  color *= mix(1.0, 0.60, smoothstep(0.03, 0.62, vBack) * (0.45 + 0.55 * side));
  float lip = 1.0 - smoothstep(0.0, 1.7, vBack / max(fwidth(vBack), 1e-5));
  float glow = exp(-vBack * 44.0);
  color += vec3(1.0, 0.82, 0.88) * (lip * 0.62 + glow * 0.13);

  outColor = vec4(color, 1.0);
}`;

/* ------------------------------------------------------------------ drop --- */

const DROP_FRAGMENT = `${HEAD}
const vec3 DEEP = vec3(0.23, 0.15, 0.52);
const vec3 MID = vec3(0.55, 0.43, 0.96);
const vec3 PALE = vec3(0.90, 0.86, 1.00);

/* A studio: a pale ceiling, one long soft light, one small one. */
vec3 room(vec3 d) {
  float up = 0.5 + 0.5 * d.y;
  vec3 c = mix(DEEP, MID, smoothstep(0.25, 0.72, up));
  c = mix(c, PALE, smoothstep(0.66, 1.0, up) * 0.85);
  float bar = smoothstep(0.30, 0.0, abs(d.x * 0.8 + 0.35 + d.z * 0.12)) * smoothstep(0.15, 0.6, d.y);
  return c + vec3(0.62, 0.52, 1.0) * bar * 0.30;
}

float phase(float r) { return r * 10.5 - uTime * 1.7; }
float swell(float r) { return 0.040 * exp(-r * 0.62) * smoothstep(0.10, 0.75, r); }

vec3 water(vec3 p, vec3 rd, vec3 ball) {
  vec2 q = p.xz - ball.xz;
  float r = length(q) + 1e-4;
  float slope = -10.5 * swell(r) * sin(phase(r));
  vec2 g = q / r * slope;
  /* A second, slower ring from off to one side, so the rings aren't perfect. */
  vec2 q2 = p.xz - vec2(1.7, -0.9);
  float r2 = length(q2) + 1e-4;
  g += q2 / r2 * 0.10 * exp(-r2 * 0.7) * sin(r2 * 7.0 - uTime * 1.1);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 rr = reflect(rd, n);
  float f = 0.10 + 0.90 * pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0);
  vec3 body = mix(DEEP, MID, 0.55 + 0.9 * dot(n, normalize(vec3(-0.45, 0.5, -0.5))) - 0.25);
  vec3 c = mix(body, room(rr), clamp(f * 1.05, 0.0, 1.0));
  c += vec3(0.72, 0.62, 1.0) * pow(max(dot(rr, normalize(vec3(-0.45, 0.62, -0.62))), 0.0), 60.0) * 0.32;
  /* The drop's shadow, and the light it gathers inside it. */
  float s = length((q - vec2(0.10, 0.10)) * vec2(1.0, 1.25));
  c *= 1.0 - 0.55 * exp(-s * s * 7.0);
  float k = length((q - vec2(0.20, 0.20)) * vec2(1.0, 1.4));
  c += PALE * 0.42 * exp(-k * k * 26.0);
  return c;
}

vec2 sphere(vec3 ro, vec3 rd, vec3 c, float r) {
  vec3 o = ro - c;
  float b = dot(o, rd), h = b * b - dot(o, o) + r * r;
  if (h < 0.0) return vec2(-1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

vec3 scene(vec3 ro, vec3 rd, vec3 ball) {
  if (rd.y < -0.001) return water(ro - rd * ro.y / rd.y, rd, ball);
  return room(rd);
}

vec3 shade(vec2 frag) {
  vec2 uv = (frag - 0.5 * uRes) / uRes.y;
  uv.y -= 0.05;
  vec3 ro = vec3(0.0, 1.62, 3.05);
  vec3 f = normalize(vec3(0.0, 0.16, 0.0) - ro);
  vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
  vec3 u = cross(r, f);
  vec3 rd = normalize(f * 1.72 + r * uv.x + u * uv.y);
  float R = 0.40;
  vec3 ball = vec3(0.0, 0.47 + 0.055 * sin(uTime * 0.9), 0.0);
  vec2 hit = sphere(ro, rd, ball, R);
  vec3 back = scene(ro, rd, ball);
  if (hit.x < 0.0) return back;

  vec3 p = ro + rd * hit.x, n = (p - ball) / R;
  vec3 inside = refract(rd, n, 1.0 / 1.28);
  vec2 leave = sphere(p + inside * 0.002, inside, ball, R);
  vec3 p2 = p + inside * leave.y, n2 = (ball - p2) / R;
  vec3 through = refract(inside, n2, 1.28);
  if (dot(through, through) < 0.01) through = reflect(inside, n2);
  vec3 c = scene(p2, through, ball) * vec3(0.97, 0.94, 1.03) + MID * 0.06;

  float fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.2);
  c = mix(c, room(reflect(rd, n)), 0.05 + 0.80 * fres);
  c = mix(c, DEEP * 1.25, smoothstep(0.72, 1.0, 1.0 - dot(n, -rd)) * 0.38);
  vec3 h1 = normalize(normalize(vec3(-0.62, 0.72, 0.62)) - rd);
  vec3 h2 = normalize(normalize(vec3(0.72, -0.42, 0.60)) - rd);
  c += vec3(1.0) * smoothstep(0.9915, 0.9965, dot(n, h1)) * 0.95;
  c += PALE * smoothstep(0.972, 0.999, dot(n, h2)) * 0.55;

  float d = length(cross(rd, ball - ro)) - R;
  return mix(c, back, smoothstep(-0.006, 0.001, d));
}

void main() {
  vec3 c = shade(gl_FragCoord.xy);
  outColor = vec4(c, 1.0);
}`;

/* ----------------------------------------------------------------- satin --- */

const SATIN_FRAGMENT = `${HEAD}
uniform float uKind;

vec3 dark, mid, pale, tint;

/* Height of a sheet's folds at a point: long creases that lean and wander. */
float folds(vec2 p, float seed) {
  float a = 0.62 + 0.22 * sin(seed * 2.1) - 0.25 * uKind;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  q.x += 0.26 * sin(q.y * 1.35 + seed * 1.7 + uTime * 0.26)
       + 0.09 * sin(q.y * 3.1 - seed + uTime * 0.19);
  float s = q.x * (3.0 + 0.5 * sin(seed)) + seed;
  float h = sin(s) + 0.34 * sin(s * 2.0 + q.y * 1.1 + uTime * 0.22 + seed);
  return h * 0.17 + 0.035 * sin(s * 4.3 - q.y * 1.7);
}

vec3 sheet(vec2 p, float seed) {
  vec2 e = vec2(0.006, 0.0);
  float h = folds(p, seed);
  vec2 g = vec2(folds(p + e.xy, seed) - folds(p - e.xy, seed),
                folds(p + e.yx, seed) - folds(p - e.yx, seed)) / (2.0 * e.x);
  vec3 n = normalize(vec3(-g * 1.15, 1.0));
  vec3 l = normalize(vec3(-0.50, 0.66, 0.60));
  float d = dot(n, l);
  vec3 c = mix(dark, mid, smoothstep(-0.10, 0.62, d));
  c = mix(c, pale, smoothstep(0.62, 1.02, d) * 0.75);
  c = mix(c, tint, smoothstep(0.15, 0.95, 1.0 - n.z) * 0.38);
  /* Satin shines in a streak along the crease, not a spot. */
  vec3 v = normalize(l + vec3(0.0, 0.0, 1.0));
  c += pale * pow(max(dot(n, v), 0.0), 38.0) * 0.30;
  c += tint * pow(max(1.0 - n.z, 0.0), 3.0) * 0.35;
  return c * (0.90 + 0.55 * h);
}

/* Where a sheet's hem falls: it covers everything above the line. */
float hem(float x, float i) {
  float t = uTime * 0.16;
  float lean = (uKind > 0.5 ? 0.52 : -0.62) * x;
  return 0.40 * i - 0.52 + lean
       + 0.17 * sin(x * 2.2 + i * 2.6 + t)
       + 0.055 * sin(x * 5.1 - i * 1.7 - t * 1.4);
}

void main() {
  if (uKind < 0.5) {
    dark = vec3(0.66, 0.06, 0.28); mid = vec3(1.00, 0.36, 0.47);
    pale = vec3(1.00, 0.80, 0.74); tint = vec3(0.78, 0.32, 0.92);
  } else {
    dark = vec3(0.01, 0.27, 0.24); mid = vec3(0.13, 0.72, 0.53);
    pale = vec3(0.80, 1.00, 0.86); tint = vec3(0.10, 0.52, 0.72);
  }
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y * 1.75;
  vec3 c = sheet(p + vec2(0.3, 0.1), 0.4);
  float px = 1.75 / uRes.y;
  for (int k = 0; k < 3; k++) {
    float i = float(k);
    float slope = (hem(p.x + 0.01, i) - hem(p.x - 0.01, i)) / 0.02;
    float d = (p.y - hem(p.x, i)) / sqrt(1.0 + slope * slope);
    /* The shadow it drops on the sheet below, soft and offset. */
    c *= 1.0 - 0.58 * exp(-max(-d, 0.0) * 9.0) * step(d, 0.0) - 0.10 * exp(-max(-d, 0.0) * 3.0) * step(d, 0.0);
    vec3 top = sheet(p * (1.0 + 0.12 * i) + vec2(i * 1.3, -i * 0.7), 1.9 + i * 2.3);
    /* It curls over at the hem: a darker roll, then a hairline of light. */
    top *= 1.0 - 0.30 * exp(-max(d, 0.0) * 16.0);
    top += pale * 0.55 * exp(-pow((d - 2.2 * px) / (1.5 * px), 2.0));
    c = mix(c, top, smoothstep(-px, px, d));
  }
  outColor = vec4(c, 1.0);
}`;

/* ----------------------------------------------------------------- coins --- */

const COINS_FRAGMENT = `${HEAD}
const int COUNT = 14;

float hash(float n) { return fract(sin(n * 91.345) * 47453.545); }

mat3 turn(float y, float x) {
  float a = cos(y), b = sin(y), c = cos(x), d = sin(x);
  return mat3(a, 0.0, -b, 0.0, 1.0, 0.0, b, 0.0, a) * mat3(1.0, 0.0, 0.0, 0.0, c, d, 0.0, -d, c);
}

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

/* The naira sign: an N with two bars through it. */
float naira(vec2 p) {
  float d = min(segment(p, vec2(-0.24, -0.36), vec2(-0.24, 0.36)),
                segment(p, vec2(0.24, -0.36), vec2(0.24, 0.36)));
  d = min(d, segment(p, vec2(-0.24, 0.36), vec2(0.24, -0.36)));
  d = min(d, segment(p, vec2(-0.40, 0.085), vec2(0.40, 0.085)));
  return min(d, segment(p, vec2(-0.40, -0.085), vec2(0.40, -0.085))) - 0.040;
}

vec3 room(vec3 d) {
  float up = 0.5 + 0.5 * d.y;
  vec3 c = mix(vec3(0.72, 0.30, 0.07), vec3(1.0, 0.66, 0.20), smoothstep(0.05, 0.60, up));
  c = mix(c, vec3(1.0, 0.93, 0.70), smoothstep(0.62, 0.98, up));
  return c + vec3(1.0, 0.92, 0.75) * smoothstep(0.24, 0.0, abs(d.x + 0.28 - d.y * 0.25)) * 0.42;
}

/* Depressed face with a raised rim and sign, as a height to take a slope from. */
float relief(vec2 q) {
  float r = length(q);
  float rim = smoothstep(0.76, 0.83, r);
  return max(rim, smoothstep(0.035, -0.02, naira(q / 0.92)));
}

vec4 coins(vec3 ro, vec3 rd, float near, float far) {
  float best = 1e5;
  vec3 color = vec3(0.0);
  for (int k = 0; k < COUNT; k++) {
    float i = float(k);
    float depth = hash(i + 3.1);
    float z = mix(-3.4, 0.9, depth);
    if (z < near || z >= far) continue;
    float fall = fract(hash(i + 7.7) - uTime * (0.026 + 0.018 * depth));
    float lane = (i + 0.5) / float(COUNT) + 0.10 * (hash(i + 1.3) - 0.5);
    float wide = 1.55 - z * 0.24;
    vec3 c = vec3((fract(lane * 1.0 + i * 0.382) * 2.0 - 1.0) * wide, mix(-2.2, 2.2, fall) , z);
    float spin = uTime * (0.32 + 0.30 * hash(i + 5.0)) + i * 2.4;
    mat3 m = turn(0.95 * sin(spin * 0.7) + 0.2, 0.95 * cos(spin * 0.53 + i));
    vec3 o = (ro - c) * m, d = rd * m;
    float R = 0.50, H = 0.062;

    /* A short cylinder: its two faces, then its edge. */
    float t = 1e5; vec3 n = vec3(0.0); bool face = false; vec3 at = vec3(0.0);
    float tf = (-sign(d.z) * H - o.z) / d.z;
    vec3 pf = o + d * tf;
    if (dot(pf.xy, pf.xy) < R * R) { t = tf; n = vec3(0.0, 0.0, -sign(d.z)); face = true; at = pf; }
    else {
      float a = dot(d.xy, d.xy), b = dot(o.xy, d.xy), q = dot(o.xy, o.xy) - R * R;
      float disc = b * b - a * q;
      if (disc > 0.0) {
        float te = (-b - sqrt(disc)) / a;
        vec3 pe = o + d * te;
        if (abs(pe.z) < H) { t = te; n = vec3(pe.xy / R, 0.0); at = pe; }
      }
    }
    if (t < 0.0 || t >= best) continue;
    best = t;

    if (face) {
      vec2 q = at.xy / R; q.x *= n.z;
      vec2 e = vec2(0.020, 0.0);
      vec2 g = vec2(relief(q + e.xy) - relief(q - e.xy), relief(q + e.yx) - relief(q - e.yx));
      g.x *= n.z;
      n = normalize(n + vec3(-g * 0.62, 0.0));
      float r = length(q);
      n = normalize(n + vec3(at.xy / R, 0.0) * smoothstep(0.93, 1.0, r) * 0.9);
    } else {
      n = normalize(n + vec3(0.0, 0.0, 0.35 * sign(at.z) * smoothstep(0.5, 1.0, abs(at.z) / H)));
      float ridge = sin(atan(at.y, at.x) * 64.0);
      n = normalize(n + 0.10 * ridge * vec3(-n.y, n.x, 0.0));
    }
    n = m * n;
    vec3 v = -rd, rr = reflect(rd, n);
    vec3 l = normalize(vec3(-0.45, 0.75, 0.55));
    float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
    vec3 s = vec3(1.0, 0.70, 0.25) * (0.42 + 0.62 * max(dot(n, l), 0.0));
    s = mix(s, room(rr), 0.58 + 0.35 * fres);
    s += vec3(1.0, 0.95, 0.82) * pow(max(dot(rr, l), 0.0), 40.0) * 0.8;
    /* The far ones sink into the warm air behind. */
    color = mix(s, vec3(0.86, 0.42, 0.13), clamp((-z) / 3.4, 0.0, 1.0) * 0.66);
  }
  return vec4(color, best < 1e4 ? 1.0 : 0.0);
}

vec3 shade(vec2 frag) {
  vec2 uv = (frag - 0.5 * uRes) / uRes.y;
  vec3 ro = vec3(0.0, 0.0, 4.6), rd = normalize(vec3(uv, -1.75));
  vec3 back = mix(vec3(0.62, 0.24, 0.08), vec3(1.0, 0.72, 0.32), smoothstep(-0.7, 0.75, uv.y - uv.x * 0.22));
  back += vec3(1.0, 0.85, 0.5) * 0.30 * exp(-dot(uv - vec2(-0.35, 0.42), uv - vec2(-0.35, 0.42)) * 5.0);
  vec4 c = coins(ro, rd, -10.0, 10.0);
  return mix(back, c.rgb, c.a);
}

void main() {
  vec3 c = vec3(0.0);
  c += shade(gl_FragCoord.xy + vec2(-0.125, -0.375));
  c += shade(gl_FragCoord.xy + vec2(0.375, -0.125));
  c += shade(gl_FragCoord.xy + vec2(0.125, 0.375));
  c += shade(gl_FragCoord.xy + vec2(-0.375, 0.125));
  outColor = vec4(c * 0.25, 1.0);
}`;

/* -------------------------------------------------------------- renderer --- */

interface Tile {
  scene: TileScene;
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  visible: boolean;
  still: boolean;
  drawn: boolean;
}

/** Points along the ribbon, and its rows of vertices from front edge to back. */
const STEPS = 420;
const ROWS = 14;
const FRAME_MS = 1000 / 30;

class Renderer {
  private readonly canvas = document.createElement('canvas');
  private readonly gl: WebGL2RenderingContext;
  private readonly programs = new Map<string, WebGLProgram>();
  private readonly quad: WebGLVertexArrayObject;
  private readonly ribbon: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; data: Float32Array };
  private readonly tiles = new Set<Tile>();
  private frame = 0;
  private last = 0;
  private readonly began = performance.now();

  constructor() {
    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    });
    if (!gl) throw new Error('WebGL 2 is unavailable');
    this.gl = gl;
    this.build('ribbon', RIBBON_VERTEX, RIBBON_FRAGMENT);
    this.build('drop', QUAD_VERTEX, DROP_FRAGMENT);
    this.build('satin', QUAD_VERTEX, SATIN_FRAGMENT);
    this.build('coins', QUAD_VERTEX, COINS_FRAGMENT);

    this.quad = gl.createVertexArray()!;
    gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const vao = gl.createVertexArray()!;
    const buffer = gl.createBuffer()!;
    const data = new Float32Array(STEPS * ROWS * 5);
    const index = new Uint16Array((STEPS - 1) * (ROWS - 1) * 6);
    let at = 0;
    for (let i = 0; i < STEPS - 1; i++) {
      for (let j = 0; j < ROWS - 1; j++) {
        const a = i * ROWS + j;
        index.set([a, a + 1, a + ROWS, a + 1, a + ROWS + 1, a + ROWS], at);
        at += 6;
      }
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    this.ribbon = { vao, buffer, data };
  }

  private build(name: string, vertex: string, fragment: string) {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(`${name}: ${gl.getShaderInfoLog(shader) ?? 'did not compile'}`);
      }
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.bindAttribLocation(program, 1, 'b');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`${name}: ${gl.getProgramInfoLog(program) ?? 'did not link'}`);
    }
    this.programs.set(name, program);
  }

  add(tile: Tile) {
    this.tiles.add(tile);
    this.wake();
    return () => {
      this.tiles.delete(tile);
    };
  }

  wake() {
    if (!this.frame) this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    this.frame = 0;
    const due = [...this.tiles].filter((tile) => tile.visible && !(tile.still && tile.drawn));
    if (!due.length || this.gl.isContextLost()) return;
    if (now - this.last >= FRAME_MS - 2) {
      this.last = now;
      for (const tile of due) this.draw(tile, tile.still ? 6 : 6 + (now - this.began) / 1000);
    }
    this.wake();
  };

  private draw(tile: Tile, time: number) {
    const { gl, canvas } = this;
    const { width, height } = tile.canvas;
    if (!width || !height) return;
    /* Grown, never shrunk: resizing a WebGL canvas for each tile, each frame,
       would throw its buffers away a hundred and fifty times a second. */
    if (canvas.width < width) canvas.width = width;
    if (canvas.height < height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const name = tile.scene.startsWith('satin') ? 'satin' : tile.scene;
    const program = this.programs.get(name)!;
    gl.useProgram(program);
    gl.uniform2f(gl.getUniformLocation(program, 'uRes'), width, height);
    gl.uniform1f(gl.getUniformLocation(program, 'uTime'), time);

    if (name === 'ribbon') {
      this.shapeRibbon(time, width / height);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform2f(gl.getUniformLocation(program, 'uAxis'), 1.75, 1.37);
      gl.bindVertexArray(this.ribbon.vao);
      gl.drawElements(gl.TRIANGLES, (STEPS - 1) * (ROWS - 1) * 6, gl.UNSIGNED_SHORT, 0);
    } else {
      gl.disable(gl.DEPTH_TEST);
      if (name === 'satin') {
        gl.uniform1f(gl.getUniformLocation(program, 'uKind'), tile.scene === 'satin-mint' ? 1 : 0);
      }
      gl.bindVertexArray(this.quad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    tile.context.clearRect(0, 0, width, height);
    /* The viewport sits at the bottom left of the shared canvas. */
    tile.context.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
    tile.drawn = true;
  }

  /**
   * The ribbon's line: its heading swings from side to side as it falls, past
   * the horizontal, which is what makes it double back into folds the way a
   * river meanders. The swing breathes slowly, so the folds open and close.
   */
  private shapeRibbon(time: number, aspect: number) {
    const { gl, ribbon } = this;
    const { data } = ribbon;
    const points = new Float32Array(STEPS * 3);
    const step = 9.4 / (STEPS - 1);
    let x = 0;
    let y = 0;
    let sumX = 0;
    for (let i = 0; i < STEPS; i++) {
      const u = i / (STEPS - 1);
      const s = u * Math.PI * 2 * 2.35 + 0.5 + 0.22 * Math.sin(time * 0.23);
      const swing =
        1.78 + 0.17 * Math.sin(u * 7 + time * 0.34) + 0.08 * Math.sin(u * 15 - time * 0.27);
      const heading = -Math.PI / 2 + 0.12 + swing * Math.sin(s);
      const pace = step * (0.86 + 0.3 * Math.sin(u * 5.2 + 0.8 + time * 0.12));
      x += Math.cos(heading) * pace;
      y += Math.sin(heading) * pace;
      sumX += x;
      points.set([x, y, heading], i * 3);
    }
    /* Centred down the tile, and held towards its right-hand side. */
    const offX = -sumX / STEPS + aspect * 0.02;
    const offY = -y / 2 - 0.42;
    let at = 0;
    for (let i = 0; i < STEPS; i++) {
      for (let j = 0; j < ROWS; j++) {
        data[at++] = points[i * 3] + offX;
        data[at++] = points[i * 3 + 1] + offY;
        data[at++] = points[i * 3 + 2];
        data[at++] = i / (STEPS - 1);
        data[at++] = j / (ROWS - 1);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, ribbon.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
  }
}

/** The one renderer, made on first use; `null` for good where it can't be. */
let renderer: Renderer | null | undefined;
function getRenderer(): Renderer | null {
  if (renderer === undefined) {
    try {
      renderer = new Renderer();
    } catch (error) {
      if (import.meta.env.DEV) console.error('[TileArt]', error);
      renderer = null;
    }
  }
  return renderer;
}

export function TileArt({ scene, className }: { scene: TileScene; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    const shared = getRenderer();
    if (!canvas || !context || !shared) {
      setFailed(true);
      return;
    }
    const tile: Tile = { scene, canvas, context, visible: false, still, drawn: false };
    const size = () => {
      /* Two device pixels a point is enough for soft shapes, even on a 3x phone. */
      const scale = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      tile.drawn = false;
      shared.wake();
    };
    const resized = new ResizeObserver(size);
    resized.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      tile.visible = entry.isIntersecting;
      shared.wake();
    });
    seen.observe(canvas);
    const remove = shared.add(tile);
    return () => {
      resized.disconnect();
      seen.disconnect();
      remove();
    };
  }, [scene, still]);

  return failed ? (
    <span
      aria-hidden="true"
      className={cn('block', className)}
      style={{ backgroundImage: FALLBACK[scene] }}
    />
  ) : (
    <canvas ref={ref} aria-hidden="true" className={cn('block', className)} />
  );
}
