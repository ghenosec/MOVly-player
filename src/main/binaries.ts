import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'

function executableName(name: string): string {
  return process.platform === 'win32' ? `${name}.exe` : name
}

function findOnPath(name: string): string | null {
  const lookupCommand = process.platform === 'win32' ? 'where.exe' : 'which'
  const result = spawnSync(lookupCommand, [name], {
    encoding: 'utf8',
    windowsHide: true
  })

  if (result.status !== 0 || !result.stdout) {
    return null
  }

  return result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean) ?? null
}

function resolveBinary(name: string): string | null {
  const executable = executableName(name)
  const appPath = app.isReady() ? app.getAppPath() : process.cwd()

  const candidates = [
    join(process.resourcesPath, 'bin', name, executable),
    join(process.resourcesPath, 'bin', executable),
    join(appPath, 'resources', 'bin', name, executable),
    join(appPath, 'resources', 'bin', executable),
    join(process.cwd(), 'resources', 'bin', name, executable),
    join(process.cwd(), 'resources', 'bin', executable)
  ]

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate
    }
  }

  return findOnPath(executable)
}

export function resolveMpvPath(): string | null {
  return resolveBinary('mpv')
}

export function resolveFfmpegPath(): string | null {
  return resolveBinary('ffmpeg')
}

export function missingBinaryMessage(name: 'mpv' | 'ffmpeg'): string {
  const folder = name === 'mpv' ? 'resources/bin/mpv/mpv.exe' : 'resources/bin/ffmpeg/ffmpeg.exe'
  return `Nao encontrei o ${name}. Em desenvolvimento, rode "npm run prepare:binaries" para baixar automaticamente para ${folder}. Se voce instalou o app, reinstale usando o instalador gerado apos esse preparo.`
}
