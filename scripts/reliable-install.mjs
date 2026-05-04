import { spawnSync } from 'node:child_process'

const RETRIABLE_TOKENS = [
  'EPERM',
  'ENOTEMPTY',
  'EBUSY',
  'ENOENT',
  'ECONNRESET',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'TARBALL DATA',
]

const MAX_ATTEMPTS = 3

function runCommand(command, args) {
  return spawnSync(command, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: process.env,
  })
}

function shouldRetry(errorText) {
  const normalized = errorText.toUpperCase()
  return RETRIABLE_TOKENS.some((token) => normalized.includes(token))
}

function installWithRetries() {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    console.log(`[deps:install:reliable] intento ${attempt}/${MAX_ATTEMPTS}`)

    const cleanResult = runCommand('npm', ['run', 'deps:clean'])
    if ((cleanResult.status ?? 1) !== 0) {
      process.exit(cleanResult.status ?? 1)
    }

    runCommand('npm', ['cache', 'verify'])

    const installResult = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], {
      shell: process.platform === 'win32',
      env: process.env,
      encoding: 'utf8',
    })

    if (installResult.stdout) process.stdout.write(installResult.stdout)
    if (installResult.stderr) process.stderr.write(installResult.stderr)

    if ((installResult.status ?? 1) === 0) {
      console.log('[deps:install:reliable] instalación completada.')
      return
    }

    const stderr = `${installResult.stderr ?? ''}\n${installResult.stdout ?? ''}`
    if (attempt < MAX_ATTEMPTS && shouldRetry(stderr)) {
      console.warn('[deps:install:reliable] error transitorio detectado, reintentando...')
      continue
    }

    process.exit(installResult.status ?? 1)
  }
}

installWithRetries()
