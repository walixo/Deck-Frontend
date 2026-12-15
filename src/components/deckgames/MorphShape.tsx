import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/components/deckgames/motion';
import { cn } from '@/lib/utils';

/**
 * One soft, glowing solid that turns slowly and becomes the next, every
 * twelve seconds: a rounded cube, a pyramid, a naira sign and a dollar sign
 * (the `money` set), a heart, two linked rings and a speech bubble (`love`),
 * or a gift card, a wrapped box and a Christmas tree (`gift`).
 *
 * A single fragment shader on a plain WebGL canvas — no library. Each pixel
 * marches a ray into the set's signed-distance shapes and blends between them, so
 * the morph is continuous rather than a cross-fade. Solids spin; signs and
 * symbols only sway, so they stay readable face on. The colour is light rather
 * than paint: a cycle of five colours that flows across the surface with the
 * turn and the time, brightening at the rim.
 *
 * It draws only while on screen, renders one still frame for anyone who has
 * asked for reduced motion, and leaves a soft gradient in its place where
 * WebGL is unavailable.
 */

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

const TEMPLATE = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;

mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }

float sdBox(vec3 p) {
  vec3 q = abs(p) - vec3(0.5);
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.12;
}

/* A square-based pyramid as the meeting of five planes. A bound rather than an
   exact distance, so a ray can never overshoot through the base. */
float sdPyramid(vec3 p) {
  float h = 1.2, k = 1.0 / sqrt(h * h + 0.36);
  vec2 a = abs(p.xz);
  float faces = max(h * a.x, h * a.y) + 0.6 * p.y - 0.6 * h;
  return max(faces * k, -p.y) - 0.05;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

/* Distance to an arc of radius r about c, reaching span radians either side of
   the direction mid. */
float sdArc(vec2 p, vec2 c, float r, float mid, float span) {
  vec2 q = p - c;
  q = vec2(cos(mid) * q.x + sin(mid) * q.y, cos(mid) * q.y - sin(mid) * q.x);
  if (abs(atan(q.y, q.x)) < span) return abs(length(q) - r);
  vec2 e = r * vec2(cos(span), sin(span));
  return min(length(q - e), length(q - vec2(e.x, -e.y)));
}

/* A smooth union, and a box with rounded edges: shared by every set. */
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

/* A flat stroke drawing given depth and a soft rounded edge. */
float extrude(vec3 p, float d) {
  vec2 w = vec2(d - 0.075, abs(p.z) - 0.13);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.04;
}

/* N with two bars across it. */
float sdNaira(vec3 p) {
  vec2 q = p.xy;
  float d = sdSegment(q, vec2(-0.4, -0.6), vec2(-0.4, 0.6));
  d = min(d, sdSegment(q, vec2(0.4, -0.6), vec2(0.4, 0.6)));
  d = min(d, sdSegment(q, vec2(-0.4, 0.6), vec2(0.4, -0.6)));
  d = min(d, sdSegment(q, vec2(-0.66, 0.17), vec2(0.66, 0.17)));
  d = min(d, sdSegment(q, vec2(-0.66, -0.17), vec2(0.66, -0.17)));
  return extrude(p, d);
}

/* An S of two open arcs, with one stroke through it. */
float sdDollar(vec3 p) {
  vec2 q = p.xy;
  float d = sdArc(q, vec2(0.0, 0.27), 0.3, 2.618, 2.094);
  d = min(d, sdArc(q, vec2(0.0, -0.27), 0.3, -0.524, 2.094));
  d = min(d, sdSegment(q, vec2(0.0, -0.84), vec2(0.0, 0.84)));
  return extrude(p, d);
}

__SHAPE__
float map(vec3 p) {
  float t = uTime;
  vec3 spun = rotX(0.45 + 0.25 * sin(t * 0.37)) * rotY(t * 0.55) * p;
  vec3 swayed = rotX(0.12 * sin(t * 0.5)) * rotY(0.55 * sin(t * 0.6)) * p;
  return shape(spun, swayed);
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(
    map(p + e.xyy) - map(p - e.xyy),
    map(p + e.yxy) - map(p - e.yxy),
    map(p + e.yyx) - map(p - e.yyx)
  ));
}

