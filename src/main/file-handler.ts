import { basename, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SUPPORTED_VIDEO_EXTENSIONS = [
  '.mov',
  '.mp4',
  '.m4v',
  '.hevc',
  '.h265',
  '.mkv',
  '.avi'
] as const

export const SUPPORTED_IMAGE_EXTENSIONS = [
  '.heic',
  '.heif'
] as const

export const SUPPORTED_MEDIA_EXTENSIONS = [
  ...SUPPORTED_VIDEO_EXTENSIONS,
  ...SUPPORTED_IMAGE_EXTENSIONS
] as const

const SUPPORTED_IMAGE_EXTENSION_SET = new Set<string>(SUPPORTED_IMAGE_EXTENSIONS)
const SUPPORTED_VIDEO_EXTENSION_SET = new Set<string>(SUPPORTED_VIDEO_EXTENSIONS)
const SUPPORTED_MEDIA_EXTENSION_SET = new Set<string>(SUPPORTED_MEDIA_EXTENSIONS)

export function cleanArgvPath(candidate: string): string {
  const cleaned = candidate.trim().replace(/^"(.*)"$/, '$1')

  if (/^file:\/\//i.test(cleaned)) {
    return fileURLToPath(cleaned)
  }

  return cleaned
}

export function isSupportedVideoPath(filePath: string): boolean {
  const extension = extname(cleanArgvPath(filePath)).toLowerCase()
  return SUPPORTED_VIDEO_EXTENSION_SET.has(extension)
}

export function isSupportedImagePath(filePath: string): boolean {
  const extension = extname(cleanArgvPath(filePath)).toLowerCase()
  return SUPPORTED_IMAGE_EXTENSION_SET.has(extension)
}

export function isSupportedMediaPath(filePath: string): boolean {
  const extension = extname(cleanArgvPath(filePath)).toLowerCase()
  return SUPPORTED_MEDIA_EXTENSION_SET.has(extension)
}

export function findMediaPathInArgv(argv: string[]): string | null {
  for (const rawArg of argv) {
    const arg = cleanArgvPath(rawArg)

    if (!arg || arg.startsWith('-')) {
      continue
    }

    if (isSupportedMediaPath(arg)) {
      return arg
    }
  }

  return null
}

export const findVideoPathInArgv = findMediaPathInArgv

export function getVideoFileName(filePath: string): string {
  return basename(cleanArgvPath(filePath))
}

export function getElectronDialogFilters(): Electron.FileFilter[] {
  return [
    {
      name: 'Midias suportadas',
      extensions: SUPPORTED_MEDIA_EXTENSIONS.map((extension) => extension.slice(1))
    },
    {
      name: 'Todos os arquivos',
      extensions: ['*']
    }
  ]
}
