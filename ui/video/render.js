// WebGL2 compositor. Preview and export both draw through renderFrame(), so they match.
// Texture row 0 is the top row everywhere; only the last pass to the canvas flips.
import { layersAt, val, fadeAt, BLENDS, clamp } from './model.js';

const VS = `#version 300 es
in vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float; precision highp sampler3D; out vec4 o;
uniform sampler2D uBack,uSrc; uniform sampler3D uLut;
uniform vec2 uRes,uC,uHalf,uFlip; uniform float uQ,uRot,uAlpha,uGain,uRad,uBlur,uSharp,uVig,uGrain,uSeed,uTp,uT; uniform int uTm; uniform vec4 uFlash,uFx,uFy;
uniform vec4 uCrop; uniform vec4 uA,uB; uniform float uFade,uLutN,uLutAmt; uniform int uBlend; uniform vec4 uKey; uniform vec2 uKeyP;
const vec3 LW=vec3(.2126,.7152,.0722);
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 gam(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float rv(vec2 p){ vec2 q=p-.5; float a=uRes.x/uRes.y; // when, from 0 to 1, each point shows the next clip
  if(uTm==1)return p.x; if(uTm==2)return 1.-p.x; if(uTm==3)return p.y; if(uTm==4)return 1.-p.y; if(uTm==5)return (p.x+p.y)*.5; if(uTm==6)return fract(atan(q.x*a,-q.y)/6.28318+1.);
  if(uTm==7)return length(q*vec2(a,1.))/length(vec2(a,1.)*.5); if(uTm==8)return max(abs(q.x),abs(q.y))*2.; if(uTm==9)return abs(q.x)*2.; if(uTm==10)return fract(p.x*9.);
  if(uTm==11){vec2 c=floor(p*vec2(12.,7.));return .5*mod(c.x+c.y,2.)+.5*fract(p.x*12.);} if(uTm==12)return hash(floor(p*vec2(28.,16.))+3.); return clamp((ns(p*vec2(a,1.)*4.)*.6+ns(p*vec2(a,1.)*11.)*.4-.12)*1.3,0.,1.); }
vec4 tap(vec2 uv){
  if(uBlur<=0.) return texture(uSrc,uv);
  vec2 ts=vec2(textureSize(uSrc,0)); float r=uBlur*ts.y*.08; float lod=max(0.,log2(r*.35)); vec4 s=textureLod(uSrc,uv,lod); float w=1.;
  for(int i=1;i<24;i++){float f=float(i);float d=sqrt(f/24.);float a=f*2.39996;float k=exp(-2.*d*d);s+=textureLod(uSrc,clamp(uv+vec2(cos(a),sin(a))*d*r/ts,.5/ts,1.-.5/ts),lod)*k;w+=k;}
  return s/w; }
vec3 grade(vec3 c){
  c=lin(c)*exp2(uA.x); c*=vec3(1.+.35*uB.x+.1*uB.y,1.-.22*uB.y,1.-.35*uB.x+.1*uB.y); c=gam(c);
  float y=dot(c,LW); float sh=pow(1.-clamp(y,0.,1.),2.),hi=pow(clamp(y,0.,1.),2.);
  c*=1.+uA.w*.9*sh*smoothstep(0.,.08,y+.02); c+=uA.z*.35*hi*(uA.z<0.?c:max(1.-c,0.));
  if(uA.y!=0.){ c=uA.y>0.?mix(c,clamp(c,0.,1.)*clamp(c,0.,1.)*(3.-2.*clamp(c,0.,1.)),uA.y*.9):mix(c,vec3(.5)+(c-.5)*.35,-uA.y); }
  y=dot(c,LW); float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  c=mix(vec3(y),c,1.+uB.z+uB.w*(uB.w>0.?1.-clamp(s*1.4,0.,1.):1.)*.9); c=c*(1.-uFade*.22)+uFade*.16; c=clamp(c,0.,1.);
  if(uLutAmt>0.) c=mix(c,texture(uLut,c*(uLutN-1.)/uLutN+.5/uLutN).rgb,uLutAmt);
  return c; }
vec3 blend(vec3 b,vec3 s){
  if(uBlend==1)return b*s; if(uBlend==2)return 1.-(1.-b)*(1.-s); if(uBlend==3)return mix(2.*b*s,1.-2.*(1.-b)*(1.-s),step(.5,b));
  if(uBlend==4)return min(b+s,1.); if(uBlend==5)return min(b,s); if(uBlend==6)return max(b,s); if(uBlend==7)return abs(b-s); return s; }
void main(){
  vec4 bk=texelFetch(uBack,ivec2(gl_FragCoord.xy),0); vec2 P=gl_FragCoord.xy/uQ;
  vec2 d=P-uC; float cs=cos(uRot),sn=sin(uRot); d=vec2(cs*d.x+sn*d.y,-sn*d.x+cs*d.y);
  vec2 uv=d/(2.*uHalf)+.5;
  vec2 lo=(vec2(uCrop.x,uCrop.z)-.5)*2.*uHalf, hi=(.5-vec2(uCrop.y,uCrop.w))*2.*uHalf, bc=(lo+hi)*.5, bh=max((hi-lo)*.5,0.);
  float r=uRad*min(bh.x,bh.y); vec2 e=abs(d-bc)-bh+r; float sd=length(max(e,0.))+min(max(e.x,e.y),0.)-r;
  float cov=clamp(.5-sd*uQ,0.,1.); if(uTm>0){float s=uTm==13?.22:uTm==5?.08:.015,e=uTp*(1.+s);cov*=1.-smoothstep(e-s,e,rv(P/uRes));}
  if(cov<=0.){o=bk;return;}
  uv=clamp(uv,0.,1.); vec2 su=mix(uv,1.-uv,uFlip); if(uFx.w>0.) su=clamp(su+vec2(sin(su.y*22.+uT*5.),cos(su.x*18.+uT*4.))*uFx.w*.025,0.,1.);
  if(uFx.x>0.){vec2 ts=vec2(textureSize(uSrc,0));vec2 g=vec2(max(1.,uFx.x*uFx.x*ts.y*.16));su=clamp((floor(su*ts/g)+.5)*g/ts,0.,1.);}
  vec4 t=tap(su); vec3 c=t.rgb; float al=t.a;
  if(uFx.y>0.){vec2 o=vec2(uFx.y*.02,0.);c.r=tap(clamp(su+o,0.,1.)).r;c.b=tap(clamp(su-o,0.,1.)).b;}
  if(uFx.z>0.){vec2 ts=vec2(textureSize(uSrc,0));float l=log2(ts.y*.02);vec3 g=vec3(0.);float w=0.;for(int i=0;i<16;i++){float f=float(i)+.5,d=sqrt(f/16.),a=f*2.39996;float k=exp(-2.*d*d);g+=textureLod(uSrc,clamp(su+vec2(cos(a),sin(a))*d*ts.y*.07/ts,0.,1.),l).rgb*k;w+=k;}g/=w;g*=smoothstep(.35,.9,dot(g,LW));c=1.-(1.-c)*(1.-g*uFx.z*.9);}
  if(uSharp>0.){vec2 px=1.2/vec2(textureSize(uSrc,0));vec3 m=(texture(uSrc,su+vec2(px.x,0.)).rgb+texture(uSrc,su-vec2(px.x,0.)).rgb+texture(uSrc,su+vec2(0.,px.y)).rgb+texture(uSrc,su-vec2(0.,px.y)).rgb)*.25;c=clamp(c+(c-m)*uSharp*2.5,0.,1.);}
  if(uKey.a>0.){ vec3 k=uKey.rgb; vec2 cc=vec2(-.1146*c.r-.3854*c.g+.5*c.b,.5*c.r-.4542*c.g-.0458*c.b),kc=vec2(-.1146*k.r-.3854*k.g+.5*k.b,.5*k.r-.4542*k.g-.0458*k.b);
    float ds=distance(cc,kc); float m=smoothstep(uKeyP.x,uKeyP.x+uKeyP.y+.001,ds); al*=m;
    vec2 kd=normalize(kc+1e-5); float sp=max(dot(cc,kd),0.)*(uKey.a-1.); vec2 c2=cc-kd*sp; float y=dot(c,LW); c=clamp(vec3(y+1.5748*c2.y,y-.1873*c2.x-.4681*c2.y,y+1.8556*c2.x),0.,1.); }
  c=grade(c);
  if(uVig!=0.){vec2 v=(uv-.5)*1.414;float f=smoothstep(.25,1.1,dot(v,v)+.15);c=uVig<0.?c*(1.+uVig*f):mix(c,vec3(1.),uVig*f);}
  if(uGrain>0.){float g=hash(floor(P*.75)+uSeed*vec2(13.7,71.3))-.5;float y=dot(c,LW);c+=g*uGrain*.35*(1.-abs(y-.45));}
  if(uFy.y>0.){float n=mix(24.,3.,sqrt(uFy.y));c=floor(c*n+.5)/n;} c=mix(c,1.-c,uFy.z); if(uFy.x>0.)c*=1.-uFy.x*.55*step(.5,fract(P.y/uRes.y*180.));
  c=clamp(c*uGain,0.,1.); c=mix(c,uFlash.rgb,uFlash.a);
  o=vec4(mix(bk.rgb,blend(bk.rgb,c),al*cov*uAlpha),1.); }`;
