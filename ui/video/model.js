// Project model: pure data and pure functions, no DOM. Times are seconds.
export const PROPS = { // key: [label, min, max, default, step]
  x: ['Position X', -150, 150, 0, .1], y: ['Position Y', -150, 150, 0, .1], scale: ['Scale', 1, 500, 100, .5], rot: ['Rotation', -360, 360, 0, .5],
  opacity: ['Opacity', 0, 100, 100, 1], radius: ['Corner radius', 0, 100, 0, 1],
  cropL: ['Left', 0, 95, 0, .5], cropR: ['Right', 0, 95, 0, .5], cropT: ['Top', 0, 95, 0, .5], cropB: ['Bottom', 0, 95, 0, .5],
  vol: ['Volume', 0, 300, 100, 1],
  exposure: ['Exposure', -4, 4, 0, .05], contrast: ['Contrast', -100, 100, 0, 1], highlights: ['Highlights', -100, 100, 0, 1], shadows: ['Shadows', -100, 100, 0, 1],
  temp: ['Temperature', -100, 100, 0, 1], tint: ['Tint', -100, 100, 0, 1], saturation: ['Saturation', -100, 100, 0, 1], vibrance: ['Vibrance', -100, 100, 0, 1], fade: ['Faded blacks', 0, 100, 0, 1],
  lookAmt: ['Look strength', 0, 100, 100, 1],
  blur: ['Blur', 0, 100, 0, 1], sharpen: ['Sharpen', 0, 100, 0, 1], vignette: ['Vignette', -100, 100, 0, 1], grain: ['Grain', 0, 100, 0, 1],
  glow: ['Glow', 0, 100, 0, 1], rgb: ['Colour split', 0, 100, 0, 1], pixel: ['Pixelate', 0, 100, 0, 1], wave: ['Wave', 0, 100, 0, 1], scan: ['Scan lines', 0, 100, 0, 1], poster: ['Posterise', 0, 100, 0, 1], invert: ['Invert', 0, 100, 0, 1], shake: ['Shake', 0, 100, 0, 1],
  bass: ['Bass', -24, 24, 0, .5], treble: ['Treble', -24, 24, 0, .5],
  keySim: ['Tolerance', 0, 100, 35, 1], keySoft: ['Edge softness', 0, 100, 15, 1], keySpill: ['Spill removal', 0, 100, 50, 1]
};
export const TRANSITIONS = [ // id, name, group
  ['none', 'None'], ['dissolve', 'Dissolve', 'Dissolve'], ['dip', 'Dip to black', 'Dissolve'], ['flash', 'Dip to white', 'Dissolve'], ['burn', 'Film burn', 'Dissolve'], ['blurx', 'Blur through', 'Dissolve'], ['ink', 'Ink', 'Dissolve'],
  ['wipe', 'Wipe right', 'Wipe'], ['wipel', 'Wipe left', 'Wipe'], ['wiped', 'Wipe down', 'Wipe'], ['wipeu', 'Wipe up', 'Wipe'], ['diag', 'Diagonal', 'Wipe'], ['clock', 'Clock', 'Wipe'], ['iris', 'Circle', 'Wipe'], ['irisbox', 'Box', 'Wipe'], ['barn', 'Barn doors', 'Wipe'], ['blinds', 'Blinds', 'Wipe'], ['checker', 'Checkers', 'Wipe'], ['blocks', 'Random blocks', 'Wipe'],
  ['push', 'Push left', 'Slide'], ['pushr', 'Push right', 'Slide'], ['pushu', 'Push up', 'Slide'], ['pushd', 'Push down', 'Slide'], ['slide', 'Slide left', 'Slide'], ['slider', 'Slide right', 'Slide'], ['slideu', 'Slide up', 'Slide'], ['slided', 'Slide down', 'Slide'],
  ['zoom', 'Zoom in', 'Motion'], ['zoomo', 'Zoom out', 'Motion'], ['spin', 'Spin', 'Motion'], ['whip', 'Whip pan', 'Motion'], ['glitch', 'Glitch', 'Motion']];
export const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'add', 'darken', 'lighten', 'difference'];
export const ASPECTS = [['16:9', 1920, 1080], ['9:16', 1080, 1920], ['1:1', 1080, 1080], ['4:5', 1080, 1350], ['21:9', 2560, 1080], ['4:3', 1440, 1080]];
const EPS = 1e-4;
export const uid = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const endOf = c => c.start + c.dur;
export const q = (p, t) => Math.round(t * p.fps) / p.fps;

