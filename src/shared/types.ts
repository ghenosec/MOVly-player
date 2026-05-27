export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2

export type MediaKind = 'video' | 'image'

export interface PlayerState {
  status: PlayerStatus
  mediaKind: MediaKind | null
  filePath: string | null
  fileName: string | null
  imagePreviewDataUrl: string | null
  isPlaying: boolean
  currentTime: number
  duration: number
  volume: number
  speed: PlaybackSpeed
  error: string | null
}

export interface VideoSurfaceBounds {
  x: number
  y: number
  width: number
  height: number
}

export type PlayerCommand =
  | { type: 'toggle-play' }
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'seek'; seconds: number }
  | { type: 'set-volume'; volume: number }
  | { type: 'set-speed'; speed: PlaybackSpeed }
  | { type: 'toggle-fullscreen' }

export type OpenVideoResult =
  | { ok: true; path: string }
  | { ok: false; error: string }

export interface ConversionProgress {
  id: string
  inputPath: string
  outputPath: string | null
  percent: number
  stage: 'waiting' | 'running' | 'completed' | 'failed'
  message: string
}

export type ConversionResult =
  | { ok: true; outputPath: string }
  | { ok: false; error: string }

export type Unsubscribe = () => void

export interface MovlyApi {
  selectVideo: () => Promise<OpenVideoResult | null>
  openVideo: (path: string) => Promise<OpenVideoResult>
  getPlayerState: () => Promise<PlayerState | null>
  sendPlayerCommand: (command: PlayerCommand) => Promise<void>
  setVideoSurfaceBounds: (bounds: VideoSurfaceBounds | null) => void
  startConversion: (inputPath: string) => Promise<ConversionResult>
  onPlayerState: (callback: (state: PlayerState) => void) => Unsubscribe
  onConversionProgress: (callback: (progress: ConversionProgress) => void) => Unsubscribe
}
