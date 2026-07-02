import { NextResponse } from 'next/server'
import { AuthError } from '@/infrastructure/auth/session'

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message)
  }
}

export function apiError(error: unknown) {
  if (error instanceof AuthError || error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }

  console.error(error)
  return NextResponse.json(
    { error: 'Ocurrio un error interno. Intenta nuevamente.' },
    { status: 500 },
  )
}

export function getString(
  value: unknown,
  field: string,
  options: { required?: boolean; maxLength?: number } = {},
) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (options.required && !text) {
    throw new ApiError(`${field} es obligatorio`)
  }
  if (options.maxLength && text.length > options.maxLength) {
    throw new ApiError(`${field} excede la longitud permitida`)
  }
  return text
}

export function getNumber(
  value: unknown,
  field: string,
  options: { min?: number; max?: number; integer?: boolean } = {},
) {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) {
    throw new ApiError(`${field} debe ser numerico`)
  }
  if (options.integer && !Number.isInteger(number)) {
    throw new ApiError(`${field} debe ser entero`)
  }
  if (options.min !== undefined && number < options.min) {
    throw new ApiError(`${field} debe ser mayor o igual a ${options.min}`)
  }
  if (options.max !== undefined && number > options.max) {
    throw new ApiError(`${field} debe ser menor o igual a ${options.max}`)
  }
  return number
}