export function newProject() {
  return { v: 1, name: 'Untitled', w: 1920, h: 1080, fps: 30, bg: '#000000', main: 'v1', range: null, media: [], luts: {}, markers: [], clips: [],
    tracks: [{ id: 't1', kind: 'v', name: 'T1', text: true }, { id: 'v2', kind: 'v', name: 'V2' }, { id: 'v1', kind: 'v', name: 'V1' }, { id: 'a1', kind: 'a', name: 'A1' }, { id: 'a2', kind: 'a', name: 'A2' }] };
}
export const TEXT_DEF = { s: 'Your text', font: 'Inter', size: 9, weight: 700, italic: false, color: '#ffffff', align: 'center', line: 1.15, track: 0, outline: 0, outlineColor: '#000000', shadow: 40, box: false, boxColor: '#000000', anim: 'none', animDur: .5 };
export function newClip(type, o) {
  const c = { id: uid(), type, track: null, media: null, start: 0, dur: 4, in: 0, speed: 1, fadeIn: 0, fadeOut: 0, p: {}, kf: {}, look: 'none', blend: 'normal', fit: 'fit', flipH: false, flipV: false, key: null, tr: null };
  if (type === 'text') c.text = { ...TEXT_DEF };
  return Object.assign(c, o);
}
export const clipOf = (p, id) => p.clips.find(c => c.id === id);
export const mediaOf = (p, c) => p.media.find(m => m.id === c.media);
export const trackOf = (p, c) => p.tracks.find(t => t.id === c.track);
export const onTrack = (p, id) => p.clips.filter(c => c.track === id).sort((a, b) => a.start - b.start);
export const duration = p => p.clips.reduce((m, c) => Math.max(m, endOf(c)), 0);
export const timed = c => c.type === 'video' || c.type === 'audio';   // has source time that runs out

// ---- keyframes: c.kf[key] = [{t, v, lin}], t relative to the clip start ----
export function val(c, key, lt) {
  const k = c.kf[key];
  if (k && k.length) {
    if (lt <= k[0].t) return k[0].v;
    for (let i = 1; i < k.length; i++) if (lt < k[i].t) {
      const a = k[i - 1], b = k[i]; let u = (lt - a.t) / (b.t - a.t); if (!a.lin) u = u * u * (3 - 2 * u);
      return a.v + (b.v - a.v) * u;
    }
    return k[k.length - 1].v;
  }
  return key in c.p ? c.p[key] : PROPS[key][3];
}
export function setVal(p, c, key, v, lt) { // writes a keyframe when the property is animated, the plain value otherwise
  v = clamp(v, PROPS[key][1], PROPS[key][2]);
  if (c.kf[key] && c.kf[key].length) setKey(p, c, key, lt, v); else if (v === PROPS[key][3]) delete c.p[key]; else c.p[key] = v;
}
export function keyAt(p, c, key, lt) { return (c.kf[key] || []).find(k => Math.abs(k.t - lt) < .5 / p.fps); }
export function setKey(p, c, key, lt, v) {
  const e = keyAt(p, c, key, lt); if (e) { e.v = v; return; }
  const a = c.kf[key] || (c.kf[key] = []); a.push({ t: q(p, lt), v }); a.sort((x, y) => x.t - y.t);
}
export function toggleKey(p, c, key, lt) {
  const e = keyAt(p, c, key, lt), v = val(c, key, lt);
  if (!e) return setKey(p, c, key, lt, v);
  c.kf[key] = c.kf[key].filter(k => k !== e); if (!c.kf[key].length) { delete c.kf[key]; setVal(p, c, key, v, lt); }
}

