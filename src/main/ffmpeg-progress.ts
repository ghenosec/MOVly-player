const TIMESTAMP_PATTERN = /(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/

function timestampToSeconds(timestamp: string): number {
  const match = timestamp.match(TIMESTAMP_PATTERN)

  if (!match) {
    return 0
  }

  const hours = Number(match[1])
  const minutes = Number(match[2])
  const seconds = Number(match[3])

  return hours * 3600 + minutes * 60 + seconds
}

export function parseFfmpegDurationSeconds(stderr: string): number {
  const match = stderr.match(/Duration:\s*(\d{2}:\d{2}:\d{2}(?:\.\d+)?)/)
  return match ? timestampToSeconds(match[1]) : 0
}

export function parseFfmpegTimeSeconds(stderr: string): number {
  const match = stderr.match(/time=(\d{2}:\d{2}:\d{2}(?:\.\d+)?)/)
  return match ? timestampToSeconds(match[1]) : 0
}

export function calculateFfmpegProgress(currentSeconds: number, durationSeconds: number): number {
  if (!Number.isFinite(currentSeconds) || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return 0
  }

  return Math.max(0, Math.min(100, Math.round((currentSeconds / durationSeconds) * 100)))
}
