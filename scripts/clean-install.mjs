import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const RETRY_ERRORS = ['EPERM', 'ENOTEMPTY', 'EBUSY', 'ENOENT']
const MAX_ATTEMPTS = 4

function isRetriableError(error) {
  if (!(error instanceof Error)) return false
  const message = `${error.message ?? ''}`.toUpperCase()
  return RETRY_ERRORS.some((code) => message.includes(code))
}

async function removeDirectoryWithRetry(targetPath) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      if (existsSync(targetPath)) {
        rmSync(targetPath, { recursive: true, force: true, maxRetries: 3, retryDelay: 250 })
      }
      return
    } catch (error) {
      if (!isRetriableError(error) || attempt === MAX_ATTEMPTS) {
        throw error
      }
      const waitMs = attempt * 1000
      console.warn(
        `[deps:clean] intento ${attempt}/${MAX_ATTEMPTS} fallido (${String(error)}). Reintentando en ${waitMs}ms...`,
      )
      await sleep(waitMs)
    }
  }
}

const projectRoot = process.cwd()
const nodeModulesPath = join(projectRoot, 'node_modules')

await removeDirectoryWithRetry(nodeModulesPath)
console.log('[deps:clean] node_modules limpiado correctamente.')
