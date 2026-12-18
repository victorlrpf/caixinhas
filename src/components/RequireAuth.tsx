import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Loading } from './ui'

export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/entrar?next=${next}`} replace />
  }
  return <Outlet />
}

/** Para telas de login: quem já está logado vai direto para o destino. */
export function RedirectIfAuthed({ children }: { children: React.ReactNode }) {
  const { user, loading, recovering } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (user && !recovering) return <Navigate to={safeNext(location.search)} replace />
  return <>{children}</>
}

/** Aceita só caminhos internos no parâmetro next, para não virar redirecionamento aberto. */
export function safeNext(search: string): string {
  const next = new URLSearchParams(search).get('next')
  if (next && next.startsWith('/') && !next.startsWith('//')) return next
  return '/'
}
