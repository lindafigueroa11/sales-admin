# Sales Admin

Aplicación Next.js con arquitectura modular por dominios.

## Requisitos

- Node `20.x` o `22.x` (ver `.nvmrc`)
- npm `10.8.2+`

## Instalación confiable

Para entornos Windows con problemas de `node_modules` bloqueado o caché corrupta:

```bash
npm run deps:install:reliable
```

Este flujo hace:

1. limpieza segura de `node_modules` con reintentos (`deps:clean`)
2. validación de caché (`npm cache verify`)
3. instalación determinística (`npm ci`)
4. reintentos automáticos para errores transitorios (`EPERM`, `ENOTEMPTY`, `ENOENT`, red/tarball)

## Comandos principales

```bash
npm run dev
npm run mock
npm run dev:all
npm run lint
npm run typecheck
npm run test
npm run build
```
