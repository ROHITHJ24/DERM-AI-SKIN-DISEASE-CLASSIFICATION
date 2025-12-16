import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'

export default function Navbar() {
  const { user, role, logout, openAuth, openProfile } = useAuth()
  const { theme, toggle } = useTheme()
  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-100 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
        {/* Brand */}
        <Link to="/" className="text-xl font-semibold flex items-center gap-1">
          <span>Derm</span>
          <span className="text-medical-mint">AI</span>
        </Link>

        {/* Center pills */}
        <nav className="hidden md:flex items-center gap-2 mx-auto">
          <NavPill to="/doctor-dashboard">Doctor Dashboard</NavPill>
          <NavPill to="/patient-dashboard">Patient Dashboard</NavPill>
          <NavPill to="/chat">Chatbot</NavPill>
          <NavPill to="/reports">Reports</NavPill>
        </nav>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-3">
          <button onClick={toggle} className="w-9 h-9 grid place-items-center rounded-full border hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Toggle theme">
            {theme === 'dark' ? (
              <span aria-hidden>☀️</span>
            ) : (
              <span aria-hidden>🌙</span>
            )}
          </button>
          {user && <span className="hidden sm:inline text-sm text-slate-600 dark:text-slate-300">{role}</span>}
          {user && (
            <button onClick={openProfile} className="px-3 py-1.5 rounded-lg border hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Profile">Profile</button>
          )}
          {user ? (
            <button onClick={() => logout()} className="px-3 py-1.5 rounded-lg bg-medical-blue text-white hover:bg-blue-600 transition-all" aria-label="Logout">Logout</button>
          ) : (
            <button onClick={() => openAuth()} className="px-3 py-1.5 rounded-lg bg-medical-mint text-white hover:bg-emerald-600 transition-all" aria-label="Login">Login</button>
          )}
        </div>
      </div>
    </header>
  )
}

function NavPill({ to, children }) {
  return (
    <NavLink to={to} className={() => 'relative'}>
      {({ isActive }) => (
        <span
          className={`relative px-4 py-1.5 rounded-full border text-sm transition-all ${
            isActive
              ? 'bg-white dark:bg-slate-800 text-medical-text dark:text-slate-100 border-slate-200 dark:border-slate-700 shadow-sm'
              : 'border-slate-200/70 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-slate-800 hover:shadow-sm hover:border-medical-blue/50'
          }`}
        >
          {children}
          {isActive && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full bg-medical-mint" />
          )}
        </span>
      )}
    </NavLink>
  )
}
