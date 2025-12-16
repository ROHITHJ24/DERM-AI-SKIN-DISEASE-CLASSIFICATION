import { useEffect, useState } from 'react'
import { db } from '../firebase'
import { collection, getDocs, orderBy, query } from 'firebase/firestore'
import { useAuth } from '../context/AuthContext.jsx'
import { Link } from 'react-router-dom'
import { listPatients, createPatient, updatePatient, deletePatient } from '../services/patients'

export default function PatientDashboard() {
  const { user } = useAuth()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [patients, setPatients] = useState([])
  const [pLoading, setPLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    full_name: '',
    age: '',
    dob: '',
    gender: '',
    contact_number: '',
    email: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_number: '',
    marital_status: '',
    occupation: '',
    assigned_doctor_id: ''
  })
  const [editingId, setEditingId] = useState('')
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    async function run() {
      if (!user) return
      setLoading(true)
      const q = query(collection(db, 'users', user.uid, 'predictions'), orderBy('date', 'desc'))
      const snap = await getDocs(q)
      setHistory(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    }
    run()
  }, [user])

  const loadPatients = async () => {
    if (!user) return
    setPLoading(true)
    try {
      const data = await listPatients({ user_id: user.uid, limit: 200 })
      setPatients(data)
    } catch (e) {
    } finally {
      setPLoading(false)
    }
  }

  useEffect(() => {
    loadPatients()
  }, [user])

  const onChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const resetForm = () => {
    setForm({
      full_name: '', age: '', dob: '', gender: '', contact_number: '', email: '', address: '',
      emergency_contact_name: '', emergency_contact_number: '', marital_status: '', occupation: '', assigned_doctor_id: ''
    })
    setEditingId('')
    setShowForm(false)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    const payload = {
      ...form,
      age: form.age ? Number(form.age) : undefined,
      user_id: user?.uid || undefined
    }
    try {
      if (editingId) {
        await updatePatient(editingId, payload)
      } else {
        await createPatient(payload)
      }
      resetForm()
      await loadPatients()
      setMsg('Patient saved successfully')
      setTimeout(() => setMsg(''), 2500)
    } catch (err) {
      setErr(err?.message || 'Failed to save patient')
    }
  }

  const onEdit = (p) => {
    setEditingId(p.id)
    setShowForm(true)
    setForm({
      full_name: p.full_name || '',
      age: p.age?.toString() || '',
      dob: p.dob || '',
      gender: p.gender || '',
      contact_number: p.contact_number || '',
      email: p.email || '',
      address: p.address || '',
      emergency_contact_name: p.emergency_contact_name || '',
      emergency_contact_number: p.emergency_contact_number || '',
      marital_status: p.marital_status || '',
      occupation: p.occupation || '',
      assigned_doctor_id: p.assigned_doctor_id || ''
    })
  }

  const onDelete = async (id) => {
    try {
      await deletePatient(id)
      await loadPatients()
    } catch (e) {
    }
  }

  return (
    <div>
      {msg && (
        <div className="mb-3 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 px-3 py-2 border border-emerald-200 dark:border-emerald-800">{msg}</div>
      )}
      {err && (
        <div className="mb-3 rounded-lg bg-red-50 text-red-700 dark:bg-red-900/40 dark:text-red-300 px-3 py-2 border border-red-200 dark:border-red-800">{err}</div>
      )}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-semibold">Patient Records</h2>
        <button type="button" onClick={() => { setShowForm((v)=>!v); if (!showForm) { setEditingId('') } }} className="px-4 py-2 rounded-xl bg-medical-blue text-white">
          {showForm ? 'Close' : 'Add New'}
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={resetForm} />
          <div className="absolute inset-0 grid place-items-center p-4">
            <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 ring-1 ring-black/5 dark:ring-white/10 shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <div className="text-lg font-semibold">{editingId ? 'Edit Patient' : 'Add Patient'}</div>
                <button onClick={resetForm} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
              </div>
              <form onSubmit={onSubmit} className="p-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                <input name="full_name" value={form.full_name} onChange={onChange} placeholder="Full Name" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" required />
                <input name="age" value={form.age} onChange={onChange} placeholder="Age" type="number" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="dob" value={form.dob} onChange={onChange} placeholder="Date of Birth" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="gender" value={form.gender} onChange={onChange} placeholder="Gender" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="contact_number" value={form.contact_number} onChange={onChange} placeholder="Contact Number" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="email" value={form.email} onChange={onChange} placeholder="Email Address" type="email" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="address" value={form.address} onChange={onChange} placeholder="Address (City, State, ZIP)" className="border rounded-xl px-3 py-2 md:col-span-2 lg:col-span-3 bg-white dark:bg-slate-900" />
                <input name="emergency_contact_name" value={form.emergency_contact_name} onChange={onChange} placeholder="Emergency Contact Person" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="emergency_contact_number" value={form.emergency_contact_number} onChange={onChange} placeholder="Emergency Contact Number" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="marital_status" value={form.marital_status} onChange={onChange} placeholder="Marital Status" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="occupation" value={form.occupation} onChange={onChange} placeholder="Occupation" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <input name="assigned_doctor_id" value={form.assigned_doctor_id} onChange={onChange} placeholder="Assigned Doctor ID (optional)" className="border rounded-xl px-3 py-2 bg-white dark:bg-slate-900" />
                <div className="md:col-span-2 lg:col-span-3 flex gap-3 justify-end mt-2">
                  <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl border">Cancel</button>
                  <button className="px-4 py-2 rounded-xl bg-medical-blue text-white">{editingId ? 'Update' : 'Save'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="mb-8">
        {pLoading ? (
          <div className="text-slate-600">Loading records...</div>
        ) : patients.length === 0 ? (
          <div className="text-slate-500">No patient records.</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {patients.map((p) => (
              <div key={p.id} className="rounded-2xl border shadow-card bg-white p-4">
                <div className="font-medium">{p.full_name}</div>
                <div className="text-xs text-slate-500">{p.gender || ''} {p.age ? `• ${p.age}` : ''}</div>
                <div className="text-xs text-slate-500 truncate">{p.email || ''}</div>
                <div className="mt-3 flex gap-2">
                  <Link to="/" className="px-3 py-1.5 rounded-lg bg-medical-mint text-white">Scan</Link>
                  <button onClick={() => onEdit(p)} className="px-3 py-1.5 rounded-lg border">Edit</button>
                  <button onClick={() => onDelete(p.id)} className="px-3 py-1.5 rounded-lg border text-red-600">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <h2 className="text-2xl font-semibold mb-4">My History</h2>
      {loading ? (
        <div className="text-slate-600">Loading...</div>
      ) : history.length === 0 ? (
        <div className="text-slate-500">No predictions yet.</div>
      ) : (
        <ul className="space-y-3">
          {history.map(h => (
            <li key={h.id} className="rounded-2xl border bg-white p-4 shadow-card">
              <div className="flex items-center gap-3">
                {h.image_url && <img src={h.image_url} alt="thumb" className="w-16 h-16 object-cover rounded-xl" />}
                <div>
                  <div className="font-medium">{h.disease} <span className="text-xs text-slate-500">{(h.confidence*100).toFixed(1)}%</span></div>
                  <div className="text-xs text-slate-500">{new Date(h.date?.seconds*1000 || Date.now()).toLocaleString()}</div>
                </div>
              </div>
              <div className="mt-2">
                <Link to={`/patients/${user.uid}`} className="text-medical-blue hover:underline" aria-label="View details">View Details</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
