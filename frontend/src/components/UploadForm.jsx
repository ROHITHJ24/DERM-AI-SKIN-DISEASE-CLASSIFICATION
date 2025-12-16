import { useState, useRef, useEffect } from 'react'
import { predict, getClasses } from '../services/api'
import { useAuth } from '../context/AuthContext.jsx'
import { db, storage } from '../firebase'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import PredictionModal from './PredictionModal.jsx'
import CameraCapture from './CameraCapture.jsx'
import ErrorModal from './ErrorModal.jsx'

export default function UploadForm({ onResult }) {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [errorModalOpen, setErrorModalOpen] = useState(false)
  const [preview, setPreview] = useState('')
  const [localResult, setLocalResult] = useState(null)
  const inputRef = useRef(null)
  const { user, openAuth } = useAuth()
  const [modalOpen, setModalOpen] = useState(false)
  const [classes, setClasses] = useState([])
  const [displayClasses, setDisplayClasses] = useState([])
  const [cameraOpen, setCameraOpen] = useState(false)


  useEffect(() => {
    let mounted = true
    getClasses().then(c => {
      if (mounted) {
        setClasses(c)
        setDisplayClasses(c)
      }
    }).catch(() => { })
    return () => { mounted = false }
  }, [])

  const pick = () => inputRef.current?.click()

  const handleFile = (f) => {
    setFile(f)
    setError('')
    if (f) setPreview(URL.createObjectURL(f))
    else setPreview('')
  }

  const onDrop = (e) => {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (f && f.type.startsWith('image/')) handleFile(f)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!file) {
      setError('No image uploaded')
      setErrorModalOpen(true)
      return
    }
    if (!user) {
      setError('Please login to scan')
      setErrorModalOpen(true)
      openAuth?.()
      return
    }

    setLoading(true)
    try {
      // Call backend /predict
      const res = await predict(file)

      if (onResult) onResult(res)
      setLocalResult(res)

      // Use backend classes if available, else fallback to your 5 classes
      const fallbackClasses = [
        'Acne',
        'Actinic Keratosis',
        'Basal Cell Carcinoma',
        'Eczemaa',
        'Rosacea',
      ]
      setDisplayClasses(classes && classes.length > 0 ? classes : fallbackClasses)

      setModalOpen(true)
    } catch (err) {
      const msg = err?.message || ''
      if (msg.toLowerCase().includes('low confidence')) {
        const friendly = 'Image not recognized as a skin lesion. Try a clearer close-up photo.'
        setError(friendly)
        setErrorModalOpen(true)
      } else {
        setError(msg || 'Prediction failed')
        setErrorModalOpen(true)
      }
    } finally {
      setLoading(false)
    }
  }

  const onCameraCapture = async (capturedFile) => {
    setError('')
    if (!capturedFile) return
    handleFile(capturedFile)
    if (!user) {
      setError('Please login to save your prediction history')
      openAuth?.()
      return
    }
    setLoading(true)
    try {
      const res = await predict(capturedFile)
      if (onResult) onResult(res)
      setLocalResult(res)
      setModalOpen(true)
      let url = ''
      try {
        const path = `users/${user.uid}/images/${Date.now()}-${capturedFile.name}`
        const storageRef = ref(storage, path)
        await uploadBytes(storageRef, capturedFile)
        url = await getDownloadURL(storageRef)
      } catch (uploadErr) {
        console.warn('Image upload skipped:', uploadErr)
      }
      await addDoc(collection(db, 'users', user.uid, 'predictions'), {
        disease: res.label || res.disease || 'Unknown',
        confidence: typeof res.confidence === 'number' ? res.confidence : (res.probability ?? 0),
        date: serverTimestamp(),
        image_url: url || null,
      })
    } catch (err) {
      const msg = err?.message || ''
      if (msg.toLowerCase().includes('low confidence')) {
        const friendly = 'The captured image may not be a skin lesion or is too unclear. Please capture a clearer close-up skin lesion photo.'
        setError(friendly)
        setErrorModalOpen(true)
      } else {
        setError(msg || 'Prediction failed')
        setErrorModalOpen(true)
      }
    } finally {
      setLoading(false)
    }
  }



  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="text-sm font-medium text-slate-700 dark:text-slate-200">Upload skin image to get AI diagnosis</div>
      <div
        onClick={pick}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 md:p-5"
        aria-label="Image upload container"
      >
        <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 h-40 md:h-48 grid place-items-center text-center cursor-pointer hover:border-medical-blue transition-colors" aria-label="Image upload dropzone">
          {preview ? (
            <img src={preview} alt="preview" className="mx-auto max-h-40 md:max-h-48 rounded-xl shadow-sm" />
          ) : (
            <div className="text-slate-500">Drag & drop an image here, or click to browse</div>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0] || null)}
      />
      <div className="flex items-center justify-center gap-3">
        <button
          disabled={loading}
          className="px-5 py-2 rounded-xl text-white bg-medical-mint hover:bg-emerald-600 transition-all disabled:opacity-70 shadow-sm inline-flex items-center gap-2"
          aria-label="Predict"
        >
          {loading && (
            <span className="h-4 w-4 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
          )}
          <span>{loading ? 'Analyzing...' : 'Predict'}</span>
        </button>

        <button type="button" disabled={loading} onClick={() => setCameraOpen(true)} className="px-5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50" aria-label="Scan with camera">
          Scan with Camera
        </button>

        {error && <div className="text-red-600 text-sm" role="alert">{error}</div>}
      </div>
      <PredictionModal
        open={!onResult && modalOpen}
        onClose={() => setModalOpen(false)}
        result={localResult}
        classes={displayClasses}
      />
      <CameraCapture open={cameraOpen} onClose={() => setCameraOpen(false)} onCapture={onCameraCapture} />

      <ErrorModal
        open={errorModalOpen}
        message={error}
        onClose={() => {
          setError('')
          setErrorModalOpen(false)
        }}
      />




      {/* <PredictionModal open={!onResult && modalOpen} onClose={() => setModalOpen(false)} result={localResult} classes={displayClasses} />
      <CameraCapture open={cameraOpen} onClose={() => setCameraOpen(false)} onCapture={onCameraCapture} />
   */}



{loading && (
  <div className="fixed inset-0 z-40 flex items-center justify-center">
    <div className="absolute inset-0 bg-black/20 dark:bg-black/40 backdrop-blur-[1px]" />
    <div className="relative z-10 flex flex-col items-center gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 shadow-lg border border-slate-200 dark:border-slate-700">
      <div className="h-6 w-6 border-2 border-medical-mint border-t-transparent rounded-full animate-spin" />
      <p className="text-xs md:text-sm text-slate-700 dark:text-slate-200">
        Analyzing image with AI…
      </p>
    </div>
  </div>
)}


    </form>
  )
}
