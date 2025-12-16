import { NavLink } from 'react-router-dom'
import { FiHome, FiUsers, FiMessageCircle, FiFileText } from 'react-icons/fi'

function Item({ to, icon: Icon, children, ...rest }) {
  return (
    <NavLink
      to={to}
      {...rest}
      className={({ isActive }) => `group flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all border
        ${isActive
          ? 'bg-white dark:bg-slate-800 text-medical-text dark:text-slate-100 border-slate-200 dark:border-slate-700 shadow-sm'
          : 'text-slate-600 dark:text-slate-300 border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'}
      `}
    >
      <Icon className="w-4 h-4 opacity-80 group-hover:opacity-100" aria-hidden />
      <span>{children}</span>
    </NavLink>
  )
}

export default function Sidebar() {
  return (
    <aside className="hidden md:block w-64 shrink-0 border-r border-slate-100 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 backdrop-blur">
      <div className="px-4 py-5">
        <div className="text-xs uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">Navigation</div>
        <div className="space-y-2">
          <Item to="/" icon={FiHome} aria-label="Home">Home</Item>
          <Item to="/doctor-dashboard" icon={FiUsers} aria-label="Doctor Dashboard">Doctor Dashboard</Item>
          <Item to="/patient-dashboard" icon={FiUsers} aria-label="Patient Dashboard">Patient Dashboard</Item>
          <Item to="/chat" icon={FiMessageCircle} aria-label="Chatbot">Chatbot</Item>
          <Item to="/reports" icon={FiFileText} aria-label="Reports">Reports</Item>
        </div>
      </div>
    </aside>
  )
}
