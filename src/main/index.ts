import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'

let mainWindow: BrowserWindow | null = null
let miniWindow: BrowserWindow | null = null
let tray: Tray | null = null

// Window sizes
const COMPACT_SIZE = { width: 160, height: 220 }
const FULL_SIZE = { width: 420, height: 560 }

function getDataPath(): string {
  const dataPath = join(app.getPath('userData'), 'data')
  if (!existsSync(dataPath)) mkdirSync(dataPath, { recursive: true })
  return dataPath
}

function loadJSON(filename: string): any {
  const filepath = join(getDataPath(), filename)
  if (!existsSync(filepath)) return null
  try {
    return JSON.parse(readFileSync(filepath, 'utf-8'))
  } catch {
    return null
  }
}

function saveJSON(filename: string, data: any): void {
  const filepath = join(getDataPath(), filename)
  writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8')
}

function createMainWindow(): BrowserWindow {
  mainWindow = new BrowserWindow({
    width: FULL_SIZE.width,
    height: FULL_SIZE.height,
    frame: false,
    transparent: true,
    resizable: false,
    hasShadow: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  return mainWindow
}

function createMiniWindow(): BrowserWindow {
  miniWindow = new BrowserWindow({
    width: 80,
    height: 120,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    x: 100,
    y: 100,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    miniWindow.loadURL(process.env.ELECTRON_RENDERER_URL + '#mini')
  } else {
    miniWindow.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'mini' })
  }

  miniWindow.on('closed', () => {
    miniWindow = null
  })

  miniWindow.hide()
  return miniWindow
}

function getLocale(): string {
  const settings = loadJSON('settings.json')
  return settings?.locale || 'en'
}

function setupTray(): void {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)

  const rebuildMenu = () => {
    const locale = getLocale()
    const isZh = locale === 'zh'

    const contextMenu = Menu.buildFromTemplate([
      {
        label: isZh ? '显示/隐藏计时器' : 'Show/Hide Timer',
        click: () => {
          if (mainWindow) {
            mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show()
          }
        }
      },
      { type: 'separator' },
      {
        label: isZh ? '退出' : 'Quit',
        click: () => {
          app.quit()
        }
      }
    ])

    tray!.setToolTip(isZh ? '番茄沙漏' : 'Pomodoro Hourglass')
    tray!.setContextMenu(contextMenu)
  }

  rebuildMenu()

  // Rebuild tray menu when settings change (locale)
  ipcMain.on('tray:rebuild', () => rebuildMenu())

  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show()
    }
  })
}

function setupIPC(): void {
  // Settings
  ipcMain.handle('settings:load', () => {
    return loadJSON('settings.json') || {
      soundEnabled: true,
      alwaysOnTop: false,
      theme: 'light'
    }
  })

  ipcMain.handle('settings:save', (_e, settings) => {
    saveJSON('settings.json', settings)
    if (mainWindow) {
      mainWindow.setAlwaysOnTop(settings.alwaysOnTop || false)
    }
  })

  // Pomodoro history
  ipcMain.handle('pomodoro:list', () => {
    return loadJSON('pomodoros.json') || []
  })

  ipcMain.handle('pomodoro:save', (_e, record) => {
    const records = loadJSON('pomodoros.json') || []
    records.push(record)
    saveJSON('pomodoros.json', records)
  })

  ipcMain.handle('pomodoro:stats', () => {
    const records = loadJSON('pomodoros.json') || []
    const now = new Date()
    const todayStr = now.toISOString().slice(0, 10)
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

    const completed = records.filter((r: any) => r.completed && r.mode === 'work')
    return {
      today: completed.filter((r: any) => r.date === todayStr).length,
      thisWeek: completed.filter((r: any) => r.date >= weekAgo).length,
      total: completed.length,
      records: records.slice(-50) // last 50 records
    }
  })

  // Window resize for compact/full mode
  ipcMain.handle('window:set-compact', () => {
    if (mainWindow) {
      mainWindow.setSize(COMPACT_SIZE.width, COMPACT_SIZE.height, true)
      mainWindow.setAlwaysOnTop(true)
    }
  })

  ipcMain.handle('window:set-full', () => {
    if (mainWindow) {
      mainWindow.setSize(FULL_SIZE.width, FULL_SIZE.height, true)
      mainWindow.setAlwaysOnTop(false)
    }
  })

  // Mini hourglass
  ipcMain.handle('mini:show', () => {
    if (miniWindow) miniWindow.show()
  })

  ipcMain.handle('mini:hide', () => {
    if (miniWindow) miniWindow.hide()
  })

  ipcMain.on('timer:sync', (_e, state) => {
    if (miniWindow && !miniWindow.isDestroyed()) {
      miniWindow.webContents.send('timer:sync', state)
    }
  })

  ipcMain.on('mini:click', () => {
    if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
    }
  })

  // Window dragging (manual, to allow click detection on compact mode)
  let dragStartPos: { x: number; y: number } | null = null

  ipcMain.on('window:start-drag', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (win) {
      const pos = win.getPosition()
      dragStartPos = { x: pos[0], y: pos[1] }
    }
  })

  ipcMain.on('window:drag-move', (e, dx: number, dy: number) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (win && dragStartPos) {
      win.setPosition(dragStartPos.x + dx, dragStartPos.y + dy)
    }
  })

  // Window control
  ipcMain.on('window:minimize', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    win?.minimize()
  })

  ipcMain.on('window:close', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    win?.close()
  })

  ipcMain.on('window:hide-to-tray', () => {
    mainWindow?.hide()
  })
}

app.whenReady().then(() => {
  setupIPC()
  createMainWindow()
  createMiniWindow()
  setupTray()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
