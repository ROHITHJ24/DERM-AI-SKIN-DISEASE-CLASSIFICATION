import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProfileModal() {
  const { profileOpen, closeProfile, user, role, profile, updateProfileName, changePassword } = useAuth()
  const [name, setName] = useState(profile?.name || user?.displayName || '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [type, setType] = useState('info')
  const [loading, setLoading] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    if (profileOpen) {
      setName(profile?.name || user?.displayName || '')
      setNewPassword('')
      setConfirmPassword('')
      setEditMode(false)
      setMsg('')
      setType('info')
      setShowNewPassword(false)
      setShowConfirmPassword(false)
    }
  }, [profileOpen, profile, user])

  if (!profileOpen) return null

  const onSave = async (e) => {
    e.preventDefault()
    setMsg(''); setType('info')
    try {
      setLoading(true)
      if (name && name !== (profile?.name || user?.displayName || '')) {
        await updateProfileName(name.trim())
      }
      if (newPassword || confirmPassword) {
        if (newPassword !== confirmPassword) throw new Error('Passwords do not match')
        if (newPassword.length < 6) throw new Error('Password must be at least 6 characters')
        await changePassword(newPassword)
      }
      setMsg('Profile updated successfully.')
      setType('success')
      setNewPassword('')
      setConfirmPassword('')
      setEditMode(false)
      closeProfile()
    } catch (e) {
      setMsg(e.message || 'Update failed')
      setType('error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={closeProfile} />
      <div className="fixed inset-0 z-50 grid place-items-center p-4">
        <form
          onSubmit={onSave}
          className="relative w-full max-w-lg max-h-[85vh] rounded-3xl bg-white dark:bg-slate-800 shadow-[0_20px_80px_-20px_rgba(0,0,0,0.3)] ring-1 ring-black/5 dark:ring-white/10 overflow-hidden flex flex-col"
        >
          <button
            type="button"
            onClick={closeProfile}
            aria-label="Close"
            className="absolute top-3 right-3 w-9 h-9 grid place-items-center rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
          >
            ✕
          </button>
          <div className="px-6 pt-6 text-center shrink-0">
            <div className="text-xl font-semibold"><span>Derm</span><span className="text-medical-mint">AI</span></div>
            <h2 className="text-2xl font-semibold mt-2">Profile</h2>
            <p className="text-sm text-slate-500 dark:text-slate-300 mb-4">
              {editMode ? 'Edit your account details' : 'Your account details'}
            </p>
          </div>
          <div className="px-6 pb-6 space-y-4 overflow-y-auto">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/40 p-4 space-y-3">
              <div className="grid grid-cols-3 gap-3 items-center">
                <div className="text-sm text-slate-500 dark:text-slate-400">Name</div>
                <div className="col-span-2">
                  {editMode ? (
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 text-sm"
                      placeholder="Your name"
                    />
                  ) : (
                    <div className="text-sm text-slate-800 dark:text-slate-100 break-all">
                      {name || profile?.name || user?.displayName || '-'}
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 items-center">
                <div className="text-sm text-slate-500 dark:text-slate-400">Email</div>
                <div className="col-span-2 text-sm text-slate-800 dark:text-slate-100 break-all">{user?.email || '-'}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 items-center">
                <div className="text-sm text-slate-500 dark:text-slate-400">Phone</div>
                <div className="col-span-2 text-sm text-slate-800 dark:text-slate-100 break-all">{profile?.phone || '-'}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 items-center">
                <div className="text-sm text-slate-500 dark:text-slate-400">Role</div>
                <div className="col-span-2 text-sm text-slate-800 dark:text-slate-100 break-all">{role || '-'}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 items-center">
                <div className="text-sm text-slate-500 dark:text-slate-400">UID</div>
                <div className="col-span-2 text-xs text-slate-500 dark:text-slate-400 break-all">{user?.uid || '-'}</div>
              </div>
            </div>

            {editMode && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/40 p-4 space-y-3">
                <div className="text-sm font-medium">Change Password</div>
                <label className="block text-sm">New Password
                  <div className="mt-1 relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 pr-10 bg-white dark:bg-slate-900 text-sm"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((s) => !s)}
                      className="absolute inset-y-0 right-2 flex items-center text-xs text-slate-500 hover:text-slate-700"
                    >
                      {showNewPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </label>
                <label className="block text-sm">Confirm Password
                  <div className="mt-1 relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 pr-10 bg-white dark:bg-slate-900 text-sm"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((s) => !s)}
                      className="absolute inset-y-0 right-2 flex items-center text-xs text-slate-500 hover:text-slate-700"
                    >
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400">Leave password fields empty if you only want to update your name.</p>
              </div>
            )}

            {msg && (
              <div
                className={`text-sm ${type === 'success' ? 'text-emerald-600' : type === 'error' ? 'text-red-600' : 'text-slate-600'
                  }`}
              >
                {msg}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeProfile}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
              >
                Close
              </button>
              {editMode ? (
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-xl bg-medical-blue text-white text-sm hover:bg-blue-600 disabled:opacity-50"
                >
                  {loading ? 'Saving…' : 'Save changes'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => { setEditMode(true); setMsg(''); }}
                  className="px-4 py-2 rounded-xl bg-medical-blue text-white text-sm hover:bg-blue-600"
                >
                  Edit profile
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </>
  )
}
