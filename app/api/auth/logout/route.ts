import { NextResponse } from 'next/server'
import { destroySession } from '@/infrastructure/auth/session'
import { apiError } from '@/shared/http/responses'

export async function POST() {
  try {
    await destroySession()
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
