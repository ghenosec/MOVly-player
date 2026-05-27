import type { ChildProcess } from 'node:child_process'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import net from 'node:net'
import type { BrowserWindow } from 'electron'
import type { PlaybackSpeed, PlayerCommand, PlayerState } from '../shared/types'
import { getVideoFileName } from './file-handler'
import { missingBinaryMessage, resolveMpvPath } from './binaries'
import type { MpvVideoSurface } from './video-surface'

type PendingRequest = {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  timeout: NodeJS.Timeout
}

type MpvMessage = {
  event?: string
  request_id?: number
  error?: string
  data?: unknown
  name?: string
  reason?: string
}

const OBSERVED_PROPERTIES = ['pause', 'time-pos', 'duration', 'volume', 'speed', 'path'] as const

const DEFAULT_STATE: PlayerState = {
  status: 'idle',
  mediaKind: null,
  filePath: null,
  fileName: null,
  imagePreviewDataUrl: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 80,
  speed: 1,
  error: null
}

function finiteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function playbackSpeed(value: unknown): PlaybackSpeed {
  if (value === 0.5 || value === 1 || value === 1.5 || value === 2) {
    return value
  }

  return 1
}

function createIpcPath(): string {
  if (process.platform === 'win32') {
    return `\\\\.\\pipe\\movly-player-${process.pid}-${Date.now()}`
  }

  return join(tmpdir(), `movly-player-${process.pid}-${Date.now()}.sock`)
}

export function getWindowHandleId(handle: Buffer): string {
  if (handle.byteLength >= 8) {
    return handle.readBigUInt64LE(0).toString()
  }

  return handle.readUInt32LE(0).toString()
}

export class MpvController {
  private process: ChildProcess | null = null
  private socket: net.Socket | null = null
  private ipcPath: string | null = null
  private outputBuffer = ''
  private requestId = 1
  private pendingRequests = new Map<number, PendingRequest>()
  private state: PlayerState = { ...DEFAULT_STATE }
  private connecting: Promise<void> | null = null
  private suppressNextExitState = false

  constructor(
    private readonly window: BrowserWindow,
    private readonly videoSurface: MpvVideoSurface,
    private readonly onState: (state: PlayerState) => void
  ) {}

  getState(): PlayerState {
    return { ...this.state }
  }

  async loadFile(filePath: string): Promise<void> {
    this.updateState({
      status: 'loading',
      filePath,
      fileName: getVideoFileName(filePath),
      mediaKind: 'video',
      imagePreviewDataUrl: null,
      currentTime: 0,
      duration: 0,
      error: null
    })

    await this.ensureStarted()
    await this.command(['loadfile', filePath, 'replace'])
    await this.command(['set_property', 'pause', false]).catch(() => undefined)
  }

  loadImage(filePath: string, imagePreviewDataUrl: string): void {
    this.stopEngineForStaticMedia()
    this.updateState({
      status: 'paused',
      mediaKind: 'image',
      filePath,
      fileName: getVideoFileName(filePath),
      imagePreviewDataUrl,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      error: null
    })
  }

  async handleCommand(command: PlayerCommand): Promise<void> {
    if (command.type === 'toggle-fullscreen') {
      this.window.setFullScreen(!this.window.isFullScreen())
      return
    }

    await this.ensureStarted()

    switch (command.type) {
      case 'toggle-play':
        await this.command(['cycle', 'pause'])
        break
      case 'play':
        await this.command(['set_property', 'pause', false])
        break
      case 'pause':
        await this.command(['set_property', 'pause', true])
        break
      case 'seek':
        await this.command(['set_property', 'time-pos', Math.max(0, command.seconds)])
        break
      case 'set-volume':
        await this.command(['set_property', 'volume', Math.max(0, Math.min(100, command.volume))])
        break
      case 'set-speed':
        await this.command(['set_property', 'speed', command.speed])
        break
    }
  }

  destroy(): void {
    for (const request of this.pendingRequests.values()) {
      clearTimeout(request.timeout)
      request.reject(new Error('mpv foi encerrado.'))
    }

    this.pendingRequests.clear()
    this.socket?.destroy()
    this.socket = null
    this.videoSurface.hide()

    if (this.process && !this.process.killed) {
      this.process.kill()
    }

    this.process = null
    this.connecting = null
  }

