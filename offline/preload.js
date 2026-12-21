const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pf', { open: (what) => ipcRenderer.invoke('pf-open', what) });