// ---- edits ----
export const srcTime = (p, c, lt) => { const m = mediaOf(p, c); return clamp(c.in + lt * c.speed, 0, m && m.dur ? Math.max(0, m.dur - .001) : 1e9); };
// the instant inside a frame that both the preview and the export read, safely away from frame boundaries
export const frameTime = (p, c, lt) => srcTime(p, c, M_round(p, c, lt) + .25 / p.fps);
const M_round = (p, c, lt) => Math.round((c.start + lt) * p.fps) / p.fps - c.start;
export function trimStart(p, c, t) { // move the left edge to time t, keeping the content in place
  t = q(p, t); const prev = onTrack(p, c.track).filter(o => o !== c && endOf(o) <= c.start + EPS).pop();
  let d = t - c.start; d = Math.min(d, c.dur - 1 / p.fps); d = Math.max(d, -c.start, prev ? endOf(prev) - c.start : -1e9);
  if (timed(c)) d = Math.max(d, -c.in / c.speed);
  if (timed(c)) c.in += d * c.speed;
  c.start += d; c.dur -= d; for (const k in c.kf) c.kf[k].forEach(f => { f.t -= d; });
}
export function trimEnd(p, c, t) {
  t = q(p, t); const next = onTrack(p, c.track).find(o => o !== c && o.start >= endOf(c) - EPS), m = mediaOf(p, c);
  let d = Math.max(1 / p.fps, t - c.start); if (next) d = Math.min(d, next.start - c.start);
  if (timed(c) && m) d = Math.min(d, (m.dur - c.in) / c.speed);
  c.dur = d;
}
export function split(p, c, t) {
  t = q(p, t); if (t <= c.start + EPS || t >= endOf(c) - EPS) return null;
  const d = t - c.start, b = structuredClone(c); b.id = uid(); b.start = t; b.dur = c.dur - d; if (timed(c)) b.in = c.in + d * c.speed;
  for (const k in b.kf) b.kf[k].forEach(f => { f.t -= d; });
  b.fadeIn = 0; c.fadeOut = 0; b.tr = null; c.dur = d; p.clips.push(b); return b;
}
// the magnetic main track: clips sit end to end in order, so there are never gaps
export const mainTrack = p => p.tracks.find(t => t.id === p.main && t.kind === 'v') || p.tracks.filter(t => t.kind === 'v' && !t.text).pop();
export const pack = (p, list) => { let t = 0; for (const c of list) { c.start = q(p, t); t = c.start + c.dur; } };
export function arrange(p, ids) { // `ids` were just dropped: each goes before the first clip whose middle is past its left edge
  const T = mainTrack(p); if (!T) return; const set = new Set(ids), all = onTrack(p, T.id), rest = all.filter(c => !set.has(c.id)), mv = all.filter(c => set.has(c.id));
  if (mv.length) { const i = rest.findIndex(c => c.start + c.dur / 2 > mv[0].start); rest.splice(i < 0 ? rest.length : i, 0, ...mv); } pack(p, rest);
}
export function magnetTrim(p, c, left, t) { // trims on the main track push or pull everything after
  const order = onTrack(p, c.track), m = mediaOf(p, c), min = 1 / p.fps; t = q(p, t);
  if (left) { let d = Math.min(t - c.start, c.dur - min); if (timed(c)) { d = Math.max(d, -c.in / c.speed); c.in += d * c.speed; } else d = Math.max(d, -600); c.dur -= d; for (const k in c.kf) c.kf[k].forEach(f => { f.t -= d; }); }
  else { c.dur = Math.max(min, t - c.start); if (timed(c) && m) c.dur = Math.min(c.dur, (m.dur - c.in) / c.speed); }
  pack(p, order);
}
// make room for `ids` by cutting whatever they now cover on their tracks, the way an overwrite edit does
export function overwrite(p, ids) {
  const set = new Set(ids);
  for (const id of ids) {
    const c = clipOf(p, id); if (!c) continue;
    for (const o of p.clips.slice()) {
      if (set.has(o.id) || o.track !== c.track || endOf(o) <= c.start + EPS || o.start >= endOf(c) - EPS) continue;
      const l = o.start < c.start - EPS, r = endOf(o) > endOf(c) + EPS;
      if (!l && !r) p.clips.splice(p.clips.indexOf(o), 1);
      else if (l && r) { const b = split(p, o, endOf(c)); if (b) o.dur = c.start - o.start; }
      else if (l) o.dur = c.start - o.start;
      else { const d = endOf(c) - o.start; if (timed(o)) o.in += d * o.speed; o.start += d; o.dur -= d; for (const k in o.kf) o.kf[k].forEach(f => { f.t -= d; }); }
    }
  }
}
export function remove(p, ids, ripple) {
  const dead = p.clips.filter(c => ids.includes(c.id)).sort((a, b) => b.start - a.start); p.clips = p.clips.filter(c => !ids.includes(c.id));
  if (ripple) for (const d of dead) for (const c of p.clips) if (c.track === d.track && c.start >= endOf(d) - EPS) c.start -= d.dur;
}
export function closeGaps(p, track) { let t = 0; for (const c of onTrack(p, track)) { c.start = t; t = endOf(c); } }
export function setSpeed(p, c, s) {
  s = clamp(s, .1, 10); const span = c.dur * c.speed, next = onTrack(p, c.track).find(o => o !== c && o.start >= endOf(c) - EPS);
  const was = c.dur; c.dur = Math.max(1 / p.fps, q(p, span / s)); c.speed = s; const f = c.dur / was;
  for (const k in c.kf) c.kf[k].forEach(x => { x.t *= f; });
  if (next && endOf(c) > next.start + EPS) { const d = endOf(c) - next.start; for (const o of p.clips) if (o !== c && o.track === c.track && o.start >= next.start - EPS) o.start += d; }
}
export const freeAt = (p, track, s, d, skip) => !p.clips.some(c => c.track === track && !(skip || []).includes(c.id) && c.start < s + d - EPS && endOf(c) > s + EPS);
export function addTrack(p, kind, o = {}) { // o: {text, bottom, auto, id}
  const L = kind === 'a' ? 'A' : o.text ? 'T' : 'V', n = p.tracks.filter(t => t.name[0] === L).reduce((m, t) => Math.max(m, +t.name.slice(1) || 0), 0) + 1, t = { id: o.id || uid(), kind, name: L + n }; if (o.text) t.text = true; if (o.auto) t.auto = true;
  if (kind === 'a') p.tracks.push(t); else if (o.bottom) p.tracks.splice(p.tracks.findLastIndex(x => x.kind === 'v') + 1, 0, t); else p.tracks.unshift(t); return t;
}
export const prune = p => { p.tracks = p.tracks.filter(t => !t.auto || p.clips.some(c => c.track === t.id)); }; // lanes made by dragging go away again when emptied

