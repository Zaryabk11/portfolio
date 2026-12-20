import { reduce } from './motion';

/* WebGL: gestural brush strokes. Shader source is copied verbatim from the spike. */
const FS = [
  'precision highp float;',
  'uniform vec2 uRes; uniform float uTime, uProg, uScroll, uSeed, uTheme; uniform vec2 uMouse, uVel;',
  'const vec3 PINE = vec3(.090,.125,.110); const vec3 PAPER = vec3(.835,.847,.812); const vec3 KLEIN = vec3(.141,.200,1.);',
  'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
  'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);',
  '  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }',
  'float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p=p*2.03+17.; a*=.5; } return v; }',
  // One stroke: bent path, pressure taper, bristle streaks, ragged edge, dry-brush tail, animated paint front.
  'vec4 brush(vec2 p, vec2 a, vec2 b, float bend, float w, float seed, float prog){',
  '  vec2 ab=b-a; float L=length(ab); vec2 d=ab/L; vec2 n=vec2(-d.y,d.x);',
  '  vec2 ap=p-a; float t=dot(ap,d)/L; float tc=clamp(t,0.,1.);',
  '  float s=dot(ap,n) - bend*sin(tc*3.14159);',
  '  float press=(.5+.5*sin(tc*3.14159)) * (.8+.4*noise(vec2(tc*3.+seed, seed*1.7)));',
  '  float x=s/(w*press+1e-4); float along=t*L;',
  '  float b1=noise(vec2(along*5., x*9.+seed*13.));',
  '  float b2=noise(vec2(along*26., x*40.+seed*5.));',
  '  float edge=1.-smoothstep(.7, 1., abs(x)+(b2-.5)*.45+(b1-.5)*.2);',
  '  float caps=smoothstep(-.01,.05,t)*(1.-smoothstep(.96,1.03,t));',
  '  float dry=smoothstep(.4,1.,t)*.8 + smoothstep(.75,1.,abs(x))*.3;',
  '  float fill=smoothstep(dry-.07, dry+.07, b2*.55+b1*.45);',
  '  float front=1.-smoothstep(prog-.05, prog, t+(b1-.5)*.06);',
  '  return vec4(vec3(.8+.3*b1+.14*(b2-.5)), edge*caps*fill*front);',
  '}',
  'void main(){',
  '  vec2 uv=gl_FragCoord.xy/uRes; float asp=uRes.x/uRes.y; vec2 p=vec2(uv.x*asp, uv.y);',
  '  float th=uTheme;',
  '  if (uSeed > 0.) {', // a different composition per cover
  '    vec2 c=vec2(.5*asp,.5); float a=uSeed*1.7; mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));',
  '    p = R*(p-c)*(1.05+.15*sin(uSeed*3.)) + c + vec2(sin(uSeed)*.15, cos(uSeed*1.3)*.1);',
  '  }',
  '  p.y += uScroll*.12;',
  '  vec2 dm=p-uMouse; p -= uVel*exp(-dot(dm,dm)/.02);', // the cursor smears wet paint
  '  p += .012*(vec2(noise(p*1.6+uTime*.05), noise(p*1.6+9.-uTime*.04))-.5)*2.;', // slow breathing
  '  float g=fbm(p*2.2+3.);',
  '  vec3 col = mix(mix(PINE*.78, PINE*1.3, g), mix(PAPER*.93, PAPER*1.03, g), th);',
  '  col *= .95+.07*noise(gl_FragCoord.xy*.33);', // canvas tooth
  '  vec4 r;',
  '  #define S(ax,ay,bx,by,bend,w,seed,delay,C) r=brush(p, vec2(ax*asp,ay), vec2(bx*asp,by), bend, w, seed, clamp((uProg-delay)*1.9,0.,1.06)); col=mix(col, (C)*r.rgb, r.a);',
  '  S(.04,.98, 1.02,.46,  .08, .17, 1., .00, mix(PINE*1.55, vec3(.72,.75,.70), th))',
  '  S(.56,1.06, 1.06,.58, -.05, .12, 2., .08, mix(PINE*.55, PINE, th))',
  '  S(.30,.64, .70,1.03,  .03, .07, 7., .30, mix(vec3(.29,.34,.31), vec3(.52,.56,.52), th))',
  '  S(.58,.20, .99,.90,   .10, .075,3., .20, KLEIN)',
  '  S(.62,.93, .90,.50,  -.03, .03, 4., .45, mix(PAPER*.92, PINE*1.4, th))',
  '  S(.24,.83, 1.03,.71,  .04, .012,5., .55, mix(PAPER*.75, PINE*1.8, th))',
  '  S(.83,.36, .97,.21,   .02, .02, 6., .70, KLEIN)',
  '  col += (hash(gl_FragCoord.xy + fract(uTime*7.)*100.)-.5)*.045;', // film grain
  '  col *= 1.-.28*pow(length(uv-.5)*1.25, 2.);',
  '  gl_FragColor=vec4(col,1.);',
  '}',
].join('\n');

