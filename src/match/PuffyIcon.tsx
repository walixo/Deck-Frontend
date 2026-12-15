import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Puffy icons for the wallet's "Spend it on" list: a heart, a clock, a
 * scalloped seal with a check, a gift box and a card, each a flat shape blown
 * up into a soft pillow with its details pressed into the face, lit in its own
 * three colours.
 *
 * Adapted from the "Puffy morph icons" design. There the same shader also
 * morphs one shape into the next for a hero; a list row only ever needs the
 * still, so that is all this draws — once per icon, into an ordinary 2D
 * canvas, from one WebGL context shared by every icon on the page. Five rows
 * holding five live contexts would be five times the GPU memory for pictures
 * that never move.
 *
 * The shader is the design's, with its morph uniforms pinned: `A` and `B` are
 * both the icon, `T` and the time are zero, and `G` (the list-row pose) is one.
 */

export type PuffyKind = 'heart' | 'clock' | 'seal' | 'gift' | 'card';

/** The shader's index for each shape, and the colour to fall back on without WebGL. */
const KINDS: Record<PuffyKind, { index: number; fallback: string }> = {
  heart: { index: 0, fallback: '#fa6b70' },
  clock: { index: 1, fallback: '#ff9933' },
  seal: { index: 2, fallback: '#428fff' },
  gift: { index: 3, fallback: '#3dcc8c' },
  card: { index: 4, fallback: '#a36eff' },
};

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const FRAGMENT = `precision highp float;
uniform vec2 R;uniform float A,B,T,TM,G;uniform vec2 M;
float d2(vec2 v){return dot(v,v);}
float heart(vec2 p){p=p*1.15+vec2(0.,.55);p.x=abs(p.x);if(p.y+p.x>1.)return (sqrt(d2(p-vec2(.25,.75)))-.3536)/1.15;return sqrt(min(d2(p-vec2(0.,1.)),d2(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y)/1.15;}
float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 shp(float i,vec2 p){
 if(i<.5)return vec2(heart(p)-.02,1.);
 if(i<1.5)return vec2(length(p)-.47,min(min(sg(p,vec2(0.),vec2(0.,.25)),sg(p,vec2(0.),vec2(.18,-.08)))-.04,length(p-vec2(0.,.37))-.035));
 if(i<2.5){float a=atan(p.y,p.x);return vec2((length(p)-.43-.035*cos(8.*a))*.85,min(sg(p,vec2(-.17,.0),vec2(-.05,-.12)),sg(p,vec2(-.05,-.12),vec2(.18,.13)))-.042);}
 if(i<3.5){float b=rb(p-vec2(0.,-.08),vec2(.41,.34),.1);float w=min(length(p-vec2(-.13,.36)),length(p-vec2(.13,.36)))-.11;return vec2(smin(b,w,.05),min(abs(p.x)-.032,abs(p.y-.1)-.03));}
 float c=.22,s=sin(c),k=cos(c);vec2 q=mat2(k,-s,s,k)*p;return vec2(rb(q,vec2(.5,.33),.1),min(abs(q.y-.12)-.045,rb(q-vec2(-.27,-.1),vec2(.08,.06),.02)));}
vec2 SH(vec2 p){return mix(shp(A,p),shp(B,p),T);}
float map(vec3 q){vec2 s=SH(q.xy);float u=clamp(-s.x/.3,0.,1.);float th=.21*sqrt(u);
 float tf=th-.05*(1.-smoothstep(-.01,.035,s.y))*u;return max(s.x,q.z>0.?q.z-tf:-q.z-th);}
vec3 pal(float i,int k){
 if(i<.5)return k==0?vec3(1.,.76,.58):k==1?vec3(.98,.42,.44):vec3(.56,.36,.98);
 if(i<1.5)return k==0?vec3(1.,.93,.6):k==1?vec3(1.,.6,.2):vec3(.92,.3,.55);
 if(i<2.5)return k==0?vec3(.74,.95,1.):k==1?vec3(.26,.56,1.):vec3(.48,.3,.96);
 if(i<3.5)return k==0?vec3(.86,1.,.74):k==1?vec3(.24,.8,.55):vec3(.14,.5,.86);
 return k==0?vec3(1.,.84,.96):k==1?vec3(.64,.43,1.):vec3(.96,.34,.68);}
vec3 P(int k){return mix(pal(A,k),pal(B,k),T);}
mat3 rot(float y,float x){float a=cos(y),b=sin(y),c=cos(x),d=sin(x);return mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,d,0.,-d,c);}
void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y*1.32;
 float sq=1.-.07*sin(3.14159*T);uv/=sq;
 mat3 m=rot(.28*sin(TM*.7)+M.x*.6+G*.32,.12*cos(TM*.55)-M.y*.4+G*.1);
 vec3 ro=m*vec3(0.,0.,2.6),rd=m*normalize(vec3(uv,-2.4));
 float t=1.9;bool hit=false;for(int i=0;i<90;i++){float d=map(ro+rd*t);if(d<.0008){hit=true;break;}t+=d*.6;if(t>3.4)break;}
 vec3 c1=P(0),c2=P(1),c3=P(2);
 if(!hit){float g=exp(-max(SH(uv).x,0.)*7.)*.28*(1.-G);gl_FragColor=vec4(c2*g,g);return;}
 vec3 p=ro+rd*t;vec2 e=vec2(.0015,0.);
 vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
 vec3 v=-rd,l=normalize(m*vec3(-.5,.75,.6));
 float dif=max(dot(n,l),0.),fr=pow(1.-max(dot(n,v),0.),2.4);
 vec3 lp=p*m;vec3 ln=n*m;
 float g=clamp(.5+.95*lp.y-.35*lp.x+.35*ln.y,0.,1.);
 vec3 base=mix(c3,c2,smoothstep(.0,.62,g));base=mix(base,c1,smoothstep(.6,1.05,g));
 vec3 col=base*(.5+.6*dif);
 vec3 ir=.5+.5*cos(6.2831*(fr*.7+ln.x*.3+vec3(0.,.33,.67)));
 col=mix(col,ir*mix(c1,c3,.6)*1.35,fr*.55);
 vec3 h=normalize(l+v);float nh=max(dot(n,h),0.);
 col+=pow(nh,70.)*.85+pow(nh,9.)*.12;col+=c2*.1;
 col=col/(1.+col*.12);gl_FragColor=vec4(col,1.);}`;