// ---- what is on screen / audible at time t ----
export function prevOf(p, c) { return p.clips.find(o => o.track === c.track && o !== c && Math.abs(endOf(o) - c.start) < .5 / p.fps); }
export const trDur = c => c.tr && c.tr.type !== 'none' ? Math.min(c.tr.dur, c.dur) : 0;
// where a transition sits: it runs for d seconds starting pre seconds before the clip's first frame
export function trWin(p, c) { const pr = prevOf(p, c), d = Math.min(c.tr.dur, c.dur, pr ? pr.dur : 1e9); return { prev: pr, d, pre: pr && c.tr.align === 'center' ? d / 2 : 0 }; }
export function layersAt(p, t) { // bottom to top: {c, lt, tr, u, k} where tr is the transition in progress, u its progress and k = 'in' | 'out'
  const out = [];
  for (let i = p.tracks.length - 1; i >= 0; i--) {
    const tk = p.tracks[i]; if (tk.kind !== 'v' || tk.hide) continue; let hit = null, tr = null;
    for (const o of p.clips) { if (o.track !== tk.id) continue; if (t >= o.start - EPS && t < endOf(o) - EPS) hit = o; if (trDur(o) && Math.abs(t - o.start) <= o.tr.dur + EPS) { const w = trWin(p, o), u = (t - o.start + w.pre) / w.d; if (u >= -EPS && u < 1) tr = { o, w, u: clamp(u, 0, 1) }; } }
    if (tr) { const { o, w, u } = tr; if (w.prev) out.push({ c: w.prev, lt: t - w.prev.start, tr: o.tr.type, u, k: 'out' }); out.push({ c: o, lt: t - o.start, tr: o.tr.type, u, k: 'in', solo: !w.prev }); }
    else if (hit) out.push({ c: hit, lt: t - hit.start });
  }
  return out;
}
export function fadeAt(c, lt) {
  let f = 1; if (c.fadeIn > 0) f = Math.min(f, clamp(lt / c.fadeIn, 0, 1)); if (c.fadeOut > 0) f = Math.min(f, clamp((c.dur - lt) / c.fadeOut, 0, 1)); return f;
}
export const nextOf = (p, c) => p.clips.find(o => o.track === c.track && o !== c && Math.abs(o.start - endOf(c)) < .5 / p.fps);
export const headOf = (p, c) => trDur(c) ? trWin(p, c).pre : 0;
export function tailOf(p, c) { const n = nextOf(p, c); if (!n || !trDur(n)) return 0; const w = trWin(p, n); return w.d - w.pre; }
export function audible(p, c) {
  if (!timed(c)) return false; const m = mediaOf(p, c), tk = trackOf(p, c); if (!m || m.missing || !m.hasAudio || !tk || tk.mute) return false;
  return !p.tracks.some(t => t.solo) || !!tk.solo;
}
export function gainAt(p, c, t) {
  const lt = t - c.start, n = nextOf(p, c), own = trDur(c) ? trWin(p, c) : null, nx = n && trDur(n) ? trWin(p, n) : null; if (lt < -(own ? own.pre : 0) - EPS || lt >= c.dur + (nx ? nx.d - nx.pre : 0)) return 0;
  const L = clamp(lt, 0, c.dur); let g = val(c, 'vol', L) / 100 * (lt < 0 && c.fadeIn > 0 || lt >= c.dur && c.fadeOut > 0 ? 0 : fadeAt(c, clamp(L, 0, c.dur - 1e-6)));
  if (own) { const x = (lt + own.pre) / own.d; if (x < 1) g *= Math.sin(clamp(x, 0, 1) * Math.PI / 2); }
  if (nx) { const x = (lt - c.dur + nx.pre) / nx.d; if (x > 0) g *= Math.cos(clamp(x, 0, 1) * Math.PI / 2); }
  return g;
}

