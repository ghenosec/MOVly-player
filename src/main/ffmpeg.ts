import { spawn } from 'node:child_process'
import { basename, dirname, extname, join } from 'node:path'
import { BrowserWindow, dialog } from 'electron'
import type { ConversionProgress, ConversionResult } from '../shared/types'
import { missingBinaryMessage, resolveFfmpegPath } from './binaries'
import {
  calculateFfmpegProgress,
  parseFfmpegDurationSeconds,
  parseFfmpegTimeSeconds
} from './ffmpeg-progress'

type ProgressEmitter = (progress: ConversionProgress) => void

function compatibleOutputPath(inputPath: string): string {
  const extension = extname(inputPath)
  const fileName = basename(inputPath, extension)
  return join(dirname(inputPath), `${fileName}-movly-h264.mp4`)
}

export async function convertToCompatibleMp4(
  parentWindow: BrowserWindow,
  inputPath: string,
  emitProgress: ProgressEmitter
): Promise<ConversionResult> {
  const ffmpegPath = resolveFfmpegPath()
  const conversionId = `${Date.now()}-${Math.random().toString(16).slice(2)}`

  if (!ffmpegPath) {
    return { ok: false, error: missingBinaryMessage('ffmpeg') }
  }

  const saveResult = await dialog.showSaveDialog(parentWindow, {
    title: 'Salvar MP4 compativel',
    defaultPath: compatibleOutputPath(inputPath),
    filters: [
      {
        name: 'MP4 H.264',
        extensions: ['mp4']
      }
    ]
  })

  if (saveResult.canceled || !saveResult.filePath) {
    return { ok: false, error: 'Conversao cancelada.' }
  }

  const outputPath = saveResult.filePath

  emitProgress({
    id: conversionId,
    inputPath,
    outputPath,
    percent: 0,
    stage: 'running',
    message: 'Preparando conversao...'
  })

  return new Promise<ConversionResult>((resolve) => {
    let durationSeconds = 0

    const ffmpeg = spawn(
      ffmpegPath,
      [
        '-y',
        '-i',
        inputPath,
        '-map',
        '0:v:0',
        '-map',
        '0:a?',
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '192k',
        '-movflags',
        '+faststart',
        outputPath
      ],
      {
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'pipe']
      }
    )

    ffmpeg.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8')
      durationSeconds = durationSeconds || parseFfmpegDurationSeconds(text)
      const currentSeconds = parseFfmpegTimeSeconds(text)
      const percent = calculateFfmpegProgress(currentSeconds, durationSeconds)

      emitProgress({
        id: conversionId,
        inputPath,
        outputPath,
        percent,
        stage: 'running',
        message: percent > 0 ? `Convertendo... ${percent}%` : 'Convertendo...'
      })
    })

    ffmpeg.on('error', (error) => {
      emitProgress({
        id: conversionId,
        inputPath,
        outputPath,
        percent: 0,
        stage: 'failed',
        message: `Falha ao iniciar FFmpeg: ${error.message}`
      })
      resolve({ ok: false, error: error.message })
    })

    ffmpeg.on('exit', (code) => {
      if (code === 0) {
        emitProgress({
          id: conversionId,
          inputPath,
          outputPath,
          percent: 100,
          stage: 'completed',
          message: 'Conversao concluida.'
        })
        resolve({ ok: true, outputPath })
        return
      }

      const message = 'Nao consegui converter este video com o FFmpeg.'
      emitProgress({
        id: conversionId,
        inputPath,
        outputPath,
        percent: 0,
        stage: 'failed',
        message
      })
      resolve({ ok: false, error: message })
    })
  })
}