const FS_OUT = `#version 300 es
precision highp float; uniform sampler2D uBack; uniform float uH; out vec4 o; void main(){o=vec4(texelFetch(uBack,ivec2(gl_FragCoord.x,uH-gl_FragCoord.y),0).rgb,1.);}`;

const TM = { wipe: 1, wipel: 2, wiped: 3, wipeu: 4, diag: 5, clock: 6, iris: 7, irisbox: 8, barn: 9, blinds: 10, checker: 11, blocks: 12, ink: 13 }, DIR = { push: [1, 0], pushr: [-1, 0], pushu: [0, 1], pushd: [0, -1], slide: [1, 0], slider: [-1, 0], slideu: [0, 1], slided: [0, -1], whip: [1, 0] };
export const FONTS = ['Inter', 'Playfair Display', 'Archivo', 'Caveat', 'Courier Prime', 'Helvetica Neue', 'Georgia', 'Impact'];
const textCache = new Map();
export function textSource(p, c, lt, k = 1) { // the whole block drawn at k px per project px; {canvas, w, h} with w,h in project px
  const x = c.text; let s = x.s; if (x.anim === 'type' && x.animDur > 0 && lt < x.animDur) s = s.slice(0, Math.floor(s.length * clamp(lt / x.animDur, 0, 1)));
  k = clamp(Math.ceil(k * 4) / 4, .25, 4); const key = JSON.stringify([x, s, p.h, p.w, k]); let e = textCache.get(key);
  if (e) { textCache.delete(key); textCache.set(key, e); return e; }
  const px = Math.max(4, x.size / 100 * Math.min(p.w, p.h) * 1.2), cv = document.createElement('canvas'), g = cv.getContext('2d');
  const font = `${x.italic ? 'italic ' : ''}${x.weight} ${px}px "${x.font.replace(/["\\]/g, '')}", Inter, sans-serif`, ls = (x.track / 100 * px) + 'px'; g.font = font; g.letterSpacing = ls;
  const wrap = p.w * .92, L = [], map = [];
  let pos = 0; for (const para of x.s.split('\n')) { let cur = ''; for (const w of para.split(/(?<= )/)) { if (cur && g.measureText(cur + w.trimEnd()).width > wrap) { L.push(cur); cur = w; } else cur += w; } L.push(cur); } // wrapped on the full text so typing on does not reflow
  for (const l of L) { map.push(pos); pos += l.length; while (pos < x.s.length && x.s[pos] === '\n' && map.length <= L.length) { pos++; break; } }
  const lh = px * x.line, ws = L.map(l => g.measureText(l.trimEnd()).width), tw = Math.max(1, ...ws), pad = px * .35 + x.outline / 100 * px, w = tw + pad * 2, h = lh * L.length + pad * 2 * .7;
  k = Math.min(k, 4096 / w, 4096 / h); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); g.scale(k, k); g.font = font; g.letterSpacing = ls; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (x.box && s) { g.fillStyle = x.boxColor; g.beginPath(); g.roundRect(0, 0, w, h, px * .18); g.fill(); }
  L.forEach((l, i) => {
    const shown = s.slice(map[i], map[i] + l.length).trimEnd(); if (!shown) return; const X = pad + (x.align === 'center' ? (tw - ws[i]) / 2 : x.align === 'right' ? tw - ws[i] : 0), Y = pad * .7 + lh * (i + .5);
    g.save(); if (x.shadow > 0 && !x.box) { g.shadowColor = `rgba(0,0,0,${x.shadow / 100})`; g.shadowBlur = px * .16 * k; g.shadowOffsetY = px * .03 * k; }
    if (x.outline > 0) { g.strokeStyle = x.outlineColor; g.lineWidth = x.outline / 100 * px * 2; g.strokeText(shown, X, Y); g.shadowColor = 'transparent'; }
    g.fillStyle = x.color; g.fillText(shown, X, Y); g.restore(); });
  e = { canvas: cv, w, h, ver: key }; textCache.set(key, e); if (textCache.size > 80) textCache.delete(textCache.keys().next().value); return e;
}
export const clearTextCache = () => textCache.clear();

