const { contextBridge, ipcRenderer: r, webUtils } = require('electron');
const api = { platform: process.platform, pathOf: f => { try { return webUtils.getPathForFile(f); } catch (e) { return ''; } } };
for (const k of ['pickMedia', 'register', 'pickText', 'openProject', 'saveProject', 'newProject', 'autosave', 'loadAutosave', 'saveFile', 'exportOpen', 'exportWrite', 'exportClose', 'reveal', 'title', 'pending', 'samples']) api[k] = (...a) => r.invoke(k, ...a);
api.onCommand = fn => { r.on('cmd', (e, c) => fn(c)); r.on('project', (e, p) => fn('project', p)); };
contextBridge.exposeInMainWorld('desktop', api);