  private async ensureStarted(): Promise<void> {
    if (this.socket && !this.socket.destroyed) {
      return
    }

    if (this.connecting) {
      return this.connecting
    }

    const mpvPath = resolveMpvPath()

    if (!mpvPath) {
      const message = missingBinaryMessage('mpv')
      this.updateState({ status: 'error', isPlaying: false, error: message })
      throw new Error(message)
    }

    this.ipcPath = createIpcPath()
    const args = [
      '--no-config',
      '--no-terminal',
      '--idle=yes',
      '--force-window=yes',
      '--keep-open=yes',
      '--osc=no',
      '--input-default-bindings=no',
      '--input-vo-keyboard=no',
      '--hr-seek=yes',
      '--volume=80',
      `--wid=${getWindowHandleId(this.videoSurface.getNativeWindowHandle())}`,
      `--input-ipc-server=${this.ipcPath}`
    ]

    const mpvProcess = spawn(mpvPath, args, {
      windowsHide: true,
      stdio: ['ignore', 'ignore', 'pipe']
    })
    this.process = mpvProcess

    mpvProcess.stderr?.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8')
      if (text.toLowerCase().includes('error')) {
        this.updateState({ error: 'O mpv reportou uma falha ao ler o video.' })
      }
    })

    mpvProcess.on('error', (error) => {
      this.updateState({
        status: 'error',
        isPlaying: false,
        error: `Nao consegui iniciar o mpv: ${error.message}`
      })
    })

    mpvProcess.on('exit', () => {
      this.socket?.destroy()
      this.socket = null
      this.process = null
      this.connecting = null

      if (this.suppressNextExitState) {
        this.suppressNextExitState = false
        return
      }

      this.updateState({ status: 'idle', isPlaying: false })
    })

    this.connecting = this.connectToIpc().then(async () => {
      for (const property of OBSERVED_PROPERTIES) {
        await this.command(['observe_property', this.requestId, property]).catch(() => undefined)
      }
    })

    return this.connecting
  }

  private connectToIpc(): Promise<void> {
    return new Promise((resolve, reject) => {
      let attempts = 0

      const tryConnect = (): void => {
        if (!this.ipcPath) {
          reject(new Error('Caminho IPC do mpv nao foi criado.'))
          return
        }

        const socket = net.createConnection(this.ipcPath)

        socket.once('connect', () => {
          socket.setEncoding('utf8')
          socket.on('data', (chunk) => this.handleSocketData(String(chunk)))
          socket.on('close', () => {
            this.socket = null
          })
          this.socket = socket
          resolve()
        })

        socket.once('error', () => {
          socket.destroy()
          attempts += 1

          if (attempts > 80) {
            reject(new Error('Nao consegui conectar ao IPC do mpv.'))
            return
          }

          setTimeout(tryConnect, 100)
        })
      }

      tryConnect()
    })
  }

  private command(command: unknown[]): Promise<unknown> {
    if (!this.socket || this.socket.destroyed) {
      return Promise.reject(new Error('mpv nao esta pronto.'))
    }

    const requestId = this.requestId++
    const payload = JSON.stringify({ command, request_id: requestId }) + '\n'

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(requestId)
        reject(new Error('mpv demorou para responder.'))
      }, 5000)

      this.pendingRequests.set(requestId, { resolve, reject, timeout })
      this.socket?.write(payload, 'utf8')
    })
  }

  private handleSocketData(chunk: string): void {
    this.outputBuffer += chunk

    let newlineIndex = this.outputBuffer.indexOf('\n')

    while (newlineIndex >= 0) {
      const line = this.outputBuffer.slice(0, newlineIndex).trim()
      this.outputBuffer = this.outputBuffer.slice(newlineIndex + 1)

      if (line) {
        this.handleMessage(line)
      }

      newlineIndex = this.outputBuffer.indexOf('\n')
    }
  }

  private handleMessage(line: string): void {
    let message: MpvMessage

    try {
      message = JSON.parse(line) as MpvMessage
    } catch {
      return
    }

    if (message.request_id && this.pendingRequests.has(message.request_id)) {
      const request = this.pendingRequests.get(message.request_id)
      this.pendingRequests.delete(message.request_id)

      if (request) {
        clearTimeout(request.timeout)

        if (message.error && message.error !== 'success') {
          request.reject(new Error(`mpv retornou erro: ${message.error}`))
        } else {
          request.resolve(message.data)
        }
      }
    }

    if (message.event === 'property-change') {
      this.handlePropertyChange(message.name, message.data)
    }

    if (message.event === 'file-loaded') {
      this.videoSurface.show()
      this.updateState({ status: 'playing', isPlaying: true, error: null })
    }

    if (message.event === 'end-file' && message.reason === 'error') {
      this.videoSurface.hide()
      this.updateState({
        status: 'error',
        isPlaying: false,
        error: 'Nao consegui abrir este video. Tente converter para MP4 compativel.'
      })
    }

    if (message.event === 'end-file' && message.reason === 'eof') {
      this.updateState({ status: 'paused', isPlaying: false, currentTime: this.state.duration })
    }
  }

  private handlePropertyChange(name: string | undefined, data: unknown): void {
    switch (name) {
      case 'pause': {
        const paused = Boolean(data)
        this.updateState({
          isPlaying: !paused,
          status: this.state.filePath ? (paused ? 'paused' : 'playing') : 'idle'
        })
        break
      }
      case 'time-pos':
        this.updateState({ currentTime: finiteNumber(data, this.state.currentTime) })
        break
      case 'duration':
        this.updateState({ duration: finiteNumber(data, this.state.duration) })
        break
      case 'volume':
        this.updateState({ volume: finiteNumber(data, this.state.volume) })
        break
      case 'speed':
        this.updateState({ speed: playbackSpeed(data) })
        break
      case 'path':
        if (typeof data === 'string') {
          this.updateState({ filePath: data, fileName: getVideoFileName(data) })
        }
        break
    }
  }

  private updateState(nextState: Partial<PlayerState>): void {
    this.state = { ...this.state, ...nextState }
    this.onState(this.getState())
  }

  private stopEngineForStaticMedia(): void {
    for (const request of this.pendingRequests.values()) {
      clearTimeout(request.timeout)
      request.reject(new Error('mpv foi interrompido para abrir uma imagem.'))
    }

    this.pendingRequests.clear()
    this.socket?.destroy()
    this.socket = null
    this.connecting = null
    this.videoSurface.hide()

    if (this.process && !this.process.killed) {
      this.suppressNextExitState = true
      this.process.kill()
    }

    this.process = null
  }
}
