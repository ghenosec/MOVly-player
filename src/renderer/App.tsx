import { useEffect, useMemo, useState } from 'react'
import type {
  ConversionProgress,
  PlaybackSpeed,
  PlayerCommand,
  PlayerState
} from '../shared/types'
import { ConversionPanel } from './components/ConversionPanel'
import { FileDropzone } from './components/FileDropzone'
import { Header } from './components/Header'
import { VideoPlayer } from './components/VideoPlayer'

const INITIAL_PLAYER_STATE: PlayerState = {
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

function statusLabel(state: PlayerState): string {
  if (state.status === 'playing') {
    return 'Reproduzindo'
  }

  if (state.status === 'paused') {
    if (state.mediaKind === 'image') {
      return 'Visualizando foto HEIC'
    }

    return 'Pausado'
  }

  if (state.status === 'loading') {
    return 'Abrindo video'
  }

  if (state.status === 'error') {
    return 'Erro ao abrir'
  }

  return 'Pronto para abrir videos MOV/HEVC e fotos HEIC'
}

export default function App(): JSX.Element {
  const [playerState, setPlayerState] = useState<PlayerState>(INITIAL_PLAYER_STATE)
  const [conversionProgress, setConversionProgress] = useState<ConversionProgress | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    const unsubscribePlayer = window.movly.onPlayerState((state) => {
      setPlayerState(state)
      if (state.error) {
        setNotice(state.error)
      }
    })

    const unsubscribeConversion = window.movly.onConversionProgress((progress) => {
      setConversionProgress(progress)
      setNotice(progress.message)
    })

    void window.movly.getPlayerState().then((state) => {
      if (isMounted && state) {
        setPlayerState(state)
      }
    })

    return () => {
      isMounted = false
      unsubscribePlayer()
      unsubscribeConversion()
    }
  }, [])

  const hasMedia = Boolean(playerState.filePath)
  const label = useMemo(() => statusLabel(playerState), [playerState])

  async function selectVideo(): Promise<void> {
    setNotice(null)
    const result = await window.movly.selectVideo()

    if (result && !result.ok) {
      setNotice(result.error)
    }
  }

  async function openPath(path: string): Promise<void> {
    setNotice(null)
    const result = await window.movly.openVideo(path)

    if (!result.ok) {
      setNotice(result.error)
    }
  }

  async function sendCommand(command: PlayerCommand): Promise<void> {
    try {
      await window.movly.sendPlayerCommand(command)
    } catch {
      setNotice('Nao consegui enviar o comando ao player.')
    }
  }

  async function convertCurrentVideo(): Promise<void> {
    if (!playerState.filePath) {
      return
    }

    setNotice(null)
    const result = await window.movly.startConversion(playerState.filePath)

    if (!result.ok && result.error !== 'Conversao cancelada.') {
      setNotice(result.error)
    }
  }

  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-movly-bg text-slate-100">
      <Header statusLabel={label} onSelectVideo={selectVideo} />

      {notice && (
        <div className="border-b border-movly-warm/30 bg-movly-warm/10 px-5 py-3 text-sm text-movly-warm">
          {notice}
        </div>
      )}

      {hasMedia ? (
        <VideoPlayer
          state={playerState}
          onTogglePlay={() => sendCommand({ type: 'toggle-play' })}
          onSeek={(seconds) => sendCommand({ type: 'seek', seconds })}
          onVolume={(volume) => sendCommand({ type: 'set-volume', volume })}
          onSpeed={(speed: PlaybackSpeed) => sendCommand({ type: 'set-speed', speed })}
          onFullscreen={() => sendCommand({ type: 'toggle-fullscreen' })}
        />
      ) : (
        <FileDropzone onSelectVideo={selectVideo} onOpenPath={openPath} onError={setNotice} />
      )}

      <ConversionPanel
        filePath={playerState.mediaKind === 'video' ? playerState.filePath : null}
        progress={conversionProgress}
        onConvert={convertCurrentVideo}
      />
    </div>
  )
}
