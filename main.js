const { app, BrowserWindow, protocol, ipcMain, dialog, shell, Menu, session } = require('electron');
const path = require('path'), fs = require('fs'), fsp = fs.promises, { Readable } = require('stream'), crypto = require('crypto');
app.setName('Coffee');
const UI = path.join(__dirname, 'ui'), TEST = process.env.COFFEE_TEST;
if (TEST) app.setPath('userData', TEST);
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', bmp: 'image/bmp', svg: 'image/svg+xml', woff2: 'font/woff2', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac' };
const MEDIA = ['mp4', 'm4v', 'mov', 'webm', 'mkv', 'mp3', 'wav', 'm4a', 'aac', 'ogg', 'opus', 'flac', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'avif', 'bmp'];
const ext = f => path.extname(f).slice(1).toLowerCase();
const CSP = "default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'self'";

// Pages can only read media the person picked, dropped, or that an opened project lists. Nothing here touches the network.
const media = new Map();
function register(p) { p = path.resolve(String(p)); const name = path.basename(p); if (!MEDIA.includes(ext(p))) return { path: p, name, error: 'type' }; let st; try { st = fs.statSync(p); if (!st.isFile()) throw 0; } catch (e) { return { path: p, name, error: 'missing' }; } for (const [id, q] of media) if (q === p) return { id, path: p, name, size: st.size }; const id = crypto.randomUUID(); media.set(id, p); return { id, path: p, name, size: st.size }; }
async function serve(req) {
  const u = new URL(req.url), h = { 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }; let f;
  if (u.pathname.startsWith('/media/')) { f = media.get(u.pathname.slice(7)); if (!f) return new Response('gone', { status: 404 }); }
  else { f = path.normalize(path.join(UI, decodeURIComponent(u.pathname))); if (f !== UI && !f.startsWith(UI + path.sep)) return new Response('no', { status: 403 }); if (f.endsWith(path.sep) || f === UI) f = path.join(f, 'index.html'); }
  let st; try { st = await fsp.stat(f); } catch (e) { return new Response('not found', { status: 404 }); }
  h['Content-Type'] = MIME[ext(f)] || 'application/octet-stream'; h['Accept-Ranges'] = 'bytes';
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''); let a = 0, b = st.size - 1, status = 200;
  if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, st.size - +m[2]); if (a > b || a >= st.size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + st.size } }); status = 206; h['Content-Range'] = `bytes ${a}-${b}/${st.size}`; }
  h['Content-Length'] = String(st.size ? b - a + 1 : 0); if (req.method === 'HEAD' || !st.size) return new Response(null, { status, headers: h });
  const s = fs.createReadStream(f, { start: a, end: b }); s.on('error', () => {}); return new Response(Readable.toWeb(s), { status, headers: h });
}

