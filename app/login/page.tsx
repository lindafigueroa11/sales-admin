import { Suspense } from 'react'
import { LoginScreen } from '@/screens/LoginScreen'

export default function LoginPage() {
  return (
    <Suspense fallback={<p>Cargando...</p>}>
      <LoginScreen />
    </Suspense>
  )
}
