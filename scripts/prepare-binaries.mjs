import { createWriteStream } from 'node:fs'
import { mkdir, readdir, rm, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import sevenZip from '7zip-bin'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const cacheDir = join(root, '.cache', 'binaries')
const resourcesBin = join(root, 'resources', 'bin')
const mpvDir = join(resourcesBin, 'mpv')
const ffmpegDir = join(resourcesBin, 'ffmpeg')
const force = process.argv.includes('--force')

const releaseApiUrl = 'https://api.github.com/repos/shinchiro/mpv-winbuild-cmake/releases/latest'
const userAgent = 'MOVly-player-build-script'

async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

async function ensureDir(path) {
  await mkdir(path, { recursive: true })
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': userAgent,
      Accept: 'application/vnd.github+json'
    }
  })

  if (!response.ok) {
    throw new Error(`Falha ao consultar ${url}: HTTP ${response.status}`)
  }

  return response.json()
}

function selectAsset(assets, kind) {
  const pattern =
    kind === 'mpv'
      ? /^mpv-x86_64-\d{8}-git-[^.]+\.7z$/i
      : /^ffmpeg-x86_64-git-[^.]+\.7z$/i

  const asset = assets.find((candidate) => pattern.test(candidate.name))

  if (!asset?.browser_download_url) {
    throw new Error(`Nao encontrei um asset ${kind} x86_64 compativel no release mais recente.`)
  }

  return asset
}

async function download(url, outputPath) {
  if (!force && (await exists(outputPath))) {
    console.log(`Usando cache: ${outputPath}`)
    return
  }

  console.log(`Baixando: ${url}`)
  const response = await fetch(url, {
    headers: {
      'User-Agent': userAgent
    }
  })

  if (!response.ok || !response.body) {
    throw new Error(`Falha ao baixar ${url}: HTTP ${response.status}`)
  }

  await ensureDir(dirname(outputPath))
  await pipeline(response.body, createWriteStream(outputPath))
}

function extract(archivePath, outputDir) {
  const sevenZipPath = sevenZip.path7za

  return new Promise((resolveExtract, rejectExtract) => {
    const child = spawn(sevenZipPath, ['x', '-y', `-o${outputDir}`, archivePath], {
      stdio: 'inherit',
      windowsHide: true
    })

    child.on('error', rejectExtract)
    child.on('exit', (code) => {
      if (code === 0) {
        resolveExtract()
        return
      }

      rejectExtract(new Error(`7zip terminou com codigo ${code}`))
    })
  })
}

async function listFilesRecursive(path) {
  const entries = await readdir(path, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fullPath = join(path, entry.name)

    if (entry.isDirectory()) {
      files.push(...(await listFilesRecursive(fullPath)))
    } else {
      files.push(fullPath)
    }
  }

  return files
}

async function prepareArchive(asset, targetDir, requiredExe) {
  const archivePath = join(cacheDir, asset.name)
  const temporaryExtractDir = join(cacheDir, asset.name.replace(/\.7z$/i, ''))

  if (!force && (await exists(join(targetDir, requiredExe)))) {
    console.log(`${requiredExe} ja existe em ${targetDir}`)
    return
  }

  await download(asset.browser_download_url, archivePath)
  await rm(temporaryExtractDir, { recursive: true, force: true })
  await rm(targetDir, { recursive: true, force: true })
  await ensureDir(temporaryExtractDir)
  await ensureDir(targetDir)

  console.log(`Extraindo ${asset.name}`)
  await extract(archivePath, temporaryExtractDir)

  const files = await listFilesRecursive(temporaryExtractDir)
  const executable = files.find((file) => file.toLowerCase().endsWith(`\\${requiredExe.toLowerCase()}`))

  if (!executable) {
    throw new Error(`Nao encontrei ${requiredExe} dentro de ${asset.name}.`)
  }

  const sourceRoot = dirname(executable)
  await rm(targetDir, { recursive: true, force: true })
  await mkdir(dirname(targetDir), { recursive: true })
  await rm(targetDir, { recursive: true, force: true })

  const { cp } = await import('node:fs/promises')
  await cp(sourceRoot, targetDir, { recursive: true })
  console.log(`${requiredExe} preparado em ${targetDir}`)
}

async function pruneMpvDistribution() {
  const unnecessaryPaths = [
    join(mpvDir, 'doc'),
    join(mpvDir, 'installer'),
    join(mpvDir, 'updater.bat'),
    join(mpvDir, 'mpv.com')
  ]

  for (const path of unnecessaryPaths) {
    await rm(path, { recursive: true, force: true })
  }
}

async function main() {
  await ensureDir(cacheDir)
  await ensureDir(resourcesBin)

  const release = await fetchJson(releaseApiUrl)
  const assets = release.assets ?? []
  const mpvAsset = selectAsset(assets, 'mpv')
  const ffmpegAsset = selectAsset(assets, 'ffmpeg')

  console.log(`Preparando binarios do release ${release.tag_name}`)
  await prepareArchive(mpvAsset, mpvDir, 'mpv.exe')
  await pruneMpvDistribution()
  await prepareArchive(ffmpegAsset, ffmpegDir, 'ffmpeg.exe')
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
