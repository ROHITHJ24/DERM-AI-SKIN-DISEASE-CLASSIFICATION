import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ roles, children }) {
  const { user, role, loading } = useAuth()
  const demo = import.meta.env.VITE_DEMO_MODE === '1'
  if (demo) return children
  if (loading) return <div className="p-6 text-slate-600">Loading...</div>
  if (!user) return <Navigate to="/" replace />
  if (roles && !roles.includes(role)) return <Navigate to="/" replace />
  return children
}
