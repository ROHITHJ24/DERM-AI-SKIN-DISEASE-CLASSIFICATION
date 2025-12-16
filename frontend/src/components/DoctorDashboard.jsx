import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false); // Toggle modal
  const [newPatient, setNewPatient] = useState({
    name: '',
    age: '',
    gender: '',
    contact: '',
    skinCondition: '',
    date: ''
  });

  // Fetch patients
  const fetchPatients = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:5000/patients', {
        params: { doctorId: user.uid }
      });
      setPatients(res.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPatients();
  }, [user]);

  // Add new patient
  const handleAddPatient = async () => {
    try {
      await axios.post('http://localhost:5000/patients', {
        ...newPatient,
        assignedDoctorId: user.uid
      });
      setNewPatient({ name: '', age: '', gender: '', contact: '', skinCondition: '', date: '' });
      setShowForm(false);
      fetchPatients();
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = patients.filter(p => (p.name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-4 min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-semibold">My Patients</h2>
        <div className="flex gap-2">
          <input
            aria-label="Search patients"
            placeholder="Search patients"
            className="border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 dark:text-gray-100"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button
            className="px-4 py-2 bg-medical-mint text-white rounded-xl hover:bg-green-600 transition"
            onClick={() => setShowForm(true)}
          >
            Add Patient
          </button>
        </div>
      </div>

      {/* Patients Grid */}
      {loading ? (
        <div className="text-slate-600">Loading...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p, i) => (
            <motion.div key={p._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="rounded-2xl border shadow-card bg-white dark:bg-gray-800 p-4 hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-2">
                <div className="font-semibold">{p.name || 'Patient'}</div>
                <span className="text-xs text-slate-500 dark:text-slate-400">{p.gender || ''} {p.age ? `• ${p.age}` : ''}</span>
              </div>
              <div className="text-sm text-slate-700 dark:text-slate-300">
                <div>Skin Condition: <span className="font-medium">{p.skinCondition}</span></div>
                <div className="text-xs">{new Date(p.date).toLocaleDateString()}</div>
                <div>Contact: {p.contact}</div>
              </div>
              <div className="mt-3 flex gap-2">
                <Link to={`/patients/${p._id}`} className="px-3 py-1.5 rounded-lg border">View Details</Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add Patient Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center bg-black/50 z-50"
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md shadow-lg relative"
            >
              <h3 className="text-xl font-semibold mb-4">Add New Patient</h3>
              <div className="grid gap-2">
                <input placeholder="Name" value={newPatient.name} onChange={e => setNewPatient({ ...newPatient, name: e.target.value })} className="border rounded px-2 py-1 bg-gray-50 dark:bg-gray-700 dark:text-gray-100"/>
                <input placeholder="Age" type="number" value={newPatient.age} onChange={e => setNewPatient({ ...newPatient, age: e.target.value })} className="border rounded px-2 py-1 bg-gray-50 dark:bg-gray-700 dark:text-gray-100"/>
                <input placeholder="Gender" value={newPatient.gender} onChange={e => setNewPatient({ ...newPatient, gender: e.target.value })} className="border rounded px-2 py-1 bg-gray-50 dark:bg-gray-700 dark:text-gray-100"/>
                <input placeholder="Contact" value={newPatient.contact} onChange={e => setNewPatient({ ...newPatient, contact: e.target.value })} className="border rounded px-2 py-1 bg-gray-50 dark:bg-gray-700 dark:text-gray-100"/>
                <input placeholder="Skin Condition" value={newPatient.skinCondition} onChange={e => setNewPatient({ ...newPatient, skinCondition: e.target.value })} className="border rounded px-2 py-1 bg-gray-50 dark:bg-gray-700 dark:text-gray-100"/>
                <input placeholder="Date" type="date" value={newPatient.date} onChange={e => setNewPatient({ ...newPatient, date: e.target.value })} className="border rounded px-2 py-1 bg-gray-50 dark:bg-gray-700 dark:text-gray-100"/>
              </div>
              <div className="flex justify-end mt-4 gap-2">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button onClick={handleAddPatient} className="px-4 py-2 rounded-lg bg-medical-mint text-white hover:bg-green-600">Add</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
