import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import UploadForm from './components/UploadForm.jsx'
import DoctorDashboard from './components/DoctorDashboard.jsx'
import PatientDashboard from './components/PatientDashboard.jsx'
import PatientDetailsPage from './components/PatientDetailsPage.jsx'
import Chatbot from './components/Chatbot.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import AuthModal from './components/AuthModal.jsx'
import ProfileModal from './components/ProfileModal.jsx'
import ChatbotPage from './components/ChatbotPage.jsx'

function Landing() {
  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-4xl font-semibold mb-2 tracking-tight">Intelligent Dermatology Assistant</h1>
          <p className="text-slate-600 dark:text-slate-300 max-w-2xl">Upload a skin image to get an AI diagnosis, view history, and generate clinical-ready reports.</p>
        </div>
        {/* <div className="hidden md:flex items-center gap-3">
          <div className="text-sm text-slate-500 dark:text-slate-300">User name</div>
          <div className="w-10 h-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div> */}
      </div>
      <div className="rounded-[24px] bg-white/80 dark:bg-slate-800/70 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 p-6 md:p-8">
        <div className="grid gap-6 md:gap-8">
          <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-card border border-slate-100 dark:border-slate-700">
            {/* <div className="font-medium mb-2">Upload skin image to get AI diagnosis</div> */}
            <UploadForm />
          </div>
          {/* <div className="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-card border border-slate-100 dark:border-slate-700">
            <div className="font-medium mb-2">Upload skin image to get AI diagnosis</div>
            <UploadForm />
          </div> */}
        </div>
      </div>
    </div>
  )
}

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-medical-bg text-medical-text dark:bg-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
      <Chatbot />
      <AuthModal />
      <ProfileModal />
    </div>
  )
}

function RoleRedirect() {
  const { role } = useAuth()
  if (role === 'doctor') return <Navigate to="/doctor-dashboard" replace />
  if (role === 'patient') return <Navigate to="/patient-dashboard" replace />
  if (role === 'admin') return <Navigate to="/admin-dashboard" replace />
  return <Landing />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Shell>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route
                path="/doctor-dashboard"
                element={<ProtectedRoute roles={["doctor", "admin"]}><DoctorDashboard /></ProtectedRoute>}
              />
              <Route
                path="/patient-dashboard"
                element={<ProtectedRoute roles={["patient", "doctor", "admin"]}><PatientDashboard /></ProtectedRoute>}
              />
              <Route
                path="/patients/:id"
                element={<ProtectedRoute roles={["doctor", "admin"]}><PatientDetailsPage /></ProtectedRoute>}
              />
              <Route
                path="/chat"
                element={<ProtectedRoute roles={["patient", "doctor", "admin"]}><ChatbotPage /></ProtectedRoute>}
              />
              <Route
                path="/reports"
                element={<ProtectedRoute roles={["patient", "doctor", "admin"]}><div className='max-w-4xl'><h2 className='text-2xl font-semibold mb-4'>Reports</h2><p className='text-slate-600 dark:text-slate-300'>Coming soon: generated PDF reports and downloads.</p></div></ProtectedRoute>}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Shell>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
