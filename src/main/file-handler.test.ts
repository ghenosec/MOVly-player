import { describe, expect, it } from 'vitest'
import {
  SUPPORTED_IMAGE_EXTENSIONS,
  SUPPORTED_MEDIA_EXTENSIONS,
  SUPPORTED_VIDEO_EXTENSIONS,
  findMediaPathInArgv,
  isSupportedImagePath,
  isSupportedMediaPath,
  isSupportedVideoPath
} from './file-handler'

describe('file-handler', () => {
  it('recognizes every extension supported by MOVly-player', () => {
    expect(SUPPORTED_VIDEO_EXTENSIONS).toEqual([
      '.mov',
      '.mp4',
      '.m4v',
      '.hevc',
      '.h265',
      '.mkv',
      '.avi'
    ])
  })

  it('recognizes every image extension supported by MOVly-player', () => {
    expect(SUPPORTED_IMAGE_EXTENSIONS).toEqual([
      '.heic',
      '.heif'
    ])
  })

  it('combines video and image extensions as supported media', () => {
    expect(SUPPORTED_MEDIA_EXTENSIONS).toEqual([
      ...SUPPORTED_VIDEO_EXTENSIONS,
      ...SUPPORTED_IMAGE_EXTENSIONS
    ])
  })

  it('detects a supported video path from Windows Open With argv', () => {
    const argv = [
      'C:\\Program Files\\MOVly-player\\MOVly-player.exe',
      '--some-electron-flag',
      'C:\\Users\\Ana\\Videos\\Ferias iPhone.MOV'
    ]

    expect(findMediaPathInArgv(argv)).toBe('C:\\Users\\Ana\\Videos\\Ferias iPhone.MOV')
  })

  it('detects a supported video file URL from launch argv', () => {
    const argv = [
      'C:\\Program Files\\MOVly-player\\MOVly-player.exe',
      'file:///C:/Users/Ana/Videos/Ferias%20iPhone.MOV'
    ]

    expect(findMediaPathInArgv(argv)).toBe('C:\\Users\\Ana\\Videos\\Ferias iPhone.MOV')
  })

  it('ignores unsupported files and installer flags', () => {
    const argv = [
      'C:\\Program Files\\MOVly-player\\MOVly-player.exe',
      '--updated',
      'C:\\Users\\Ana\\Downloads\\readme.txt'
    ]

    expect(findMediaPathInArgv(argv)).toBeNull()
  })

  it('treats extensions case-insensitively', () => {
    expect(isSupportedVideoPath('C:\\Videos\\camera.HeVc')).toBe(true)
    expect(isSupportedImagePath('C:\\Pictures\\IMG_1001.HEIC')).toBe(true)
    expect(isSupportedMediaPath('C:\\Pictures\\IMG_1001.HEIF')).toBe(true)
  })

  it('accepts iPhone HEIC photos from Windows Open With argv', () => {
    const argv = [
      'C:\\Program Files\\MOVly-player\\MOVly-player.exe',
      'C:\\Users\\Ana\\Pictures\\IMG_1001.HEIC'
    ]

    expect(findMediaPathInArgv(argv)).toBe('C:\\Users\\Ana\\Pictures\\IMG_1001.HEIC')
  })
})