export function layerBox(p, c, lt, sw, sh) { // where a layer lands, in project px, before any transition offset
  if (c.type === 'adjust') return { cx: p.w / 2, cy: p.h / 2, w: p.w, h: p.h, rot: 0 };
  const s = val(c, 'scale', lt) / 100; let w = sw, h = sh;
  if (c.type !== 'text') { const f = c.fit === 'fill' ? Math.max(p.w / sw, p.h / sh) : Math.min(p.w / sw, p.h / sh); w *= f; h *= f; }
  return { cx: p.w * (.5 + val(c, 'x', lt) / 100), cy: p.h * (.5 + val(c, 'y', lt) / 100), w: w * s, h: h * s, rot: val(c, 'rot', lt) * Math.PI / 180 };
}

export class Compositor {
  constructor(canvas) {
    this.cv = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 is not available');
    const mk = fs => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); } gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); const u = {}, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(pr, i).name; u[nm] = gl.getUniformLocation(pr, nm); } return { pr, u }; };
    this.main = mk(FS); this.out = mk(FS_OUT); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); this.tex = new Map(); this.luts = new Map(); this.fb = []; this.dummy = this.lutTex({ n: 2, data: new Uint8Array(24) }); this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  }
  size(w, h) {
    if (this.cv.width === w && this.cv.height === h && this.fb.length) return; const gl = this.gl; this.cv.width = w; this.cv.height = h; this.fb.forEach(f => { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); });
    this.fb = [0, 1].map(() => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h); this.par(false); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; });
  }
  par(mip) { const gl = this.gl, T = gl.TEXTURE_2D; gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  lutTex(l) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, l.n, l.n, l.n, 0, gl.RGB, gl.UNSIGNED_BYTE, l.data); for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_3D, gl['TEXTURE_' + k], gl.LINEAR); for (const k of ['S', 'T', 'R']) gl.texParameteri(gl.TEXTURE_3D, gl['TEXTURE_WRAP_' + k], gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0); return { t, n: l.n }; }
  source(key, f, mip) { // upload only when the frame changed
    const gl = this.gl; let e = this.tex.get(key); if (!e) { e = { t: gl.createTexture(), ver: null }; this.tex.set(key, e); } e.used = this.n; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.t);
    if (f.src && (e.ver !== f.ver || f.live)) { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.src); e.ver = f.ver; e.ok = true; e.mip = false; e.w = f.w; e.h = f.h; } catch (x) { if (!e.ok) return null; } }
    if (!e.ok) return null; if (mip && !e.mip) { gl.generateMipmap(gl.TEXTURE_2D); e.mip = true; } this.par(mip && e.mip); return e;
  }
  // frameOf(c, lt) -> {src, w, h, ver, live} or null; lutOf(id) -> {n, data} or null
  renderFrame(p, t, frameOf, lutOf, qual = 1, ow, oh) {
    const gl = this.gl, W = ow || Math.max(2, Math.round(p.w * qual)), H = oh || Math.max(2, Math.round(p.h * qual)); this.size(W, H); this.n = (this.n || 0) + 1; gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    let cur = 0; const bg = [1, 3, 5].map(i => parseInt(p.bg.slice(i, i + 2), 16) / 255); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb[0].f); gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const { pr, u } = this.main, layers = layersAt(p, t); gl.useProgram(pr); gl.uniform1i(u.uBack, 0); gl.uniform1i(u.uSrc, 1); gl.uniform1i(u.uLut, 2); gl.uniform2f(u.uRes, p.w, p.h); gl.uniform1f(u.uQ, W / p.w); gl.uniform1f(u.uSeed, Math.floor(t * 24) % 97);
    for (const L of layers) {
      const { c, lt } = L, v = k => val(c, k, lt); let f = null, sw = p.w, sh = p.h; const blur = v('blur');
      if (c.type === 'text') { f = textSource(p, c, lt, W / p.w * Math.max(...(c.kf.scale || []).map(k => k.v), v('scale')) / 100); sw = f.w; sh = f.h; f = { src: f.canvas, w: sw, h: sh, ver: f.ver }; }
      else if (c.type !== 'adjust') { f = frameOf(c, lt) || {}; const old = this.tex.get(c.id); sw = f.w || (old && old.w); sh = f.h || (old && old.h); if (!sw) continue; }
      const b = layerBox(p, c, lt, sw, sh); let al = v('opacity') / 100 * (L.k === 'out' ? 1 : fadeAt(c, clamp(lt, 0, c.dur - 1e-6))), gain = 1, tm = 0, tp = 1, fl = [1, 1, 1, 0], xb = 0, split = v('rgb');
      const sh0 = v('shake'); if (sh0 > 0) { const a = sh0 / 100 * p.h * .03, n = k => Math.sin(t * 31 + k * 9) * .6 + Math.sin(t * 47 + k * 5) * .4; b.cx += n(1) * a; b.cy += n(2) * a; b.rot += n(3) * sh0 / 100 * .015; }
      if (c.type === 'text') { const x = c.text, a = x.animDur > 0 ? clamp(lt / x.animDur, 0, 1) : 1, e = 1 - (1 - a) ** 3; if (x.anim === 'fade') al *= a; if (x.anim === 'up') { al *= a; b.cy += (1 - e) * p.h * .06; } if (x.anim === 'left') { al *= a; b.cx -= (1 - e) * p.w * .1; } if (x.anim === 'pop') { const z = a < 1 ? e * (1 + .25 * Math.sin(a * Math.PI)) : 1; b.w *= Math.max(z, .001); b.h *= Math.max(z, .001); al *= Math.min(1, a * 4); } }
      if (L.tr) { const x = L.u, In = L.k === 'in', T = L.tr, late = In ? x < .5 && !L.solo : x >= .5, h = In ? (L.solo ? 1 - x : 2 - x * 2) : x * 2, e = x * x * (3 - 2 * x);
        if (TM[T]) { if (In) { tm = TM[T]; tp = x; } }
        else if (T === 'dissolve') { if (In) al *= x; }
        else if (T === 'dip' || T === 'flash' || T === 'burn') { if (late) continue; fl = T === 'dip' ? [0, 0, 0, h] : T === 'flash' ? [1, 1, 1, h] : [1, .62 + .3 * h, .25 + .5 * h * h, Math.pow(h, 1.6)]; }
        else if (DIR[T]) { const [dx, dy] = DIR[T], cover = T.startsWith('slide'), s = T === 'whip' ? (x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2) : e; if (T === 'whip') xb = Math.sin(x * Math.PI) * 45; if (In || !cover) { b.cx += dx * (In ? 1 - s : -s) * p.w; b.cy += dy * (In ? 1 - s : -s) * p.h; } }
        else if (T === 'zoom' || T === 'zoomo') { const z = T === 'zoom' ? (In ? .7 + .3 * e : 1 + .8 * e) : (In ? 1.8 - .8 * e : 1 - .3 * e); b.w *= z; b.h *= z; if (In) al *= clamp((x - .25) / .5, 0, 1); }
        else if (T === 'spin') { const z = In ? .4 + .6 * e : 1 - .6 * e; b.w *= z; b.h *= z; b.rot += (In ? e - 1 : e) * Math.PI; if (In) al *= clamp((x - .3) / .4, 0, 1); else al *= 1 - clamp((x - .6) / .3, 0, 1); }
        else if (T === 'glitch') { if (late) continue; const a = Math.sin(x * Math.PI), j = Math.sin(Math.floor(t * 18) * 12.9) * 43758.5, n = j - Math.floor(j) - .5; split = Math.max(split, a * 100); b.cx += n * a * p.w * .12; if (Math.abs(n) > .3) fl = [1, 1, 1, a * .25]; }
        else if (T === 'blurx') { xb = Math.sin(x * Math.PI) * 60; if (In) al *= clamp((x - .3) / .4, 0, 1); } }
      if (al <= 0) continue;
      const tb = blur + xb, down = v('glow') > 0 || Math.min(b.w / sw, b.h / sh) * W / p.w < .7;
      const draw = (bx, o) => {
        gl.activeTexture(gl.TEXTURE1); if (c.type === 'adjust') { gl.bindTexture(gl.TEXTURE_2D, this.fb[cur].t); const mp = o.blur > 0 || v('glow') > 0; if (mp) gl.generateMipmap(gl.TEXTURE_2D); this.par(mp); } else if (!this.source(c.type === 'text' ? 'text:' + c.id : c.id, f, o.blur > 0 || down)) return;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fb[cur].t); if (c.type !== 'adjust') this.par(false);
        const lut = c.look && c.look !== 'none' && v('lookAmt') > 0 ? this.lut(c.look, lutOf) : null; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_3D, (lut || this.dummy).t); gl.uniform1f(u.uLutN, lut ? lut.n : 2); gl.uniform1f(u.uLutAmt, lut ? v('lookAmt') / 100 : 0);
        gl.uniform2f(u.uC, bx.cx, bx.cy); gl.uniform2f(u.uHalf, Math.max(bx.w / 2, .01), Math.max(bx.h / 2, .01)); gl.uniform2f(u.uFlip, c.flipH ? 1 : 0, c.flipV ? 1 : 0); gl.uniform1f(u.uRot, bx.rot); gl.uniform1f(u.uAlpha, al); gl.uniform1f(u.uGain, gain * (o.dim || 1)); gl.uniform4f(u.uFlash, ...fl); gl.uniform1i(u.uTm, tm); gl.uniform1f(u.uTp, tp); gl.uniform1f(u.uT, t); gl.uniform4f(u.uFx, v('pixel') / 100, split / 100, v('glow') / 100, v('wave') / 100); gl.uniform4f(u.uFy, v('scan') / 100, v('poster') / 100, v('invert') / 100, 0);
        gl.uniform1f(u.uRad, o.bg ? 0 : v('radius') / 100); gl.uniform4f(u.uCrop, ...(o.bg ? [0, 0, 0, 0] : ['cropL', 'cropR', 'cropT', 'cropB'].map(k => v(k) / 100))); gl.uniform1f(u.uBlur, o.blur / 100); gl.uniform1f(u.uSharp, v('sharpen') / 100); gl.uniform1f(u.uVig, v('vignette') / 100); gl.uniform1f(u.uGrain, v('grain') / 100);
        gl.uniform4f(u.uA, v('exposure'), v('contrast') / 100, v('highlights') / 100, v('shadows') / 100); gl.uniform4f(u.uB, v('temp') / 100, v('tint') / 100, v('saturation') / 100, v('vibrance') / 100); gl.uniform1f(u.uFade, v('fade') / 100); gl.uniform1i(u.uBlend, Math.max(0, BLENDS.indexOf(c.blend)));
        const K = c.key && !o.bg ? [1, 3, 5].map(i => parseInt(c.key.slice(i, i + 2), 16) / 255) : null; gl.uniform4f(u.uKey, ...(K || [0, 0, 0]), K ? 1 + v('keySpill') / 100 : 0); gl.uniform2f(u.uKeyP, v('keySim') / 100 * .45, v('keySoft') / 100 * .4);
        cur ^= 1; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb[cur].f); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      if (c.fit === 'blur' && c.type !== 'text' && c.type !== 'adjust') { const z = Math.max(p.w / sw, p.h / sh) * 1.05; draw({ cx: p.w / 2 + (b.cx - p.w * (.5 + v('x') / 100)), cy: p.h / 2 + (b.cy - p.h * (.5 + v('y') / 100)), w: sw * z, h: sh * z, rot: 0 }, { bg: true, blur: 70, dim: .7 }); }
      draw(b, { blur: tb });
    }
    gl.useProgram(this.out.pr); gl.uniform1i(this.out.u.uBack, 0); gl.uniform1f(this.out.u.uH, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.fb[cur].t); this.par(false); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.n % 120 === 0) for (const [k, e] of this.tex) if (this.n - e.used > 600) { gl.deleteTexture(e.t); this.tex.delete(k); }
    return layers;
  }
  lut(id, lutOf) { let l = this.luts.get(id); if (!l) { const d = lutOf(id); if (!d) return null; l = this.lutTex(d); this.luts.set(id, l); } return l; }
  destroy() { const x = this.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
}
