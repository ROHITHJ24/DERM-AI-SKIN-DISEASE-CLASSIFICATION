import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

export default function AuthModal() {
  const { authOpen, closeAuth, login, signup, googleSignIn, resetPassword } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState('patient')
  const [agree, setAgree] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  if (!authOpen) return null

  const doLogin = async () => {
    setLoading(true); setMsg('')
    try {
      await login(email, password, remember)
      closeAuth()
    } catch (e) {
      setMsg(e.message || 'Login failed')
    } finally { setLoading(false) }
  }

  const doSignup = async () => {
    setLoading(true); setMsg('')
    try {
      if (!agree) throw new Error('Please accept Terms & Privacy')
      if (password !== confirm) throw new Error('Passwords do not match')
      await signup(email, password, { name, phone, role })
      closeAuth()
    } catch (e) {
      setMsg(e.message || 'Signup failed')
    } finally { setLoading(false) }
  }

  const doGoogle = async () => {
    setLoading(true); setMsg('')
    try {
      await googleSignIn()
      closeAuth()
    } catch (e) {
      setMsg(e.message || 'Google sign-in failed')
    } finally { setLoading(false) }
  }

  const doReset = async () => {
    if (!email) { setMsg('Enter your email to reset password'); return }
    setLoading(true); setMsg('')
    try {
      await resetPassword(email)
      setMsg('Password reset email sent')
    } catch (e) {
      setMsg(e.message || 'Reset failed')
    } finally { setLoading(false) }
  }

  return (
    <>
      <div className="fixed  inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={closeAuth} />
      <div className="fixed z-50 mt-20 inset-0 grid place-items-center p-4">
        <div className="relative w-full max-w-lg max-h-[85vh] rounded-3xl bg-white dark:bg-slate-800 shadow-[0_20px_80px_-20px_rgba(0,0,0,0.3)] ring-1 ring-black/5 dark:ring-white/10 overflow-hidden flex flex-col">
          <button
            onClick={closeAuth}
            aria-label="Close"
            className="absolute top-3 right-3 w-9 h-9 grid place-items-center rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
          >
            ✕
          </button>
          <div className="px-6 pt-6 text-center shrink-0">
            <div className="text-xl font-semibold"><span>Derm</span><span className="text-medical-mint">AI</span></div>
            <h2 className="text-2xl md:text-3xl font-semibold mt-2">{mode==='login' ? 'Welcome Back!' : 'Create Your Account'}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-300 mb-4">{mode==='login' ? 'Please login to your account' : 'Join us and manage your health'}</p>
          </div>
          <div className="px-6 pb-6 space-y-3 overflow-y-auto pr-4">
            {mode==='signup' && (
              <label className="block text-sm">Name
                <input value={name} onChange={e=>setName(e.target.value)} className="mt-1 w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-medical-mint/60 focus:border-transparent" aria-label="Name" />
              </label>
            )}
            <label className="block text-sm">Email
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-medical-mint/60 focus:border-transparent" aria-label="Email" />
            </label>
            <label className="block text-sm">Password
              <input type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-medical-mint/60 focus:border-transparent" aria-label="Password" />
            </label>
            {mode==='signup' && (
              <>
                <label className="block text-sm">Confirm Password
                  <input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="mt-1 w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-medical-mint/60 focus:border-transparent" aria-label="Confirm password" />
                </label>
                <label className="block text-sm">Phone Number
                  <input value={phone} onChange={e=>setPhone(e.target.value)} className="mt-1 w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-medical-mint/60 focus:border-transparent" aria-label="Phone number" />
                </label>
                <div className="text-sm">Role</div>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={()=>setRole('doctor')} className={`px-3 py-1.5 rounded-xl border ${role==='doctor' ? 'border-medical-blue text-medical-blue' : 'border-slate-200'}`}>Doctor</button>
                  <button type="button" onClick={()=>setRole('patient')} className={`px-3 py-1.5 rounded-xl border ${role==='patient' ? 'border-medical-blue text-medical-blue' : 'border-slate-200'}`}>Patient</button>
                </div>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)} className="mt-1 accent-[#00b8a9]" />
                  <span>I agree to <a className="text-medical-blue hover:underline" href="#">Terms & Conditions</a> and <a className="text-medical-blue hover:underline" href="#">Privacy Policy</a>.</span>
                </label>
              </>
            )}

            {mode==='login' && (
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} className="accent-[#00b8a9]" /> Remember me
                </label>
                <button type="button" onClick={doReset} className="text-sm text-medical-blue hover:underline" aria-label="Forgot password">Forgot password?</button>
              </div>
            )}

            {msg && <div className="text-sm text-red-600" role="alert">{msg}</div>}

            <div className="pt-1 space-y-2">
              {mode==='login' ? (
                <button disabled={loading} onClick={doLogin} className="w-full py-2 rounded-xl bg-medical-blue text-white hover:bg-blue-600 disabled:opacity-50" aria-label="Login">
                  {loading ? 'Please wait…' : 'Login'}
                </button>
              ) : (
                <button disabled={loading} onClick={doSignup} className="w-full py-2 rounded-xl bg-medical-mint text-white hover:bg-emerald-600 disabled:opacity-50" aria-label="Sign up">
                  {loading ? 'Please wait…' : 'Sign Up'}
                </button>
              )}
              <button disabled={loading} onClick={doGoogle} className="w-full py-2 rounded-xl border hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50" aria-label="Continue with Google">
                Continue with Google
              </button>
            </div>

            <div className="text-center text-sm pt-2">
              {mode==='login' ? (
                <>Don't have an account? <button className="text-medical-blue hover:underline" onClick={()=>setMode('signup')}>Sign Up</button></>
              ) : (
                <>Already have an account? <button className="text-medical-blue hover:underline" onClick={()=>setMode('login')}>Login</button></>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
