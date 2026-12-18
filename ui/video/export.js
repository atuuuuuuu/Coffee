import { Output, Mp4OutputFormat, WebMOutputFormat, StreamTarget, CanvasSource, AudioBufferSource, CanvasSink, Quality, canEncodeVideo, canEncodeAudio } from 'mediabunny';
import { registerAacEncoder } from '@mediabunny/aac-encoder';
import { Compositor } from './render.js';
import { mix } from './audio.js';
import { layersAt, frameTime, duration, audible, mediaOf } from './model.js';

export const bitrateFor = (w, h, fps, q) => Math.round(w * h * fps * ({ low: .05, medium: .09, high: .16, max: .3 })[q] * (fps > 40 ? .75 : 1));
export const hasGpu = (format, w, h, fps, q) => canEncodeVideo(format === 'webm' ? 'vp9' : format === 'hevc' ? 'hevc' : 'avc', { width: w, height: h, bitrate: bitrateFor(w, h, fps, q), hardwareAcceleration: 'prefer-hardware' }).catch(() => false);
let aac = null;
// env: {tracksOf(media) -> {video, audio}, imageOf(media) -> {src,w,h,ver}, lutOf}
export async function exportVideo(p, env, o, write, onProgress, signal) {
  const from = o.start || 0, end = o.end || duration(p), N = Math.max(1, Math.round((end - from) * o.fps)), at = i => from + (i + .001) / o.fps, bp = { ...p, fps: o.fps }, cv = document.createElement('canvas'), comp = new Compositor(cv), feeds = new Map();
  const fmt = o.format === 'webm' ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: false }), codec = o.format === 'webm' ? 'vp9' : o.codec || 'avc', br = o.mbps ? o.mbps * 1e6 : bitrateFor(o.w, o.h, o.fps, o.quality);
  if (!await canEncodeVideo(codec, { width: o.w, height: o.h, bitrate: br })) throw new Error(`This computer can't encode ${codec === 'avc' ? 'H.264' : codec === 'hevc' ? 'HEVC' : 'VP9'} at ${o.w} x ${o.h}. Try a smaller size or another format.`);
  const out = new Output({ format: fmt, target: new StreamTarget(new WritableStream({ write: c => write(c.position, c.data) }), { chunked: true, chunkSize: 4 << 20 }) });
  comp.size(o.w, o.h); // the graphics card's encoder when it has one for this codec and size, the processor otherwise
  const gpu = await canEncodeVideo(codec, { width: o.w, height: o.h, bitrate: br, hardwareAcceleration: 'prefer-hardware' }).catch(() => false), vs = new CanvasSource(cv, { codec, bitrate: br, keyFrameInterval: 2, hardwareAcceleration: gpu ? 'prefer-hardware' : 'no-preference' }); out.addVideoTrack(vs, { frameRate: o.fps });
  const hasAudio = p.clips.some(c => audible(p, c)); let as = null;
  if (hasAudio) { const ac = o.format === 'webm' ? 'opus' : 'aac'; if (ac === 'aac' && !aac && !await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 })) { registerAacEncoder(); aac = true; } as = new AudioBufferSource({ codec: ac, bitrate: o.audio || 192000 }); out.addAudioTrack(as); }
  const times = new Map(); // which source times each video clip will be asked for, in order, so decoding runs straight through
  for (let i = 0; i < N; i++) for (const L of layersAt(p, at(i))) if (L.c.type === 'video') { let a = times.get(L.c.id); if (!a) times.set(L.c.id, a = { c: L.c, t: [] }); a.t.push(frameTime(bp, L.c, L.lt)); }
  const frames = new Map();
  try {
    await out.start();
    const audio = (async () => { if (!as) return; for await (const b of mix(p, async m => (await env.tracksOf(m)).audio, { signal, start: from, end })) { if (signal.aborted) return; await as.add(b); } as.close(); })(); audio.catch(() => {});
    for (let i = 0; i < N; i++) {
      if (signal.aborted) throw new DOMException('Cancelled', 'AbortError'); const t = at(i); frames.clear();
      for (const L of layersAt(p, t)) { const c = L.c, m = mediaOf(p, c);
        if (c.type === 'video') { let f = feeds.get(c.id); if (!f) { const v = (await env.tracksOf(m)).video; if (!v) throw new Error('Could not read ' + m.name); f = { it: new CanvasSink(v, { poolSize: 2 }).canvasesAtTimestamps(times.get(c.id).t)[Symbol.asyncIterator](), last: null }; feeds.set(c.id, f); } const r = await f.it.next(); if (r.value) f.last = r.value; if (f.last) frames.set(c.id, { src: f.last.canvas, w: f.last.canvas.width, h: f.last.canvas.height, ver: i, live: true }); }
        else if (c.type === 'image') frames.set(c.id, await env.imageOf(m)); }
      comp.renderFrame(p, t, c => frames.get(c.id), env.lutOf, o.w / p.w, o.w, o.h); await vs.add(i / o.fps, 1 / o.fps);
      for (const [id, f] of feeds) if (!frames.has(id)) { f.it.return && f.it.return(); feeds.delete(id); }
      if (i % 5 === 0) onProgress((i + 1) / N);
    }
    vs.close(); await audio; await out.finalize(); onProgress(1); return { frames: N, gpu };
  } catch (e) { try { await out.cancel(); } catch (x) {} throw e; } finally { for (const f of feeds.values()) try { f.it.return && f.it.return(); } catch (e) {} comp.destroy(); }
}
