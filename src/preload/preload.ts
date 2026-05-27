import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/ipc'
import type {
  ConversionProgress,
  ConversionResult,
  MovlyApi,
  OpenVideoResult,
  PlayerCommand,
  PlayerState,
  VideoSurfaceBounds
} from '../shared/types'

const api: MovlyApi = {
  selectVideo: () => ipcRenderer.invoke(IPC.SELECT_VIDEO) as Promise<OpenVideoResult | null>,
  openVideo: (path: string) => ipcRenderer.invoke(IPC.OPEN_VIDEO, path) as Promise<OpenVideoResult>,
  getPlayerState: () => ipcRenderer.invoke(IPC.GET_PLAYER_STATE) as Promise<PlayerState | null>,
  sendPlayerCommand: (command: PlayerCommand) =>
    ipcRenderer.invoke(IPC.PLAYER_COMMAND, command) as Promise<void>,
  setVideoSurfaceBounds: (bounds: VideoSurfaceBounds | null) => {
    ipcRenderer.send(IPC.VIDEO_SURFACE_BOUNDS, bounds)
  },
  startConversion: (inputPath: string) =>
    ipcRenderer.invoke(IPC.CONVERT_VIDEO, inputPath) as Promise<ConversionResult>,
  onPlayerState: (callback: (state: PlayerState) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: PlayerState): void => callback(state)
    ipcRenderer.on(IPC.PLAYER_STATE, listener)
    return () => ipcRenderer.removeListener(IPC.PLAYER_STATE, listener)
  },
  onConversionProgress: (callback: (progress: ConversionProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: ConversionProgress): void =>
      callback(progress)
    ipcRenderer.on(IPC.CONVERSION_PROGRESS, listener)
    return () => ipcRenderer.removeListener(IPC.CONVERSION_PROGRESS, listener)
  }
}

contextBridge.exposeInMainWorld('movly', api)
