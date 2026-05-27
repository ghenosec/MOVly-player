import { useState } from 'react'
import { FileVideo, Upload } from 'lucide-react'

interface FileDropzoneProps {
  onSelectVideo: () => void
  onOpenPath: (path: string) => void
  onError: (message: string) => void
}

type ElectronFile = File & {
  path?: string
}

export function FileDropzone({
  onSelectVideo,
  onOpenPath,
  onError
}: FileDropzoneProps): JSX.Element {
  const [isDragging, setIsDragging] = useState(false)

  function handleDrop(event: React.DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    setIsDragging(false)

    const file = event.dataTransfer.files.item(0) as ElectronFile | null

    if (!file?.path) {
      onError('Nao consegui ler o caminho do arquivo arrastado.')
      return
    }

    onOpenPath(file.path)
  }

  return (
    <section className="flex flex-1 items-center justify-center p-6">
      <div
        onDrop={handleDrop}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        className={[
          'flex min-h-[360px] w-full max-w-3xl flex-col items-center justify-center border border-dashed p-8 text-center transition',
          isDragging
            ? 'border-movly-accent bg-movly-accent/10'
            : 'border-movly-border/70 bg-movly-panel/45'
        ].join(' ')}
      >
        <div className="grid h-20 w-20 place-items-center rounded bg-movly-blue/15 text-movly-accent">
          <FileVideo className="h-10 w-10" aria-hidden="true" />
        </div>
        <h2 className="mt-6 text-2xl font-semibold text-white">Abra um video do iPhone</h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
          Arraste um arquivo MOV, MP4, M4V, HEVC, H265, MKV, AVI, HEIC ou HEIF para esta area.
        </p>
        <button
          type="button"
          onClick={onSelectVideo}
          className="mt-8 inline-flex h-12 items-center gap-3 rounded bg-movly-accent px-6 text-base font-semibold text-movly-bg transition hover:bg-movly-accent-hover focus:outline-none focus:ring-2 focus:ring-movly-accent focus:ring-offset-2 focus:ring-offset-movly-bg"
        >
          <Upload className="h-5 w-5" aria-hidden="true" />
          Selecionar video
        </button>
      </div>
    </section>
  )
}
