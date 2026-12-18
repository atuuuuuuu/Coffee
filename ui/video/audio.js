import { AudioBufferSink } from 'mediabunny';
import { gainAt, tailOf, headOf, val, audible, mediaOf, clamp, duration } from './model.js';

// decoded samples of one file between two source times, as one continuous AudioBuffer
export async function readPCM(track, s0, s1, sr, signal) {
  const ch = Math.min(2, track.numberOfChannels), n = Math.max(1, Math.ceil((s1 - s0) * sr)), out = new AudioBuffer({ numberOfChannels: ch, length: n, sampleRate: sr }), D = []; for (let i = 0; i < ch; i++) D.push(out.getChannelData(i));
  for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers(Math.max(0, s0), s1)) {
    if (signal && signal.aborted) break; const o = Math.round((timestamp - s0) * sr);
    for (let i = 0; i < ch; i++) { const s = buffer.getChannelData(i), a = Math.max(0, -o), b = Math.min(s.length, n - o); if (b > a) D[i].set(s.subarray(a, b), o + a); }
  }
  return out;
}
// change speed, keep pitch: overlap-add of windows aligned by correlation (WSOLA)
export function stretch(chs, sr, speed) {
  const N = Math.round(sr * .04) & ~1, H = N / 2, R = Math.round(sr * .01), len = chs[0].length, outLen = Math.max(1, Math.ceil(len / speed)), out = chs.map(() => new Float32Array(outLen + N)), win = new Float32Array(N), x = chs[0];
  for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  let prev = 0;
  for (let o = 0; o < outLen; o += H) {
    let pos = Math.round(o * speed);
    if (o > 0) { const ref = prev + H; let best = -Infinity, bp = pos; for (let d = -R; d <= R; d += 4) { const s = pos + d; if (s < 0 || s + H >= len || ref + H >= len) continue; let a = 0, e = 1e-9; for (let i = 0; i < H; i += 8) { a += x[ref + i] * x[s + i]; e += x[s + i] * x[s + i]; } a /= Math.sqrt(e); if (a > best) { best = a; bp = s; } } pos = bp; }
    chs.forEach((s, c) => { for (let i = 0; i < N && pos + i < len && o + i < outLen + N; i++) out[c][o + i] += s[pos + i] * (o === 0 && i < H ? 1 : win[i]); }); prev = pos;
  }
  return out.map(a => a.subarray(0, outLen));
}
// yields the finished mix in chunks of `step` seconds
export async function* mix(p, trackOf, { sr = 48000, step = 10, signal, start = 0, end = duration(p) } = {}) {
  const pre = new Map();
  for (let t0 = start; t0 < end; t0 += step) {
    const t1 = Math.min(end, t0 + step), O = t0 - Math.min(.2, t0 - start), skip = Math.round((t0 - O) * sr), ctx = new OfflineAudioContext(2, skip + Math.max(1, Math.round((t1 - t0) * sr)), sr); // starts a little early and drops that part, so the equaliser is settled where chunks join
    for (const c of p.clips) {
      if (signal && signal.aborted) return; if (!audible(p, c)) continue; const tail = tailOf(p, c), head = Math.min(headOf(p, c), c.in / c.speed), a = Math.max(O, c.start - head), b = Math.min(t1, c.start + c.dur + tail); if (b <= a) { if (c.start + c.dur + tail < O) pre.delete(c.id); continue; }
      const track = await trackOf(mediaOf(p, c)); if (!track) continue; const rate = track.sampleRate, m = mediaOf(p, c); let buf, off;
      if (Math.abs(c.speed - 1) < 1e-6) { const s0 = c.in + a - c.start; if (s0 >= m.dur) continue; buf = await readPCM(track, s0, Math.min(m.dur, s0 + b - a + .05), rate, signal); off = 0; }
      else { let w = pre.get(c.id); if (!w) { const r = await readPCM(track, c.in - head * c.speed, Math.min(m.dur, c.in + (c.dur + tail) * c.speed), rate, signal), o = stretch(Array.from({ length: r.numberOfChannels }, (_, i) => r.getChannelData(i)), rate, c.speed); w = new AudioBuffer({ numberOfChannels: o.length, length: o[0].length, sampleRate: rate }); o.forEach((d, i) => w.copyToChannel(d, i)); pre.set(c.id, w); } buf = w; off = a - c.start + head; if (off >= w.duration) continue; }
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; const eq = [['lowshelf', 160, 'bass'], ['highshelf', 4000, 'treble']].map(([type, f, k]) => { const q = ctx.createBiquadFilter(); q.type = type; q.frequency.value = f; q.gain.value = val(c, k, Math.max(0, a - c.start)); return q; }); s.connect(eq[0]).connect(eq[1]).connect(g).connect(ctx.destination);
      const n = Math.max(2, Math.ceil((b - a) * 100)); g.gain.setValueAtTime(gainAt(p, c, a), a - O); for (let i = 1; i <= n; i++) { const t = a + (b - a) * i / n; g.gain.linearRampToValueAtTime(gainAt(p, c, Math.min(t, b - 1e-3)), t - O); }
      s.start(a - O, off, b - a);
    }
    const r = await ctx.startRendering(); for (let i = 0; i < 2; i++) { const d = r.getChannelData(i); for (let j = 0; j < d.length; j++) if (d[j] > 1 || d[j] < -1) d[j] = clamp(d[j], -1, 1); }
    if (!skip) yield r; else { const n = r.length - skip, o = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: sr }); for (let i = 0; i < 2; i++) o.copyToChannel(r.getChannelData(i).subarray(skip), i); yield o; }
  }
}
export async function peaks(track, dur, rate = 100) { // 0..255 per 1/rate s
  const out = new Uint8Array(Math.ceil(dur * rate) + 1);
  for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) { const d = buffer.getChannelData(0), sr = buffer.sampleRate; for (let i = 0; i < d.length; i += 3) { const k = Math.floor((timestamp + i / sr) * rate), v = Math.min(255, Math.abs(d[i]) * 255); if (k >= 0 && k < out.length && v > out[k]) out[k] = v; } }
  return out;
}
