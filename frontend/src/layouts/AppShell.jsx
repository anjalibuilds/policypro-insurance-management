import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Users,
  FileStack,
  ClipboardList,
  Wallet,
  FolderOpen,
  BarChart3,
  UserCog,
  LogOut,
  Moon,
  Sun,
  Languages,
  ShieldCheck,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useI18n } from '../context/I18nContext'

const NAV = [
  { to: '/', label: 'dashboard', icon: LayoutDashboard, roles: ['admin', 'agent', 'customer'] },
  { to: '/customers', label: 'customers', icon: Users, roles: ['admin', 'agent'] },
  { to: '/policies', label: 'policies', icon: FileStack, roles: ['admin', 'agent', 'customer'] },
  { to: '/claims', label: 'claims', icon: ClipboardList, roles: ['admin', 'agent', 'customer'] },
  { to: '/premiums', label: 'premiums', icon: Wallet, roles: ['admin', 'agent', 'customer'] },
  { to: '/documents', label: 'documents', icon: FolderOpen, roles: ['admin', 'agent', 'customer'] },
  { to: '/reports', label: 'reports', icon: BarChart3, roles: ['admin', 'agent'] },
  { to: '/employees', label: 'employees', icon: UserCog, roles: ['admin'] },
]

export default function AppShell() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const { t, lang, changeLang } = useI18n()
  const navigate = useNavigate()

  const items = NAV.filter((n) => n.roles.includes(user?.role))

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex bg-gray-100">

      {/* Sidebar */}

      <aside className="w-64 shrink-0 bg-white border-r border-gray-200 shadow-sm flex flex-col">

        <div className="flex items-center gap-3 px-6 py-6">

          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow">

            <ShieldCheck size={20} strokeWidth={2.2} />

          </div>

          <div>

            <p className="font-bold text-lg text-gray-900">
              PolicyPro
            </p>

            <p className="text-xs text-gray-500">
              Insurance Management
            </p>

          </div>

        </div>

        <hr className="mx-5 border-gray-200" />

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">

          {items.map((item) => (

            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}

              className={({ isActive }) =>

                `relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:bg-blue-50 hover:text-blue-700'
                }`

              }

            >

              {({ isActive }) => (

                <>

                  {isActive && (

                    <motion.span
                      layoutId="nav-indicator"
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-blue-600"
                      transition={{
                        type: 'spring',
                        stiffness: 400,
                        damping: 35,
                      }}
                    />

                  )}

                  <item.icon size={18} />

                  {t(item.label)}

                </>

              )}

            </NavLink>

          ))}

          <div className="pt-4 mt-4 border-t border-gray-200">

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-all"
            >
              <LogOut size={18} />
              {t('logout')}
            </button>

          </div>

        </nav>

      </aside>
            {/* Main Content */}

      <div className="flex-1 flex flex-col min-w-0">

        {/* Header */}

        <header className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 bg-white border-b border-gray-200 shadow-sm">

          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              Welcome, {user?.name}
            </h1>
            <p className="text-sm text-gray-500">
              Insurance Management Dashboard
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-8 w-px bg-gray-300" />

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {user?.name}
                </p>
                <p className="text-xs text-gray-500 capitalize">
                  {user?.role}
                </p>
              </div>

            </div>

          </div>

        </header>

        {/* Page */}

        <main className="flex-1 overflow-y-auto p-8 bg-gray-100">

          <Outlet />

        </main>

      </div>

    </div>
  )
}