import { app, BrowserWindow, dialog, ipcMain, Menu } from 'electron'
import { join } from 'node:path'
import { IPC } from '../shared/ipc'
import type {
  ConversionProgress,
  OpenVideoResult,
  PlayerCommand,
  VideoSurfaceBounds
} from '../shared/types'
import {
  findMediaPathInArgv,
  getElectronDialogFilters,
  isSupportedImagePath,
  isSupportedMediaPath
} from './file-handler'
import { convertToCompatibleMp4 } from './ffmpeg'
import { createHeicPreviewDataUrl } from './image-preview'
import { MpvController } from './mpv'
import { VideoSurfaceController } from './video-surface'

let mainWindow: BrowserWindow | null = null
let player: MpvController | null = null
let videoSurface: VideoSurfaceController | null = null
const queuedFiles: string[] = []
let rendererReady = false

const initialVideoPath = findMediaPathInArgv(process.argv)
const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  app.quit()
}

function sendConversionProgress(progress: ConversionProgress): void {
  mainWindow?.webContents.send(IPC.CONVERSION_PROGRESS, progress)
}

function getAppIconPath(): string {
  if (app.isPackaged) {
    return join(process.resourcesPath, 'icon.ico')
  }

  return join(process.cwd(), 'build', 'icon.ico')
}

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1120,
    height: 720,
    minWidth: 880,
    minHeight: 560,
    title: 'MOVly Player',
    backgroundColor: '#080b10',
    show: false,
    autoHideMenuBar: true,
    icon: getAppIconPath(),
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  window.setMenuBarVisibility(false)

  window.once('ready-to-show', () => {
    window.show()
  })

  window.webContents.once('did-finish-load', () => {
    rendererReady = true
    void flushQueuedFiles()
  })

  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return window
}

async function openVideoFile(filePath: string): Promise<OpenVideoResult> {
  if (!isSupportedMediaPath(filePath)) {
    return {
      ok: false,
      error: 'Este formato de arquivo nao esta na lista de midias suportadas pelo MOVly Player.'
    }
  }

  if (!mainWindow || !player) {
    queuedFiles.push(filePath)
    return { ok: true, path: filePath }
  }

  mainWindow.show()
  mainWindow.focus()

  try {
    if (isSupportedImagePath(filePath)) {
      const imagePreviewDataUrl = await createHeicPreviewDataUrl(filePath)
      player.loadImage(filePath, imagePreviewDataUrl)
    } else {
      await player.loadFile(filePath)
    }

    return { ok: true, path: filePath }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Nao consegui abrir esta midia.'
    await dialog.showMessageBox(mainWindow, {
      type: 'error',
      title: 'Nao foi possivel abrir a midia',
      message,
      detail: 'Confira se os binarios do mpv e do FFmpeg foram empacotados corretamente.'
    })
    return { ok: false, error: message }
  }
}

async function flushQueuedFiles(): Promise<void> {
  if (!mainWindow || !player || !rendererReady) {
    return
  }

  while (queuedFiles.length > 0) {
    const filePath = queuedFiles.shift()

    if (filePath) {
      await openVideoFile(filePath)
    }
  }
}

function queueOrOpenFile(filePath: string | null): void {
  if (!filePath) {
    return
  }

  if (!mainWindow || !player || !rendererReady) {
    queuedFiles.push(filePath)
    return
  }

  void openVideoFile(filePath)
}

function registerIpcHandlers(): void {
  ipcMain.handle(IPC.SELECT_VIDEO, async () => {
    if (!mainWindow) {
      return null
    }

    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Selecionar video',
      properties: ['openFile'],
      filters: getElectronDialogFilters()
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    return openVideoFile(result.filePaths[0])
  })

  ipcMain.handle(IPC.OPEN_VIDEO, async (_event, filePath: unknown) => {
    if (typeof filePath !== 'string') {
      return { ok: false, error: 'Caminho de video invalido.' } satisfies OpenVideoResult
    }

    return openVideoFile(filePath)
  })

  ipcMain.handle(IPC.GET_PLAYER_STATE, () => player?.getState() ?? null)

  ipcMain.handle(IPC.PLAYER_COMMAND, async (_event, command: PlayerCommand) => {
    if (!player) {
      return
    }

    await player.handleCommand(command)
  })

  ipcMain.on(IPC.VIDEO_SURFACE_BOUNDS, (_event, bounds: unknown) => {
    if (!videoSurface) {
      return
    }

    if (bounds === null) {
      videoSurface.setRendererBounds(null)
      return
    }

    if (
      typeof bounds === 'object' &&
      bounds !== null &&
      'x' in bounds &&
      'y' in bounds &&
      'width' in bounds &&
      'height' in bounds
    ) {
      videoSurface.setRendererBounds(bounds as VideoSurfaceBounds)
    }
  })

  ipcMain.handle(IPC.CONVERT_VIDEO, async (_event, inputPath: unknown) => {
    if (!mainWindow || typeof inputPath !== 'string') {
      return { ok: false, error: 'Caminho de video invalido.' }
    }

    return convertToCompatibleMp4(mainWindow, inputPath, sendConversionProgress)
  })
}

app.on('second-instance', (_event, argv) => {
  queueOrOpenFile(findMediaPathInArgv(argv))
})

app.on('open-file', (event, filePath) => {
  event.preventDefault()
  queueOrOpenFile(filePath)
})

app.whenReady().then(async () => {
  app.setAppUserModelId('com.movly.player')
  Menu.setApplicationMenu(null)
  mainWindow = createWindow()
  videoSurface = new VideoSurfaceController(mainWindow)
  player = new MpvController(mainWindow, videoSurface, (state) => {
    mainWindow?.webContents.send(IPC.PLAYER_STATE, state)
  })

  registerIpcHandlers()

  mainWindow.on('closed', () => {
    player?.destroy()
    videoSurface?.destroy()
    player = null
    videoSurface = null
    mainWindow = null
    rendererReady = false
  })

  queueOrOpenFile(initialVideoPath)
})

app.on('window-all-closed', () => {
  app.quit()
})
