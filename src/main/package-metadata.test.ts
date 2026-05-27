import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const packageJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')
) as {
  build: {
    extraResources: Array<{
      filter: string[]
      from: string
      to: string
    }>
    fileAssociations: Array<{
      description: string
      name: string
    }>
    win: {
      artifactName: string
    }
    nsis: {
      shortcutName: string
      uninstallDisplayName: string
    }
    productName: string
  }
}

describe('package metadata', () => {
  it('uses only the app name in Windows installer and shortcut labels', () => {
    expect(packageJson.build.productName).toBe('MOVly Player')
    expect(packageJson.build.nsis.shortcutName).toBe('MOVly Player')
    expect(packageJson.build.nsis.uninstallDisplayName).toBe('MOVly Player')
    expect(packageJson.build.fileAssociations[0].name).toBe('MOVly Player')
    expect(packageJson.build.fileAssociations[0].description).toBe('MOVly Player')
    expect(packageJson.build.win.artifactName).toBe('${productName}.${ext}')
  })

  it('does not package mpv documentation or installer helper files', () => {
    const binResource = packageJson.build.extraResources.find(
      (resource) => resource.from === 'resources/bin'
    )

    expect(binResource?.filter).toEqual(
      expect.arrayContaining([
        'mpv/*.dll',
        'mpv/*.exe',
        'mpv/mpv/**',
        'ffmpeg/ffmpeg.exe',
        '!mpv/doc/**',
        '!mpv/installer/**',
        '!mpv/*.bat',
        '!mpv/*.com'
      ])
    )
  })
})
