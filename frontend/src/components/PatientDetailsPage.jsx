

import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { db } from '../firebase'
import { doc, getDoc, collection, getDocs, orderBy, query } from 'firebase/firestore'
import jsPDF from 'jspdf'

export default function PatientDetailsPage() {
  const { id } = useParams()
  const [patient, setPatient] = useState(null)
  const [preds, setPreds] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function run() {
      setLoading(true)
      const uref = doc(db, 'users', id)
      const usnap = await getDoc(uref)
      const pdata = usnap.exists() ? usnap.data() : null
      const psnap = await getDocs(query(collection(db, 'users', id, 'predictions'), orderBy('date', 'desc')))
      setPatient(pdata)
      setPreds(psnap.docs.map(d => ({ id: d.id, ...d.data() })))
      setLoading(false)
    }
    run()
  }, [id])

  const downloadPdf = () => {
    const docu = new jsPDF()
    docu.text(`Patient Report: ${patient?.name || id}`, 10, 10)
    preds.slice(0, 10).forEach((p, i) => {
      const y = 20 + i * 8
      docu.text(`${new Date(p.date?.seconds*1000 || Date.now()).toLocaleString()} - ${p.disease} (${(p.confidence*100).toFixed(1)}%)`, 10, y)
    })
    docu.save(`${patient?.name || 'patient'}_report.pdf`)
  }

  if (loading) return <div className="text-slate-600">Loading...</div>
  if (!patient) return <div className="text-slate-600">Patient not found.</div>

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-white p-5 shadow-card">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xl font-semibold">{patient.name || 'Patient'}</div>
            <div className="text-sm text-slate-600">{patient.gender || ''} {patient.age ? `• ${patient.age}` : ''}</div>
            <div className="text-sm text-slate-600">{patient.contact || ''}</div>
          </div>
          <button onClick={downloadPdf} className="px-3 py-2 rounded-lg bg-medical-mint text-white hover:bg-emerald-600 transition-all" aria-label="Download PDF">Download PDF</button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="md:col-span-1 rounded-2xl border bg-white p-4 shadow-card">
          <div className="font-semibold mb-2">Images</div>
          <div className="grid grid-cols-2 gap-2">
            {preds.filter(p=>p.image_url).slice(0,8).map(p => (
              <img key={p.id} src={p.image_url} alt="thumb" className="w-full h-28 object-cover rounded-xl" />
            ))}
          </div>
        </div>
        <div className="md:col-span-2 rounded-2xl border bg-white p-4 shadow-card">
          <div className="font-semibold mb-2">Prediction History</div>
          {preds.length === 0 ? (
            <div className="text-slate-500">No records</div>
          ) : (
            <ul className="space-y-2">
              {preds.map(p => (
                <li key={p.id} className="flex items-center justify-between rounded-xl border p-3">
                  <div>
                    <div className="font-medium">{p.disease} <span className="text-xs text-slate-500">{(p.confidence*100).toFixed(1)}%</span></div>
                    <div className="text-xs text-slate-500">{new Date(p.date?.seconds*1000 || Date.now()).toLocaleString()}</div>
                  </div>
                  {p.image_url && <img src={p.image_url} alt="thumb" className="w-12 h-12 object-cover rounded-lg" />}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