const VS = 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }';

export interface DrawOpts {
  prog: number; time?: number; scroll?: number; seed?: number; theme?: number;
  mx?: number | null; my?: number | null; vx?: number; vy?: number;
}
type Draw = (o: DrawOpts) => void;

function makePainter(cv: HTMLCanvasElement, keep?: boolean): Draw | null {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: !!keep });
  if (!gl) return null;
  function sh(type: number, src: string): WebGLShader {
    const s = gl!.createShader(type)!;
    gl!.shaderSource(s, src); gl!.compileShader(s);
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(s) ?? 'shader compile failed');
    return s;
  }
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u: Record<string, WebGLUniformLocation | null> = {};
  ['uRes', 'uTime', 'uProg', 'uScroll', 'uSeed', 'uTheme', 'uMouse', 'uVel'].forEach((k) => { u[k] = gl.getUniformLocation(pr, k); });
  return function draw(o) {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(u.uRes, cv.width, cv.height);
    gl.uniform1f(u.uTime, o.time || 0); gl.uniform1f(u.uProg, o.prog); gl.uniform1f(u.uScroll, o.scroll || 0);
    gl.uniform1f(u.uSeed, o.seed || 0); gl.uniform1f(u.uTheme, o.theme || 0);
    gl.uniform2f(u.uMouse, o.mx == null ? -9 : o.mx, o.my == null ? -9 : o.my);
    gl.uniform2f(u.uVel, o.vx || 0, o.vy || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

export const canvas = document.querySelector<HTMLCanvasElement>('.gl')!;
export const paint = { prog: 0 };

const mouse = { x: -9, y: -9, tx: -9, ty: -9, vx: 0, vy: 0 };

function resize(): void {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}

/** Starts the hero paint field. Returns false (and shows the plain pine page) when WebGL is unavailable. */
export function initGL(): boolean {
  let draw: Draw | null = null;
  try { draw = makePainter(canvas); } catch (e) { console.warn(e); }
  if (!draw) {
    canvas.style.display = 'none';
    paint.prog = 1.4; // nothing to animate; later choreography leaves the finished state
    return false;
  }
  const paintField = draw;
  let glActive = true;

  resize(); addEventListener('resize', resize);
  if (!reduce && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerHeight; mouse.ty = 1 - e.clientY / innerHeight; });
  }
  const t0 = performance.now();
  (function frame(now: number): void {
    requestAnimationFrame(frame);
    if (!glActive) return;
    const px = mouse.x, py = mouse.y;
    mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12;
    if (px > -5) { mouse.vx = mouse.vx * 0.9 + (mouse.x - px) * 0.9; mouse.vy = mouse.vy * 0.9 + (mouse.y - py) * 0.9; }
    paintField({ time: reduce ? 0 : (now - t0) / 1000, prog: paint.prog, scroll: reduce ? 0 : Math.min(scrollY / innerHeight, 1.2),
      mx: mouse.x, my: mouse.y, vx: mouse.vx, vy: mouse.vy });
  })(t0);
  if ('IntersectionObserver' in window) {
    const seen = new Set<Element>();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      glActive = seen.size > 0;
    });
    io.observe(document.querySelector('.hero')!); io.observe(document.querySelector('.footer')!);
  }
  return true;
}

/** Card covers: paintings from the same shader, one composition per project (stand-ins for real screenshots). */
export function paintCovers(): void {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 860;
  let paintCover: Draw | null = null;
  try { paintCover = makePainter(cv, true); } catch { /* flat --pine-2 cover stays */ }
  if (!paintCover) return;
  document.querySelectorAll<HTMLElement>('.card').forEach((card) => {
    paintCover!({ prog: 1.4, seed: +card.dataset.seed!, theme: +card.dataset.theme!, time: +card.dataset.seed! * 10 });
    const url = cv.toDataURL('image/jpeg', 0.88);
    card.querySelectorAll('img').forEach((img) => { img.src = url; });
  });
}
