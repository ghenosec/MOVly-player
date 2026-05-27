import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { missingBinaryMessage, resolveFfmpegPath } from './binaries'

export function pngBufferToDataUrl(buffer: Buffer): string {
  return `data:image/png;base64,${buffer.toString('base64')}`
}

export function buildHeicPreviewArgs(inputPath: string, outputPath: string): string[] {
  return ['-y', '-i', inputPath, '-frames:v', '1', outputPath]
}

export async function createHeicPreviewDataUrl(inputPath: string): Promise<string> {
  const ffmpegPath = resolveFfmpegPath()

  if (!ffmpegPath) {
    throw new Error(missingBinaryMessage('ffmpeg'))
  }

  const previewDir = join(tmpdir(), 'movly-player-previews')
  const outputPath = join(previewDir, `${randomUUID()}.png`)
  await mkdir(previewDir, { recursive: true })

  try {
    await runFfmpeg(ffmpegPath, buildHeicPreviewArgs(inputPath, outputPath))
    const png = await readFile(outputPath)
    return pngBufferToDataUrl(png)
  } finally {
    await rm(outputPath, { force: true }).catch(() => undefined)
  }
}

function runFfmpeg(ffmpegPath: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    let stderr = ''
    const ffmpeg = spawn(ffmpegPath, args, {
      windowsHide: true,
      stdio: ['ignore', 'ignore', 'pipe']
    })

    ffmpeg.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8')
    })

    ffmpeg.on('error', reject)
    ffmpeg.on('exit', (code) => {
      if (code === 0) {
        resolve()
        return
      }

      reject(new Error(stderr.trim() || 'Nao consegui preparar a imagem HEIC para visualizacao.'))
    })
  })
}