// ---- subtitles ----
export function parseSrt(s) {
  const tm = x => { const m = x.trim().match(/(?:(\d+):)?(\d+):(\d+)[,.](\d+)/); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +('0.' + m[4]) : NaN; };
  return s.replace(/\r/g, '').split(/\n\n+/).map(b => {
    const L = b.split('\n'), i = L.findIndex(l => l.includes('-->')); if (i < 0) return null;
    const [a, z] = L[i].split('-->').map(tm), t = L.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').trim();
    return t && z > a ? { a, z, t } : null; }).filter(Boolean);
}
export function makeSrt(p) {
  const f = t => { const ms = Math.round(t * 1000), P = (n, l) => String(n).padStart(l, '0'); return `${P(Math.floor(ms / 3600000), 2)}:${P(Math.floor(ms / 60000) % 60, 2)}:${P(Math.floor(ms / 1000) % 60, 2)},${P(ms % 1000, 3)}`; };
  return p.clips.filter(c => c.type === 'text').sort((a, b) => a.start - b.start).map((c, i) => `${i + 1}\n${f(c.start)} --> ${f(endOf(c))}\n${c.text.s}\n`).join('\n');
}
export function parseCube(s) {
  let n = 0; const v = []; let lo = [0, 0, 0], hi = [1, 1, 1];
  for (let l of s.split(/\r?\n/)) { l = l.trim(); if (!l || l[0] === '#') continue;
    if (/^LUT_3D_SIZE/i.test(l)) n = +l.split(/\s+/)[1]; else if (/^LUT_1D_SIZE/i.test(l)) throw new Error('1D LUTs are not supported, only 3D .cube files');
    else if (/^DOMAIN_MIN/i.test(l)) lo = l.split(/\s+/).slice(1).map(Number); else if (/^DOMAIN_MAX/i.test(l)) hi = l.split(/\s+/).slice(1).map(Number);
    else if (/^[-\d.]/.test(l)) { const a = l.split(/\s+/).map(Number); if (a.length === 3 && a.every(isFinite)) v.push(a[0], a[1], a[2]); } }
  if (!(n >= 2 && n <= 65) || v.length !== n ** 3 * 3) throw new Error('That .cube file is damaged or not a 3D LUT');
  if (lo.some(x => x !== 0) || hi.some(x => x !== 1)) throw new Error('LUTs with a custom input range are not supported');
  return { n, data: Uint8Array.from(v, x => Math.round(clamp(x, 0, 1) * 255)) };
}
// ---- loading: never trust a project file ----
export function sanitize(o) {
  const b = newProject(); if (!o || typeof o !== 'object' || !Array.isArray(o.clips) || !Array.isArray(o.tracks)) throw new Error('Not a Coffee project file');
  if (o.v > 1) throw new Error('This project was made with a newer version');
  const num = (v, d, lo, hi) => Number.isFinite(v) ? clamp(v, lo, hi) : d, str = (v, d) => typeof v === 'string' ? v : d, col = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
  const p = { ...b, name: str(o.name, 'Untitled').slice(0, 120), w: num(o.w, 1920, 16, 7680) & ~1, h: num(o.h, 1080, 16, 7680) & ~1, fps: num(o.fps, 30, 1, 120), bg: col(o.bg, '#000000'), main: str(o.main, '') };
  p.range = Array.isArray(o.range) && o.range[1] > o.range[0] && o.range[0] >= 0 ? [+o.range[0], +o.range[1]] : null;
  p.media = (o.media || []).filter(m => m && m.id && ['video', 'audio', 'image'].includes(m.kind)).map(m => ({ id: str(m.id, uid()), path: str(m.path, ''), name: str(m.name, 'media'), kind: m.kind, dur: num(m.dur, 0, 0, 1e6), w: num(m.w, 0, 0, 2e4), h: num(m.h, 0, 0, 2e4), hasAudio: !!m.hasAudio }));
  p.tracks = o.tracks.filter(t => t && t.id).map(t => ({ id: str(t.id, uid()), kind: t.kind === 'a' ? 'a' : 'v', name: str(t.name, 'V').slice(0, 24), mute: !!t.mute, hide: !!t.hide, lock: !!t.lock, solo: !!t.solo, ...(t.text ? { text: true } : {}), ...(t.auto ? { auto: true } : {}) })); if (!p.tracks.length) p.tracks = b.tracks;
  p.markers = (o.markers || []).filter(Number.isFinite);
  for (const k in o.luts || {}) { const l = o.luts[k]; if (l && l.n >= 2 && l.n <= 65 && typeof l.b64 === 'string') p.luts[k] = { name: str(l.name, 'LUT').slice(0, 60), n: l.n | 0, b64: l.b64 }; }
  const ids = new Set(p.tracks.map(t => t.id));
  for (const c of o.clips) {
    if (!c || !ids.has(c.track) || !['video', 'audio', 'image', 'text', 'adjust'].includes(c.type) || !(c.dur > 0)) continue;
    const n = newClip(c.type, { id: str(c.id, uid()), track: c.track, media: c.media || null, start: num(c.start, 0, 0, 1e6), dur: num(c.dur, 1, .001, 1e6), in: num(c.in, 0, 0, 1e6), speed: num(c.speed, 1, .1, 10), fadeIn: num(c.fadeIn, 0, 0, 60), fadeOut: num(c.fadeOut, 0, 0, 60), look: str(c.look, 'none'), blend: BLENDS.includes(c.blend) ? c.blend : 'normal', fit: ['fit', 'fill', 'blur'].includes(c.fit) ? c.fit : 'fit', flipH: !!c.flipH, flipV: !!c.flipV, key: c.key ? col(c.key, null) : null, name: c.name ? str(c.name, '') : undefined });
    if (c.tr && TRANSITIONS.some(t => t[0] === c.tr.type)) n.tr = { type: c.tr.type, dur: num(c.tr.dur, .5, .02, 10), align: c.tr.align === 'center' ? 'center' : 'start' };
    for (const k in PROPS) { if (c.p && Number.isFinite(c.p[k])) n.p[k] = clamp(c.p[k], PROPS[k][1], PROPS[k][2]); const f = c.kf && c.kf[k]; if (Array.isArray(f) && f.length) n.kf[k] = f.filter(x => Number.isFinite(x.t) && Number.isFinite(x.v)).map(x => ({ t: x.t, v: clamp(x.v, PROPS[k][1], PROPS[k][2]), ...(x.lin ? { lin: true } : {}) })).sort((a, z) => a.t - z.t); }
    if (c.type === 'text') { const t = c.text || {}; for (const k in TEXT_DEF) if (typeof t[k] === typeof TEXT_DEF[k]) n.text[k] = t[k]; for (const k of ['color', 'outlineColor', 'boxColor']) n.text[k] = col(n.text[k], TEXT_DEF[k]); }
    if ((c.type === 'video' || c.type === 'audio' || c.type === 'image') && !p.media.some(m => m.id === n.media)) continue;
    p.clips.push(n);
  }
  return p;
}
