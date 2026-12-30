const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('keris', { quit: () => ipcRenderer.send('quit') })