type Paint = (index: number, size: number) => HTMLCanvasElement;

/** The one shared renderer: made on first use, `null` for good where WebGL is unavailable. */
let painter: Paint | null | undefined;

function getPainter(): Paint | null {
  if (painter !== undefined) return painter;
  painter = null;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true });
  if (!gl) return null;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    R: at('R'),
    A: at('A'),
    B: at('B'),
    T: at('T'),
    TM: at('TM'),
    G: at('G'),
    M: at('M'),
  };

  painter = (index, size) => {
    canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    gl.uniform2f(u.R, size, size);
    gl.uniform1f(u.A, index);
    gl.uniform1f(u.B, index);
    gl.uniform1f(u.T, 0);
    gl.uniform1f(u.TM, 0);
    gl.uniform1f(u.G, 1);
    gl.uniform2f(u.M, 0, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
  return painter;
}

export function PuffyIcon({ kind, className }: { kind: PuffyKind; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const target = ref.current;
    const paint = getPainter();
    const context = target?.getContext('2d');
    if (!target || !context || !paint) {
      setFailed(true);
      return;
    }
    /* The shader's edges are hard — a ray hits or it doesn't — so it draws at
       twice the pixels the screen will show and the copy down smooths them. */
    const shown = Math.round(target.clientWidth * Math.min(window.devicePixelRatio || 1, 3));
    const drawn = Math.min(shown * 2, 256);
    target.width = target.height = shown;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.clearRect(0, 0, shown, shown);
    context.drawImage(paint(KINDS[kind].index, drawn), 0, 0, shown, shown);
  }, [kind]);

  return (
    <span aria-hidden="true" className={cn('relative block', className)}>
      {failed ? (
        <span
          className="absolute inset-[16%] rounded-[30%] opacity-80"
          style={{ backgroundColor: KINDS[kind].fallback }}
        />
      ) : (
        <canvas ref={ref} className="size-full" />
      )}
    </span>
  );
}
