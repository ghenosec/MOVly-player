import { FolderOpen } from 'lucide-react'
import movlyIcon from '../assets/movly-icon.png'

interface HeaderProps {
  statusLabel: string
  onSelectVideo: () => void
}

export function Header({ statusLabel, onSelectVideo }: HeaderProps): JSX.Element {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-movly-border/70 bg-movly-bg/80 px-5 backdrop-blur">
      <div className="flex items-center gap-3">
        <img
          src={movlyIcon}
          alt=""
          className="h-10 w-10 rounded shadow-lg shadow-movly-violet/25"
          draggable={false}
        />
        <div>
          <h1 className="text-lg font-semibold tracking-normal text-white">MOVly Player</h1>
          <p className="text-xs text-slate-400">{statusLabel}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onSelectVideo}
        className="inline-flex h-10 items-center gap-2 rounded bg-movly-accent px-4 text-sm font-semibold text-movly-bg transition hover:bg-movly-accent-hover focus:outline-none focus:ring-2 focus:ring-movly-accent focus:ring-offset-2 focus:ring-offset-movly-bg"
      >
        <FolderOpen className="h-4 w-4" aria-hidden="true" />
        Selecionar video
      </button>
    </header>
  )
}
