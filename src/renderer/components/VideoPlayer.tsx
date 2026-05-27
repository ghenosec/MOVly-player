import { useEffect, useRef } from 'react'
import { Maximize2, Pause, Play, Volume2 } from 'lucide-react'
import type { PlayerState, PlaybackSpeed } from '../../shared/types'
import { formatPlaybackTime } from '../lib/time'

interface VideoPlayerProps {
  state: PlayerState
  onTogglePlay: () => void
  onSeek: (seconds: number) => void
  onVolume: (volume: number) => void
  onSpeed: (speed: PlaybackSpeed) => void
  onFullscreen: () => void
}

const SPEEDS: PlaybackSpeed[] = [0.5, 1, 1.5, 2]

export function VideoPlayer({
  state,
  onTogglePlay,
  onSeek,
  onVolume,
  onSpeed,
  onFullscreen
}: VideoPlayerProps): JSX.Element {
  const videoSurfaceRef = useRef<HTMLDivElement | null>(null)
  const duration = Math.max(0, state.duration)
  const currentTime = Math.min(Math.max(0, state.currentTime), duration || 0)
  const isImage = state.mediaKind === 'image'

  useEffect(() => {
    if (state.mediaKind !== 'video') {
      window.movly.setVideoSurfaceBounds(null)
      return
    }

    const element = videoSurfaceRef.current

    if (!element) {
      window.movly.setVideoSurfaceBounds(null)
      return
    }

    let frameId = 0

    const reportBounds = (): void => {
      cancelAnimationFrame(frameId)
      frameId = requestAnimationFrame(() => {
        const rect = element.getBoundingClientRect()
        window.movly.setVideoSurfaceBounds({
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height
        })
      })
    }

    const observer = new ResizeObserver(reportBounds)
    observer.observe(element)
    window.addEventListener('resize', reportBounds)
    reportBounds()

    return () => {
      cancelAnimationFrame(frameId)
      observer.disconnect()
      window.removeEventListener('resize', reportBounds)
      window.movly.setVideoSurfaceBounds(null)
    }
  }, [state.filePath, state.mediaKind])

  return (
    <section className="relative flex min-h-0 flex-1 flex-col bg-black">
      <div
        ref={videoSurfaceRef}
        className="relative flex min-h-0 flex-1 items-center justify-center"
      >
        {isImage && state.imagePreviewDataUrl && (
          <img
            src={state.imagePreviewDataUrl}
            alt={state.fileName ?? 'Imagem HEIC'}
            className="h-full max-h-full w-full max-w-full object-contain"
            draggable={false}
          />
        )}
        {state.status === 'loading' && (
          <div className="rounded border border-white/10 bg-black/70 px-5 py-3 text-sm text-slate-200">
            Carregando midia...
          </div>
        )}
        {state.status === 'error' && (
          <div className="max-w-xl rounded border border-red-400/40 bg-red-950/80 p-5 text-sm text-red-100">
            {state.error}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-movly-border/70 bg-movly-bg px-5 pb-5 pt-4">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{state.fileName}</p>
            {isImage ? (
              <p className="text-xs text-slate-400">Imagem HEIC convertida para visualizacao</p>
            ) : (
              <p className="text-xs text-slate-400">
                {formatPlaybackTime(currentTime)} / {formatPlaybackTime(duration)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onFullscreen}
            className="grid h-10 w-10 shrink-0 place-items-center rounded border border-movly-border/70 bg-movly-blue/10 text-white transition hover:bg-movly-blue/20 focus:outline-none focus:ring-2 focus:ring-movly-accent"
            title="Tela cheia"
            aria-label="Tela cheia"
          >
            <Maximize2 className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {!isImage && (
          <input
            className="range w-full"
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onChange={(event) => onSeek(Number(event.currentTarget.value))}
            aria-label="Progresso do video"
          />
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          {!isImage && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onTogglePlay}
                className="grid h-12 w-12 place-items-center rounded bg-movly-accent text-movly-bg transition hover:bg-movly-accent-hover focus:outline-none focus:ring-2 focus:ring-movly-accent focus:ring-offset-2 focus:ring-offset-movly-bg"
                title={state.isPlaying ? 'Pausar' : 'Reproduzir'}
                aria-label={state.isPlaying ? 'Pausar' : 'Reproduzir'}
              >
                {state.isPlaying ? (
                  <Pause className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <Play className="h-6 w-6 translate-x-0.5" aria-hidden="true" />
                )}
              </button>

              <div className="flex items-center gap-2 text-slate-300">
                <Volume2 className="h-5 w-5" aria-hidden="true" />
                <input
                  className="range w-28"
                  type="range"
                  min={0}
                  max={100}
                  value={state.volume}
                  onChange={(event) => onVolume(Number(event.currentTarget.value))}
                  aria-label="Volume"
                />
              </div>
            </div>
          )}

          {!isImage && (
            <div className="flex items-center gap-2">
              {SPEEDS.map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => onSpeed(speed)}
                  className={[
                    'h-9 min-w-12 rounded border px-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-movly-accent',
                    state.speed === speed
                      ? 'border-movly-accent bg-movly-accent text-movly-bg'
                      : 'border-movly-border/70 bg-movly-blue/10 text-slate-200 hover:bg-movly-blue/20'
                  ].join(' ')}
                >
                  {speed}x
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