let win, project = null; const jobs = new Map();
const send = (ch, ...a) => win && !win.isDestroyed() && win.webContents.send(ch, ...a);
const ok = e => e.senderFrame && e.senderFrame.url.startsWith('app://studio/');
const on = (ch, fn) => ipcMain.handle(ch, (e, ...a) => { if (!ok(e)) throw new Error('refused'); return fn(...a); });
async function ask(kind, o) { if (TEST) { const q = JSON.parse(fs.readFileSync(path.join(TEST, 'dialogs.json'), 'utf8')); const r = q.shift(); fs.writeFileSync(path.join(TEST, 'dialogs.json'), JSON.stringify(q)); return kind === 'open' ? { canceled: !r, filePaths: [].concat(r || []) } : { canceled: !r, filePath: r }; } return kind === 'open' ? dialog.showOpenDialog(win, o) : dialog.showSaveDialog(win, o); }
const readProject = async f => { project = f; app.addRecentDocument(f); return { path: f, name: path.basename(f, path.extname(f)), json: await fsp.readFile(f, 'utf8') }; };
const writeSafe = async (f, d) => { const t = f + '.tmp-' + process.pid; await fsp.writeFile(t, d); await fsp.rename(t, f); };
on('pickMedia', async () => { const r = await ask('open', { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Video, audio and pictures', extensions: MEDIA }] }); return r.canceled ? [] : r.filePaths.map(register); });
on('register', l => (Array.isArray(l) ? l : []).slice(0, 5000).map(register));
on('pickText', async exts => { const r = await ask('open', { properties: ['openFile'], filters: [{ name: exts.join(', '), extensions: exts.filter(x => /^(srt|vtt|cube)$/.test(x)) }] }); if (r.canceled) return null; const st = await fsp.stat(r.filePaths[0]); if (st.size > 3e7) throw new Error('That file is too large'); return { name: path.basename(r.filePaths[0]), text: await fsp.readFile(r.filePaths[0], 'utf8') }; });
on('openProject', async () => { const r = await ask('open', { properties: ['openFile'], filters: [{ name: 'Coffee project', extensions: ['brew', 'vproj'] }] }); return r.canceled ? null : readProject(r.filePaths[0]); });
on('saveProject', async (json, name, as) => { if (as || !project) { const r = await ask('save', { defaultPath: (name || 'Untitled') + '.brew', filters: [{ name: 'Coffee project', extensions: ['brew', 'vproj'] }] }); if (r.canceled) return null; project = r.filePath; app.addRecentDocument(project); } await writeSafe(project, json); return { path: project, name: path.basename(project, path.extname(project)) }; });
on('samples', async () => { const d = path.join(app.getPath('userData'), 'samples'); await fsp.mkdir(d, { recursive: true }); const out = []; for (const n of await fsp.readdir(path.join(UI, 'samples'))) { const to = path.join(d, n); if (!fs.existsSync(to)) await fsp.writeFile(to, await fsp.readFile(path.join(UI, 'samples', n))); out.push(register(to)); } return out; });
on('newProject', () => { project = null; });
const AUTO = () => path.join(app.getPath('userData'), 'autosave.json');
on('autosave', json => writeSafe(AUTO(), JSON.stringify({ project, json })));
on('loadAutosave', async () => { try { const a = JSON.parse(await fsp.readFile(AUTO(), 'utf8')); project = a.project || null; return { path: project, json: a.json }; } catch (e) { return null; } });
on('saveFile', async (name, data) => { const x = ext(name); const r = await ask('save', { defaultPath: path.basename(name), filters: [{ name: x.toUpperCase(), extensions: [x] }] }); if (r.canceled) return null; await fsp.writeFile(r.filePath, Buffer.from(data.buffer || data, data.byteOffset || 0, data.byteLength)); return { path: r.filePath, name: path.basename(r.filePath) }; });
on('exportOpen', async (name, x) => { const r = await ask('save', { defaultPath: name + '.' + x, filters: [{ name: x.toUpperCase(), extensions: [x] }] }); if (r.canceled) return null; const id = crypto.randomUUID(), tmp = r.filePath + '.part'; jobs.set(id, { fd: await fsp.open(tmp, 'w'), tmp, to: r.filePath }); return { id, name: path.basename(r.filePath) }; });
on('exportWrite', async (id, pos, data) => { const j = jobs.get(id); if (!j) throw new Error('Export is closed'); await j.fd.write(Buffer.from(data.buffer, data.byteOffset, data.byteLength), 0, data.byteLength, pos); });
on('exportClose', async (id, good) => { const j = jobs.get(id); if (!j) return; jobs.delete(id); await j.fd.close(); if (good) { await fsp.rename(j.tmp, j.to); done.set(id, j.to); } else await fsp.rm(j.tmp, { force: true }); });
const done = new Map(); on('reveal', id => { const f = done.get(id); if (f) shell.showItemInFolder(f); });
on('title', (t, dirty) => { win.setTitle(t); if (process.platform === 'darwin') win.setDocumentEdited(!!dirty); });

function menu() {
  const mac = process.platform === 'darwin', c = (label, id, accelerator) => ({ label, accelerator, click: () => send('cmd', id) });
  Menu.setApplicationMenu(Menu.buildFromTemplate([...(mac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [c('New video project', 'new', 'CmdOrCtrl+N'), c('Open…', 'open', 'CmdOrCtrl+O'), { type: 'separator' }, c('Save', 'save', 'CmdOrCtrl+S'), c('Save as…', 'saveas', 'CmdOrCtrl+Shift+S'), { type: 'separator' }, c('Import media…', 'import', 'CmdOrCtrl+I'), c('Export…', 'export', 'CmdOrCtrl+E'), { type: 'separator' }, mac ? { role: 'close' } : { role: 'quit' }] },
    { role: 'editMenu' }, { label: 'View', submenu: [c('Photo', 'photo', 'CmdOrCtrl+Alt+1'), c('Video', 'video', 'CmdOrCtrl+Alt+2'), { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }] }, { role: 'windowMenu' }, { role: 'help', submenu: [c('Show me around', 'tour'), c('Keyboard shortcuts', 'keys')] }]));
}
async function create() {
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 1000, minHeight: 640, backgroundColor: '#0c0c0c', title: 'Coffee', titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default', icon: process.platform === 'linux' ? path.join(__dirname, 'build/icon.png') : undefined, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://studio/')) e.preventDefault(); });
  win.on('close', e => { if (jobs.size && !TEST && dialog.showMessageBoxSync(win, { type: 'warning', buttons: ['Keep exporting', 'Quit anyway'], defaultId: 0, cancelId: 0, message: 'A video is still exporting', detail: 'Closing now discards it.' }) === 0) e.preventDefault(); });
  win.on('closed', () => { for (const j of jobs.values()) { j.fd.close().catch(() => {}); fs.rmSync(j.tmp, { force: true }); } jobs.clear(); win = null; });
  await win.loadURL('app://studio/');
}
let pending = null;
app.on('open-file', async (e, f) => { e.preventDefault(); if (win) send('project', await readProject(f)); else pending = f; });
on('pending', async () => { const f = pending || process.argv.slice(1).find(a => /\.(brew|vproj)$/.test(a)); pending = null; return f ? readProject(f) : null; });
if (!TEST && !app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', async (e, argv) => { if (win) { win.show(); const f = argv.find(a => /\.(brew|vproj)$/.test(a)); if (f) send('project', await readProject(f)); } });
app.whenReady().then(() => {
  protocol.handle('app', serve); const allow = ['local-fonts', 'fileSystem', 'clipboard-sanitized-write', 'fullscreen'];
  session.defaultSession.setPermissionRequestHandler((w, p, cb) => cb(allow.includes(p))); session.defaultSession.setPermissionCheckHandler((w, p) => allow.includes(p)); menu(); if (process.platform === 'darwin' && !app.isPackaged) app.dock.setIcon(path.join(__dirname, 'build/icon.png')); create(); app.on('activate', () => { if (!win) create(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin' || TEST) app.quit(); });
