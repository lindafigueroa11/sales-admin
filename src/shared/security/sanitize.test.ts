import { describe, expect, it } from 'vitest'
import { sanitizePayload, sanitizeRedirectPath, sanitizeString } from './sanitize'

describe('sanitize utilities', () => {
  it('normaliza y limpia caracteres de control', () => {
    expect(sanitizeString('  te\u0000st  ')).toBe('test')
  })

  it('sanitiza payloads de forma recursiva', () => {
    const payload = {
      nombre: '  Juan\u0007  ',
      nested: { tags: ['  a  ', '\u0000b'] },
    }
    expect(sanitizePayload(payload)).toEqual({
      nombre: 'Juan',
      nested: { tags: ['a', 'b'] },
    })
  })

  it('bloquea redirects inseguros', () => {
    expect(sanitizeRedirectPath('//evil.com', '/dashboard')).toBe('/dashboard')
    expect(sanitizeRedirectPath('/pedidos', '/dashboard')).toBe('/pedidos')
  })
})
