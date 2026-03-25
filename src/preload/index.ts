import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  close: () => ipcRenderer.send('window:close'),
  hideToTray: () => ipcRenderer.send('window:hide-to-tray'),
  setCompact: () => ipcRenderer.invoke('window:set-compact'),
  setFull: () => ipcRenderer.invoke('window:set-full'),

  // Window dragging
  startDrag: () => ipcRenderer.send('window:start-drag'),
  dragMove: (dx: number, dy: number) => ipcRenderer.send('window:drag-move', dx, dy),

  // Settings
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (settings: any) => ipcRenderer.invoke('settings:save', settings),

  // Pomodoro history
  listPomodoros: () => ipcRenderer.invoke('pomodoro:list'),
  savePomodoro: (record: any) => ipcRenderer.invoke('pomodoro:save', record),
  getPomodoroStats: () => ipcRenderer.invoke('pomodoro:stats'),

  // Mini hourglass
  showMini: () => ipcRenderer.invoke('mini:show'),
  hideMini: () => ipcRenderer.invoke('mini:hide'),
  syncTimer: (state: any) => ipcRenderer.send('timer:sync', state),
  onTimerSync: (cb: (state: any) => void) => {
    ipcRenderer.on('timer:sync', (_e, state) => cb(state))
    return () => ipcRenderer.removeAllListeners('timer:sync')
  },
  miniClick: () => ipcRenderer.send('mini:click'),

  // Tray rebuild
  rebuildTray: () => ipcRenderer.send('tray:rebuild')
}

contextBridge.exposeInMainWorld('api', api)

declare global {
  interface Window {
    api: typeof api
  }
}
