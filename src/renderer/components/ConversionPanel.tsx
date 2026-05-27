import { RefreshCcw } from 'lucide-react'
import type { ConversionProgress } from '../../shared/types'

interface ConversionPanelProps {
  filePath: string | null
  progress: ConversionProgress | null
  onConvert: () => void
}

export function ConversionPanel({
  filePath,
  progress,
  onConvert
}: ConversionPanelProps): JSX.Element | null {
  if (!filePath) {
    return null
  }

  const isRunning = progress?.stage === 'running'
  const percent = progress?.percent ?? 0

  return (
    <aside className="border-t border-movly-border/70 bg-movly-panel/95 px-5 py-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white">MP4 compativel</p>
          <p className="truncate text-xs text-slate-400">
            {progress?.message ?? 'Converte para H.264 com audio AAC.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onConvert}
          disabled={isRunning}
          className="inline-flex h-10 items-center justify-center gap-2 rounded border border-movly-border/70 bg-movly-blue/10 px-4 text-sm font-semibold text-white transition hover:bg-movly-blue/20 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-movly-accent"
        >
          <RefreshCcw className={['h-4 w-4', isRunning ? 'animate-spin' : ''].join(' ')} />
          Converter para MP4 compativel
        </button>
      </div>

      {progress && (
        <div className="mt-4 h-2 overflow-hidden rounded bg-movly-blue/15">
          <div
            className="h-full bg-movly-accent transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </aside>
  )
}
