import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium ${
    isActive ? 'text-emerald-700' : 'text-slate-500'
  }`

export function Layout() {
  const { pathname } = useLocation()
  const inGroup = pathname.startsWith('/caixinhas')
  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-emerald-700">
          <span aria-hidden>🐷</span> Caixinha
        </Link>
      </header>
      <main className="flex-1 px-4 pt-4 pb-24">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-2xl">
          <NavLink
            to="/"
            end
            className={({ isActive }) => navClass({ isActive: isActive || inGroup })}
          >
            <span aria-hidden className="text-lg">
              🏠
            </span>
            Caixinhas
          </NavLink>
          <NavLink to="/entrar-com-codigo" className={navClass}>
            <span aria-hidden className="text-lg">
              🔑
            </span>
            Código
          </NavLink>
          <NavLink to="/perfil" className={navClass}>
            <span aria-hidden className="text-lg">
              👤
            </span>
            Perfil
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