/* Five colours, and round again. */
vec3 palette(float x) {
  x = fract(x) * 5.0;
__PALETTE__
  float f = smoothstep(0.0, 1.0, fract(x));
  if (x < 1.0) return mix(c0, c1, f);
  if (x < 2.0) return mix(c1, c2, f);
  if (x < 3.0) return mix(c2, c3, f);
  if (x < 4.0) return mix(c3, c4, f);
  return mix(c4, c0, f);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  vec3 ro = vec3(0.0, 0.0, 3.8);
  vec3 rd = normalize(vec3(uv, -1.7));
  float pix = 1.0 / min(uRes.x, uRes.y);

  float t = 0.0, md = 1e9, mt = 0.0;
  bool hit = false;
  for (int i = 0; i < 90; i++) {
    float d = map(ro + rd * t);
    if (d < md) { md = d; mt = t; }
    if (d < 0.0008) { hit = true; break; }
    t += d * 0.8;
    if (t > 6.0) break;
  }

  /* Misses that passed close still get an edge, so the outline is smooth. */
  float alpha = hit ? 1.0 : 1.0 - smoothstep(0.0, 2.0 * pix * mt, md);
  if (alpha <= 0.0) { gl_FragColor = vec4(0.0); return; }

  vec3 p = ro + rd * (hit ? t : mt);
  vec3 n = normalAt(p);
  float swirl = 0.18 * sin(p.x * 3.1 + uTime * 0.9) + 0.14 * sin(p.y * 2.3 - uTime * 0.7);
  vec3 col = palette(dot(n, vec3(0.35, 0.6, 0.25)) * 0.9 + p.y * 0.35 + uTime * 0.06 + swirl);

  vec3 light = normalize(vec3(-0.5, 0.8, 0.6));
  float dif = 0.62 + 0.38 * max(dot(n, light), 0.0);
  float fres = pow(1.0 - max(dot(n, -rd), 0.0), 2.6);
  float spec = pow(max(dot(reflect(rd, n), light), 0.0), 18.0);
  col = col * dif + fres * 0.32 * vec3(1.0, 0.92, 1.0) + spec * 0.18;

  gl_FragColor = vec4(col * alpha, alpha);
}
`;

/* The heart, the linked rings and the speech bubble: Match's shapes. */
const LOVE_PARTS = `/* A puffed heart, point down: Inigo Quilez's 2D heart, given depth and rounded. */
float dot2(vec2 v) { return dot(v, v); }
float sdHeart2(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdHeart(vec3 p) {
  float d = sdHeart2(p.xy / 1.3 + vec2(0.0, 0.52)) * 1.3;
  vec2 w = vec2(d + 0.1, abs(p.z) - 0.1);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.2;
}

/* Two rings, one turned through the other, so they hold together. */
float sdRing(vec3 p) { return length(vec2(length(p.xy) - 0.45, p.z)) - 0.11; }
float sdRings(vec3 p) {
  vec3 q = p - vec3(0.33, 0.0, 0.0);
  return min(sdRing(p + vec3(0.33, 0.0, 0.0)), sdRing(vec3(q.x, q.z, q.y)));
}

/* A speech bubble with a tail and three dots pressed into its face: voices. */
/* Inigo Quilez's exact distance to a triangle. */
float sdTriangle(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
float sdBubble(vec3 p) {
  float body = sdRoundBox(p - vec3(0.0, 0.14, 0.0), vec3(0.8, 0.52, 0.2), 0.22);
  float tail2 = sdTriangle(p.xy, vec2(-0.58, -0.2), vec2(-0.14, -0.2), vec2(-0.6, -0.66)) - 0.04;
  vec2 w = vec2(tail2, abs(p.z) - 0.1);
  float d = smin(body, min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.06, 0.1);
  for (int i = -1; i <= 1; i++) {
    d = max(d, 0.11 - length(p - vec3(float(i) * 0.32, 0.14, 0.24)));
  }
  return d;
}
`;

/* The gift card, the wrapped box and the tree: Vault's shapes. */
const GIFT_PARTS = `/* A gift card, a wrapped box and a Christmas tree, all built from rounded
   solids so that one can become the next without a crease anywhere. */
/* A ring lying in the xz plane, tube radius t.y. */
float sdTorus(vec3 p, vec2 t) {
  return length(vec2(length(p.xz) - t.x, p.y)) - t.y;
}
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }

/* The card: a slab, a chip proud of its face, and a ribbon round the whole
   thing — the chip says card, the ribbon says gift.
   The ribbon sits well off centre and stands proud of both faces: down the
   middle and flush it reads as the fold of a wallet instead. */
float sdGiftCard(vec3 p) {
  float card = sdRoundBox(p, vec3(0.8, 0.5, 0.08), 0.1);
  float chip = sdRoundBox(p - vec3(-0.46, 0.19, 0.08), vec3(0.13, 0.1, 0.035), 0.035);
  float band = sdRoundBox(p - vec3(0.34, 0.0, 0.0), vec3(0.085, 0.57, 0.145), 0.04);
  return smin(min(card, chip), band, 0.03);
}

/* The bow: two upright loops either side of a knot. The loops are tori turned
   to stand on edge, so they read as a bow from the front and from above. */
float sdBow(vec3 p) {
  vec3 q = rotX(1.5708) * p;
  float loops = min(
    sdTorus(q - vec3(-0.19, 0.0, 0.0), vec2(0.16, 0.045)),
    sdTorus(q - vec3(0.19, 0.0, 0.0), vec2(0.16, 0.045))
  );
  return smin(length(p) - 0.1, loops, 0.06);
}

/* The box: a cube under a ribbon that crosses every face, tied on top. The
   ribbon reaches a little past the cube on each axis, which is the only reason
   it is visible at all — inside, the union swallows it. */
float sdGiftBox(vec3 p) {
  float box = sdRoundBox(p, vec3(0.52, 0.46, 0.52), 0.1);
  float ribbon = min(
    sdRoundBox(p, vec3(0.1, 0.5, 0.56), 0.04),
    sdRoundBox(p, vec3(0.56, 0.5, 0.1), 0.04)
  );
  return smin(min(box, ribbon), sdBow(p - vec3(0.0, 0.62, 0.0)), 0.07);
}

/* A cone standing on its base: exact along the side, cut flat underneath, and
   inflated slightly so the rim is soft rather than sharp. */
float sdCone(vec3 p, float h, float r) {
  vec2 q = vec2(length(p.xz), p.y - h);
  return max(dot(q, normalize(vec2(h, r))), -p.y) - 0.04;
}

/* The star: four long arms and four short ones between them, over a core. A
   plain cross on top of a tree is a cross, which is why the second pair is
   there at all. */
float sdStar(vec3 p) {
  float d = smin(
    sdRoundBox(p, vec3(0.055, 0.2, 0.05), 0.035),
    sdRoundBox(p, vec3(0.2, 0.055, 0.05), 0.035),
    0.07
  );
  vec3 q = rotZ(0.7854) * p;
  d = smin(d, smin(
    sdRoundBox(q, vec3(0.045, 0.13, 0.045), 0.03),
    sdRoundBox(q, vec3(0.13, 0.045, 0.045), 0.03),
    0.06
  ), 0.06);
  return smin(d, length(p) - 0.075, 0.05);
}

/* The tree: three tiers grown into one another rather than stacked, a trunk, a
   couple of baubles and the star. */
float sdTree(vec3 p) {
  float d = sdCone(p - vec3(0.0, -0.74, 0.0), 0.62, 0.56);
  d = smin(d, sdCone(p - vec3(0.0, -0.34, 0.0), 0.6, 0.43), 0.1);
  d = smin(d, sdCone(p - vec3(0.0, 0.02, 0.0), 0.58, 0.3), 0.1);
  d = smin(d, sdRoundBox(p - vec3(0.0, -0.86, 0.0), vec3(0.1, 0.14, 0.1), 0.05), 0.05);
  d = min(d, length(p - vec3(0.3, -0.52, 0.18)) - 0.085);
  d = min(d, length(p - vec3(-0.24, -0.14, 0.16)) - 0.075);
  return min(d, sdStar(p - vec3(0.0, 0.78, 0.0)));
}
`;

/**
 * The sequences a MorphShape can run. `money` (cube, pyramid, naira, dollar)
 * stands beside the developers' hero; `love` (heart, linked rings, a speech
 * bubble) belongs to Match; `gift` (a gift card, a wrapped box, a Christmas
 * tree) belongs to Vault.
 */
export type MorphSet = 'money' | 'love' | 'gift';

/**
 * Each set brings its own shapes, its own five-colour light, and the gradient
 * that stands in for it where WebGL is unavailable — so the fallback is the
 * set's own colours rather than one set's colours under every shape.
 */
const SETS: Record<MorphSet, { shape: string; palette: string; fallback: string }> = {
  money: {
    shape: `/* Cube, pyramid, naira, dollar, cube: a hold on each and a second to become
   the next. The solids are measured in the spinning frame, the signs in the
   swaying one. */
float shape(vec3 spun, vec3 swayed) {
  float c = mod(uTime, 12.0);
  float d = mix(sdBox(spun), sdPyramid(spun + vec3(0.0, 0.43, 0.0)), smoothstep(2.0, 3.0, c));
  d = mix(d, sdNaira(swayed / 0.9) * 0.9, smoothstep(5.0, 6.0, c));
  d = mix(d, sdDollar(swayed / 0.9) * 0.9, smoothstep(8.0, 9.0, c));
  return mix(d, sdBox(spun), smoothstep(11.0, 12.0, c));
}
`,
    /* Blue, violet, pink, ember, amber. */
    palette: `  vec3 c0 = vec3(0.34, 0.42, 0.97);
  vec3 c1 = vec3(0.64, 0.40, 0.94);
  vec3 c2 = vec3(0.94, 0.32, 0.56);
  vec3 c3 = vec3(0.99, 0.45, 0.28);
  vec3 c4 = vec3(0.99, 0.70, 0.36);`,
    fallback: '#5769f7,#a366f0,#f0528f,#fc7347,#fcb35c,#5769f7',
  },
  love: {
    shape: `${LOVE_PARTS}
/* Heart, rings, bubble, heart: a hold on each and a second to become the next.
   The rings spin; the heart and the bubble only sway, face on. */
float shape(vec3 spun, vec3 swayed) {
  float c = mod(uTime, 12.0);
  float d = mix(sdHeart(swayed), sdRings(spun), smoothstep(3.0, 4.0, c));
  d = mix(d, sdBubble(swayed), smoothstep(7.0, 8.0, c));
  return mix(d, sdHeart(swayed), smoothstep(11.0, 12.0, c));
}
`,
    /* Rose, coral, peach, orchid, violet. */
    palette: `  vec3 c0 = vec3(0.98, 0.36, 0.55);
  vec3 c1 = vec3(0.99, 0.48, 0.42);
  vec3 c2 = vec3(0.99, 0.66, 0.52);
  vec3 c3 = vec3(0.88, 0.40, 0.78);
  vec3 c4 = vec3(0.62, 0.42, 0.96);`,
    fallback: '#fa5c8c,#fc7a6b,#fca885,#e166c7,#9e6bf5,#fa5c8c',
  },
  gift: {
    shape: `${GIFT_PARTS}
/* Card, box, tree, card: a hold on each and a second to become the next.
   The box is the only solid that turns right round. The card would vanish edge
   on and the tree would end up on its side, so both of those only sway.
   Everything is measured at 0.88, which keeps the tree inside the frame. */
float shape(vec3 spun, vec3 swayed) {
  float c = mod(uTime, 12.0);
  float card = sdGiftCard(swayed / 0.88);
  float d = mix(card, sdGiftBox(spun / 0.88), smoothstep(3.0, 4.0, c));
  d = mix(d, sdTree(swayed / 0.88), smoothstep(7.0, 8.0, c));
  return mix(d, card, smoothstep(11.0, 12.0, c)) * 0.88;
}
`,
    /* Indigo, violet, rose, gold, pine — Deck's own sweep with the two
       colours Christmas is actually kept in folded into the end of it. */
    palette: `  vec3 c0 = vec3(0.34, 0.41, 0.97);
  vec3 c1 = vec3(0.64, 0.40, 0.94);
  vec3 c2 = vec3(0.94, 0.32, 0.56);
  vec3 c3 = vec3(1.00, 0.77, 0.36);
  vec3 c4 = vec3(0.18, 0.75, 0.50);`,
    fallback: '#5769f7,#a366f0,#f0528f,#ffc45c,#2fbf7f,#5769f7',
  },
};

/**
 * Single shapes, for a MorphShape used as an icon beside a title. Each holds
 * one shape rather than running a sequence: at icon size five rows all
 * becoming the same heart in step would read as one icon repeated, not five.
 * They wear Match's light, since that is where they are used.
 *
 * The check and the plus are new; the rest are the sets' own shapes.
 */
export type MorphIcon = 'plus' | 'clock' | 'check' | 'card' | 'box';

const ICON_PARTS = `${LOVE_PARTS}
${GIFT_PARTS}
/* A stroke drawing given depth, thicker than the money signs' so it survives
   being drawn thirty pixels across. */
float thick(vec3 p, float d, float r) {
  vec2 w = vec2(d - r, abs(p.z) - 0.12);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.06;
}
float sdPlus(vec3 p) {
  return smin(
    sdRoundBox(p, vec3(0.72, 0.22, 0.2), 0.14),
    sdRoundBox(p, vec3(0.22, 0.72, 0.2), 0.14),
    0.08
  );
}
float sdCheck(vec3 p) {
  vec2 q = p.xy + vec2(0.06, 0.08);
  float d = min(sdSegment(q, vec2(-0.6, 0.02), vec2(-0.18, -0.42)),
                sdSegment(q, vec2(-0.18, -0.42), vec2(0.62, 0.44)));
  return thick(p, d, 0.13);
}
/* A ring for the face, two hands and a hub. */
float sdClock(vec3 p) {
  float rim = length(vec2(length(p.xy) - 0.66, p.z)) - 0.12;
  float hands = min(sdSegment(p.xy, vec2(0.0), vec2(0.0, 0.42)),
                    sdSegment(p.xy, vec2(0.0), vec2(0.3, -0.12)));
  return min(rim, thick(p, hands, 0.05));
}
`;

const ICONS: Record<MorphIcon, string> = {
  plus: 'return sdPlus(swayed);',
  clock: 'return sdClock(swayed);',
  check: 'return sdCheck(swayed);',
  card: 'return sdGiftCard(swayed / 0.88) * 0.88;',
  box: 'return sdGiftBox(spun / 0.8) * 0.8;',
};

const iconFragment = (icon: MorphIcon) =>
  TEMPLATE.replace(
    '__SHAPE__',
    `${ICON_PARTS}\nfloat shape(vec3 spun, vec3 swayed) { ${ICONS[icon]} }\n`,
  ).replace('__PALETTE__', SETS.love.palette);

const fragment = (set: MorphSet) =>
  TEMPLATE.replace('__SHAPE__', SETS[set].shape).replace('__PALETTE__', SETS[set].palette);

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

export function MorphShape({
  className,
  set = 'money',
  icon,
}: {
  className?: string;
  set?: MorphSet;
  /** One shape held, in Match's light, instead of the set's sequence. */
  icon?: MorphIcon;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    if (!canvas || !gl) {
      setFailed(true);
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, icon ? iconFragment(icon) : fragment(set));
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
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
    const uTime = gl.getUniformLocation(program, 'uTime');

    /* A hero is capped at 1.5x: past that the shader costs four times as much
       for an edge the eye cannot tell apart at that size. An icon is not —
       stretched from 1.5x to a 2x screen, a shape thirty pixels across goes
       visibly soft, and drawing it in full costs next to nothing. Icons also
       draw at least 2x on a 1x screen, so the browser's downscale smooths the
       outline rather than leaving it stepped. */
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const scale = icon ? Math.min(Math.max(ratio, 2), 3) : Math.min(ratio, 1.5);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const start = performance.now();
    let frame = 0;
    let visible = true;
    const draw = (now: number) => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      /* The still frame lands on the cube, mid-turn. */
      gl.uniform1f(uTime, reduced ? 1.2 : (now - start) / 1000);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced && visible) frame = requestAnimationFrame(draw);
    };

    const sizeObserver = new ResizeObserver(() => {
      resize();
      if (reduced) draw(performance.now());
    });
    sizeObserver.observe(canvas);
    resize();

    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible || reduced) frame = requestAnimationFrame(draw);
    });
    viewObserver.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      /* Free what this run made, but leave the context alive: a canvas hands
         back the same context on the next getContext, and a lost one would
         fail every compile after it (StrictMode remounts at once in dev). */
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [reduced, set, icon]);

  return (
    <div aria-hidden="true" className={cn('relative', className)}>
      {failed ? (
        <div
          className="absolute inset-[18%] rounded-[30%] opacity-90 blur-md"
          style={{
            backgroundImage: `conic-gradient(from 200deg, ${SETS[icon ? 'love' : set].fallback})`,
          }}
        />
      ) : (
        <canvas ref={canvasRef} className="size-full" />
      )}
    </div>
  );
}
