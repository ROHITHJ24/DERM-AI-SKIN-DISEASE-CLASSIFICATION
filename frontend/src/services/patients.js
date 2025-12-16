const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export async function listPatients({ user_id, assigned_doctor_id, limit = 100, skip = 0 } = {}) {
  const qs = new URLSearchParams()
  if (user_id) qs.set('user_id', user_id)
  if (assigned_doctor_id) qs.set('assigned_doctor_id', assigned_doctor_id)
  if (limit) qs.set('limit', String(limit))
  if (skip) qs.set('skip', String(skip))
  const res = await fetch(`${BASE_URL}/patients/?${qs.toString()}`)
  if (!res.ok) throw new Error('Failed to list patients')
  return res.json()
}

export async function createPatient(payload) {
  const res = await fetch(`${BASE_URL}/patients/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Failed to create patient')
  return res.json()
}

export async function updatePatient(id, payload) {
  const res = await fetch(`${BASE_URL}/patients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Failed to update patient')
  return res.json()
}

export async function deletePatient(id) {
  const res = await fetch(`${BASE_URL}/patients/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete patient')
  return res.json()
}
