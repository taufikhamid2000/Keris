const { app, BrowserWindow, ipcMain, net, protocol, shell } = require('electron')
const { existsSync } = require('node:fs')
const { join, normalize, sep } = require('node:path')
const { pathToFileURL } = require('node:url')
const GAME = [join(__dirname, 'game'), join(__dirname, '..', 'dist')].find(existsSync), HOME = 'keris://game/'

protocol.registerSchemesAsPrivileged([{ scheme: 'keris', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])
if (!app.requestSingleInstanceLock()) app.quit()
app.commandLine.appendSwitch('force_high_performance_gpu')

let win = null
const open = () => {
  win = new BrowserWindow({ width: 1280, height: 800, fullscreen: !process.argv.includes('--window'), backgroundColor: '#0c1114', autoHideMenuBar: true, title: 'Keris', webPreferences: { preload: join(__dirname, 'preload.cjs'), backgroundThrottling: true } })
  win.removeMenu()
  win.webContents.setWindowOpenHandler(({ url }) => (/^https:/.test(url) && shell.openExternal(url), { action: 'deny' }))
  win.webContents.on('will-navigate', (e, url) => url.startsWith(HOME) || e.preventDefault())
  win.loadURL(HOME + (process.env.KERIS_QUERY ?? ''))
}
app.whenReady().then(() => {
  protocol.handle('keris', (r) => {
    const path = decodeURIComponent(new URL(r.url).pathname), file = normalize(join(GAME, path.endsWith('/') ? path + 'index.html' : path))
    if (!file.startsWith(GAME + sep) || !existsSync(file)) return new Response('', { status: 404 })
    return net.fetch(pathToFileURL(file).href)
  })
  ipcMain.on('quit', () => app.quit())
  open()
})
app.on('second-instance', () => win?.focus())
app.on('window-all-closed', () => app.quit())
