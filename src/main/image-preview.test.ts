import { describe, expect, it } from 'vitest'
import { buildHeicPreviewArgs, pngBufferToDataUrl } from './image-preview'

describe('image-preview helpers', () => {
  it('creates a PNG data URL from a buffer', () => {
    expect(pngBufferToDataUrl(Buffer.from('png-bytes'))).toBe(
      'data:image/png;base64,cG5nLWJ5dGVz'
    )
  })

  it('builds FFmpeg args that extract one PNG frame from HEIC input', () => {
    expect(buildHeicPreviewArgs('C:\\Photos\\IMG_1001.HEIC', 'C:\\Temp\\preview.png')).toEqual([
      '-y',
      '-i',
      'C:\\Photos\\IMG_1001.HEIC',
      '-frames:v',
      '1',
      'C:\\Temp\\preview.png'
    ])
  })
})
